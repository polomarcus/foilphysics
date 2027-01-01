// Faux classement du Dock pour les tests (public) : node _tests/mock_lb.mjs [--port 8791]
// Il ne reproduit PAS le vrai serveur : pas de vérification fine des parties, seuils larges et génériques, tout en mémoire.
// Il fait juste ce qu'il faut pour l'interface : ticket signé, pseudos (règles et pseudos réservés lus dans dock.html), refus d'un score absurde,
// meilleur score du jour, rang, série de jours, champion d'hier, record, classements jour, semaine, saison en cours et palmarès de la saison 1, données de démo.
// Saison 2 (date et poids lus dans dock.html) : poids vérifié, classements qui repartent de zéro.
// Spot du jour : un seul classement ; option lieu ('' = Maguelone, 'carnon') = celui du jour, un score joué ailleurs est refusé (bad_spot).
// Secret de signature, clé admin et code maison : factices, tirés au hasard à chaque lancement (option : LB_RESERVED_CODE).
// Option locale : LB_LIMITS=/chemin/hors/depot.json pour appliquer d'autres seuils (scoreMax, minElapsed en ms, maxElapsed en ms, startsPerDay, pseudosPerIp).
import http from 'node:http';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');

/* règles de pseudo : le bloc PSEUDO-RULES et la liste PRULES de dock.html (déjà publics), exécutés tels quels */
function pseudoRules() {
  const h = readFileSync(path.join(ROOT, 'dock.html'), 'utf8');
  const a = h.indexOf('/* PSEUDO-RULES-START'), b = h.indexOf('/* PSEUDO-RULES-END */'), pr = h.match(/^const PRULES = (\{.*\});?\s*$/m);
  if (a < 0 || b < a || !pr) throw new Error('dock.html : bloc PSEUDO-RULES ou PRULES introuvable');
  const c = {}; vm.createContext(c);
  vm.runInContext(h.slice(a, b) + '\nglobalThis.F = { pseudoClean, pkeyOf, pseudoCheck, pseudoReserved, R: ' + pr[1] + ' };', c);
  return c.F;
}

/* saison 2 : date et poids, lus dans dock.html */
function saison() {
  const m = readFileSync(path.join(ROOT, 'dock.html'), 'utf8').match(/^const SAISON2 = '(\d{4}-\d{2}-\d{2})', SAISON_KG = (\d+),/m);
  if (!m) throw new Error('dock.html : SAISON2 introuvable');
  return { debut: m[1], kg: +m[2] };
}

/* seuils génériques, volontairement larges (ce ne sont pas ceux du vrai serveur) */
const GENERIC = { scoreMax: 1000000, minElapsed: 0, maxElapsed: 86400000, startsPerDay: 1000, pseudosPerIp: 1000 };

