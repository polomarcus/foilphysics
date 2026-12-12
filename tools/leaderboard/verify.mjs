// Vérification différée du classement du Dock (Worker lancé avec DEFER=1).
// 1) GET /pending (jeton ADMIN) : parties en attente, avec leur journal d'entrées.
// 2) Rejoue chaque journal dans le VRAI jeu (dock.html servi en local, Chrome sans écran via Playwright) au pas fixe de 1/60 s.
// 3) POST /verify {sid, score, ok} : le Worker publie le score recalculé s'il est à moins de 2 % du score annoncé, sinon rejette.
// Pourquoi un navigateur et pas Node pur : la physique de dock.html est mêlée à Three.js et au DOM ; la rejouer dans la même page garantit
// les mêmes calculs que chez le joueur (vérifié : même score au bit près, pas d'affichage de 8, 16 ou 33 ms).
//
// Usage local (mock) :  LB_URL=http://localhost:8791 LB_ADMIN=admin-dev node tools/leaderboard/verify.mjs
// Usage CI : voir .github/workflows/verif-classement.yml (Playwright y est installé par le workflow).
// Personne ne joue = rien de consommé : un seul GET /pending, et sortie immédiate s'il est vide (ni Chromium ni Playwright chargés).
// --save F : seulement le GET, écrit les parties dans F et n=<nombre> dans $GITHUB_OUTPUT (le workflow n'installe Playwright que si n > 0).
// --rows F : rejoue les parties de F sans refaire de GET.
// Options : ENGINE=firefox|webkit (contrôle croisé), --dry (ne poste rien), --max N (parties par passage, 30 par défaut), --port P (serveur local du site, 8797).
import http from 'node:http';
import { readFile, writeFile, appendFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const LB = (process.env.LB_URL || '').replace(/\/$/, ''), ADMIN = process.env.LB_ADMIN || '', DRY = process.argv.includes('--dry');
const MAX = Number(arg('--max', 30)), PORT = Number(arg('--port', 8797)), PER_GAME_MS = 60000;
if (!LB || !ADMIN) { console.error('LB_URL et LB_ADMIN sont requis'); process.exit(2); }
const H = { Authorization: 'Bearer ' + ADMIN, 'Content-Type': 'application/json' };

/* petit serveur statique du dépôt (dock.html, dock-i18n.js, assets) : rien d'autre n'est exposé, et seulement sur 127.0.0.1 */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer(async (req, res) => {
  const p = path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const f = path.join(root, p);
  if (!f.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try { const b = await readFile(f); res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }).end(b); } catch { res.writeHead(404).end(); }
});

/* rejeu dans la page : défi du jour de la partie, aile de la partie, journal passé au jeu, puis pas de 1/60 s jusqu'à la fin */
async function replayIn(page, g) {
  return page.evaluate(async ({ g, lim }) => {
    window.__dockDefiDay(g.day); window.__dockGoW(g.brand + ' ' + g.wing); window.__dockHold(true); window.__dockDefiStart(g.log);
    await new Promise(z => setTimeout(z, 300));
    const T0 = performance.now(), K = window.__dockKeys; let now = performance.now() + 1000, n = 0; const PN = performance.now.bind(performance); performance.now = () => now;
    try {
      /* T garde la partie : à la fin le jeu remplace « test », le score se lit sur l'objet de la partie */
      const T = window.__dockTest();
      for (; n < 60 * 200 && !T.done; n++) { now += 1000 / 60; window.__dockFrame(now, now / 1000); if (PN() - T0 > lim) return { err: 'timeout' }; }
      return T.done ? { score: T.score, steps: n, ms: Math.round(PN() - T0) } : { err: 'not_done' };
    } finally { performance.now = PN; K.l = K.r = K.f = false; window.__dockDefiExit(); window.__dockHold(false); }
  }, { g, lim: PER_GAME_MS });
}

const main = async () => {
  const SAVE = arg('--save', ''), ROWS = arg('--rows', '');
  const r = ROWS ? { ok: true, rows: JSON.parse(await readFile(ROWS, 'utf8')) } : await fetch(LB + '/pending?n=' + MAX, { headers: H }).then(x => x.json());
  if (!r.ok) throw new Error('pending: ' + JSON.stringify(r));
  console.log(r.rows.length + ' partie(s) en attente');
  if (SAVE) { await writeFile(SAVE, JSON.stringify(r.rows)); if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'n=' + r.rows.length + '\n'); return; }
  if (!r.rows.length) return;
  /* PW = chemin d'un paquet playwright déjà installé (tests locaux sans npm install) */
  const pw = await import(process.env.PW ? path.join(process.env.PW, 'index.mjs') : 'playwright'), eng = process.env.ENGINE || 'chromium';
  await new Promise(z => srv.listen(PORT, '127.0.0.1', z));
  /* ENGINE=firefox ou webkit : contrôle croisé du déterminisme (Chromium par défaut) */
  const browser = await pw[eng].launch(eng === 'chromium' ? { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] } : {});
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto(`http://127.0.0.1:${PORT}/dock.html?mute=1&lang=fr&mode=carve&debug=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.__dockDefiStart === 'function' && typeof window.__dockFrame === 'function', null, { timeout: 60000 });
  let bad = 0;
  for (const g of r.rows) {
    let v; try { v = await replayIn(page, g); } catch (e) { v = { err: String(e).slice(0, 80) }; }
    const ok = !v.err, line = `${g.day} ${g.sid.slice(0, 8)} ${g.brand} ${g.wing} annoncé ${g.score} → ` + (ok ? `recalculé ${Math.round(v.score)} (${v.steps} pas, ${v.ms} ms)` : 'échec ' + v.err);
    if (DRY) { console.log('[dry] ' + line); continue; }
    /* un échec technique (timeout, page cassée) laisse la partie en attente pour le passage suivant au lieu de la rejeter */
    if (!ok && v.err !== 'not_done') { console.log(line + ' : laissé en attente'); continue; }
    const p = await fetch(LB + '/verify', { method: 'POST', headers: H, body: JSON.stringify({ sid: g.sid, ok, score: ok ? Math.round(v.score) : 0 }) }).then(x => x.json());
    if (p.st !== 'ok') bad++;
    console.log(line + ' : ' + (p.st || p.err));
  }
  await browser.close(); srv.close();
  console.log(bad ? bad + ' partie(s) rejetée(s)' : 'tout est vérifié');
};
main().catch(e => { console.error(e); srv.close(); process.exit(1); });