export function createMock(opt = {}) {
  const F = pseudoRules(), S2 = saison();
  let lim = { ...GENERIC };
  const lf = opt.limitsFile || process.env.LB_LIMITS;
  if (lf) lim = { ...lim, ...JSON.parse(readFileSync(lf, 'utf8')) };
  const rnd = () => randomBytes(4).toString('hex');
  const SECRET = 'test-secret-' + rnd(), CODE = opt.code || process.env.LB_RESERVED_CODE || 'test-code-' + rnd();
  const day = (d = 0) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
  const dayBefore = d => new Date(Date.parse(d + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  const sign = m => createHmac('sha256', SECRET).update(m).digest('hex');
  const same = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const scores = new Map(), streak = new Map(), used = new Set(), starts = new Map(), ipp = new Map();
  const rowsOf = d => [...scores.values()].filter(x => x.day === d).sort((a, b) => b.score - a.score || a.ts - b.ts);
  const pub = x => ({ pseudo: x.pseudo, score: x.score, brand: x.brand, wing: x.wing });
  const no = (err, status = 400) => [status, { ok: false, err }];

  function top(q) {
    const n = Math.min(50, Math.max(1, +q.get('n') || 20)), per = q.get('period');
    if (per === 'week' || per === 'all' || per === 's1') {
      const s2 = day() >= S2.debut ? S2.debut : '0000', from = per === 's1' ? '0000' : per === 'week' && day(6) > s2 ? day(6) : s2, best = new Map();
      for (const x of scores.values()) if (x.day >= from && (per !== 's1' || x.day < S2.debut) && (!best.has(x.pkey) || x.score > best.get(x.pkey).score)) best.set(x.pkey, x);
      const r = [...best.values()].sort((a, b) => b.score - a.score).slice(0, n);
      return [200, { period: per, rows: r.map((x, i) => ({ rank: i + 1, ...pub(x), ...(per !== 'week' ? { day: x.day } : {}) })) }];
    }
    const d = /^\d{4}-\d{2}-\d{2}$/.test(q.get('day') || '') ? q.get('day') : day(), all = rowsOf(d), fire = q.get('fire') === '1';
    const rows = all.slice(0, n).map((x, i) => { const k = streak.get(x.pkey); return { rank: i + 1, ...pub(x), ...(fire ? { streak: k && k.last === d ? k.n : null } : {}) }; });
    const yd = rowsOf(dayBefore(d))[0], rec = [...scores.values()].filter(x => (x.day >= S2.debut) === (d >= S2.debut)).sort((a, b) => b.score - a.score)[0];
    return [200, { day: d, rec: rec ? { score: rec.score, pseudo: rec.pseudo, day: rec.day } : null, yday: yd ? pub(yd) : null, total: all.length, rows }];
  }

  function start(ip) {
    const k = ip + '|' + day(), c = (starts.get(k) || 0) + 1;
    if (c > lim.startsPerDay) return no('rate_day', 429);
    starts.set(k, c);
    const sid = randomBytes(16).toString('hex'), d = day(), t0 = Date.now();
    return [200, { ok: true, sid, day: d, t0, sig: sign(['v2', sid, d, t0].join('|')) }];
  }

  function post(b, ip) {
    if (!b || typeof b !== 'object' || b.mode !== 'defi') return no('bad_mode');
    if ((b.spot || '') !== (opt.lieu || '')) return no('bad_spot');
    if (b.day !== day()) return no('bad_day');
    if (b.day >= S2.debut && b.kg !== S2.kg) return no('bad_weight');
    const sc = Number(b.score);
    if (!Number.isFinite(sc) || sc < 0 || sc > lim.scoreMax) return no('implausible');
    if (F.pseudoCheck(b.pseudo, F.R)) return no('bad_pseudo');
    if (typeof b.sid !== 'string' || typeof b.sig !== 'string' || !Number.isInteger(b.t0)) return no('no_token', 401);
    if (!same(b.sig, sign(['v2', b.sid, b.day, b.t0].join('|')))) return no('bad_token', 401);
    const el = Date.now() - b.t0;
    if (el < lim.minElapsed) return no('too_short');
    if (el > lim.maxElapsed) return no('too_old');
    const pseudo = F.pseudoClean(b.pseudo), pkey = F.pkeyOf(pseudo);
    const key = b.day + '|' + pkey, old = scores.get(key);
    const pk = ip + '|' + b.day, set = ipp.get(pk) || new Set();
    if (!set.has(pkey) && set.size >= lim.pseudosPerIp) return no('too_many_pseudos', 429);
    if (used.has(b.sid)) return no('token_used', 409);
    used.add(b.sid); set.add(pkey); ipp.set(pk, set);
    const s = Math.round(sc);
    if (!old || s > old.score) scores.set(key, { day: b.day, pkey, pseudo, score: s, brand: String(b.brand || ''), wing: String(b.wing || ''), tok: b.tok, ts: Date.now() });
    const k = streak.get(pkey);
    streak.set(pkey, !k ? { last: b.day, n: 1 } : k.last === b.day ? k : { last: b.day, n: k.last === dayBefore(b.day) ? k.n + 1 : 1 });
    const best = Math.max(s, old ? old.score : 0);
    return [200, { ok: true, day: b.day, best, rank: 1 + rowsOf(b.day).filter(x => x.score > best).length, improved: !old || s > old.score }];
  }

  /* joueurs fictifs du jour (démo, captures) */
  function demo() {
    const names = ['kiwi.foil', 'mistral_34', 'lagon.bleu', 'flow_34', 'tramontane', 'moana.wing', 'glisse.palavas', 'bobo.pump', 'sardine.surf', 'ondine_34'];
    const wings = [['Alpine Foil', 'DW 1180'], ['Axis', 'Surge 1010'], ['Alpine Foil', 'RSX Carve 820'], ['Armstrong', 'HA 980']];
    names.forEach((p, i) => { const [brand, wing] = wings[i % wings.length]; scores.set(day() + '|' + F.pkeyOf(p), { day: day(), pkey: F.pkeyOf(p), pseudo: p, score: 45000 - i * 3700, brand, wing, tok: 'demo', ts: Date.now() - i }); });
    return [200, { ok: true, demo: names.length }];
  }

  const vus = [];   /* requêtes reçues, pour les tests */
  const server = http.createServer((req, res) => {
    const o = req.headers.origin || '', u = new URL(req.url, 'http://localhost');
    const out = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) ? o : 'http://localhost', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' }); res.end(obj ? JSON.stringify(obj) : ''); };
    if (req.method === 'OPTIONS') return out(204);
    vus.push(req.method + ' ' + u.pathname);
    if (req.method === 'GET' && u.pathname === '/top') return out(...top(u.searchParams));
    if (req.method !== 'POST') return out(404, { ok: false, err: 'not_found' });
    let raw = ''; req.on('data', c => { raw += c; if (raw.length > 200000) req.destroy(); });
    req.on('end', () => {
      let b = {}; try { b = raw ? JSON.parse(raw) : {}; } catch (e) { return out(400, { ok: false, err: 'bad_body' }); }
      const ip = req.socket.remoteAddress || '';
      if (u.pathname === '/start') return out(...start(ip));
      if (u.pathname === '/score') return out(...post(b, ip));
      if (u.pathname === '/demo') return out(...demo());
      out(404, { ok: false, err: 'not_found' });
    });
  });
  return { server, vus, scores, opt, code: CODE, limits: lim, listen: port => new Promise(r => server.listen(port, '127.0.0.1', r)), close: () => new Promise(r => server.close(r)) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv, port = a.includes('--port') ? +a[a.indexOf('--port') + 1] : 8791, m = createMock();
  await m.listen(port);
  console.log('Faux classement sur http://localhost:' + port + ' (code maison factice de cette session : ' + m.code + ')' + (process.env.LB_LIMITS ? ' · seuils : ' + process.env.LB_LIMITS : ''));
}
