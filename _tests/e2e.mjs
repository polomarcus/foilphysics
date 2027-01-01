// Tests de bout en bout du Dock (Playwright, Chromium sans écran, WebGL logiciel SwiftShader) : node _tests/e2e.mjs
// Sert le site en local (serveur statique Node, port 8792) et le faux classement public (_tests/mock_lb.mjs, port 8791, tout en mémoire).
// Aucune partie n'est jouée par un robot : la fin de partie est injectée (score, durée) dans une vraie partie du défi, puis la vraie carte de fin s'affiche.
// Garde : aucune requête vers la prod (workers.dev) ; le test échoue s'il en part une.
// Lots en parallèle : DOCK_PORT=8801 DOCK_LOT=a node e2e.mjs --gpu --only 'réglages|garage' (--gpu : vraie carte graphique du Mac ; DOCK_PAGE : autre page). La CI reste en rendu logiciel.
// DOCK_JOUR=AAAA-MM-JJ : jouer un autre jour (le spot du défi et la mer dépendent de la date).
// Option : --headed (voir le navigateur), --only <mot> (ne lancer que les scénarios dont le nom contient ce mot).
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMock } from './mock_lb.mjs';
import { matrice, repartir, unite } from './lots.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..'), OUT = path.join(HERE, 'out', process.env.DOCK_LOT || '');
const ARGS = process.argv.slice(2), P0 = +(process.env.DOCK_PORT || 8791), SITE = 'http://localhost:' + (P0 + 1), LB = 'http://localhost:' + P0;
const PAGE = process.env.DOCK_PAGE || 'dock.html', GPU = ARGS.includes('--gpu'), MESA = ARGS.includes('--mesa');   /* --mesa : Chrome dessine avec l'OpenGL du système (CI Linux, avec un écran virtuel et --headed) */
const ONLY = ARGS.includes('--only') ? ARGS[ARGS.indexOf('--only') + 1] : '';
/* --lot 2/3 : un tiers des scénarios (CI en parallèle), réparti selon les durées mesurées (lots.mjs, durees.json) ; ensemble, les lots les contiennent tous, une fois chacun (vérifié par lots_check.mjs). Les « défi » partagent une partie : même lot. */
const LOT = ARGS.includes('--lot') ? ARGS[ARGS.indexOf('--lot') + 1].split('/').map(Number) : null;
if (LOT && !(Number.isInteger(LOT[0]) && Number.isInteger(LOT[1]) && LOT[0] >= 1 && LOT[0] <= LOT[1])) { console.log('ÉCHEC lot invalide'); process.exit(1); }
/* --browser webkit | firefox : moteur de Safari ou Firefox (Chromium par défaut) */
const NAV = ARGS.includes('--browser') ? ARGS[ARGS.indexOf('--browser') + 1] : 'chromium', CHROME = NAV === 'chromium';
if (!['chromium', 'firefox', 'webkit'].includes(NAV)) { console.log('ÉCHEC navigateur inconnu : ' + NAV); process.exit(1); }
/* DOCK_JOUR=2026-12-30 : jouer les tests comme si on était ce jour-là (page et faux classement). Les conditions du jour changent chaque jour : à lancer avant une règle qui commence à une date */
const decaler = d => { const V = Date; globalThis.Date = class extends V { constructor(...a) { if (a.length) super(...a); else super(V.now() + d); } static now() { return V.now() + d; } }; };
const DECALE = process.env.DOCK_JOUR ? (Date.parse(process.env.DOCK_JOUR) - Date.parse(new Date().toISOString().slice(0, 10))) : 0; if (!Number.isFinite(DECALE)) { console.log('ÉCHEC DOCK_JOUR invalide'); process.exit(1); } if (DECALE) decaler(DECALE);
/* --list : noms des scénarios (du lot) ; --plan : tâches de la CI. Ni navigateur, ni serveur, ni dépendance */
const LISTE = ARGS.includes('--list') || ARGS.includes('--plan'), { chromium, firefox, webkit } = LISTE ? {} : await import('playwright');
const T0 = Date.now(), sec = () => ((Date.now() - T0) / 1000).toFixed(1) + ' s';
if (!LISTE) { rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true }); }

/* ---------- serveurs locaux ---------- */
/* ports déjà pris : on ne teste pas contre un autre serveur que les nôtres */
const busy = async u => { try { await fetch(u); return true; } catch (e) { return false; } };
if (!LISTE) for (const u of [SITE + '/', LB + '/top']) if (await busy(u)) { console.log('ÉCHEC port déjà occupé : ' + u + ' (arrête ce serveur, ou relance plus tard)'); process.exit(1); }
const waitUp = async (url, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const r = await fetch(url); if (r.status < 500) return; } catch (e) {} await new Promise(z => setTimeout(z, 150)); } throw new Error('serveur absent : ' + url); };
/* site statique servi par Node (python -m http.server perdait des connexions sous la rafale de chargement des modèles 3D : faux échecs) */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.css': 'text/css', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const site = http.createServer(async (req, res) => {
  try { const p = decodeURIComponent(new URL(req.url, SITE).pathname), f = path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p);
    if (!f.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
    const b = await readFile(f); res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b);
  } catch (e) { res.writeHead(404); res.end(); } });
if (!LISTE) site.listen(P0 + 1, '127.0.0.1');
/* faux classement public : code maison factice tiré à chaque passage */
const mock = createMock(); if (!LISTE) { await mock.listen(P0); await waitUp(SITE + '/dock.html'); await waitUp(LB + '/top'); }

/* ---------- navigateur ---------- */
/* prodLike : page servie sous un nom d'hôte non local (dock-prod.example, résolu vers 127.0.0.1) pour vérifier ce que voit le vrai site */
const PROD_HOST = 'dock-prod.example';
const browser = LISTE ? null : NAV === 'webkit' ? await webkit.launch({ headless: !ARGS.includes('--headed') }) : NAV === 'firefox' ? await firefox.launch({ headless: !ARGS.includes('--headed'), firefoxUserPrefs: { 'webgl.force-enabled': true, 'media.autoplay.default': 0 } }) : await chromium.launch({ headless: !ARGS.includes('--headed'), ...(GPU ? { channel: 'chromium' } : {}), args: ['--host-resolver-rules=MAP ' + PROD_HOST + ' 127.0.0.1', ...(GPU ? ['--use-angle=metal', '--enable-gpu'] : MESA ? ['--use-angle=gl', '--enable-gpu', '--no-sandbox'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
/* sans 3D, aucun scénario ne peut passer : on le dit tout de suite au lieu d'attendre chaque délai */
if (!LISTE) { const p = await browser.newPage(), g = await p.evaluate(() => { const x = document.createElement('canvas').getContext('webgl2'), e = x && x.getExtension('WEBGL_debug_renderer_info'); return x ? String(x.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : x.RENDERER)) : ''; }); await p.close();
  console.log(NAV + ' ' + browser.version() + ' · 3D : ' + (g || 'ABSENTE')); if (!g) { console.log('ÉCHEC ce navigateur n\'a pas la 3D (WebGL2) sur cette machine'); process.exit(1); } }
const prodHits = [];
async function newCtx(name, viewport = { width: 1280, height: 800 }, prodLike = false, touch = false, annonce = false) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true, locale: 'fr-FR', ...(touch ? { hasTouch: true, ...(NAV === 'firefox' ? {} : { isMobile: true }) } : {}) });
  /* Safari et Firefox : le faux nom d'hôte du « vrai site » est servi par notre serveur local */
  if (prodLike && !CHROME) await ctx.route('http://' + PROD_HOST + ':*/**', async q => { const u = new URL(q.request().url()), a = await fetch(SITE + u.pathname); await q.fulfill({ status: a.status, contentType: a.headers.get('content-type') || undefined, body: Buffer.from(await a.arrayBuffer()) }); });
  await ctx.tracing.start({ screenshots: true, snapshots: true });
  /* garde : jamais la prod */
  ctx.prodCalls = [];
  await ctx.route(/workers\.dev|simulator\.foil-house\.com/, r => { const q = r.request().method() + ' ' + r.request().url(); if (prodLike) { ctx.prodCalls.push(q); return r.fulfill({ status: 503, body: '' }); } prodHits.push(q); r.abort(); });
  /* three.js est hébergé avec le site (assets/three) : le jeu ne doit plus rien demander à un CDN */
  await ctx.route(/unpkg\.com|jsdelivr\.net|cdnjs/, r => { ctx.errors.push('appel à un CDN : ' + r.request().url()); r.abort(); });
  /* pas de mesure d'audience depuis les tests */
  await ctx.route(/goatcounter|gc\.zgo\.at/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  if (DECALE) await ctx.addInitScript(decaler, DECALE);
  /* l'annonce de la saison 2 se pose devant le garage d'un ancien joueur à partir du 4 janvier : déjà vue ici, sauf dans ses propres scénarios (annonce = true) */
  if (!annonce) await ctx.addInitScript(() => { try { localStorage.setItem('dock-saison', '2'); } catch (e) {} });
  /* spot du jour figé à Maguelone, sinon les tests changeraient d'un jour à l'autre ; un scénario qui veut un jour de Carnon appelle jourDeCarnon(ctx) */
  await ctx.addInitScript(() => { if (window.__LIEU === undefined) window.__LIEU = ''; });
  /* partage natif absent (comme sur un ordinateur) : l'image de story part en téléchargement, qu'on intercepte */
  await ctx.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'canShare', { value: undefined, configurable: true }); } catch (e) {} });
  /* plein écran : le Firefox de test prend alors la taille d'un écran d'ordinateur, pas celle du téléphone simulé (Chromium garde le plein écran) */
  if (touch && !CHROME) await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  ctx.errors = []; ctx.name = name;
  ctx.on('page', p => watch(ctx, p));
  return ctx;
}
function watch(ctx, page) {
  /* requêtes en cours : pour dire ce qui bloque si le chargement n'aboutit pas */
  page.pending = new Set(); page.on('request', r => page.pending.add(r.url())); page.on('requestfinished', r => page.pending.delete(r.url())); page.on('requestfailed', r => page.pending.delete(r.url()));
  page.on('pageerror', e => ctx.errors.push('pageerror: ' + e.message));
  /* refus attendus du faux classement (400, 403, 409, 429 : réponses voulues par les scénarios de refus) : pas des erreurs du jeu */
  page.on('console', m => { const u = m.location().url || ''; if (m.type() !== 'error' || /favicon\.ico/.test(m.text() + u) || (u.startsWith(LB) && /status of 4\d\d/.test(m.text())) || (ctx.prodCalls && /workers\.dev/.test(u)) || (ctx.panneVoulue && ctx.panneVoulue.test(m.text() + ' ' + u))) return; ctx.errors.push('console: ' + m.text().slice(0, 300) + (u ? '  [' + u + ']' : '')); });
}
/* fluide vide : image complète partout, même sans carte graphique (GitHub) ; fluide: null = comme chez un joueur (choix automatique) */
const url = (q = {}) => SITE + '/' + PAGE + '?' + new URLSearchParams(Object.entries({ mute: '1', debug: '1', alea: '0', lb: LB, fluide: '', ...q }).filter(e => e[1] !== null)).toString();
async function open(page, q, quand = 'load') {
  const u = url(q); if (!u.includes('lb=http%3A%2F%2Flocalhost%3A' + P0)) throw new Error('adresse sans mock : ' + u);
  await page.goto(u, { waitUntil: quand });
  /* une seule relance si le chargement reste bloqué (machine très lente) ; signalée dans le journal */
  try { await page.waitForSelector('#boot', { state: 'detached', timeout: 45000 }); }
  catch (e) { console.log('      (relance du chargement : bloqué après 45 s ; en cours : ' + [...(page.pending || [])].slice(0, 6).join(', ') + ')');
    await page.reload({ waitUntil: 'load' }); await page.waitForSelector('#boot', { state: 'detached', timeout: 60000 }); }
}
/* téléphone vertical : la page se remplace par un cadre qui contient le jeu, couché. Rend le cadre, jeu prêt */
async function openCouche(page, q) {
  await page.goto(url(q), { waitUntil: 'load' }); const F = page.frame({ name: 'dock-couche' }); assert(F, 'pas de cadre sur un téléphone vertical');
  await F.waitForSelector('#boot', { state: 'attached', timeout: 20000 }).catch(() => {}); await F.waitForSelector('#boot', { state: 'detached', timeout: 60000 }); await F.waitForFunction(() => window.__dockTest, null, { timeout: 20000 }); return F;
}
/* une partie du défi : vraie partie lancée (ticket demandé au faux classement), puis fin injectée : 2 min de vol écoulées, score et compteurs posés ;
   la vraie fin de partie du jeu s'exécute à l'image suivante (carte de fin, envoi du score) */
async function play(page, score = 52000) {
  await page.evaluate(() => { const t = window.__dockTest(); if (t && t.done) document.getElementById('eagain').click(); else if (!t) document.getElementById('test').click(); });
  await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.done && t.lb && t.lb.tk; }, null, { timeout: 20000 });
  /* départ de la Piouz sauté (rider posé en vol au large), puis 2 min écoulées */
  await page.evaluate(s => { const t = window.__dockTest(); window.__dockFly(t.x || 0, (t.z || 0) - 12, 0.4); const now = t.fN !== undefined ? t.fN : performance.now();
    Object.assign(t, { manual: true, mt0: now - 121000, score: s, turns: 31, pumps: 120, airT: 98, vmax: 7.4, falls: 1 }); }, score);
  await page.waitForSelector('#endc:not(.hide) #elb .emini li', { timeout: 30000 });
}
const lbo = page => page.locator('#elb .lbo').textContent();
async function waitLbo(page, re, ms = 10000) { await page.waitForFunction(r => new RegExp(r).test((document.querySelector('#elb .lbo') || {}).textContent || ''), re.source, { timeout: ms }); }
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
/* clics : chaque point d'une grille 9x5 posée sur chaque contrôle visible doit tomber sur le contrôle lui-même ;
   sinon un élément (souvent invisible) intercepte le clic. Cas réel : le toast éteint (opacité 0) couvrait le bas des boutons de fin */
const END_BTNS = ['#eshare', '#eagain', '#emenu', '#ewave', '#elb .esee', '#elb .eform > button:not(.eno)', '#elb .eno', '#elb .lbprv .lk', '#elb input'];
async function clickable(page, sels, label, min = 1) {
  await page.waitForTimeout(700);
  const r = await page.evaluate(sels => { const bad = [], seen = []; for (const sel of sels) for (const e of document.querySelectorAll(sel)) {
    const b = e.getBoundingClientRect(), cs = getComputedStyle(e); if (b.width < 4 || b.height < 4 || cs.display === 'none' || cs.visibility !== 'visible' || e.closest('.hide')) continue;
    /* carte penchée (skewX) : le rectangle droit autour du bouton a des coins vides, on ramène chaque point dans la vraie forme du bouton */
    let M = new DOMMatrix(); for (let p = e; p && p !== document.body; p = p.parentElement) { const tr = getComputedStyle(p).transform; if (tr !== 'none') M = new DOMMatrix(tr).multiply(M); } const pente = Math.abs(M.b) < 1e-6 && M.d ? M.c / M.d : 0, larg = b.width - Math.abs(pente) * b.height;
    let n = 0, ok = 0; const by = {}; for (let i = 1; i < 10; i++) for (let j = 1; j < 6; j++) { const x = b.left + b.width * i / 10, y = b.top + b.height * j / 6; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      /* coins arrondis (boutons ronds ou en pilule) : un point hors de la forme visible ne compte pas */
      const dx = Math.abs(x - b.left - b.width / 2 - pente * (y - b.top - b.height / 2)); if (pente && dx > larg / 2 - 1) continue;
      const rr = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, larg / 2, b.height / 2), qx = Math.max(0, dx - (larg / 2 - rr)), qy = Math.max(0, Math.abs(y - b.top - b.height / 2) - (b.height / 2 - rr));
      if (rr && qx * qx + qy * qy > (rr - 1) * (rr - 1)) continue; n++;
      const t = document.elementFromPoint(x, y); if (t && (t === e || e.contains(t))) ok++; else { const p = t && (t.closest('[id]') || t); const k = p ? (p.id ? '#' + p.id : p.tagName) + '.' + String(p.className).split(' ')[0] : 'rien'; by[k] = (by[k] || 0) + 1; } }
    seen.push(sel); if (n && ok < n) bad.push(sel + ' ' + Math.round(100 * ok / n) + ' % (couvert par ' + JSON.stringify(by) + ')'); } return { bad, seen: seen.length }; }, sels);
  assert(r.seen >= min && !r.bad.length, label + ' : contrôles en partie non cliquables (' + r.seen + ' vérifiés) :\n  ' + r.bad.join('\n  '));
}
/* fantômes : aucun élément invisible (opacité cumulée quasi nulle) ne doit recevoir de clic */
async function noGhost(page, label, ms = 12000) {
  /* un fondu en cours n'est pas un fantôme (très long en rendu logiciel) : seul ce qui reste invisible et cliquable après ms fait échouer */
  const t0 = Date.now(); let g = await ghosts(page); while (g.length && Date.now() - t0 < ms) { await page.waitForTimeout(400); g = await ghosts(page); }
  assert(!g.length, label + ' : éléments invisibles qui reçoivent les clics : ' + g.join(', '));
}
function ghosts(page) {
  return page.evaluate(() => { const out = []; for (const e of document.body.querySelectorAll('*')) { const cs = getComputedStyle(e); if (cs.pointerEvents === 'none' || cs.visibility !== 'visible' || cs.display === 'none' || /blink/.test(cs.animationName)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    let op = 1; for (let q = e; q && q !== document.body; q = q.parentElement) op *= +getComputedStyle(q).opacity; if (op > 0.05) continue;
    const t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
    if (t && (t === e || e.contains(t))) out.push((e.id ? '#' + e.id : e.tagName) + '.' + String(e.className).split(' ')[0]); } return out; });
}
/* comme après un vrai message en jeu (pêcheur, story) : le toast éteint garde son texte et sa place */
const toastTrace = page => page.evaluate(() => { const t = document.getElementById('toast'); t.textContent = '🎣 Le pêcheur : « Belle prise ! Allez, je te ramène au bord. » 📲 Image enregistrée'; t.classList.remove('on'); });

/* ---------- scénarios ---------- */
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
let shared = null;   // contexte bureau partagé par les scénarios du défi (une seule partie jouée pour plusieurs vérifications)

test('chargement : aucune erreur, écran de chargement retiré, encart du défi vide', async () => {
  const ctx = await newCtx('accueil'), page = await ctx.newPage();
  await open(page, { lang: 'fr' });
  await page.waitForSelector('#lbside:not(.hide)', { timeout: 15000 });
  const t = await page.locator('#lbside').innerText();
  assert(/Défi du jour/.test(t) && /premier/i.test(t), 'encart vide attendu (« Sois le premier »), obtenu : ' + t);
  assert(await page.evaluate(() => !!window.__gl && window.__gl.getContext().isContextLost() === false), 'WebGL indisponible');
  await done(ctx, page);
});

test('chargement : le classement raté au premier essai revient tout seul en quelques secondes', async () => {
  const ctx = await newCtx('classement-retente'), page = await ctx.newPage(); let n = 0;
  await page.route(u => u.href.startsWith(LB + '/top') && u.searchParams.get('n') === '50', r => ++n <= 2 ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":false,"err":"server"}' }) : r.continue());
  await open(page, { lang: 'fr' });
  await page.waitForSelector('#lbside:not(.hide)', { timeout: 40000 });
  assert(n === 3, '3 demandes attendues (2 ratées, 1 réussie), obtenu : ' + n);
  await done(ctx, page);
});

test('langues : /en/ et /de/dock.html, aperçu de partage traduit et jeu dans la bonne langue', async () => {
  for (const [l, t] of [['en', 'The Dock'], ['de', 'Der Dock']]) {
    const raw = await (await fetch(SITE + '/' + l + '/dock.html')).text(), og = (raw.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || '';
    assert(og.startsWith(t) && raw.includes('og-dock-' + l + '.jpg'), l + ' : aperçu pas traduit (relance tools/i18n-pages.py) : ' + og);
    const ctx = await newCtx('langue-' + l), page = await ctx.newPage(), bad = []; page.on('response', r => { if (r.url().startsWith(SITE) && r.status() >= 400 && !/favicon/.test(r.url())) bad.push(r.url()); });
    await page.goto(SITE + '/' + l + '/dock.html?' + new URLSearchParams({ mute: '1', debug: '1', lb: LB }), { waitUntil: 'load' });
    await page.waitForSelector('#boot', { state: 'detached', timeout: 90000 });
    const r = await page.evaluate(() => ({ lang: document.documentElement.lang, sel: document.getElementById('lang').value, title: document.title, can: document.querySelector('link[rel=canonical]').href }));
    assert(r.lang === l && r.sel === l && r.title.startsWith(t) && r.can.endsWith('/' + l + '/dock.html') && !bad.length, JSON.stringify(r) + ' fichiers absents : ' + bad.join(', '));
    await done(ctx, page);
  }
});

test('accueil du site : langue du navigateur (5 langues), et le choix du menu gagne', async () => {
  const HOME = SITE + '/' + (existsSync(path.join(ROOT, 'accueil.html')) ? 'accueil.html' : '');
  for (const [locale, h1, game] of [['en-GB', 'simulator', '/en/dock.html'], ['es-ES', 'simulador', '/es/dock.html'], ['it-IT', 'simulatore', '/it/dock.html'], ['de-DE', 'Pumpfoil-Simulator', '/de/dock.html'], ['pt-PT', 'simulator', '/en/dock.html'], ['fr-FR', 'simulateur', '/dock.html'], ['fr-CA', 'simulateur', '/dock.html']]) {
    const c = await browser.newContext({ locale }); await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort()); const p = await c.newPage(); await p.goto(HOME + '?utm=x'); await p.waitForFunction(() => document.querySelector('#s0 h1') && document.querySelector('#s0 h1').textContent);
    const r = await p.evaluate(() => ({ h1: document.querySelector('#s0 h1').textContent, game: document.querySelector('.nav .jeu').href, q: location.search, par: document.querySelector('[data-t=par]').textContent }));
    assert(r.h1.includes(h1) && r.game === SITE + game && r.q === '?utm=x', locale + ' : ' + JSON.stringify(r));
    assert(r.par === ({ es: 'Por polofoil y', it: 'Di polofoil e', de: 'Von polofoil und', fr: 'Par polofoil et' }[locale.slice(0, 2)] || 'By polofoil and') + ' Piouz - Foil House', 'signature ' + locale + ' : ' + r.par);
    /* le texte traduit est aussi dans le HTML des copies (moteurs de recherche, aperçus) */
    const L2 = locale.slice(0, 2); if (['en', 'es', 'it', 'de'].includes(L2)) { const src = await (await c.request.get(SITE + '/' + L2 + '/')).text(); assert(src.includes('data-t="par">' + r.par), 'signature pas traduite dans le HTML de /' + L2 + '/'); }
    if (locale === 'en-GB') { assert(await p.locator('.nav > .langs a[data-l=fr]').getAttribute('href') === '../?lang=fr', 'lien FR'); await p.evaluate(() => { document.querySelector('.nav > .langs').addEventListener('click', e => e.preventDefault()); document.querySelector('.nav > .langs a[data-l=fr]').click(); });
      await p.goto(HOME); await p.waitForTimeout(500); assert(/simulateur/.test(await p.locator('#s0 h1').textContent()), 'le choix FR n\'est pas gardé'); }
    await c.close();
  }
});

test('pages du simulateur sur téléphone : menu qui s\'ouvre et se ferme, rien ne dépasse', async () => {
  for (const u of ['long-distance.html', 'en/speed.html', 'es/carve.html', 'it/principiante.html', 'formules.html']) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort()); const p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.goto(SITE + '/' + u);
    await p.locator('.tb-burger').click(); assert(await p.locator('.topbar .tb-nav .tb-tab').first().isVisible(), u + ' : menu fermé'); await p.keyboard.press('Escape'); assert(!(await p.locator('.topbar .tb-nav .tb-tab').first().isVisible()), u + ' : menu resté ouvert');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u + ' dépasse en largeur'); assert(!err.length, u + ' : ' + err[0]); await c.close();
  }
});

test('accueil avec données : top 3 du jour dans l\'encart', async () => {
  await fetch(LB + '/demo', { method: 'POST' });
  const ctx = await newCtx('accueil-donnees'), page = await ctx.newPage();
  await open(page, { lang: 'fr' });
  await page.waitForSelector('#lbside:not(.hide) .lbs3 li .sc', { timeout: 15000 });
  const n = await page.locator('#lbside .lbs3 li .sc').count();
  assert(n === 3, '3 lignes attendues, obtenu ' + n);
  await done(ctx, page);
});

test('garage Carve : bouton 🏆 Classement et classement du jour', async () => {
  const ctx = await newCtx('garage'), page = await ctx.newPage();
  await open(page, { lang: 'fr' });
  await page.click('#jouer');
  await page.waitForSelector('#lbb', { state: 'visible', timeout: 10000 });
  assert(/Classement/.test(await page.locator('#lbb').innerText()), 'bouton « Classement » absent');
  await page.click('#lbb');
  await page.waitForSelector('#lbm:not(.hide) #lbl li', { timeout: 10000 });
  assert((await page.locator('#lbm .lbspot').innerText()).length > 8, 'titre de la mer du jour absent');
  assert(/Nouveau défi dans/.test(await page.locator('#lbm .lbmeta').innerText()), 'compte à rebours absent du classement');
  await page.click('#lbm .lbprv .lk');
  assert(/@foilhouse/.test(await page.locator('#lbm .lbprv small').innerText()), 'texte de confidentialité absent');
  await done(ctx, page);
});

test('défi : carte de fin (classement intégré, comparaison, série 🔥, compte à rebours, confidentialité)', async () => {
  const ctx = shared = await newCtx('defi'), page = await ctx.newPage(); ctx.page = page;
  await open(page, { lang: 'fr', mode: 'carve' });
  await play(page, 52000);
  const E = page.locator('#elb');
  assert(await E.locator('.emini li').count() >= 3, 'mini-classement trop court');
  assert((await E.locator('.ecmp').innerText()).length > 10, 'phrase de comparaison absente');
  assert(await E.locator('.eform input:not(.ecode)').isVisible(), 'champ pseudo absent');
  const stk = await E.locator('.estk').innerText();
  assert(/🔥/.test(stk) && /Nouveau défi dans/.test(stk), 'ligne série / compte à rebours : ' + stk);
  await toastTrace(page);
  await clickable(page, END_BTNS, 'carte de fin avant envoi', 6);
  await E.locator('.eform .lbprv .lk').click();
  assert(/@foilhouse/.test(await E.locator('.eform .lbprv small').innerText()), 'confidentialité');
  await clickable(page, END_BTNS, 'carte de fin, confidentialité ouverte', 6);
  await noGhost(page, 'carte de fin');
});

test('défi : pseudo libre, aucun code demandé (« Score envoyé »)', async () => {
  const page = shared.page, E = page.locator('#elb');
  await E.locator('.eform input:not(.ecode)').fill('foilhouse');
  assert(!(await E.locator('.ecode').isVisible()), 'le jeu demande encore un code');
  await E.locator('.eform > button:not(.eno)').first().click();
  await waitLbo(page, /Score envoyé/);
  await clickable(page, END_BTNS, 'carte de fin après envoi accepté', 4);
  assert(/@foilhouse/.test(await E.locator('.emini li.me').innerText()), 'ma ligne absente du mini-classement');
});

test('défi : carte story 1080x1920 (PNG téléchargé)', async () => {
  const page = shared.page;
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#eshare')]);
  const f = path.join(OUT, 'story.png'); await dl.saveAs(f);
  const b = readFileSync(f), w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  assert(b.slice(1, 4).toString() === 'PNG' && w === 1080 && h === 1920, 'PNG 1080x1920 attendu, obtenu ' + w + 'x' + h);
  assert(b.length > 150000, 'image presque vide (' + b.length + ' octets)');
  /* le contenu : rendu à nouveau dans la page, pixels du score et du bandeau « Bats-moi » non vides */
  const px = await page.evaluate(() => { const k = window.__dockShare(), c = k.getContext('2d'), at = (x, y) => Array.from(c.getImageData(x, y, 1, 1).data); let pill = null; for (let y = 1100; y < 1900 && !pill; y += 4) { const p = at(540, y); if (p[0] > 200 && p[1] > 150 && p[2] < 120) pill = [y].concat(p); } return { pill, card: at(120, 900) }; });
  /* le bandeau jaune est cherché sur toute la moitié basse : sa hauteur dépend des lignes affichées (série 🔥 ou non) */
  assert(px.pill, 'bandeau « Bats-moi » absent de la moitié basse de l\'image');
});

test('défi : score invraisemblable refusé avec un message clair', async () => {
  const page = shared.page;
  await play(page, 5000000);
  await waitLbo(page, /hors des limites du classement, pas enregistré/);
  assert(!/invraisemblable|refusé/i.test(await lbo(page)), 'message de refus accusateur : ' + await lbo(page));
  /* après un refus, les boutons de fin restent utilisables (retour de joueur : « seule la touche Échap permet de sortir ») */
  await toastTrace(page);
  await clickable(page, END_BTNS, 'carte de fin après refus', 6);
  await noGhost(page, 'carte de fin après refus');
  await page.locator('#elb .eno').click();
  await clickable(page, END_BTNS, 'carte de fin, jouer sans classement', 4);
  for (const b of ['#eshare', '#eagain', '#emenu']) await page.click(b, { trial: true, timeout: 12000 });   /* machine lente : 3 s ne suffisaient pas toujours à Safari */
  await page.click('#emenu');
  await page.waitForSelector('#endc.hide', { state: 'attached', timeout: 5000 });
  await done(shared, page);
});

/* retour de joueur : « l'encart du défi est au-dessus des réglages de la houle et du stab, on ne peut pas les modifier » */
/* saison 2 : même poids pour tous en Carve. La page est mise au jour voulu (defiday) ; le classement est simulé ici, celui des autres tests reste au jour réel */
const S1 = [['ces.un', 196716], ['bad.deux', 172070], ['mod.trois', 160000], ['ed.quatre', 150260]].map(([pseudo, score], i) => ({ rank: i + 1, pseudo, score, brand: 'Axis', wing: 'Surge 1010', day: '2026-12-28' }));
async function saisonCtx(nom, vp, ancien = true, tel = false) {
  const ctx = await newCtx(nom, vp, false, tel, true); ctx.vus = []; ctx.envois = [];
  await ctx.route(u => u.href.startsWith(LB + '/top') || u.href.startsWith(LB + '/score'), r => { const u = new URL(r.request().url()), per = u.searchParams.get('period'); ctx.vus.push(per || 'jour');
    const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
    if (u.pathname === '/score') { ctx.envois.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify({ ok: true, rank: 1, best: 52000, improved: true }) }); }
    r.fulfill({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify(per ? { period: per, rows: per === 's1' ? S1.slice(0, +u.searchParams.get('n')) : [] } : { day: u.searchParams.get('day'), rec: null, yday: null, total: 0, rows: [] }) }); });
  if (ancien) await ctx.addInitScript(() => { try { localStorage.setItem('dock-lb-pseudo', 'ancien.joueur'); localStorage.setItem('dock-best', JSON.stringify({ 'Axis Surge 1010': 1 })); } catch (e) {} });
  return ctx;
}
test('saison 2 : 65 kg pour tous en Carve, poids libre ailleurs, et le poids part avec le score', async () => {
  const ctx = await saisonCtx('saison2', { width: 1280, height: 800 }, false), page = await ctx.newPage();
  const mode = k => page.evaluate(k => document.querySelector('#tabs [data-k=' + k + ']').click(), k), kg = () => page.evaluate(() => [window.__dockST.kg, document.getElementById('kg').hidden, document.getElementById('kgn').hidden, document.getElementById('kgv').textContent]);
  const regle = v => page.evaluate(v => { const i = document.getElementById('kg'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, v), egal = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), m + ' : ' + JSON.stringify(a));
  await open(page, { lang: 'fr', mode: 'carve', defiday: '2027-01-03' });
  await mode('vite'); await regle(50); await mode('carve'); egal(await kg(), [50, false, true, '50'], 'la veille, le poids doit rester libre en Carve');
  /* minuit passe, page restée ouverte : la partie suivante est à 65 kg */
  await page.evaluate(() => window.__dockDefiDay('2027-01-05')); await play(page, 52000);
  egal(await page.evaluate(() => window.__dockTest().kg), 65, 'poids de la partie après minuit'); egal(await kg(), [65, true, false, '65'], 'réglages en Carve');
  assert(!(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('dock-best'))).some(k => !/· S2$/.test(k)))), 'record personnel rangé avec ceux de la saison 1');
  await page.locator('#elb .eform input:not(.ecode)').fill('saison.deux'); await page.locator('#elb .eform > button:not(.eno)').first().click(); await waitLbo(page, /Score envoyé/);
  egal([ctx.envois.length, ctx.envois[0].kg, ctx.envois[0].day], [1, 65, '2027-01-05'], 'envoi du score');
  await page.click('#emenu'); await mode('vite'); egal(await kg(), [50, false, true, '50'], 'le poids du joueur doit revenir en Vitesse');
  await mode('carve'); egal(await kg(), [65, true, false, '65'], 'retour en Carve'); await done(ctx, page);
});
/* les lacs et Kühlungsborn ne comptent jamais au classement et sont réglés pour 80 kg : la saison 2 n'y touche pas */
test('saison 2 : 65 kg à Maguelone et à Carnon seulement, les lacs et Kühlungsborn gardent le poids du joueur et ses records', async () => {
  const ctx = await saisonCtx('saison2-spots', { width: 1000, height: 700 }, false), page = await ctx.newPage(), vu = [];
  const kg = () => page.evaluate(() => [window.__dockST.kg, document.getElementById('kg').hidden].join());
  await open(page, { lang: 'fr', mode: 'carve', spot: 'aix', defiday: '2027-01-05' }); await page.waitForFunction(() => window.__spot && window.__spot() && window.__spot().name === 'aix'); vu.push(await kg());
  for (const k of ['', 'kuhlungsborn', 'carnon', 'annecy']) { await page.evaluate(k => window.__spotSet(k), k); await page.waitForFunction(k => ((window.__spot() || {}).name || '') === k, k); vu.push(await kg()); }
  assert(vu.join(' ') === '80,false 65,true 80,false 65,true 80,false', 'poids par spot (aix, Maguelone, Kühlungsborn, Carnon, annecy) : ' + vu.join(' '));
  await page.evaluate(() => document.getElementById('test').click()); await finLibre(page, 21000);   /* partie libre : pas de classement sur la carte de fin */
  const cles = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('dock-best') || '{}'))); assert(cles.length === 1 && / @annecy$/.test(cles[0]), 'record du lac rangé ailleurs : ' + cles); await done(ctx, page);
});
test('saison 2 : annoncée une seule fois aux anciens joueurs, jamais aux nouveaux, palmarès de la saison 1 consultable', async () => {
  const ctx = await saisonCtx('saison2-annonce', { width: 1280, height: 800 }), page = await ctx.newPage(), q = { lang: 'fr', defiday: '2027-01-05' };
  await open(page, q); await page.waitForSelector('#lbside:not(.hide)'); assert(/Saison 2 : tout le monde à 65 kg/.test(await page.locator('#lbside').innerText()), 'saison 2 absente de l\'accueil');
  await page.click('#jouer'); await page.waitForSelector('#s2m .lbl li:nth-child(3)'); const carte = await page.locator('#s2m').innerText();
  assert(/Saison 1 terminée, place à la saison 2/.test(carte) && /65 kg/.test(carte) && /@ces\.un/.test(carte), 'carte incomplète : ' + carte); await clickable(page, ['#s2go', '#s2see'], 'annonce', 2);
  await page.click('#s2see'); await page.waitForSelector('#lbm:not(.hide) #lbl li:nth-child(5)'); assert(await page.locator('#s2m').count() === 0, 'la carte reste');
  const pal = await page.locator('#lbl').innerText(); assert(/chacun choisissait son poids/.test(pal) && /🥇/.test(pal) && /@ed\.quatre/.test(pal) && ctx.vus.includes('s1'), 'palmarès : ' + pal);
  await page.click('#lbta'); await page.waitForFunction(() => /sois le premier/.test(document.getElementById('lbmsg').textContent)); assert(await page.locator('#lbta').innerText() === 'Saison 2', 'nom de l\'onglet');
  await page.keyboard.press('Escape'); await open(page, q); await page.click('#jouer'); await page.waitForSelector('#lbb', { state: 'visible' }); assert(await page.locator('#s2m').count() === 0, 'annonce montrée deux fois'); await done(ctx, page);
  const neuf = await saisonCtx('saison2-nouveau', { width: 1280, height: 800 }, false), p2 = await neuf.newPage(); await open(p2, q); await p2.click('#jouer'); await p2.waitForSelector('#lbb', { state: 'visible' }); assert(await p2.locator('#s2m').count() === 0, 'annonce montrée à un nouveau joueur'); await done(neuf, p2);
});
/* demande de Paul (01/01/2027) : « annoncer sur le site "fin de la saison 1 et expliquer les changements sur une pop up" » */
test('saison 2, avant : « fin de la saison 1 » et les changements expliqués une seule fois, puis la saison 2 le jour venu ; classements et poids inchangés', async () => {
  const ctx = await saisonCtx('saison1-fin', { width: 1280, height: 800 }), page = await ctx.newPage(); await open(page, { lang: 'fr', defiday: '2027-01-03' }); await page.click('#jouer'); await page.waitForSelector('#lbb', { state: 'visible' });
  await page.waitForSelector('#s2m .lbl li:nth-child(3)'); const av = await page.locator('#s2m').innerText(); for (const r of [/Fin de la saison 1 dimanche soir/, /Saison 2 dès lundi : 65 kg pour tout le monde à Maguelone et à Carnon/, /repartent de zéro/, /Prof Foil/]) assert(r.test(av), 'annonce incomplète, ' + r + ' : ' + av); assert(!/[{}]/.test(av), 'texte mal rempli : ' + av); await page.screenshot({ path: path.join(OUT, 'saison1-annonce.png') });
  await page.click('#s2see'); await page.waitForSelector('#lbm:not(.hide)'); assert(await page.locator('#s2m').count() === 0 && await page.evaluate(() => document.getElementById('lbta').classList.contains('on')), 'le bouton n\'ouvre pas le classement de la saison 1');
  assert(/Saison 2 le lundi 4 janvier/.test(await page.locator('#lbm .lbs2').innerText()), 'date absente'); assert(!(await page.locator('#lbtp').isVisible()) && await page.locator('#lbta').innerText() === 'Tous les temps', 'onglets changés trop tôt');
  const p2 = await ctx.newPage(); await open(p2, { lang: 'fr', defiday: '2027-01-02' }); await p2.click('#jouer'); await p2.waitForSelector('#lbb', { state: 'visible' }); assert(await p2.locator('#s2m').count() === 0, 'fin de saison annoncée deux fois'); assert(await p2.evaluate(() => !document.getElementById('kg').hidden), 'poids fixé avant la saison 2');
  const p3 = await ctx.newPage(); await open(p3, { lang: 'fr', defiday: '2027-01-04' }); await p3.click('#jouer'); await p3.waitForSelector('#s2m'); assert(/Saison 1 terminée, place à la saison 2/.test(await p3.locator('#s2m').innerText()), 'saison 2 pas annoncée à qui a vu la fin de la saison 1');
  const nf = await saisonCtx('saison1-nouveau', { width: 1280, height: 800 }, false), p4 = await nf.newPage(); await open(p4, { lang: 'fr', defiday: '2027-01-02' }); await p4.click('#jouer'); await p4.waitForSelector('#lbb', { state: 'visible' }); assert(await p4.locator('#s2m').count() === 0, 'annonce montrée à un nouveau joueur'); await nf.close(); await done(ctx, p3);
});
for (const [w, h] of [[568, 320], [540, 375]]) test('saison 2 sur téléphone ' + w + 'x' + h + ' : annonce et onglets tiennent, dans les 5 langues', async () => {
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const ctx = await saisonCtx('saison2-tel-' + w + l, { width: w, height: h }, true, true), page = await ctx.newPage(); await open(page, { lang: l, defiday: '2027-01-02' });
    await page.evaluate(() => document.querySelector('#tabs [data-k=carve]').click()); await page.waitForSelector('#s2m .lbl li:nth-child(3)'); await clickable(page, ['#s2go', '#s2see'], 'fin de saison ' + l, 2);
    assert(await page.evaluate(() => { const w = document.querySelector('#s2m .lbw'); return w.scrollHeight <= w.clientHeight + 1; }), 'fin de saison ' + l + ' : il faut faire défiler'); await page.screenshot({ path: path.join(OUT, 'saison1-' + w + '-' + l + '.png') });
    await open(page, { lang: l, defiday: '2027-01-05' });
    await page.evaluate(() => document.querySelector('#tabs [data-k=carve]').click()); await page.waitForSelector('#s2m .lbl li:nth-child(3)'); await clickable(page, ['#s2go', '#s2see'], 'annonce ' + l, 2);
    assert(await page.evaluate(() => { const w = document.querySelector('#s2m .lbw'); return w.scrollHeight <= w.clientHeight + 1; }), 'annonce ' + l + ' : il faut faire défiler'); await page.screenshot({ path: path.join(OUT, 'saison2-' + w + '-' + l + '.png') });
    await page.click('#s2see'); await page.waitForSelector('#lbm:not(.hide) #lbl li:nth-child(5)');
    const t = await page.evaluate(() => [...document.querySelectorAll('.lbtabs button')].filter(b => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight > 40).map(b => b.textContent)); assert(!t.length, 'onglets coupés en ' + l + ' : ' + t.join(', ')); await page.screenshot({ path: path.join(OUT, 'palmares-' + w + '-' + l + '.png') }); await done(ctx, page); }
});

test('réglages 1920x910, 1280x800, 1024x768 : panneau houle/stab/poids entièrement cliquable, encart du défi masqué', async () => {
  await fetch(LB + '/demo', { method: 'POST' });
  const ctx = await newCtx('reglages', { width: 1920, height: 910 }), page = await ctx.newPage();
  await open(page, { lang: 'fr' });
  await noGhost(page, 'accueil');
  await page.evaluate(() => document.querySelector('#tabs [data-k=carve]').click());
  await page.waitForSelector('#lbb', { state: 'visible', timeout: 15000 });
  await toastTrace(page);
  /* la bulle de la Prof apparaît en fondu : on attend la fin de l'animation d'entrée */
  await page.waitForTimeout(2500);
  for (const [w, h] of [[1920, 910], [1280, 800], [1024, 768]]) {   /* même page, trois tailles d'écran : un seul chargement de la 3D */
  await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
  await noGhost(page, 'garage ' + w);
  await clickable(page, ['#prev', '#next', '#gmoreb', '#lbb', '#duob'], 'garage', 5);
  await page.click('#gmoreb'); await clickable(page, ['#gmenu > *'], 'menu ⋯', 4);
  await page.click('#setb'); assert(await page.evaluate(() => document.getElementById('gmenu').classList.contains('hide') && document.body.classList.contains('showset')), 'le menu ⋯ ne se ferme pas ou les réglages ne s\'ouvrent pas');
  await clickable(page, ['.set button', '.set input', '.set select'], 'panneau de réglages ouvert', 6);
  await page.click('#gmoreb');
  assert(await page.evaluate(() => !document.body.classList.contains('showset')), 'réglages pas refermés');
  await page.screenshot({ path: path.join(OUT, 'reglages-' + w + '.png') });
  }
  await done(ctx, page);
});

test('vrai site simulé (nom d\'hôte non local) : ?debug=1 sans effet, classement de prod par défaut', async () => {
  const ctx = await newCtx('prod-like', undefined, true), page = await ctx.newPage();
  await page.goto('http://' + PROD_HOST + ':' + (P0 + 1) + '/' + PAGE + '?' + new URLSearchParams({ mute: '1', debug: '1', lang: 'fr' }), { waitUntil: 'load' });
  await page.waitForSelector('#boot', { state: 'detached', timeout: 90000 });
  const h = await page.evaluate(() => ({ dbg: window.DOCK_DBG, hooks: Object.keys(window).filter(k => /^__(dock|gl|scene|cam|vid|cls|drops|QUAL|BLOOM)/.test(k)) }));
  assert(h.dbg === false && !h.hooks.length, 'crochets de test exposés hors local : ' + JSON.stringify(h));
  /* sans ?lb=, le jeu vise le vrai Worker : ces appels sont interceptés ici (réponse 503 locale), rien ne sort */
  await page.waitForTimeout(3000);
  assert(ctx.prodCalls.every(q => /^GET https:\/\/dock-leaderboard\.foilhouse\.workers\.dev\/top\?/.test(q)), 'appels inattendus : ' + JSON.stringify(ctx.prodCalls.slice(0, 3)));
  await done(ctx, page);
});

/* téléphone couché, 5 langues : carte de fin entière à l'écran, aucun texte manquant */
for (const lang of ['fr', 'en', 'es', 'it', 'de']) test('mobile 812x375 [' + lang + '] : carte de fin sans débordement ni texte manquant', async () => {
  const ctx = await newCtx('mobile-' + lang, { width: 812, height: 375 }), page = await ctx.newPage();
  await ctx.addInitScript(() => { try { localStorage.setItem('dock-lb-pseudo', 'e2e.rider'); localStorage.setItem('dock-lb-tok', 'e2etoken0123456789ab'); } catch (e) {} });   // même appareil pour les 5 langues : même jeton, donc même propriétaire du pseudo
  await open(page, { lang, mode: 'carve' });
  await play(page, 41000);
  await page.waitForSelector('#elb .lbo.ok', { timeout: 10000 });
  await toastTrace(page);
  await clickable(page, END_BTNS, 'carte de fin mobile', 4);
  const r = await page.evaluate(() => { const e = document.getElementById('endc'), b = e.getBoundingClientRect(), over = [...e.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1); }).map(x => x.className || x.tagName).slice(0, 5);
    return { b: [b.top, b.bottom, b.left, b.right], over, txt: e.innerText }; });
  assert(!/undefined|NaN|\{[a-z]+\}/.test(r.txt), 'texte manquant : ' + (r.txt.match(/.{0,40}(undefined|NaN|\{[a-z]+\}).{0,40}/) || [])[0]);
    /* la carte est inclinée (skew) : sa boîte déborde de quelques pixels par construction ; le contenu, lui, doit tenir */
  assert(r.b[0] >= -1 && r.b[1] <= 376 && r.b[2] >= -8 && r.b[3] <= 820 && !r.over.length, 'carte de fin hors écran : ' + JSON.stringify(r));
  await done(ctx, page);
});

/* vrai écran tactile : corrections mobiles déjà effacées une fois par une PR partie d'une vieille copie de dock.html (#38), d'où ces contrôles */
for (const [w, h] of [[750, 342], [568, 320]]) test('tactile ' + w + 'x' + h + ' : départ pleine largeur, textes lisibles, message sous le rider, carte de fin qui défile au doigt', async () => {
  const ctx = await newCtx('tactile-' + w, { width: w, height: h }, false, true), page = await ctx.newPage();
  await open(page, { lang: 'fr', mode: 'carve' });
  assert(await page.evaluate(() => document.body.classList.contains('touch')), 'mode tactile non détecté');
  assert(await page.evaluate(() => getComputedStyle(document.getElementById('objp')).visibility) === 'hidden', 'liste des objectifs ouverte toute seule');
  await page.evaluate(() => document.getElementById('test').click());
  await page.waitForSelector('#beat:not(.hide)', { state: 'attached', timeout: 20000 });
  const b = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), l = r('#beat .lane'); return { beat: r('#beat').width, lane: l.width, note: r('#beat .note').height }; });
  /* le panneau prend toute la largeur à gauche du gros bouton (118 px) */ assert(b.beat > w - 145 && b.lane > w - 175 && b.note >= 30, 'bandeau de départ trop petit : ' + JSON.stringify(b));
  /* en vol : compteurs et message affichés comme après un vrai décollage */
  const v = await page.evaluate(() => { const $ = i => document.getElementById(i), t = $('toast'); $('beat').classList.add('hide'); $('nfs').classList.remove('hide'); $('wl1').textContent = 'ÇA FREINE'; $('wl2').textContent = 'Ça descend : laisse filer';
    t.textContent = 'Lis la houle : regarde la vague arriver et place-toi devant la crête. Une série plus grosse arrive toutes les 25 s.'; t.classList.add('on');
    const px = e => parseFloat(getComputedStyle(e).fontSize) * e.getBoundingClientRect().width / e.offsetWidth, R = e => e.getBoundingClientRect(), hit = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
    const o = { kmh: px(document.querySelector('.nfs-gauge small')), score: px($('nsl')), houle: px($('wl2')), haut: R(t).top / innerHeight, bas: R(t).bottom, pouces: ['tl', 'tr', 'tp'].filter(i => hit(R(t), R($(i)))), jauge: hit(R($('nfs')), R($('tp'))), fil: (() => { const f = $('ofeed'), d = document.createElement('div'); d.textContent = '✅ Petit carve (50°) +2 000'; f.prepend(d); const q = R(f).height; d.remove(); return q; })() }; t.classList.remove('on'); return o; });
  assert(Math.min(v.kmh, v.score, v.houle) >= 9.5, 'texte illisible en vol : ' + JSON.stringify(v));
  assert(v.haut > 0.7 && v.bas <= h && !v.pouces.length && !v.jauge && v.fil < 60, 'message ou compteur mal placé : ' + JSON.stringify(v));
  await play(page, 41000);
  await page.waitForTimeout(800);
  if (!CHROME) {   /* le glissement réel du doigt n'est simulable que dans Chromium : ici, la carte doit au moins pouvoir défiler jusqu'en bas */
    const e = await page.evaluate(() => { const c = document.getElementById('endc'); c.scrollTop = 1e5; return { top: c.scrollTop, max: c.scrollHeight - c.clientHeight, o: getComputedStyle(c).overflowY }; });
    assert(e.max <= 0 || (e.top > e.max * 0.8 && /auto|scroll/.test(e.o)), 'la carte de fin ne défile pas : ' + JSON.stringify(e)); await done(ctx, page); return; }
  const cdp = await ctx.newCDPSession(page), x = w * 0.62, y = h * 0.75, touch = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: dy === null ? [] : [{ x, y: y - dy }] });
  await touch('touchStart', 0); for (let q = 1; q <= 12; q++) { await touch('touchMove', q * 15); await page.waitForTimeout(16); } await touch('touchEnd', null);
  await page.waitForTimeout(500);
  const e = await page.evaluate(() => { const c = document.getElementById('endc'); return { top: c.scrollTop, max: c.scrollHeight - c.clientHeight }; });
  assert(e.max <= 0 || e.top > e.max * 0.8, 'la carte de fin ne défile pas au doigt : ' + JSON.stringify(e));
  await done(ctx, page);
});

/* capture d'un joueur (23/12) : défi lancé depuis l'accueil, puis retour : la Prof et le garage s'affichaient l'un sur l'autre et cachaient « Tester dans la vague » */
test('à plusieurs : même mer, l\'autre rider est affiché, chrono personnel, départ de l\'autre', async () => {
  const ctx = await newCtx('plusieurs', { width: 900, height: 600 }), page = await ctx.newPage(), got = []; let sock = null, file = null;
  /* faux relais en mémoire, avec un faux joueur qui renvoie nos propres positions décalées de 3 m (une deuxième fenêtre 3D serait trop lourde en rendu logiciel) */
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { sock = ws; const say = o => { const x = JSON.stringify(o); if (file && o.k === 's') file.push(x); else ws.send(x); }, rd = { at: Date.now() - 60000, seed: 7, H: 1 };
    say({ k: 'room', room: 'testeau2', me: 'moimoi22', slot: 1, cc: 'FR', now: Date.now(), rd, ps: [{ id: 'fauxfaux', nm: 3, cc: 'IT', p: 'Testeur.Foil', d: { b: 'Inconnue', w: 'X' }, best: 50 }] });
    ws.onMessage(msg => { const m = JSON.parse(msg); got.push(m.k); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'play') say({ k: 'go', rd });
      else if (m.k === 's') say({ k: 's', f: 'fauxfaux', a: m.a.map(p => p.map((v, i) => i === 3 || i === 9 ? v + 3 : v)) }); }); });
  await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  assert(!(await page.evaluate(() => !!window.__DUO)), 'le module est chargé avant le clic');
  /* nouveau joueur : un seul appui, la partie part (retour Paul : personne ne comprenait qu'il fallait encore appuyer sur « À l'eau ! ») */
  await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.duo && t.fN !== undefined; }, null, { timeout: 20000 });
  assert(!got.includes('play') || got.filter(k => k === 'play').length === 1, 'plusieurs départs demandés : ' + got);
  assert((await page.evaluate(() => window.__dockTest().fT)) > 1055, 'la mer commune n\'est pas reprise en route');
  assert((await page.locator('#ntime').textContent()) === '2:00', 'le chrono n\'est pas personnel');
  await page.waitForFunction(() => [...window.__DUO.ps.values()].some(q => q.opp && q.V.foil.visible), null, { timeout: 30000 });
  assert(await page.evaluate(() => [...document.querySelectorAll('.duot')].some(e => /@Testeur\.Foil/.test(e.textContent))), 'le nom du classement n\'est pas affiché');
  /* réseau bloqué 0,6 s, puis tout arrive d'un coup : la marge de l'autre rider s'allonge en douceur (12 % au plus), il ne se met pas au ralenti */
  await page.waitForTimeout(1500); const marge = page.evaluate(() => new Promise(ok => { const p = [...window.__DUO.ps.values()][0], L = [], t0 = performance.now(), f = () => { const t = performance.now(); L.push([t, p.delay]); if (t - t0 < 3500) return requestAnimationFrame(f);
    let pire = 0, im = 0; for (let i = 1; i < L.length; i++) im = Math.max(im, L[i][0] - L[i - 1][0]);   /* l'heure lue ici et celle du jeu diffèrent d'une image au plus : sur une machine lente (7 images par seconde) cela comptait pour un ralentissement */
    for (let i = 0; i < L.length; i++) { const k = L.findIndex(q => q[0] >= L[i][0] + 600); if (k > 0) pire = Math.max(pire, (L[k][1] - L[i][1]) / (L[k][0] - L[i][0] + im)); } ok({ pire, im, hausse: Math.max(...L.map(q => q[1])) - L[0][1], images: L.length }); }; f(); }));
  file = []; await page.waitForTimeout(600); { const q = file; file = null; for (const x of q) sock.send(x); } const lent = await marge;
  /* la hausse dépend du nombre d'images (pas de temps du jeu plafonné) : sous 10 images par seconde la marge peut déjà couvrir le retard, elle n'a alors pas à grandir ; le ralentissement, lui, est toujours contrôlé */
  assert((lent.hausse > 20 || lent.images < 35) && lent.pire < 0.13, 'un paquet en retard ralentit trop l\'autre rider : ' + JSON.stringify(lent));
  sock.send(JSON.stringify({ k: 'out', id: 'fauxfaux' })); await page.waitForFunction(() => window.__DUO.ps.size === 0, null, { timeout: 15000 });
  assert(got.includes('s'), 'aucune position envoyée');
  assert(await page.evaluate(() => { const D = window.__dockDEFI(), t = window.__dockTest(), O = window.__dockDefiOf(new Date().toISOString().slice(0, 10), ''); return D.duo && D.seed === O.seed && D.wave === O.wave && t.defi === D.day && !!t.lb; }), 'la partie multijoueur doit être le défi du jour, comptée au classement');
  await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest(), null, { timeout: 15000 });
  await done(ctx, page);
});

test('à plusieurs : départ en un clic, et en solo si le serveur est plein', async () => {
  const ctx = await newCtx('plusieurs-plein', { width: 900, height: 600 }), page = await ctx.newPage();
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => ws.send(JSON.stringify({ k: 'no', why: 'busy' })));
  await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  assert(/C'est parti !\s+Jouer en ligne/.test(await page.locator('#duob').innerText()) && !(await page.locator('#test').isVisible()), '« C\'est parti ! » doit être le seul gros bouton en Carve');
  await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.duo; }, null, { timeout: 20000 });
  assert(await page.evaluate(() => !!window.__dockDEFI() && !window.__dockDEFI().duo), 'le solo de secours doit être le défi du jour');
  await done(ctx, page);
});

/* un premier score vient d'être publié : au départ suivant, les autres voient le vrai nom, sans recharger la page */
test('à plusieurs : le nom du classement est donné à la connexion, et dès le départ qui suit le premier score publié', async () => {
  for (const connu of [true, false]) { const ctx = await newCtx('nom-' + connu, { width: 900, height: 600 }), page = await ctx.newPage(), dits = []; let faits = 0;
    await ctx.addInitScript(c => { if (c) { localStorage.setItem('dock-lb-pseudo', 'vrai.nom'); localStorage.setItem('dock-lb-tok', 'jetondetestjetondetest01'); } }, connu);
    await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { const say = o => ws.send(JSON.stringify(o)); say({ k: 'room', room: 'testeau2', me: 'moimoi22', slot: 0, cc: 'FR', now: Date.now(), rd: null, ps: [] });
      ws.onMessage(msg => { const m = JSON.parse(msg); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'me') { dits.push(m.p); say({ k: 'nom', id: 'moimoi22', p: m.p }); } else if (m.k === 'play') { faits++; say({ k: 'go', rd: { at: Date.now() + 200, seed: 7, H: 1 } }); } }); });
    await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' }); await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.duo && t.fN !== undefined && t.lb && t.lb.tk; }, null, { timeout: 20000 });
    assert(dits.join() === (connu ? 'vrai.nom' : ''), 'nom donné à la connexion : « ' + dits.join() + ' » (connu : ' + connu + ')');
    if (!connu) await page.evaluate(() => { localStorage.setItem('dock-lb-pseudo', 'tout.neuf'); localStorage.setItem('dock-lb-tok', 'jetondetestjetondetest02'); });
    await play(page, 43000); await page.locator('#eagain').click(); for (let i = 0; i < 60 && faits < 2; i++) await page.waitForTimeout(100);
    assert(faits === 2 && dits.join() === (connu ? 'vrai.nom' : 'tout.neuf'), 'au départ suivant : « ' + dits.join() + ' », départs : ' + faits); await done(ctx, page); }
});

test('carte de fin sur une petite fenêtre d\'ordinateur : rien ne sort de l\'écran, les boutons se cliquent sans défiler', async () => {
  for (const [w, h] of [[900, 600], [1280, 620], [500, 780]]) { const ctx = await newCtx('fin-petit-' + w, { width: w, height: h }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => document.getElementById('test').click()); await play(page, 43000); await page.waitForTimeout(700);
    const r = await page.evaluate(() => { const c = document.getElementById('endc'), b = c.getBoundingClientRect(), fil = document.getElementById('ofeed'), f = fil && fil.offsetWidth ? fil.getBoundingClientRect() : null, gene = !!f && f.right > b.left + 20 && f.bottom > b.top && f.top < b.bottom, vu = [...c.querySelectorAll('.erow button')].filter(e => e.offsetWidth).map(e => { const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return e.id + ':' + (t && e.contains(t) ? 'ok' : 'caché'); }); c.scrollTop = 0; const t = document.getElementById('etitle').getBoundingClientRect(); return { haut: Math.round(b.top), bas: Math.round(innerHeight - b.bottom), titre: Math.round(t.top), gene, vu }; });
    assert(r.haut >= 0 && r.bas >= 0 && r.titre >= 0, w + '×' + h + ' : la carte dépasse : ' + JSON.stringify(r)); assert(!r.gene, w + '×' + h + ' : les objectifs passent sur la carte'); assert(r.vu.length >= 2 && r.vu.every(x => x.endsWith('ok')), w + '×' + h + ' : bouton inaccessible : ' + JSON.stringify(r)); await done(ctx, page); }
});

/* relecture : en 568x320, « Garage » sortait de l'écran. Chaque spot, 5 langues, petits téléphones couchés : tous les boutons se voient et se touchent sans défiler, aucun texte coupé */
for (const [spot, plein] of [['maguelone', 0], ['maguelone', 1], ['carnon', 0], ['aix', 0], ['annecy', 0], ['kuhlungsborn', 0]]) test('carte de fin sur un petit téléphone, ' + spot + (plein ? ' avec un classement plein' : '') + ' : tous les boutons dans l\'écran, dans chaque langue', async () => {
  /* sans carte graphique (GitHub), les deux langues les plus longues suffisent */ const pb = []; for (const lang of GPU ? ['fr', 'en', 'es', 'it', 'de'] : ['fr', 'de']) { const ctx = await newCtx('fin-tel-' + spot + '-' + lang, { width: 568, height: 320 }, false, true), page = await ctx.newPage(); if (plein) await ctx.route(LB + '/top*', q => q.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ rows: [180, 170, 160, 150, 140, 130, 120, 110].map((n, i) => ({ pseudo: 'rideuse_du_large_' + i, score: n*1000 })), rec: { score: 190000 } }) })); await open(page, { lang, mode: 'carve', spot, duosrv: 'ws://localhost:9' }); await page.waitForFunction(k => k === 'maguelone' ? !window.__spot() : window.__spot() && window.__spot().name === k, spot, { timeout: 20000 });
    await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    await page.evaluate(() => { const t = window.__dockTest(); window.__dockFly(t.x || 0, (t.z || 0) - 12, 0.4); Object.assign(t, { manual: true, mt0: t.fN - 121000, score: 123456, turns: 31, pumps: 120, airT: 98, vmax: 7.4, falls: 12, wkT: 26 }); }); await page.waitForSelector('#endc:not(.hide)', { timeout: 30000 }); await page.waitForTimeout(700);
    for (const [w, h] of [[568, 320], [540, 375], [667, 331], [667, 375], [640, 360]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(120);
      const r = await page.evaluate(() => { const c = document.getElementById('endc'), F = [], b = c.getBoundingClientRect(); c.scrollTop = 0; if (b.top < 0 || b.left < 0 || b.right > innerWidth || b.bottom > innerHeight) F.push('carte hors de l\'écran'); let n = 0;
        for (const e of c.querySelectorAll('button, input, #etitle, #escore')) { const q = e.getBoundingClientRect(), nom = e.id || e.className || e.tagName; if (!q.width || getComputedStyle(e).visibility !== 'visible') continue; n++; const x = (q.left + q.right)/2, y = (q.top + q.bottom)/2, t = document.elementFromPoint(x, y); if (q.top < b.top || q.bottom > b.bottom || q.left < b.left || q.right > b.right || q.bottom > innerHeight) F.push(nom + ' hors de la carte'); else if (!t || !(e.contains(t) || t.contains(e))) F.push(nom + ' caché'); if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) F.push(nom + ' coupé'); if (e.tagName === 'BUTTON' && e.closest('.erow') && q.height < 26) F.push(nom + ' trop bas (' + Math.round(q.height) + ' px)'); }
        return { F, n, reste: c.scrollHeight - c.clientHeight, defi: c.classList.contains('defi') }; });
      if (r.n < 5) pb.push(lang + ' ' + w + 'x' + h + ' : il manque des boutons'); if (r.F.length) pb.push(lang + ' ' + w + 'x' + h + (r.defi ? ' défi' : '') + ' : ' + r.F.join(', ')); } await done(ctx, page); }
  assert(!pb.length, pb.length + ' cas : ' + pb.join(' | '));
});
/* pannes du serveur multijoueur : la partie en cours continue et son score est publié au classement du jour (faux relais et faux classement) */
for (const [panne, tag, casse] of [
  ['serveur qui tombe', 'coupure', (ws, say) => ws.close({ code: 1011 })],
  ['limite du jour atteinte', 'limite', (ws, say) => { say({ k: 'no', why: 'day' }); ws.close({ code: 4001 }); }]
]) test('à plusieurs, panne en pleine partie (' + panne + ') : la partie continue, le score est publié', async () => {
  const ctx = await newCtx('panne-' + tag, { width: 900, height: 600 }), page = await ctx.newPage(), nom = 'panne.' + tag; let sock = null, mort = false;
  await ctx.addInitScript(n => { localStorage.setItem('dock-lb-pseudo', n); }, nom);
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { if (mort) { ws.close({ code: 1011 }); return; } sock = ws; const say = o => ws.send(JSON.stringify(o));
    say({ k: 'room', room: 'testeau2', me: 'moimoi22', slot: 0, cc: 'FR', now: Date.now(), rd: null, ps: [] });
    ws.onMessage(msg => { const m = JSON.parse(msg); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'play') say({ k: 'go', rd: { at: Date.now() + 200, seed: 7, H: 1 } }); }); });
  await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.duo && t.fN !== undefined && t.lb && t.lb.tk; }, null, { timeout: 20000 });
  mort = true; casse(sock, o => sock.send(JSON.stringify(o)));
  const f0 = await page.evaluate(() => window.__dockTest().fN); await avance(page, f0, 500);
  await play(page, 43000); await waitLbo(page, /Score envoyé/, 15000);
  const top = await (await fetch(LB + '/top?n=50')).json(); assert(top.rows.some(r => r.pseudo === nom && r.score >= 43000), 'score absent du classement : ' + JSON.stringify(top.rows.map(r => r.pseudo)));
  /* serveur toujours en panne : « Encore » repart quand même, en solo */
  await page.locator('#eagain').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.done && !t.duo && t.defi; }, null, { timeout: 25000 });
  await done(ctx, page);
});

test('à plusieurs, parties à la suite : « Encore », retour au garage, puis « Jouer le défi » depuis le classement', async () => {
  const ctx = await newCtx('a-la-suite', { width: 1400, height: 800 }), page = await ctx.newPage(); let departs = 0;
  await ctx.addInitScript(() => { localStorage.setItem('dock-lb-pseudo', 'a.la.suite'); });
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { const say = o => ws.send(JSON.stringify(o));
    say({ k: 'room', room: 'testeau2', me: 'moimoi22', slot: 0, cc: 'FR', now: Date.now(), rd: null, ps: [] });
    ws.onMessage(msg => { const m = JSON.parse(msg); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'play') { departs++; say({ k: 'go', rd: { at: Date.now() + 200, seed: 7, H: 1 } }); } }); });
  const vol = n => page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.done && t.duo && t.fN !== undefined; }, null, { timeout: 20000 }).then(() => assert(departs === n, 'départs vus par le serveur : ' + departs + ' au lieu de ' + n));
  await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  await page.locator('#duob').click(); await vol(1); await play(page, 31000);
  await page.locator('#eagain').click(); await vol(2);
  await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest()); await page.locator('.duop .m').click(); await vol(3); await play(page, 32000);
  await page.locator('#emenu').click(); await page.waitForFunction(() => !window.__dockTest()); await page.locator('.duop button').last().click(); await page.locator('#lbb').click(); await page.locator('#lbplay').click(); await vol(4);
  await done(ctx, page);
});

/* faux relais en mémoire : R.recus = messages du jeu, R.sock = liaison en cours, R.departs = départs ; opts.rd : mer donnée au départ */
async function relais(ctx) {
  const R = { recus: [], corps: [], muet: false, urls: [], departs: 0, liaisons: 0, sock: null, rd: null }; R.dis = o => R.sock.send(typeof o === 'string' ? o : JSON.stringify(o));
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { R.sock = ws; R.liaisons++; const say = o => ws.send(JSON.stringify(o)), voie = new URL(ws.url()).pathname; R.urls.push(voie);
    say({ k: 'room', room: 'testeau2', spot: voie.startsWith('/c') && !R.sansSpot ? 'carnon' : undefined, me: 'moimoi22', slot: 0, cc: 'FR', now: Date.now(), rd: R.rd, ps: [{ id: 'fauxfaux', nm: 3, cc: 'IT', d: { b: 'Inconnue', w: 'X' }, best: 0 }] });
    ws.onMessage(msg => { const m = JSON.parse(msg); R.recus.push(m.k); R.corps.push(m); if (R.muet) return; if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'play') { R.departs++; R.rd = R.rd || { at: Date.now() + 200, seed: 7, H: 1 }; say({ k: 'go', rd: R.rd }); } }); });
  return R;
}
const enVol = (page, duo, ms = 25000) => page.waitForFunction(d => { const t = window.__dockTest(); return t && !t.done && t.fN !== undefined && !!t.duo === d; }, duo, { timeout: ms });
/* la partie avance encore : on attend le temps DU JEU, car une machine très lente le ralentit (échoue si la partie est finie ou figée 20 s) */
const avance = (page, f0, ms) => page.waitForFunction(([f, m]) => { const t = window.__dockTest(); return t && !t.done && t.fN > f + m; }, [f0, ms], { timeout: 20000 });
const DUO_Q = { mode: 'carve', duosrv: 'ws://localhost:9' };

/* Safari ignore <base> pour import() : dans /en/, le module multijoueur était introuvable et tout le monde jouait en solo */
for (const l of ['en', 'es', 'it', 'de']) test('à plusieurs, page /' + l + '/ : le module se charge et la partie part en multijoueur', async () => {
  const ctx = await newCtx('plusieurs-' + l, { width: 900, height: 600 }), page = await ctx.newPage(), bad = [];
  page.on('response', r => { if (r.url().startsWith(SITE) && r.status() >= 400 && !/favicon/.test(r.url())) bad.push(r.url()); });
  await relais(ctx);
  await page.goto(url(DUO_Q).replace('/' + PAGE, '/' + l + '/' + PAGE)); await page.waitForSelector('#boot', { state: 'detached', timeout: 60000 });
  await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 25000 });
  assert(await page.evaluate(() => window.__dockTest().duo), 'partie en solo au lieu du multijoueur'); assert(!bad.length, 'fichiers absents : ' + bad.join(', '));
  await done(ctx, page);
});

test('à plusieurs, seul à l\'eau : la Prof. Foil fantôme arrive, s\'efface devant un vrai joueur, ne compte nulle part', async () => {
  const ctx = await newCtx('fantome', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true);
  const la = v => page.waitForFunction(v => { const g = window.__DUO.gh, on = !!(g.V && g.V.foil.visible && g.V.h.g.visible); return v ? on && g.a === 1 : !on && g.a === 0; }, v, { timeout: 30000 });
  /* un vrai joueur actif (il donne des nouvelles sans arrêt, même si la machine est très lente) : pas de fantôme */
  const actif = f => { const go = () => { try { R.dis({ k: 'play', f, d: { b: 'Inconnue', w: 'X' } }); } catch (e) {} }; go(); const h = setInterval(go, 1500); h.unref(); return () => clearInterval(h); };
  let stop = actif('fauxfaux'); await la(false); stop(); R.dis({ k: 'out', id: 'fauxfaux' }); await la(true); R.recus.length = 0;   /* un joueur est là, puis il part */
  const v = await page.evaluate(() => ({ nom: window.__DUO.gh.V.tag.textContent, scores: document.querySelector('.duos').innerText, joueurs: window.__DUO.ps.size, opaque: Math.max(...[...window.__DUO.gh.V.mats].map(m => m.opacity)), d: window.__DUO.gh.d }));
  assert(/Prof\. Foil/.test(v.nom) && !/Prof/.test(v.scores) && v.joueurs === 0 && v.opaque < 0.8 && v.d < 60, 'fantôme mal affiché : ' + JSON.stringify(v));
  await page.waitForTimeout(2000); assert(!R.recus.includes('s'), 'seul avec la Prof, aucune position ne doit partir au serveur');
  R.dis({ k: 'in', p: { id: 'vraivrai', nm: 5, cc: 'FR', d: null, best: 0 } }); await page.waitForTimeout(1500); await la(true);   /* connecté mais pas encore à l'eau */
  stop = actif('vraivrai'); await la(false); stop(); await la(true);   /* il part : elle s'efface ; plus de nouvelles depuis 8 s : elle revient */
  await page.locator('#tback').click(); await la(false);
  await done(ctx, page);
});

/* les secrets du large étaient coupés en multijoueur, donc invisibles pour tout le monde dès que le multijoueur est devenu le mode normal */
for (const [cote, a, mode] of [['à gauche, la police des dauphins', -1, 'cop'], ['tout droit, la brume', 0.13, 'ghost'], ['à droite, le bug', 1, 'bug']]) test('à plusieurs, secret du large ' + cote, async () => {
  const ctx = await newCtx('secret-' + mode, { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q, ...(mode === 'ghost' ? { qui: 'lou' } : {}) }); await page.locator('#duob').click(); await enVol(page, true); R.dis({ k: 'out', id: 'fauxfaux' });
  await page.evaluate(a => window.__dockFly(172 * Math.sin(a), -172 * Math.cos(a), -a), a);
  await page.waitForFunction(m => { const e = window.__dockEGG.state(); return e.on && e.mode === m && e.k > 0.3 && (m === 'cop' ? e.cop : m === 'bug' ? e.bug : e.twin); }, mode, { timeout: 30000 });
  assert(await page.evaluate(() => window.__dockTest().duo), 'la partie doit être en multijoueur'); if (mode === 'ghost') assert(await page.evaluate(() => window.__dockEGG.state().pareil), 'le double n\'a pas mon personnage');
  await page.waitForFunction(() => window.__DUO.gh.a === 0, null, { timeout: 20000 });   /* la Prof fantôme laisse la place au secret */
  await done(ctx, page);
});

/* ---------- fluidité : ce qui a été allégé doit rester invisible, et le rester ---------- */
/* image de la scène lue pixel par pixel, sans l'affichage par-dessus ; deux rendus de suite de la même scène sont identiques */
const LIRE = `window.__lire = () => { const g = window.__gl, x = g.getContext(), W = x.drawingBufferWidth, H = x.drawingBufferHeight, b = new Uint8Array(W*H*4); g.render(window.__scene, window.__cam); x.readPixels(0, 0, W, H, x.RGBA, x.UNSIGNED_BYTE, b); return b; }; window.__ecart = (a, b, s = 0) => { let d = 0; for(let i = 0; i < a.length; i += 4) if(Math.abs(a[i] - b[i]) > s || Math.abs(a[i + 1] - b[i + 1]) > s || Math.abs(a[i + 2] - b[i + 2]) > s) d++; return d*400/a.length; };`;
test('fluidité : aucun personnage ne se fabrique pendant une partie, et la fabrication se coupe en petits morceaux', async () => {
  const ctx = await newCtx('fluide-prep', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  /* départ aussitôt : la préparation du garage n'est pas finie */
  await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => window.__dockTest(), null, { timeout: 20000 });
  const r = await page.evaluate(async () => { const P = window.__PERSO, a = P.prets(), fini = !!P.fini; /* 25 s de jeu simulées, avec de vraies pauses pour laisser passer les minuteries */ const V = []; for (let i = 0; i < 25; i++) { window.__dockStep(60, 1000/60); await new Promise(z => setTimeout(z, 60)); if (!window.__dockTest() || window.__dockTest().done) break; V.push(P.prets().join()); }
    /* le nombre de morceaux ne dépend pas de la vitesse de la machine : tranche de 0 ms = un pas à la fois */
    const j = P.prets().indexOf(false); let n = 0; if (j >= 0) { const e = P.etapes(j)[0]; while (e(0) && n < 1e5) n++; } return { a, fini, V: [...new Set(V)], j, n, apres: P.prets() }; });
  assert(!r.fini && r.a.includes(false), 'préparation déjà finie au départ : le test ne prouve rien ' + JSON.stringify(r)); assert(r.V.length === 1 && r.V[0] === r.a.join(), 'un personnage s\'est fabriqué en pleine partie : ' + JSON.stringify(r)); assert(r.n > 100 && r.apres[r.j], 'fabrication en trop gros morceaux : ' + r.n);
  await done(ctx, page);
});
test('fluidité : ce qui est hors champ n\'est pas dessiné, et l\'image reste la même (40 caméras au hasard, sauts compris)', async () => {
  const ctx = await newCtx('fluide-champ', { width: 640, height: 400 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(LIRE); await page.waitForFunction(() => window.__CHAMP.L.length >= 5 && window.__CHAMP.L.every(q => q.vu1), null, { timeout: 40000 });
  const r = await page.evaluate(async () => { const g = window.__gl, cam = window.__cam, S = window.__SECT, sea = S.c.parent, C = window.__CHAMP, J = window.__JELLY, tout = S.o[S.n], N = 40, O = []; let sd = 7, mer = 0, dec = 0, nt = 0; const al = () => (sd = (sd*16807) % 2147483647)/2147483647, cell = 600/sea.geometry.parameters.widthSegments, obr = sea.onBeforeRender, par = cam.parent;
    J.jm.visible = J.um.visible = true;
    for (let i = 0; i < N; i++) { cam.position.set((al() - 0.5)*240, 0.4 + 9*al()*al(), 20 - 220*al()); cam.rotation.order = 'YXZ'; cam.rotation.set((al() - 0.62)*(i % 5 === 4 ? 3 : 1), al()*6.2832, (al() - 0.5)*0.5); cam.updateMatrixWorld();
      /* une fois sur dix, la caméra saute et la mer ne l'a pas encore suivie */
      if (i % 10 !== 9) { sea.position.x = Math.round(cam.position.x/cell)*cell; sea.position.z = Math.round(cam.position.z/cell)*cell; }
      C.tri(); const A = window.__lire(); mer += sea.geometry.drawRange.count/tout; for (const q of C.L) { dec += q.im.visible ? q.im.count : 0; nt += q.n; }
      const sv = C.L.map(q => [q.im.count, q.im.visible, q.im.instanceMatrix.array.slice(), q.C && q.im.instanceColor.array.slice()]); sea.onBeforeRender = () => sea.geometry.setDrawRange(0, tout); J.jm.frustumCulled = J.um.frustumCulled = false;
      C.L.forEach(q => { q.im.count = q.n; q.im.visible = true; q.im.instanceMatrix.array.set(q.M); q.im.instanceMatrix.needsUpdate = true; if (q.C) { q.im.instanceColor.array.set(q.C); q.im.instanceColor.needsUpdate = true; } });
      const B = window.__lire(), d = Math.round(window.__ecart(A, B)*A.length/400); if (d > 3) O.push([i, d]);   /* en pixels : le rendu logiciel de Firefox arrondit parfois 1 pixel autrement, on en tolère 3 */ sea.onBeforeRender = obr; J.jm.frustumCulled = J.um.frustumCulled = true;
      C.L.forEach((q, k) => { const [n, v, M, K] = sv[k]; q.im.count = n; q.im.visible = v; q.im.instanceMatrix.array.set(M); q.im.instanceMatrix.needsUpdate = true; if (K) { q.im.instanceColor.array.set(K); q.im.instanceColor.needsUpdate = true; } }); if (i % 4 === 0) await new Promise(z => setTimeout(z, 0)); }
    return { O, mer: mer/N, dec: dec/nt }; });
  assert(!r.O.length, 'images différentes (caméra, pixels) : ' + JSON.stringify(r.O)); assert(r.mer < 0.6 && r.dec < 0.4, 'le tri ne trie plus rien : ' + JSON.stringify(r)); await done(ctx, page);
});
test('fluidité : personnages et méduses allégés de loin seulement, sans différence visible', async () => {
  const ctx = await newCtx('fluide-loin', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(LIRE); await page.waitForFunction(() => window.__PERSO.fini, null, { timeout: 60000 });
  const r = await page.evaluate(() => { const T = window.__THREE, g = window.__gl, cam = window.__cam, H = window.__dockH_.PAD, m = H.skin, tete = H.skinT, N = m.geometry.userData.niv, par = [...Array(12)].reduce(a => a && a.parent, m); const e = m.matrixWorld.elements, R = [], mm = d => 1000*2*d/(cam.projectionMatrix.elements[5]*g.domElement.height);
    for (let q = m; q; q = q.parent) q.visible = true; cam.fov = 38; cam.updateProjectionMatrix(); const voir = (d, j = 0) => { const q = j*0.13; cam.position.set(e[12] + d*(0.6*Math.cos(q) + 0.8*Math.sin(q)), e[13] + 0.95 + d*(0.05 + j*0.004), e[14] - d*(0.8*Math.cos(q) - 0.6*Math.sin(q))); cam.lookAt(e[12], e[13] + 0.95, e[14]); cam.updateMatrixWorld(true); };
    /* de très loin il ne couvre qu'une cinquantaine de pixels : sur un seul cadrage, l'écart allait de 5 à 22 % d'un essai à l'autre. On prend donc la moyenne de 5 cadrages (6 à 9 % avec une carte graphique, 14 % en dessin logiciel) ; de près le seuil est strict : le modèle le plus grossier y donne 10 % */
    for (const px of [5, 15, 19, 40, 62, 120]) { const d = px/mm(1); const J5 = px < 19 ? [0] : [-4, -2, 0, 2, 4]; /* de près, c'est le même modèle : un cadrage suffit */ let E = 0, k, kt, pire = 0; for (const j of J5) { voir(d, j); const A = window.__lire(); k = m.userData.niv; kt = tete.userData.niv; const sv = m.geometry.userData.niv; /* la même, forcée au niveau de près */ m.geometry.userData.niv = [N[0]]; const B = window.__lire(); m.geometry.userData.niv = sv; /* part de SES pixels qui changent nettement (il couvre environ 0,8 m²) */ const x = window.__ecart(A, B, 24)/100*A.length/4/(0.8e6/px/px); E += x/J5.length; pire = Math.max(pire, x); } R.push([px, k, kt, +E.toFixed(3), (N[k][1] + N[k][2])/3, +pire.toFixed(3)]); }
    const J = window.__JELLY, M = [20, 60].map(d => { const c = J.jm.boundingSphere.center; cam.position.set(c.x + d, 2, c.z); J.tick(5); return J.jm.geometry === J.G2 && J.um.geometry === J.G2; }); return { R, M, niv: N }; });
  assert(r.niv.length === 3, 'niveaux de loin absents : ' + JSON.stringify(r)); assert(r.R.map(x => x[1]).join() === '0,0,1,1,2,2' && r.R.every(x => x[1] === x[2]), 'mauvais niveau choisi : ' + JSON.stringify(r.R)); assert(r.R[2][4] < 0.5*r.R[0][4] && r.R[4][4] < 0.2*r.R[0][4], 'pas assez allégé de loin : ' + JSON.stringify(r.R)); if (process.env.DOCK_VOIR) console.log('      ' + JSON.stringify(r.R)); assert(r.R.every(x => x[3] < (x[0] < 50 ? 0.07 : 0.2)), 'différence visible de loin (part de ses pixels nettement différents) : ' + JSON.stringify(r.R)); assert(!r.M[0] && r.M[1], 'méduses : mauvais modèle selon la distance ' + r.M);
  await done(ctx, page);
});
test('fluidité : le mode « très fluide » s\'éteint ; allumé, le jeu marche et la physique ne change pas', async () => {
  const ctx = await newCtx('fluide-mode', { width: 900, height: 600 }), page = await ctx.newPage(), lis = () => page.evaluate(() => ({ L: ['lisse', 'mer', 'ciel', 'decor', 'hud', 'net', 'i30'].filter(k => window.__TF(k)).join(), aa: window.__gl.getContextAttributes().antialias, prog: window.__gl.info.programs.length }));
  await open(page, { lang: 'fr', mode: 'carve' }); const a = await lis(); assert(a.L === '' && a.aa, 'mode pas éteint : ' + JSON.stringify(a));
  await open(page, { lang: 'fr', mode: 'carve', fluide: '1' }); const b = await lis(); assert(b.L === 'lisse,mer,ciel,decor,hud' && !b.aa, 'mode incomplet : ' + JSON.stringify(b));
  /* même vol posé au même pas de calcul, aucune touche : chaque pas doit donner exactement la même position, avec une image sur deux comme avec toutes */
  const vol = () => page.evaluate(async () => { const T = []; let n = 0; window.__TR = []; window.__TRF = t => { n++; if (n === 30) { t.takeoff = null; window.__dockFly(5.5, -60, 0.4); } if (n > 30 && n <= 270) T.push([t.fN - t.t0, t.x, t.z, t.v, t.h].map(v => (+v).toFixed(6)).join(' ')); return 0; };
    document.getElementById('test').click(); let images = 0, raf = 0; const f0 = window.__gl.info.render.frame; await new Promise(ok => { const f = () => { raf++; n > 270 || raf > 4000 ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); images = window.__gl.info.render.frame - f0; const x = window.__gl.getContext(); return { T, images, raf, err: x.getError() }; });
  const m1 = await vol(); assert(!m1.err && m1.T.length === 240, 'le jeu ne tourne pas en mode « très fluide » : ' + m1.T.length + ' pas, erreur ' + m1.err);
  await open(page, { lang: 'fr', mode: 'carve' }); const m0 = await vol(); await open(page, { lang: 'fr', mode: 'carve', fluide: 'i30' }); const m30 = await vol();
  for (const [k, m] of [['ensemble', m1], ['30 images', m30]]) { const d = m.T.filter((l, i) => l !== m0.T[i]).length; assert(m0.T.length === 240 && !d, k + ' : la physique change à ' + d + ' pas sur 240 : ' + m0.T.find((l, i) => l !== m.T[i]) + ' / ' + m.T.find((l, i) => l !== m0.T[i])); }
  console.log('      images dessinées par rafraîchissement : normal ' + (m0.images/m0.raf).toFixed(2) + ', i30 ' + (m30.images/m30.raf).toFixed(2));
  await done(ctx, page);
});

test('fluidité : le mode automatique choisit selon la machine, et la partie se lance avec', async () => {
  const PHONE = { width: 844, height: 390 }, TOUT = 'lisse,mer,ciel,decor,hud', M4 = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)', jour = 864e5;
  const cas = [['PC sans carte graphique', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', TOUT], ['vieux portable', INTEL, 'lisse'], ['bon PC', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)', ''], ['Mac récent', M4, ''],
    ['téléphone', 'Apple GPU', '', 0], ['téléphone qui a peiné hier', 'Apple GPU', 'lisse', jour], ['téléphone qui a peiné il y a 20 jours', 'Apple GPU', '', 20*jour]];
  for (const [nom, carte, attendu, peine] of cas) { const tel = peine !== undefined, ctx = await newCtx('auto', tel ? PHONE : { width: 900, height: 500 }, tel, tel), page = await ctx.newPage(); await modeste(ctx, carte, 0);
    if (peine) await ctx.addInitScript(t => localStorage.setItem('dock-lent', t), Date.now() - peine);
    await page.goto(url({ lang: 'fr', mode: 'carve', fluide: null }), { waitUntil: 'commit' }); await page.waitForFunction(() => window.__TF && window.__gl, null, { timeout: 45000 });
    const r = await page.evaluate(() => ({ L: ['lisse', 'mer', 'ciel', 'decor', 'hud', 'net', 'i30'].filter(k => window.__TF(k)).join(), auto: window.__TF.auto, aa: window.__gl.getContextAttributes().antialias, sobre: document.body.classList.contains('sobre') }));
    assert(r.auto && r.L === attendu && r.aa === !attendu && r.sobre === (attendu === TOUT), nom + ' : attendu « ' + attendu + ' », obtenu ' + JSON.stringify(r)); await ctx.close(); }
  /* la page telle qu'un joueur l'ouvre : la partie démarre et avance */
  const ctx = await newCtx('auto-partie', { width: 900, height: 500 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', fluide: null }); await page.evaluate(() => document.getElementById('test').click());
  await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff; }, null, { timeout: 30000 }); await done(ctx, page);
});

/* 🎲 le rider, Lou, Inès ou Maya. Les autres tests gardent toujours le rider (alea=0) */
const corps = page => page.evaluate(() => { const H = window.__dockH_, P = window.__PERSO, L = [H.RID, H.RUN, H.SWM].map(h => h.skin.geometry); return { qui: P.noms[P.i], tri: L[0].index.count, meme: L.every(g => g === L[0]), os: H.RID.skin.skeleton.boneInverses.length }; });
test('personnage tiré au sort : un autre à chaque partie, le même sur le ponton, en vol et à la nage', async () => {
  const ctx = await newCtx('perso', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', alea: '1' });
  await page.waitForFunction(() => window.__PERSO.fini, null, { timeout: 40000 }); const vus = [], tri = {};
  for (let i = 0; i < 7; i++) { await page.evaluate(i => { if (i) document.getElementById('treplay').click(); else document.getElementById('test').click(); }, i); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff; }, null, { timeout: 20000 });
    const c = await corps(page); assert(c.meme && c.os === 16, 'corps mal changé : ' + JSON.stringify(c)); assert(c.qui !== vus[i - 1], 'deux fois de suite ' + c.qui + ' : ' + vus); vus.push(c.qui); assert(!tri[c.qui] || tri[c.qui] === c.tri, 'forme qui change : ' + c.qui); tri[c.qui] = c.tri; }
  assert(new Set(Object.values(tri)).size === Object.keys(tri).length, 'deux personnages avec la même forme : ' + JSON.stringify(tri));
  /* imposé par l'adresse : il reste, même en recommençant */
  await open(page, { lang: 'fr', mode: 'carve', qui: 'maya' }); await page.waitForFunction(() => window.__PERSO.fini, null, { timeout: 40000 });
  await page.evaluate(() => { document.getElementById('test').click(); document.getElementById('treplay').click(); }); assert((await corps(page)).qui === 'maya', 'personnage imposé perdu');
  await done(ctx, page);
});

test('à plusieurs, chacun voit le personnage de l\'autre ; une ancienne page ou un inconnu donne le rider', async () => {
  const ctx = await newCtx('perso-duo', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q, qui: 'ines' }); await page.waitForFunction(() => window.__PERSO.fini, null, { timeout: 40000 }); await page.locator('#duob').click(); await enVol(page, true);
  const formes = await page.evaluate(() => window.__PERSO.noms.map((_, i) => window.__PERSO.forme(i).index.count));
  let q, fini = false; const boucle = (async () => { while (!fini) { const f = await page.evaluate(() => { const t = window.__dockTest(); Object.assign(t, { x: 0, z: -40, h: 0, v: t.vl * 1.5, sta: 100 }); const p = window.__dockFoil().position; return [p.x, p.z]; }), a = Array(24).fill(0);
    Object.assign(a, { 0: Date.now(), 1: 1, 3: f[0] + 3, 4: 0.4, 5: f[1] - 6, 9: f[0] + 3, 10: 0.5, 11: f[1] - 6, 15: 1, 16: 5, 18: 1, 19: 1 }); R.dis({ k: 's', f: 'fauxfaux', q, a: [a] }); await page.waitForTimeout(100); } })().catch(() => {});
  try {
    for (const [envoi, attendu] of [[1, 1], [3, 3], [undefined, 0], [2, 2], [9, 0], ['1', 0]]) { q = envoi;
      await page.waitForFunction(([i, n]) => { const p = window.__DUO.ps.get('fauxfaux'), V = p && p.V; return V && V.foil.visible && V.q === i && V.h.skin.geometry.index.count === n; }, [attendu, formes[attendu]], { timeout: 20000 }).catch(() => { throw new Error('reçu ' + JSON.stringify(envoi) + ' : personnage ' + attendu + ' attendu'); });
      const v = await page.evaluate(() => { const V = window.__DUO.ps.get('fauxfaux').V, c = V.h.skin.material.userData.U.cTop.value; return [V.c, '#' + V.h.skin.material.color.clone().setRGB(c.x, c.y, c.z).getHexString()]; }); assert(v[0] === v[1], 'le maillot perd sa couleur en changeant de personnage : ' + v); }
    const s = R.corps.filter(m => m.k === 's'); assert(s.length && s.every(m => m.q === 2), 'mon personnage n\'est pas annoncé : ' + JSON.stringify(s.map(m => m.q)));
  } finally { fini = true; await boucle; }
  /* je quitte le plan d'eau : mon maillot reprend la couleur de mon personnage */
  await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest()); await page.locator('.duop button').last().click();
  const m = await page.evaluate(() => { const U = window.__dockH_.RID.skin.material.userData.U.cTop.value, c = window.__PERSO.haut(), k = window.__dockH_.RID.skin.material.color.clone().setRGB(U.x, U.y, U.z).getHexString(); return [c, '#' + k]; }); assert(m[0] === m[1], 'maillot de départ perdu : ' + m);
  await done(ctx, page);
});

test('à plusieurs, étiquettes : marque et aile de notre liste, sans chevauchement, maillots tous différents', async () => {
  const ctx = await newCtx('etiquettes', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); R.dis({ k: 'out', id: 'fauxfaux' });
  await page.evaluate(() => window.__dockFly(0, -40, 0));   /* sur le ponton, les étiquettes sont masquées exprès */
  /* trois riders au même endroit, avec le même nom que moi : même couleur demandée ; le 3e envoie une marque inventée */
  const nm = await page.evaluate(() => +localStorage.getItem('dock-duo-nom')), ids = ['rideraaa', 'riderbbb', 'riderccc'], mat = [{ b: 'Alpine Foil', w: 'DW 1180' }, { b: 'Alpine Foil', w: 'aile inventée' }, { b: 'gros mot', w: 'gros mot' }];
  ids.forEach((id, i) => { R.dis({ k: 'in', p: { id, nm, cc: 'FR', d: null, best: 0 } }); R.dis({ k: 'play', f: id, d: mat[i] }); });
  let fini = false; const boucle = (async () => { while (!fini) { const [x, z] = await page.evaluate(() => { const t = window.__dockTest(); Object.assign(t, { x: 0, z: -40, h: 0, v: t.vl * 1.5, sta: 100 });   /* personne ne pilote : on garde le rider en vol, sinon il tombe et rentre au ponton, où les étiquettes sont masquées */
      const v = window.__cam.position.clone(); window.__cam.getWorldDirection(v); const f = window.__dockFoil().position, n = Math.hypot(v.x, v.z) || 1; return [f.x + 14 * v.x / n, f.z + 14 * v.z / n]; });
    ids.forEach((f, i) => { const q = Array(24).fill(0); Object.assign(q, { 0: Date.now(), 1: 1, 2: 100, 3: x + 0.5 * i, 4: 0.4, 5: z, 9: x + 0.5 * i, 10: 0.5, 11: z, 15: 1, 16: 5, 18: 1 }); R.dis({ k: 's', f, a: [q] }); }); await page.waitForTimeout(100); } })().catch(() => {});
  try {
    await page.waitForFunction(() => { const r = [...document.querySelectorAll('.duot')].filter(e => e.style.display !== 'none' && e.offsetWidth && !/Prof/.test(e.textContent)).map(e => e.getBoundingClientRect()); return r.length === 3 && r.every((a, i) => r.every((b, j) => i === j || a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top)); }, null, { timeout: 30000 });
    const v = await page.evaluate(() => ({ ailes: [...window.__DUO.ps.values()].map(p => p.V.aile.textContent), teintes: [...window.__DUO.ps.values()].map(p => p.V.c), moi: window.__DUO.teinte }));
    assert(v.ailes[0] === 'Alpine Foil DW 1180' && !v.ailes[1] && !v.ailes[2], 'marque et aile : ' + JSON.stringify(v.ailes));
    assert(new Set([v.moi, ...v.teintes]).size === 4, 'maillots de la même couleur : ' + JSON.stringify(v));
  } finally { fini = true; await boucle; }
  await done(ctx, page);
});

test('à plusieurs, coût de l\'affichage : 4 riders restent légers, et les allées et venues ne remplissent pas la mémoire', async () => {
  const ctx = await newCtx('cout', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); R.dis({ k: 'out', id: 'fauxfaux' }); await page.evaluate(() => window.__dockFly(0, -40, 0));
  const ids = ['rideraaa', 'riderbbb', 'riderccc', 'riderddd'], ailes = ['DW 1180', 'DW 750', 'DK 1240', 'RSX 700']; let la = true, fini = false;
  const boucle = (async () => { while (!fini) { if (la) { const [x, z] = await page.evaluate(() => { const t = window.__dockTest(); Object.assign(t, { x: 0, z: -40, h: 0, v: t.vl * 1.5, sta: 100 });   /* personne ne pilote : on garde le rider en vol, sinon il tombe et rentre au ponton, où les étiquettes sont masquées */
      const v = window.__cam.position.clone(); window.__cam.getWorldDirection(v); const f = window.__dockFoil().position, n = Math.hypot(v.x, v.z) || 1; return [f.x + 14 * v.x / n, f.z + 14 * v.z / n]; });
    ids.forEach((f, i) => { const q = Array(24).fill(0); Object.assign(q, { 0: Date.now(), 1: 1, 3: x + 2 * i, 4: 0.4, 5: z, 9: x + 2 * i, 10: 0.5, 11: z, 15: 1, 16: 5, 18: 1, 19: 1 }); R.dis({ k: 's', f, q: i, a: [q] }); }); } await page.waitForTimeout(100); } })().catch(() => {});
  const visibles = n => page.waitForFunction(n => [...window.__DUO.ps.values()].filter(p => p.V && p.V.foil.visible && p.opp).length === n, n, { timeout: 40000 });
  const arrive = async () => { ids.forEach((id, i) => { R.dis({ k: 'in', p: { id, nm: 10 + i, cc: 'FR', d: null, best: 0 } }); R.dis({ k: 'play', f: id, d: { b: 'Alpine Foil', w: ailes[i] } }); }); la = true; await visibles(4); await page.waitForTimeout(400); };
  const memoire = () => page.evaluate(() => ({ ...window.__gl.info.memory }));
  /* coût d'une image entière : on additionne tous les passages de dessin entre deux images */
  const cout = () => page.evaluate(() => new Promise(ok => { const g = window.__gl, r = g.render; let c = 0, t = 0, n = 0; g.render = function (...a) { r.apply(this, a); c += g.info.render.calls; t += g.info.render.triangles; }; const f = () => { if (++n > 10) { g.render = r; ok({ appels: Math.round(c / 10), triangles: Math.round(t / 10) }); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  try {
    const seul = await cout(); await arrive(); const quatre = await cout(), m1 = await memoire();
    for (let k = 0; k < 3; k++) { la = false; ids.forEach(id => R.dis({ k: 'out', id })); await visibles(0); await arrive(); }
    /* les étiquettes affichées ne couvrent ni le compteur de score ni la barre du haut */
    const etiq = () => page.evaluate(() => { const b = document.querySelector('.duos').getBoundingClientRect().bottom, L = [...window.__DUO.ps.values()].map(p => ({ nom: p.V.nom.textContent, vue: p.V.tag.style.display !== 'none', r: p.V.tag.getBoundingClientRect(), X: Math.round(p.V.tag.X), Y: Math.round(p.V.tag.Y), dec: [p.V.tag.cx, p.V.tag.cy] })), v = L.filter(e => e.vue && e.r.width).map(e => e.r);
      return { ok: v.length === 3 && v.every((a, i) => a.top - b >= -4 && v.every((c, j) => i === j || a.right < c.left || c.right < a.left || a.bottom < c.top || c.bottom < a.top)), detail: L.map(e => [e.nom, e.vue, e.X, e.Y, e.dec, Math.round(e.r.width) + 'x' + Math.round(e.r.height)]), bas: Math.round(b) }; });
    let q; for (let k = 0; k < 40 && !(q = await etiq()).ok; k++) await page.waitForTimeout(250);
    assert(q.ok, '3 noms attendus, sans se couvrir ni couvrir le score : ' + JSON.stringify(q));
    const m2 = await memoire(); console.log('      seul ' + JSON.stringify(seul) + ' · avec 4 riders ' + JSON.stringify(quatre) + ' · mémoire ' + JSON.stringify([m1, m2]));
    assert(quatre.triangles - seul.triangles < 4 * 65000 && quatre.appels - seul.appels < 4 * 60, '4 riders coûtent trop cher : ' + JSON.stringify({ seul, quatre }));
    assert(m2.geometries <= m1.geometries + 6 && m2.textures <= m1.textures + 6, 'la mémoire grossit à chaque arrivée : ' + JSON.stringify([m1, m2]));
  } finally { fini = true; await boucle; }
  await done(ctx, page);
});

test('à plusieurs, Prof. Foil fantôme en panne : elle disparaît, la partie continue', async () => {
  const ctx = await newCtx('fantome-panne', { width: 900, height: 600 }), page = await ctx.newPage(); ctx.panneVoulue = /fantôme/; const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); R.dis({ k: 'out', id: 'fauxfaux' });
  await page.waitForFunction(() => window.__DUO.gh.a > 0, null, { timeout: 30000 }); await page.evaluate(() => { window.__DUO.gh.V.mats = null; });
  await page.waitForFunction(() => window.__DUO.gh.ko === 1 && !window.__DUO.gh.V.foil.visible, null, { timeout: 15000 });
  const n = await page.evaluate(() => window.__dockTest().fN); await page.waitForFunction(n => window.__dockTest().fN > n + 1000, n, { timeout: 20000 });
  assert(await page.evaluate(() => window.__DUO.live && !window.__dockTest().done), 'la partie s\'est arrêtée'); ctx.errors = ctx.errors.filter(e => !/fantôme/.test(e));
  await done(ctx, page);
});

test('à plusieurs, réseau coupé quelques secondes : la même partie reprend en multijoueur', async () => {
  const ctx = await newCtx('coupure-breve', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true);
  const positions = async quand => { R.recus.length = 0; const t = Date.now(); while (!R.recus.includes('s') && Date.now() - t < 20000) await page.waitForTimeout(100); assert(R.recus.includes('s'), 'aucune position envoyée ' + quand + ' la coupure'); };
  await positions('avant');
  await page.evaluate(() => { window.__dockTest().memePartie = 1; }); await R.sock.close({ code: 1011 });
  const t0 = Date.now(); while ((R.liaisons < 2 || R.departs < 2) && Date.now() - t0 < 20000) await page.waitForTimeout(100);
  assert(R.liaisons === 2 && R.departs === 2, 'pas de reconnexion : ' + R.liaisons + ' liaison(s), ' + R.departs + ' départ(s)');
  await positions('après');
  assert(await page.evaluate(() => { const t = window.__dockTest(); return t && t.memePartie === 1 && !t.done && t.duo; }), 'la partie a été relancée ou arrêtée par la coupure');
  await done(ctx, page);
});

test('à plusieurs, messages abîmés ou malveillants du réseau : ignorés, la partie continue', async () => {
  const ctx = await newCtx('messages-abimes', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); const P = 24, pose = (v, t = Date.now()) => [t, 1, ...Array(P - 2).fill(v)];
  for (const m of ['', 'pas du json', 'null', '[]', '42', '{"k":null}', { k: 'in' }, { k: 'in', p: { id: '<img src=x onerror=alert(1)>', nm: 1 } }, { k: 'in', p: { id: 'autreaut', nm: 'x', cc: '<b>', p: '<img src=x onerror="window.__xss=1">', d: { b: 'Alpine Foil', w: 'x' }, best: 'NaN' } },
    { k: 'play', f: 'fauxfaux', d: { b: 'Marque inconnue', w: 'Aile inconnue' } }, { k: 's', f: 'fauxfaux', a: [pose(null)] }, { k: 's', f: 'fauxfaux', a: [pose('x')] }, { k: 's', f: 'fauxfaux', a: [pose(1e300)] }, { k: 's', f: 'fauxfaux', a: [pose(0.5, Date.now() + 9e6)] }, { k: 's', f: 'fauxfaux', a: 'x' }, { k: 's', f: 'inconnu1', a: [pose(1)] },
    { k: 'fin', f: 'fauxfaux', s: 1e99 }, { k: 'fin', f: 'fauxfaux', s: 'beaucoup' }, { k: 'e', f: 'fauxfaux', i: 99 }, { k: 'pong', t: 'x', r: null }, { k: 'go', rd: { at: 'x', seed: -1, H: 99 } }, { k: 'go' }, { k: 'no', why: 'inconnu' }, { k: 'nom', id: 'fauxfaux', p: '<script>' }]) R.dis(m);
  const f0 = await page.evaluate(() => window.__dockTest().fN); await page.waitForTimeout(2500);
  const e = await page.evaluate(() => { const t = window.__dockTest(); return { ok: !!t && t.duo && !t.done, f: t && t.fN, fini: t && [t.x, t.z, t.v, t.score].every(Number.isFinite), xss: window.__xss, img: document.querySelectorAll('.duop img, .duot img, #toast img').length }; });
  assert(e.ok && e.f > f0 && e.fini && !e.xss && !e.img, 'partie abîmée : ' + JSON.stringify(e));
  await done(ctx, page);
});

test('à plusieurs, triple clic impatient : un seul départ', async () => {
  const ctx = await newCtx('triple-clic', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.evaluate(() => { const b = document.getElementById('duob'); b.click(); b.click(); b.click(); }); await enVol(page, true); await page.waitForTimeout(1500);
  assert(R.departs === 1 && R.liaisons === 1, R.departs + ' départ(s), ' + R.liaisons + ' liaison(s)');
  await done(ctx, page);
});

/* lien d'invitation sur un téléphone lent : un clic pendant le chargement du module ouvrait deux connexions, dont une chez des inconnus ; « Réessayer » partait aussi ailleurs */
test('à plusieurs, lien d\'invitation : un clic pendant le chargement, puis « Réessayer » après une panne, mènent chez le pote', async () => {
  const ctx = await newCtx('invitation', { width: 900, height: 600 }), page = await ctx.newPage(), vers = []; let sock = null, suite = null; const pret = new Promise(r => { suite = r; });
  await ctx.route(/dock-duo\.js/, async r => { await pret; await r.continue(); });
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { sock = ws; const say = o => ws.send(JSON.stringify(o)); vers.push(new URL(ws.url()).pathname);
    say({ k: 'room', room: 'chezpote', me: 'moimoi22', slot: 1, cc: 'FR', now: Date.now(), rd: null, ps: [{ id: 'fauxfaux', nm: 3, cc: 'IT', best: 0 }] });
    ws.onMessage(msg => { const m = JSON.parse(msg); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'play') say({ k: 'go', rd: { at: Date.now() + 200, seed: 7, H: 1 } }); }); });
  await open(page, { lang: 'fr', ...DUO_Q, duo: 'chezpote' }, 'domcontentloaded'); /* Safari attend ce module pour « load » */
  await page.locator('#duob').click(); suite(); await enVol(page, true); await page.waitForTimeout(1000);
  assert(vers.join() === '/d/chezpote', 'connexions : ' + vers);
  await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest(), null, { timeout: 15000 });
  await sock.close({ code: 4002 }); await page.locator('.duop .m', { hasText: 'Réessayer' }).click({ timeout: 15000 }); await enVol(page, true);
  assert(vers.join() === '/d/chezpote,/d/chezpote', 'après « Réessayer » : ' + vers);
  await done(ctx, page);
});

/* un autre joueur qui lance des parties sans arrêt ne doit pas refaire le panneau : le clic en cours serait perdu */
test('à plusieurs, panneau d\'attente : un joueur agité ne fait pas perdre le clic sur « À l\'eau »', async () => {
  const ctx = await newCtx('panneau', { width: 900, height: 600 }), page = await ctx.newPage(); let say = null;
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { say = o => ws.send(JSON.stringify(o)); say({ k: 'room', room: 'testeau2', me: 'moimoi22', slot: 1, cc: 'FR', now: Date.now(), rd: null, ps: [{ id: 'fauxfaux', nm: 3, cc: 'IT', best: 0 }] });
    ws.onMessage(msg => { const m = JSON.parse(msg); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); }); });
  await open(page, { lang: 'fr', ...DUO_Q, duo: 'testeau2' }); await page.locator('.duop .m').waitFor({ timeout: 20000 });
  await page.evaluate(() => { window.__m = document.querySelector('.duop .m'); });
  for (let i = 0; i < 5; i++) { say({ k: 'play', f: 'fauxfaux', d: { b: 'Alpine Foil', w: 'DW 1180' } }); say({ k: 'quit', f: 'fauxfaux' }); }
  say({ k: 'play', f: 'fauxfaux', d: { b: 'Alpine Foil', w: 'DW 1180' } }); await page.waitForFunction(() => { const q = window.__DUO.ps.get('fauxfaux'); return q && q.d; }, null, { timeout: 15000 });
  assert(await page.evaluate(() => window.__m.isConnected), 'le bouton a été remplacé');
  await done(ctx, page);
});

/* réseau faible : un seul fichier manquant laissait l'écran de chargement tourner sans fin */
for (const [quoi, fichier] of [['script du jeu', /dock-foil\.js/], ['petit fichier de three.js', /CopyShader\.js/], ['liste des ailes', /ailes\.js/]]) test('chargement raté (' + quoi + ') : le jeu le dit et propose de recharger', async () => {
  const ctx = await newCtx('charge-' + fichier.source.slice(0, 5), { width: 844, height: 390 }), page = await ctx.newPage(); ctx.panneVoulue = /dock-foil|CopyShader|ailes|FOIL_WINGS|Failed to load|module|Load failed|import/i; let coupe = true;
  await ctx.route(fichier, r => coupe ? r.abort() : r.continue());
  await page.goto(url({ lang: 'en', mode: 'carve' }), { waitUntil: 'domcontentloaded' }); await page.locator('#bootre').waitFor({ timeout: 40000 });
  assert(/connection is weak/.test(await page.locator('#boot').innerText()), 'texte : ' + await page.locator('#boot').innerText());
  await page.screenshot({ path: path.join(OUT, 'chargement-rate.png') });
  coupe = false; await page.locator('#bootre').click(); await page.waitForSelector('#boot', { state: 'detached', timeout: 60000 });
  ctx.errors.length = 0; await done(ctx, page);
});

/* « des personnes peu à l'aise s'y perdent » (Paul, 31/12) : un seul gros bouton, lisible, visible sans défiler, tout de suite ; les autres façons de naviguer restent dans le menu ⋯ */
test('accueil : un seul gros bouton « Jouer », prêt sans attendre la phrase, il mène au garage ; vitesse, balade et pump dans le menu ⋯', async () => {
  for (const [w, h, doigt, lang, mot] of [[1280, 800, false, 'fr', 'Jouer'], [844, 390, true, 'de', 'Spielen'], [568, 320, true, 'it', 'Gioca']]) { const ctx = await newCtx('jouer-' + w, { width: w, height: h }, false, doigt), page = await ctx.newPage(), appui = l => doigt ? l.tap() : l.click();
    await open(page, { lang }); const J = page.locator('#jouer'); await J.waitFor({ timeout: 5000 });
    const r = await page.evaluate(() => { const b = document.getElementById('jouer'), q = b.getBoundingClientRect(), c = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2), gros = [...document.querySelectorAll('button, a')].filter(e => e !== b && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().height * e.getBoundingClientRect().width > q.height * q.width / 3).map(e => e.id || e.textContent); return { texte: b.textContent, l: q.width, h: q.height, dedans: q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.top >= 0, devant: c === b, police: parseFloat(getComputedStyle(b).fontSize), gros, choix: document.querySelectorAll('#ch button').length }; });
    assert(r.texte.includes(mot) && r.l >= 240 && r.h >= 44 && r.dedans && r.devant && r.police >= 22 && !r.gros.length && r.choix === 1, w + 'x' + h + ' : ' + JSON.stringify(r)); await page.screenshot({ path: OUT + '/jouer-' + w + '.png' });
    await appui(J); await page.waitForFunction(() => document.body.classList.contains('indock') && document.getElementById('dlg').classList.contains('hide')); await page.waitForTimeout(500);
    await appui(page.locator('#gmoreb')); await appui(page.locator('#tabs [data-k=vite]')); await page.waitForFunction(() => document.getElementById('gmenu').classList.contains('hide') && /vit|speed|veloc|tempo/i.test(document.getElementById('cont').href) && getComputedStyle(document.getElementById('test')).display !== 'none');
    await appui(page.locator('#gmoreb')); await appui(page.locator('#tabs [data-k=carve]')); await page.waitForFunction(() => /carve/.test(document.getElementById('cont').href) && document.querySelector('#tabs .on').dataset.k === 'carve');
    await done(ctx, page); }
  /* téléphone tenu vertical (lien en bio d'Instagram) : le jeu est couché, le bouton se touche aussi */
  { const ctx = await newCtx('jouer-couche', { width: 375, height: 540 }, false, true), page = await ctx.newPage(), F = await openCouche(page, { lang: 'fr' }); await F.locator('#jouer').tap(); await F.waitForFunction(() => document.body.classList.contains('indock') && document.getElementById('dlg').classList.contains('hide')); await done(ctx, page); }
  /* clavier : Entrée lance aussi le garage */
  const ctx = await newCtx('jouer-clavier', { width: 1000, height: 700 }), page = await ctx.newPage(); await open(page, { lang: 'fr' }); await page.locator('#jouer').waitFor(); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.body.classList.contains('indock')); await done(ctx, page);
});
test('« Les détails : page … » : les 4 buts mènent à une page qui existe, dans la langue du jeu', async () => {
  const ctx = await newCtx('liens-langue', { width: 900, height: 600 }), page = await ctx.newPage();
  for (const [l, dir] of [['fr', ''], ['en', 'en/'], ['es', 'es/'], ['it', 'it/'], ['de', 'en/']]) { await open(page, { lang: l, mode: 'carve' });
    const u = await page.evaluate(() => [...document.querySelectorAll('#tabs button')].map(b => { b.click(); return document.getElementById('cont').href; }));
    assert(u.length === 4 && new Set(u).size === 4, l + ' : ' + u);
    for (const x of u) { const q = new URL(x); assert(q.pathname.startsWith('/' + dir) && (dir || !/^\/(en|es|it)\//.test(q.pathname)), l + ' mène à ' + q.pathname); assert((await fetch(x)).status === 200, 'page absente : ' + x); } }
  await done(ctx, page);
});

test('défi en solo, minuit UTC : « Retenter » passe au défi du nouveau jour', async () => {
  const ctx = await newCtx('minuit', { width: 900, height: 600 }), page = await ctx.newPage();
  await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => { window.__dockDefiDay('2027-03-01'); window.__dockDefiStart(); });
  await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.defi === '2027-03-01'; }, null, { timeout: 20000 });
  await page.evaluate(() => { window.__dockDefiDay('2027-03-02'); document.getElementById('treplay').click(); });
  await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.defi === '2027-03-02'; }, null, { timeout: 20000 });
  assert(await page.evaluate(() => { const D = window.__dockDEFI(), O = window.__dockDefiOf('2027-03-02', ''); return D.day === '2027-03-02' && D.seed === O.seed && D.wave === O.wave; }), 'la mer du nouveau jour n\'est pas appliquée');
  await done(ctx, page);
});

test('à plusieurs, téléphone debout puis couché : la même partie continue, droite', async () => {
  const ctx = await newCtx('debout-couche', { width: 390, height: 844 }, false, true), page = await ctx.newPage(); await relais(ctx);
  /* comme sur iPhone : pas de plein écran (et Chromium refuse de changer la taille d'une fenêtre en plein écran) */
  await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  const F = await openCouche(page, { lang: 'fr', ...DUO_Q }); await F.locator('#duob').tap(); await enVol(F, true); const code = await F.evaluate(() => window.__DUO.code);
  await page.setViewportSize({ width: 844, height: 390 }); await F.waitForFunction(() => innerWidth === 844 && !document.documentElement.classList.contains('couche'), null, { timeout: 15000 });
  assert(await page.evaluate(() => getComputedStyle(document.querySelector('iframe')).transform) === 'none', 'le cadre est resté tourné'); assert(await F.evaluate(() => window.__DUO.code) === code && await F.evaluate(() => document.getElementById('rot').classList.contains('hide')), 'la partie a été relancée en tournant le téléphone');
  await play(F, 21000); await done(ctx, page);
});
/* 📱 le navigateur d'Instagram ne pivote jamais (31/12/2026 : des joueurs bloqués à « tourne ton téléphone ») : le jeu se couche tout seul */
test('départ à plusieurs, téléphone : aucun bouton ne recouvre les notes', async () => {
  for (const [w, h] of [[640, 360], [844, 390]]) { const ctx = await newCtx('notes-' + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await relais(ctx); await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').tap(); await enVol(page, true).catch(() => {}); await page.waitForSelector('#beat:not(.hide)', { timeout: 20000 }); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const b = document.getElementById('beat').getBoundingClientRect(), vu = e => { let o = 1; for (let q = e; q; q = q.parentElement) o *= +getComputedStyle(q).opacity; return o; }, L = [...document.querySelectorAll('button, .duoe, .toast.on')].filter(e => { const q = e.getBoundingClientRect(), s = getComputedStyle(e); return !e.closest('#beat') && q.width && s.visibility === 'visible' && vu(e) > 0.05 && q.left < b.right - 2 && q.right > b.left + 2 && q.top < b.bottom - 2 && q.bottom > b.top + 2; }); return { boutons: document.querySelectorAll('.duoe button').length, L: L.map(e => (e.id || e.className) + ' ' + e.textContent.slice(0, 12)) }; });
    assert(r.boutons, 'pas de boutons de réaction à contrôler'); assert(!r.L.length, 'par-dessus les notes : ' + r.L.join(' / ')); await done(ctx, page); }
});
test('téléphone, au pouce : glisser d\'une flèche à l\'autre change de côté, ↩ demande avant de quitter, rien ne se chevauche', async () => {
  for (const [w, h] of [[540, 375], [568, 320]]) { const ctx = await newCtx('pouce-' + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await relais(ctx); await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').tap(); await enVol(page, true);
    await page.evaluate(() => { const t = window.__dockTest(); window.__dockFly(0, -70, 0.2); t.sta = 100; t.v = t.vl*1.5; }); await page.waitForFunction(() => !document.getElementById('tl').classList.contains('hide2') && getComputedStyle(document.querySelector('.duoe')).opacity === '1', null, { timeout: 15000 });
    /* au doigt, le navigateur envoie tous les mouvements au bouton touché en premier : on les rejoue tels quels */
    const g = await page.evaluate(() => { const L = document.getElementById('tl'), R = document.getElementById('tr'), c = e => { const q = e.getBoundingClientRect(); return [q.left + q.width/2, q.top + q.height/2]; }, ev = (n, e, [x, y]) => e.dispatchEvent(new PointerEvent(n, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })), vu = () => (L.classList.contains('on') ? 'g' : '') + (R.classList.contains('on') ? 'd' : ''), l = c(L), r = c(R), o = [];
      ev('pointerdown', R, r); o.push(vu()); ev('pointermove', R, l); o.push(vu()); ev('pointermove', R, r); o.push(vu()); ev('pointermove', R, l); ev('pointerup', R, l); o.push(vu()); ev('pointerdown', L, l); o.push(vu()); ev('pointermove', L, [l[0] + 20, l[1] - 60]); o.push(vu()); ev('pointerup', L, l); o.push(vu()); return o.join(','); });
    assert(g === 'd,g,d,,g,g,', w + ' : flèches ' + g);
    const m = await page.evaluate(() => { const B = s => document.querySelector(s).getBoundingClientRect(), croise = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1, d = B('.duoe'); return [croise(d, B('#tr')) && 'réactions sur ➡️', croise(d, B('#tp')) && 'réactions sur Pump', d.width < 100 && 'réactions absentes'].filter(Boolean).join(' / '); }); assert(!m, w + ' : ' + m);
    await page.locator('#tback').tap(); await page.waitForTimeout(400); const q1 = await page.evaluate(() => { const t = window.__dockTest(), b = document.getElementById('tback'); return { joue: !!t && !t.done, sur: b.classList.contains('sur'), mot: b.dataset.q, dessin: getComputedStyle(b, '::before').content }; });
    /* Firefox rend « attr(data-q) » tel quel, Chrome et Safari le texte : on lit le mot sur le bouton, et on vérifie que le style s'en sert */
    assert(q1.joue && q1.sur && /Quitter/.test(q1.mot) && /Quitter|data-q/.test(q1.dessin), w + ' : un seul appui sur ↩ a quitté la partie, ou ne demande rien ' + JSON.stringify(q1));
    await page.locator('#tback').tap(); await page.waitForFunction(() => !window.__dockTest(), null, { timeout: 5000 }); await done(ctx, page); }
});
/* « cache Objectifs pendant le vol » (Paul, 31/12) : rien en l'air, la liste s'ouvre au garage */
test('objectifs : rien pendant le vol, la liste s\'ouvre et se ferme au garage, un objectif réussi y est coché', async () => {
  for (const [w, h, doigt] of [[540, 375, true], [844, 390, true], [1280, 800, false]]) { const ctx = await newCtx('objectifs-' + w, { width: w, height: h }, false, doigt), page = await ctx.newPage(), appui = q => doigt ? page.locator(q).tap() : page.locator(q).click(); await relais(ctx);
    await open(page, { lang: 'fr', ...DUO_Q }); await appui('#objg'); await page.waitForFunction(() => +getComputedStyle(document.getElementById('objp')).opacity > 0.95);
    const L = await page.evaluate(() => { const p = document.getElementById('objp'), r = p.getBoundingClientRect(), d = [...p.querySelectorAll('.ol div')], c = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); p.scrollTop = 9999; const bas = Math.max(...d.map(e => e.getBoundingClientRect().bottom)), z = p.getBoundingClientRect().bottom; p.scrollTop = 0; return { n: d.length, puce: document.getElementById('objg').textContent, dedans: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, devant: p.contains(c), bas: bas <= z, large: p.scrollWidth <= p.clientWidth, police: parseFloat(getComputedStyle(d[0]).fontSize) }; });
    assert(L.n > 10 && L.puce.includes('0/' + L.n) && L.dedans && L.devant && L.bas && L.large && L.police >= 12, w + 'x' + h + ' liste au garage : ' + JSON.stringify(L)); await page.screenshot({ path: OUT + '/objectifs-' + w + '.png' });
    await appui('#objp .circ'); await page.waitForFunction(() => getComputedStyle(document.getElementById('objp')).visibility === 'hidden');
    await appui('#duob'); await enVol(page, true); await page.evaluate(() => window.__dockFly(0, -140, 0.4)); await page.waitForTimeout(700);
    const vu = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => /objectifs/i.test(e.textContent) && !e.children.length && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(e => e.id || e.className || e.tagName)); assert(!vu.length, w + 'x' + h + ' « Objectifs » encore affiché en vol : ' + vu);
    await page.evaluate(() => { window.__dockTest().score = 200000; }); await page.waitForFunction(() => /"s1"/.test(localStorage.getItem('dock-obj') || ''), null, { timeout: 20000 });
    await page.evaluate(() => document.getElementById('tback').click()); await page.waitForFunction(() => !window.__dockTest() && /nouveau/.test(document.getElementById('objg').textContent)); await appui('#objg'); await page.waitForFunction(() => document.querySelectorAll('#objp .ok').length > 0 && +getComputedStyle(document.getElementById('objp')).opacity > 0.95);
    await done(ctx, page); }
});
test('garage, téléphone : le menu ⋯ passe devant tout le reste, chaque ligne se touche', async () => {
  for (const [w, h] of [[540, 375], [568, 320], [844, 390]]) { const ctx = await newCtx('menu-' + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.locator('#gmoreb').tap(); await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const M = document.getElementById('gmenu'), m = M.getBoundingClientRect(), L = [...M.children].filter(e => e.getBoundingClientRect().height > 4); return { n: L.length, haut: Math.round(m.top), couvert: L.filter(e => { const q = e.getBoundingClientRect(), x = document.elementFromPoint(q.left + q.width/2, q.top + q.height/2); return !(x && e.contains(x)); }).map(e => e.textContent.trim().slice(0, 24)) }; });
    assert(r.n >= 3 && r.haut >= 0, w + ' : menu ' + JSON.stringify(r)); assert(!r.couvert.length, w + ' : lignes cachées : ' + r.couvert.join(' / ')); await done(ctx, page); }
});
test('écran qui ne pivote jamais (Instagram) : le jeu est couché, plein écran, sans message bloquant, et se joue au doigt', async () => {
  for (const [w, h] of [[390, 760], [360, 612]]) { const ctx = await newCtx('couche-' + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { ws.send(JSON.stringify({ k: 'no', why: 'full' })); ws.close({ code: 4001 }); }); await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
    const F = await openCouche(page, { lang: 'fr', ...DUO_Q });
    const r = await F.evaluate(() => { const q = parent.document.querySelector('iframe').getBoundingClientRect(); return { W: innerWidth, H: innerHeight, paysage: matchMedia('(orientation: landscape)').matches, rot: !document.getElementById('rot').classList.contains('hide'), cadre: [q.left, q.top, q.width, q.height].map(Math.round), jeux: parent.document.querySelectorAll('canvas').length, reste: parent.document.querySelectorAll('plaintext, script[type=module]').length }; });
    assert(r.W === h && r.H === w && r.paysage && !r.rot && r.cadre.join() === [0, 0, w, h].join() && !r.jeux && !r.reste, 'jeu mal couché : ' + JSON.stringify(r));
    /* le haut du jeu est à droite de l'écran : on tourne le téléphone vers la gauche, comme d'habitude */
    const b = await F.locator('#duob').boundingBox(), g = await F.evaluate(() => { const q = document.getElementById('duob').getBoundingClientRect(); return [innerHeight - q.bottom, q.left]; }); assert(Math.abs(b.x - g[0]) < 2 && Math.abs(b.y - g[1]) < 2, 'le jeu est tourné du mauvais côté : ' + JSON.stringify({ b, g }));
    await F.locator('#duob').tap(); await F.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff; }, null, { timeout: 30000 });
    /* le gros bouton répond là où on le voit */
    await F.evaluate(() => { window.__tp = 0; document.getElementById('tp').addEventListener('pointerdown', () => window.__tp++); }); const t = await F.locator('#tp').boundingBox(); await page.touchscreen.tap(t.x + t.width/2, t.y + t.height/2); await F.waitForFunction(() => window.__tp > 0, null, { timeout: 5000 });
    assert(t.x >= 0 && t.y >= 0 && t.x + t.width <= w && t.y + t.height <= h, 'le bouton sort de l\'écran : ' + JSON.stringify(t)); await done(ctx, page); }
});
test('jeu couché : partie, carte de fin et formulaire du classement, au doigt', async () => {
  const [w, h] = [320, 568], ctx = await newCtx('couche-fin', { width: w, height: h }, false, true), page = await ctx.newPage(); await relais(ctx); await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
  const F = await openCouche(page, { lang: 'fr', ...DUO_Q }); await F.locator('#duob').tap(); await enVol(F, true); await page.waitForTimeout(1200); await page.screenshot({ path: OUT + '/couche-vol.png' });
  await play(F, 52000); await page.waitForTimeout(900); await page.screenshot({ path: OUT + '/couche-fin.png' });
  const etat = () => F.evaluate(() => { const e = document.getElementById('endc'), q = e.getBoundingClientRect(); return { haut: e.scrollTop, max: e.scrollHeight - e.clientHeight, x: q.left + q.width/2, y: q.top + q.height/2, H: innerHeight, W: innerWidth }; }), z = await etat(); assert(z.max <= 1, 'la carte de fin ne tient plus entière à l\'écran : ' + JSON.stringify(z));
  /* elle tient sans défiler ; on la rallonge exprès pour vérifier que le doigt la fait toujours défiler */ await F.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'height:160px;flex:none'; document.getElementById('elb').append(d); }); const a = await etat(); assert(a.max > 20, 'rien à faire défiler : ' + JSON.stringify(a));
  if (CHROME) {   /* glisser vers le haut du jeu = vers la droite de l'écran */ const cdp = await ctx.newCDPSession(page), y = a.x, x0 = a.H - (a.y + 90), t = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: d === null ? [] : [{ x: x0 + d, y }] });
    await t('touchStart', 0); for (let d = 10; d <= 170; d += 10) { await t('touchMove', d); await page.waitForTimeout(16); } await t('touchEnd', null); await page.waitForTimeout(500); const b = await etat(); assert(b.haut > Math.min(60, a.max*0.6), 'la carte de fin ne défile pas au doigt : ' + JSON.stringify({ a, b })); }
  await F.locator('#eagain').scrollIntoViewIfNeeded(); await F.locator('#eagain').tap(); await F.waitForFunction(() => { const t = window.__dockTest(); return t && !t.done; }, null, { timeout: 20000 }); await done(ctx, page);
});
test('jeu couché : clavier, encoche, langue et liens', async () => {
  const ctx = await newCtx('couche-divers', { width: 390, height: 760 }, false, true), page = await ctx.newPage(); await ctx.addInitScript(() => { Element.prototype.requestFullscreen = undefined; }); const F = await openCouche(page, { lang: 'fr', mode: 'carve' });
  /* le clavier d'Android réduit la hauteur : le jeu ne doit pas se retourner */
  await F.evaluate(() => { const i = document.createElement('input'); i.id = 'essai'; i.style.cssText = 'position:fixed;top:40%;left:60%;z-index:99;font-size:16px'; document.body.appendChild(i); i.focus(); }); await page.setViewportSize({ width: 390, height: 340 }); await page.waitForTimeout(600);
  const k = await F.locator('#essai').boundingBox(); assert(await F.evaluate(() => innerWidth) === 760, 'le clavier a retourné le jeu'); assert(k.y >= 0 && k.y + k.height <= 340, 'le champ est caché par le clavier : ' + JSON.stringify(k));
  await page.setViewportSize({ width: 390, height: 760 }); await page.waitForTimeout(500); const z = await page.evaluate(() => { const q = document.querySelector('iframe').getBoundingClientRect(); return [q.left, q.top, q.width, q.height].join(); }); assert(z === '0,0,390,760', 'le jeu ne revient pas en place après le clavier : ' + z); await F.evaluate(() => document.getElementById('essai').remove());
  /* encoche en haut du téléphone : elle est à gauche du jeu couché */
  const m = await page.evaluate(() => { document.getElementById('enc').style.padding = '47px 1px 34px 2px'; window.dockPlace(); const s = document.querySelector('iframe').contentDocument.documentElement.style; return ['t', 'r', 'b', 'l'].map(k => s.getPropertyValue('--enc-' + k)).join(); }); assert(m === '1px,34px,2px,47px', 'marges de l\'encoche : ' + m);
  assert(await F.evaluate(() => document.querySelector('base').target) === '_top', 'un lien s\'ouvrirait dans le cadre couché');
  await F.evaluate(() => { const l = document.getElementById('lang'); l.value = 'en'; l.dispatchEvent(new Event('change')); }); await page.waitForURL(/lang=en/, { timeout: 20000 }); await done(ctx, page);
});

test('module multijoueur introuvable : départ en solo quand même', async () => {
  const ctx = await newCtx('module-absent', { width: 900, height: 600 }), page = await ctx.newPage(); ctx.panneVoulue = /dock-duo\.js/;
  await ctx.route(/dock-duo\.js/, r => r.abort()); await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, false);
  assert(await page.evaluate(() => !!window.__dockTest().defi), 'le solo de secours doit être le défi du jour'); await done(ctx, page);
});

test('classement en panne : la partie se joue et la carte de fin s\'affiche avec un message', async () => {
  const ctx = await newCtx('classement-panne', { width: 900, height: 600 }), page = await ctx.newPage(); ctx.panneVoulue = new RegExp(LB); await relais(ctx);
  await ctx.addInitScript(() => localStorage.setItem('dock-lb-pseudo', 'sans.classement')); await ctx.route(LB + '/**', r => r.abort());
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true);
  await page.evaluate(() => { const t = window.__dockTest(); window.__dockFly(t.x || 0, (t.z || 0) - 12, 0.4); Object.assign(t, { manual: true, mt0: t.fN - 121000, score: 22000 }); });
  await page.waitForSelector('#endc:not(.hide)', { timeout: 30000 }); await page.waitForFunction(() => ((document.querySelector('#elb .lbo') || {}).textContent || '').length > 5, null, { timeout: 20000 });
  await clickable(page, ['#eshare', '#eagain', '#emenu'], 'carte de fin sans classement', 3); await done(ctx, page);
});

/* 🧾 chaque texte du vol a sa place (02/01/2027 : sur ordinateur, « C'EST PARTI ! » passait derrière la barre agrandie par « pied avant »). On allume tout à la fois et on suit un « points gagnés » du début à la fin de son envol */
const TEXTES_VOL = ({ foot, shore, defi }) => { const $ = i => document.getElementById(i), R = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, touche = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1, F = [], O = {};
  window.__dockHold(true); { let b = $('dban'); if (!b) { b = document.createElement('div'); b.id = 'dban'; document.body.append(b); } b.className = 'dban' + (defi ? '' : ' off'); b.textContent = '🏆 Défi du jour · Vendredi : grosse série au large'; b.style.transition = 'none'; } $('tkeys').innerHTML = '<span><kbd>↓</kbd> ' + foot.toLowerCase() + '</span>'; $('nfs').classList.remove('hide'); for (const i of ['slow', 'good', 'foot', 'shore']) { $(i).classList.remove('on'); $(i).style.animation = 'none'; }
  const montre = (i, x) => { $(i).textContent = x; $(i).classList.add('on'); O[i] = R($(i)); }; montre('foot', foot); montre('shore', shore); O.barre = R($('tbar')); const H = { chrono: $('ntime'), houle: $('nfswave'), score: document.querySelector('.nfs-score'), vitesse: document.querySelector('.nfs-gauge') }, Z = ['barre', ...Object.keys(H), ...(defi ? ['dban'] : [])]; if (defi) { O.dban = R($('dban')); if (matchMedia('(pointer: coarse)').matches) for (const k of ['houle', 'chrono']) Z.splice(Z.indexOf(k), 1); } for (const k in H) O[k] = R(H[k]); for (const i of ['foot', 'shore']) for (const k of Z) if (touche(O[i], O[k])) F.push(i + ' sur ' + k); if (touche(O.foot, O.shore)) F.push('foot sur shore');
  $('pops').innerHTML = '<div class="pop">CARVE ×3 !<em>+10 000</em></div>'; const p = $('pops').firstChild, a = p.getAnimations()[0]; a.pause(); const D = a.effect.getComputedTiming().duration;
  for (let k = 0.15; k < 0.99; k += 0.05) { a.currentTime = k*D; if (+getComputedStyle(p).opacity < 0.12) continue; O.pop = R(p); for (const z of [...Z, 'foot', 'shore']) if (touche(O.pop, O[z])) F.push('points sur ' + z + ' à ' + k.toFixed(2)); } O.popFin = O.pop; a.currentTime = 0.3*D; O.pop = R(p);
  /* le plus long message du jeu, dans cette langue, ne touche pas les compteurs */ { const D = window.DOCK_I18N[document.documentElement.lang].ui, X = (window.DOCK_I18N_EXTRA || {})[document.documentElement.lang] || {}; O.long = 0; for (const [k, v] of Object.entries({ ...D, ...X })) { if (!/^p[A-Z]/.test(k) || typeof v !== 'string') continue; p.innerHTML = v; p.style.marginLeft = '10px'; const q = R(p); O.long = Math.max(O.long, q[2] - q[0]); for (const z of [...Z.filter(z => z !== 'dban')]) if (touche(q, O[z])) F.push('« ' + v.slice(0, 20) + ' » sur ' + z); } }
  return { F: [...new Set(F)], O }; };
for (const [w, h, tel] of [[1280, 720], [1000, 640], [1440, 900], [1100, 560], [960, 500], [740, 900], [568, 320, 1], [640, 360, 1], [667, 375, 1], [844, 390, 1], [932, 430, 1]]) test('textes du vol, ' + (tel ? 'téléphone ' : 'ordinateur ') + w + 'x' + h + ' : points gagnés, « pied avant », alertes et barre du haut ne se recouvrent jamais', async () => {
  for (const lang of ['fr', 'de']) { const ctx = await newCtx('textes-' + w + lang, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await page.addInitScript(ATT_LAC); await page.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang, mode: 'carve', duosrv: 'ws://localhost:9', alea: '0' }); await partieLac(page);
    await page.evaluate(() => { const t = window.__dockTest(); t.swim = t.crashA = t.takeoff = null; t.manual = true; t.pumpUp = null; window.__dockFly(-0.9, -40, 0); window.__dockHold(true); window.__dockTemps(3, 16); });
    for (const defi of [true, false]) { const r = await page.evaluate(TEXTES_VOL, { defi, ...(lang === 'fr' ? { foot: 'PIED AVANT', shore: '⚠️ Trop près du gros bateau !' } : { foot: 'VORDERER FUSS', shore: '⚠️ Zu nah am großen Schiff!' }) }); await page.waitForTimeout(350); await page.screenshot({ path: path.join(OUT, `textes-${w}x${h}-${lang}.png`) }); console.log('      ' + lang + (defi ? ' défi ' : ' ') + JSON.stringify(r)); assert(!r.F.length, lang + ' ' + w + 'x' + h + (defi ? ', bandeau du défi' : '') + ' : ' + r.F.join(', ')); } await done(ctx, page); }
});
test('navigateur sans 3D : un message clair au lieu d\'un chargement sans fin', async () => {
  const ctx = await newCtx('sans-3d', { width: 800, height: 500 }), page = await ctx.newPage(); ctx.panneVoulue = /webgl/i;
  await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  for (const [l, mot] of [['fr', /afficher la 3D/], ['en', /cannot display 3D/], ['de', /kein 3D/]]) { await page.goto(url({ lang: l, mode: 'carve' })); await page.waitForSelector('#bootko', { timeout: 30000 }); assert(mot.test(await page.locator('#bootko').innerText()), 'message absent en ' + l); }
  ctx.errors = ctx.errors.filter(e => !/webgl/i.test(e)); await done(ctx, page);
});

test('stockage du navigateur interdit (navigation privée) : le jeu se charge et se joue', async () => {
  const ctx = await newCtx('stockage-interdit', { width: 900, height: 600 }), page = await ctx.newPage(); await relais(ctx);
  await ctx.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('interdit', 'SecurityError'); } }); });
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await done(ctx, page);
});

test('garage : 60 ailes à la suite, aucun « undefined » ni « NaN » affiché', async () => {
  const ctx = await newCtx('ailes-suite', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  const r = await page.evaluate(async () => { const vus = new Set(), bad = []; for (let i = 0; i < 60; i++) { const n = document.getElementById('next'); n.click(); await new Promise(z => setTimeout(z, 30)); const t = document.body.innerText; vus.add((document.getElementById('name') || document.body).innerText); const m = /[^\n]*(undefined|NaN|\[object)[^\n]*/.exec(t); if (m) bad.push(m[0].slice(0, 120)); } return { vus: vus.size, bad: [...new Set(bad)] }; });
  assert(!r.bad.length, 'texte cassé : ' + r.bad.slice(0, 5).join(' | ')); assert(r.vus >= 5, 'les ailes ne changent pas (' + r.vus + ')'); await done(ctx, page);
});

/* relecture du 28/12 */
test('à plusieurs, retour d\'un autre onglet bien après la fin : la durée envoyée reste celle d\'une partie, le score est accepté', async () => {
  const ctx = await newCtx('onglet-cache', { width: 900, height: 600 }), page = await ctx.newPage(); await relais(ctx); let envoi = null;
  await ctx.addInitScript(() => localStorage.setItem('dock-lb-pseudo', 'onglet.cache')); page.on('request', r => { if (r.method() === 'POST' && r.url() === LB + '/score') envoi = JSON.parse(r.postData()); });
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await page.waitForFunction(() => window.__dockTest().lb.tk);
  await page.evaluate(() => { const t = window.__dockTest(); window.__dockFly(t.x || 0, (t.z || 0) - 12, 0.4); Object.assign(t, { manual: true, mt0: t.fN - 165000, score: 30000, pumps: 120, turns: 20, airT: 98 }); });
  await waitLbo(page, /Score envoyé/, 30000); assert(envoi && envoi.dur === 120, 'durée envoyée : ' + (envoi && envoi.dur)); await done(ctx, page);
});
test('à plusieurs, connexion figée sans être fermée : « Encore » part en solo au bout de 5 s au lieu de ne rien faire', async () => {
  const ctx = await newCtx('fige', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await play(page, 43000); R.muet = true;
  await page.locator('#eagain').click(); await enVol(page, false, 25000); await done(ctx, page);
});
test('à plusieurs, coupure pile à la fin : le score du plan d\'eau est redit après la reconnexion', async () => {
  const ctx = await newCtx('fin-coupee', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await play(page, 43000); const dit = R.corps.filter(m => m.k === 'fin').map(m => m.s); R.corps.length = 0;
  await R.sock.close({ code: 1011 }); for (let i = 0; i < 150 && !R.corps.some(m => m.k === 'fin'); i++) await page.waitForTimeout(100);
  assert(dit.length === 1 && R.corps.filter(m => m.k === 'fin').map(m => m.s).join() === dit.join(), 'score non redit : ' + JSON.stringify([dit, R.corps.map(m => m.k)])); await done(ctx, page);
});
test('à plusieurs, « Jouer sans classement » : le nom enregistré n\'est pas donné aux autres', async () => {
  const ctx = await newCtx('sans-nom', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await ctx.addInitScript(() => { localStorage.setItem('dock-lb-pseudo', 'reste.cache'); localStorage.setItem('dock-lb-tok', 'jetondetestjetondetest01'); localStorage.setItem('dock-lb-off', '1'); });
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); assert(!R.recus.includes('me'), 'le nom est parti quand même'); await done(ctx, page);
});
test('à plusieurs, passage par la Prof avant de partir : l\'aile choisie est gardée, et c\'est celle que voient les autres', async () => {
  const ctx = await newCtx('aile-gardee', { width: 1100, height: 700 }), page = await ctx.newPage(), R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q, duo: 'testeau2' }); await page.waitForFunction(() => window.__DUO && window.__DUO.code, null, { timeout: 20000 });
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.getElementById('next').click()); const nom = () => page.evaluate(() => document.getElementById('wn').innerText.trim()), choisie = await nom();
  await page.evaluate(() => document.getElementById('back').click()); await page.waitForSelector('#dlg:not(.hide)'); await page.locator('.duop .m').click(); await enVol(page, true);
  const dit = R.corps.find(m => m.k === 'play'); assert(await nom() === choisie, 'aile changée : ' + choisie + ' → ' + await nom()); assert(dit && choisie.toLowerCase().includes(dit.d.w.toLowerCase()), 'les autres voient ' + (dit && dit.d.w) + ' au lieu de ' + choisie); await done(ctx, page);
});

/* relecture : un conseil arrivé pile à la fin cachait « Changer de spot » et « Revenir au menu principal » */
for (const [n, vp, tel] of [['ordinateur', { width: 1280, height: 720 }], ['petite fenêtre', { width: 900, height: 506 }], ['téléphone', { width: 667, height: 375 }, true]]) test('carte de fin, ' + n + ' : un conseil de dernière seconde ne recouvre aucun bouton, le bandeau du défi s\'efface', async () => {
  const ctx = await newCtx('conseil-fin-' + vp.width, vp, false, !!tel), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  if (!tel) { const p = await page.evaluate(() => { const D = document.getElementById('dban'), P = document.getElementById('pops'); D.classList.remove('off'); return { bandeau: Math.round(D.getBoundingClientRect().bottom), points: Math.round(P.getBoundingClientRect().top) }; }); assert(p.bandeau > 20 && p.points >= p.bandeau, 'les points gagnés passent sous le bandeau du défi ' + JSON.stringify(p)); }
  /* un conseil est à l'écran quand la partie finit : il s'efface, et le suivant (choc, méduse…) ne s'affiche plus ; « image enregistrée » passe encore */
  await page.evaluate(() => { window.__dockFly(0, -70, 0); const t = window.__dockTest(); window.__toast('Conseil de jeu'); window.__vu = document.getElementById('toast').classList.contains('on'); Object.assign(t, { manual: true, mt0: t.fN - 121000 }); }); await page.waitForSelector('#endc:not(.hide)', { timeout: 60000 });
  const c = await page.evaluate(() => { const T = document.getElementById('toast'), o = { avant: window.__vu, fin: T.classList.contains('on') }; window.__toast('Un autre conseil'); o.apres = T.classList.contains('on'); window.__toast('Image enregistrée', 1); o.image = T.classList.contains('on'); return o; });
  assert(c.avant && !c.fin && !c.apres && c.image, 'conseil de jeu sur la carte de fin : ' + JSON.stringify(c));
  const r = await page.evaluate(() => { const T = document.getElementById('toast'), D = document.getElementById('dban'); document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} }); T.textContent = document.getElementById('back') ? '🌊 Devant la crête, l\'eau monte et soulève ton foil : pompe pile à ce moment-là, ça relance fort !' : ''; T.classList.add('on'); D.style.transition = 'none'; const t = T.getBoundingClientRect();
    return { t: [t.left, t.top, t.right, t.bottom].map(Math.round), B: [...document.querySelectorAll('#endc button')].filter(b => b.offsetWidth).map(b => { const q = b.getBoundingClientRect(); return { id: b.id || b.className, sous: q.top < t.bottom && q.bottom > t.top && q.left < t.right && q.right > t.left }; }), bandeau: getComputedStyle(D).opacity }; });
  assert(r.t[3] > r.t[1] && r.B.length >= 3, 'rien à comparer : ' + JSON.stringify(r)); assert(!r.B.some(b => b.sous), 'le conseil recouvre un bouton : ' + JSON.stringify(r)); assert(r.bandeau === '0', 'le bandeau du défi reste sur la carte');
  /* partie libre (la carte perd sa grille du défi) : les boutons d'une même ligne sont alignés */
  const L = await page.evaluate(() => { const c = document.getElementById('endc'); c.classList.remove('defi'); return [...c.querySelectorAll('.erow button')].filter(b => b.offsetWidth).map(b => { const q = b.getBoundingClientRect(); return { id: b.id, y: (q.top + q.bottom) / 2, h: q.height }; }); });
  assert(L.length >= 3 && L.every((b, i) => L.every(d => Math.abs(b.y - d.y) < 1.5 || Math.abs(b.y - d.y) > b.h * 0.7)), 'boutons décalés sur une même ligne : ' + JSON.stringify(L)); await done(ctx, page);
});
test('trop au large : « reviens ! » s\'affiche seul, jamais par-dessus « tu ralentis »', async () => {
  const ctx = await newCtx('trop-au-large', { width: 1280, height: 720 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await ctx.addInitScript(decaler, Date.parse('2027-01-02') - Date.parse(new Date().toISOString().slice(0, 10)));   /* un jour de vraie houle : par mer d'huile, « tu ralentis » ne s'affiche pas */ await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  /* 1 à 2 s de jeu pas à pas par endroit (sans dessiner la mer : une machine sans carte graphique y passerait des minutes), face au large, dans la zone d'alerte ; témoin : plus près du bord, « tu ralentis » s'affiche bien */
  const r = await page.evaluate(() => { const t = window.__dockTest(), on = id => document.getElementById(id).classList.contains('on'), tour = (z, n) => { const o = { alerte: 0, ralentis: 0, ensemble: 0 }; for (let i = 0; i < n; i++) { if (i % 40 === 0) { t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, z, 0); t.v = 7; t.popT = 0; } window.__dockStep(1, 17); const a = on('shore'), s = on('slow'); o.alerte += a; o.ralentis += s; o.ensemble += a && s; } return o; }; window.__gl.render = () => {}; const P = [-90, -150, -175].map(z => tour(z, 80)); return { pres: { alerte: P.reduce((n, o) => n + o.alerte, 0), ralentis: P.reduce((n, o) => n + o.ralentis, 0) }, loin: tour(-200, 120) }; });
  console.log('      ' + JSON.stringify(r)); assert(r.pres.ralentis > 0 && r.pres.alerte === 0, 'témoin : « tu ralentis » ne s\'affiche plus du tout ' + JSON.stringify(r)); assert(r.loin.alerte > 60, 'pas d\'alerte au large ' + JSON.stringify(r)); assert(r.loin.ensemble <= 2, 'deux messages l\'un sur l\'autre ' + JSON.stringify(r)); await done(ctx, page);
});
test('score final : les objectifs validés à la fin comptent (carte, partie et classement identiques)', async () => {
  const ctx = await newCtx('score-final', { width: 900, height: 600 }), page = await ctx.newPage(); await relais(ctx); let envoi = null;
  await ctx.addInitScript(() => localStorage.setItem('dock-lb-pseudo', 'score.final')); page.on('request', r => { if (r.method() === 'POST' && r.url() === LB + '/score') envoi = JSON.parse(r.postData()); });
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await page.waitForFunction(() => window.__dockTest().lb.tk);
  /* aucune chute et peu de pumps : au moins 2 objectifs de fin à 2 000 points */
  await page.evaluate(() => { const t = window.__dockTest(); window.__dockFly(t.x || 0, (t.z || 0) - 12, 0.4); Object.assign(t, { manual: true, mt0: t.fN - 121000, score: 30000, pumps: 50, falls: 0, cols: 0, airT: 98 }); });
  await waitLbo(page, /Score envoyé/, 30000);
  const v = await page.evaluate(() => ({ carte: +document.getElementById('escore').textContent.replace(/\D/g, ''), partie: Math.round(window.__dockTest().score), payes: window.__dockTest().objPaid || [] }));
  assert(['nofall', 'lowpump'].every(i => v.payes.includes(i)), 'objectifs de fin non validés : ' + JSON.stringify(v));
  assert(v.carte === v.partie && v.carte >= 34000 && envoi && envoi.score === v.carte, 'scores différents : ' + JSON.stringify({ ...v, envoye: envoi && envoi.score }));
  await done(ctx, page);
});

test('à plusieurs, serveur muet : départ en solo tout seul, score publié', async () => {
  const ctx = await newCtx('panne-muet', { width: 900, height: 600 }), page = await ctx.newPage();
  await ctx.addInitScript(() => { localStorage.setItem('dock-lb-pseudo', 'panne.muet'); });
  await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, () => {});
  await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.duo && t.defi; }, null, { timeout: 25000 });
  await play(page, 42000); await waitLbo(page, /Score envoyé/, 15000);
  await done(ctx, page);
});

test('ordinateur : défi lancé depuis l\'accueil, retour au garage sans la Prof par-dessus', async () => {
  const ctx = await newCtx('ordi-retour', { width: 1600, height: 860 }), page = await ctx.newPage();
  await open(page, { lang: 'fr' });
  await page.waitForSelector('#lbside:not(.hide)', { timeout: 15000 });
  await page.locator('#lbside button').last().click(); await page.locator('#lbplay').click();
  await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.defi; }, null, { timeout: 15000 });
  assert(await page.evaluate(() => ['dlg', 'big'].every(i => document.getElementById(i).classList.contains('hide'))), 'la Prof de l\'accueil reste ouverte pendant la partie');
  await page.locator('#tback').click();
  await clickable(page, ['#duob', '#gmoreb', '#lbb'], 'garage au retour du défi', 3);
  assert(await page.evaluate(() => document.body.classList.contains('indock')), 'le garage n\'est pas remis en place');
  await done(ctx, page);
});

/* vu en préparant une vidéo : « Introduction to Pump Foiling » sortait de l'écran sur téléphone */
test('accueil, première diapo : le titre tient sur un téléphone dans les 5 langues', async () => {
  for (const w of [360, 390]) { const ctx = await newCtx('diapo' + w, { width: w, height: 780 }), page = await ctx.newPage();
    for (const l of ['', 'en/', 'es/', 'it/', 'de/']) { await page.goto(SITE + '/' + l + '?diapo' + (l ? '' : '&lang=fr'), { waitUntil: 'domcontentloaded' }); const r = await page.evaluate(() => { const e = document.getElementById('dt'), q = document.createRange(); q.selectNodeContents(e); return [e.textContent, Math.round(q.getBoundingClientRect().right), innerWidth]; }); assert(r[1] <= r[2] - 8, 'titre coupé à ' + w + ' px : ' + r.join(' ')); }
    await ctx.close(); } });

/* retour de Paul le 28/12 : au saut de l'échelle, le rider était à quatre pattes, une jambe dans le plateau */
test('départ de l\'échelle : buste relevé pendant tout le saut, mains lâchées de la planche, pied arrière au-dessus du plateau', async () => {
  const ctx = await newCtx('saut'), page = await ctx.newPage(); await open(page, { mode: 'carve', lang: 'fr' });
  const r = await page.evaluate(() => { const p = window.__dockH_.RUN.p, o = { buste: 9, mains: 9, pied: 9, bassin: 9 }; for (let i = 0; i <= 40; i++) { const k = i/40, ph = 3*k**1.45, d = Math.min(1, k/0.42), by = 0.95 - 1.2*d; window.__runPose('jump', k, ph, -0.38*(1 - d), by, -0.15*(1 - k)); o.buste = Math.min(o.buste, (p.neck.y - p.pel.y)/p.neck.distanceTo(p.pel)); if (k > 0.35) o.mains = Math.min(o.mains, p.hL.y - by, p.hR.y - by); if (k < 0.45) o.pied = Math.min(o.pied, p.fR.y); o.bassin = Math.min(o.bassin, p.pel.y - by); } window.__runPose('run', 0, 0); return o; });
  assert(r.buste > 0.8 && r.mains > 0.4 && r.pied > 0.05, 'saut à quatre pattes ou pied dans le plateau ' + JSON.stringify(r)); await ctx.close(); });

/* signalé par Paul le 28/12 : la RSX 1400 G2 n'avait pas la bonne forme. Les contours viennent maintenant des vues de dessus des fabricants */
test('ailes : envergure, surface et contour de chacune, et formes relevées sur les vraies', async () => {
  const ctx = await newCtx('formes'), page = await ctx.newPage(); await page.goto(SITE + '/index.html', { waitUntil: 'load' }); await page.waitForFunction(() => window.FOIL_WINGS);
  const r = await page.evaluate(async () => { const { wingShape } = await import('/' + [...performance.getEntriesByType('resource')].map(e => e.name).find(n => /dock-foil\.js/.test(n)).split('/').pop()), bad = [], F = {}; let n = 0;
    for (const br of FOIL_WINGS) for (const [nm, b, S] of br.w) { n++; const g = wingShape(br, nm, b, S), P = g.attributes.position.array, pl = g.userData, N = 400; let a = 0, x = 0, ok = true;
      for (let i = 0; i < P.length; i++) { if (!Number.isFinite(P[i])) ok = false; if (i % 3 === 0) x = Math.max(x, Math.abs(P[i])); } for (let i = 0; i < N; i++) { const c = pl.c(-1 + (2*i + 1)/N); if (!(c > 0)) ok = false; a += c*b/100/N; }
      if (!ok || Math.abs(2*x - b/100) > 0.002 || Math.abs(a*1e4/S - 1) > 0.01) bad.push(br.n + ' ' + nm);
      F[nm] = { c0: pl.c(0)*1000, te: e => (pl.le(e) + pl.c(e) - pl.le(0) - pl.c(0))/pl.c(0), le: e => (pl.le(e) - pl.le(0))/pl.c(0), tip: pl.c(0.95)/pl.c(0) }; g.dispose(); }
    const v = (n, k, e) => +(e === undefined ? F[n][k] : F[n][k](e)).toFixed(2);
    return { n, bad, g2: [v('RSX 1400 G2', 'c0'), v('RSX 1400 G2', 'te', 0.5), v('RSX 1400 G2', 'te', 0.9)], dk: [v('DK 1240', 'te', 0.9), v('DK 1240', 'tip')], rage: v('Rage 105', 'le', 0.6), flare: v('Flare 1050', 'te', 0.8) }; });
  assert(r.n > 380 && !r.bad.length, r.n + ' ailes, envergure ou surface fausse : ' + r.bad.join(', '));
  assert(r.g2[0] > 150 && r.g2[0] < 162 && r.g2[1] < -0.1 && r.g2[2] < -0.35, 'RSX 1400 G2 : corde de 15 à 16 cm et ventre au centre du bord de fuite attendus ' + r.g2);
  assert(Math.abs(r.dk[0]) < 0.15 && r.dk[1] > 0.3, 'DK 1240 : bord de fuite presque droit et bouts coupés ' + r.dk);
  assert(r.rage < 0.12 && r.flare > 0, 'Rage : bord d\'attaque presque droit ; Flare : bouts rejetés en arrière ' + r.rage + ' ' + r.flare); await ctx.close(); });

test('garage : grille de toutes les marques, choix en un clic, Échap ferme', async () => {
  const ctx = await newCtx('grille-marques'), page = await ctx.newPage();
  await open(page, { lang: 'fr', mode: 'carve' });
  const n = await page.evaluate(() => window.FOIL_WINGS.filter(b => b.w.length).length);
  await page.click('#bal');
  await page.waitForSelector('#ball:not(.hide) .bt', { timeout: 5000 });
  assert(await page.locator('#ball .bt').count() === n, 'il manque des marques dans la grille');
  await page.keyboard.press('Escape');
  assert(await page.locator('#ball').isHidden(), 'Échap ne ferme pas la grille');
  await page.click('#bal');
  await page.locator('#ball .bt', { hasText: 'Takoon' }).click();
  assert(await page.locator('#ball').isHidden(), 'la grille reste ouverte après le choix');
  assert(/Takoon/.test(await page.locator('.bp.on').innerText()), 'la marque choisie n\'est pas sélectionnée');
  await done(ctx, page);
});

test('ordinateur : pas de flèches en double, objectif fait affiché 4 s', async () => {
  const ctx = await newCtx('ordi-touches', { width: 1600, height: 860 }), page = await ctx.newPage();
  await open(page, { lang: 'fr', mode: 'carve' });
  assert(await page.locator('.sel .circ:visible').count() === 2, 'une seule paire de flèches attendue au garage');
  await page.evaluate(() => document.getElementById('test').click());
  await page.waitForFunction(() => window.__dockTest(), null, { timeout: 15000 });
  assert(await page.locator('#tkeys kbd').count() === 0, 'touches répétées en haut au départ');
  assert(/␣/.test(await page.locator('#tp').textContent()), 'la barre d\'espace doit être indiquée sur le bouton du bas');
  /* durée mesurée dans la page, de l'apparition au retrait */
  await page.evaluate(() => { window.__of = []; const vu = new Map(), F = document.getElementById('ofeed'), pose = F.prepend; F.prepend = function (n) { vu.set(n, performance.now()); return pose.call(this, n); };   /* l'instant exact de l'affichage : l'observateur n'est prévenu qu'après l'image en cours, jusqu'à 0,5 s plus tard sur une machine lente */
    new MutationObserver(l => l.forEach(m => { m.removedNodes.forEach(n => vu.has(n) && window.__of.push(Math.round(performance.now() - vu.get(n)))); })).observe(document.getElementById('ofeed'), { childList: true });
    const t = window.__dockTest(); window.__dockFly(t.x || 0, (t.z || 0) - 12, 0.4); Object.assign(t, { manual: true, mt0: performance.now(), score: 5200 }); });
  await page.waitForFunction(() => window.__of.length, null, { timeout: 45000 }); const ms = await page.evaluate(() => window.__of[0]);
  assert(ms >= 3500 && ms < 9000, 'objectif fait affiché ' + ms + ' ms au lieu de 4 s environ');
  await done(ctx, page);
});

/* ---------- la façon de rider : de vraies touches, aucune valeur de résultat injectée ---------- */
const ESPACE = { key: ' ', code: 'Space' };
/* partie du défi en solo (relais « plein ») : physique à pas fixe, donc le même résultat sur une machine lente ou rapide */
async function enMer(nom) { const ctx = await newCtx(nom, { width: 900, height: 600 }), page = await ctx.newPage(); await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { ws.send(JSON.stringify({ k: 'no', why: 'full' })); ws.close({ code: 4001 }); });
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, false); return { ctx, page }; }
/* pose le rider en vol face au large, joue pendant `ms` de jeu : pomper = une poussée toutes les 700 ms ; renvoie l'état à la fin.
   Le jeu avance au même pas fixe qu'en partie (1/60 s), à la main : de vraies touches et la vraie physique, sans attendre 27 s qu'un vol se passe ni dépendre de la vitesse de la machine */
const vole = (page, ms, pomper, cote) => page.evaluate(([ms, pomper, cote, ESPACE]) => { window.__dockHold(true); window.__dockFly(0, -60, 0); const t = window.__dockTest(), P = { pumps: t.pumps, score: t.score, turns: t.turns, falls: t.falls || 0 }, tape = (type, o) => dispatchEvent(new KeyboardEvent(type, { bubbles: true, ...o }));
  const H = 1000 / 60, f0 = t.fN; let e = 0, pas = 0, lp = -1e9, vmin = 1e9, tenu = '', cap = 0, h0 = t.h;
  for (;;) { e = t.fN - f0; pas++; vmin = Math.min(vmin, t.v); cap = Math.max(cap, Math.abs(t.h - h0)); if (t.done || t.swim || t.crashA || e > ms) break;
    if (pomper && e - lp > 700) { lp = e; tape('keydown', ESPACE); tape('keyup', ESPACE); }
    if (cote) { const k = Math.floor(e / cote) % 2 ? 'ArrowRight' : 'ArrowLeft'; if (k !== tenu) { if (tenu) tape('keyup', { key: tenu, code: tenu }); tape('keydown', { key: k, code: k }); tenu = k; } }
    t.fN = t.last + H; window.__dockTemps(1, H); }
  if (tenu) tape('keyup', { key: tenu, code: tenu }); return { v: t.v, vl: t.vl, vmin, cap, pas, chute: !!(t.swim || t.crashA) || (t.falls || 0) > P.falls, pumps: t.pumps - P.pumps, score: t.score - P.score, turns: t.turns - P.turns, sta: t.sta, s: e / 1000 }; }, [ms, pomper, cote, ESPACE]);

test('ordinateur, fenêtres étroites : au départ, les notes ne se chevauchent pas et rien ne passe sur le panneau de rythme', async () => {
  const ctx = await newCtx('rythme', { width: 1000, height: 700 }), page = await ctx.newPage(); await open(page, { lang: 'en', mode: 'carve' }); await page.evaluate(() => document.getElementById('test').click()); await page.waitForSelector('#beat:not(.hide)', { state: 'attached', timeout: 20000 });
  for (const [w, h] of [[1440, 900], [1200, 760], [1000, 700], [800, 600], [750, 620], [560, 700], [900, 450]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
    const r = await page.evaluate(() => { const R = e => e.getBoundingClientRect(), $ = i => document.getElementById(i), B = R($('beat')), N = [...document.querySelectorAll('#beat .note')].map(R).sort((a, b) => a.left - b.left), vu = e => e && R(e).width > 0 && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05 && getComputedStyle(e).display !== 'none', hit = a => a.left < B.right && B.left < a.right && a.top < B.bottom && B.top < a.bottom;
      return { fini: document.getElementById('beat').classList.contains('hide'), ecart: Math.min(...N.slice(1).map((n, i) => n.left - N[i].right)), note: N[0].height, dedans: B.left >= 0 && B.right <= innerWidth && B.bottom <= innerHeight, dessus: ['tl', 'tp', 'tr', 'tbar', 'dban'].filter(i => vu($(i)) && hit(R($(i)))) }; });
    assert(!r.fini, 'départ déjà fini, mesure impossible en ' + w + 'x' + h); assert(r.ecart >= 0 && r.note >= 18 && r.dedans && !r.dessus.length, w + 'x' + h + ' : ' + JSON.stringify(r)); }
  await done(ctx, page);
});
test('ordinateur, fenêtres moyennes : message du garage lisible sous le bandeau, barre d\'énergie jamais sous le bouton son, croix du panneau multijoueur dans le coin', async () => {
  const ctx = await newCtx('fenetres', { width: 900, height: 560 }), page = await ctx.newPage(); await relais(ctx); await open(page, { lang: 'fr', ...DUO_Q });
  for (const [w, h] of [[1280, 800], [900, 560], [700, 600]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const t = document.querySelector('.toast'); t.textContent = 'Un message du garage assez long pour prendre deux lignes dans une petite fenêtre.'; t.classList.add('on'); t.style.opacity = 1; const R = e => e.getBoundingClientRect(), a = R(t), b = R(document.querySelector('.banner')); return { sous: a.top - b.bottom, gauche: a.left, droite: innerWidth - a.right }; });
    assert(r.sous >= 0 && r.gauche >= 0 && r.droite >= 0, 'message du garage caché ou coupé en ' + w + 'x' + h + ' : ' + JSON.stringify(r)); }
  await page.setViewportSize({ width: 900, height: 560 }); await page.locator('#duob').click(); await enVol(page, true);
  await page.evaluate(() => { document.getElementById('thud').classList.remove('hide2'); });
  for (const w of [1280, 1000, 900, 800, 700]) { await page.setViewportSize({ width: w, height: 600 }); await page.waitForTimeout(250);
    const r = await page.evaluate(() => { const R = e => e.getBoundingClientRect(), j = R(document.querySelector('.tst')), s = R(document.getElementById('tsnd')), k = R(document.getElementById('tback')); return { ecart: (s.width ? s.left : k.left) - j.right, jauge: j.width }; }); assert(r.ecart >= 0 && r.jauge >= 40, 'jauge d\'énergie sous un bouton en ' + w + ' : ' + JSON.stringify(r)); }
  await page.setViewportSize({ width: 900, height: 560 }); await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest()); await page.waitForSelector('.duop button.x', { timeout: 10000 });
  const c = await page.evaluate(() => { const R = e => e.getBoundingClientRect(), x = R(document.querySelector('.duop button.x')), p = R(document.querySelector('.duop')); return { haut: x.top - p.top, droite: p.right - x.right, dessus: [...document.querySelectorAll('.duop button:not(.x), .duop span')].filter(e => { const b = R(e); return b.width && b.left < x.right && x.left < b.right && b.top < x.bottom && x.top < b.bottom; }).length }; });
  assert(c.haut < 14 && c.droite < 14, 'croix du panneau mal placée : ' + JSON.stringify(c)); await done(ctx, page);
});
test('garage carve : aile de départ tirée au hasard parmi celles qui carvent bien ; un lien direct ou un choix du joueur garde son aile', async () => {
  const ctx = await newCtx('hasard', { width: 1200, height: 760 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', alea: '1' });
  const nom = () => page.evaluate(() => document.getElementById('wb').textContent + ' ' + document.getElementById('wn').textContent);
  const r = await page.evaluate(() => { const f = window.__wingRnd, L = f.liste(), S = document.getElementById('brand'), ok = new Set(L.flatMap(x => x[1].map(w => S.options[x[0]].textContent + ' ' + w[0]))), lu = () => document.getElementById('wb').textContent + ' ' + document.getElementById('wn').textContent, carve = document.querySelector('#tabs button[data-k="carve"]'), vus = [], vrai = Math.random, premiere = lu();
    for (let i = 0; i < 12; i++) { f.fait = false; window.__dockGoW('Alpine Foil DW 1180'); Math.random = () => (i + 0.5) / 12; carve.click(); Math.random = vrai; vus.push(lu()); }
    const avant = lu(); carve.click(); return { marques: L.length, ailes: ok.size, petites: L.flatMap(x => x[1]).filter(w => w[2] < 1000).map(w => w[0]), hors: [premiere, ...vus].filter(n => !ok.has(n)), vus: new Set(vus).size, avant, apres: lu(), fait: f.fait }; });
  assert(r.marques >= 15 && r.ailes >= 20 && !r.petites.length && !r.hors.length && r.vus >= 10 && r.fait, 'tirage de l\'aile : ' + JSON.stringify(r));
  await open(page, { lang: 'fr', mode: 'carve', alea: '1', wing: 'Alpine Foil DW 1180' }); assert(await nom() === 'Alpine Foil DW 1180', 'le lien direct ne garde pas son aile : ' + await nom());
  await done(ctx, page);
});
test('rider : pomper garde la vitesse et coûte de l\'énergie ; sans pomper, on ralentit puis on tombe', async () => {
  const { ctx, page } = await enMer('rider-pump'); const avec = await vole(page, 5000, true, 0), sans = await vole(page, 5000, false, 0);
  if (process.env.DOCK_VOIR) console.log('      avec ' + avec.v.toFixed(2) + ' sans ' + sans.v.toFixed(2) + ' chute ' + sans.chute); assert(avec.pumps >= 3 && !avec.chute, 'en pompant : ' + JSON.stringify(avec)); assert(sans.pumps === 0 && (sans.chute || sans.v < avec.v - 1), 'pomper n\'apporte rien : ' + JSON.stringify({ avec, sans }));
  assert(avec.sta < sans.sta || sans.chute, 'pomper ne coûte pas d\'énergie : ' + JSON.stringify({ avec, sans }));
  const fin = await vole(page, 60000, false, 0); assert(fin.chute, 'sans jamais pomper, le rider devrait finir par tomber : ' + JSON.stringify(fin));
  await done(ctx, page);
});

test('rider : enchaîner les carves tourne vraiment et rapporte des points', async () => {
  const { ctx, page } = await enMer('rider-carve'); const droit = await vole(page, 5000, true, 0), carve = await vole(page, 5000, true, 1200);
  assert(carve.cap > 0.5 && droit.cap < 0.2, 'le rider ne tourne pas : ' + JSON.stringify({ droit, carve })); assert(carve.score > droit.score, 'carver ne rapporte pas plus que filer droit : ' + JSON.stringify({ droit, carve }));
  await done(ctx, page);
});

test('rider : sur un écran à 120 Hz, aucune image répétée (rider et caméra avancent à chaque image)', async () => {
  const { ctx, page } = await enMer('rider-120hz');
  /* l'heure donnée au jeu avance de 1/120 s par image, quelle que soit la vitesse de la machine */
  const r = await page.evaluate(() => new Promise(ok => { const vrai = window.requestAnimationFrame.bind(window); let T = 0, serie = 0, vu = -1;
    window.requestAnimationFrame = f => vrai(t => { if (!T) T = t; if (t !== vu) { vu = t; T += 1000 / 120; } f(T); });
    window.__dockFly(0, -60, 0); const cam = window.__cam, rid = window.__RID.g || window.__RID.root || window.__RID, o = rid.isObject3D ? rid : null, P = () => { const c = cam.position, m = o ? (o.updateWorldMatrix(true, false), o.matrixWorld.elements) : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; return [c.x, c.y, c.z, m[12], m[13], m[14]]; };
    let av = P(), n = 0, camFige = 0, ridFige = 0; const f = () => { const p = P(); if (++serie > 150) { n++; if (p[0] === av[0] && p[1] === av[1] && p[2] === av[2]) camFige++; if (o && p[3] === av[3] && p[4] === av[4] && p[5] === av[5]) ridFige++; } av = p; if (n >= 120) { window.requestAnimationFrame = vrai; return ok({ n, camFige, ridFige, rider: !!o, vol: !window.__dockTest().swim }); } window.requestAnimationFrame(f); }; window.requestAnimationFrame(f); }));
  assert(r.vol && r.rider, 'le rider devrait voler : ' + JSON.stringify(r)); assert(r.camFige <= 3 && r.ridFige <= 3, 'images répétées : ' + JSON.stringify(r));
  await done(ctx, page);
});

/* ---------- Carnon, deuxième spot (dock-carnon.js) ---------- */
const auCarnon = page => page.waitForFunction(() => window.__spot(), null, { timeout: 30000 });
const jourDeCarnon = async ctx => { await ctx.addInitScript(() => { window.__LIEU = 'carnon'; }); mock.opt.lieu = 'carnon'; };
/* fin d'une partie libre (autre spot que celui du jour) : 2 min écoulées, pas de classement sur la carte */
const finLibre = async (page, score) => { await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.done && t.lb && t.lb.libre; }, null, { timeout: 20000 }); await page.evaluate(s => { const t = window.__dockTest(); t.swim = t.crashA = null; window.__dockFly(0, -140, 0.4); const now = t.fN !== undefined ? t.fN : performance.now(); Object.assign(t, { manual: true, mt0: now - 121000, score: s }); }, score); await page.waitForSelector('#endc:not(.hide) #elb .estk', { timeout: 60000 }); await page.waitForTimeout(600); };
const choisirCarnon = async page => { await page.locator('#spotb').click(); await page.locator('#spcar').click(); await auCarnon(page); };
test('Carnon : « Changer de spot » est aussi sur la carte de fin d\'une partie multijoueur, et ramène au choix du spot', async () => {
  for (const [w, h] of [[900, 600], [390, 780]]) { const ctx = await newCtx('carnon-multi-' + w, { width: w, height: h }), page = await ctx.newPage();
    await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { const say = o => ws.send(JSON.stringify(o)); say({ k: 'room', room: 'testeau2', me: 'moimoi22', slot: 0, cc: 'FR', now: Date.now(), rd: null, ps: [] });
      ws.onMessage(msg => { const m = JSON.parse(msg); if (m.k === 'ping') say({ k: 'pong', t: m.t, r: Date.now() }); else if (m.k === 'play') say({ k: 'go', rd: { at: Date.now() + 200, seed: 7, H: 1 } }); }); });
    await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' }); await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.duo && t.fN !== undefined && t.lb && t.lb.tk; }, null, { timeout: 20000 });
    await play(page, 43000); await page.locator('#espot').scrollIntoViewIfNeeded(); await clickable(page, ['#espot'], 'carte de fin en multijoueur, bouton du spot', 1);
    await page.locator('#espot').click(); await page.waitForSelector('#spick:not(.hide)'); await clickable(page, ['#spmag', '#spcar', '#spx'], 'choix du spot', 3); assert(!await page.evaluate(() => window.__dockTest()), 'la partie continue derrière le choix du spot'); await done(ctx, page); }
});

test('choix du spot : au garage dès la première visite, et mis en avant sur la carte de fin (sans rien publier)', async () => {
  const ctx = await newCtx('carnon-ferme', { width: 844, height: 390 }, false, true), page = await ctx.newPage(), vus = []; page.on('request', r => { if (/dock-carnon/.test(r.url())) vus.push(r.url()); });
  await open(page, { lang: 'fr', mode: 'carve' }); await page.waitForTimeout(700);
  assert(await page.evaluate(() => !localStorage.getItem('dock-spot-vu')) && !vus.length, 'un spot est téléchargé avant d\'être choisi : ' + vus); await clickable(page, ['#spotb'], 'première visite, bouton du spot', 1);
  await page.locator('#spotb').click(); await page.waitForSelector('#spick:not(.hide)'); assert(await page.locator('#spick .wp-c').count() === 6, 'les six spots ne sont pas proposés à la première visite'); await page.locator('#spx').click();
  await page.locator('#duob').click(); await play(page, 21000); assert(!await page.evaluate(() => localStorage.getItem('dock-lb-pseudo')), 'aucun score ne devait être publié');
  /* carte de fin : « Changer de spot » ouvre le choix, au garage */
  await clickable(page, ['#espot'], 'carte de fin, bouton du spot', 1); assert(/Changer de spot/.test(await page.locator('#espot').textContent()) && await page.locator('#espot').evaluate(e => e.classList.contains('main')), 'bouton « Changer de spot » absent ou pas mis en avant : ' + await page.evaluate(() => document.getElementById('espot').outerHTML));
  await page.locator('#espot').click(); await page.waitForSelector('#spick:not(.hide)'); assert(!await page.evaluate(() => window.__dockTest()), 'la partie continue derrière le choix du spot');
  await clickable(page, ['#spmag', '#spcar', '#spx'], 'choix du spot', 3); await page.keyboard.press('Escape'); assert(await page.evaluate(() => document.getElementById('spick').classList.contains('hide')), 'Échap ne ferme pas le choix du spot');
  await clickable(page, ['#spotb'], 'garage, bouton du spot', 1); await choisirCarnon(page); assert(await page.evaluate(() => localStorage.getItem('dock-spot-vu')) === '1', 'le choix du spot n\'est pas retenu');
  await done(ctx, page);
});
test('Carnon en solo : houle calme derrière les digues, choc sur la digue, partie libre un jour de Maguelone, retour à Maguelone', async () => {
  const ctx = await newCtx('carnon', { width: 900, height: 600 }), page = await ctx.newPage(), moi = 'rider.carnon'; await ctx.addInitScript(p => { try { localStorage.setItem('dock-lb-pseudo', p); } catch (e) {} }, moi);
  await open(page, { lang: 'fr', mode: 'carve' }); const avant = await page.evaluate(() => { const s = window.__scene.children.length, F = window.__FISH; return JSON.stringify([s, F.bx, F.bz, F.hx, F.hz]); });
  await choisirCarnon(page); await page.locator('#lbb').waitFor({ timeout: 15000 });
  /* vague mesurée de crête à creux : entière au large et dans l'ouverture, plus basse au fond, presque plate derrière une digue, sans marche */
  const v = await page.evaluate(() => { window.__dockH(1); const S = window.__spot(), dx = S.root.position.x /* au garage, tout le décor est glissé derrière le foil */, h = (x, z) => { let a = 9, b = -9; for (let t = 1000; t < 1080; t += 0.1) { const y = window.__seaH(x + dx, z, t); a = Math.min(a, y); b = Math.max(b, y); } return b - a; }; let saut = 0; for (let x = -200; x < 200; x += 2) for (let z = -120; z < 60; z += 2) if (S.rock(x, z) > 0) saut = Math.max(saut, Math.abs(S.calm(x + 1, z) - S.calm(x, z)), Math.abs(S.calm(x, z + 1) - S.calm(x, z)));
    return { large: h(0, -140), ouverture: h(0, -70), echelle: h(87, -4), baie: h(0, -6), fond: h(0, 30), abri: h(110, -18), saut }; });
  assert(v.ouverture > 0.93 * v.large && v.echelle < 0.45 * v.large && v.baie < 0.95 * v.large && v.fond < v.baie && v.abri < 0.45 * v.large && v.saut < 0.15, 'houle mal répartie : ' + JSON.stringify(v));
  mock.vus.length = 0; await page.locator('#duob').click(); await page.waitForFunction(() => window.__dockTest() && window.__dockTest().takeoff, null, { timeout: 20000 });
  /* le décor se replace au début de l'image suivante, avant qu'elle soit dessinée : on regarde après deux images, pas entre le clic et la première (Firefox lent) */
  assert(await page.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok(window.__spot().root.position.x === 0))))), 'le décor n\'est pas à sa place en partie');
  /* en partie, le décor est à sa vraie place : départ, échelles à plusieurs, objets et passage vers le large : jamais à portée des rochers ni de la ligne du pêcheur */
  const pres = await page.evaluate(() => { const S = window.__spot(), F = window.__FISH, bad = []; const lg = (x, z) => { const ux = F.hx - F.bx, uz = F.hz - F.bz, k = Math.max(0, Math.min(1, ((x - F.bx) * ux + (z - F.bz) * uz) / (ux * ux + uz * uz))); return Math.hypot(x - F.bx - ux * k, z - F.bz - uz * k); };
    for (const x of S.slots.map(x => x - 0.9)) { if (S.d(x, 2.6) < 18 || S.rock(x, -4) < 35 || lg(x, -4) < 25) bad.push('échelle ' + x); for (let k = 0; k <= 1; k += 0.02) { const a = x + (12 - x) * k, z = -4 - 80 * k; if (S.rock(a, z) < 8) bad.push(['sortie', x, a, z]); } }
    if (new Set(S.slots).size !== 8 || S.slots.some(x => x % 8)) bad.push('échelles mal espacées'); for (let d = 0; d < 200; d++) { const D = window.__dockDefiOf(new Date(Date.now() + d * 864e5).toISOString().slice(0, 10), 'carnon'); for (const [x, z] of [D.buoy, D.lost, [-24, D.padz], [24, D.padz]]) if (S.rock(x, z) < 8 || S.d(x, z) < 12 || lg(x, z) < 6) bad.push([d, x, z]); } return bad; });
  assert(!pres.length, 'obstacle à portée du départ ou de la sortie : ' + JSON.stringify(pres.slice(0, 6)));
  assert(await page.evaluate(() => { const D = window.__dockDEFI(), j = new Date().toISOString().slice(0, 10), C = window.__dockDefiOf(j, 'carnon'), M = window.__dockDefiOf(j, ''); return D.lieu === 'carnon' && D.seed === C.seed && D.seed !== M.seed && D.wave === C.wave && !window.__dockTest().duo; }), 'la partie doit avoir la mer du jour de Carnon, pas celle de Maguelone');
  assert(await page.evaluate(() => Math.abs(window.__spot().slots[0] - 0.9 - window.__dockTest().x) < 0.5), 'l\'échelle n\'est pas à l\'abri derrière la digue');
  const sortie = await page.evaluate(() => { const t = window.__dockTest(), P = [[87, -4], [62, -24], [38, -32], [12, -70], [0, -150]]; t.lastFall = ''; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 1; k += 0.1) { const [a, b] = [P[i], P[i + 1]], x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; window.__dockFly(x, z, Math.atan2(a[0] - b[0], a[1] - b[1])); window.__dockStep(1, 17); if (t.lastFall) return t.lastFall + ' en ' + [x, z]; } return ''; }); assert(!sortie, 'chute en sortant par l\'ouverture : ' + sortie);
  /* tout droit dans chaque digue, depuis le large puis depuis la baie */
  for (const [x, z, h] of [[-110, -62, Math.PI], [130, -62, Math.PI], [100, -34, 0]]) { const c = await page.evaluate(([x, z, h]) => { const t = window.__dockTest(); t.swim = t.crashA = null; t.lastFall = ''; const n = t.falls; window.__dockFly(x, z, h); for (let i = 0; i < 240 && !t.lastFall; i++) { t.v = Math.max(t.v, t.vl * 1.4); t.h = h; window.__dockStep(1, 17); } return [t.lastFall, t.falls - n, +window.__spot().rock(t.x, t.z).toFixed(1)]; }, [x, z, h]);
    assert(c[0] === 'rock' && c[1] === 1, 'pas de chute contre la digue en ' + [x, z] + ' : ' + JSON.stringify(c));
    /* la digue renvoie le rider et sa planche dans l'eau, et la caméra n'entre pas dans les rochers */
    /* une demi-seconde de jeu après la chute, pas à pas : même instant sur une machine lente */ const q = await page.evaluate(() => { let n = 0; const T = window.__dockTest(); while (T.crashA && !T.crashA.land && n++ < 400) window.__dockStep(1, 17); window.__dockStep(30, 17); const S = window.__spot(), t = window.__dockTest(), k = t.crashA || t.swim, f = window.__dockFoil().position, C = window.__cam.position; return k ? { corps: S.rock(k.x, k.z), planche: S.rock(f.x, f.z), cam: S.rock(C.x, C.z), haut: C.y } : null; });
    assert(q && q.corps > 1.4 && q.planche > 1.4 && (q.cam > 1 || q.haut > 3), 'rider, planche ou caméra dans les rochers : ' + JSON.stringify(q)); }
  /* jour de Maguelone : la partie de Carnon est libre ; record gardé ici, rien n'est envoyé, et la carte dit où est le défi */
  await finLibre(page, 41000); const txt = await page.locator('#elb').textContent(); assert(/Partie libre/.test(txt) && /Maguelone/.test(txt) && !await page.locator('#elb .emini, #elb .eform').count(), 'carte de fin d\'une partie libre : ' + txt);
  assert(!mock.vus.some(x => /^POST/.test(x)) && ![...mock.scores.values()].some(x => x.pseudo === moi) && !await page.evaluate(() => localStorage.getItem('dock-lb-streak')), 'une partie libre a été envoyée ou compte dans la série : ' + mock.vus);
  const rec = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('dock-best') || '{}'))); assert(rec.length === 1 && / @carnon( · S2)?$/.test(rec[0]), 'le record de Carnon écrase celui de Maguelone : ' + rec);
  await page.locator('#emenu').click(); await page.locator('#spotb').click(); await page.locator('#spmag').click(); await page.waitForFunction(() => !window.__spot());
  const apres = await page.evaluate(() => { const s = window.__scene.children.length, F = window.__FISH; return JSON.stringify([s, F.bx, F.bz, F.hx, F.hz]); }); assert(apres === avant, 'Maguelone n\'est pas remis comme avant : ' + avant + ' puis ' + apres);
  await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(), D = window.__dockDEFI(); return t && t.defi && !D.lieu && D.seed === window.__dockDefiOf(D.day, '').seed; }, null, { timeout: 20000 });
  /* défi quitté tout de suite, puis Carnon : le bandeau « Défi du jour » ne doit pas suivre */
  await page.waitForSelector('#dban:not(.off)', { state: 'attached', timeout: 10000 }); await page.evaluate(() => document.getElementById('tback').click()); await page.waitForFunction(() => !window.__dockTest()); await page.evaluate(() => window.__spotSet('carnon')); await auCarnon(page);
  assert(await page.evaluate(() => document.getElementById('dban').classList.contains('off')), 'le bandeau du défi reste affiché à Carnon'); await done(ctx, page);
});
/* ⚓ Kühlungsborn (mer Baltique) : à l'essai, ouvert seulement par l'adresse (?spot=kuhlungsborn) */
const auxBaltes = async (nom, vue = { width: 1000, height: 640 }, tel = false, q = {}) => { const ctx = await newCtx(nom, vue, false, tel), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve', spot: 'kuhlungsborn', ...q }); await page.waitForFunction(() => window.__spot() && window.__spot().name === 'kuhlungsborn', null, { timeout: 30000 }); return { ctx, page }; };
const baltJoue = async page => { await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff && t.fN !== undefined; /* première image jouée : l'horloge du jeu est en place, même sans carte graphique */ }, null, { timeout: 60000 }); };
/* pilote : mêmes touches qu'un joueur (gauche, droite, pump), à l'horloge du jeu ; va de point en point */
const BALT_PILOTE = ({ W, max, vol }) => { const t = window.__dockTest(), K = window.__dockKeys, dt = 1000 / 60, B = { boost: 0, dist: 0, n: 0 }, pas = () => { if (t.fN !== undefined) t.fN = t.last + dt; window.__dockTemps(1, dt); }; let k = 0, bu = false, der = 0, bo = 0; window.__gl.render = () => {};
  if (vol) { t.swim = t.crashA = t.takeoff = t.pumpUp = t.speedUp = null; window.__dockFly(...vol); t.fN = t.last = Math.max(t.last, t.fN || 0); t.mt0 = t.last; t.sta = 100; } else { Object.assign(t.takeoff, { phase: 'run', step: 2, hits: [1, 1, 1, 1] }); for (let i = 0; i < 1500 && t.takeoff; i++) pas(); B.parti = !t.takeoff && !t.swim; B.x0 = [t.x, t.z]; }
  const f0 = t.falls, [bx, bz] = window.__dockSRC().SRC.b; let px = t.x, pz = t.z; for (; k < W.length && B.n < max * 60 && !t.done && t.falls === f0; B.n++) { B.dist += Math.hypot(t.x - px, t.z - pz); px = t.x; pz = t.z; if (Math.hypot(W[k][0] - t.x, W[k][1] - t.z) < (W[k][2] || 9)) { k++; continue; }
    /* bouée boost : ramassée ici comme le fait le jeu à chaque image (srcTick) */ if (!bo && Math.hypot(t.x - bx, t.z - bz) < 2.3) { bo = B.boost = 1; t.boostT = 15; } if (t.boostT > 0) { t.boostT = Math.max(0, t.boostT - dt / 1000); if (!t.boostT) t.bEnd = t.last; }
    let e = Math.atan2(-(W[k][0] - t.x), -(W[k][1] - t.z)) - t.h; e = Math.atan2(Math.sin(e), Math.cos(e)); const ok = t.v > t.vl * 1.08; K.l = ok && e > 0.09; K.r = ok && e < -0.09; if (t.v > t.vl * 1.1) bu = false; else if (t.v < t.vl * 0.87) bu = true; if (bu && !(t.boostT > 2) && t.last - der > 400) { window.__pump(); der = t.last; } pas(); }
  K.l = K.r = false; return Object.assign(B, { fini: k >= W.length, chutes: t.falls - f0, port: t.balt && t.balt.tp, paid: (t.objPaid || []).slice(), score: t.score, x: t.x, z: t.z }); };
const BALT_PORT = [[-10, -40], [-25, -70, 5], [-34, -86, 2], [-60, -122], [-105, -153, 8], [-146, -157, 6], [-172, -120, 10]];
test('Kühlungsborn : départ de l\'échelle Piouz, digue, boost, entrée dans le port en une partie ; bonus et fête une seule fois', async () => {
  const { ctx, page } = await auxBaltes('baltique-port'); await baltJoue(page); const e = await page.evaluate(() => ({ x: window.__dockH_.RUN.g.parent.position.x, rock: window.__spot().rock(0, 0), d: window.__spot().d(0, 0), obj: window.__dockTest().objList.slice(0, 3), libre: !!window.__dockTest().lb && window.__dockTest().lb.libre }));
  assert(Math.abs(e.x) < 3 && e.rock > 10 && e.d > 30, 'échelle mal placée : ' + JSON.stringify(e)); assert(e.obj.join() === 'echelle,port,epis', 'objectifs du spot : ' + e.obj); assert(e.libre, 'le spot à l\'essai ne doit rien envoyer au classement');
  const r = await page.evaluate(BALT_PILOTE, { W: BALT_PORT, max: 100 }); console.log(`      départ ${r.parti ? 'réussi' : 'raté'}, dans le port à ${r.port && r.port.toFixed(1)} s, ${Math.round(r.dist)} m en ${(r.n / 60).toFixed(1)} s`);
  assert(r.parti && r.fini && !r.chutes && r.boost, 'trajet raté : ' + JSON.stringify(r)); assert(r.port > 15 && r.port < 80, 'temps jusqu\'au port : ' + r.port); assert(r.paid.includes('echelle') && r.paid.includes('port'), 'bonus : ' + r.paid);
  const s = await page.evaluate(() => { const t = window.__dockTest(), S = window.__spot(), a = t.score, T = []; const o = window.__toast; for (let i = 0; i < 3; i++) { t.swim = t.crashA = null; window.__dockFly(-112, -156, 1.57); window.__dockTemps(20, 16); window.__dockFly(-150, -156, 1.57); window.__dockTemps(20, 16); T.push(Math.round(t.score - a)); } return { T, paid: t.objPaid.filter(i => i === 'port').length, joie: S.joie.value }; });
  assert(s.paid === 1 && s.T[2] < 15000, 'le bonus du port est donné plusieurs fois : ' + JSON.stringify(s)); assert(s.joie > 0.5, 'le quai ne fait pas la fête : ' + s.joie); await page.waitForFunction(() => /Willkommen/.test(document.body.innerText), null, { timeout: 5000 }); await done(ctx, page);
});
test('Kühlungsborn : slalom entre les épis, faisable et payé une fois ; un aller tout droit devant les épis ne compte pas', async () => {
  const { ctx, page } = await auxBaltes('baltique-epis'); await baltJoue(page);
  const large = await page.evaluate(() => { const t = window.__dockTest(); t.swim = t.crashA = t.takeoff = null; for (let x = 20; x < 230; x += 4) { window.__dockFly(x, 12, -1.57); window.__dockTemps(1, 16); } return (t.objPaid || []).includes('epis'); }); assert(!large, 'payé sans entrer entre les épis');
  let r = null; for (const vol of [[-0.9, -9, 0], [30, 5, -2.2], [30, 5, -2.0]]) { r = await page.evaluate(BALT_PILOTE, { W: [[40, 10], [50, 34, 7], [72, 18, 8], [92, 44, 7], [116, 22, 8], [142, 46, 8]], max: 100, vol }); if (r.paid.includes('epis')) break; } console.log(`      slalom en ${(r.n / 60).toFixed(1)} s, ${Math.round(r.dist)} m`);
  assert(r.paid.filter(i => i === 'epis').length === 1, 'slalom : ' + JSON.stringify(r)); await done(ctx, page);
});
test('Kühlungsborn : digue, épi, jetée, voilier et quai sont solides (chute au contact, jamais à travers), et chacun a son message', async () => {
  const { ctx, page } = await auxBaltes('baltique-chocs'); await baltJoue(page);
  const R = await page.evaluate(() => { const t = window.__dockTest(), S = window.__spot(), O = {}, P = S.plan, B = P.BATEAUX.find(b => b[0] > -150 && b[1] < 10 && b[0] > P.PONT[0].x), EP = P.EPIS[2]; window.__gl.render = () => {};
    const cas = { digue: [-20, -40, 1.57], epi: [EP[1][0] - 16, (EP[0][1] + EP[1][1]) / 2, -1.57], jetee: [P.JET.x + 16, -60, 1.57], bateau: [B[0] + 14, B[1], 1.57], quai: [-85, -70, -1.4] };
    for (const [n, [x, z, h]] of Object.entries(cas)) { t.swim = t.crashA = t.takeoff = t.pumpUp = null; window.__dockFly(x, z, h); const f = t.falls, lib = S.rock(x, z); let min = 99, al = ''; for (let i = 0; i < 400 && t.falls === f; i++) { t.v = t.vl * 1.6; t.h = h; window.__dockTemps(1, 16); min = Math.min(min, S.rock(t.x, t.z)); const e = document.getElementById('shore'); if (!e.classList.contains('hide')) al = e.textContent; } const mot = S.heurt(t.x, t.z).p; O[n] = { lib, chute: t.falls - f, min, al, mot, vu: document.body.innerText.includes(mot) }; for (let i = 0; i < 120; i++) window.__dockTemps(1, 16); O[n].apres = Math.min(S.rock(window.__dockFoil().position.x, window.__dockFoil().position.z)); } return O; });
  console.log('      ' + Object.entries(R).map(([k, v]) => k + ' ' + v.min.toFixed(2) + ' m').join(', ')); const mots = new Set(); for (const [n, v] of Object.entries(R)) { assert(v.lib > 3, n + ' : départ déjà dans l\'obstacle'); assert(v.chute === 1, n + ' : pas de chute ' + JSON.stringify(v)); assert(v.min > -0.3, n + ' : traversé, ' + v.min); assert(/⚠️/.test(v.al), n + ' : pas d\'alerte avant le choc'); assert(v.vu, n + ' : message absent, ' + v.mot); mots.add(v.mot); } assert(mots.size === 5, 'messages : ' + [...mots]);
  await done(ctx, page);
});
test('Kühlungsborn : houle entière au large, abritée dans le port, sans marche ; la vague dessinée est celle du jeu ; zone jusqu\'au port', async () => {
  const { ctx, page } = await auxBaltes('baltique-houle');
  const v = await page.evaluate(() => { const S = window.__spot(), O = { saut: 0 }; for (let x = -320; x < 320; x += 2) for (let z = -220; z < 60; z += 2) if (S.rock(x, z) > 1 && S.d(x, z) > 1) O.saut = Math.max(O.saut, Math.abs(S.calm(x + 1, z) - S.calm(x, z)), Math.abs(S.calm(x, z + 1) - S.calm(x, z))); O.large = S.calm(20, -150); O.depart = S.calm(0, -10); O.port = S.calm(-160, -100); O.loinPort = S.loin(-172, -120); O.loinJetee = S.loin(-340, -150); O.loinMer = S.loin(0, -260); return O; });
  assert(v.large > 0.95 && v.depart > 0.85, 'le large doit rester le meilleur endroit : ' + JSON.stringify(v)); assert(v.port < 0.15, 'port agité : ' + v.port); assert(v.saut < 0.12, 'marche dans l\'eau : ' + v.saut); assert(v.loinPort < 190 && v.loinJetee < 190 && v.loinMer > 240, 'zone : ' + JSON.stringify(v));
  /* même mer pour l'image et pour le jeu : au large, le long des digues, dans l'entrée et dans le bassin */
  await baltJoue(page); await page.evaluate(() => { window.__dockHold(true); window.__dockH(2.5); window.__IRR.on = 1; window.__seaU.IR.value = 1; }); await page.waitForTimeout(400); await page.evaluate(() => { window.__dockH(2.5); window.__IRR.on = 1; window.__seaU.IR.value = 1; });
  const P = await page.evaluate(() => { const S = window.__spot(), P = []; for (let i = 0; i < 400 && P.length < 60; i++) { const x = -230 + (i * 37 % 300), z = -215 + (i * 53 % 220); if (S.rock(x, z) > 3 && S.d(x, z) > 25) P.push([x, z]); } return P; }), r = []; for (const t of [1001.3, 1009.7]) r.push(...await hauteurs(page, P, t)); const pire = r.reduce((a, b) => Math.abs(b.gpu - b.jeu) > Math.abs(a.gpu - a.jeu) ? b : a); console.log('      écart le plus grand ' + (Math.abs(pire.gpu - pire.jeu) * 100).toFixed(2) + ' cm sur ' + r.length + ' points');
  assert(Math.max(...r.map(q => q.jeu)) - Math.min(...r.map(q => q.jeu)) > 0.8, 'pas de vraie houle à comparer'); assert(Math.abs(pire.gpu - pire.jeu) < 0.03, 'eau dessinée ' + pire.gpu + ', eau du jeu ' + pire.jeu + ' en ' + pire.p); await done(ctx, page);
});
for (const tel of [false, true]) test('Kühlungsborn : dessin léger, ' + (tel ? 'téléphone' : 'ordinateur, et rien ne reste en partant (Maguelone retrouvée)'), async () => {
  const mesure = page => page.evaluate(async () => { const t = window.__dockTest(), g = window.__gl, R = g.render, net = g.getPixelRatio(); let c = 0, k = 0; /* on compte les dessins et les triangles, les mêmes quelle que soit la finesse : image très réduite, 168 images bien plus vite sans carte graphique */ g.setPixelRatio(net/8); g.render = function (a, b) { R.call(g, a, b); c += g.info.render.calls; k += g.info.render.triangles; }; const O = { c: 0, k: 0 }; for (const [x, z, h] of [[0, -30, 0], [0, -120, 0], [0, -120, 3.14], [30, -80, -1.57]]) { t.swim = t.crashA = t.takeoff = null; window.__dockFly(x, z, h); for (let i = 0; i < 30; i++) { t.x = x; t.z = z; t.h = h; t.v = t.vl * 1.4; await new Promise(requestAnimationFrame); } c = k = 0; for (let i = 0; i < 12; i++) { t.x = x; t.z = z; t.h = h; t.v = t.vl * 1.4; await new Promise(requestAnimationFrame); } O.c = Math.max(O.c, Math.round(c / 12)); O.k = Math.max(O.k, Math.round(k / 12)); } g.render = R; g.setPixelRatio(net); return O; });
  const { ctx, page } = await auxBaltes('baltique-leger' + tel, tel ? { width: 844, height: 390 } : { width: 1280, height: 720 }, tel); await baltJoue(page); const b = await mesure(page); await done(ctx, page);
  const c2 = await newCtx('baltique-ref' + tel, tel ? { width: 844, height: 390 } : { width: 1280, height: 720 }, false, tel), p2 = await c2.newPage(); await c2.addInitScript(() => { window.__LIEU = ''; }); await open(p2, { lang: 'fr', mode: 'carve' });
  const etat = p => p.evaluate(() => { const s = window.__scene, F = window.__FISH; return JSON.stringify([s.children.length, F.bx, F.bz, F.hx, F.hz, F.tx, F.tz, window.__JELLY.C.x, window.__JELLY.C.z, s.fog.color.getHexString(), s.fog.density, window.__seaU.botK.value, window.__spot()]); }); assert(!await p2.evaluate(() => performance.getEntriesByType('resource').some(r => /dock-baltique/.test(r.name))), 'le décor du spot est chargé alors qu\'on n\'y va pas');
  await baltJoue(p2); const m = await mesure(p2); await done(c2, p2); console.log(`      Kühlungsborn ${b.c} dessins, ${b.k} triangles ; Maguelone ${m.c} dessins, ${m.k} triangles`); /* plafond fixe : mesuré 56 à 59 dessins, 137 000 triangles sur téléphone et 188 000 sur ordinateur (moitié moins qu'avant le tri du hors champ) */ assert(b.c <= 70 && b.k <= (tel ? 165000 : 225000), 'trop lourd : ' + JSON.stringify([b, m]));
  if (!tel) { const c3 = await newCtx('baltique-retour'), p3 = await c3.newPage(); await c3.addInitScript(() => { window.__LIEU = ''; }); await open(p3, { lang: 'fr', mode: 'carve' }); const avant = await etat(p3); await c3.close(); const { ctx: c4, page: p4 } = await auxBaltes('baltique-retour2'); await p4.evaluate(() => window.__spotSet('')); await p4.waitForTimeout(400); const apres = await etat(p4); assert(avant === apres, 'traces du spot après le retour : ' + avant + ' / ' + apres); await done(c4, p4); }
});
/* les deux drapeaux « PALAVAS » de la boutique restent sur la plage de Maguelone (02/01/2027 : ils flottaient aussi au bord de la Baltique) */
test('Kühlungsborn : pas de drapeau PALAVAS sur la plage ; à Maguelone il y en a deux', async () => {
  const { ctx, page } = await auxBaltes('baltique-drapeau'); const n = () => page.evaluate(() => { let n = 0; window.__scene.traverse(o => { const m = o.material && o.material.map; if (!m || !m.image || m.image.width !== 128 || m.image.height !== 384) return; for (let q = o; q; q = q.parent) if (!q.visible) return; n++; }); return n; });
  const G = async () => { await page.waitForTimeout(700); return n(); }; const b = await G(); await page.evaluate(() => window.__spotSet('')); await page.waitForFunction(() => !window.__spot(), null, { timeout: 15000 }); const m = await G(); console.log('      drapeaux : Kühlungsborn ' + b + ', Maguelone ' + m); assert(b === 0, 'drapeau « PALAVAS » à Kühlungsborn : ' + b); assert(m === 2, 'drapeaux de Maguelone : ' + m); await done(ctx, page);
});
test('Kühlungsborn : textes dans les 5 langues, sans tiret cadratin, et nom bien écrit', async () => {
  for (const lang of ['fr', 'en', 'es', 'it', 'de']) { const { ctx, page } = await auxBaltes('baltique-' + lang, { width: 1000, height: 640 }, false, { lang }); const T = await page.evaluate(() => window.__spot().T), P = [T.echelle, T.port, T.epis, T.hi, T.but, T.coude, T.ici, T.bravo, ...Object.values(T.ob).flat()]; assert(P.length === 23 && P.every(x => typeof x === 'string' && x.length > 5), lang + ' : texte manquant'); assert(!P.some(x => /—|undefined/.test(x)), lang + ' : tiret cadratin'); assert(/Kühlungsborn/.test(T.hi) && /Kühlungsborn/.test(T.bravo), lang + ' : nom du lieu'); await done(ctx, page); }
});
test('jour de Carnon : le garage s\'ouvre tout seul à Carnon, même pour un nouveau joueur, et un seul classement', async () => {
  const ctx = await newCtx('jour-carnon', { width: 1280, height: 800 }), page = await ctx.newPage(), moi = 'digue.rider'; await jourDeCarnon(ctx);
  try { await open(page, { lang: 'fr' }); await page.waitForFunction(() => /Carnon/.test((document.querySelector('#lbside .lbst') || {}).textContent || ''), null, { timeout: 15000 });
    /* depuis l'accueil, « Jouer le défi » mène au spot du jour ; aucun choix de spot avant la première partie */
    await page.locator('#lbside .lbsee').click(); await page.waitForSelector('#lbm:not(.hide)'); assert(/Carnon/.test(await page.locator('#lbr .lbspot').textContent()), 'le classement ne dit pas que le défi est à Carnon'); mock.vus.length = 0;
    await page.locator('#lbplay').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.defi && window.__dockDEFI().lieu === 'carnon' && window.__spot(); }, null, { timeout: 30000 }); assert(!await page.evaluate(() => window.__dockTest().lb.libre), 'le défi du jour est pris pour une partie libre');
    await page.waitForFunction(() => /Défi du jour/.test((document.getElementById('dban') || {}).textContent || '') && /Carnon/.test(document.getElementById('dban').textContent), null, { timeout: 10000 });
    await play(page, 44000); assert(!await page.locator('#elb .emini .prof').count(), 'score de la Prof Foil affiché à Carnon, où il n\'est pas calculé');
    await page.locator('#elb .eform input').first().fill('@' + moi); await page.locator('#elb .eform button').first().click(); await waitLbo(page, /Score envoyé/);
    assert(mock.vus.includes('POST /start') && [...mock.scores.values()].some(x => x.pseudo === moi && x.score >= 44000), 'score de Carnon pas classé : ' + mock.vus); assert(await page.evaluate(() => JSON.parse(localStorage.getItem('dock-lb-streak')).n) === 1, 'série de jours pas comptée');
    /* l'autre spot reste ouvert, en partie libre ; le garage ne ramène pas de force à Carnon */
    await page.locator('#espot').click(); await page.waitForSelector('#spick:not(.hide)'); assert(await page.locator('#spcar em').isVisible() && !await page.locator('#spmag em').isVisible(), 'le spot du jour n\'est pas marqué dans le choix'); await clickable(page, ['#spmag', '#spcar', '#spx'], 'choix du spot', 3);
    await page.locator('#spmag').click(); await page.waitForFunction(() => !window.__spot()); await page.waitForTimeout(1500); assert(!await page.evaluate(() => window.__spot()), 'le garage ramène de force au spot du jour'); mock.vus.length = 0;
    await page.locator('#duob').click(); await finLibre(page, 40000); assert(/Carnon/.test(await page.locator('#elb').textContent()) && !mock.vus.some(x => /^POST/.test(x)), 'partie libre à Maguelone mal gérée : ' + mock.vus);
    /* ses boutons ne ramènent pas à Carnon, « Jouer le défi » oui */
    await page.locator('#emenu').click(); await page.locator('#lbb').click(); await page.waitForSelector('#lbm:not(.hide)'); await page.locator('#lbplay').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.done && window.__spot() && !t.lb.libre; }, null, { timeout: 30000 });
  } finally { mock.opt.lieu = ''; } await done(ctx, page);
});
test('jour de Carnon à plusieurs : la partie part dans la salle de Carnon, une invitation à Maguelone reste à Maguelone', async () => {
  const ctx = await newCtx('jour-carnon-duo', { width: 900, height: 600 }), page = await ctx.newPage(); await jourDeCarnon(ctx); const R = await relais(ctx);
  try { await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); assert(R.urls.join() === '/c' && await page.evaluate(() => !!window.__spot()), 'salle demandée : ' + R.urls);
    const c2 = await newCtx('jour-carnon-invite', { width: 900, height: 600 }), ami = await c2.newPage(); await jourDeCarnon(c2); const R2 = await relais(c2); await open(ami, { lang: 'fr', ...DUO_Q, duo: 'testeau2' }); await ami.waitForTimeout(1500); await ami.locator('.duop .m').click(); await enVol(ami, true);
    assert(R2.urls.every(u => u === '/d/testeau2') && !await ami.evaluate(() => window.__spot()), 'invité envoyé ailleurs : ' + R2.urls); await done(c2, ami);
  } finally { mock.opt.lieu = ''; } await done(ctx, page);
});
test('spot du jour : Maguelone jusqu\'au 29 décembre 2026, puis un jour sur deux à Carnon ; les jours déjà joués ne changent pas', async () => {
  const ctx = await newCtx('regle-spot'), page = await ctx.newPage(); await open(page, { lang: 'fr' });
  const r = await page.evaluate(() => ['2026-12-12', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-03-28', '2027-03-29'].map(d => window.__dockDefiOf(d).lieu)); assert(r.join() === ',,,carnon,,carnon,carnon,', 'spots : ' + r.join());
  const D = await page.evaluate(() => window.__dockDefiOf('2026-12-12')); assert(D.mod === 'huile' && D.wave === 1.75 && D.sea === 107, 'la mer du 12 décembre a changé : ' + JSON.stringify(D)); await done(ctx, page);
});
test('accueil sur une petite fenêtre : le résumé du classement et son bouton tiennent à l\'écran', async () => {
  for (const [w, h] of [[900, 600], [1280, 640], [1280, 800]]) { const ctx = await newCtx('accueil-' + h, { width: w, height: h }), page = await ctx.newPage(); await open(page, { lang: 'fr' }); await page.waitForSelector('#lbside:not(.hide) .lbsee', { timeout: 15000 }); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => { const a = document.getElementById('lbside').getBoundingClientRect(), b = document.getElementById('tabs').getBoundingClientRect(); return [a.top - b.bottom, innerHeight - a.bottom]; }); assert(r[0] >= -2 && r[1] >= 0, w + '×' + h + ' : panneau du classement coupé ou sur les boutons : ' + r); await clickable(page, ['#lbside .lbsee'], 'accueil ' + h, 1); await done(ctx, page); }
});
test('ticket refusé (limite du jour sur ce réseau) : le joueur le sait dès le départ', async () => {
  const ctx = await newCtx('refus-depart', { width: 900, height: 600 }), page = await ctx.newPage(), L = mock.limits.startsPerDay; mock.limits.startsPerDay = 0;
  try { await open(page, { lang: 'fr', mode: 'carve' }); await page.locator('#duob').click(); await page.waitForFunction(() => /reviens demain/.test(document.getElementById('toast').textContent) && document.getElementById('toast').classList.contains('on') && window.__dockTest() && !window.__dockTest().done, null, { timeout: 25000 }); }
  finally { mock.limits.startsPerDay = L; } await done(ctx, page);
});
test('à plusieurs : pseudo changé puis oublié, les autres le savent tout de suite', async () => {
  const ctx = await newCtx('pseudo-change', { width: 1200, height: 800 }), page = await ctx.newPage(); await ctx.addInitScript(() => { try { if (!sessionStorage.vu) { sessionStorage.vu = 1; localStorage.setItem('dock-lb-pseudo', 'avant.x'); localStorage.setItem('dock-lb-tok', 'e2etoken0123456789ab'); } } catch (e) {} }); const R = await relais(ctx), dits = () => R.corps.filter(m => m.k === 'me').map(m => m.p).join();
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); assert(dits() === 'avant.x', 'nom donné à la connexion : ' + dits()); await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest());
  await page.evaluate(() => document.getElementById('lbb').click()); await page.locator('#lbr .lbwho .lk').first().click(); await page.locator('#lbr .lbwho input').fill('@apres.x'); await page.locator('#lbr .lbwho button').click(); await page.waitForTimeout(200); assert(/avant\.x,apres\.x$/.test(dits()), 'changement pas annoncé : ' + dits());
  await page.locator('#lbr .lbwho .lk').nth(1).click(); await page.waitForTimeout(200); assert(/apres\.x,$/.test(dits()), 'oubli pas annoncé : ' + dits()); await done(ctx, page);
});
test('Carnon aux vraies mesures : longueur des digues, ouverture, eau dans la baie, sable devant les jardins, grand épi à l\'est', async () => {
  const ctx = await newCtx('carnon-mesures', { width: 900, height: 600 }), page = await ctx.newPage(); await ctx.addInitScript(() => { try { localStorage.setItem('dock-lb-pseudo', 'rider.mesure'); } catch (e) {} }); await open(page, { lang: 'fr', mode: 'carve' }); await choisirCarnon(page);
  /* on mesure le jeu comme sur la carte : on avance de 25 cm en 25 cm jusqu'aux rochers ou jusqu'au sable. Mesures faites sur place : 148 et 102 m entre les repères, 135 m d'ouverture, 107 m d'eau (le premier repère était à 4 m du bord), 28 m de sable */
  const m = await page.evaluate(() => { const S = window.__spot(), dx = S.root.position.x, R = (x, z) => S.rock(x + dx, z), D = (x, z) => S.d(x + dx, z), va = (x, s, ok) => { let n = 0; while (ok(x) && n++ < 1200) x += s * 0.25; return x; }, z = -48.5;
    const o1 = va(0, 1, x => R(x, z) > 0), o2 = va(0, -1, x => R(x, z) > 0), bord = x => { let q = 0; while (D(x, q) > 0 && q < 120) q += 0.25; return q; };
    return { ouest: va(o1 + 1, 1, x => R(x, z) < 0) - o1, est: o2 - va(o2 - 1, -1, x => R(x, z) < 0), ouverture: o1 - o2, eau: bord(10) + 35, sable: S.jard(15) - bord(15), epi: R(-316, -20) < 0 && R(-316, -90) > 0, baieEst: D(-240, 0) > 20 && R(-240, 0) > 40 }; });
  assert(Math.abs(m.ouest - 156) < 4 && Math.abs(m.est - 107) < 3 && Math.abs(m.ouverture - 135) < 3 && Math.abs(m.eau - 111) < 4 && Math.abs(m.sable - 28.5) < 3 && m.epi && m.baieEst, 'Carnon n\'est pas aux vraies mesures : ' + JSON.stringify(m)); await ctx.close();
});
/* demande de Paul : depuis l'eau on voit « le port au loin ». Il est à 900 m, la mer dessinée s'arrête à 300 m : il doit rester posé sur l'horizon, dans la bonne direction, où que soit le rider */
test('Carnon : le port au loin, ses deux phares posés sur l\'horizon à l\'ouest, d\'où qu\'on regarde, et rien à Maguelone', async () => {
  const ctx = await newCtx('carnon-port', { width: 900, height: 600 }), page = await ctx.newPage(); await ctx.addInitScript(() => { try { localStorage.setItem('dock-lb-pseudo', 'rider.port'); } catch (e) {} }); await open(page, { lang: 'fr', mode: 'carve' }); const avant = await page.evaluate(() => !!window.__scene.getObjectByName('port')); await choisirCarnon(page);
  const r = await page.evaluate(() => { window.__dockHold && window.__dockHold(true); const S = window.__spot(), T = window.__THREE, me = window.__scene.getObjectByName('port'), dx = S.root.position.x, cam = new T.PerspectiveCamera(40, 1.5, 0.1, 900), P = me.geometry.attributes.position, O = { tri: P.count/3, vues: [] };
    for (const [x, z] of [[88, -10], [0, -130], [-200, -60], [180, -190]]) { cam.position.set(x + dx, 2.5, z); cam.lookAt(990 + dx, 2.5, -100); cam.updateMatrixWorld(true); me.onBeforeRender(null, null, cam); const v = new T.Vector3(), b = { x0: 9, x1: -9, y0: 9, y1: -9 }; for (let i = 0; i < P.count; i++) { if (P.getX(i) > 1200 || P.getZ(i) > 0 || P.getY(i) < 0) continue; v.fromBufferAttribute(P, i).applyMatrix4(me.matrixWorld).project(cam); b.x0 = Math.min(b.x0, v.x); b.x1 = Math.max(b.x1, v.x); b.y0 = Math.min(b.y0, v.y); b.y1 = Math.max(b.y1, v.y); }
      O.vues.push([b.x0, b.x1, b.y0, b.y1].map(n => +n.toFixed(3))); } return O; });
  console.log('      ' + JSON.stringify(r)); assert(!avant, 'le port est aussi à Maguelone'); assert(r.tri < 900, 'port trop lourd : ' + r.tri); for (const [x0, x1, y0, y1] of r.vues) assert(x0 > -1 && x1 < 1 && x1 - x0 > 0.15 && y0 > -0.04 && y0 < 0.01 && y1 > 0.02 && y1 < 0.12, 'le port n\'est pas posé sur l\'horizon : ' + JSON.stringify([x0, x1, y0, y1])); await done(ctx, page);
});

/* soleil bas et doré à Carnon : seulement des couleurs. Le tirage du défi garde « midi » (il est partagé avec le serveur), et Maguelone retrouve sa lumière au retour */
test('Carnon en fin d\'après-midi : soleil bas au large, dit dans les 5 langues, tirage du défi inchangé, Maguelone garde son midi', async () => {
  const ctx = await newCtx('carnon-soir', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  const lum = () => page.evaluate(() => { const U = window.__seaU, s = U.sun.value.clone().normalize(), g = U.gw.value; return { haut: +(Math.asin(s.y) * 180 / Math.PI).toFixed(1), large: +s.z.toFixed(2), chaud: +(g.x - g.z).toFixed(2) }; });
  const m0 = await lum(); await choisirCarnon(page); const c = await lum(), tirage = await page.evaluate(() => { const D = window.__dockDefiOf('2026-12-30'); return D.lieu + ' ' + D.tod; });
  /* ce que voit le joueur, lu sur l'image : ciel doré côté soleil et bleu côté plage, soleil rond, mer dessinée, phares du port et leurs feux qui se détachent du ciel */
  const vu = await page.evaluate(() => { window.__dockHold(true); const g = window.__gl, s = window.__scene, T = window.__THREE, C = g.getContext(), W = C.drawingBufferWidth, H = C.drawingBufferHeight, k = new T.PerspectiveCamera(50, W/H, 0.1, 900), U = window.__seaU, d = U.sun.value.clone().normalize(), O = {}, px = new Uint8Array(W*H*4), dx = window.__spot().root.position.x;
    const ciel = s.children.find(o => o.material && o.material.uniforms && o.material.uniforms.cloud), mer = s.children.filter(o => o.isMesh && o.material.uniforms && o.material.uniforms.H === U.H).sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count)[0]; /* la mer : le plus grand maillage qui suit la houle */
    const nuages = ciel.material.uniforms.cloud, n0 = nuages.value; nuages.value = 0; /* on lit la couleur du ciel, pas celle d'un nuage qui passe */
    const vue = (o, v, fov) => { k.position.set(...o); k.fov = fov; k.updateProjectionMatrix(); k.lookAt(...v); k.updateMatrixWorld(true); U.cam.value.copy(k.position); U.t.value = ciel.material.uniforms.t.value = 100; /* le ciel et la mer suivent la caméra, comme dans le jeu ; vagues toujours au même instant */ ciel.position.set(o[0], 0, o[2]); mer.position.x = 2*Math.round(o[0]/2); mer.position.z = 2*Math.round(o[2]/2); g.setRenderTarget(null); g.render(s, k); C.readPixels(0, 0, W, H, C.RGBA, C.UNSIGNED_BYTE, px); };
    const zone = (x0, x1, y0, y1) => { let n = 0, e = 0; const m = [0, 0, 0]; for (let y = Math.round(y0*H); y < y1*H; y++) for (let x = Math.round(x0*W); x < x1*W; x++) { const i = 4*(y*W + x), l = px[i] + px[i + 1] + px[i + 2]; for (let c = 0; c < 3; c++) m[c] += px[i + c]; e += l*l/9; n++; } const M = m.map(c => c/n), l = (M[0] + M[1] + M[2])/3; return { rvb: M.map(Math.round), var: +Math.sqrt(Math.max(0, e/n - l*l)).toFixed(1) }; };
    const o = [dx, 2, -110], h = Math.hypot(d.x, d.z), a = [d.x/h, d.z/h]; vue(o, [o[0] + 100*a[0], 2, o[2] + 100*a[1]], 50); O.soleil = zone(0.35, 0.65, 0.62, 0.8).rvb; O.mer = zone(0.2, 0.8, 0.1, 0.42);
    vue(o, [o[0] - 100*a[0], 2, o[2] - 100*a[1]], 50); O.plage = zone(0.05, 0.95, 0.72, 0.9).rvb;
    vue(o, [o[0] + 100*d.x, 2 + 100*d.y, o[2] + 100*d.z], 50); { let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let y = H >> 2; y < 0.75*H; y++) for (let x = W >> 2; x < 0.75*W; x++) { const i = 4*(y*W + x); if (Math.min(px[i], px[i + 1], px[i + 2]) >= 225) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } /* en degrés : l'image est plus petite sans carte graphique */ O.disque = x1 < 0 ? [0, 0] : [x1 - x0 + 1, y1 - y0 + 1].map(n => +(114.59*Math.atan(n/H*Math.tan(25/57.29578))).toFixed(1)); }
    /* phares : la tour, le feu au-dessus, et le ciel juste à côté, à la même hauteur */
    const me = s.getObjectByName('port'), p = new T.Vector3(), lit = (x, y, z) => { p.set(x, y, z).applyMatrix4(me.matrixWorld).project(k); const i = 4*(Math.round((1 + p.y)/2*H)*W + Math.round((1 + p.x)/2*W)); return [px[i], px[i + 1], px[i + 2]]; };
    O.phares = [[1006, -244, 4.6], [990, -165, 3.8]].map(([x, z, b]) => { vue([dx, 2, -95], [dx + 990, 9, z], 9); return { tour: lit(x, b + 6, z), feu: lit(x, b + 13.4, z), ciel: lit(x, b + 6, z - 9) }; }); nuages.value = n0; window.__dockHold(false); return O; });
  console.log('      ' + JSON.stringify(vu)); const chaud = c => c[0] - c[2], ecart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  assert(chaud(vu.soleil) > 40 && chaud(vu.plage) < 0, 'le ciel devrait être doré côté soleil et bleu côté plage : ' + JSON.stringify(vu)); assert(vu.mer.var > 8 && ecart(vu.mer.rvb, vu.soleil) > 40, 'la mer n\'est pas dessinée : ' + JSON.stringify(vu.mer));
  assert(vu.disque[0] >= 4.4 && vu.disque[0] <= 6.6 && Math.abs(vu.disque[0]/vu.disque[1] - 1) < 0.1, 'le soleil devrait être un grand disque rond, de 5 à 6 degrés : ' + JSON.stringify(vu.disque)); for (const f of vu.phares) assert(ecart(f.tour, f.ciel) >= 45 && ecart(f.feu, f.ciel) >= 60 && ecart(f.feu, f.tour) >= 60, 'un phare du port se perd dans le ciel : ' + JSON.stringify(f));
  /* une partie jouée à Carnon ne doit pas laisser sa lumière dorée à Maguelone */
  await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => window.__dockTest(), null, { timeout: 15000 }); const j = await lum(); assert(JSON.stringify(j) === JSON.stringify(c), 'la lumière change en jouant à Carnon : ' + JSON.stringify([c, j])); await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest(), null, { timeout: 15000 });
  await page.evaluate(() => window.__spotSet('')); await page.waitForFunction(() => !window.__spot(), null, { timeout: 15000 }); const m1 = await lum(); console.log('      ' + JSON.stringify({ m0, c, m1, tirage }));
  assert(c.haut > 8 && c.haut < 28 && c.large < -0.4 && c.chaud > 0.4, 'à Carnon, le soleil devrait être bas, au large et doré : ' + JSON.stringify(c)); assert(m0.haut > 45 && JSON.stringify(m0) === JSON.stringify(m1), 'Maguelone a perdu sa lumière de midi : ' + JSON.stringify([m0, m1])); assert(tirage === 'carnon midi', 'le tirage du défi a changé : ' + tirage); await done(ctx, page);
  /* page ouverte avant la mise en ligne : elle ne connaît pas « soir » mais reçoit le nouveau dock-carnon.js ; Carnon garde alors son ancienne lumière, soleil au large */
  { const x = await newCtx('carnon-vieille-page', { width: 900, height: 600 }), p = await x.newPage(); await x.route(/\/dock\.html/, async r => { const q = await r.fetch(), t = await q.text(); assert(/\bsoir: \{sun:/.test(t), 'lumière « soir » introuvable dans la page'); await r.fulfill({ response: q, body: t.replace(/\bsoir: \{sun:/, 'inconnu: {sun:') }); });
    await open(p, { lang: 'fr', mode: 'carve' }); await choisirCarnon(p); const v = await p.evaluate(() => { const s = window.__seaU.sun.value.clone().normalize(); return { haut: +(Math.asin(s.y) * 180 / Math.PI).toFixed(1), large: +s.z.toFixed(2), brume: window.__scene.fog.color.getHexString() }; }); assert(v.haut > 36 && v.haut < 41 && v.large < -0.5 && v.brume === 'c3d8e8', 'une page déjà ouverte n\'a plus l\'ancienne lumière de Carnon : ' + JSON.stringify(v)); await done(x, p); }
  /* le panneau du défi le dit (une page suffit : les 5 langues passent par le même chemin), et chaque langue a ses deux textes */
  { const x = await newCtx('carnon-soir-panneau', { width: 1280, height: 800 }), p = await x.newPage(); await jourDeCarnon(x); await open(p, { lang: 'fr' }); await p.waitForFunction(() => /Carnon/.test((document.querySelector('#lbside .lbst') || {}).textContent || ''), null, { timeout: 15000 });
    await p.locator('#lbside .lbsee').click(); await p.waitForSelector('#lbm:not(.hide)'); const t = await p.locator('#lbm').innerText(); assert(/fin d'après-midi/i.test(t) && !/(?<!après-)midi/i.test(t), 'le défi de Carnon ne dit pas « fin d\'après-midi » : ' + t.slice(0, 300)); await done(x, p); }
  const mots = readFileSync(path.join(ROOT, 'dock-i18n.js'), 'utf8'), blocs = n => [...mots.matchAll(new RegExp('\\b' + n + ': (\\{[^}]*\\})', 'g'))].map(m => JSON.parse(m[1]).soir || '');
  for (const n of ['lbSeaT', 'lbTods']) { const v = blocs(n); assert(v.length === 5 && [/fin d'après-midi/i, /late afternoon/i, /última hora de la tarde/i, /tardo pomeriggio/i, /Spätnachmittag/i].every(q => v.some(w => q.test(w))), n + ' : « fin d\'après-midi » manque dans une langue : ' + JSON.stringify(v)); }
});

test('Carnon au garage : la digue est derrière le foil, chaque chose reprend sa place au départ puis au retour, dessin léger', async () => {
  const ctx = await newCtx('carnon-garage', { width: 900, height: 600 }), page = await ctx.newPage();
  await open(page, { lang: 'fr', mode: 'carve' }); await choisirCarnon(page); const ou = () => page.evaluate(() => { const s = window.__spot(); return s && { x: s.root.position.x, digue: s.rock(0, -45) }; });
  await page.waitForFunction(() => window.__spot().root.position.x === -88, null, { timeout: 10000 }); const g = await ou(); assert(g.digue < 0, 'au garage, la digue doit être devant la caméra : ' + JSON.stringify(g));
  await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => window.__spot().root.position.x === 0 && window.__dockTest(), null, { timeout: 10000 }); const d = await ou(); assert(d.digue > 40, 'au départ, l\'ouverture (x = 0) doit être libre : ' + JSON.stringify(d));
  assert(await page.evaluate(() => Math.abs(window.__cam.position.x - 88) < 40), 'la caméra n\'a pas suivi le décor au départ : ' + await page.evaluate(() => window.__cam.position.x));
  /* le public de la digue lève les bras quand on passe devant, et se calme quand on est loin */
  const joie = () => page.evaluate(() => window.__spot().joie.value), vole = (x, z) => page.evaluate(([a, b]) => { const t = window.__dockTest(); t.swim = t.crashA = null; window.__dockFly(a, b, 0); }, [x, z]);
  await vole(0, -190); await page.waitForTimeout(300); await vole(0, -190); assert(await joie() < 0.35, 'le public applaudit sans personne devant : ' + await joie());
  await vole(64, -46); await page.waitForFunction(() => window.__spot().joie.value > 0.5, null, { timeout: 15000 });
  const r = await page.evaluate(() => new Promise(ok => { const g = window.__gl; g.info.autoReset = false; g.info.reset(); requestAnimationFrame(() => requestAnimationFrame(() => { const i = g.info.render, o = { appels: i.calls, tri: i.triangles }; g.info.autoReset = true; ok(o); })); })); console.log('      deux images : ' + JSON.stringify(r)); assert(r.appels > 10 && r.appels < 240 && r.tri < 1200000, 'Carnon dessine trop de choses : ' + JSON.stringify(r));
  await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest() && window.__spot().root.position.x === -88, null, { timeout: 15000 });
  await page.evaluate(() => window.__spotSet('')); await page.waitForFunction(() => !window.__spot(), null, { timeout: 15000 }); await done(ctx, page);
});
test('à plusieurs : 3 messages de position par seconde au plus, 4 relevés chacun (quota gratuit du serveur)', async () => {
  const ctx = await newCtx('debit', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx); await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true);
  await page.waitForTimeout(600); const n0 = R.corps.length, t0 = Date.now(); await page.waitForTimeout(4000); const L = R.corps.slice(n0).filter(m => m.k === 's'), s = (Date.now() - t0) / 1000; console.log('      ' + (L.length / s).toFixed(2) + ' messages par seconde');
  assert(L.length > 0 && L.length / s < 3.6, L.length + ' messages en ' + s + ' s'); assert(L.every(m => m.a.length === 4 || m.a.length === 1), 'relevés par message (4 au plus, limite du serveur et des anciennes versions) : ' + L.map(m => m.a.length)); await done(ctx, page);
});
/* un faux rider qui avance tout droit à 6 m/s, à « ecart » mètres de nous, envoyé comme le vrai jeu : paquets de 4 relevés espacés de « pas » ms */
const fauxRider = (page, R, o) => { let fin = false, x0 = null, t0 = 0, pk = [], der = 0; const boucle = (async () => { while (!fin) { const n = Date.now(); if (n - der >= o.pas - 4) { der = n;
    if (x0 === null || o.ecart !== x0.e) { const f = await page.evaluate(() => { const t = window.__dockTest(); t.swim = t.crashA = null; window.__dockFly(0, -90, 0); return 0; }); x0 = { e: o.ecart, x: o.ecart + f }; t0 = n; }
    const q = Array(24).fill(0), x = x0.x + (o.v || 0) * (n - t0) / 1000; Object.assign(q, { 0: n, 1: 1, 2: 100, 3: x, 4: 0.4, 5: -90, 9: x, 10: 0.5, 11: -90, 15: 1, 16: 6, 18: 1, 19: 1 }); pk.push(q); if (pk.length > 3) { R.dis({ k: 's', f: 'fauxfaux', a: pk }); pk = []; } }
    await new Promise(k => setTimeout(k, 8)); } })().catch(() => {}); return { fin: async () => { fin = true; await boucle; } }; };
/* personne ne pilote : on garde notre rider en vol au même endroit */
const surPlace = page => page.evaluate(() => { const f = () => { const t = window.__dockTest(); if (!t || t.done) return; t.swim = t.crashA = null; Object.assign(t, { x: 0, z: -90, h: 0, v: t.vl * 1.5, sta: 100 }); requestAnimationFrame(f); }; window.__dockFly(0, -90, 0); f(); });
test('à plusieurs : plus les autres sont loin, moins on envoie (3 messages par seconde de près, 1 au loin), et on ré-accélère tout de suite', async () => {
  const ctx = await newCtx('debit-loin', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx); await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await surPlace(page);
  R.dis({ k: 'play', f: 'fauxfaux', d: { b: 'Alpine Foil', w: 'DW 1180' } }); const o = { ecart: 8, pas: 83 }, F = fauxRider(page, R, o);
  const debit = async ms => { const n0 = R.corps.length, t0 = Date.now(); await page.waitForTimeout(ms); return R.corps.slice(n0).filter(m => m.k === 's').length / ((Date.now() - t0) / 1000); };
  try { await page.waitForFunction(() => [...window.__DUO.ps.values()].some(p => p.opp && p.dist < 14), null, { timeout: 20000 }); await page.waitForTimeout(500); const pres = await debit(3000); o.ecart = 80;
    await page.waitForFunction(() => [...window.__DUO.ps.values()].some(p => p.opp && p.dist > 45) && window.__DUO.pas > 245, null, { timeout: 40000 }); const loin = await debit(4000); o.ecart = 8;
    await page.waitForFunction(() => [...window.__DUO.ps.values()].some(p => p.opp && p.dist < 14), null, { timeout: 20000 }); const retour = await debit(3000), pas = await page.evaluate(() => window.__DUO.pas); console.log('      messages par seconde : près ' + pres.toFixed(2) + ', loin ' + loin.toFixed(2) + ', de nouveau près ' + retour.toFixed(2));
    const ips = await page.evaluate(() => new Promise(ok => { let n = 0; const t0 = performance.now(), f = () => { n++; const d = performance.now() - t0; if (d > 1500) return ok(n*1000/d); requestAnimationFrame(f); }; f(); }));   /* moins de 15 images par seconde : on ne peut pas relever 12 fois par seconde (à 2 images par seconde, 4 relevés prennent 2 s) ; c'est alors le rythme demandé qui dit si on ré-accélère */
    /* un relevé tombe toujours sur une image : à 16 images par seconde, 83 ms deviennent 125 ms, donc 2 messages par seconde au lieu de 3 */
    const lent = ips < 15, mini = 0.77*Math.min(...[0.9, 1, 1.1].map(k => { const im = k*1000/ips; return 250/(Math.ceil(79/im)*im); }));
    assert(loin > (lent ? 0.3 : 0.6) && loin < 1.4, 'au loin : ' + loin); assert(lent || pres > mini && pres < 3.6 && retour > mini, 'de près : ' + pres + ', de nouveau près : ' + retour + ', attendu au moins ' + mini.toFixed(2) + ' à ' + ips.toFixed(0) + ' images par seconde'); assert(lent ? pas < 90 : retour > loin, 'pas de reprise : ' + retour + ', un relevé toutes les ' + pas + ' ms');
  } finally { await F.fin(); } await done(ctx, page);
});
test('à plusieurs : un rider lointain (1 message par seconde) avance sans à-coup, ni quand il ralentit ses envois ni après', async () => {
  const ctx = await newCtx('loin-lisse', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx); await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); await surPlace(page);
  R.dis({ k: 'play', f: 'fauxfaux', d: { b: 'Alpine Foil', w: 'DW 1180' } }); const o = { ecart: 40, v: 6, pas: 83 }, F = fauxRider(page, R, o);
  try { await page.waitForFunction(() => [...window.__DUO.ps.values()].some(p => p.opp && p.dist > 30), null, { timeout: 20000 }); await page.waitForTimeout(1500);
    /* l'envoi s'espace comme dans le vrai jeu : 20 ms de plus par relevé et par seconde */
    const t0 = Date.now(), pente = setInterval(() => { o.pas = Math.min(250, 83 + 20 * (Date.now() - t0) / 1000); }, 50);
    const r = await page.evaluate(() => new Promise(ok => { const p = [...window.__DUO.ps.values()].find(q => q.opp), L = [], a = performance.now(); let vu = p.opp; const f = () => { const n = performance.now(); /* une image du jeu = un nouvel objet p.opp : si le jeu saute une image (qualité qui s'ajuste), on ne compte pas deux fois la même position */ if (p.opp && p.opp !== vu) { vu = p.opp; L.push([n, p.opp.X]); } if (n - a < 13000) return requestAnimationFrame(f);
      /* vitesse affichée sur chaque fenêtre de 0,4 s (3 s si la machine dessine peu d'images : l'heure d'une image y est trop imprécise) : 6 m/s à peu près, jamais arrêtée */ const V = [], w = L.length < 300 ? 3000 : 400; for (let i = 0; i < L.length; i++) { const k = L.findIndex(q => q[0] >= L[i][0] + w); if (k > 0) V.push((L[k][1] - L[i][1]) / (L[k][0] - L[i][0]) * 1000); } ok({ min: Math.min(...V), max: Math.max(...V), marge: Math.round(p.delay), images: L.length }); }; f(); })); clearInterval(pente);
    console.log('      ' + JSON.stringify(r)); const g = r.images < 300 ? 3.5 : 1.3;
    assert(r.min > 6 - g && r.max < 6 + g, 'le rider lointain saccade : ' + JSON.stringify(r)); assert(r.marge > 900 && r.marge < 1500, 'marge au loin : ' + r.marge);
  } finally { await F.fin(); } await done(ctx, page);
});
test('échelle Piouz : trois supports, comme la vraie (avant, milieu, arrière), et les montants arrière dépassent du plateau', async () => {
  const ctx = await newCtx('echelle', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  /* coupe de profil : à deux hauteurs sous le plateau, on compte les montants d'un côté (paquets de points séparés le long de z) */
  const r = await page.evaluate(() => { const g = window.__scene.children.find(o => o.name === 'piouz'), V = []; g.updateWorldMatrix(true, true); g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, I = o.geometry.index; for (let i = 0; i < I.count; i += 3) { const T = [0, 1, 2].map(k => { const n = I.getX(i + k); return [p.getX(n) + 0.9, p.getY(n), p.getZ(n)]; }); V.push(T); } });
    const coupe = y => { const Z = []; for (const T of V) { if (T.some(q => q[0] < 0.24 || q[0] > 0.37)) continue; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if ((a[1] - y) * (b[1] - y) < 0) Z.push(a[2] + (b[2] - a[2]) * (y - a[1]) / (b[1] - a[1])); } } Z.sort((a, b) => a - b); return Z.filter((z, i) => !i || z - Z[i - 1] > 0.12).length; }; return { bas: coupe(-0.7), haut: coupe(0.5) }; });
  assert(r.bas === 3 && r.haut === 1, 'supports sous le plateau, montants au-dessus : ' + JSON.stringify(r)); await done(ctx, page);
});
test('fluidité : en vol stable « PUMP ! » ne clignote pas, les chiffres changent 12 fois par seconde au plus, rien ne bouge la mise en page', async () => {
  const ctx = await newCtx('fluide-hud', { width: 844, height: 390 }, false, true), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => window.__dockTest() && window.__dockTest().fN !== undefined, null, { timeout: 20000 });
  const r = await page.evaluate(async () => { const $ = id => document.getElementById(id), N = {}, t = window.__dockTest(); window.__dockFly(0, -70, 0); const tenir = setInterval(() => { if (t.z < -160 || Math.abs(t.x) > 60) { t.x = 0; t.z = -70; } t.v = t.vl * 1.5; }, 8); await new Promise(k => setTimeout(k, 600));
    const mo = new MutationObserver(L => L.forEach(m => { const e = m.target.id ? m.target : m.target.parentElement, k = (e && e.id) + ' ' + (m.attributeName || 'texte'); N[k] = (N[k] || 0) + 1; })); ['tp', 'pcue', 'nscore', 'nmult', 'ntrend', 'nspd', 'tspd', 'ntime'].forEach(id => mo.observe($(id), { attributes: true, childList: true, characterData: true, subtree: true }));
    const s0 = t.fN; await new Promise(k => { const f = () => t.fN - s0 > 2000 ? k() : requestAnimationFrame(f); f(); }); clearInterval(tenir); mo.disconnect();
    return { N, s: (t.fN - s0) / 1000, need: $('tp').classList.contains('need'), bas: $('mboard').style.bottom, tf: $('mboard').style.transform }; });
  assert(!r.need && (r.N['tp class'] || 0) <= 2 && (r.N['pcue class'] || 0) <= 2, '« PUMP ! » clignote : ' + JSON.stringify(r)); for (const k of ['nscore', 'nspd', 'tspd', 'ntrend']) assert((r.N[k + ' texte'] || 0) <= 12 * r.s + 3, k + ' écrit trop souvent : ' + JSON.stringify(r)); assert(!r.bas && /translateY/.test(r.tf), 'jauge du mât : ' + JSON.stringify(r)); await done(ctx, page);
});
test('fluidité : la carte de fin et le nom du jour sont préparés au garage, et plusieurs objectifs d\'un coup ne refont pas la mise en page', async () => {
  const ctx = await newCtx('fluide-fin', { width: 844, height: 390 }, false, true), page = await ctx.newPage();
  await ctx.addInitScript(() => { window.__N = { jour: 0, mesure: 0, carte: 0 }; new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(e => { if (e.classList && e.classList.contains('endc') && !e.id) window.__N.carte++; }))).observe(document, { childList: true, subtree: true }); const f = Date.prototype.toLocaleDateString; Date.prototype.toLocaleDateString = function (l, o) { if (o && o.weekday) window.__N.jour++; return f.apply(this, arguments); };
    for (const k of ['offsetWidth', 'offsetHeight']) { const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, k); Object.defineProperty(HTMLElement.prototype, k, { ...d, get() { if (this.closest && this.closest('.ofeed, .objg, .objp')) window.__N.mesure++; return d.get.call(this); } }); } });
  await open(page, { lang: 'fr', mode: 'carve' }); await page.waitForFunction(() => window.__N.jour > 0 && window.__N.carte > 0 && window.__PERSO && window.__PERSO.fini, null, { timeout: 30000 }); await page.waitForTimeout(800);
  /* la copie qui sert à préparer la carte ne laisse rien derrière elle */
  const g = await page.evaluate(() => ({ jour: window.__N.jour, cartes: document.querySelectorAll('.endc').length, doubles: [...document.querySelectorAll('[id]')].map(e => e.id).filter((x, i, l) => l.indexOf(x) !== i), titre: document.getElementById('etitle').textContent, preparee: window.__N.carte, cachee: document.getElementById('endc').classList.contains('hide') }));
  assert(g.preparee === 1 && g.cartes === 1 && !g.doubles.length && !g.titre && g.cachee, 'garage : ' + JSON.stringify(g));
  await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined && t.objList && t.objList.includes('s3'); }, null, { timeout: 30000 });
  const jour = await page.evaluate(() => window.__N.jour); assert(jour === g.jour, 'le départ recalcule le nom du jour (' + (jour - g.jour) + ' fois)');
  await page.evaluate(() => { const t = window.__dockTest(); t.swim = t.crashA = null; window.__dockFly(0, -140, 0.4); window.__N.mesure = 0; t.score = 200000; });
  await page.waitForFunction(() => document.querySelectorAll('#ofeed div').length >= 3, null, { timeout: 30000 }).catch(() => { throw new Error('les objectifs réussis ne s\'affichent plus'); });
  const m = await page.evaluate(() => [window.__N.mesure, document.querySelectorAll('#ofeed div').length]); assert(m[0] <= 2 * m[1], 'objectifs : ' + m[0] + ' mise(s) en page forcée(s) pour ' + m[1] + ' messages');   /* largeur et hauteur du message, une fois quand une ligne arrive, jamais à chaque image */ await done(ctx, page);
});
test('fluidité : le premier départ ne fabrique aucun programme graphique (tout est prêt derrière l\'écran de chargement)', async () => {
  const ctx = await newCtx('fluide-depart', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.waitForFunction(() => window.__PERSO && window.__PERSO.fini, null, { timeout: 30000 });   /* les autres personnages se préparent au garage, avec un programme jetable : on compte une fois que c'est fini */ await page.waitForTimeout(800);
  const lire = () => page.evaluate(() => ({ p: window.__gl.info.programs.length, g: window.__gl.info.memory.geometries, nage: window.__scene.children.filter(o => o.visible).length })), a = await lire(); await page.evaluate(() => window.__dockDefiStart());
  await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined && t.takeoff && t.fN - t.takeoff.t0 > 1500; }, null, { timeout: 30000 }); const b = await lire(); console.log('      programmes ' + a.p + ' -> ' + b.p + ', formes ' + a.g + ' -> ' + b.g);
  assert(b.p === a.p, 'programmes fabriqués au départ : ' + a.p + ' -> ' + b.p); assert(b.g - a.g <= 15, 'formes envoyées au départ : ' + a.g + ' -> ' + b.g); await done(ctx, page);
});
test('Carnon avec un serveur multijoueur qui ne le connaît pas : solo', async () => {
  const ctx = await newCtx('carnon-vieux', { width: 900, height: 600 }), page = await ctx.newPage(), moi = 'vieux.serveur'; ctx.panneVoulue = /WebSocket|establish a connection to the server at ws:/;   /* le site local répond 404 à /c, comme l'ancien serveur (Firefox le dit avec sa propre phrase) */
  await ctx.addInitScript(p => { try { localStorage.setItem('dock-lb-pseudo', p); } catch (e) {} }, moi);
  { await open(page, { lang: 'fr', mode: 'carve', duosrv: SITE.replace('http', 'ws') }); await choisirCarnon(page);
    mock.vus.length = 0; const t0 = Date.now(); await page.locator('#duob').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && !t.duo && window.__dockDEFI().lieu === 'carnon'; }, null, { timeout: 20000 }); console.log('      repli en solo en ' + (Date.now() - t0) + ' ms');
    await finLibre(page, 39000); assert(!mock.vus.some(x => /^POST/.test(x)), 'une partie libre a été envoyée : ' + mock.vus);
    assert(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('dock-best') || '{}')).some(k => / @carnon( · S2)?$/.test(k))), 'record local de Carnon perdu');
  } await done(ctx, page);
});
test('Carnon à plusieurs : salle à part, échelles sûres, invitation qui ouvre le bon spot, jamais une salle de Maguelone', async () => {
  const ctx = await newCtx('carnon-duo', { width: 900, height: 600 }), page = await ctx.newPage(); const R = await relais(ctx);
  await open(page, { lang: 'fr', ...DUO_Q }); await page.locator('#duob').click(); await enVol(page, true); assert(R.urls.join() === '/q', 'Maguelone : ' + R.urls); await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest());
  await page.locator('.duop button').last().click(); await choisirCarnon(page); assert(await page.evaluate(() => !window.__DUO.on), 'on reste dans la salle de Maguelone en changeant de spot'); await page.locator('#duob').click(); await enVol(page, true);
  assert(R.urls.join() === '/q,/c', 'chemins demandés : ' + R.urls); const s = await page.evaluate(() => ({ spot: window.__dockDEFI().lieu, duo: window.__dockDEFI().duo, la: !!window.__spot() })); assert(s.spot === 'carnon' && s.duo && s.la, 'partie à plusieurs hors de Carnon : ' + JSON.stringify(s));
  await page.locator('#tback').click(); await page.waitForFunction(() => !window.__dockTest()); await page.locator('.duop button', { hasText: 'Inviter' }).click(); const lien = await page.locator('.duop input').inputValue(); assert(/duo=testeau2/.test(lien) && /spot=carnon/.test(lien), 'lien d\'invitation sans le spot : ' + lien);
  /* invité qui n'a jamais joué : le lien ouvre Carnon et sa salle */
  const ctx2 = await newCtx('carnon-invite', { width: 900, height: 600 }), ami = await ctx2.newPage(), R2 = await relais(ctx2); await ami.goto(lien.replace('duo=', 'debug=1&mute=1&duo=')); await ami.waitForSelector('#boot', { state: 'detached', timeout: 60000 }); await auCarnon(ami); await ami.waitForFunction(() => window.__DUO && window.__DUO.code === 'testeau2', null, { timeout: 20000 });
  assert(R2.urls.join() === '/c/testeau2', 'invité dans la mauvaise salle : ' + R2.urls); await done(ctx2, ami);
  /* une réponse qui n'annonce pas Carnon n'est jamais acceptée */
  await page.locator('.duop button').last().click(); R.sansSpot = true; await page.locator('#duob').click(); await enVol(page, false); assert(await page.evaluate(() => !window.__DUO.on && window.__dockDEFI().lieu === 'carnon'), 'salle de Maguelone acceptée à Carnon');
  await done(ctx, page);
});


/* temps du jeu imposé (1/30 s par image) : même geste mesuré sur une machine rapide ou lente */
const PAS30 = () => { const vrai = window.requestAnimationFrame.bind(window); let T = 0, vu = -1; window.requestAnimationFrame = f => vrai(t => { if (!T) T = t; if (t !== vu) { vu = t; T += 1000 / 30; } f(T); }); };
test('rider : le pump ne se fige jamais (flexion, extension, les genoux replient), bras une fois devant, une fois derrière', async () => {
  const { ctx, page } = await enMer('rider-pump'); await page.evaluate(PAS30);
  const r = await page.evaluate(() => new Promise(ok => { window.__dockFly(0, -60, 0); const t = window.__dockTest(), p = window.__RID.p, L = [], key = d => dispatchEvent(new KeyboardEvent(d, { key: ' ', code: 'Space', bubbles: true })); t.sta = 100; let n = 0;
    const f = () => { if (n % 17 === 0) { key('keydown'); key('keyup'); } if (n > 50) L.push([p.pel.y, p.hR.x - p.neck.x, p.fL.y]); if (++n < 160) return requestAnimationFrame(f);
      let fige = 0, k = 0; for (let i = 1; i < L.length; i++) { k = Math.abs(L[i][0] - L[i - 1][0]) < 0.004 ? k + 1 : 0; fige = Math.max(fige, k); } const h = L.map(q => q[0]), m = L.map(q => q[1]);
      ok({ fige, bas: Math.min(...h), haut: Math.max(...h), devant: Math.max(...m), derriere: Math.min(...m), piedAvant: Math.max(...L.map(q => q[2])), vol: !t.swim }); }; requestAnimationFrame(f); }));
  assert(r.vol && r.haut - r.bas > 0.2, 'flexion trop faible : ' + JSON.stringify(r)); assert(r.fige <= 4, 'le rider se fige entre deux pumps : ' + JSON.stringify(r));
  assert(r.devant > 0.2 && r.derriere < 0, 'pas de balancier des bras : ' + JSON.stringify(r)); assert(r.piedAvant < 0.08, 'le pied avant décolle de la planche : ' + JSON.stringify(r));
  await done(ctx, page);
});
test('rider : départ de l\'échelle Piouz accroupi à la réception, mains lâchées, puis il se relève', async () => {
  const ctx = await newCtx('rider-depart', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff; }, null, { timeout: 20000 }); await page.evaluate(PAS30);
  const r = await page.evaluate(() => new Promise((ok, ko) => { const t = window.__dockTest(), p = window.__RID.p, L = []; t.takeoff.phase = 'run'; t.takeoff.step = 2; t.takeoff.hits = [1, 1, 1, 1]; let n = 0;
    const f = () => { if (!t.takeoff) { const R = window.__RID, w = o => R.g.worldToLocal(o.getWorldPosition(o.position.clone())); R.g.updateMatrixWorld(true); L.push([p.neck.y, Math.max(p.hL.y, p.hR.y), Math.min(...[R.lL, R.lR].map(j => { const h = w(j.a), g = w(j.b), f = w(j.e); return g.x - (h.x + f.x) / 2; }))]); } if (++n > 400) return ko(new Error('pas de décollage')); if (L.length < 30) return requestAnimationFrame(f); ok({ cou0: L[1][0], mains0: L[1][1], cou1: L[29][0], mains1: L[29][1], genou: Math.min(...L.map(q => q[2])), v: t.v }); }; requestAnimationFrame(f); }));
  assert(r.cou0 < 0.95 && r.mains0 > 0.4, 'il devrait être accroupi, mains lâchées de la planche : ' + JSON.stringify(r)); assert(r.genou > 0, 'un genou plie du mauvais côté pendant le relevé : ' + JSON.stringify(r)); assert(r.cou1 > 1.25 && r.mains1 > 0.5 && r.v > 0, 'il devrait se relever : ' + JSON.stringify(r));
  await done(ctx, page);
});

test('site : lien partagé avec deux ailes, les vignettes 3D se dessinent à chaque ouverture', async () => {
  for (const f of ['long-distance', 'vitesse', 'carve']) { const ctx = await newCtx('vignettes-' + f, { width: 1300, height: 850 }), page = await ctx.newPage();
    /* le navigateur annonce parfois « caché » puis « visible » dans le même paquet : c'est le dernier qui compte */
    await page.addInitScript(() => { const O = IntersectionObserver; window.IntersectionObserver = class extends O { constructor(f, o) { super((l, me) => f([{ isIntersecting: !l[l.length - 1].isIntersecting, target: l[0].target }, ...l], me), o); } }; });
    await page.goto(SITE + '/' + f + '.html#atlas/takoon-flow-1200+axis-surge-1150', { waitUntil: 'load' }); await page.waitForSelector('.pin-3d canvas', { timeout: 20000 });
    await page.waitForFunction(() => { const l = [...document.querySelectorAll('.pin-3d canvas')]; return l.length >= 2 && l.every(c => { const k = document.createElement('canvas'); k.width = k.height = 40; const x = k.getContext('2d'); x.drawImage(c, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n > 20; }); }, null, { timeout: 15000 }).catch(() => { throw new Error(f + ' : vignettes 3D vides'); });
    await done(ctx, page); }
});
test('site : le retour arrière retire les ailes choisies, comme l\'adresse', async () => {
  for (const f of ['carve', 'vitesse', 'long-distance']) { const ctx = await newCtx('retour-' + f, { width: 1300, height: 850 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html', { waitUntil: 'load' }); await page.waitForTimeout(500);
    const n = () => page.locator('.pin-tbl thead th .pin-x, .pin-3d').count(); for (const vide of ['', '#atlas']) { await page.evaluate(() => { location.hash = '#atlas/takoon-flow-1200'; }); await page.waitForSelector('.pin-3d', { timeout: 15000 });
      if (vide) await page.evaluate(() => { location.hash = '#atlas'; }); else await page.goBack(); await page.waitForTimeout(600); assert(await n() === 0, f + ' : l\'aile reste affichée après « ' + (vide || 'retour') + ' »'); } await done(ctx, page); }
});
/* retour de Paul : le « + » des cartes animées ne servait à rien et déplaçait les autres cartes */
test('site : les cartes animées montrent tout sans clic, et cliquer ne déplace rien', async () => {
  for (const [f, w] of [['carve', 1300], ['vitesse', 1300], ['carve', 390], ['vitesse', 390]]) { const ctx = await newCtx('cartes-fixes-' + f + w, { width: w, height: 850 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html?lang=fr', { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelectorAll('.card.c3').length >= 6, null, { timeout: 20000 });
    const r = await page.evaluate(() => { document.querySelectorAll('.fold').forEach(e => e.classList.add('open')); const C = [...document.querySelectorAll('.card.c3')], P = () => C.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top + scrollY, b.width, b.height].map(Math.round).join(); }).join('|'), a = P(), plus = C.filter(e => /[+−▾]/.test(getComputedStyle(e, '::after').content)).length, role = C.filter(e => e.querySelector(':scope > .k[role], :scope > .k[tabindex]')).length; C.forEach(e => { e.click(); e.querySelector('.k').click(); }); return { n: C.length, plus, role, bouge: a !== P(), ouvert: C.filter(e => e.classList.contains('open')).length }; });
    assert(r.n >= 6 && !r.plus && !r.role && !r.bouge && !r.ouvert, f + ' en ' + w + ' : ' + JSON.stringify(r)); await done(ctx, page); }
});
test('site, téléphone : la flèche des sections à déplier reste à droite, sur la même ligne que le titre', async () => {
  for (const l of ['fr', 'en', 'es', 'it']) { const ctx = await newCtx('fleche-' + l, { width: 390, height: 844 }, false, true), page = await ctx.newPage(); await page.goto(SITE + '/long-distance.html?lang=' + l, { waitUntil: 'load' }); await page.waitForTimeout(500);
    const r = await page.evaluate(() => [...document.querySelectorAll('.deep > summary')].filter(e => { const s = getComputedStyle(e), a = getComputedStyle(e, '::after'); return s.display !== 'flex' || s.justifyContent !== 'space-between' || a.flexShrink !== '0'; }).length + '/' + document.querySelectorAll('.deep > summary').length); assert(/^0\/[1-9]/.test(r), l + ' : ' + r); await done(ctx, page); }
});
test('site : conseils à déplier au clavier', async () => {
  for (const [f, sels] of [['carve', ['.tips .tip b', '#sim > h3']]]) { const ctx = await newCtx('clavier-' + f, { width: 1300, height: 850 }), page = await ctx.newPage(); await page.goto(SITE + '/en/' + (f === 'vitesse' ? 'speed' : f) + '.html', { waitUntil: 'load' }); await page.waitForTimeout(600);
    for (const s of sels) { const l = page.locator(s).first(), o = () => l.evaluate(e => [e.tabIndex, e.getAttribute('role'), e.getAttribute('aria-expanded'), e.closest('.card, .tip, #sim').classList.contains('open')].join()); assert(await o() === '0,button,false,false', f + ' ' + s + ' : ' + await o()); await l.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(60); assert(await o() === '0,button,true,true', f + ' ' + s + ' ne s\'ouvre pas : ' + await o()); await page.keyboard.press('Space'); await page.waitForTimeout(60); assert(await o() === '0,button,false,false', f + ' ' + s + ' ne se referme pas'); }
    const fr = await page.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).filter(x => /plein écran|partager|vague|dièdre|^vue$/i.test(x))); assert(!fr.length, 'étiquettes restées en français : ' + fr); await done(ctx, page); }
});
test('site, téléphone : Débuter en espagnol et en italien sans texte coupé, Formules avec son choix de niveau visible', async () => {
  for (const [l, p] of [['es', 'debutant.html?lang=es'], ['it', 'debutant.html?lang=it']]) { const ctx = await newCtx('debut-' + l, { width: 360, height: 780 }), page = await ctx.newPage(); await page.goto(SITE + '/' + p, { waitUntil: 'load' }); await page.waitForFunction(() => { const s = [...document.querySelectorAll('.piece')]; return s.length === 5 && s.every(e => e.textContent && e.style.transform); }, null, { timeout: 20000 });
    const r = await page.evaluate(() => ({ piece: Math.max(...[...document.querySelectorAll('.piece')].map(e => e.getBoundingClientRect().right)) - innerWidth, rec: [...document.querySelectorAll('#o-rec .rec')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText) })); assert(r.piece <= 0 && !r.rec.length, l + ' : ' + JSON.stringify(r)); await done(ctx, page); }
  const ctx = await newCtx('formules-tel', { width: 390, height: 780 }), page = await ctx.newPage(); await page.goto(SITE + '/formules.html?lang=en', { waitUntil: 'load' }); await page.evaluate(() => scrollTo(0, 1800)); await page.waitForTimeout(400);
  const v = await page.evaluate(() => { const e = document.querySelector('.lvl'), b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 4, b.top + 6); return { colle: b.top < 80, vu: e.contains(t), jeu: document.querySelector('.tb-jeu').textContent }; }); assert(v.vu, 'choix du niveau caché sous le menu'); assert(/The game/.test(v.jeu), 'bouton du jeu : ' + v.jeu); await done(ctx, page);
});
test('atlas : dans la vue superposée, chaque aile a son nom, et son numéro est posé sur son propre contour', async () => {
  for (const w of [1500, 390]) { const ctx = await newCtx('superpose-' + w, { width: w, height: 900 }), page = await ctx.newPage(); await page.goto(SITE + '/en/carve.html#atlas-f-one/eagle-1290+jam-1400+sushi-1020', { waitUntil: 'load' }); await page.waitForSelector('.sup .sup-l li');
    const r = await page.evaluate(() => { const L = [...document.querySelectorAll('.sup-l li')], c = e => getComputedStyle(e).backgroundColor, svg = document.querySelector('.sup svg'), P = [...svg.querySelectorAll('path')], q = (p, x, y) => { let m = 1e9; const M = p.getScreenCTM(), n = p.getTotalLength(); for (let i = 0; i <= 600; i++) { const a = p.getPointAtLength(n * i / 600).matrixTransform(M); m = Math.min(m, Math.hypot(a.x - x, a.y - y)); } return m; };
      const B = [...document.querySelectorAll('.sup-v b')].map(b => { const k = b.getBoundingClientRect(), x = k.left + k.width / 2, y = k.top + k.height / 2, d = P.map(p => [p.dataset.i, q(p, x, y)]).sort((m, n) => m[1] - n[1]); return { i: b.dataset.i, pres: d[0], x, y }; });
      return { noms: L.map(e => e.querySelector('strong').textContent), memes: L.every((e, i) => c(e.querySelector('b')) === c(document.querySelector('.sup-v b[data-i="' + i + '"]')) && c(e.querySelector('b')) === getComputedStyle(document.querySelectorAll('.pin-tbl thead th')[i]).borderTopColor), B, ecart: Math.min(...B.flatMap((m, i) => B.slice(i + 1).map(n => Math.hypot(m.x - n.x, m.y - n.y)))), large: document.querySelector('.sup').scrollWidth - document.querySelector('.sup').clientWidth }; });
    assert(r.noms.join() === 'F-One Eagle 1290,F-One Jam 1400,F-One Sushi 1020', w + ' : noms absents de la légende : ' + r.noms); assert(r.memes, w + ' : la couleur change entre la légende, le dessin et le tableau'); assert(r.B.every(b => b.i === b.pres[0] && b.pres[1] < 4), w + ' : un numéro n\'est pas sur son contour : ' + JSON.stringify(r.B)); assert(r.ecart > 20, w + ' : deux numéros se chevauchent : ' + r.ecart); assert(r.large <= 0, w + ' : la vue déborde'); await done(ctx, page); }
});

test('après le décollage : le message dit que les pumps ne fatiguent pas, c\'est vrai, et il tient sur un téléphone', async () => {
  const MOT = { fr: /fatigue pas/, en: /no energy/, es: /no cansa/, it: /non stanca/, de: /keine Kraft/ };
  for (const lang of Object.keys(MOT)) { const ctx = await newCtx('energie-' + lang, { width: 390, height: 780 }), page = await ctx.newPage(); await open(page, { lang, mode: 'carve' });
    await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => window.__dockTest(), null, { timeout: 20000 });
    const r = await page.evaluate(() => { const t = window.__dockTest(); window.__dockFly(0, -60, 0.4); Object.assign(t, { manual: true, pumpUp: null, sta: 60, speedUp: { target: 99, el: 0 } }); return new Promise(ok => { let n = 0; const f = () => { if (++n < 4) return requestAnimationFrame(f); const e = document.getElementById('pcue'), b = e.getBoundingClientRect(); document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); ok({ txt: e.textContent, on: e.classList.contains('on'), g: b.left, d: innerWidth - b.right, sta: t.sta, pumps: t.pumps }); }; requestAnimationFrame(f); }); });
    assert(r.on && MOT[lang].test(r.txt) && /km\/h/.test(r.txt), lang + ' : message absent ou pas clair : ' + JSON.stringify(r)); assert(r.g >= 0 && r.d >= 0, lang + ' : le message déborde : ' + JSON.stringify(r)); assert(r.pumps > 0 && r.sta >= 60, lang + ' : le pump a coûté de l\'énergie : ' + JSON.stringify(r)); await done(ctx, page); }
});

test('garage : la vue ne bascule plus au-dessus de l\'échelle et ne s\'éloigne plus, même après un changement d\'aile', async () => {
  const ctx = await newCtx('garage-camera', { width: 1300, height: 760 }), page = await ctx.newPage(); await open(page, { mode: 'carve' }); await page.waitForTimeout(600);
  const cam = () => page.evaluate(() => { const c = window.__cam.position, d = Math.hypot(c.x, c.y - 1.2, c.z); return { d, a: Math.acos((c.y - 1.2) / d) * 57.3 }; });
  await page.mouse.move(640, 420); await page.mouse.down(); await page.mouse.move(640, 755, { steps: 10 }); await page.mouse.up(); for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400); await page.waitForTimeout(700);
  const v = await cam(); assert(v.a > 66 && v.a < 75, 'on devrait pouvoir regarder d\'en haut, mais pas à la verticale : ' + JSON.stringify(v)); assert(v.d > 6 && v.d < 7.3, 'le foil devient trop petit : ' + JSON.stringify(v));
  await page.evaluate(() => document.getElementById('next').click()); await page.waitForTimeout(500); const w = await cam(); assert(w.a > 66 && w.d < 7.3, 'après un changement d\'aile : ' + JSON.stringify(w)); await done(ctx, page);
});
/* retour Paul (capture du 1er janvier) : « le bouton multijoueur est trop discret, beaucoup plus gros », puis « le centrer ». Il avait la taille de ses voisins. Ici : le texte, la taille, et rien qui le touche, le menu ⋯ ouvert compris */
test('garage : « C\'est parti ! » est de loin le plus gros bouton, au milieu, entier et sans rien dessus (5 langues, ordinateur, téléphone, fenêtre étroite, lac)', async () => {
  const dit = { fr: "C'est parti !", en: "Let's go!", es: '¡Vamos!', it: 'Si parte!', de: "Los geht's!" };
  for (const [lang, spot, tailles, tel] of [['fr', '', [[1990, 1040], [1280, 720], [1100, 700], [1000, 640], [720, 560], [620, 900], [400, 800]]], ['fr', '', [[930, 430], [844, 390], [844, 460], [640, 360], [568, 320], [540, 375]], 1], ['de', '', [[1280, 720]]], ['es', '', [[1280, 720]]], ['es', '', [[568, 320]], 1], ['it', '', [[1000, 640]]], ['en', 'aix', [[568, 320]], 1], ['fr', 'aix', [[1000, 640]]], ['de', 'croisiere', [[844, 390], [915, 412]], 1], ['de', 'kuhlungsborn', [[800, 360]], 1]]) {
    const ctx = await newCtx('parti-' + lang + spot + tailles[0][0], { width: tailles[0][0], height: tailles[0][1] }, false, !!tel), page = await ctx.newPage(); await open(page, { lang, mode: 'carve', duosrv: 'ws://localhost:9', ...(spot ? { spot } : {}) }); if (spot) await page.waitForFunction(k => window.__spot() && window.__spot().name === k, spot, { timeout: 20000 });
    await page.waitForFunction(() => { const v = i => { const e = document.getElementById(i); return !!e && e.getBoundingClientRect().width > 0; }; return v('spotb') && v('lbb') && (v('duob') !== v('test')); }, null, { timeout: 20000 });
    for (const [w, h] of tailles) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450); const ou = lang + ' ' + spot + ' ' + w + 'x' + h + ' : ';
      const r = await page.evaluate(() => { const R = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, B = [document.getElementById('duob'), document.getElementById('test')].find(e => e.offsetParent || e.getBoundingClientRect().width), b = R(B), a = q => (q[2] - q[0])*(q[3] - q[1]), vis = e => { const q = e.getBoundingClientRect(), c = getComputedStyle(e); return q.width > 0 && c.visibility !== 'hidden' && +c.opacity > 0.05; };
        const V = [...document.querySelectorAll('.go > *')].filter(e => e !== B && vis(e)), autour = [...V, ...['.statsbar', '#loupe', '.tip .bub', '.banner', '.bn'].flatMap(s => [...document.querySelectorAll(s)]).filter(vis)], T = B.querySelector('b') || B, k = document.createRange(); k.selectNodeContents(T); const t = k.getBoundingClientRect();
        return { texte: T.textContent, milieu: Math.round(Math.abs((b[0] + b[2])/2 - innerWidth/2)), b: b.map(Math.round), voisins: V.length, fois: +(a(b)/Math.max(...V.map(e => a(R(e))))).toFixed(1), police: parseFloat(getComputedStyle(B).fontSize), dedans: b[0] >= 0 && b[1] >= 0 && b[2] <= innerWidth && b[3] <= innerHeight, entier: t.left >= b[0] && t.right <= b[2] && t.top >= b[1] - 1 && t.bottom <= b[3] + 1,
          touche: autour.filter(e => { const q = R(e); return Math.min(q[2], b[2]) - Math.max(q[0], b[0]) > 0.5 && Math.min(q[3], b[3]) - Math.max(q[1], b[1]) > 0.5; }).map(e => e.id || e.className), dessus: [[0.5, 0.5], [0.08, 0.5], [0.92, 0.5], [0.5, 0.12], [0.5, 0.88]].filter(([x, y]) => { const e = document.elementFromPoint(b[0] + x*(b[2] - b[0]), b[1] + y*(b[3] - b[1])); return !e || !B.contains(e); }).length }; });
      console.log('      ' + ou + JSON.stringify(r)); assert(r.texte === dit[lang] && r.entier, ou + 'texte du bouton : ' + JSON.stringify(r)); assert(r.milieu <= 1, ou + 'le bouton n\'est pas au milieu : ' + JSON.stringify(r)); assert(r.voisins === 3 && r.fois >= 2.3, ou + 'le bouton n\'est pas bien plus gros que ses voisins : ' + JSON.stringify(r)); assert(r.b[2] - r.b[0] >= (w < 500 ? 160 : 300) && r.b[3] - r.b[1] >= 48 && r.police >= 24, ou + 'bouton trop petit : ' + JSON.stringify(r));
      assert(r.dedans && !r.touche.length && !r.dessus, ou + 'quelque chose touche le bouton : ' + JSON.stringify(r));
      await page.locator('#gmoreb').click(); await clickable(page, ['#gmenu > *', '#gmoreb'], ou + 'menu ⋯', 4); await page.locator('#gmoreb').click(); }
    await done(ctx, page); }
});
test('garage, téléphone couché : libellés entiers après un changement d\'aile, un mot sous chaque onglet, boutons à la taille du pouce (5 langues)', async () => {
  for (const [lang, w, h] of [['fr', 844, 390], ['en', 740, 360], ['es', 844, 390], ['it', 932, 430], ['de', 667, 331]]) { const ctx = await newCtx('garage-tel-' + lang, { width: w, height: h }, false, true), page = await ctx.newPage(); await open(page, { lang, mode: 'carve' }); await page.waitForTimeout(400);
    for (let i = 0; i < 4; i++) { await page.evaluate(() => document.getElementById('next').click()); await page.waitForTimeout(120);
      const r = await page.evaluate(() => { const q = e => e.getBoundingClientRect(), bar = q(document.querySelector('.statsbar')); return { coupes: [...document.querySelectorAll('#stats .lab b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), sort: [...document.querySelectorAll('#stats .st')].filter(e => q(e).right > bar.right + 1 || q(e.querySelector('.lab span')).right > bar.right + 1).length, touche: Math.min(...[...document.querySelectorAll('.go > *')].map(q).filter(b => b.height).map(b => b.top)) - bar.bottom }; });
      assert(!r.coupes.length && !r.sort, lang + ' : libellé coupé ' + JSON.stringify(r)); assert(r.touche >= 0, lang + ' : les boutons du bas touchent les chiffres ' + r.touche); }
    const r = await page.evaluate(() => { const q = e => e.getBoundingClientRect(), pris = (id, dy) => { const b = q(document.getElementById(id)), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2 + dy); return !!t && t.id === id; }; const go = [...document.querySelectorAll('.go .main, #duob')].map(q).filter(b => b.height), T = [...document.querySelectorAll('#tabs button')], fleches = ['prev', 'next'].map(i => pris(i, 20) && pris(i, -20)); document.getElementById('gmenu').classList.remove('hide');
      return { go: Math.min(...go.map(b => b.height)), mots: T.map(e => [e.lastChild.textContent, parseFloat(getComputedStyle(e).fontSize), q(e).width > 40 && q(e).height >= 44 && e.scrollWidth <= e.clientWidth]), noms: T.map(b => b.getAttribute('aria-label')), bas: q(T[3]).bottom, fleches }; });
    assert(r.go >= 44, lang + ' : bouton de départ trop petit ' + r.go); assert(r.mots.every(m => m[0] && m[1] >= 11 && m[2]) && r.noms.every(Boolean) && r.bas <= h, lang + ' : onglets ' + JSON.stringify(r)); assert(r.fleches.every(Boolean), lang + ' : flèches difficiles à toucher ' + r.fleches); await done(ctx, page); }
});
test('garage : « l\'Atlas » et non « la Atlas » en français et en italien', async () => {
  for (const [lang, bon, faux] of [['fr', /l'Atlas/, /\bla Atlas/i], ['it', /l'Atlas/, /[lL]a Atlas/]]) { const ctx = await newCtx('elision-' + lang, { width: 1300, height: 760 }), page = await ctx.newPage(); await open(page, { lang, mode: 'carve' });
    await page.evaluate(() => { const q = document.getElementById('q'), o = [...document.querySelectorAll('#wlist option')].map(e => e.value).filter(v => /^KT Foiling Atlas/.test(v)); q.value = o[0]; q.dispatchEvent(new Event('change')); }); await page.waitForTimeout(200); let vu = '';
    for (let i = 0; i < 6; i++) { await page.evaluate(i => document.getElementById(i % 2 ? 'prev' : 'next').click(), i); await page.waitForTimeout(120); vu += ' | ' + await page.evaluate(() => document.getElementById('cmp').textContent + ' ' + document.getElementById('bub').textContent); }
    assert(bon.test(vu) && !faux.test(vu), lang + ' : ' + vu); await done(ctx, page); }
});

/* ---------- les autres pages du simulateur, dans chaque langue ---------- */
/* retour de Paul : « le bras arrière du pumper passe à travers sa cuisse arrière ». Mesuré dans le vrai jeu, pumps au clavier : la main (paume et doigts) contre la peau des cuisses, et sa vitesse */
test('rider : au pump, la main arrière contourne la cuisse par l\'extérieur, sans la traverser ni claquer', async () => {
  const { ctx, page } = await enMer('rider-main-cuisse'); await page.evaluate(PAS30);
  const r = await page.evaluate(() => new Promise(ok => { window.__dockFly(0, -60, 0); const T = window.__THREE, t = window.__dockTest(), R = window.__RID, [, , , aR, , lR] = R.g.children, V = () => new T.Vector3(), w = o => o.getWorldPosition(V()), key = d => dispatchEvent(new KeyboardEvent(d, { key: ' ', code: 'Space', bubbles: true })), O = { jeu: 9, saut: 0, n: 0 }; t.sta = 100; let n = 0, av = null;
    const f = () => { if (n % 17 === 0) { key('keydown'); key('keyup'); } if (n > 50) { R.g.updateMatrixWorld(true); const c = aR.children.find(e => e.isGroup), m = c.children.find(e => e.isGroup), ha = w(m), bout = m.localToWorld(V().set(0, -0.085, 0)), h = w(lR), k = w(lR.children.find(e => e.isGroup)), ax = k.clone().sub(h), L = ax.length(); ax.divideScalar(L);
        for (const [q, rq] of [[ha, 0.030], [bout, 0.022]]) { const u = Math.max(0, Math.min(L, q.clone().sub(h).dot(ax))); O.jeu = Math.min(O.jeu, q.distanceTo(h.clone().addScaledVector(ax, u)) - (0.082 - 0.028*u/L) - rq); }
        const loc = R.p.hR.clone().sub(R.p.pel); if (av) O.saut = Math.max(O.saut, loc.distanceTo(av)); av = loc; O.n++; }
      if (++n < 170) return requestAnimationFrame(f); O.vol = !t.swim; ok(O); }; requestAnimationFrame(f); }));
  console.log('      ' + JSON.stringify(r)); assert(r.vol && r.n > 100, 'pas en vol'); assert(r.jeu > 0.022, 'la main arrière entre dans la cuisse : ' + (r.jeu*100).toFixed(1) + ' cm'); assert(r.saut < 0.18, 'la main claque : ' + (r.saut*100).toFixed(0) + ' cm en une image'); await done(ctx, page);
});
test('rider : au pump et en virage, les mains ne traversent ni les jambes ni le ventre, et le coude ne plie jamais à l\'envers', async () => {
  const ctx = await newCtx('bras', { width: 900, height: 600 }), page = await ctx.newPage(); await page.goto(SITE + '/index.html', { waitUntil: 'load' });
  const r = await page.evaluate(async () => { const T = await import('three'), { makeRider } = await import('/rider3d.js?bras'), R = makeRider(), [torse, , aL, aR, lL, lR] = R.g.children, V = () => new T.Vector3(), w = o => o.getWorldPosition(V());
    const dist = (q, a, b, ra, rb) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, q.clone().sub(a).dot(d) / d.lengthSq())); return q.distanceTo(a.clone().addScaledVector(d, t)) - ra - (rb - ra) * t; }, o = { jambe: 1, ventre: 1, coude: 0, saut: 0 };
    for (const gite of [t => 0, t => 0.9 * Math.sin(t * 1.25)]) { let avant = null; for (let i = 0; i < 300; i++) { R.move(i / 60, gite(i / 60)); R.g.updateMatrixWorld(true); const X = V(), Y = V(), Z = V(), mains = []; torse.matrixWorld.extractBasis(X, Y, Z);
      for (const A of [aL, aR]) { const sh = w(A), c = A.children.find(e => e.isGroup), el = w(c), m = c.children.find(e => e.isGroup), ha = w(m), bout = m.localToWorld(V().set(0, -0.085, 0)); mains.push(ha);
        for (const [q, rq] of [[el.clone().lerp(ha, 0.5), 0.034], [ha, 0.028], [bout, 0.018]]) { for (const L of [lL, lR]) { const g = L.children.find(e => e.isGroup), k = w(g), f = w(g.children.find(e => e.isGroup)); o.jambe = Math.min(o.jambe, dist(q, w(L), k, 0.088, 0.062) - rq, dist(q, k, f, 0.054, 0.038) - rq); }
          const p = q.clone().sub(w(torse)), y = p.dot(Y); if (y > -0.05 && y < 0.42) o.ventre = Math.min(o.ventre, (Math.hypot(p.dot(X) / 0.148, p.dot(Z) / 0.102) - 1) * 0.12 - rq); }
        const u = el.clone().sub(sh).normalize(), v = ha.clone().sub(el).normalize(), pli = Math.acos(Math.min(1, u.dot(v))) * 57.3, dev = v.clone().addScaledVector(u, -u.dot(v)).normalize(), av = Z.clone().negate().applyQuaternion(new T.Quaternion().setFromUnitVectors(Y.clone().negate(), u)); if (Math.acos(Math.max(-1, Math.min(1, dev.dot(av)))) * 57.3 > 105) o.coude = Math.max(o.coude, pli); }
      if (avant && i > 5) mains.forEach((m, k) => o.saut = Math.max(o.saut, m.distanceTo(avant[k]))); avant = mains; } } return o; });
  assert(r.jambe > -0.004 && r.ventre > -0.004, 'main ou avant-bras dans le corps (m) : ' + JSON.stringify(r)); assert(r.coude < 12, 'coude à l\'envers (degrés) : ' + JSON.stringify(r)); assert(r.saut < 0.12, 'main qui saute d\'une image à l\'autre : ' + JSON.stringify(r));
  await done(ctx, page);
});
test('autres pages, Vitesse : le texte sur l\'allongement dit la même chose que le calcul (4 langues)', async () => {
  for (const [f, locale] of [['vitesse', 'fr-FR'], ['en/speed', 'en-GB'], ['es/velocidad', 'es-ES'], ['it/velocita', 'it-IT']]) { const c = await browser.newContext({ locale }); await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort()); const p = await c.newPage(); await p.goto(SITE + '/' + f + '.html'); await p.waitForFunction(() => !!window.vPower, null, { timeout: 15000 });
    const r = await p.evaluate(() => { const V = (b, S, P) => { const w = window.vPower(b, S, 75, 0.02, 1); let a = 3, c = 18; for (let i = 0; i < 40; i++) { const v = (a + c) / 2; w(v) < P ? a = v : c = v; } return a * 3.6; }, AR = (n, S, P) => V(Math.sqrt(n * S), S, P);
      const el = document.querySelector('[data-i18n="vd-ar"]'); return { d800: AR(14, 750, 800) - AR(8, 750, 800), surf: AR(11, 750, 800) - AR(11, 1500, 800), d600: AR(14, 750, 600) - AR(8, 750, 600), txt: el ? el.textContent : '' }; });
    assert(Math.abs(r.d800 - 2.5) < 0.3 && Math.abs(r.surf - 2.5) < 0.4 && Math.abs(r.d600 - 3) < 0.3, f + ' : le calcul ne donne plus les chiffres du texte ' + JSON.stringify(r)); assert(/\+2[.,]5\s?km\/h/.test(r.txt) && /\+3\s?km\/h/.test(r.txt), f + ' : texte pas à jour : ' + r.txt.slice(0, 200)); await c.close(); }
});
test('autres pages : langue du navigateur à la 1re visite, menu qui ne cache pas le titre sur téléphone couché, sections au clavier', async () => {
  for (const [locale, att] of [['fr-FR', 'fr'], ['en-GB', 'en'], ['es-ES', 'es'], ['it-IT', 'it'], ['de-DE', 'en']]) { const c = await browser.newContext({ locale, viewport: { width: 812, height: 375 } }); await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
    for (const f of ['carve', 'vitesse']) { const p = await c.newPage(); await p.goto(SITE + '/' + f + '.html'); await p.waitForFunction(l => document.documentElement.lang === l, att, { timeout: 10000 }).catch(() => { throw new Error(f + ' en ' + locale + ' : langue inattendue'); });
      const m = await p.evaluate(() => [document.querySelector('.topbar').getBoundingClientRect().bottom, document.querySelector('h1').getBoundingClientRect().top]); assert(m[0] <= m[1], f + ' : menu ' + m[0] + ', titre ' + m[1]);
      if (f === 'vitesse' && att === 'fr') { const t = p.locator('.fold > h3, .fold > h2').first(); await t.focus(); await p.keyboard.press('Enter'); assert((await t.getAttribute('aria-expanded')) === 'true' && await p.evaluate(() => !!document.querySelector('.fold.open')), 'Entrée n\'ouvre pas la section'); }
      await p.close(); } await c.close(); }
});
test('autres pages : ailes choisies gardées dans l\'adresse, carte à l\'écran, toutes les langues proposées', async () => {
  const c = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1440, height: 900 } }); await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  for (const f of ['vitesse', 'long-distance', 'carve']) { const p = await c.newPage(); await p.goto(SITE + '/' + f + '.html#atlas-takoon/pump-pro-1150+axis-fireball-1350'); const n = k => p.waitForFunction(k => document.querySelectorAll('#atl-pins thead .pin-n').length === k, k, { timeout: 15000 }).catch(() => { throw new Error(f + ' : ' + k + ' aile(s) attendue(s) dans la comparaison'); });
    await n(2); await p.waitForFunction(() => { const m = document.querySelector('#atl-scroll').getBoundingClientRect(); return m.top > 0 && m.top < innerHeight*0.45; }, null, { timeout: 8000 }).catch(() => { throw new Error(f + ' : la carte n\'est pas à l\'écran'); });
    assert((await p.locator('.topbar .langs a').allTextContents()).join(' ') === 'FR EN ES IT', f + ' : langues absentes du menu');
    await p.locator('.pin-x').first().click(); await n(1); const h = await p.evaluate(() => location.hash); assert(h === '#atlas-takoon/axis-fireball-1350', f + ' : adresse ' + h); await p.close(); }
  await c.close();
  /* téléphone : une marque choisie ne repousse pas la carte hors de l'écran */
  const m = await browser.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 } }); await m.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  for (const f of ['vitesse', 'long-distance', 'carve']) { const p = await m.newPage(); await p.goto(SITE + '/' + f + '.html#atlas-takoon'); await p.waitForFunction(() => { const r = document.querySelector('#atl-scroll').getBoundingClientRect(); return r.top > 0 && r.top < innerHeight*0.6; }, null, { timeout: 8000 }).catch(() => { throw new Error(f + ' : carte hors de l\'écran sur téléphone'); }); await p.close(); }
  await m.close();
});
/* retours de Paul le 28/12 : carte trop allongée sans aile choisie, et l'aile en 3D qui disparaissait dès la deuxième */
test('atlas : même taille de carte avec 0, 1 ou 3 ailes, et chaque aile en 3D dans le tableau', async () => {
  const c = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1600, height: 900 } }); await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  for (const f of ['vitesse', 'long-distance', 'carve']) { const p = await c.newPage(), T = []; for (const h of ['', '/takoon-flow-1200', '/takoon-flare-1400+gong-veloce-dw-xl+takoon-pump-pro-1550']) { await p.goto('about:blank'); await p.goto(SITE + '/' + f + '.html#atlas' + h); const n = h ? h.split('+').length : 0;
      await p.waitForFunction(n => document.querySelectorAll('#atl-pins thead .pin-n').length === n && document.querySelector('.atl-vide'), n, { timeout: 15000 }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const q = document.getElementById('atl-cv').getBoundingClientRect(), gl = !document.documentElement.classList.contains('nogl') && !document.body.classList.contains('nogl'); return { w: Math.round(q.width), ratio: q.width/q.height, gl, vide: !!document.querySelector('.atl-vide').offsetHeight, vues: [...document.querySelectorAll('#atl-pins canvas.w3d')].filter(c => c.clientHeight > 50).length }; });
      assert(r.ratio < 2.2, f + h + ' : carte trop allongée ' + r.ratio.toFixed(2)); assert(r.vide === !n, f + h + ' : invitation'); if (r.gl) assert(r.vues === n, f + h + ' : ' + r.vues + ' vues 3D pour ' + n + ' ailes'); T.push(r.w); }
    assert(Math.max(...T) - Math.min(...T) < 20, f + ' : la carte change de largeur ' + T); await p.close(); }
  await c.close();
});
test('autres pages : lisibles sans JavaScript dans leur langue, description entière sur Google, image de partage présente, rien ne bouge au chargement', async () => {
  const P = [['vitesse', 'fr'], ['long-distance', 'fr'], ['en/speed', 'en'], ['es/principiante', 'es'], ['it/lunga-distanza', 'it'], ['it/carve', 'it']];
  const sans = await browser.newContext({ javaScriptEnabled: false }), avec = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1440, height: 900 } }); for (const c of [sans, avec]) await c.route(/goatcounter|gc\.zgo\.at/, r => r.abort());
  await avec.addInitScript(() => { window.__CLS = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__CLS += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} });
  await Promise.all(P.map(async ([f, l]) => { const p = await sans.newPage(); await p.goto(SITE + '/' + f + '.html', { waitUntil: 'domcontentloaded' });
    const r = { lang: await p.locator('html').getAttribute('lang'), menu: await p.locator('.tb-nav').first().textContent(), d: await p.locator('meta[name=description]').getAttribute('content'), img: await p.locator('meta[property="og:image"]').getAttribute('content') };
    assert(r.lang === l && (l === 'fr' || !/Débuter|Longue distance|Vitesse/.test(r.menu)), f + ' : HTML pas dans sa langue : ' + JSON.stringify(r)); assert(r.d.length <= 160, f + ' : description trop longue (' + r.d.length + ')');
    const g = await fetch(SITE + '/' + r.img.split('/').pop()); assert(g.ok && /jpeg/.test(g.headers.get('content-type')), f + ' : image de partage absente ' + r.img); await p.close(); }));
  if (CHROME) for (const f of ['vitesse', 'debutant', 'long-distance']) { const p = await avec.newPage(); await p.goto(SITE + '/' + f + '.html'); await p.waitForTimeout(1500); const v = await p.evaluate(() => window.__CLS); assert(v < 0.05, f + ' : la page bouge au chargement (' + v.toFixed(3) + ')'); await p.close(); }
  await sans.close(); await avec.close();
});
/* les cartes animées en 3D (cartes3d.js) : tout est déplié, puis chaque scène est amenée à l'écran */
const DEPLIE = () => { document.querySelectorAll('.fold, #freine, #pourquoi, #moteur').forEach(e => e.classList.add('open')); document.querySelectorAll('main details').forEach(e => { e.open = true; }); };
for (const [w, L] of [[390, [['carve', 'fr', 6], ['en/speed', 'en', 9], ['es/larga-distancia', 'es', 9], ['it/principiante', 'it', 2]]], [1280, [['it/carve', 'it', 6], ['vitesse', 'fr', 9], ['en/long-distance', 'en', 9], ['debutant', 'fr', 2]]]]) test('cartes 3D, ' + w + ' px : chaque scène est dessinée, dans la langue de la page, sans texte coupé ni posé sur un autre', async () => {
  const ctx = await newCtx('cartes3d-' + w, { width: w, height: 800 }), page = await ctx.newPage();
  for (const [f, lang, min] of L) { await page.goto(SITE + '/' + f + '.html' + (f.includes('/') ? '' : '?lang=' + lang), { waitUntil: 'load' }); await page.waitForSelector('.f3-h', { state: 'attached', timeout: 20000 }); await page.evaluate(DEPLIE);
    const K = await page.evaluate(() => { window.FIG3.t = 3; return [...document.querySelectorAll('.f3-h')].map((e, i) => { e.dataset.n = i; return e.offsetParent ? [i, e.__f3.key] : null; }).filter(Boolean); }); assert(K.length >= min, f + ' : ' + K.length + ' scènes seulement (' + K.map(k => k[1]) + ')');
    assert(!(await page.locator('canvas.fig-cv').count()), f + ' : un ancien dessin est resté');
    for (const [i, k] of K) { await page.evaluate(([i, t]) => { window.FIG3.t = t; const e = document.querySelector('.f3-h[data-n="' + i + '"] .f3-room').getBoundingClientRect(); scrollBy({ top: e.top + e.height / 2 - innerHeight / 2, behavior: 'instant' }); }, [i, k === 'drive' ? 7 : 3]);   /* « drive » : l'instant où les deux bulles sont les plus grandes */ await page.waitForSelector('.f3-h[data-n="' + i + '"].f3-ok', { timeout: 20000 }).catch(() => { throw new Error(f + ', ' + k + ' : scène jamais dessinée'); });
      const r = await page.evaluate(i => { const h = document.querySelector('.f3-h[data-n="' + i + '"]'), B = h.getBoundingClientRect(), box = h.querySelector(':scope > .f3'), c = box.querySelector('canvas'), q = document.createElement('canvas'); q.width = q.height = 24; const x = q.getContext('2d'); x.drawImage(c, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data, C = new Set(); for (let j = 0; j < d.length; j += 4) C.add((d[j] >> 4) + ',' + (d[j + 1] >> 4) + ',' + (d[j + 2] >> 4));
          const E = [...box.querySelectorAll('.f3-e:not(.off), .f3-pas')].filter(e => e.textContent).map(e => { const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' '), l: b.left - B.left, r: B.right - b.right, b: B.bottom - b.bottom, x0: b.left, x1: b.right, y0: b.top, y1: b.bottom }; });
          const touche = E.flatMap((m, a) => E.slice(a + 1).filter(n => m.x0 < n.x1 - 1 && n.x0 < m.x1 - 1 && m.y0 < n.y1 - 2 && n.y0 < m.y1 - 2).map(n => m.t + ' / ' + n.t)); return { couleurs: C.size, E, touche, titre: (h.querySelector(':scope > .k') || {}).textContent }; }, i);
      assert(r.couleurs > 6, f + ', ' + k + ' : image vide (' + r.couleurs + ' couleurs)'); assert(r.E.length >= 2, f + ', ' + k + ' : légendes absentes'); assert(r.E.every(e => e.l >= -1 && e.r >= -1 && e.b >= -1), f + ', ' + k + ' : légende coupée ' + JSON.stringify(r.E)); assert(!r.touche.length, f + ', ' + k + ' : légendes superposées ' + r.touche.join(' ; ')); assert(!/undefined|NaN/.test(JSON.stringify(r.E)), f + ', ' + k + ' : ' + JSON.stringify(r.E));
      if (k === 'fuse') assert({ fr: /bouge 1,6 fois plus/, en: /moves 1\.6 times more/, es: /se mueve 1,6 veces más/, it: /si muove 1,6 volte di più/ }[lang].test(JSON.stringify(r.E)), f + ' : légende pas dans la langue de la page ' + JSON.stringify(r.E)); }
    assert(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 2, f + ' : la page déborde'); }
  await done(ctx, page);
});
test('cartes 3D : les chiffres des scènes sont ceux que la page calcule, et une ligne touchée se voit sur le foil', async () => {
  const ctx = await newCtx('cartes3d-chiffres', { width: 1280, height: 900 }), page = await ctx.newPage(), num = s => parseFloat(s.replace(/\u2212\s*/, '-').replace(/[\s\u202f\u2009]/g, '').replace(',', '.')), scene = k => page.evaluate(k => { const h = document.querySelector('[data-f3="' + k + '"]'), r = h.querySelector('.f3-room').getBoundingClientRect(); scrollBy({ top: r.top - 90, behavior: 'instant' }); }, k).then(() => page.waitForSelector('[data-f3="' + k + '"].f3-ok', { timeout: 20000 }));
  await page.goto(SITE + '/vitesse.html?lang=fr', { waitUntil: 'load' }); await page.waitForSelector('[data-f3=gains]', { state: 'attached', timeout: 20000 }); await page.evaluate(DEPLIE); await scene('gains'); const n = await page.locator('#o-tornado .sbar').count(); assert(n >= 9, 'il manque des lignes : ' + n); assert(await page.evaluate(() => [...document.querySelectorAll('#o-tornado .lab')].every(e => e.offsetParent && e.scrollWidth <= e.clientWidth + 1)), 'un libellé est coupé ou caché');
  for (const i of [2, 5]) { const L = page.locator('#o-tornado .sbar').nth(i); await L.click(); const [lab, v] = [await L.locator('.lab').innerText(), await L.locator('.v').innerText()]; await page.waitForFunction(([lab, v]) => { const b = document.querySelector('[data-f3=gains] > .f3'), n = s => s.replace(/[^\d.,]/g, '').replace(',', '.'); return b.querySelector('.f3-pas').textContent === lab && Math.abs(n(b.querySelector('.f3-e b').firstChild.data) - n(v)) < 0.06; }, [lab, v], { timeout: 12000 }).catch(() => {}); const r = await page.evaluate(() => { const b = document.querySelector('[data-f3=gains] > .f3'); return { pas: b.querySelector('.f3-pas').textContent, d: b.querySelector('.f3-e b').firstChild.data, vu: [...document.querySelectorAll('#o-tornado .sbar')].findIndex(e => e.classList.contains('vu')) }; });
    assert(r.pas === lab && r.vu === i, 'la scène ne montre pas la ligne touchée : ' + JSON.stringify([lab, r, i])); assert(Math.abs(num(r.d) - num(v)) < 0.06, lab + ' : ' + r.d + ' sur le foil, ' + v + ' dans la liste'); }
  const q = await page.evaluate(() => { const R = window.FIG3.ref; return [R.base - R.aile, R.base - R.s200, R.bp - R.base, R.straps - R.base, R.p2 / R.base]; }); [[7, 0.5], [3.2, 0.15], [1.3, 0.1], [2, 0.15], [1.28, 0.01]].forEach(([v, e], i) => assert(Math.abs(q[i] - v) <= e, 'le texte de la carte ' + i + ' annonce ' + v + ', le calcul donne ' + q[i]));
  await page.goto(SITE + '/long-distance.html?lang=fr', { waitUntil: 'load' }); await page.waitForSelector('[data-f3=choc]', { state: 'attached', timeout: 20000 }); await page.evaluate(DEPLIE); await scene('choc'); await page.waitForTimeout(300);
  const c = await page.evaluate(() => ({ s: [...document.querySelectorAll('[data-f3=choc] .f3-e b')].map(e => e.firstChild.data), p: [1, 2].map(i => document.getElementById('tot' + i).textContent.match(/[\d,.]+/)[0]) })); assert(c.s.join() === c.p.join(), 'frein affiché : ' + JSON.stringify(c)); await done(ctx, page);
});
test('cartes 3D, décollage : une seule vitesse pour les deux ailes, la grande part la première, aux vitesses calculées par la page', async () => {
  for (const [w, f] of [[1280, 'carve'], [390, 'carve']]) { const ctx = await newCtx('cartes-decolle-' + f + w, { width: w, height: 800 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html?lang=fr', { waitUntil: 'load' }); await page.waitForSelector('[data-f3=takeoff]', { state: 'attached', timeout: 20000 });
    const a = t => page.evaluate(t => { window.FIG3.t = t; const h = document.querySelector('[data-f3=takeoff]'), r = h.getBoundingClientRect(); scrollBy({ top: r.top - 70, behavior: 'instant' }); window.FIG3.go(); }, t).then(() => page.waitForSelector('[data-f3=takeoff].f3-ok', { timeout: 20000 })).then(() => page.waitForTimeout(450)).then(() => page.evaluate(() => { const E = [...document.querySelectorAll('[data-f3=takeoff] .f3-e')], q = e => e.innerText.replace(/\s+/g, ' ').trim(), B = E.filter(e => e.classList.contains('bulle')), R = B.map(e => e.getBoundingClientRect()).sort((x, y) => x.left - y.left); return { v: parseFloat(E.map(q).find(t => /^\d+ ?km\/h$/.test(t))), vitesses: E.map(q).filter(t => /^\d+ ?km\/h$/.test(t)).length, B: B.map(q), ecart: R[1].left - R[0].right, vto: window.FIG3.liftoff ? [2220, 1100].map(s => window.FIG3.liftoff(s, 80)) : [10, 14] }; }));
    const avant = await a(1.6), entre = await a(4.4), apres = await a(7), ou = f + ' ' + w + ' : '; assert([avant, entre, apres].every(r => r.vitesses === 1), ou + 'il faut une seule vitesse affichée ' + JSON.stringify(entre)); assert(avant.v < avant.vto[0] && entre.v > entre.vto[0] && entre.v < entre.vto[1] && apres.v > apres.vto[1], ou + 'vitesses ' + [avant.v, entre.v, apres.v] + ' pour des décollages à ' + entre.vto);
    assert(avant.B.every(t => t === 'pas encore assez vite') && entre.B[0] === 'décolle à ' + entre.vto[0] + ' km/h' && entre.B[1] === 'pas encore assez vite' && apres.B[1] === 'décolle à ' + apres.vto[1] + ' km/h', ou + JSON.stringify([avant.B, entre.B, apres.B])); assert([avant, entre, apres].every(r => r.ecart >= 6), ou + 'bulles collées : ' + [avant.ecart, entre.ecart, apres.ecart]); await done(ctx, page); }
});
/* Débuter, les cinq pièces : la pièce choisie se détache et son étiquette avec elle ; la souris posée dessus ne doit ni la perdre ni la faire clignoter */
const PIECES5 = async page => { await page.waitForSelector('.anat3d', { state: 'attached', timeout: 20000 }); await page.evaluate(() => { const r = document.querySelector('.anat3d').getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); }); await page.waitForSelector('.anat3d.ok', { timeout: 20000 }); await page.evaluate(() => { const st = document.querySelector('.anat3d'); window.__suite = []; const lit = () => [...st.querySelectorAll('.p')].findIndex(e => e.classList.contains('on')); let k = lit(); new MutationObserver(() => { const n = lit(); if (n !== k) window.__suite.push(k = n); }).observe(st, { subtree: true, attributes: true, attributeFilter: ['class'] }); }); await page.waitForTimeout(500); };
const cible = (page, i, ou) => page.evaluate(([i, ou]) => { const st = document.querySelector('.anat3d'), r = st.getBoundingClientRect(); if (ou === 'étiquette') { const b = st.querySelectorAll('.p')[i].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; } const l = st.querySelectorAll('line')[i]; return [r.left + +l.getAttribute('x1'), r.top + +l.getAttribute('y1')]; }, [i, ou]);
test('Débuter, les cinq pièces : souris posée sur une pièce ou sur son étiquette, elle reste allumée sans clignoter pendant tout son déplacement', async () => {
  const ctx = await newCtx('cinq-souris', { width: 960, height: 600 }), page = await ctx.newPage(); await page.goto(SITE + '/debutant.html?lang=fr', { waitUntil: 'load' }); await PIECES5(page); const rate = [];
  for (const ou of ['étiquette', 'pièce']) for (let i = 0; i < 5; i++) { await page.mouse.move(4, 300); await page.waitForTimeout(700); const [x, y] = await cible(page, i, ou); await page.evaluate(() => { window.__suite.length = 0; }); await page.mouse.move(x - 3, y); await page.mouse.move(x, y); await page.waitForTimeout(500); await page.mouse.move(x + 1, y + 1); await page.waitForTimeout(900);   /* la main n'est jamais tout à fait immobile */
    const q = await page.evaluate(() => window.__suite); if (q.length !== 1 || (ou === 'étiquette' ? q[0] !== i : q[0] < 0)) rate.push(ou + ' ' + (i + 1) + ' : ' + (q.join(',') || 'jamais allumée')); }
  assert(!rate.length, 'pièces qui clignotent ou ne s\'allument pas : ' + rate.join(' ; ')); const [x, y] = await cible(page, 0, 'étiquette'); await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(500); await page.mouse.move(4, 300); await page.waitForTimeout(300); assert(await page.evaluate(() => !document.querySelector('.anat3d .p.on, .lexr.on')), 'la souris est partie, la pièce devrait s\'éteindre'); await done(ctx, page);
});
test('Débuter, les cinq pièces, téléphone : un appui choisit la pièce et elle le reste, un second la relâche, glisser fait tourner sans rien choisir', async () => {
  const ctx = await newCtx('cinq-doigt', { width: 390, height: 780 }, false, true), page = await ctx.newPage(); await page.goto(SITE + '/debutant.html?lang=fr', { waitUntil: 'load' }); await PIECES5(page); const lit = () => page.evaluate(() => [...document.querySelectorAll('.anat3d .p')].findIndex(e => e.classList.contains('on')));
  for (const i of [3, 0]) { await page.touchscreen.tap(...await cible(page, i, 'étiquette')); await page.waitForTimeout(900); assert(await lit() === i, 'étiquette ' + (i + 1) + ' touchée, allumée : ' + (await lit() + 1)); } const n = await page.evaluate(() => window.__suite.join()); assert(n === '3,0', 'suite des pièces allumées : ' + n);
  await page.touchscreen.tap(...await cible(page, 0, 'étiquette')); await page.waitForTimeout(700); assert(await lit() === -1, 'le second appui relâche la pièce'); await page.touchscreen.tap(...await cible(page, 0, 'pièce')); await page.waitForTimeout(500); assert(await lit() === 0, 'la planche touchée sur le dessin s\'allume');
  await page.evaluate(() => { const c = document.querySelector('.anat3d canvas'), r = c.getBoundingClientRect(), f = (t, x) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: 'touch', pointerId: 9, clientX: r.left + x, clientY: r.top + r.height / 2 })); f('pointerdown', 60); f('pointermove', 160); f('pointerup', 160); }); await page.waitForTimeout(300); assert(await lit() === 0, 'glisser ne change pas la pièce choisie'); await done(ctx, page);
});
/* Débuter, la section du ponton : la profondeur d'abord, puis pourquoi une grande aile */
test('Débuter, ponton : la profondeur est le premier message, en grand, dans les quatre langues, et la section reste courte', async () => {
  const ctx = await newCtx('ponton-textes', { width: 390, height: 780 }), page = await ctx.newPage();
  for (const [f, fond, mat] of [['debutant.html?lang=fr', /profond/i, /mât/], ['en/beginner.html', /deep/i, /mast/], ['es/principiante.html', /profund/i, /mástil/], ['it/principiante.html', /profond/i, /albero/]]) { await page.goto(SITE + '/' + f, { waitUntil: 'load' }); await page.waitForTimeout(400);
    const q = await page.evaluate(() => { const d = document.querySelector('#dock'), E = [...d.children].map(e => e.className), p = d.querySelector('.prof-r'), px = e => parseFloat(getComputedStyle(e).fontSize), c = d.cloneNode(true); c.querySelectorAll('.sc, svg, .ej').forEach(e => e.remove()); return { E, regle: p.innerText, gros: px(p) / px(d.querySelector('.prof-t p:not(.prof-r)')), mots: c.textContent.trim().split(/\s+/).length, plie: [...d.querySelectorAll('details')].every(e => !e.open), liens: [...d.querySelectorAll('a')].map(a => a.getAttribute('href')), deborde: document.documentElement.scrollWidth - innerWidth }; });
    assert(q.E.indexOf('prof') === 2 && fond.test(q.regle) && mat.test(q.regle), f + ' : ' + JSON.stringify(q)); assert(q.gros > 1.8, f + ' : la règle n\'est pas assez grande (' + q.gros + ')'); assert(q.mots < 200 && q.plie, f + ' : ' + q.mots + ' mots'); for (const l of ['HOSYy9AlCl0', 'WSXoRP9TB3U', 'piouz.org', '#secu']) assert(q.liens.some(h => h.includes(l)), f + ' : lien perdu ' + l); assert(q.deborde <= 2, f + ' : la page déborde'); }
  await done(ctx, page);
});
test('Débuter, élan du ponton : la même vitesse pour les deux ailes, la grande décolle à 10 km/h, la petite attend 14 et coule', async () => {
  for (const w of [960, 390]) { const ctx = await newCtx('elan-' + w, { width: w, height: 600 }), page = await ctx.newPage(); await page.goto(SITE + '/en/beginner.html', { waitUntil: 'load' }); await page.waitForSelector('[data-f3=elanP]', { state: 'attached', timeout: 20000 });
    const a = async t => { for (const k of ['elanP', 'elanG']) { await page.evaluate(([t, k]) => { window.FIG3.t = t; const r = document.querySelector('[data-f3=' + k + ']').getBoundingClientRect(); scrollBy({ top: r.top - 70, behavior: 'instant' }); window.FIG3.go(); }, [t, k]); await page.waitForSelector('[data-f3=' + k + '].f3-ok', { timeout: 20000 }); await page.waitForTimeout(500); }
      return page.evaluate(() => { const J = document.querySelector('.elan .ej'), b = J.querySelector('.ej-b').getBoundingClientRect(), part = q => { const e = J.querySelector(q).getBoundingClientRect(); return (e.left + e.width / 2 - b.left) / b.width * 16; }, dit = k => { const e = document.querySelector('[data-f3=' + k + '] .bulle:not(.off)'); return e ? e.innerText.trim() : ''; }; return { v: +J.querySelector('.ej-v b').textContent, barre: J.querySelector('.ej-f').getBoundingClientRect().width / b.width * 16, ga: part('.ga'), pa: part('.pa'), vert: J.classList.contains('a10'), fini: J.classList.contains('fini'), G: dit('elanG'), P: dit('elanP') }; }); };
    const c = await a(1.4), s = await a(2.05), v = await a(4.1), ou = w + ' px : ' + JSON.stringify([c, s, v]); assert(c.v > 0 && c.v < 10 && !c.vert && !c.G && !c.P, 'pendant la course, ' + ou); assert(s.v === 11 && !s.fini, 'juste avant le saut, ' + ou); assert(v.v === 11 && v.vert && v.fini && Math.abs(v.barre - 11) < 0.1 && Math.abs(v.ga - 10) < 0.1 && Math.abs(v.pa - 14) < 0.1, 'la jauge, ' + ou); assert(v.G === 'It carries you!' && v.P === 'Too slow, you sink', 'les bulles, ' + ou); await done(ctx, page); }
});
test('cartes 3D, courses de la page Vitesse : l\'avance en mètres vient de l\'écart de vitesse affiché', async () => {
  const ctx = await newCtx('cartes-course', { width: 1280, height: 900 }), page = await ctx.newPage(); await page.goto(SITE + '/vitesse.html?lang=fr', { waitUntil: 'load' }); await page.waitForSelector('[data-f3=lame]', { state: 'attached', timeout: 20000 }); await page.evaluate(DEPLIE);
  for (const k of ['lame', 'straps', 'sprint', 'poids']) { await page.evaluate(k => { window.FIG3.t = 6.2; scrollBy({ top: document.querySelector('[data-f3=' + k + ']').getBoundingClientRect().top - 80, behavior: 'instant' }); window.FIG3.go(); }, k); await page.waitForSelector('[data-f3=' + k + '].f3-ok', { timeout: 20000 }); await page.waitForTimeout(400);
    const r = await page.evaluate(k => { const n = s => parseFloat(s.replace(',', '.').replace(/[^\d.]/g, '')), E = [...document.querySelectorAll('[data-f3=' + k + '] .f3-e')], b = E.find(e => e.classList.contains('bulle')).innerText, v = E.filter(e => e.querySelector('b')).map(e => n(e.querySelector('b').firstChild.data)); return { v, dv: n(b.match(/\+([\d,.]+) km/)[1]), m: n(b.match(/(\d+) m devant/)[1]) }; }, k); assert(Math.abs(r.v[1] - r.v[0] - r.dv) <= 0.11, k + ' : ' + JSON.stringify(r)); assert(Math.abs(r.dv / 3.6 * 10 - r.m) <= 0.65, k + ' : ' + r.m + ' m annoncés pour +' + r.dv + ' km/h en 10 s'); }
  await done(ctx, page);
});
test('pages, vocabulaire : titres et choix sans tiret long dans les 4 langues, choix traduits, et un vrai bouton pour déplier', async () => {
  const L = { fr: ['carve', 'vitesse', 'long-distance'], en: ['en/carve', 'en/speed', 'en/long-distance'], es: ['es/carve', 'es/velocidad', 'es/larga-distancia'], it: ['it/carve', 'it/velocita', 'it/lunga-distanza'] };
  for (const [l, P] of Object.entries(L)) { const ctx = await newCtx('vocab-' + l, { width: 390, height: 800 }), page = await ctx.newPage(); for (const f of P) { await page.goto(SITE + '/' + f + '.html' + (l === 'fr' ? '?lang=fr' : ''), { waitUntil: 'load' }); await page.waitForTimeout(500);
      const r = await page.evaluate(() => ({ T: [...document.querySelectorAll('main h1, main h2, main h3, main h4, main option, .cards .k')].map(e => e.textContent.trim().replace(/\s+/g, ' ')).filter(t => /—/.test(t)), en: [...document.querySelectorAll('main option')].map(e => e.textContent).filter(t => /cardio session|I pump often|very clean/.test(t)), plus: [...document.querySelectorAll('.fold > :is(h2,h3), #pourquoi .kid > h3, #freine .shock > h3, #moteur > h3, #sim > h3')].filter(e => e.offsetParent).map(e => { const c = getComputedStyle(e, '::after'); return [e.textContent.trim().slice(0, 30), parseFloat(c.width), c.content]; }) }));
      assert(!r.T.length, f + ' : tiret long dans ' + JSON.stringify(r.T.slice(0, 4))); assert(l === 'en' || !r.en.length, f + ' : choix resté en anglais ' + r.en[0]); assert(r.plus.length && r.plus.every(p => p[1] >= 30 && /\+/.test(p[2])), f + ' : bouton pour déplier trop petit ' + JSON.stringify(r.plus)); }
    await done(ctx, page); }
});
test('cartes 3D : sur un appareil lent, la scène se fige au lieu de ramer, et une ligne touchée change encore l\'image', async () => {
  const ctx = await newCtx('cartes-lent', { width: 900, height: 800 }), page = await ctx.newPage(); await page.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => { const a = performance.now(); while (performance.now() - a < 60); f(t); }); });
  await page.goto(SITE + '/vitesse.html?lang=fr', { waitUntil: 'load' }); await page.waitForSelector('[data-f3=gains]', { state: 'attached', timeout: 20000 }); await page.evaluate(DEPLIE); await page.evaluate(() => scrollBy({ top: document.querySelector('[data-f3=gains]').getBoundingClientRect().top - 60, behavior: 'instant' }));
  await page.waitForFunction(() => window.FIG3.lent === 3 && document.querySelector('[data-f3=gains].f3-ok'), null, { timeout: 30000 }).catch(() => { throw new Error('la scène continue de ramer'); }); await page.waitForTimeout(800);
  const im = () => page.evaluate(() => document.querySelector('[data-f3=gains] canvas').toDataURL()), a = await im(); await page.waitForTimeout(900); assert(a === await im(), 'la scène bouge encore'); const L = page.locator('#o-tornado .sbar').nth(4); await L.click(); const lab = await L.locator('.lab').innerText();
  await page.waitForFunction(l => document.querySelector('[data-f3=gains] .f3-pas').textContent === l && parseFloat(document.querySelector('[data-f3=gains] .f3-e b').firstChild.data.replace(/[^\d.,]/g, '').replace(',', '.')) > 0, lab, { timeout: 12000 }).catch(() => { throw new Error('la ligne touchée ne change pas l\'image'); }); await done(ctx, page);
});
test('cartes 3D : sans 3D les dessins d\'origine restent, en mouvement réduit l\'image est fixe, et un changement de langue remet les scènes', async () => {
  const c1 = await newCtx('cartes-sans3d', { width: 900, height: 800 }), p1 = await c1.newPage(); await p1.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; }); await p1.goto(SITE + '/carve.html?lang=fr', { waitUntil: 'load' }); await p1.waitForTimeout(700);
  assert(await p1.locator('canvas.fig-cv').count() === 5 && !(await p1.locator('.f3-h').count()), 'sans 3D, les dessins d\'origine devraient rester'); c1.errors.length = 0; await done(c1, p1);
  const c2 = await browser.newContext({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce', locale: 'fr-FR' }); await c2.route(u => !/^(localhost|127\.0\.0\.1)$/.test(new URL(u).hostname), r => r.abort()); const p2 = await c2.newPage(); await p2.goto(SITE + '/carve.html', { waitUntil: 'load' }); await p2.waitForSelector('[data-f3=span]', { timeout: 20000 }); await p2.locator('[data-f3=span] > .f3-room').first().scrollIntoViewIfNeeded(); await p2.waitForSelector('[data-f3=span].f3-ok', { timeout: 20000 }); await p2.waitForTimeout(500);
  const im = () => p2.evaluate(() => document.querySelector('[data-f3=span] canvas').toDataURL()); const a = await im(); await p2.waitForTimeout(900); assert(a === await im(), 'mouvement réduit : la scène bouge encore'); await c2.close();
  const c3 = await newCtx('cartes-langue', { width: 1000, height: 800 }), p3 = await c3.newPage(); await p3.goto(SITE + '/carve.html?lang=fr', { waitUntil: 'load' }); await p3.waitForSelector('[data-f3=fuse]', { timeout: 20000 }); await p3.evaluate(() => { for (const c of document.querySelectorAll('.cards .card[data-i18n]')) c.innerHTML = '<div class="k">Titre</div><div class="big">phrase</div><p>texte</p>'; document.documentElement.lang = 'en'; }); await p3.waitForFunction(() => document.querySelectorAll('.cards .card.c3 > .f3').length === 6, null, { timeout: 5000 }).catch(() => { throw new Error('scènes perdues après un changement de langue'); });
  await p3.locator('[data-f3=fuse] > .f3-room').first().scrollIntoViewIfNeeded(); await p3.waitForFunction(() => /barely moves/.test(document.querySelector('[data-f3=fuse] .f3').textContent), null, { timeout: 15000 }); await done(c3, p3);
});
for (const [l, pages] of [['fr', ['carve', 'vitesse', 'long-distance', 'debutant', 'formules', 'pump-simulator', 'foilhouse']], ['en', ['en/carve', 'en/speed', 'en/long-distance', 'en/beginner']], ['es', ['es/carve', 'es/velocidad', 'es/larga-distancia', 'es/principiante']], ['it', ['it/carve', 'it/velocita', 'it/lunga-distanza', 'it/principiante']]]) test('autres pages [' + l + '] : aucune erreur, aucun fichier absent, rien d\'« undefined », pas de débordement sur téléphone', async () => {
  const ctx = await newCtx('pages-' + l, { width: 1280, height: 800 }), page = await ctx.newPage(), bad = []; page.on('response', r => { if (r.url().startsWith(SITE) && r.status() >= 400 && !/favicon/.test(r.url())) bad.push(r.status() + ' ' + r.url()); });
  await ctx.route(u => !/^(localhost|127\.0\.0\.1)$/.test(new URL(u).hostname), r => r.fulfill({ status: 200, body: '' }));   /* rien d'extérieur pendant ce test */
  for (const p of pages) { await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(SITE + '/' + p + '.html', { waitUntil: 'load' }); await page.waitForTimeout(500);
    const v = () => page.evaluate(() => ({ txt: document.body.innerText, large: document.documentElement.scrollWidth - innerWidth }));
    const pc = await v(); assert(pc.txt.length > 200, p + ' : page vide'); assert(!/\bundefined\b|\bNaN\b/.test(pc.txt), p + ' : ' + (pc.txt.match(/.{0,50}\b(undefined|NaN)\b.{0,50}/) || [])[0]);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300); const tel = await v();   /* pump-simulator : ancienne page d'origine, pas prévue pour le téléphone */
    if (p !== 'pump-simulator') assert(tel.large <= 2, p + ' : déborde de ' + tel.large + ' px sur téléphone');
    assert(!ctx.errors.length, p + ' : ' + ctx.errors.join(' | ')); assert(!bad.length, p + ' : fichiers absents ' + bad.join(', ')); }
  await done(ctx, page);
});

/* relecture du 29 déc. 2026 : la même question doit recevoir la même réponse d'une page à l'autre */
test('pages, mêmes chiffres : la page Formules donne les exemples que Vitesse calcule, et Vitesse part d\'une seule puissance (4 langues)', async () => {
  const c0 = await newCtx('chiffres-vitesse', { width: 1280, height: 800 }), p0 = await c0.newPage(); let calc = null;
  for (const [l, f] of [['fr', 'vitesse'], ['en', 'en/speed'], ['es', 'es/velocidad'], ['it', 'it/velocita']]) { await p0.goto(SITE + '/' + f + '.html' + (l === 'fr' ? '?lang=fr' : '') + '#atlas', { waitUntil: 'load' }); await p0.waitForFunction(() => !!window.vPower && document.querySelector('[data-va^=pw].on'), null, { timeout: 20000 });
    const r = await p0.evaluate(() => { const moy = (S, stab, straps, P) => { const w = window.vPower(112, S, 75, stab, straps); let a = 1, c = 18; for (let i = 0; i < 40; i++) { const v = (a + c) / 2; w(v) < P ? a = v : c = v; } return 300 / (50 / (a * 0.8) + 250 / a) * 3.6; }, z = moy(1100, 0.020, 1, 790);
      return { reglage: document.getElementById('i-p').value, ecrit: document.getElementById('v-p').textContent.trim(), carte: document.querySelector('[data-va^=pw].on').dataset.va, d: [moy(730, 0.020, 1, 790) - z, moy(1100, 0.052, 1, 790) - z, moy(1100, 0.020, 1.2, 790) - z, moy(1100, 0.020, 1, 890) - z] }; });
    assert(r.reglage === '800' && r.ecrit === '800' && r.carte === 'pw800', f + ' : puissances de départ différentes ' + JSON.stringify(r)); calc = r.d; }
  await done(c0, p0);
  for (const l of ['fr', 'en', 'es', 'it']) { const ctx = await newCtx('chiffres-formules-' + l, { width: 1280, height: 800 }), page = await ctx.newPage(); await page.goto(SITE + '/formules.html?lang=' + l, { waitUntil: 'load' }); await page.waitForFunction(l => document.documentElement.lang === l, l, { timeout: 10000 });
    const dit = await page.evaluate(() => [...document.querySelector('[data-i18n=s4-lay] .ex').textContent.matchAll(/→ ([+\u2212])(\d+[.,]\d) km\/h/g)].map(m => (m[1] === '+' ? 1 : -1) * parseFloat(m[2].replace(',', '.'))));
    assert(dit.length === 4 && dit.every((v, i) => Math.abs(v - calc[i]) < 0.11), 'Formules [' + l + '] dit ' + JSON.stringify(dit) + ', la page Vitesse calcule ' + JSON.stringify(calc.map(v => +v.toFixed(2)))); await done(ctx, page); }
});
test('pages, fiches : la durée de Carve dit « avec vagues », une aile trop trapue le dit au lieu d\'un tiret, et le menu de forme n\'est pas coupé', async () => {
  for (const [f, l, session, trapue] of [['carve', 'fr', /Session avec vagues/, /trapue/], ['en/carve', 'en', /Session with waves/, /stubby/], ['es/carve', 'es', /Sesión con olas/, /rechoncha/], ['it/carve', 'it', /Sessione con onde/, /tozza/], ['vitesse', 'fr', null, /trapue/], ['en/speed', 'en', null, /stubby/]]) { const ctx = await newCtx('fiches-' + f.replace('/', '-'), { width: 1500, height: 900 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html' + (l === 'fr' ? '?lang=fr' : '') + '#atlas/slingshot-ease-1250', { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#atl-pins tbody tr'), null, { timeout: 15000 }); const T = await page.evaluate(() => document.querySelector('#atl-pins').textContent.replace(/\s+/g, ' ')); assert(!session || session.test(T), f + ' : durée sans « avec vagues » : ' + T.slice(0, 300)); assert(trapue.test(T), f + ' : aile trapue sans explication : ' + T.slice(0, 300)); await done(ctx, page); }
  for (const [f, l] of [['long-distance', 'fr'], ['en/long-distance', 'en'], ['es/larga-distancia', 'es'], ['it/lunga-distanza', 'it']]) { const ctx = await newCtx('forme-' + l, { width: 1300, height: 900 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html' + (l === 'fr' ? '?lang=fr' : '') + '#atlas', { waitUntil: 'load' }); await page.waitForSelector('select[data-ld=cp]', { state: 'attached', timeout: 15000 }).catch(() => { throw new Error(f + ' : menu de forme introuvable'); });
    const O = await page.evaluate(() => [...document.querySelectorAll('select[data-ld=cp] option')].map(o => o.textContent)); assert(O.length >= 6 && O.every(o => (o.match(/\(/g) || []).length === (o.match(/\)/g) || []).length && o.length < 60), f + ' : libellé coupé ' + JSON.stringify(O)); await done(ctx, page); }
});

/* menu des marques (demande de Paul, 30 déc. 2026 : la rangée de 21 boutons était trop longue) : un bouton, des pastilles, un panneau avec recherche */
const MENU = page => page.evaluate(() => { const T = e => e.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim(), d = document.querySelector('.bdd-p'), v = e => e.getClientRects().length > 0, r = document.querySelector('.atl-bdd').getBoundingClientRect(); return { bouton: T(document.querySelector('.bdd-b')), etat: document.querySelector('.bdd-b').getAttribute('aria-expanded'), ouvert: d.open, pastilles: [...document.querySelectorAll('.bdd-c button')].map(T), grille: [...d.querySelectorAll('.bdd-g button')].filter(b => !d.open || v(b)).map(b => b.querySelector('span').textContent), choisies: [...d.querySelectorAll('.bdd-g button[aria-pressed=true] span')].map(e => e.textContent), toutes: d.querySelector('.bdd-t').getAttribute('aria-pressed'), rangee: v(document.querySelector('#atl-brands')), hash: location.hash, focus: document.activeElement.className, haut: r.height, deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth, iw: innerWidth }; });
for (const f of ['carve', 'vitesse', 'long-distance']) test('menu des marques, ' + f + ' : clavier, recherche, plusieurs marques, pastilles à retirer, adresse gardée, plein écran', async () => {
  const ctx = await newCtx('menu-marques-' + f, { width: 1400, height: 900 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html?lang=fr#atlas', { waitUntil: 'load' }); await page.waitForSelector('.bdd-b'); const nb = await page.evaluate(() => window.FOIL_WINGS.length);
  let m = await MENU(page); assert(!m.rangee && m.bouton === 'Marques : toutes' && !m.ouvert && m.etat === 'false' && !m.pastilles.length && m.haut < 60, 'au départ : ' + JSON.stringify(m));
  /* la page se recale d'elle-même sur la carte pendant le chargement : on mesure la place de la carte à l'écran, pas le défilement */ const place = () => page.evaluate(() => document.getElementById('atlas').getBoundingClientRect().top); await page.waitForTimeout(1500); const y0 = await place(); await page.focus('.bdd-b'); await page.keyboard.press('Enter'); m = await MENU(page); assert(m.ouvert && m.etat === 'true' && m.grille.length === nb && m.toutes === 'true' && !m.choisies.length && /bdd-q/.test(m.focus), 'panneau ouvert : ' + JSON.stringify(m)); assert(Math.abs(await place() - y0) < 3, 'ouvrir le panneau fait défiler la page');
  /* chaque nom sur une seule ligne, avec sa couleur et son nombre d'ailes */
  const g = await page.evaluate(() => [...document.querySelectorAll('.bdd-g button')].map(b => { const s = b.querySelector('span'), W = window.FOIL_WINGS.find(x => x.k === b.dataset.bk), c = document.createElement('i'); c.style.background = W.c; return { n: s.textContent, coupe: s.scrollWidth > s.clientWidth + 1 || b.offsetHeight > 48, couleur: b.querySelector('i').style.background === c.style.background, nb: +b.querySelector('small').textContent === W.w.length }; })); assert(g.every(x => !x.coupe && x.couleur && x.nb), 'grille : ' + JSON.stringify(g.filter(x => x.coupe || !x.couleur || !x.nb)));
  await page.keyboard.type('takô'); m = await MENU(page); assert(m.grille.join() === 'Takoon', 'recherche « takô » : ' + m.grille); await page.keyboard.press('Enter'); m = await MENU(page); assert(m.ouvert && m.choisies.join() === 'Takoon' && m.hash === '#atlas-takoon' && m.toutes === 'false', 'Entrée choisit la seule marque trouvée : ' + JSON.stringify(m));
  await page.fill('.bdd-q', 'rsx carve'); m = await MENU(page); assert(m.grille.join() === 'Alpine Foil', 'recherche par nom d\'aile : ' + m.grille); await page.fill('.bdd-q', 'zzz'); m = await MENU(page); assert(!m.grille.length && await page.locator('.bdd-0').innerText() === 'Rien à ce nom.', 'recherche sans résultat'); await page.fill('.bdd-q', '');
  await page.focus('.bdd-q'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space'); m = await MENU(page); assert(m.choisies.join() === 'AFS,Takoon' && m.hash === '#atlas-takoon+afs' && await page.evaluate(() => document.activeElement.dataset.bk) === 'afs', 'flèches et espace : ' + JSON.stringify(m));
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.bdd-p').open && document.activeElement.className === 'bdd-b' && document.querySelector('.bdd-b').getAttribute('aria-expanded') === 'false', null, { timeout: 3000 }).catch(() => { throw new Error('Échap ne ferme pas le panneau ou ne rend pas la main au bouton'); }); m = await MENU(page); assert(m.bouton === 'Marques : 2' && m.pastilles.join() === 'AFS×,Takoon×' && m.etat === 'false', 'pastilles : ' + JSON.stringify(m));
  /* l'adresse partagée rouvre le même choix, et la pastille retire sa marque */
  const p2 = await ctx.newPage(); await p2.goto(SITE + '/' + f + '.html?lang=fr' + m.hash, { waitUntil: 'load' }); await p2.waitForFunction(() => document.querySelectorAll('.bdd-c button').length === 2, null, { timeout: 8000 }).catch(() => { throw new Error('l\'adresse ne rouvre pas les deux marques'); }); await p2.close();
  await page.getByRole('button', { name: 'Retirer AFS' }).click(); m = await MENU(page); assert(m.pastilles.join() === 'Takoon×' && m.hash === '#atlas-takoon', 'pastille retirée : ' + JSON.stringify(m));
  /* plein écran : le menu suit, et Échap ferme le panneau avant le plein écran */
  await page.click('#atl-zf'); await page.waitForSelector('.atl-box.full .bdd-b'); await page.click('.bdd-b'); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.bdd-p').open); assert(await page.locator('.atl-box.full').count() === 1, 'Échap a quitté le plein écran avec le panneau'); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.atl-box.full'), null, { timeout: 3000 });
  /* tout réafficher, puis un clic à côté ferme */
  await page.click('.bdd-b'); await page.click('.bdd-t'); m = await MENU(page); assert(m.toutes === 'true' && !m.choisies.length && !m.pastilles.length && m.bouton === 'Marques : toutes' && !/takoon/.test(m.hash), 'toutes : ' + JSON.stringify(m)); await page.mouse.click(1380, 880); assert(!(await MENU(page)).ouvert, 'un clic à côté ne ferme pas le panneau'); await done(ctx, page);
});
for (const [w, h] of [[360, 640], [390, 844], [812, 375]]) test('menu des marques, téléphone ' + w + 'x' + h + ' : feuille du bas, une seule ligne, rien ne dépasse même avec toutes les marques', async () => {
  for (const f of ['carve', 'vitesse', 'long-distance']) { const ctx = await newCtx('menu-marques-tel-' + f + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html?lang=fr#atlas', { waitUntil: 'load' }); await page.waitForSelector('.bdd-b'); await page.click('.bdd-b'); await page.waitForTimeout(100); /* la feuille monte en glissant : on la mesure une fois arrivée, même sur une machine lente */ await page.evaluate(() => Promise.all(document.querySelector('.bdd-p').getAnimations().map(a => a.finished)));
    const r = await page.evaluate(() => { const b = e => document.querySelector(e).getBoundingClientRect(), p = b('.bdd-p'), g = document.querySelector('.bdd-g'); return { bas: Math.round(innerHeight - p.bottom), large: Math.round(document.documentElement.clientWidth - p.width), haut: p.top, ok: b('.bdd-ok').bottom <= innerHeight && b('.bdd-x').top >= 0, doigt: Math.min(...[...document.querySelectorAll('.bdd-p button')].map(e => e.offsetHeight)), defile: g.scrollHeight > g.clientHeight ? getComputedStyle(g).overflowY : 'auto', champ: document.activeElement.className }; });
    assert(r.bas === 0 && r.large === 0 && r.haut >= 0 && r.ok && r.defile === 'auto', f + ' : feuille mal placée ' + JSON.stringify(r)); assert(r.doigt >= 44 || NAV === 'firefox', f + ' : bouton trop petit pour un doigt : ' + r.doigt); assert(!/bdd-q/.test(r.champ) || NAV === 'firefox', f + ' : le clavier du téléphone s\'ouvrirait tout seul');
    for (let i = 0; i < 5; i++) await page.locator('.bdd-g button').nth(i).click(); let m = await MENU(page); assert(m.choisies.length === 5 && m.haut < 60 && m.deborde <= 0 && m.iw === w, f + ' : 5 marques ' + JSON.stringify(m)); assert(/^\+\d$/.test(m.pastilles.at(-1)) || w > 700, f + ' : il manque « +n » : ' + m.pastilles);
    await page.click('.bdd-ok'); m = await MENU(page); assert(!m.ouvert && m.bouton === 'Marques : 5', f + ' : « Voir la carte » ne ferme pas'); const c = await page.evaluate(() => [...document.querySelectorAll('.atl-bdd > button, .bdd-c button')].map(e => e.getBoundingClientRect()).every(r => r.left >= 0 && r.right <= innerWidth)); assert(c, f + ' : une pastille sort de l\'écran');
    if (await page.locator('.bdd-n').count()) { await page.click('.bdd-n'); assert((await MENU(page)).ouvert, f + ' : « +n » n\'ouvre pas le panneau'); } await done(ctx, page); }
});
test('menu des marques et carte du fuselage : les 4 langues, sans mot resté en anglais ni conseil sans explication', async () => {
  const L = { fr: ['carve', 'Marques : toutes', 'Marque ou aile', 'Toutes les marques', 'Voir la carte', 'plus court = ça bouge plus sous tes pieds', 'la même vaguelette pour les deux'], en: ['en/carve', 'Brands: all', 'Brand or wing', 'All brands', 'See the map', 'shorter = it moves more under your feet', 'same ripple for both'], es: ['es/carve', 'Marcas: todas', 'Marca o ala', 'Todas las marcas', 'Ver el mapa', 'más corto = se mueve más bajo tus pies', 'la misma olita para los dos'], it: ['it/carve', 'Marche: tutte', 'Marca o ala', 'Tutte le marche', 'Vedi la mappa', 'più corta = si muove di più sotto i piedi', 'la stessa ondina per tutte e due'] };
  for (const [l, [f, b, q, t, ok, big, eau]] of Object.entries(L)) { const ctx = await newCtx('menu-marques-' + l, { width: 390, height: 844 }, false, true), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html' + (l === 'fr' ? '?lang=fr' : ''), { waitUntil: 'load' }); await page.waitForFunction(b => document.querySelector('.bdd-b') && document.querySelector('.bdd-b').textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() === b, b, { timeout: 8000 }).catch(async () => { throw new Error(l + ' : bouton ' + await page.locator('.bdd-b').innerText()); });
    const r = await page.evaluate(() => ({ q: document.querySelector('.bdd-q').placeholder, t: document.querySelector('.bdd-t').textContent, ok: document.querySelector('.bdd-ok').textContent, c: document.querySelector('.card[data-i18n=vd3]').textContent })); assert(r.q === q && r.t === t && r.ok === ok, l + ' : ' + JSON.stringify(r)); assert(r.c.includes(big) && !/65 cm|nerveu|twitch|nervios|nervos/.test(r.c), l + ' : carte du fuselage : ' + r.c.slice(0, 160));
    /* la scène dit la même chose : (75/60)² = 1,6 fois plus de tangage */
    await page.evaluate(DEPLIE); await page.evaluate(() => { const h = document.querySelector('.card[data-i18n=vd3]'); scrollBy({ top: h.getBoundingClientRect().top - 70, behavior: 'instant' }); }); await page.waitForFunction(() => /60 cm/.test((document.querySelector('.card[data-i18n=vd3] .f3') || {}).textContent || ''), null, { timeout: 20000 }); const s = await page.evaluate(() => { const c = document.querySelector('.card[data-i18n=vd3]'), R = c.getBoundingClientRect(); return { t: c.querySelector('.f3').textContent, dedans: [...c.querySelectorAll('.f3-e')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.left >= R.left - 1 && r.right <= R.right + 1; }) }; }); assert(s.t.includes(eau) && /1[.,]6/.test(s.t) && s.dedans, l + ' : scène ' + JSON.stringify(s)); await done(ctx, page); }
});
/* cinq marques ajoutées le 29 déc. 2026 : une aile de chacune, avec les chiffres du fabricant */
const CINQ = [['Aeromod', '1320 NJ', 115, 1320, '10,0', 'www.aeromod.fr'], ['Lokefoil', 'Bump HA 1112', 110, 1112, '10,9', 'www.lokefoil.com'], ['Foil Attitude', 'Xtra 1700', 125, 1700, '9,2', 'foilattitude.com'], ['Slingshot', 'Flow 1200', 114.9, 1200, '11,0', 'slingshotsports.com'], ['Cabrinha', 'Prestige 1150', 112, 1150, '10,9', 'www.cabrinha.com']];
test('marques, pages : Aeromod, Lokefoil, Foil Attitude, Slingshot et Cabrinha dans Carve, Vitesse et Longue distance, chiffres du fabricant', async () => {
  const M = CINQ, slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  for (const f of ['carve', 'vitesse', 'long-distance']) { const ctx = await newCtx('marques-' + f, { width: 1500, height: 900 }), page = await ctx.newPage(); await page.goto(SITE + '/' + f + '.html#atlas/' + M.map(m => slug(m[0] + ' ' + m[1])).join('+'), { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('#atl-pins thead .pin-n').length === 5, null, { timeout: 15000 }).catch(() => { throw new Error(f + ' : les cinq ailes ne sont pas dans la comparaison'); });
    const r = await page.evaluate(() => { const T = e => e.textContent.replace(/[\s\u202f\u00a0]+/g, ' ').trim(), ligne = n => { const l = [...document.querySelectorAll('#atl-pins tbody tr')].find(r => T(r).startsWith(n)); return l ? [...l.querySelectorAll('td')].map(T) : []; }; return { noms: T(document.querySelector('#atl-pins thead')), marques: [...document.querySelectorAll('#atl-brands button')].map(T), b: ligne('Envergure'), S: ligne('Surface'), ar: ligne('AR'), liens: [...document.querySelectorAll('#atl-pins thead a')].map(a => a.host) }; });
    M.forEach(([n, w, b, S, ar, hote], i) => { assert(r.marques.includes(n), f + ' : ' + n + ' absente des filtres'); assert(r.noms.includes(n + ' ' + w), f + ' : ' + n + ' ' + w + ' absente du tableau'); assert(r.liens[i] === hote, f + ' : lien de ' + n + ' vers ' + r.liens[i]);
      const vu = [r.b, r.S, r.ar].map(l => l.slice(-5)[i]).join(' | '), dit = [String(b).replace('.', ',') + ' cm', String(S).replace(/(\d)(\d{3})$/, '$1 $2') + ' cm²', ar].join(' | '); assert(vu === dit, f + ' : ' + n + ' ' + w + ' affiche ' + vu + ' au lieu de ' + dit); }); await done(ctx, page); }
});
test('marques, garage du jeu : une aile de chacune des cinq marques du 29 décembre, chiffres et listes', async () => {
  const M = CINQ;
  const ctx = await newCtx('marques-jeu', { width: 1200, height: 760 }), page = await ctx.newPage(); await page.goto('about:blank');
  for (const [n, w, b, S] of M) { await open(page, { lang: 'fr', mode: 'carve', wing: n + ' ' + w }); const r = await page.evaluate(() => { const t = id => document.getElementById(id).textContent; return { nom: t('wb') + ' ' + t('wn'), dims: t('dims'), choix: [...document.getElementById('brand').options].map(o => o.textContent.trim()), liste: [...document.querySelectorAll('#wlist option')].map(o => o.value) }; });
    assert(r.nom === n + ' ' + w && r.dims.includes(b + ' cm') && r.dims.includes(S + ' cm²') && r.dims.includes('AR ' + (b*b/S).toFixed(1)), 'garage : ' + n + ' ' + w + ' affiche ' + r.nom + ' ' + r.dims); assert(r.choix.includes(n) && r.liste.includes(n + ' ' + w), 'garage : ' + n + ' absente des listes'); }
  await done(ctx, page);
});
/* 🌊 refonte de la mer : la houle est écrite deux fois (en JS pour jouer, en GLSL pour dessiner) ; on lit la hauteur calculée par la carte graphique et on la compare à celle du jeu */
const hauteurs = (page, P, quand) => page.evaluate(([P, quand]) => { const T = window.__THREE, gl = window.__gl; let sea; window.__scene.traverse(o => { if (!sea && o.material && o.material.uniforms === window.__seaU && /float h\(vec2 p\)/.test(o.material.vertexShader)) sea = o; });
  const v = sea.material.vertexShader, corps = v.slice(0, v.indexOf('void main()')).replace(/varying [^;]+;/g, ''), N = P.length, d = new Float32Array(4*N); P.forEach((q, i) => { d[4*i] = q[0]; d[4*i + 1] = q[1]; }); const tx = new T.DataTexture(d, N, 1, T.RGBAFormat, T.FloatType); tx.needsUpdate = true;
  /* la hauteur en octets : lisible partout, même sans rendu en nombres à virgule */
  const m = new T.ShaderMaterial({ uniforms: { ...sea.material.uniforms, pts: { value: tx } }, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: corps + ' uniform sampler2D pts; void main(){ vec2 q = texelFetch(pts, ivec2(int(gl_FragCoord.x), 0), 0).xy; ' + (/vec3 sq;/.test(corps) ? 'sq = sdQ(q); ' : '') + 'float y = clamp((h(q) + 8.0)/16.0, 0.0, 0.99999), a = floor(y*255.0), b = floor(fract(y*255.0)*255.0); gl_FragColor = vec4(a/255.0, b/255.0, fract(fract(y*255.0)*255.0), 1.0); }' });
  const rt = new T.WebGLRenderTarget(N, 1, { depthBuffer: false }), sc = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), o = new Uint8Array(4*N); q.frustumCulled = false; sc.add(q); const t0 = window.__seaU.t.value, t = quand || t0; window.__seaU.t.value = t; gl.setRenderTarget(rt); gl.render(sc, window.__cam); gl.readRenderTargetPixels(rt, 0, 0, N, 1, o); gl.setRenderTarget(null); window.__seaU.t.value = t0; rt.dispose(); m.dispose(); tx.dispose(); q.geometry.dispose();
  return P.map((p, i) => ({ p, gpu: (o[4*i]/255 + o[4*i + 1]/65025 + o[4*i + 2]/16581375)*16 - 8 - 0.4, jeu: window.__seaH(p[0], p[1], t) })); }, [P, quand]);
/* demande de Paul : rester fluide sur un vieux PC (portable Windows de 4 à 6 ans, puce graphique intégrée) */
const fauxGPU = (nom, attente) => { window.__LIEU = ''; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; const f = C.prototype.getParameter, r = C.prototype.readPixels; C.prototype.getParameter = function (n) { return n === 37446 || n === 7937 ? nom : f.call(this, n); };
  /* carte lente simulée : chaque image attend, en proportion du nombre de pixels calculés */
  if (attente) C.prototype.readPixels = function (...a) { const fin = performance.now() + attente*this.drawingBufferWidth*this.drawingBufferHeight/(innerWidth*innerHeight); r.apply(this, a); while (performance.now() < fin); }; } };
const INTEL = 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', modeste = (ctx, nom, attente) => ctx.addInitScript({ content: '(' + fauxGPU + ')(' + JSON.stringify(nom) + ',' + attente + ')' });
test('PC modeste : reconnu à sa carte graphique, réglages allégés dès le départ', async () => {
  const ctx = await newCtx('modeste', { width: 900, height: 500 }), page = await ctx.newPage(); await modeste(ctx, INTEL, 0); await open(page, { lang: 'fr', mode: 'carve' });
  const r = await page.evaluate(() => { const g = window.__gl, G = window.__GPU; let mer = 0; window.__scene.traverse(o => { if (o.material?.uniforms?.WK && o.material.uniforms.botK) mer = o.geometry.parameters?.widthSegments || mer; });
    const oui = ['ANGLE (Intel, Intel(R) HD Graphics 520 Direct3D11 vs_5_0 ps_5_0)', 'Intel(R) HD Graphics, or similar', 'ANGLE (Intel, Mesa Intel(R) UHD Graphics 630 (CFL GT2), OpenGL 4.6)', 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11 vs_5_0)', 'ANGLE (NVIDIA, NVIDIA GeForce MX150 Direct3D11 vs_5_0)', 'ANGLE (NVIDIA, NVIDIA GeForce GT 1030 Direct3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce 940M Direct3D11)'],
      non = ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'Apple GPU', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Ti Direct3D11)', 'ANGLE (AMD, AMD Radeon RX 6700 XT Direct3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11)', ''];
    return { petit: G.petit, leger: G.leger, ombres: g.shadowMap.enabled, net: g.getPixelRatio(), mer, niveau: window.__QUAL.lvl, oublies: oui.filter(n => !G.modeste(n)), atort: non.filter(n => G.modeste(n)) }; });
  assert(r.petit && r.leger && !r.ombres && r.net <= 1 && r.mer === 200 && r.niveau >= 2, 'réglages pas allégés : ' + JSON.stringify(r)); assert(!r.oublies.length, 'cartes modestes non reconnues : ' + r.oublies.join(' / ')); assert(!r.atort.length, 'bonnes cartes prises pour des modestes : ' + r.atort.join(' / ')); await done(ctx, page);
});
test('PC lent : bon niveau de qualité dès le lever du rideau, puis baisse rapide si le jeu rame en route', async () => {
  for (const [ms, mini] of [[30, 1], [70, 3], [260, 5]]) { const ctx = await newCtx('lent' + ms, { width: 500, height: 300 }), page = await ctx.newPage(); await modeste(ctx, 'Carte de test', ms); await open(page, { lang: 'fr', mode: 'carve' });
    const r = await page.evaluate(() => ({ n: window.__QUAL.lvl, ms: Math.round(window.__QUAL.ms), net: window.__gl.getPixelRatio() })); console.log('      ' + ms + ' ms : ' + JSON.stringify(r)); assert(r.n >= mini, ms + ' ms par image : niveau ' + r.n + ', attendu au moins ' + mini); if (ms > 200) assert(r.net <= 0.65, 'image pas réduite : ' + r.net); await done(ctx, page); }
  const ctx = await newCtx('lent-route', { width: 500, height: 300 }), page = await ctx.newPage(); await modeste(ctx, 'Carte de test', 0); await open(page, { lang: 'fr', mode: 'carve' });
  /* sans carte graphique (GitHub), le jeu ouvre déjà au plus bas et la surveillance s'est arrêtée : on la relance, sans regonfler l'image */
  const av = await page.evaluate(() => { const g = window.__gl, R = g.render.bind(g), Q = window.__QUAL, bas = Q.lvl >= Q.steps.length; document.hasFocus = () => true; Q.lvl = 0; if (bas) Q.veille(); else g.setPixelRatio(1); g.render = (s, c) => { const f = performance.now() + 60; R(s, c); while (performance.now() < f); }; return window.__QUAL.lvl; }); await page.waitForFunction(() => window.__QUAL.lvl >= 3, null, { timeout: 15000 }); assert(av === 0, 'départ'); await done(ctx, page);
});
for (const [spot, petit] of [['', 0], ['carnon', 0], ['', 1]]) test('houle : la vague dessinée est exactement celle du jeu (' + (spot || 'maguelone') + (petit ? ', PC modeste' : '') + ')', async () => {
  const ctx = await newCtx('houle-' + (spot || 'maguelone') + (petit ? '-modeste' : ''), { width: 900, height: 600 }), page = await ctx.newPage(); if (petit) await modeste(ctx, INTEL, 0); await ctx.addInitScript(l => { window.__LIEU = l; }, spot);
  await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  /* toujours la même mer, quel que soit le défi du jour : forte houle, irrégularité à fond, trois instants fixes */
  await page.evaluate(() => { window.__dockHold(true); window.__dockH(3.5); window.__IRR.on = 1; window.__seaU.IR.value = 1; }); await page.waitForTimeout(400); await page.evaluate(() => { window.__dockH(3.5); window.__IRR.on = 1; window.__seaU.IR.value = 1; });
  const P = []; for (let i = 0; i < 60; i++) P.push([-90 + (i*37 % 181), -230 + (i*53 % 190)]); const r = []; for (const t of [1001.3, 1007.9, 1015.2]) r.push(...await hauteurs(page, P, t)); const pire = r.reduce((a, b) => Math.abs(b.gpu - b.jeu) > Math.abs(a.gpu - a.jeu) ? b : a), h = r.map(x => x.jeu);
  console.log('      écart le plus grand ' + (Math.abs(pire.gpu - pire.jeu)*100).toFixed(2) + ' cm, eau de ' + Math.min(...h).toFixed(2) + ' à ' + Math.max(...h).toFixed(2) + ' m');
  assert(Math.max(...h) - Math.min(...h) > 1.5, 'pas de vraie houle à comparer'); assert(Math.abs(pire.gpu - pire.jeu) < 0.02, 'eau dessinée ' + pire.gpu.toFixed(3) + ' m, eau du jeu ' + pire.jeu.toFixed(3) + ' m en ' + pire.p); await done(ctx, page);
});
test('houle : irrégulière au large (des bosses, pas des murs), et la petite vague du début reste régulière', async () => {
  const ctx = await newCtx('houle-bosses', { width: 900, height: 600 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  /* hauteur de crête à creux, tous les 4 m le long d'une ligne, sur un même passage de vague */
  const mesure = on => page.evaluate(on => { window.__dockH(1); window.__IRR.on = on; const H = []; for (let x = -60; x <= 60; x += 4) { let a = 9, b = -9; for (let t = 1000; t < 1006; t += 0.05) { const y = window.__seaH(x, -150, t); a = Math.min(a, y); b = Math.max(b, y); } H.push(b - a); } return { min: Math.min(...H), max: Math.max(...H), moy: H.reduce((a, b) => a + b, 0)/H.length }; }, on);
  const depart = await page.evaluate(() => window.__IRR.on), petite = (await page.evaluate(() => window.__dockH())) <= 1.01; assert(depart > 0.4 || petite, 'la houle du défi est restée régulière');   /* les jours de 0,5 m, elle est lisse exprès */ const plat = await mesure(0), gros = await mesure(1); console.log('      régulière ' + JSON.stringify(plat) + ' · irrégulière ' + JSON.stringify(gros) + ' · au départ ' + depart);
  assert(plat.max/plat.min < 1.6, 'la houle régulière ne l\'est plus'); assert(gros.max/gros.min > 1.5*plat.max/plat.min, 'les vagues ont toutes la même hauteur le long de la crête'); assert(gros.moy > plat.moy*0.7 && gros.moy < plat.moy*1.3, 'la houle irrégulière change la taille moyenne des vagues'); await done(ctx, page);
});
test('mer : le fond se voit près du bord et se devine encore sous le rider au large', async () => {
  const ctx = await newCtx('mer-fond', { width: 640, height: 400 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  /* même image avec et sans le fond : l'écart moyen dit ce que le joueur en voit */
  const r = await page.evaluate(() => { window.__dockHold(true); const g = window.__gl, G = g.getContext(), cam = window.__cam, u = window.__seaU, O = {}; for (const [k, z] of [['large', -110], ['bord', 12]]) { cam.position.set(0, 9, z + 9); cam.up.set(0, 1, 0); cam.lookAt(0, 0, z - 6); cam.updateMatrixWorld(true); u.cam.value.copy(cam.position);
      const w = G.drawingBufferWidth, h = G.drawingBufferHeight >> 1, im = v => { u.botK.value = v; g.render(window.__scene, cam); const x = new Uint8Array(w*h*4); G.readPixels(0, 0, w, h, G.RGBA, G.UNSIGNED_BYTE, x); return x; }, a = im(1), b = im(0); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); O[k] = s/(w*h*3); } u.botK.value = 1; return O; });
  console.log('      le fond change l\'image de ' + r.large.toFixed(1) + ' au large, ' + r.bord.toFixed(1) + ' près du bord (sur 255)'); assert(r.large > 2, 'on ne voit plus du tout le fond au large'); assert(r.large < 25, 'le fond au large couvre la houle'); assert(r.bord > r.large, 'le fond devrait être plus net près du bord'); await done(ctx, page);
});
/* le soleil, le même partout. Avant, on voyait les facettes du dôme à sa place : un carré pâle ou une croix. On lit le ciel et la mer seuls, sans nuages ni décor, mer plate :
   disque rond et plein ; halo sans bosse sur un cercle à 4 degrés ; couleur de l'heure ; à l'horizon, côté soleil, pas de marche entre le ciel et la mer.
   Et de l'éclat : au coucher, un petit disque doré ; partout ailleurs le soleil éblouit, avec un coeur blanc qui fond dans une couronne. L'image est lue en valeurs libres (le soleil dépasse le blanc) : la forme se lit sur la lumière, l'éclat et les couleurs sur ce qu'on voit (255 au plus) */
test('soleil : rond, éclatant et sans facettes sur les 5 spots, halo lisse aux couleurs de l\'heure, mer et ciel raccordés à l\'horizon', async () => {
  const ctx = await newCtx('soleil', { width: 640, height: 400 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' });
  const lire = (tod, petit) => page.evaluate(([tod, petit]) => { window.__dockHold(true); if (tod) window.__dockTod(tod); const T = window.__THREE, g = window.__gl, U = window.__seaU, mers = []; let ciel = null; window.__scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.uniforms) return; if (m.uniforms.cloud) ciel = o; else if (m.uniforms.H === U.H && /vec3 deep = /.test(m.fragmentShader)) mers.push(o); });
    const W = 360, Hh = 240, rt = new T.WebGLRenderTarget(W, Hh, { type: T.FloatType }), sc = new T.Scene(), cam = new T.PerspectiveCamera(20, W/Hh, 0.1, 900), px = new Float32Array(W*Hh*4), d = U.sun.value.clone().normalize(), O = { formule: 0 }, C = ciel.material.uniforms.cloud, c0 = C.value, H0 = U.H.value, r = 57.29578; C.value = 0; U.H.value = 0; U.t.value = 100;
    for (const o of [ciel, ...mers]) { const q = o.geometry.clone(); q.setDrawRange(0, Infinity); const n = new T.Mesh(q, o.material); n.frustumCulled = false; n.position.y = o === ciel ? 2 : mers[0].position.y; sc.add(n); }
    /* le ciel, son reflet et la brume au loin sortent de la même formule */
    const f = m => (m.fragmentShader.match(/vec3 bord\([\s\S]*?vec3 ciel\([^\n]*/) || [''])[0]; O.formule = f(ciel.material) && mers.every(o => f(o.material) === f(ciel.material)) ? 1 : 0;
    const img = (x, y, z, fov) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(0, 2, 0); cam.lookAt(100*x, 2 + 100*y, 100*z); cam.updateMatrixWorld(true); U.cam.value.copy(cam.position); g.setRenderTarget(rt); g.clear(); g.render(sc, cam); g.readRenderTargetPixels(rt, 0, 0, W, Hh, px); for (let i = 0; i < px.length; i++) px[i] *= 255; g.setRenderTarget(null); }, vu = v => Math.min(255, Math.max(0, v)), lit = (x0, x1, y0, y1, f = vu) => { const m = [0, 0, 0]; let n = 0; for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) { for (let c = 0; c < 3; c++) m[c] += f(px[4*(y*W + x) + c]); n++; } return m.map(v => v/n); };
    /* le disque : tout ce qui a plus de lumière que la moitié du chemin entre son centre et le ciel juste autour. plein : part de sa boîte qui est claire (un rond plein 0,785, un anneau bien moins). bord : couleur vue au bord du petit disque, ou dans la couronne du grand */
    const B = v => v, V0 = petit ? vu : B, F12 = Hh/2/Math.tan(6/r), rond = (deg, l = 1, f = vu) => { const m = [0, 0, 0], R = F12*Math.tan(deg/r); for (let i = 0; i < 48; i++) { const w = 6.2831853*i/48, v = lit(W/2 + R*Math.cos(w) - l, W/2 + R*Math.cos(w) + l, Hh/2 + R*Math.sin(w) - l, Hh/2 + R*Math.sin(w) + l, f); v.forEach((q, k) => { m[k] += q/48; }); } return m; }, som = c => c[0] + c[1] + c[2], [aBord, aCiel, aDans, aHors] = petit ? [1.1, 2.6, 1, 1.65] : [3.2, 5.5, 2.2, 3.1];
    img(d.x, d.y, d.z, 12); { const cen = lit(W/2 - 2, W/2 + 2, Hh/2 - 2, Hh/2 + 2, V0), se = (som(cen) + som(rond(aCiel, 1, V0)))/2; let x0 = W, x1 = -1, y0 = Hh, y1 = -1, n = 0; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = 4*(y*W + x); if (V0(px[i]) + V0(px[i + 1]) + V0(px[i + 2]) >= se) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } const deg = n => +(2*Math.atan(n/Hh*Math.tan(6/r))*r).toFixed(2); O.disque = x1 < 0 ? [0, 0] : [deg(x1 - x0 + 1), deg(y1 - y0 + 1)]; O.centre = x1 < 0 ? 99 : +Math.hypot((x0 + x1 + 1 - W)/2, (y0 + y1 + 1 - Hh)/2).toFixed(1); O.plein = x1 < 0 ? 0 : +(n/(x1 - x0 + 1)/(y1 - y0 + 1)).toFixed(3); O.coeur = cen.map(v => Math.round(vu(v))); O.bord = rond(aBord).map(Math.round);
      /* l'éclat, comme on le voit (1 degré = 12 points en 1280x720) : part du coeur, jusqu'à 1,66 degré (20 points), qui est tout à fait blanche ; clarté entre 10 et 40 points ; clarté à 3,2 puis 5,5 degrés : la couronne */
      let bl = 0, nb = 0, cl = 0, nc = 0; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const a = Math.atan(Math.hypot(x + 0.5 - W/2, y + 0.5 - Hh/2)/F12)*r, i = 4*(y*W + x); if (a <= 1.66) { nb++; if (Math.min(px[i], px[i + 1], px[i + 2]) >= 250) bl++; } if (a >= 0.83 && a <= 3.31) { nc++; cl += (vu(px[i]) + vu(px[i + 1]) + vu(px[i + 2]))/3; } } O.blanc = +(bl/nb).toFixed(2); O.clarte = +(cl/nc).toFixed(1); O.couronne = [3.2, 5.5].map(a => +(som(rond(a))/3).toFixed(1)); }
    /* les nuages passent devant, à 28 instants : [marche au bord du disque, rouge, rouge moins bleu, lumière au centre] */
    C.value = 1; { const tc = ciel.material.uniforms.t, t0 = tc.value; O.nuages = []; for (let i = 0; i < 28; i++) { tc.value = 90*i; img(d.x, d.y, d.z, 12); const a = rond(aDans, 1), b = rond(aHors, 1); O.nuages.push([Math.round((som(a) - som(b))/3), Math.round(a[0]), Math.round(a[0] - a[2]), Math.round(som(lit(W/2 - 2, W/2 + 2, Hh/2 - 2, Hh/2 + 2, B))/3)]); } tc.value = t0; C.value = 0; }
    img(d.x, d.y, d.z, 26); { const F = Hh/2/Math.tan(13/r), R = F*Math.tan(4/r), N = 48, V = [], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0]; for (let i = 0; i < N; i++) { const w = 6.2831853*i/N, X = W/2 + R*Math.cos(w), Y = Hh/2 + R*Math.sin(w), v = lit(X - 1, X + 1, Y - 1, Y + 1, B); V.push(v); v.forEach((q, k) => { a[k] += q/N; b[k] += 2*q*Math.cos(w)/N; c[k] += 2*q*Math.sin(w)/N; }); }
      O.bosse = +Math.max(...V.map((v, i) => Math.max(...v.map((q, k) => Math.abs(q - a[k] - b[k]*Math.cos(6.2831853*i/N) - c[k]*Math.sin(6.2831853*i/N)))))).toFixed(1); O.halo = a.map(v => Math.round(vu(v))); const e = F*Math.tan(11/r); O.loin = lit(W/2 - 2, W/2 + 2, Hh/2 + e - 2, Hh/2 + e + 2).map(Math.round); }
    const h = Math.hypot(d.x, d.z), marche = az => { const co = Math.cos(az/r), si = Math.sin(az/r); img((d.x*co - d.z*si)/h, 0, (d.x*si + d.z*co)/h, 6); const p = Hh/6, u = lit(W/4, 3*W/4, Hh/2 + 0.1*p, Hh/2 + 0.35*p), v = lit(W/4, 3*W/4, Hh/2 - 0.6*p, Hh/2 - 0.45*p); return Math.round(Math.max(...u.map((q, k) => Math.abs(q - v[k])))); }; O.marche = [0, 15, -15, 180].map(marche);
    C.value = c0; U.H.value = H0; window.__dockHold(false); return O; }, [tod, petit]);
  const L = {}; for (const k of ['coucher', 'matin', 'midi']) L[k] = await lire(k, k === 'coucher'); await page.evaluate(() => window.__dockTod('midi')); for (const k of ['carnon', 'aix', 'annecy', 'kuhlungsborn']) { await page.evaluate(k => { window.__spotSet(k); }, k); await page.waitForFunction(k => window.__spot() && window.__spot().name === k, k, { timeout: 40000 }); L[k] = await lire(); }
  for (const [k, v] of Object.entries(L)) console.log('      ' + k + ' ' + JSON.stringify(v)); const moy = c => (c[0] + c[1] + c[2])/3, teinte = { coucher: [85, 130], matin: [-2, 50], midi: [-60, 0], carnon: [55, 110], aix: [-60, 0], annecy: [-60, 0], kuhlungsborn: [-40, 5] }; /* rouge moins bleu : doré le soir, blanc à peine crème le matin, jamais doré à midi */
  const bords = { coucher: [45, 130], matin: [-2, 30], midi: [-5, 12], carnon: [40, 90], aix: [-5, 12], annecy: [-5, 12], kuhlungsborn: [-5, 12] };
  for (const [k, v] of Object.entries(L)) { const petit = k === 'coucher', [l, h] = v.disque, t = v.halo[0] - v.halo[2], [d0, d1] = petit ? [2, 3.4] : [4.4, 5.6]; assert(v.formule, k + ' : le ciel et la mer n\'ont plus la même formule');
    /* l'éclat : planchers un peu sous l'image validée. Le matin, toute la couronne est blanche ; ailleurs elle redescend doucement vers le ciel, sinon le disque a l'air collé */
    const [blanc, clarte, cour] = { coucher: [0, 212, 205], matin: [0.98, 250, 250], carnon: [0.98, 240, 225] }[k] || [0.98, 248, 245]; assert(v.blanc >= blanc && Math.min(...v.coeur) >= (petit ? 228 : 254), k + ' : le coeur du soleil est terne : ' + JSON.stringify([v.blanc, v.coeur])); assert(v.clarte >= clarte && v.couronne[0] >= cour && v.couronne[1] >= ({ matin: 249, coucher: 200 }[k] || 205), k + ' : la couronne du soleil est terne : ' + JSON.stringify([v.clarte, v.couronne])); if (!/coucher|matin/.test(k)) assert(v.couronne[0] - v.couronne[1] >= 12, k + ' : le soleil a l\'air collé, sans couronne qui fond dans le ciel : ' + JSON.stringify(v.couronne));
    assert(l > d0 && l < d1 && h > d0 && h < d1 && Math.abs(l/h - 1) < 0.08 && v.centre <= 2, k + ' : le soleil devrait être un disque rond de ' + d0 + ' à ' + d1 + ' degrés : ' + JSON.stringify(v)); assert(v.plein > 0.72 && v.plein < 0.86, k + ' : le soleil n\'est pas un rond plein : ' + v.plein);
    assert(moy(v.coeur) - moy(v.loin) >= 12, k + ' : le soleil ne se détache pas du ciel : ' + JSON.stringify([v.coeur, v.loin])); const tb = v.bord[0] - v.bord[2], [t0, t1] = bords[k]; assert(tb >= t0 && tb <= t1, k + ' : le bord du soleil n\'a pas la couleur de son heure : ' + JSON.stringify(v.bord));
    const gris = v.nuages.filter(([m, R, c]) => m >= 9 && (R < 248 || c < (petit ? -2 : -6))); assert(!gris.length, k + ' : derrière un nuage, le soleil est une pastille terne à bord net : ' + JSON.stringify(gris)); assert(v.bosse <= 2.5, k + ' : le halo a des bords, on voit les facettes du ciel : ' + v.bosse);
    assert(t >= teinte[k][0] && t <= teinte[k][1] && v.halo[1] - v.halo[2] >= ({ coucher: 70, carnon: 50 }[k] || -99), k + ' : le halo n\'a pas la couleur de son heure (jaune d\'or au coucher et à Carnon) : ' + JSON.stringify(v.halo)); assert(moy(v.halo) > moy(v.loin) + 2 && moy(v.halo) > 205, k + ' : le halo est terne, un voile gris au lieu de lumière : ' + JSON.stringify([v.halo, v.loin]));
    /* sur les lacs, les montagnes cachent l'horizon : l'eau reflète leur pied, pas le ciel */
    if (!/aix|annecy/.test(k)) assert(Math.max(...v.marche.slice(0, 3)) <= 22, k + ' : marche entre le ciel et la mer, côté soleil : ' + JSON.stringify(v.marche)); }
  for (const [k, v] of Object.entries(L)) if (k !== 'coucher') assert(v.nuages.some(n => n[3] < 420) && v.nuages.some(n => n[3] > 900), k + ' : le soleil devrait tantôt se cacher derrière un nuage, tantôt en sortir : ' + JSON.stringify(v.nuages.map(n => n[3])));
  await done(ctx, page);
});
/* vague à contre-jour : on dessine la même mer avec et sans la lumière qui traverse la crête, au même instant et à la même place. Sans carte graphique la mer est simplifiée : l'effet y est plus léger (9 niveaux au lieu de 16) */
test('vagues à contre-jour : les crêtes s\'allument face au soleil bas, rien dos au soleil, presque rien à midi', async () => {
  const ctx = await newCtx('contre-jour', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  const mesure = (tods, X, Z) => page.evaluate(([tods, X, Z]) => { window.__dockHold(true); const T = window.__THREE, g = window.__gl, U = window.__seaU, ligne = /deep \+= T0\*lin\(gw\)[^;]*;/; const mers = []; /* la mer est en deux morceaux : le tour et le centre */ window.__scene.traverse(o => { if (o.isMesh && ligne.test(o.material.fragmentShader || '')) mers.push(o); }); const mer = mers[0]; if (!mer) return { err: 'la mer n\'a pas de lumière à contre-jour' };
    const sans = mer.material.clone(); sans.uniforms = mer.material.uniforms; sans.fragmentShader = mer.material.fragmentShader.replace(ligne, ''); const W = 240, Hh = 135, rt = new T.WebGLRenderTarget(W, Hh), sc = new T.Scene(), cam = new T.PerspectiveCamera(42, W/Hh, 0.1, 900), O = {}, geos = mers.map(o => { const q = o.geometry.clone(); q.setDrawRange(0, Infinity); return q; });
    const img = (mat, s) => { sc.clear(); for (const q of geos) { const o = new T.Mesh(q, mat); o.frustumCulled = false; o.position.set(2*Math.round(X/2), mer.position.y, 2*Math.round(Z/2)); sc.add(o); } const d = new T.Vector3(U.sun.value.x, 0, U.sun.value.z).normalize().multiplyScalar(s); cam.position.set(X, 1.4, Z); cam.lookAt(X + 40*d.x, 0.2, Z + 40*d.z); cam.updateMatrixWorld(true); U.cam.value.copy(cam.position); g.setRenderTarget(rt); g.setClearColor(0, 1); g.clear(); g.render(sc, cam); const p = new Uint8Array(W*Hh*4); g.readRenderTargetPixels(rt, 0, 0, W, Hh, p); g.setRenderTarget(null); return p; };
    for (const k of tods) { window.__dockTod(k); U.t.value = 100; U.H.value = 1.75; O[k] = [1, -1].map(s => { const a = img(mer.material, s), b = img(sans, s); let n = 0, max = 0, noir = 0; for (let i = 0; i < a.length; i += 4) { const e = a[i + 1] - b[i + 1]; if (e >= 6) n++; max = Math.max(max, e); if (a[i] + a[i + 1] + a[i + 2] > 30) noir++; } return { part: +(100*n/(W*Hh)).toFixed(2), max, vu: +(100*noir/(W*Hh)).toFixed(0) }; }); }
    window.__dockHold(false); return O; }, [tods, X, Z]);
  const r = await mesure(['coucher', 'matin', 'midi'], 0, -45); await page.evaluate(() => window.__dockTod('midi')); await choisirCarnon(page); /* la mer de Carnon a son propre programme : on mesure la vraie, au large des digues, dans sa lumière */ const c = await mesure(['soir'], 0, -130);
  console.log('      ' + JSON.stringify({ ...r, carnon: c })); assert(!r.err && !c.err, r.err || 'Carnon : ' + c.err); for (const [k, v] of [['coucher', r.coucher], ['matin', r.matin], ['Carnon', c.soir]]) { assert(v[0].vu > 30, k + ' : la mer n\'est pas dessinée : ' + JSON.stringify(v)); assert(v[0].part > 0.5 && v[0].max >= 6, k + ' : les crêtes ne s\'allument pas face au soleil : ' + JSON.stringify(v)); assert(v[0].max <= 40 && v[0].part < 30, k + ' : les crêtes s\'allument beaucoup trop : ' + JSON.stringify(v)); assert(v[1].max <= 3, k + ' : la lumière traverse la vague même dos au soleil : ' + JSON.stringify(v)); }
  assert(r.midi[0].max <= 5, 'à midi la mer devrait rester la même : ' + JSON.stringify(r.midi)); await done(ctx, page);
});
test('flou de vitesse : rien sous 25 km/h, les bords filent au-dessus, le rider reste net', async () => {
  const ctx = await newCtx('flou', { width: 640, height: 400 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  /* même image avec et sans l'effet, en vol, la partie arrêtée : seul le flou peut changer quelque chose */
  const r = await page.evaluate(() => { window.__dockHold(true); const F = window.__FLOU, g = window.__gl, G = g.getContext(), cam = window.__cam, t = window.__dockTest(), Q = window.__QUAL, lvl = Q.lvl; t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, -110, 0); t.manual = true; t.pumpUp = null; Q.lvl = 0; const P = window.__dockFoil().position; cam.position.set(P.x, 2.6, P.z + 5.5); cam.up.set(0, 1, 0); cam.lookAt(P.x, 0.9, P.z - 1.6); cam.updateMatrixWorld(true); window.__seaU.cam.value.copy(cam.position);
    const w = G.drawingBufferWidth, h = G.drawingBufferHeight, im = v => { g.render(window.__scene, cam); F.k = 0; t.v = v/3.6; F.tick(9); const k = F.k, x = new Uint8Array(w*h*4); G.readPixels(0, 0, w, h, G.RGBA, G.UNSIGNED_BYTE, x); return { k, x }; }, ecart = (a, b, x0, x1, y0, y1) => { let s = 0, n = 0; for (let y = Math.floor(y0*h); y < y1*h; y++) for (let x = Math.floor(x0*w); x < x1*w; x++) for (let c = 0; c < 3; c++) { s += Math.abs(a.x[4*(y*w + x) + c] - b.x[4*(y*w + x) + c]); n++; } return s/n; };
    const a = im(24), b = im(24.9), c = im(27), d = im(36), O = { k: [a.k, b.k, c.k, d.k], calme: ecart(a, b, 0, 1, 0, 1), rider: ecart(a, d, 0.46, 0.54, 0.35, 0.65), bords: ecart(a, d, 0, 0.18, 0, 0.35), un: ecart(a, c, 0, 0.18, 0, 0.35), gl: G.getError() };
    /* en nage, à la fin ou sur un appareil à la peine : plus rien */
    t.v = 10; F.k = 0; t.swim = {}; F.tick(9); O.nage = F.k; t.swim = null; Q.lvl = 3; F.tick(9); O.peine = F.k; Q.lvl = lvl; return O; });
  console.log('      ' + JSON.stringify(r)); assert(r.k[0] === 0 && r.k[1] === 0 && r.calme === 0, 'du flou sous 25 km/h'); assert(r.k[2] > 0.3 && r.k[3] > 0.9, 'le flou ne monte pas avec la vitesse : ' + r.k); assert(r.rider < 0.01, 'le rider devient flou'); assert(r.bords > 1 && r.un > 0.3, 'les bords ne filent pas'); assert(!r.gl, 'erreur de la carte graphique ' + r.gl); assert(r.nage === 0 && r.peine === 0, 'le flou reste en nage ou sur un appareil à la peine'); await done(ctx, page);
});
test('flou de vitesse : absent avec « réduire les animations »', async () => {
  const ctx = await newCtx('flou-rm', { width: 640, height: 400 }), page = await ctx.newPage(); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, { lang: 'fr', mode: 'carve' }); const r = await page.evaluate(() => ({ on: window.__FLOU.on, rm: matchMedia('(prefers-reduced-motion: reduce)').matches })); assert(r.rm, 'le réglage n\'est pas simulé'); assert(!r.on, 'le flou ignore « réduire les animations »'); await done(ctx, page);
});
test('« la vague te pousse » : au-dessus de la tête du rider, et effacé dès que la vitesse baisse', async () => {
  const ctx = await newCtx('pousse', { width: 960, height: 600 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  const r = await page.evaluate(() => { window.__dockHold(true); window.__gl.render = () => {}; const t = window.__dockTest(); t.swim = t.crashA = null; window.__dockFly(0, -210, Math.PI); let vu = 0, menteur = 0, bas = 0, haut = 0, max = 0; const tete = [], g = document.getElementById('good');
    for (let i = 0; i < 2400 && !t.done; i++) { if (t.swim || t.crashA || t.z > -70) { t.swim = t.crashA = null; window.__dockFly(0, -210, Math.PI); } window.__dockStep(1, 16.7); t.sta = 100; max = Math.max(max, t.goodT || 0); const on = g.classList.contains('on'); if (on) { vu++; const q = g.getBoundingClientRect(), p = window.__RID.head.getWorldPosition(new window.__THREE.Vector3()); p.y += 0.2; window.__cam.updateMatrixWorld(true); p.project(window.__cam); bas = Math.max(bas, q.bottom); tete.push((1 - p.y)/2*innerHeight - q.bottom); } menteur = on && (t.accS || 0) < -0.05 ? menteur + 1 : 0; haut = Math.max(haut, menteur); }
    tete.sort((a, b) => a - b); return { vu, haut, bas, marge: tete[tete.length >> 1], pire: tete[0], max }; });
  console.log('      ' + JSON.stringify(r)); assert(r.vu > 20, 'le message ne s\'est jamais affiché'); assert(r.haut <= 20, '« la vague te pousse » affiché ' + r.haut + ' images de suite alors qu\'on ralentit'); assert(r.marge > 10, 'le message couvre la tête : ' + JSON.stringify(r)); await done(ctx, page);
});
/* retour de Paul : « améliorer cette aide ». Ce qui est écrit, la flèche et le rider du dessin disent la même chose que la physique, dans les deux sens */
test('aide de vague : texte, flèche et sens du rider d\'accord avec la poussée réelle', async () => {
  const ctx = await newCtx('aide', { width: 960, height: 600 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  for (const [nom, cap] of [['vers la plage', Math.PI], ['vers le large', 0]]) { const r = await page.evaluate(h => { window.__dockHold(true); window.__gl.render = () => {}; const $ = i => document.getElementById(i), t = window.__dockTest(), pose = () => { t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, h ? -210 : -80, h); t.manual = true; t.pumpUp = null; }, O = { n: 0, faux: 0, sens: 0, fleche: 0, change: 0, mots: {}, haut: new Set() }; pose(); $('nfs').classList.remove('hide'); let av = '', att = 0;
      for (let i = 0; i < 1500 && !t.done; i++) { if (t.swim || t.crashA || t.z > -60 || t.z < -230) { pose(); att = 40; } window.__dockStep(1, 16.7); t.sta = 100; t.v = Math.max(t.v, t.vl*1.1); if (att-- > 0) continue; O.n++; const c = $('wlab').classList, d = c.contains('up') ? 1 : c.contains('dn') ? -1 : 0, m = $('wl1').textContent + ' / ' + $('wl2').textContent, f = $('warr').getAttribute('d') || '', s = +(/scale\((-?\d)/.exec($('wtoi').getAttribute('transform')) || [])[1];
        O.mots[m] = (O.mots[m] || 0) + 1; if (d*t.swS < -0.25) O.faux++; if (s !== (h ? 1 : -1)) O.sens++; if (f && d*t.swS <= 0) O.fleche++; if (m !== av) O.change++; av = m; if (i % 50 === 0) O.haut.add(Math.round($('nfswave').getBoundingClientRect().height)); } O.haut = [...O.haut]; return O; }, cap);
    console.log('      ' + nom + ' ' + JSON.stringify(r)); const M = Object.keys(r.mots).join('|'); assert(r.n > 700, 'pas assez d\'images'); assert(r.faux < r.n*0.04, 'le texte contredit la vague ' + r.faux + ' images sur ' + r.n); assert(!r.sens, 'le petit rider va à l\'envers'); assert(r.fleche < r.n*0.02, 'la flèche contredit la vague'); assert(r.haut.length === 1, 'le panneau change de taille : ' + r.haut); assert(r.change < r.n/60*1.3, 'le texte clignote : ' + r.change + ' changements en ' + Math.round(r.n/60) + ' s');
    assert(/POUSSE/.test(M) && /FREINE/.test(M), 'il manque des cas : ' + M); assert(cap ? /reste là/.test(M) && !/monte/.test(M) : /laisse filer/.test(M) && /monte/.test(M), 'conseils inattendus : ' + M); } await done(ctx, page);
});
test('aide de vague : aucun texte coupé, sur ordinateur et téléphone, dans les 5 langues', async () => {
  for (const [w, h, tel] of [[1300, 780, 0], [844, 390, 1], [568, 320, 1]]) { const ctx = await newCtx('aide-txt' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
    const r = await page.evaluate(() => { const $ = i => document.getElementById(i), B = [], D = Object.fromEntries(['fr', 'en', 'es', 'it', 'de'].map(l => [l, window.DOCK_I18N_EXTRA[l].aide])); $('nfs').classList.remove('hide'); document.body.classList.add('playing'); const max = $('nfswave').clientWidth - 12; for (const l in D) for (const k in D[l]) { const e = $(/^(up|dn|ok)$/.test(k) ? 'wl1' : 'wl2'); if (k === 'set') continue; e.textContent = D[l][k]; const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect().width / ($('nfswave').getBoundingClientRect().width / $('nfswave').offsetWidth); if (q > max) B.push(l + ' ' + k + ' ' + Math.round(q) + '/' + max); } return { B, n: Object.keys(D).length }; });
    assert(r.n === 5 && !r.B.length, w + ' : texte trop long : ' + r.B.join(', ')); await done(ctx, page); }
});
/* retour de Paul : « une simple combinaison plutôt que le short + legging » */
/* ---------- 🎣 le pêcheur ---------- mains : distance des sommets de chaque main fermée à l'axe de la canne, là où elle la tient */
const mainsPecheur = (page, k) => page.evaluate(k => { const T = window.__THREE, P = window.__PECHEUR(), m = P.FSH.skin, g = m.geometry, si = g.attributes.skinIndex, v = new T.Vector3(), R = []; for (const t of [0, 0.4, 1.1, 2.3, 5]) { P.pose(t, k); P.fisher.updateMatrixWorld(true); m.skeleton.update(); const inv = new T.Matrix4().copy(P.canne.matrixWorld).invert();
  for (const os of [4, 7]) { let pres = 9, n = 0, x = 0, z = 0, y0 = 9, y1 = -9; for (let i = 0; i < si.count; i++) { if (si.getX(i) !== os || g.attributes.skinWeight.getX(i) < 0.99) continue; m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); const d = Math.hypot(v.x, v.z); if (d < 0.034) { n++; x += v.x/d; z += v.z/d; y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } pres = Math.min(pres, d); } R.push([pres, n, Math.hypot(x, z)/Math.max(1, n), (y0 + y1)/2]); } } return R; }, k);
test('pêcheur : un vrai bonhomme d\'un seul dessin, les deux mains fermées sur la canne, qu\'il attende ou qu\'il ramène', async () => {
  const ctx = await newCtx('pecheur', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => window.__dockTest() && window.__PECHEUR().FSH, null, { timeout: 30000 });
  const c = await page.evaluate(() => { const P = window.__PECHEUR(), L = []; P.fisher.traverseVisible(o => { if (!o.isMesh || o.userData.tete) return; const n = o.geometry.userData.niv; L.push(n ? (n[0][1] + n[0][2])/3 : o.geometry.index ? o.geometry.index.count/3 : o.geometry.attributes.position.count/3); }); return { L, rider: (n => (n[0][1] + n[0][2])/3)(window.__RID.skin.geometry.userData.niv), nan: [...P.canne.geometry.attributes.position.array, ...P.sac.geometry.attributes.position.array, ...P.FSH.skin.geometry.attributes.position.array].some(x => !Number.isFinite(x)) }; });
  assert(c.L.length === 3 && !c.nan && c.L.reduce((s, x) => s + x, 0) < 45000, 'pêcheur trop lourd ou abîmé (3 dessins : lui, la canne, ses affaires) : ' + JSON.stringify(c));
  for (const k of [0, 1]) { const M = await mainsPecheur(page, k); /* version légère (téléphone, vieux PC) : moins de points, les doigts coupent un peu le rond ; 7 mm du centre du manche, c'est encore bien autour */ assert(M.every(([pres, n, cote]) => pres > 0.005 && n > 20 && cote < 0.75), (k ? 'il ramène' : 'il attend') + ' : une main ne tient pas la canne (écart mini, sommets autour, répartition, hauteur) : ' + JSON.stringify(M.map(m => m.map(x => +x.toFixed(3))))); }
  /* la ligne part du bout de la canne, et la canne vise le large */
  const l = await page.evaluate(() => { const T = window.__THREE, P = window.__PECHEUR(), F = window.__FISH; /* la mesure des mains vient de le mettre dans une autre pose : une image du jeu d'abord, sinon la ligne date de l'image d'avant (machines lentes) */ window.__dockStep(2, 17); const a = P.canne.localToWorld(new T.Vector3(0, 4.5, -0.62)), L = window.__scene.children.find(o => o.isLine && o.geometry.attributes.position.count === 24 && Math.hypot(o.geometry.attributes.position.getX(23) - F.hx, o.geometry.attributes.position.getZ(23) - F.hz) < 0.1), q = L.geometry.attributes.position; return { bout: Math.hypot(q.getX(0) - a.x, q.getY(0) - a.y, q.getZ(0) - a.z), large: (a.x - F.bx)*(F.hx - F.bx) + (a.z - F.bz)*(F.hz - F.bz) }; });
  assert(l.bout < 0.35 && l.large > 0, 'la ligne ne part pas du bout de la canne : ' + JSON.stringify(l)); await done(ctx, page);
});
test('pêcheur : pris dans sa ligne, il se penche et ramène le rider au bord', async () => {
  const ctx = await newCtx('pecheur-prise', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined && window.__PECHEUR().FSH; }, null, { timeout: 30000 });
  await page.evaluate(() => { const F = window.__FISH, k = 0.6; window.__dockFly(F.bx + (F.hx - F.bx)*k - 1, F.bz + (F.hz - F.bz)*k, -Math.PI/2); }); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.swim && t.swim.reel; }, null, { timeout: 20000 });
  const r = await page.evaluate(() => { const T = window.__THREE, P = window.__PECHEUR(), F = window.__FISH, t = window.__dockTest(), L = []; window.__dockStep(2, 17); /* l'heure du décor repart à chaque appel : pas de longueurs différentes, sinon toujours le même instant du geste */ for (let i = 0; i < 14; i++) { window.__dockStep(5 + 3*i, 17); if (!t.swim) break; L.push([+P.canne.rotation.x.toFixed(3), +P.FSH.p.pel.y.toFixed(3)]); } return { L, chute: t.lastFall }; });
  assert(r.chute === 'fished' && r.L.length > 6 && r.L.every(x => x[1] < 0.87) && Math.max(...r.L.map(x => x[0])) - Math.min(...r.L.map(x => x[0])) > 0.08, 'le pêcheur ne tire pas sur sa canne : ' + JSON.stringify(r)); await done(ctx, page);
});
/* un morceau par image : on compte donc les images, pas les secondes (Safari en CI tourne à 5 images par seconde : 104 images en 20 s, pas assez pour finir) */
test('pêcheur : départ cliqué dès l\'ouverture, il se fabrique par petits morceaux et apparaît, sans figer la partie', async () => {
  const ctx = await newCtx('pecheur-vite', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  const r = await page.evaluate(async () => { document.getElementById('test').click(); const P = window.__PECHEUR(), avant = !!P.FSH, L = window.__scene.children.find(o => o.isLine && o.geometry.attributes.position.count === 24), T = [], t0 = performance.now(); let seul = 0; while (T.length < 220 && performance.now() - t0 < 75000) { const a = performance.now(); await new Promise(ok => requestAnimationFrame(ok)); T.push(performance.now() - a); const pret = !!window.__PECHEUR().FSH; if (!pret && P.fisher.visible) seul++; if (pret && P.fisher.visible) return { avant, images: T.length, seul }; } return { avant, images: T.length, seul, perdu: 1 }; });
  assert(!r.perdu && !r.seul, 'le pêcheur n\'arrive pas, ou sa canne flotte sans lui : ' + JSON.stringify(r)); if (process.env.DOCK_VOIR) console.log('      ' + JSON.stringify(r)); await done(ctx, page);
});
test('pêcheur : à Carnon, ses bottes et ses affaires sont posées sur les rochers, puis retrouvent le sable à Maguelone', async () => {
  const ctx = await newCtx('pecheur-carnon', { width: 900, height: 600 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__spotSet('carnon')); await page.waitForFunction(() => window.__spot(), null, { timeout: 20000 }); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined && window.__PECHEUR().FSH; }, null, { timeout: 30000 });
  const e = await page.evaluate(() => { const T = window.__THREE, P = window.__PECHEUR(), M = [], r = new T.Raycaster(), B = new T.Vector3(0, -1, 0); window.__dockHold(true); window.__scene.updateMatrixWorld(true); window.__spot().root.traverse(o => { if (o.isMesh) M.push(o); }); const sol = (x, z) => { r.set(P.fisher.localToWorld(new T.Vector3(x, 3, z)), B); const h = r.intersectObjects(M, false)[0]; return h ? h.point.y - P.fisher.position.y : -9; };
    const q = P.sac.geometry.attributes.position, bas = (x, z, R) => { let y = 9; for (let i = 0; i < q.count; i++) if (Math.hypot(q.getX(i) - x, q.getZ(i) - z) < R) y = Math.min(y, q.getY(i)); return y; }; return { seau: bas(-0.66, 0.62, 0.2) - sol(-0.66, 0.62), boite: bas(-1.18, 0.70, 0.3) - sol(-1.18, 0.70), piedG: sol(-0.17, -0.18), piedD: sol(0.17, 0.03) }; });
  assert(Math.abs(e.seau) < 0.1 && Math.abs(e.boite) < 0.1 && Math.abs(e.piedG) < 0.12 && Math.abs(e.piedD) < 0.12, 'le pêcheur ou ses affaires flottent à Carnon : ' + JSON.stringify(e));
  await page.evaluate(() => { window.__dockHold(false); document.getElementById('tback').click(); }); await page.waitForFunction(() => !window.__dockTest()); await page.evaluate(() => window.__spotSet('')); await page.waitForFunction(() => !window.__spot());
  const y = await page.evaluate(() => { const g = window.__PECHEUR().sac.geometry; g.computeBoundingBox(); return [g.boundingBox.min.x, g.boundingBox.max.x]; }); assert(y[0] < -0.9 && y[1] > 1.1, 'les affaires du pêcheur ne sont pas revenues sur le sable : ' + y); await done(ctx, page);
});
test('tenue : une combinaison d\'une pièce, sans short, pour les quatre personnages', async () => {
  const ctx = await newCtx('combi', { width: 640, height: 400 }), page = await ctx.newPage(); await page.goto(SITE + '/dock.html?lang=fr&mute=1&lb=' + LB, { waitUntil: 'load' });
  const r = await page.evaluate(async () => { const u = [...document.querySelectorAll('script[type=module]')].map(s => s.textContent).join(' ').match(/dock-corps\.js\?v=\w+/)[0], M = await import('./' + u), O = {}; for (const [nom, look] of [['lui', undefined], ...Object.entries(M.LOOKS).map(([k, v]) => [k, v.look])]) { const g = M.forme({ helmet: true, mane: true, look }), P = g.attributes.rp.array, Z = g.attributes.zone.array; let ext = 0; const T = [];
      /* largeur de la cuisse, de la hanche au genou : un short s'évase vers le bas, une combinaison s'affine */
      for (const y of [0.18, 0.24, 0.30]) { let a = 9, b = 0; for (let i = 0; i < Z.length; i++) if (Z[i] < 0.45 && Math.abs(0.92 - P[3*i + 1] - y) < 0.012 && P[3*i] > 0) { a = Math.min(a, P[3*i]); b = Math.max(b, P[3*i]); } T.push(b - a); } O[nom] = T; } return O; });
  console.log('      ' + JSON.stringify(r)); assert(Object.keys(r).length === 4, 'personnages : ' + Object.keys(r)); for (const k in r) assert(r[k][0] > r[k][2] && r[k][2] < 0.145, k + ' : la cuisse s\'évase comme un short ' + r[k].map(x => x.toFixed(3))); const src = await (await fetch(SITE + '/dock-corps.js')).text(); assert(!/short ample|hemS|\bsht\b/.test(src), 'il reste du code de short'); await done(ctx, page);
});
/* demande de Paul : « tu peux lui coller un mini piouz sur le cœur ? » : photo de la poitrine, de face, à gauche (le cœur) puis à droite (rien) */
test('visage : effort au pump, trouille près d\'un obstacle, sourire à pleine vitesse, dépité dans l\'eau, et le visage bouge vraiment, pour les quatre personnages', async () => {
  for (const qui of ['lui', 'lou', 'ines', 'maya']) { const ctx = await newCtx('visage-' + qui, { width: 640, height: 400 }), page = await ctx.newPage(); await page.goto(SITE + '/dock.html?debug=1&lang=fr&mute=1&mode=carve&alea=0&qui=' + qui + '&lb=' + LB, { waitUntil: 'load' }); await page.waitForSelector('#boot', { state: 'detached', timeout: 40000 }); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 40000 });
    /* une envie, tenue le temps qu'elle monte et que la précédente retombe : on lit l'humeur, et les réglages envoyés à la carte graphique */
    const r = await page.evaluate(async () => { const R = window.__RID, H = window.__dockH_, U = R.skin.material.userData.U, lis = () => ({ w: { ...(R.hum ? R.hum.w : {}) }, b: U.uM1.value.toArray(), p: U.uPa.value.toArray(), s: U.uSo.value.map(v => v.x) }), att = ms => new Promise(f => setTimeout(f, ms)), O = {}; let t = window.__dockTest(); window.__dockFly(30, -60, 0); t.v = 5; t.sta = 100; await att(500); O.calme = lis();
      const tenir = async (f, n) => { let l = lis(); const t0 = performance.now(); while (performance.now() - t0 < 4000) { f(); await new Promise(q => requestAnimationFrame(q)); l = lis(); if ((l.w[n] || 0) > 0.5 && Object.keys(l.w).every(k => k === n || l.w[k] < 0.06)) break; } return l; };
      O.effort = await tenir(() => { t.pushT = 0.3; t.v = 5; }, 'effort'); /* le jeu recalcule « obstacle proche » à chaque image : on le bloque le temps de la mesure */ Object.defineProperty(t, 'rockOn', { get: () => true, set() {}, configurable: true, enumerable: true }); O.peur = await tenir(() => { t.pushT = 0; t.v = 5; }, 'peur'); /* un clignement (moins de 0,3 s) ferme les yeux quelques images : on garde l'œil le plus ouvert vu en 0,5 s */ { const t1 = performance.now(); O.oeil = O.peur.p[0]; while (performance.now() - t1 < 500) { t.pushT = 0; t.v = 5; await new Promise(q => requestAnimationFrame(q)); O.oeil = Math.max(O.oeil, lis().p[0]); } } Object.defineProperty(t, 'rockOn', { value: false, writable: true, configurable: true, enumerable: true }); O.joie = await tenir(() => { t.v = 8.6; }, 'joie'); O.fini = ['uM0', 'uM1', 'uM2', 'uPa', 'uRe'].every(k => U[k].value.toArray().every(Number.isFinite)); O.actif = U.uMi.value;
      /* une vraie chute : sans vitesse ni énergie, il tombe et nage vers sa planche */
      const t0 = performance.now(); while (!t.swim && performance.now() - t0 < 9000) { if (!t.crashA) { t.v = 0.3; t.sta = 0; } await new Promise(q => requestAnimationFrame(q)); } O.tombe = !!t.swim; await att(900); O.nage = H.SWM.hum ? { ...H.SWM.hum.w } : {}; return O; });
    console.log('      ' + qui + ' ' + JSON.stringify({ effort: r.effort.w, peur: r.peur.w, joie: r.joie.w, nage: r.nage, oeil: r.oeil })); assert(r.actif === 1 && r.fini, qui + ' : réglages du visage absents ou illisibles'); assert(r.effort.w.effort > 0.4, qui + ' : pas de grimace au pump'); assert(r.peur.w.peur > 0.5, qui + ' : pas peur près d\'un obstacle'); assert(r.joie.w.joie > 0.3, qui + ' : pas de sourire à pleine vitesse'); assert(r.tombe, qui + ' : la chute n\'a pas eu lieu'); assert(r.nage.penaud > 0.5, qui + ' : pas dépité dans l\'eau');
    assert(r.oeil > 0.15 && r.peur.s[0] - r.calme.s[0] > 0.004 && r.effort.s[0] - r.calme.s[0] < -0.002, qui + ' : paupières ou sourcils immobiles : ' + JSON.stringify([r.oeil, r.calme, r.effort, r.peur])); await ctx.close(); } });
test('tenue : un petit PIOUZ sur le cœur, à l\'endroit et du bon côté, pour les quatre personnages', async () => {
  for (const qui of ['lui', 'lou', 'ines', 'maya']) for (let essai = 1; essai <= 2; essai++) { const ctx = await newCtx('coeur-' + qui, { width: 640, height: 400 }), page = await ctx.newPage(); await page.goto(SITE + '/dock.html?debug=1&lang=fr&mute=1&mode=carve&poselab=0,0,0&qui=' + qui + '&lb=' + LB, { waitUntil: 'load' }); await page.waitForFunction(() => window.__RID && window.__RID.skin && window.__gl && window.__THREE, null, { timeout: 40000 });
    await page.waitForFunction(() => { let o = window.__RID.skin; for (; o; o = o.parent) if (!o.visible) return false; return window.__gl.info.render.frame > 20; }, null, { timeout: 40000 }); await page.evaluate(() => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))));
    /* le rider vient d'apparaître : la photo est reprise jusqu'à 8 s, le temps que sa pose et ses textures soient en place */
    const photo = () => page.evaluate(qui => { const T = window.__THREE, g = window.__gl, sk = window.__RID.skin, os = sk.skeleton.bones[0], N = 96, rt = new T.WebGLRenderTarget(2*N, N), c = new T.OrthographicCamera(-0.05, 0.05, 0.025, -0.025, 0.02, 1), px = new Uint8Array(8*N*N), O = []; os.updateWorldMatrix(true, false);
      const X = qui === 'lui' ? 0.078 : 0.060; for (const x of [-X, X]) { c.up.copy(new T.Vector3(0, 1, 0).transformDirection(os.matrixWorld)); c.position.copy(os.localToWorld(new T.Vector3(x, 0.366, -0.4))); c.lookAt(os.localToWorld(new T.Vector3(x, 0.366, 0))); c.updateMatrixWorld(true); g.setRenderTarget(rt); g.render(window.__scene, c); g.readRenderTargetPixels(rt, 0, 0, 2*N, N, px); g.setRenderTarget(null);
        /* clair = lettres : peu de couleur et plus lumineux que le tissu */
        const L = []; for (let i = 0; i < 2*N*N; i++) L.push(px[4*i] + px[4*i + 1] + px[4*i + 2] - 2*(Math.max(px[4*i], px[4*i + 1], px[4*i + 2]) - Math.min(px[4*i], px[4*i + 1], px[4*i + 2]))); const med = L.slice().sort((a, b) => a - b)[L.length >> 1], vu = (i, j) => L[(N - 1 - j)*2*N + i] > med + 110;
        /* ramené à son cadre puis comparé au vrai lettrage, à l'endroit et retourné comme dans un miroir */
        const cadre = (on, w, h) => { let a = w, b = -1, e = h, f = -1, n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { n++; a = Math.min(a, x); b = Math.max(b, x); e = Math.min(e, y); f = Math.max(f, y); } return { n, l: b - a + 1, t: Array.from({ length: 40*12 }, (_, k) => n && on(Math.floor(a + ((k % 40) + 0.5)/40*(b - a + 1)), Math.floor(e + (Math.floor(k/40) + 0.5)/12*(f - e + 1))) ? 1 : 0) }; }, V = cadre(vu, 2*N, N);
        const im = sk.material.userData.U.uBack.value.image, D = im.getContext('2d').getImageData(0, 0, 512, 150).data, M = cadre((x, y) => D[4*(y*512 + x) + 3] > 128, 512, 150), pareil = f => V.t.filter((v, k) => v === M.t[f ? k - (k % 40) + 39 - (k % 40) : k]).length/480;
        const q = 4*(N*N + N/2 | 0); O.push({ fond: px[q] + ',' + px[q + 1] + ',' + px[q + 2], perdu: g.getContext().isContextLost(), part: +(V.n/L.length).toFixed(3), large: V.n ? +(V.l/(2*N)*10).toFixed(1) : 0, droit: +pareil(0).toFixed(2), miroir: +pareil(1).toFixed(2) }); } return O; }, qui);
    let r = await photo(), n = 1; for (; n < 32 && !r[0].perdu && !(r[0].part > 0.05 && r[0].droit > 0.75); n++) { await page.waitForTimeout(250); r = await photo(); }
    console.log('      ' + qui + ' ' + JSON.stringify(r) + (n > 1 ? ' · ' + n + ' photos' : '')); /* affichage 3D tombé en panne (machine de test sans carte graphique) : photo toute noire, on rouvre la page une seule fois ; un logo absent sur un affichage en marche reste un échec */ if (r[0].perdu && essai === 1) { console.log('      ' + qui + ' : affichage 3D perdu, page rouverte'); await ctx.close(); continue; }
    /* part claire : 0,14 sur Mac, 0,08 à 0,10 avec la police plus fine des machines de GitHub, 0 sans logo */ assert(r[0].part > 0.05 && r[0].part < 0.5 && r[0].large > 5 && r[0].large < 9, qui + ' : pas de logo sur le cœur ' + JSON.stringify(r[0])); assert(r[0].droit > 0.75 && r[0].droit > r[0].miroir + 0.08, qui + ' : lettrage illisible ou à l\'envers ' + JSON.stringify(r[0])); assert(r[1].part < 0.01, qui + ' : logo aussi à droite ' + JSON.stringify(r[1])); await done(ctx, page); break; }
});
/* sur une fenêtre moyenne, la carte « objectif réussi » passait sur l'aide de vague : elle se range alors de l'autre côté du rider */
test('objectif réussi : la carte ne couvre ni l\'aide de vague ni le rider', async () => {
  for (const [w, h, tel] of [[1300, 780, 0], [1100, 700, 0], [844, 390, 1]]) { const ctx = await newCtx('objectif' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    const r = await page.evaluate(async () => { const t = window.__dockTest(), $ = i => document.getElementById(i), R = e => e.getBoundingClientRect(), hit = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, -120, 0); $('nfs').classList.remove('hide'); window.__gl.render = () => {}; $('ofeed').innerHTML = ''; window.__objFeed('🎯 OBJECTIF ! Dévale la vague à 1,5 × ta vitesse de décollage +2 000'); const F = $('ofeed'); for (let i = 0; i < 60 && !F.classList.contains('near'); i++) await new Promise(k => setTimeout(k, 100)); await new Promise(k => setTimeout(k, 500)); const a = R(F), v = window.__RID.head.getWorldPosition(new window.__THREE.Vector3()).project(window.__cam), x = (v.x + 1)/2*innerWidth; return { pres: F.classList.contains('near'), aide: hit(a, R($('nfswave'))), tete: a.left < x && a.right > x, a: [a.left, a.top, a.right, a.bottom].map(Math.round), x: Math.round(x) }; });
    assert(r.pres && !r.aide && !r.tete && r.a[0] >= 0 && r.a[2] <= w, w + ' : ' + JSON.stringify(r)); await done(ctx, page); }
});
/* relecture : en plein virage, la carte « objectif » passait sur le score. Elle reste près du maillot et n'en cache aucun, à chaque image */
for (const [w, h, tel, lang] of [[568, 320, 1, 'de'], [667, 375, 1, 'fr'], [844, 390, 1, 'fr'], [1000, 640, 0, 'fr'], [1280, 720, 0, 'fr'], [1440, 900, 0, 'de']]) test('objectif réussi en plein virage, ' + w + 'x' + h + ' : près du maillot, jamais sur le score, la vitesse, le chrono ni la vague', async () => {
  const ctx = await newCtx('objectif-virage' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang, mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  const R = {}; for (const touche of ['ArrowRight', 'ArrowLeft']) { await page.evaluate(() => { const t = window.__dockTest(); t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, -120, 0); window.__cam.position.set(0, 2.4, -113.6); t.score = 123456; document.getElementById('nfs').classList.remove('hide'); window.__gl.render = () => {}; }); await page.keyboard.down(touche); await page.waitForTimeout(700);
    R[touche] = await page.evaluate(async () => { const $ = i => document.getElementById(i), F = $('ofeed'), V = window.__THREE.Vector3, O = { n: 0, sur: {}, loin: 0, tete: 0, cotes: 0, angle: 0 }; let c0 = 0; F.innerHTML = ''; await new Promise(k => setTimeout(k, 60)); window.__objFeed(document.documentElement.lang.startsWith('de') ? '🎯 ZIEL! Nimm die Welle mit dem 1,5-Fachen deiner Abhebegeschwindigkeit +2.000' : '🎯 OBJECTIF ! Score 12 000 +2 000'); await new Promise(k => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(k))));
      for (const fin = performance.now() + 3000; performance.now() < fin;) { await new Promise(k => requestAnimationFrame(k)); const e = F.firstElementChild, t = window.__dockTest(); if (t.swim || t.crashA) break; t.sta = 100; t.v = Math.max(t.v, t.vl*1.35); if (!e || e.classList.contains('gone') || !F.classList.contains('near')) continue; const a = e.getBoundingClientRect(); O.n++; O.angle = Math.max(O.angle, Math.round(Math.abs(t.bankV || 0)*57.3));
        for (const [k, q] of Object.entries({ score: $('nscore'), mult: $('nmult'), chrono: $('ntime'), vague: $('nfswave'), vitesse: document.querySelector('.nfs-gauge') })) { const b = q.getBoundingClientRect(); if (b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) O.sur[k] = (O.sur[k] || 0) + 1; }
        const p = window.__RID.head.getWorldPosition(new V()).project(window.__cam), x = (p.x + 1)/2*innerWidth, y = (1 - p.y)/2*innerHeight; if (a.left < x && x < a.right && a.top < y && y < a.bottom) O.tete++; O.loin = Math.max(O.loin, Math.round(Math.max(a.left - x, x - a.right, 0)/innerWidth*100)); const c = (a.left + a.right)/2 > x ? 1 : -1; if (c0 && c !== c0) O.cotes++; c0 = c; } return O; }); await page.keyboard.up(touche); }
  console.log('      ' + JSON.stringify(R)); for (const [k, r] of Object.entries(R)) { assert(r.n > 20 && r.angle > 20, k + ' : carte absente, ou pas en virage ' + JSON.stringify(r)); assert(!Object.keys(r.sur).length, k + ' : carte sur les compteurs ' + JSON.stringify(r.sur)); assert(r.loin <= 15 && r.tete <= 30 && r.cotes <= 2, k + ' : carte loin du rider, sur sa tête ou qui saute d\'un côté à l\'autre ' + JSON.stringify(r)); } await done(ctx, page);
});
/* demande de Paul : la version en petit, en haut à droite du menu, une fois le jeu chargé */
test('menu : version discrète en haut à droite, sans rien recouvrir, absente au garage et en partie', async () => {
  for (const [l, w, h, tel] of [['fr', 1300, 700, 0], ['de', 844, 390, 1], ['es', 667, 375, 1]]) { const ctx = await newCtx('menu-version' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await ctx.addInitScript(() => Object.defineProperty(Document.prototype, 'lastModified', { get: () => '12/22/2026 12:12:00' })); await open(page, { lang: l });
    const r = await page.evaluate(() => { const e = document.getElementById('mver'), g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), big = document.getElementById('big').getBoundingClientRect(), hit = [0.02, 0.25, 0.5, 0.75, 0.98].map(k => document.elementFromPoint(q.left + k*q.width, q.top + q.height/2)).filter(x => x && !['scene', ''].includes(x.id)).map(x => x.id); if (big.width && q.left < big.right && big.left < q.right && q.top < big.bottom && big.top < q.bottom && getComputedStyle(document.getElementById('big')).display !== 'none') hit.push('portrait'); return { t: e.textContent, haut: q.top, d: innerWidth - q.right, g: q.left, px: parseFloat(getComputedStyle(e).fontSize), clic: getComputedStyle(e).pointerEvents, hit, vu: getComputedStyle(e).display }; });
    assert(/^v20\d\d\.\d\d\.\d\d[a-z]* · .*22/.test(r.t) && r.vu !== 'none', l + ' : version absente du menu ' + JSON.stringify(r)); assert(r.haut >= 2 && r.haut < 40 && r.g > w*0.4 && r.d >= 4 && r.clic === 'none' && r.px >= 9.5 && !r.hit.length, l + ' ' + w + ' : mal placée ' + JSON.stringify(r)); await done(ctx, page);
    const c2 = await newCtx('menu-version-garage' + w, { width: w, height: h }, false, !!tel), p2 = await c2.newPage(); await open(p2, { lang: l, mode: 'carve' }); const cache = () => p2.evaluate(() => getComputedStyle(document.getElementById('mver')).display); assert(await cache() === 'none', 'visible au garage'); await p2.evaluate(() => window.__dockDefiStart()); await p2.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 30000 }); assert(await cache() === 'none', 'visible en partie'); await done(c2, p2); }
});
/* demande de Paul : la version et la date de la dernière mise en ligne sur l'écran de chargement */
test('chargement : version et vraie date de mise en ligne, dans les 5 langues, sans rien recouvrir', async () => {
  const mots = { fr: 'mise à jour le', en: 'updated', es: 'actualizada el', it: 'aggiornata il', de: 'aktualisiert am' };
  for (const [l, w, h] of [['fr', 1280, 800], ['en', 568, 320], ['es', 844, 390], ['it', 390, 780], ['de', 568, 320], ['fr', 0, 0]]) { const ctx = await newCtx('version-' + l + w, { width: w || 800, height: h || 600 }), page = await ctx.newPage(); await ctx.route(/dock\.html/, async r => { const a = await r.fetch(); await r.fulfill({ response: a, headers: { ...a.headers(), ...(w ? { 'last-modified': 'Tue, 22 Dec 2026 23:12:00 GMT' } : {}) } }); }); await ctx.route(/three.*\.js/, () => {}); await page.goto(SITE + '/dock.html?lang=' + l + '&mute=1&lb=' + LB, { waitUntil: 'commit' }); await page.waitForSelector('#bootv:not(:empty)', { timeout: 15000 });
    const r = await page.evaluate(() => { const e = document.getElementById('bootv'), g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), b = [...document.querySelectorAll('.bwrap > *')].map(x => x.getBoundingClientRect().bottom); return { t: e.textContent, v: e.dataset.v, haut: q.top, bas: innerHeight - q.bottom, g: q.left, d: innerWidth - q.right, dessus: Math.max(...b), px: parseFloat(getComputedStyle(e).fontSize), att: new Date('2026-12-22T23:12:00Z').toLocaleTimeString(document.documentElement.lang === 'en' ? 'en-GB' : 'fr', { hour: '2-digit', minute: '2-digit' }) }; });
    const v = r.v.replace(/^(\d{4})(\d\d)(\d\d)/, '$1.$2.$3'); assert(new RegExp('^Versi[oó]ne? ' + v.replace(/\./g, '\\.')).test(r.t), l + ' : ' + r.t); if (w) assert(r.t.includes(mots[l]) && /2026/.test(r.t.split('·')[1]) && r.t.endsWith(r.att), l + ' : date absente ou fausse : ' + r.t); else if (!DECALE) assert(!r.t.includes('·'), 'une date inventée alors que le serveur n\'en donne pas : ' + r.t);
    assert(r.haut >= r.dessus && r.bas >= 4 && r.g >= 4 && r.d >= 4 && r.px >= 11, l + ' ' + w + ' : mal placé ' + JSON.stringify(r)); await ctx.close(); }
});
/* accord de Paul : une caméra plus haute pour lire la houle. Le rider entier, son foil et l'horizon restent à l'écran */
test('caméra : assez haute pour lire la houle, plus basse en virage, rider et horizon toujours à l\'écran', async () => {
  for (const [w, h, tel] of [[960, 540, 0], [844, 390, 1]]) { const ctx = await newCtx('camera' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    const r = await page.evaluate(() => { window.__dockHold(true); window.__gl.render = () => {}; const T3 = window.__THREE, cam = window.__cam, t = window.__dockTest(), O = {}, ecran = v => { const q = v.clone().project(cam); return (1 - q.y)/2; };
      for (const [nom, z, cap, tc] of [['plage', -200, Math.PI, ''], ['large', -100, 0, ''], ['virage', -170, Math.PI, 'ArrowRight']]) { t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, z, cap); t.sta = 100; cam.position.set(0, 2.4, z + (cap ? -6.4 : 6.4)); if (tc) dispatchEvent(new KeyboardEvent('keydown', { key: tc, code: tc })); let haut = 0, n = 0, tete = 9, pied = 0, hor = 0, sous = 0; const N = tc ? 75 : 150;
        for (let i = 0; i < N; i++) { window.__dockStep(1, 16.7); t.v = Math.max(t.v, t.vl*1.25); if (i < N - 40) continue; cam.updateMatrixWorld(true); const P = window.__dockFoil().position, H = window.__RID.head.getWorldPosition(new T3.Vector3()); n++; haut += cam.position.y - P.y; tete = Math.min(tete, ecran(H)); pied = Math.max(pied, ecran(P)); const D = new T3.Vector3(P.x - cam.position.x, 0, P.z - cam.position.z).normalize().multiplyScalar(600).add(cam.position); D.y = 0; hor += ecran(D); if (cam.position.y < window.__seaH(cam.position.x, cam.position.z) + 0.8) sous++; }
        if (tc) dispatchEvent(new KeyboardEvent('keyup', { key: tc, code: tc })); O[nom] = { haut: +(haut/n).toFixed(2), tete: +tete.toFixed(2), pied: +pied.toFixed(2), hor: +(hor/n).toFixed(2), sous }; } return O; });
    console.log('      ' + w + ' ' + JSON.stringify(r)); for (const k in r) { assert(r[k].tete > 0.12 && r[k].pied < 0.93, w + ' ' + k + ' : le rider sort de l\'écran ' + JSON.stringify(r[k])); assert(r[k].hor > 0.15 && r[k].hor < 0.42, w + ' ' + k + ' : horizon mal placé ' + r[k].hor); assert(!r[k].sous, w + ' ' + k + ' : la caméra touche l\'eau'); } assert(r.plage.haut > 2.1 && r.large.haut > 2.1, 'caméra trop basse pour lire la houle'); assert(r.virage.haut < r.plage.haut, 'la caméra devrait descendre en virage'); await done(ctx, page); }
});
/* retour de Paul : « ça donne le vomi quand on tourne, le joueur est décalé sur le côté, et quand la caméra le recentre une fois le virage fini, ça me donne mal à la tête » */
test('caméra : en virage le rider reste au milieu de l\'écran, sans glisser pour se recentrer, ni à-coup, ni zoom qui pompe', async () => {
  const ctx = await newCtx('camera-virage', { width: 960, height: 540 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  const r = await page.evaluate(() => { window.__dockHold(true); window.__gl.render = () => {}; const cam = window.__cam, t = window.__dockTest(), O = {}, V = cam.position.clone(), key = (d, k) => dispatchEvent(new KeyboardEvent(d, { key: k, code: k }));
    /* un virage de 1,2 s puis tout droit ; puis des carves enchaînés, 1 s de chaque côté */
    for (const [nom, N, touche] of [['carve', 280, i => i >= 60 && i < 135 ? 'ArrowRight' : ''], ['enchaines', 480, i => i < 60 || i >= 360 ? '' : (Math.floor((i - 60)/60) % 2 ? 'ArrowLeft' : 'ArrowRight')]]) {
      t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, -170, Math.PI); t.sta = 100; cam.position.set(0, 2.4, -176.4); let k0 = '', ax = 0, ay = 0, af = 0; const m = O[nom] = { decale: 0, glisse: 0, rot: 0, cap: 0, zoom: 0, retour: 0, tourne: 0 };
      for (let i = 0; i < N; i++) { const k = touche(i); if (k !== k0) { if (k0) key('keyup', k0); if (k) key('keydown', k); k0 = k; } const h = t.h; window.__dockStep(1, 16.7); t.v = Math.max(t.v, t.vl*1.25); t.sta = 100; cam.updateMatrixWorld(true);
        const P = window.__dockFoil().position, x = V.set(P.x, P.y + 1, P.z).project(cam).x*100, D = cam.getWorldDirection(V), y = Math.atan2(-D.x, -D.z)*57.3, dy = ((y - ay + 540) % 360 - 180)/0.0167;
        if (i > 45) { m.decale = Math.max(m.decale, Math.abs(x)); m.glisse = Math.max(m.glisse, Math.abs(x - ax)/0.0167); m.rot = Math.max(m.rot, Math.abs(dy)); m.cap = Math.max(m.cap, Math.abs(t.h - h)*57.3/0.0167); m.zoom = Math.max(m.zoom, Math.abs(cam.fov - af)/0.0167); if (i >= 60 && i < 135) m.tourne += dy; if (nom === 'carve' && i > 150) m.retour = Math.max(m.retour, -dy*Math.sign(m.tourne)); } ax = x; ay = y; af = cam.fov; }
      if (k0) key('keyup', k0); for (const c in m) m[c] = +m[c].toFixed(1); } return O; });
  console.log('      ' + JSON.stringify(r)); for (const n in r) { const m = r[n]; assert(m.cap > 50, n + ' : pas de vrai virage'); assert(m.decale < 5, n + ' : rider décalé de ' + m.decale + ' % du centre'); assert(m.glisse < 10, n + ' : le rider glisse à l\'écran, ' + m.glisse + ' % par seconde'); assert(m.rot < m.cap*1.02, n + ' : la caméra tourne plus vite que le rider'); assert(m.zoom < 5, n + ' : zoom qui pompe, ' + m.zoom + '° par seconde'); }
  assert(r.carve.retour < 3, 'la caméra dépasse puis revient après le virage : ' + r.carve.retour + '° par seconde'); await done(ctx, page);
});
/* retour de Paul : « lors de la chute au démarrage la personne traverse le bois » */
for (const spot of ['', 'carnon']) test('départ raté, ' + (spot || 'maguelone') + ' : le rider tombe dans l\'eau devant le départ, jamais à travers la tôle', async () => {
  const ctx = await newCtx('plouf-' + (spot || 'maguelone'), { width: 640, height: 400 }), page = await ctx.newPage(); await ctx.addInitScript(l => { window.__LIEU = l; }, spot); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff && t.takeoff.phase === 'plouf'; }, null, { timeout: 30000, polling: 16 });
  const r = await page.evaluate(() => new Promise(ok => { const g = window.__dockH_.RUN.g.parent.position, y0 = g.y, P = [], t0 = performance.now(); let bas = 9; const f = () => { const tk = window.__dockTest().takeoff; if (!tk || tk.phase !== 'plouf' || performance.now() - t0 > 6000) return ok({ y0, P, bas, n: P.length }); bas = Math.min(bas, g.y); P.push([g.x, g.y, g.z]); requestAnimationFrame(f); }; f(); }));
  /* le bord du départ est à z = -1,2 : dès qu'il est nettement plus bas que le plateau, il doit être devant */
  const trav = r.P.filter(p => p[1] < r.y0 - 0.45 && p[2] > -1.2); console.log('      ' + (spot || 'maguelone') + ' : ' + r.n + ' images, le plus bas à ' + r.bas.toFixed(2) + ' m, ' + trav.length + ' dans le bois'); assert(r.n > 10 && r.bas < r.y0 - 0.45, 'pas de chute vue : ' + JSON.stringify({ n: r.n, bas: r.bas, y0: r.y0 })); assert(!trav.length, 'il traverse le départ en ' + JSON.stringify(trav[0])); await done(ctx, page);
});
/* 📱 départ sur téléphone couché : le panneau des notes ne cache plus le rider (30/12/2026 : il couvrait la tête et le buste) */
for (const [w, h] of [[640, 360], [812, 375], [932, 430]]) test('départ, téléphone ' + w + 'x' + h + ' : le rider se voit de la tête aux pieds, les notes tiennent à côté du bouton, un seul message à la fois', async () => {
  const ctx = await newCtx('depart-' + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await ctx.routeWebSocket(/^ws:\/\/localhost:9\//, ws => { ws.send(JSON.stringify({ k: 'no', why: 'full' })); ws.close({ code: 4001 }); });   /* serveur plein : on part seul */ await open(page, { lang: 'de', mode: 'carve', duosrv: 'ws://localhost:9' });
  await page.evaluate(() => { const d = document.getElementById('duob'); (d && d.offsetParent ? d : document.getElementById('test')).click(); }); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff; }, null, { timeout: 30000 }); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const R = window.__dockH_.RUN.g.parent, cam = window.__cam, V = cam.position.clone(), px = y => { V.set(0, y, 0).applyMatrix4(R.matrixWorld).project(cam); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; }, b = i => { const q = document.getElementById(i).getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; }; R.updateWorldMatrix(true, false);
    return { tete: px(1.75), pieds: px(0.02), P: b('beat'), T: b('tp'), notes: [...document.querySelectorAll('#beat .note')].map(e => { const q = e.getBoundingClientRect(); return [q.left, q.right]; }) }; });
  const cache = [r.tete, r.pieds].filter(([x, y]) => x > r.P.l && x < r.P.r && y > r.P.t && y < r.P.b); assert(!cache.length && r.tete[1] > 30 && r.P.t > r.pieds[1], 'le panneau cache le rider : ' + JSON.stringify(r)); assert(r.P.r <= r.T.l + 1 && r.P.b <= h, 'le panneau touche le bouton TAPE ou sort de l\'écran : ' + JSON.stringify(r)); assert(r.notes.every((n, i) => !i || n[0] >= r.notes[i - 1][1]), 'les notes se chevauchent : ' + JSON.stringify(r.notes));
  /* aucune note jouée : « RATÉ » quatre fois puis « PLOUF ! » ; jamais deux messages en même temps */
  const m = await page.evaluate(async () => { let n = 0, vu = 0; const t0 = performance.now(), T = window.__dockTest(); while (performance.now() - t0 < 20000 && !(T.ploufs > 0 && vu)) { const k = document.querySelectorAll('#pops .pop').length; n = Math.max(n, k); if (k) vu = 1; await new Promise(f => requestAnimationFrame(f)); } for (let i = 0; i < 20; i++) { n = Math.max(n, document.querySelectorAll('#pops .pop').length); await new Promise(f => setTimeout(f, 30)); } return { n, ploufs: T.ploufs || 0 }; });
  assert(m.ploufs >= 1 && m.n === 1, 'messages superposés au départ raté : ' + JSON.stringify(m)); await done(ctx, page);
});
/* relecture du 01/01/2027 : en allemand, sur un petit téléphone, « IN DER LUFT! » et le conseil « PUMPEN! » s'écrivaient l'un sur l'autre au décollage */
test('décollage sur petit téléphone : le message « en vol » et le conseil de pump ne se superposent jamais, et le conseil vient ensuite', async () => {
  for (const [w, h, lang] of [[568, 320, 'de'], [844, 390, 'fr']]) { const ctx = await newCtx('envol-' + w, { width: w, height: h }, false, true), page = await ctx.newPage(); await open(page, { lang, mode: 'carve', duosrv: 'ws://localhost:9' }); await page.evaluate(() => document.getElementById('test').click()); await enVol(page, false);
    const r = await page.evaluate(async () => { const t = window.__dockTest(); t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, -60, 0); t.manual = true; t.sta = 100; t.speedUp = null; t.pumpUp = { t0: 0 }; t.v = t.vl * 1.1; const R = { ensemble: 0, pop: 0, conseil: 0 }, t0 = performance.now(), vu = e => +getComputedStyle(e).opacity > 0.15;
      while (performance.now() - t0 < 3500) { await new Promise(requestAnimationFrame); if (!t.pumpUp) t.v = t.vl * 1.15; const c = document.getElementById('pcue'), p = [...document.querySelectorAll('#pops .pop')].filter(vu), a = c.getBoundingClientRect(), on = vu(c); if (p.length) R.pop++; if (on) R.conseil++; if (on && p.some(e => { const b = e.getBoundingClientRect(); return Math.min(a.right, b.right) > Math.max(a.left, b.left) + 2 && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 2; })) R.ensemble++; } return R; });
    console.log('      ' + w + ' ' + JSON.stringify(r)); /* Safari sur GitHub ne dessine que 5 images du message : en voir 3 suffit, le défaut se voyait sur toutes */ assert(r.pop > 2 && r.conseil > 2 && !r.ensemble, lang + ' ' + w + 'x' + h + ' : ' + JSON.stringify(r)); await done(ctx, page); }
});
/* 🏔️ spots en partie libre : ouverts par le menu ou par leur adresse, jamais classés */
const CACHES = { aix: 'dock-lacs.js', annecy: 'dock-lacs.js', kuhlungsborn: 'dock-baltique.js' };
for (const spot of Object.keys(CACHES)) test('spots libres, ' + spot + ' : le vrai site l\'ouvre par son adresse, seul, et rien ne part au classement', async () => {
  const ctx = await newCtx('cache-' + spot, { width: 1100, height: 640 }, true), page = await ctx.newPage(), envois = []; page.on('request', q => { if (/\/(start|score)$/.test(new URL(q.url()).pathname)) envois.push(q.method() + ' ' + q.url()); });
  await page.goto('http://' + PROD_HOST + ':' + (P0 + 1) + '/' + PAGE + '?mute=1&lang=fr&mode=carve&spot=' + spot, { waitUntil: 'load' }); await page.waitForSelector('#boot', { state: 'detached', timeout: 60000 });
  await page.waitForFunction(() => document.body.classList.contains('carnon'), null, { timeout: 30000 }); assert(await page.evaluate(() => typeof window.__spot) === 'undefined', 'les aides de test sont ouvertes sur le vrai site');
  assert(await page.locator('#test').isVisible() && !await page.locator('#duob').isVisible(), 'le multijoueur est proposé sur un spot en solo');
  await page.locator('#spotb').click(); await page.waitForSelector('#spick:not(.hide)'); const c = await page.evaluate(() => ({ t: document.getElementById('spick').innerText, n: document.querySelectorAll('#spick .wp-c').length, on: [...document.querySelectorAll('#spick .wp-c.on')].map(e => e.id).join() }));
  assert(c.n === 6 && c.on === { aix: 'spaix', annecy: 'spann', kuhlungsborn: 'spkuh' }[spot], 'le choix du spot ne marque pas le spot affiché : ' + JSON.stringify(c)); await page.keyboard.press('Escape');
  await page.locator('#test').click(); await page.locator('#tback').waitFor({ state: 'visible', timeout: 30000 }); await page.waitForTimeout(2500);
  const L = await page.evaluate(() => ['dock-spot-vu'].filter(k => localStorage.getItem(k))); assert(!L.length, 'un spot ouvert par son adresse compte comme un choix : ' + L); assert(!envois.length, 'une partie libre demande un ticket au classement : ' + envois.join(' ; ')); await done(ctx, page);
});
test('spots libres : tant qu\'on ne les choisit pas, ils ne sont ni téléchargés ni tirés au sort ; une invitation passe avant', async () => {
  const ctx = await newCtx('caches-absents', { width: 1100, height: 640 }), page = await ctx.newPage(), vus = []; ctx.panneVoulue = /WebSocket|establish a connection to the server at ws:/; page.on('request', q => { if (/dock-lacs|dock-baltique|lac-(aix|annecy)|spot-\w+\.webp/.test(q.url())) vus.push(q.url()); });
  for (const q of [{}, { spot: 'nimporte' }, { spot: 'aix', duo: 'abcd1234', duosrv: 'ws://localhost:' + (P0 + 7) }]) { await open(page, { lang: 'fr', mode: 'carve', ...q }); await page.waitForTimeout(1200); const n = await page.evaluate(() => (window.__spot() || {}).name || ''); assert(!['aix', 'annecy', 'kuhlungsborn'].includes(n), JSON.stringify(q) + ' ouvre ' + n); }
  assert(!vus.length, 'fichiers d\'un spot libre téléchargés pour rien : ' + vus.join(' ; '));
  const J = await page.evaluate(() => { const S = new Set(); for (let i = 0; i < 400; i++) S.add(window.__dockDefiOf(new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10)).lieu || ''); return [...S].sort(); }); assert(J.every(l => l === '' || l === 'carnon'), 'le défi du jour tire un spot libre : ' + J); await done(ctx, page);
});
/* 📍 menu des spots : six cartes avec photo et caractéristiques */
const CARTES_SPOT = { spmag: '', spcar: 'carnon', spkuh: 'kuhlungsborn', spaix: 'aix', spann: 'annecy', spcro: 'croisiere' };
const menuCtx = async (name, vp, touch) => { const ctx = await newCtx(name, vp, false, !!touch); return ctx; };
const ouvreMenu = async page => { await page.locator('#spotb').click(); await page.waitForSelector('#spick:not(.hide)'); };
test('menu des spots : six cartes complètes dans les cinq langues, avec leur photo', async () => {
  const ctx = await menuCtx('menu-langues', { width: 1280, height: 720 }), page = await ctx.newPage(), dit = {};
  for (const lang of ['fr', 'en', 'es', 'it', 'de']) { await open(page, { lang, mode: 'carve' }); await ouvreMenu(page); await page.waitForFunction(() => [...document.querySelectorAll('#spick img')].every(i => i.complete && i.naturalWidth === 460), null, { timeout: 15000 });
    const c = await page.evaluate(() => [...document.querySelectorAll('#spick .wp-c')].map(e => ({ id: e.id, nom: e.querySelector('.nom b').textContent, lieu: e.querySelector('.nom small').textContent, k: [...e.querySelectorAll('.car > span')].map(x => x.textContent.trim()), v: [...e.querySelectorAll('.car > strong')].map(x => x.textContent.trim()), coupe: [...e.querySelectorAll('strong, b, small')].some(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') })));
    assert(c.map(x => x.id).join() === Object.keys(CARTES_SPOT).join(), lang + ' : cartes ' + c.map(x => x.id)); for (const x of c) assert(x.nom && x.lieu && x.k.length === 5 && x.v.length === 5 && [...x.k, ...x.v].every(y => y && !/undefined/.test(y)) && !x.coupe, lang + ', carte incomplète ou coupée : ' + JSON.stringify(x));
    assert(new Set(c.map(x => x.nom)).size === 6, lang + ' : deux spots portent le même nom'); dit[lang] = c.map(x => x.v.join()).join(); await clickable(page, Object.keys(CARTES_SPOT).map(k => '#' + k).concat('#spx'), lang + ', menu des spots', 7); }
  assert(new Set(Object.values(dit)).size === 5, 'deux langues affichent le même texte'); await done(ctx, page);
});
test('menu des spots : chaque carte ouvre son spot, le bouton dit où on est, et on revient à Maguelone', async () => {
  const ctx = await menuCtx('menu-choix', { width: 1100, height: 640 }), page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve' });
  for (const [id, spot] of [...Object.entries(CARTES_SPOT).slice(1), ['spmag', '']]) { await ouvreMenu(page); const nom = await page.locator('#' + id + ' .nom b').textContent(); await page.locator('#' + id).click(); await page.waitForFunction(k => ((window.__spot() || {}).name || '') === k, spot, { timeout: 30000 });
    assert(await page.locator('#spick').evaluate(e => e.classList.contains('hide')), id + ' : le menu reste ouvert'); assert((await page.locator('#spotb').textContent()).includes(nom), id + ' : le bouton ne dit pas « ' + nom + ' » mais ' + await page.locator('#spotb').textContent());
    const duo = await page.locator('#duob').isVisible(); assert(duo === ['', 'carnon'].includes(spot) && duo !== await page.locator('#test').isVisible(), id + ' : mauvais bouton pour jouer');
    await ouvreMenu(page); assert(await page.evaluate(() => [...document.querySelectorAll('#spick .wp-c.on')].map(e => e.id).join() + document.activeElement.id) === id + id, id + ' : carte du spot affiché pas marquée'); await page.keyboard.press('Escape'); }
  await done(ctx, page);
});
test('menu des spots : une partie choisie au menu sur un lac n\'envoie rien au classement', async () => {
  const ctx = await menuCtx('menu-libre', { width: 1100, height: 640 }), page = await ctx.newPage(), envois = []; page.on('request', q => { if (/\/(start|score)$/.test(new URL(q.url()).pathname)) envois.push(q.url()); });
  await open(page, { lang: 'fr', mode: 'carve' }); await ouvreMenu(page); await page.locator('#spann').click(); await page.waitForFunction(() => window.__spot() && window.__spot().name === 'annecy', null, { timeout: 30000 }); await page.locator('#test').click(); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 }); await page.waitForTimeout(1500);
  assert(!envois.length, 'partie libre envoyée au classement : ' + envois); await done(ctx, page);
});
for (const [w, h, doigt] of [[844, 390, 1], [667, 375, 1], [568, 320, 1], [390, 780, 0], [1024, 560, 0]]) test('menu des spots, écran ' + w + 'x' + h + ' : la croix reste visible, la dernière carte s\'atteint et s\'ouvre', async () => {
  const ctx = await menuCtx('menu-tel-' + w, { width: w, height: h }, doigt), page = await ctx.newPage(); await open(page, { lang: 'de', mode: 'carve' }); await ouvreMenu(page);
  const m = await page.evaluate(() => { const B = document.querySelector('#spick .wp-box').getBoundingClientRect(); return { B: [B.left, B.top, innerWidth - B.right, innerHeight - B.bottom].map(Math.round), bas: [...document.querySelectorAll('#spick .wp-c')].filter(e => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().height < 190 || (innerHeight < 500 && e.getBoundingClientRect().bottom > B.bottom + 1)).map(e => e.id) }; });
  assert(m.B.every(v => v >= 0) && !m.bas.length, 'menu ou cartes coupés : ' + JSON.stringify(m)); await page.locator('#spcro').scrollIntoViewIfNeeded(); await clickable(page, ['#spcro', '#spx'], 'dernière carte', 2);
  await page.locator('#spcro')[doigt ? 'tap' : 'click'](); await page.waitForFunction(() => window.__spot() && window.__spot().name === 'croisiere', null, { timeout: 30000 }); await done(ctx, page);
});
/* 🏔️ lacs d'Aix et d'Annecy : lac plat, la seule vague est le sillage d'un bateau */
/* avance le jeu à la main, image par image de 1/60 s : même résultat sur une machine lente et sur une rapide */
const ATT_LAC = () => { window.__att = async ms => { window.__dockHold(true); const dt = 1000 / 60; for (let n = Math.max(1, Math.round(ms / dt)); n--;) { const t = window.__dockTest(); if (t.fN !== undefined) t.fN = t.last + dt; window.__dockTemps(1, dt); } window.__cam.updateMatrixWorld(); }; };
const auLac = async (page, spot, q = {}) => { await page.addInitScript(ATT_LAC); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', spot, ...q }); await page.waitForFunction(k => window.__spot() && window.__spot().name === k, spot, { timeout: 20000 }); },
  partieLac = async (page, fige) => { await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  /* fige : horloge du jeu remise à la même heure, puis avancée à la main par le test. Avirons, bateaux et cygnes sont donc toujours aux mêmes endroits */
  if (fige) { const h = await page.evaluate(async () => { window.__dockHold(true); window.__dockDefiSync(performance.now()); window.__spot().depart(4); await window.__att(1); return window.__dockTest().fT; }); assert(Math.abs(h - 1000) < 0.1, 'horloge du jeu non remise à l\'heure : ' + h); } };
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : se charge sans erreur, sans échelle Piouz, en solo et hors classement', async () => {
  const ctx = await newCtx('lac-' + spot, { width: 1100, height: 640 }), page = await ctx.newPage(); await auLac(page, spot); await page.waitForTimeout(800);
  const g = await page.evaluate(() => { const S = window.__spot(), v = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, vu = i => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none'; }; return { piouz: v(S.piouz), decor: !!S.root.parent, test: vu('test'), duo: [...document.querySelectorAll('button')].filter(b => /jouer ensemble|à plusieurs/i.test(b.textContent) && b.offsetParent).length, vu: localStorage.getItem('dock-spot-vu'), gl: window.__gl.getContext().getError() }; });
  assert(!g.piouz, 'l\'échelle Piouz est encore là'); assert(g.decor && g.test && !g.gl, 'spot mal chargé : ' + JSON.stringify(g)); assert(!g.duo, 'le multijoueur est proposé au lac'); assert(!g.vu, 'un lac ouvert par son adresse compte comme un choix');
  await partieLac(page); const r = await page.evaluate(() => { const t = window.__dockTest(); return { libre: !!(t.lb && t.lb.libre), ticket: !(t.lb && t.lb.tk && t.lb.tk.err === 'libre'), duo: !!t.duo, H: Math.max(...Array.from({ length: 80 }, (_, i) => Math.abs(window.__seaH(-40 + i, -8 - i*0.5, t.fT) + 0.4))) }; });
  assert(r.libre && !r.ticket && !r.duo, 'partie comptée au classement : ' + JSON.stringify(r)); assert(r.H < 0.05, 'le lac n\'est pas plat : ' + r.H);
  /* retour à Maguelone par le même chemin que le joueur : tout revient */
  await page.evaluate(() => document.getElementById('tback').click()); await page.waitForFunction(() => !window.__dockTest()); await page.evaluate(k => { window.__pz = window.__spot().piouz; window.__lac = window.__spot().root; window.__spotSet(''); }, spot); await page.waitForFunction(() => !window.__spot(), null, { timeout: 15000 });
  const m = await page.evaluate(() => { let mer = null; window.__scene.traverse(o => { if (!mer && o.material && o.material.uniforms === window.__seaU && /float h\(vec2 p\)/.test(o.material.vertexShader)) mer = o.material; }); return { piouz: window.__pz.visible, lac: !!window.__lac.parent, mer: !!mer && !/float sil\(vec2 p\)/.test(mer.vertexShader) }; }); assert(m.piouz && !m.lac && m.mer, 'retour à Maguelone incomplet : ' + JSON.stringify(m)); await done(ctx, page);
});
test('lacs : l\'écran reste vivant pendant qu\'un lac se prépare, et on passe d\'un spot à l\'autre sans recharger', async () => {
  const ctx = await newCtx('lacs-ouvre'); const page = await ctx.newPage(); await page.goto(SITE + '/dock.html?debug=1&lang=fr&mute=1&mode=carve&alea=0&lb=' + LB, { waitUntil: 'load' }); await page.waitForSelector('#boot', { state: 'detached', timeout: 40000 });
  const r = await page.evaluate(async () => { const O = []; for (const k of ['aix', 'annecy', 'carnon', 'aix', '']) { let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await window.__spotSet(k); on = false; O.push([k, n, (window.__spot() || {}).name || '']); await new Promise(f => setTimeout(f, 250)); } return O; });
  console.log('      ' + JSON.stringify(r)); /* le lac se fabrique en une dizaine de morceaux : au moins 6 images dessinées en route */ for (const k of [0, 1]) assert(r[k][1] >= 6, r[k][0] + ' : écran figé pendant la préparation, ' + r[k][1] + ' image(s)'); for (const [k, , n] of r) assert(k === n, 'spot demandé ' + (k || 'maguelone') + ', affiché ' + (n || 'maguelone')); await done(ctx, page);
});
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : la vague dessinée est exactement celle du jeu', async () => {
  const ctx = await newCtx('lac-vague-' + spot, { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, spot); const r = [], gr = [];
  await page.evaluate(() => { const S = window.__spot(); S.tick = () => 0; S.depart(4); S.RUN.att = 0; S.RUN.t0 = 1000; });
  for (const t of [1007.3, 1012.4, 1019, 1027.9, 1036.5, 1049]) { const b = await page.evaluate(t => { const b = window.__spot().pose(t); return { x: b.x, z: b.z, ux: b.ux }; }, t), P = []; for (let i = 0; i < 100; i++) P.push([b.x - b.ux*(i*37 % 91 - 5), b.z + (i*53 % 61) - 30]); r.push(...await hauteurs(page, P, t)); const g = await page.evaluate(t => { const g = window.__spot().promoP(t); return { x: g.x, z: g.z, ux: g.ux, uz: g.uz }; }, t), G = []; for (let i = 0; i < 100; i++) { const u = i*41 % 185 - 12, a = (i*53 % 167) - 83; /* toute la portée du V, des deux côtés */ G.push([g.x - g.ux*u - g.uz*a, g.z - g.uz*u + g.ux*a]); } gr.push(...await hauteurs(page, G, t)); } r.push(...gr); assert(Math.max(...gr.map(x => x.jeu)) - Math.min(...gr.map(x => x.jeu)) > 0.6, 'pas de grosse vague à comparer');
  const pire = r.reduce((a, b) => Math.abs(b.gpu - b.jeu) > Math.abs(a.gpu - a.jeu) ? b : a), h = r.map(x => x.jeu); console.log('      écart le plus grand ' + (Math.abs(pire.gpu - pire.jeu)*100).toFixed(2) + ' cm, eau de ' + Math.min(...h).toFixed(2) + ' à ' + Math.max(...h).toFixed(2) + ' m');
  assert(Math.max(...h) - Math.min(...h) > 0.4, 'pas de sillage à comparer'); assert(Math.abs(pire.gpu - pire.jeu) < 0.02, 'eau dessinée ' + pire.gpu.toFixed(3) + ' m, eau du jeu ' + pire.jeu.toFixed(3) + ' m en ' + pire.p); await done(ctx, page);
});
test('lacs : le bateau tourne en ovale, toujours à 35 km/h', async () => {
  const ctx = await newCtx('lac-ovale', { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, 'annecy');
  const r = await page.evaluate(() => { const S = window.__spot(); S.tick = () => 0; S.RUN.att = 0; S.RUN.t0 = 1000; const P = [], tour = S.OV.P/S.OV.v, n = v => +v.toFixed(2); for (let t = 1005; t <= 1005 + tour + 1e-6; t += tour/400) { const b = S.bateau(t); P.push([b.x, b.z, b.ux, b.uz]); } const v = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])/(tour/400)*3.6), cap = Math.max(...P.slice(1).map((p, i) => Math.acos(Math.min(1, p[2]*P[i][2] + p[3]*P[i][3]))*57.3)), dir = Math.min(...P.slice(1).map((p, i) => { const dx = p[0] - P[i][0], dz = p[1] - P[i][1], l = Math.hypot(dx, dz); return (dx*p[2] + dz*p[3])/l; })), X = P.map(p => p[0]), Z = P.map(p => p[1]);
    return { tour: n(tour), vmin: n(Math.min(...v)), vmax: n(Math.max(...v)), cap: n(cap), dir: n(dir), ferme: n(Math.hypot(X[0] - X[400], Z[0] - Z[400])), x: [n(Math.min(...X)), n(Math.max(...X))], z: [n(Math.min(...Z)), n(Math.max(...Z))], choc: n(Math.min(...P.map(p => S.contour(p[0], p[1])))) }; });
  console.log('      ' + JSON.stringify(r)); assert(r.vmin > 34.5 && r.vmax < 35.2, 'pas à 35 km/h'); assert(r.ferme < 0.05, 'le tour ne se referme pas'); assert(r.cap < 5 && r.dir > 0.99, 'le bateau pivote d\'un coup ou avance de travers'); assert(r.x[0] < -70 && r.x[1] > 70 && r.z[1] > -45 && r.z[0] < -78, 'ce n\'est pas un ovale devant le ponton'); assert(r.choc > 25, 'le bateau passe trop près du ponton'); await done(ctx, page);
});
/* barreur des tests : garde le rider sur la face de la vague qui part vers le bord, sans jamais pomper (cap limité à 70° par seconde) */
const SURF = async ({ a0, v0, dur, vague }) => { const S = window.__spot(), T = () => window.__dockTest(), att = window.__att, K = 0.36, C = 1/Math.hypot(1, K), cri0 = S.CRI.n; T().swim = T().crashA = null; S.RUN.att = 0; const t0r = T().fT - 13.2; S.RUN.t0 = t0r; const b = { ...S.bateau(T().fT + 1e-6) }; if (!vague) S.RUN.t0 = T().fT + 500;
  window.__dockFly(b.x + a0/K - 2.4, S.OV.z1 + a0 + 1.8/C, Math.atan2(0.80, -0.60)); { const t = T(); t.om = 0; t.v = v0; } const t0 = T().fT, x0 = T().x, z0 = T().z, w0 = T().wkT || 0, O = { cris: [], bras: 0, bulle: 0 }; let last = t0, vm = 0;
  while (T().fT - t0 < dur && !T().swim && !T().crashA) { const te = T(), dt = te.fT - last; last = te.fT; vm = Math.max(vm, te.v*3.6); const r1 = (S.OV.v*(te.fT - t0r - S.OV.ta/2) + S.OV.s0) % S.OV.P, u = r1 + 2.4 - (S.OV.h - te.x), s = (te.z - S.OV.z1 - K*u)*C, be = Math.max(0.25, Math.min(1.25, 0.95 + (s - 1.8)*0.35)), dx = -0.339*Math.cos(be) - 0.941*Math.sin(be), dz = 0.941*Math.cos(be) - 0.339*Math.sin(be), hv = Math.atan2(-dx, -dz), d = Math.atan2(Math.sin(hv - te.h), Math.cos(hv - te.h)); te.h += Math.max(-1.2*dt, Math.min(1.2*dt, d)); te.om = 0;
    const B = document.getElementById('lacyeah'); if (B && +B.style.opacity === 1) { const q = B.getBoundingClientRect(); if (O.cris.at(-1) !== B.textContent) O.cris.push(B.textContent); if (q.left > 0 && q.right < innerWidth && q.top > 0 && q.bottom < innerHeight) O.bulle++; else O.hors = [q.left, q.top].map(Math.round); } O.bras = Math.max(O.bras, S.EQ.k()); await att(16); }
  return { ...O, tenu: +(T().fT - t0).toFixed(1), m: +Math.hypot(T().x - x0, T().z - z0).toFixed(0), vmax: +vm.toFixed(0), sillage: +((T().wkT || 0) - w0).toFixed(1), n: S.CRI.n - cri0, chute: T().crashA ? 'choc' : T().swim ? 'nage' : '' }; };
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : le bateau passe, prévient, sa vague porte le rider sans pomper, et l\'équipage crie « yeah »', async () => {
  const ctx = await newCtx('lac-bateau-' + spot, { width: 900, height: 560 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
  /* 1. le rider décolle et attend sur place : le bateau démarre, passe devant le ponton, et un message prévient ; personne ne crie tant qu'il ne surfe pas */
  const r = await page.evaluate(async () => { const S = window.__spot(), T = () => window.__dockTest(), att = window.__att, O = { msg: '' }, t0 = T().fT; while (T().fT - t0 < 25 && O.passe === undefined) { T().swim = T().crashA = null; window.__dockFly(-0.9, -8, 0); T().om = 0; await att(100); const b = S.bateau(T().fT), m = document.getElementById('toast'); if (m.classList.contains('on') && /ses vagues arrivent/.test(m.textContent)) O.msg = m.textContent; if (b.x < 0 && b.r1 >= 0 && b.k > 0.9) O.passe = +(T().fT - t0).toFixed(1); } O.cris = S.CRI.n; return O; });
  /* 2. sur la vague ; puis même départ, même vitesse, sans vague : il retombe */
  if (spot === 'aix') await page.evaluate(() => window.__att(5000)); /* laisse passer l'aviron qui est sur la ligne de départ */
  const avec = await page.evaluate(SURF, { a0: 12, v0: 4.8, dur: 9, vague: true }), sans = await page.evaluate(SURF, { a0: 12, v0: 4.8, dur: 9, vague: false });
  console.log('      ' + spot + ' ' + JSON.stringify({ r, avec, sans })); assert(r.passe > 5 && r.passe < 20, 'le bateau ne passe pas à temps : ' + r.passe); assert(r.msg, 'le joueur n\'est pas prévenu'); assert(r.cris === 0, 'l\'équipage crie sans raison');
  assert(avec.tenu >= 8.9 && avec.m > 50 && avec.sillage > 4 && avec.vmax > 24, 'la vague ne porte pas : ' + JSON.stringify(avec)); assert(avec.n >= 2 && avec.cris.length >= 2 && avec.cris.some(c => /YEAH/.test(c)) && avec.bras > 0.8, 'l\'équipage ne crie pas : ' + JSON.stringify(avec)); assert(avec.bulle > 20 && !avec.hors, 'bulle hors de l\'écran : ' + JSON.stringify(avec)); assert(sans.tenu < 7.5 && sans.n === 0, 'sans vague, il devrait retomber en silence : ' + JSON.stringify(sans)); await done(ctx, page);
});
/* retour Paul (vidéo d'un vrai bateau) : « souvent il y a 2, 3, 4, 5, 6 ondes à choper ». Un rider automatique est posé devant chaque crête et ne pompe jamais : les deux bateaux en laissent plusieurs de chaque côté. « C'est en V inversé, il n'y a pas de vague à rider parallèle et derrière le bateau » : tout droit derrière la poupe, l'eau reste presque plate. « C'est mieux très loin » : la 6e vague du gros porte encore */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : chaque bateau laisse une série de vagues, et plusieurs portent le rider sans pomper', async () => {
  const ctx = await newCtx('lac-serie-' + spot, { width: 480, height: 300 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), { GV, GO, W, OV } = S, T = () => window.__dockTest(), now = () => window.__seaU.t.value, dt = 1/60, K = W.K, C = W.C; window.__dockHold(true); S.tick = () => 0; S.AV.forEach(o => { o.zc = 900; }); /* avirons rangés : on mesure la vague, pas les chocs */
    const cretes = (f, a, b) => { let n = 0; for (let q = a; q <= b; q += 0.25) { const h = f(q); if (h > 0.06 && h > f(q - 0.25) && h >= f(q + 0.25)) n++; } return n; };
    const un = (pose, cap) => { const t = T(); t.swim = t.crashA = t.takeoff = null; t.done = false; const q = pose(); window.__dockFly(q.x, q.z, q.h); t.v = q.v; t.om = 0; t.sta = 80; const p0 = t.pumps, n0 = t.falls || 0; let D = 0, sur = 0; while (D < 9 && (t.falls || 0) === n0 && !T().swim && !T().crashA) { const h = cap(t), d = Math.atan2(Math.sin(h - t.h), Math.cos(h - t.h)); t.h += Math.max(-1.3*dt, Math.min(1.3*dt, d)); t.om = 0; window.__dockTemps(1, 1000*dt); D += dt; if (t.sill) sur += dt; } return [+D.toFixed(1), +sur.toFixed(1), t.pumps - p0, ...(D < 9 ? [(T().crashA && JSON.stringify(T().crashA).slice(0, 90)) || [...document.querySelectorAll('.pop')].map(e => e.textContent).join(' | ')] : [])]; };
    const gros = [], dedans = [], petit = []; for (const k of [1, -1]) for (let n = 1; n < (k > 0 ? 7 : 4); n++) { const w0 = (2*Math.PI*n + GV.P0 - 1)/GV.kc/(GV.cw - GV.ca*GV.R), a0 = GV.R*w0; S.placer(118); window.__dockTemps(1, 16); (k > 0 ? gros : dedans).push(un(() => ({ x: S.promoP(now()).x + w0 - GV.B, z: GO.z1 + k*a0, h: Math.PI/2, v: 5.5 }), t => { const w = t.x - S.promoP(now()).x + GV.B, a = k*(t.z - GO.z1), f = GV.kc*(GV.cw*w - GV.ca*a) - GV.P0 - 2*Math.PI*n + 1; return Math.PI/2 + k*Math.max(-0.7, Math.min(0.9, (GV.R*w - a)*0.12 - f*0.35)); })); }
    /* eau derrière les deux poupes : hauteur de creux à crête, sur sa ligne droite */
    const plat = (B, L, M, h) => { let a = 9, b = -9; for (let u = L; u < M; u += 0.5) for (const e of [-1, 0, 1]) { const q = h(B.x - B.ux*u, B.z + e); a = Math.min(a, q); b = Math.max(b, q); } return +(b - a).toFixed(2); }; S.placer(118); window.__dockTemps(1, 16); S.RUN.att = 0; S.RUN.t0 = now() - 15; const derriere = [plat(S.promoP(now()), 18, 100, (x, z) => S.hG(x, z, now())), plat(S.bateau(now()), 5, 45, (x, z) => S.hS(x, z, { ...S.bateau(now()), r2: -1 /* sans les vagues du passage précédent, sur l'autre ligne droite */ }))];
    for (const sans of [0, 1]) for (let n = 0; n < (sans ? 1 : 3); n++) { const a0 = 10 + 2*n, s0 = 1.8 - 9*n, u = (a0 - s0/C)/K, al = 34 + K*a0, r1 = al + u - W.B, age = (r1 + OV.P - OV.s0)/OV.v + OV.ta/2, T0 = now() - age; S.RUN.att = 0; petit.push(un(() => { S.RUN.t0 = now() + (sans ? 500 : -age); return { x: OV.h - al, z: OV.z1 + a0, h: Math.atan2(0.80, -0.60), v: 4.9 }; }, t => { const q = (OV.v*(now() - T0 - OV.ta/2) + OV.s0) % OV.P, s = (t.z - OV.z1 - K*(q + W.B - OV.h + t.x))*C + 9*n, be = Math.max(0.25, Math.min(1.25, 0.95 + (s - 1.8)*0.35)); return Math.atan2(0.339*Math.cos(be) + 0.941*Math.sin(be), 0.339*Math.sin(be) - 0.941*Math.cos(be)); })); }
    const b = { k: 1, D: 100, s: 130, r1: 130, r2: -1 }; return { crGros: cretes(w => S.grosse(w - GV.B, GV.R*w, 1), 6, 125), crPetit: cretes(a => S.hS(OV.h - 32, OV.z1 + a, b), 2, 46), gros, dedans, petit: petit.slice(0, 3), sans: petit[3], derriere }; });
  console.log('      ' + spot + ' [secondes tenues sur 9, dans le sillage, pumps] ' + JSON.stringify(r)); assert(r.crGros >= 5 && r.crPetit >= 3, 'pas assez de vagues : ' + JSON.stringify(r)); for (const [q, L] of [['gros bateau, côté', r.gros], ['gros bateau, côté intérieur', r.dedans], ['petit bateau', r.petit]]) L.forEach((v, i) => assert(v[0] >= 8.9 && v[1] > 6 && v[2] === 0, q + ', vague ' + (i + 1) + ' : elle ne porte pas : ' + JSON.stringify(v))); assert(r.sans[0] < 5, 'sans vague, il devrait retomber : ' + JSON.stringify(r.sans)); assert(r.derriere.every(h => h < 0.12), 'une vague juste derrière la poupe : ' + r.derriere); await done(ctx, page);
});
/* relecture du 01/01/2027 : l'eau sautait de 26 cm sur la première crête, tout près du petit bateau. On balaie l'eau en travers, tous les 2 cm, de l'étrave à 45 m derrière */
test('lacs : aucune marche dans l\'eau autour du petit bateau', async () => {
  const ctx = await newCtx('lac-marche', { width: 480, height: 300 }), page = await ctx.newPage(); await auLac(page, 'aix');
  const r = await page.evaluate(() => { const S = window.__spot(), { OV } = S, b = { k: 1, D: 100, s: 60, r1: 60, r2: -1 }; let pire = 0, ou = null, haut = 0; for (let u = 2; u < 46; u += 1) { const x = OV.h - (60 + S.W.B - u); let h0 = null; for (let a = 0; a < 26; a += 0.02) { const h = S.hS(x, OV.z1 + a, b); haut = Math.max(haut, h); if (h0 !== null && Math.abs(h - h0) > pire) { pire = Math.abs(h - h0); ou = [u, +a.toFixed(2)]; } h0 = h; } } return { pire: +(pire*100).toFixed(2), ou, haut: +haut.toFixed(2) }; });
  console.log('      [plus grand écart en cm sur 2 cm d\'eau, où, plus haute crête] ' + JSON.stringify(r)); assert(r.haut > 0.2, 'pas de vague mesurée'); assert(r.pire < 1, 'marche dans l\'eau : ' + JSON.stringify(r)); await done(ctx, page);
});
/* retour Paul (01/01/2027) : « on se fait doubler aussi par les vagues de bateau, même avec un foil de 1300 ». Le petit bateau va à 35 km/h : le rider était bloqué à 1,9 fois sa vitesse de décollage (23 km/h). Rider automatique calé sur une vague, sans pomper */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : sur la vague d\'un bateau, on avance aussi vite qu\'elle, même avec une grande aile', async () => {
  const ctx = await newCtx('lac-allure-' + spot, { width: 480, height: 300 }), R = await Promise.all(['Alpine Foil RSX 1400 G2', 'Takoon Pump One 2000'].map(async aile => { const page = await ctx.newPage(); await auLac(page, spot); assert(await page.evaluate(a => window.__dockGoW(a), aile), 'aile introuvable : ' + aile); await partieLac(page, true);
    return page.evaluate(aile => { const S = window.__spot(), { GV, GO, W, OV } = S, T = () => window.__dockTest(), now = () => window.__seaU.t.value, dt = 1/60, K = W.K, C = W.C; window.__dockHold(true); S.tick = () => 0; S.AV.forEach(o => { o.zc = 900; });
      const un = (pose, cap, sec) => { const t = T(); t.swim = t.crashA = t.takeoff = null; t.done = false; const q = pose(); window.__dockFly(q.x, q.z, q.h); t.v = q.v; t.om = 0; t.sta = 80; const p0 = t.pumps, n0 = t.falls || 0; let D = 0, V = 0, n = 0, dos = 0; while (D < sec && (t.falls || 0) === n0 && !T().swim && !T().crashA) { const h = cap(t), d = Math.atan2(Math.sin(h - t.h), Math.cos(h - t.h)); t.h += Math.max(-1.3*dt, Math.min(1.3*dt, d)); t.om = 0; window.__dockTemps(1, 1000*dt); D += dt; if (D > 2){ V += t.v*3.6; n++; } if (t.onBack) dos += dt; } return { tenu: +D.toFixed(1), moy: +(V/Math.max(1, n)).toFixed(1), dos: +dos.toFixed(1), pumps: t.pumps - p0 }; };
      const a0 = 8, s0 = 1.8, u = (a0 - s0/C)/K, al = 20 + K*a0, r1 = al + u - W.B, age = (r1 + OV.P - OV.s0)/OV.v + OV.ta/2, T0 = now() - age; S.RUN.att = 0;
      const petit = un(() => { S.RUN.t0 = now() - age; return { x: OV.h - al, z: OV.z1 + a0, h: Math.PI/2 + 0.35, v: 7 }; }, t => { const q = (OV.v*(now() - T0 - OV.ta/2) + OV.s0) % OV.P, s = (t.z - OV.z1 - K*(q + W.B - OV.h + t.x))*C; return Math.PI/2 + Math.max(-0.5, Math.min(1.1, 0.345 - (s - 1.8)*0.30)); }, 7);
      const w0 = (4*Math.PI + GV.P0 - 1)/GV.kc/(GV.cw - GV.ca*GV.R); S.placer(75); window.__dockTemps(1, 16); const gros = un(() => ({ x: S.promoP(now()).x + w0 - GV.B, z: GO.z1 + GV.R*w0, h: Math.PI/2, v: 5.5 }), t => { const w = t.x - S.promoP(now()).x + GV.B, a = t.z - GO.z1, f = GV.kc*(GV.cw*w - GV.ca*a) - GV.P0 - 4*Math.PI + 1; return Math.PI/2 + Math.max(-0.7, Math.min(0.9, (GV.R*w - a)*0.12 - f*0.35)); }, 9); return { aile, decollage: +(T().vl*3.6).toFixed(1), petit, gros }; }, aile); }));
  console.log('      ' + spot + ' ' + JSON.stringify(R)); for (const r of R) { assert(r.petit.moy > 26 && r.petit.moy < 38 && r.petit.tenu >= 6.9 && r.petit.pumps === 0, 'le petit bateau nous laisse sur place : ' + JSON.stringify(r)); assert(r.gros.moy > 18.5 && r.gros.moy < 27 && r.gros.tenu >= 8.9 && r.gros.pumps === 0, 'le gros bateau nous laisse sur place : ' + JSON.stringify(r)); } await ctx.close();
});
/* 🛳️ idée de Paul (01/01/2027) : « un spot où il faut suivre le gros bateau pendant 2 minutes et faire un max de points en récoltant les bonus le long du parcours » */
const CRO = ['cr10', 'cr25', 'crs', 'crc', 'crk', 'crf', 'gros'];
/* demande de Paul (01/01/2027) : « les mêmes capacités à faire des tournants dans les petites vagues de bateau ». Robot aux touches, sans pomper : il vire en bas de la vague, puis en haut, 40° de chaque côté du cap de la vague. Avant, il s'arrêtait au bout de 5 s derrière le petit bateau */
for (const aile of ['Alpine Foil RSX 1400 G2', 'Alpine Foil DW 1180', 'Takoon Flare 1050']) test('lacs, ' + aile + ' : virages en haut et en bas de la vague d\'un bateau, sans pomper', async () => {
  const ctx = await newCtx('lac-virages', { width: 480, height: 300 }), page = await ctx.newPage(); await auLac(page, 'annecy'); assert(await page.evaluate(a => window.__dockGoW(a), aile), 'aile introuvable : ' + aile); await partieLac(page, true);
    const r = await page.evaluate(() => { const S = window.__spot(), T = () => window.__dockTest(), KE = window.__dockKeys, now = () => window.__seaU.t.value, dt = 1/60, { GV, GO, W, OV } = S, K = W.K, C = W.C; window.__dockHold(true); T().manual = true; S.tick = () => 0; S.AV.forEach(o => { o.zc = 900; });
      const a0 = 8, u = (a0 - 1.8/C)/K, al = 20 + K*a0, r1 = al + u - W.B, age = (r1 + OV.P - OV.s0)/OV.v + OV.ta/2, w0 = (4*Math.PI + GV.P0 - 1)/GV.kc/(GV.cw - GV.ca*GV.R);
      /* pos : place sur la vague, 0 = crête, 1 = creux devant ; base : cap qui suit la crête */
      const un = (pose, pos, base, sec) => { const t = T(); t.swim = t.crashA = t.takeoff = t.pumpUp = t.speedUp = null; t.done = false; const q = pose(); window.__dockFly(q.x, q.z, q.h); t.v = q.v; t.om = 0; t.sta = 80; t.tAng = t.tBank = t.tDir = 0; t.lastPump = -1e9; const n0 = t.falls || 0, c0 = t.turns || 0, p0 = t.pumps; let D = 0, V = 0, n = 0, perdu = 0, dir = 1;
        while (D < sec && (t.falls || 0) === n0 && !T().swim && !T().crashA) { const e = pos(t); if (dir > 0 && e > 0.8) dir = -1; else if (dir < 0 && e < 0.1) dir = 1; const h = base + dir*40*Math.PI/180, d = Math.atan2(Math.sin(h - t.h), Math.cos(h - t.h)); KE.l = d > 0.05; KE.r = d < -0.05; window.__dockTemps(1, 1000*dt); D += dt; V += t.v*3.6; n++; if (t.sill && e < 1.7 && e > -1) perdu = 0; else if ((perdu += dt) > 1.5) break; } KE.l = KE.r = false; return { tenu: +(D - perdu).toFixed(1), moy: Math.round(V/n), carves: (t.turns || 0) - c0, pumps: t.pumps - p0 }; };
      let T0; S.RUN.att = 0; const petit = un(() => { S.RUN.t0 = now() - age; T0 = now() - age; return { x: OV.h - al, z: OV.z1 + a0, h: Math.PI/2 + 0.35, v: 8.5 }; }, t => { const q = (OV.v*(now() - T0 - OV.ta/2) + OV.s0) % OV.P; return (t.z - OV.z1 - K*(q + W.B - OV.h + t.x))*C/4.5; }, Math.PI/2 + 0.345, 9);
      S.placer(75); window.__dockTemps(1, 16); const gros = un(() => ({ x: S.promoP(now()).x + w0 - GV.B, z: GO.z1 + GV.R*w0, h: Math.PI/2, v: 5.8 }), t => { const w = t.x - S.promoP(now()).x + GV.B, a = t.z - GO.z1; return -(GV.kc*(GV.cw*w - GV.ca*a) - GV.P0 - 4*Math.PI)/Math.PI; }, Math.PI/2, 12); return { petit, gros }; });
    console.log('      ' + aile + ' ' + JSON.stringify(r)); assert(r.petit.tenu > 7.5 && r.petit.carves >= 2 && !r.petit.pumps, aile + ', petit bateau : ' + JSON.stringify(r.petit)); assert(r.gros.tenu > 10 && r.gros.carves >= 2 && !r.gros.pumps, aile + ', gros bateau : ' + JSON.stringify(r.gros)); await ctx.close();
});
/* retour de Paul (01/01/2027) : « avec l'Orca 1250 derrière le bateau, j'ai pas réussi à faire des mini-virages, l'impression d'avoir une aile de 1700 ». Repère : un rider filmé derrière un bateau à vapeur change de côté toutes les 0,9 s. Robot aux touches, sans pomper : il change de côté dès que son cap a tourné d'une quinzaine de degrés. Avant : 1,3 s */
test('lacs, GP Orca 1250 : petits virages rapides sur la vague des deux bateaux, sans pomper, au rythme d\'un vrai rider', async () => {
  const ctx = await newCtx('lac-mini', { width: 480, height: 300 }), page = await ctx.newPage(); await auLac(page, 'annecy'); assert(await page.evaluate(() => window.__dockGoW('F4 Foils GP Orca 1250')), 'aile introuvable'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), T = () => window.__dockTest(), KE = window.__dockKeys, now = () => window.__seaU.t.value, dt = 1/60, D2 = 180/Math.PI, { GV, GO, W, OV } = S, K = W.K, C = W.C; window.__dockHold(true); T().manual = true; S.tick = () => 0; S.AV.forEach(o => { o.zc = 900; });
    const a0 = 8, u = (a0 - 1.8/C)/K, al = 20 + K*a0, r1 = al + u - W.B, age = (r1 + OV.P - OV.s0)/OV.v + OV.ta/2, w0 = (4*Math.PI + GV.P0 - 1)/GV.kc/(GV.cw - GV.ca*GV.R);
    const un = (pose, pos, base, sec) => { const t = T(); t.swim = t.crashA = t.takeoff = t.pumpUp = t.speedUp = null; t.done = false; const q = pose(); window.__dockFly(q.x, q.z, q.h); t.v = q.v; t.om = 0; t.sta = 80; t.tAng = t.tBank = t.tDir = 0; t.lastPump = -1e9; const n0 = t.falls || 0, p0 = t.pumps; let D = 0, V = 0, n = 0, perdu = 0, dir = 1, cotes = 0, t1 = 0;
      while (D < sec && (t.falls || 0) === n0 && !T().swim && !T().crashA) { const e = pos(t), b = base - Math.max(-0.35, Math.min(0.35, (e - 0.45)*0.5)), h = Math.atan2(Math.sin(t.h - b), Math.cos(t.h - b))*D2; if (dir*h > 13.5) { dir = -dir; cotes++; t1 = D; } KE.l = dir > 0; KE.r = dir < 0; window.__dockTemps(1, 1000*dt); D += dt; V += t.v*3.6; n++; if (t.sill && e < 1.7 && e > -1) perdu = 0; else if ((perdu += dt) > 1.5) break; } KE.l = KE.r = false; return { tenu: +(D - perdu).toFixed(1), rythme: +(t1/Math.max(1, cotes)).toFixed(2), cotes, moy: Math.round(V/n), pumps: t.pumps - p0 }; };
    let T0; S.RUN.att = 0; const petit = un(() => { S.RUN.t0 = now() - age; T0 = now() - age; return { x: OV.h - al, z: OV.z1 + a0, h: Math.PI/2 + 0.345, v: 8.5 }; }, t => { const q = (OV.v*(now() - T0 - OV.ta/2) + OV.s0) % OV.P; return (t.z - OV.z1 - K*(q + W.B - OV.h + t.x))*C/4.5; }, Math.PI/2 + 0.345, 9);
    S.placer(75); window.__dockTemps(1, 16); const gros = un(() => ({ x: S.promoP(now()).x + w0 - GV.B, z: GO.z1 + GV.R*w0, h: Math.PI/2, v: 5.8 }), t => { const w = t.x - S.promoP(now()).x + GV.B, a = t.z - GO.z1; return -(GV.kc*(GV.cw*w - GV.ca*a) - GV.P0 - 4*Math.PI)/Math.PI; }, Math.PI/2, 12); return { petit, gros }; });
  console.log('      ' + JSON.stringify(r)); for (const [n, x, s, m] of [['petit', r.petit, 8.5, 1.15], ['gros', r.gros, 11.5, 1.1]]) assert(x.tenu > s && x.rythme < m && x.cotes >= 7 && x.moy > 18 && !x.pumps, n + ' bateau : ' + JSON.stringify(x)); await done(ctx, page);
});
/* « plus vifs dès maintenant » (Paul, 01/01/2027) : même réponse en mer et au lac. Les ailes vives ne changent pas, l'ordre des ailes reste le même, et les autres modes gardent la réponse d'avant */
test('maniabilité : en Carve, en mer comme au lac, les ailes moyennes et grandes répondent plus vite, dans le même ordre ; les autres modes ne changent pas', async () => {
  const lis = async (spot, mode, ailes) => { const ctx = await newCtx('mania', { width: 480, height: 300 }), page = await ctx.newPage(), O = []; if (spot) await auLac(page, spot); else await open(page, { lang: 'fr', mode }); for (const a of ailes) { assert(await page.evaluate(a => window.__dockGoW(a), a), 'aile introuvable : ' + a); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => window.__dockTest() && window.__dockTest().L, null, { timeout: 30000 }); O.push(await page.evaluate(() => { const t = window.__dockTest(), r = { m: t.m, R: t.L.Rmin, tau: t.L.tau }; window.__dockDefiExit(); return r; })); assert(await page.evaluate(() => !window.__dockTest()), 'la partie ne se ferme pas'); } await done(ctx, page); return O; };
  const A = ['Takoon Flare 1050', 'F4 Foils GP Orca 1250', 'Alpine Foil RSX 1400 G2'], mer = await lis(null, 'carve', A), lac = await lis('annecy', 'carve', A), loin = await lis(null, 'loin', [A[1]]), f = m => 1.4 + 6.5*(1 - m/100), g = m => 0.12 + 0.55*(1 - m/100), pareil = (a, b) => Math.abs(a - b) < 1e-9;
  assert(loin[0].m < 50 && pareil(loin[0].R, f(loin[0].m)) && pareil(loin[0].tau, g(loin[0].m)), 'un autre mode a changé : ' + JSON.stringify(loin));
  for (const [n, L] of [['mer', mer], ['lac', lac]]) { assert(L[0].m >= 70 && pareil(L[0].R, f(L[0].m)), n + ', une aile vive a changé : ' + JSON.stringify(L[0])); assert(L[1].m === loin[0].m && L[1].R < 0.8*loin[0].R && L[1].tau < 0.8*loin[0].tau, n + ', pas plus vive : ' + JSON.stringify([loin[0], L[1]])); assert(L[0].R < L[1].R && L[1].R < L[2].R && L[0].tau < L[1].tau && L[1].tau < L[2].tau, n + ', ordre des ailes perdu : ' + JSON.stringify(L)); }
});
test('croisière : le bateau attend le rider, file droit 2 minutes à 20 km/h, et la vague dessinée est celle du jeu dès le départ', async () => {
  const ctx = await newCtx('croisiere-route', { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, 'croisiere'); await partieLac(page, false);
  const r = await page.evaluate(() => { const S = window.__spot(), t = window.__dockTest(), now = () => window.__seaU.t.value; window.__dockHold(true); const x0 = S.promoP(now()).x; window.__dockTemps(120, 1000/60); const x1 = S.promoP(now() + 1e-4).x; window.__dockFly(-1, -20, 0); window.__dockTemps(1, 16); const t0 = now(), P = [1, 4, 10, 60, 119].map(d => { const b = S.promoP(t0 + d); return [d, +(x1 - b.x).toFixed(1), b.uz, +b.z.toFixed(1)]; }); return { x0, x1, P, t0, petit: S.bat.visible, coque: S.heurt ? 1 : 0, an: S.CRO.AN.length, d: S.CRO.AN.map(o => +S.contour(o.x, o.z).toFixed(1)).reduce((a, b) => Math.min(a, b)), libre: S.CRO.AN.every(o => S.fixe(o.x, o.z) > 6) }; });
  console.log('      ' + JSON.stringify(r)); assert(r.x0 === r.x1, 'le bateau part sans nous'); assert(!r.petit, 'le petit bateau est encore là'); assert(r.P.every(q => q[2] === 0 && q[3] === r.P[0][3]), 'il tourne avant la fin : ' + JSON.stringify(r.P)); const v = (r.P[4][1] - r.P[2][1])/109*3.6; assert(Math.abs(v - 20) < 0.3, 'vitesse ' + v); assert(r.P[0][1] < 1, 'départ trop brusque'); assert(r.d > 25 && r.libre, 'anneau trop près du bord ou d\'un obstacle : ' + r.d);
  const H = []; await page.evaluate(() => { window.__spot().tick = () => 0; }); for (const d of [3, 8, 20, 61, 110]) { const b = await page.evaluate(t => { const b = window.__spot().pose(t) && window.__spot().promoP(t); return { x: b.x, z: b.z }; }, r.t0 + d), G = []; for (let i = 0; i < 110; i++) G.push([b.x + (i*41 % 185) - 12, b.z + (i*53 % 167) - 83]); H.push(...await hauteurs(page, G, r.t0 + d)); }
  const pire = H.reduce((a, b) => Math.abs(b.gpu - b.jeu) > Math.abs(a.gpu - a.jeu) ? b : a), h = H.map(x => x.jeu); console.log('      écart le plus grand ' + (Math.abs(pire.gpu - pire.jeu)*100).toFixed(2) + ' cm, eau de ' + Math.min(...h).toFixed(2) + ' à ' + Math.max(...h).toFixed(2) + ' m'); assert(Math.max(...h) - Math.min(...h) > 0.5, 'pas de vague à comparer'); assert(Math.abs(pire.gpu - pire.jeu) < 0.02, 'eau dessinée ' + pire.gpu + ', eau du jeu ' + pire.jeu + ' en ' + pire.p); await done(ctx, page);
});
test('croisière : anneaux, série complète, canards dorés et objectifs se valident une seule fois ; après une chute, on repart sur la vague ; 2 minutes puis carte de fin', async () => {
  const ctx = await newCtx('croisiere-jeu', { width: 800, height: 500 }), page = await ctx.newPage(); await auLac(page, 'croisiere'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), T = () => window.__dockTest(), now = () => window.__seaU.t.value, O = {}, { GV, GO } = S, fait = k => T().objPaid.includes(k); window.__dockHold(true); S.AV.forEach(o => { o.zc = 900; }); T().objPaid = T().objPaid || []; const va = (x, z) => { const t = T(); t.swim = t.crashA = t.takeoff = null; window.__dockFly(x, z, Math.PI/2); t.v = 5.6; window.__dockTemps(1, 16); };
    /* le temps passe, le rider reste à côté du bateau, sur l'eau libre d'anneaux */ const suit = s => { for (let i = 0; i < 2*s; i++) { const b = S.promoP(now()), t = T(); t.swim = t.crashA = t.takeoff = null; window.__dockFly(b.x + 30, GO.z1 + 44, Math.PI/2); window.__dockTemps(30, 1000/60); } }; suit(24); const A = S.CRO.AN, s0 = T().score; T().falls = T().falls || 0; va(A[0].x + 0.3, A[0].z); O.un = [T().an, Math.round(T().score - s0)]; va(A[0].x + 0.2, A[0].z); O.encore = T().an; va(A[1].x + 0.3, A[1].z + 3.4); O.aCote = T().an; for (let i = 1; i < 8; i++) { const a = T().score; va(A[i].x + 0.3, A[i].z); O.gain = Math.round(T().score - a); } O.serie = fait('crs'); O.dix0 = fait('cr10'); suit(20); for (const i of [16, 17]) { const a = T().score; va(A[i].x + 0.3, A[i].z); O.orange = Math.round(T().score - a); } O.dix = fait('cr10');
    /* canards : un à la fois, derrière le bateau */
    const c0 = T().score, can = S.VIE.canard; va(can.position.x, GO.z1); O.canard = [Math.round((T().score - c0)/1000), T().can, fait('crc')]; suit(22); va(can.position.x, GO.z1); O.canard2 = T().can; window.__dockTemps(90, 1000/60); O.plus = can.visible;
    /* les deux côtés, puis loin du bateau : rider posé sur la face, comme dans le jeu */
    const te = T(), n = 6, w = q => (2*Math.PI*q + GV.P0 - 1)/GV.kc/(GV.cw - GV.ca*GV.R), sur = (c, q, k) => { for (let i = 0; i < k; i++) { const b = S.promoP(now()); te.x = b.x + w(q) - GV.B; te.z = GO.z1 + c*GV.R*w(q); S.suivi(te, 0.1, true, now()); } }; sur(1, 2, 2); O.cote1 = fait('crk'); sur(-1, 2, 2); O.cotes = fait('crk'); O.loin0 = fait('crf'); sur(-1, n, 52); O.loin = fait('crf'); O.dist = Math.round(w(n));
    /* trop loin : on le dit, puis chute ; on repart du bon côté, sans points offerts */
    { const b = S.promoP(now()); O.zone = [S.loin(b.x + 60, GO.z1 - 30), S.loin(b.x + 172, GO.z1), S.loin(b.x + 222, GO.z1)].map(Math.round); va(b.x + 180, GO.z1 - 30); window.__dockTemps(3, 16); O.msg = document.getElementById('shore').textContent; va(S.promoP(now()).x + 240, GO.z1 - 30); window.__dockTemps(2, 16); O.tombe = T().lastFall; O.adieu = [...document.querySelectorAll('.pop')].map(e => e.textContent).join('|'); } T().wasLow = true; window.__dockTemps(60*7, 1000/60); O.offert = /RATTRAP/.test(document.getElementById('pops').textContent); { const b = S.promoP(now()), t = T(); O.retour = { dist: Math.round(t.x - b.x), cote: Math.round(t.z - GO.z1), vole: !t.takeoff && !t.swim && t.v > t.vl, sill: t.sill }; }
    window.__dockTemps(60*125, 1000/60); O.fin = !!T().done; return O; });
  const fin = await page.evaluate(() => document.getElementById('tcap').textContent); console.log('      ' + JSON.stringify(r) + ' | ' + fin);
  assert(r.un[0] === 1 && r.un[1] >= 500 && r.un[1] < 560, 'premier anneau : ' + r.un); assert(r.encore === 1 && r.aCote === 1, 'anneau compté deux fois ou en passant à côté'); assert(r.serie && r.gain >= 5500 && r.gain < 8100, 'série de 8 : ' + r.gain); assert(r.orange >= 1000 && r.orange < 3100 && !r.dix0 && r.dix, 'anneaux orange ou objectif 10 anneaux'); assert(r.canard[0] >= 10 && r.canard[1] === 1 && r.canard[2] && r.canard2 === 2 && !r.plus, 'canards : ' + JSON.stringify(r)); assert(!r.cote1 && r.cotes && !r.loin0 && r.loin, 'les deux côtés, ou loin du bateau : ' + JSON.stringify(r));
  assert(r.zone[0] < 190 && r.zone[1] > 190 && r.zone[1] < 240 && r.zone[2] > 240, 'zone : ' + r.zone); assert(/bateau/.test(r.msg) && r.tombe === 'far', 'trop loin : ' + r.msg + ' ' + r.tombe); assert(/bateau/.test(r.adieu) && !/Piouz/.test(r.adieu), 'message de chute : ' + r.adieu); assert(r.retour.vole && r.retour.dist > 5 && r.retour.dist < 90 && r.retour.cote < -5, 'reprise après une chute : ' + JSON.stringify(r.retour)); assert(!r.offert, 'la reprise après une chute donne le bonus « RATTRAPÉ »'); assert(r.fin && /⭕ 10\/32/.test(fin), 'carte de fin : ' + fin); await done(ctx, page);
});
/* retour Paul (01/01/2027) : « la montagne était coupée quand on regarde en arrière vers la fin du run ». La rive s'arrêtait à 340 m, à plat coupé, 30 m de haut */
test('croisière : la rive et le coteau suivent tout le parcours et descendent jusqu\'à l\'eau au bout, jamais coupés net', async () => {
  const ctx = await newCtx('croisiere-rive', { width: 480, height: 300 }), page = await ctx.newPage(); await auLac(page, 'croisiere');
  const r = await page.evaluate(() => { const S = window.__spot(), { GO } = S, v = new window.__THREE.Vector3(), H = {}; let bout = 0; S.root.updateMatrixWorld(true); S.root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.material.alphaTest > 0 /* la montagne du fond */ || !m.geometry.attributes.position || m.geometry.attributes.iP) return; const P = m.geometry.attributes.position; if (P.count < 300) return; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (v.z < 31 || v.z > 131 || v.x > 0) continue; bout = Math.min(bout, v.x); const k = Math.round(-v.x/40)*40; H[k] = Math.max(H[k] || 0, v.y); } }); return { fin: Math.round(GO.x - GO.h), bout: Math.round(bout), H: Object.fromEntries(Object.entries(H).map(([k, h]) => [k, +h.toFixed(1)])) }; });
  console.log('      [fin de la ligne du bateau, bout de la rive, hauteur tous les 40 m] ' + JSON.stringify(r)); const K = Object.keys(r.H).map(Number).sort((a, b) => a - b); assert(r.bout < -1100, 'la rive s\'arrête trop tôt : ' + r.bout); for (let x = 40; x <= 880; x += 40) assert(r.H[x] > 15, 'trou dans le coteau à ' + x + ' m'); assert(r.H[K[K.length - 1]] < 3, 'coteau coupé net au bout : ' + r.H[K[K.length - 1]] + ' m de haut'); await done(ctx, page);
});
/* demande de Paul du 01/01/2027, d'après la relecture : les premiers anneaux arrivaient avant la vague, et la fin était vide */
test('croisière : la vague arrive aux premiers anneaux à peu près en même temps que le rider, et pas de longue attente avant', async () => {
  const ctx = await newCtx('croisiere-debut', { width: 800, height: 500 }), page = await ctx.newPage(); await auLac(page, 'croisiere'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), { GO } = S, now = () => window.__seaU.t.value; window.__dockHold(true); S.AV.forEach(o => { o.zc = 900; }); window.__dockFly(-1, -14, Math.PI/2); window.__dockTemps(1, 16); const t0 = now(), O = [];
    for (const c of [1, -1]) { const o = S.CRO.AN.filter(o => o.c === c).sort((a, b) => b.x - a.x)[0]; let s = 0; while (s < 60 && !S.surGrosse(o.x, o.z, t0 + s)) s += 0.1; O.push({ c, x: o.x, vague: +s.toFixed(1), rider: +(Math.hypot(o.x + 1, o.z + 6)/6.3).toFixed(1) }); } return { O, dernier: Math.min(...S.CRO.AN.map(o => o.x)) }; });
  console.log('      ' + JSON.stringify(r)); for (const o of r.O) assert(o.vague - o.rider < 5, 'le rider attend la vague ' + (o.vague - o.rider).toFixed(1) + ' s au premier anneau : ' + JSON.stringify(o)); await done(ctx, page);
});
test('croisière : arche d\'arrivée des deux côtés du bateau, +10 000 une seule fois, atteignable même après un départ raté, et ses pieds font tomber', async () => {
  const ctx = await newCtx('croisiere-arche', { width: 800, height: 500 }), page = await ctx.newPage(); await auLac(page, 'croisiere'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), T = () => window.__dockTest(), now = () => window.__seaU.t.value, O = {}, { GO, CRO } = S, AR = CRO.AR, va = (x, z, n = 1) => { const t = T(); t.swim = t.crashA = t.takeoff = null; window.__dockFly(x, z, Math.PI/2); t.v = 5.6; window.__dockTemps(n, 16); }; window.__dockHold(true); S.AV.forEach(o => { o.zc = 900; });
    /* posée selon le temps qui reste au départ du bateau : un rider 60 m derrière lui y passe entre 4 et 10 s avant la fin */
    va(-1, -14); const b0 = S.promoP(now()).x; O.marge = [118, 100, 70].map(reste => { CRO.poser(reste); return +(reste - 2 - (b0 + 60 - AR.x)/GO.v).toFixed(1); }); CRO.poser(118); O.x = Math.round(AR.x); O.apres = AR.x < Math.min(...CRO.AN.map(o => o.x));
    const suit = X => { for (let i = 0; i < 400 && S.promoP(now()).x > X - 45; i++) { const b = S.promoP(now()), t = T(); t.swim = t.crashA = t.takeoff = null; window.__dockFly(b.x + 40, GO.z1 + 50, Math.PI/2); window.__dockTemps(30, 1000/60); } }; CRO.poser(60); const X = AR.x; suit(X); T().arc = 0; T().arT = 0;
    va(X + 70, GO.z1 + 50); O.toast = document.getElementById('toast').textContent; va(X + 0.5, GO.z1 + 8); O.milieu = T().arc || 0; va(X + 0.5, GO.z1 + 52); O.dehors = T().arc || 0;
    let s = T().score; va(X + 0.3, GO.z1 + 30); O.passe = [T().arc, Math.round(T().score - s), (T().objPaid || []).includes('cra'), document.getElementById('pops').textContent, document.getElementById('toast').classList.contains('on')]; s = T().score; va(X + 0.3, GO.z1 - 30); O.encore = Math.round(T().score - s); T().arc = 0; va(X + 0.3, GO.z1 - 30); O.large = T().arc;
    va(X + 4, GO.z1 + 19, 60); O.pied = [T().lastFall, document.body.innerText.includes('PIED DE L')]; return O; });
  console.log('      ' + JSON.stringify(r)); assert(r.marge.every(m => m >= 4 && m <= 10), 'arche hors de portée ou trop tôt : ' + r.marge); assert(r.apres, 'arche avant les derniers anneaux'); assert(/arche/.test(r.toast), 'consigne : ' + r.toast); assert(!r.milieu && !r.dehors, 'comptée en passant à côté'); assert(r.passe[0] === 1 && r.passe[1] >= 12000 && r.passe[1] < 13500 && r.passe[2] && /ARRIV/.test(r.passe[3]) && !r.passe[4], 'passage : ' + JSON.stringify(r.passe)); assert(r.encore < 1500 && r.large === 1, 'payée deux fois, ou pas côté large : ' + JSON.stringify(r)); assert(r.pied[1], 'pied de l\'arche traversé : ' + r.pied); await done(ctx, page);
});
test('croisière : objectifs et textes dans les 5 langues, hors classement', async () => {
  const vus = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) { const ctx = await newCtx('croisiere-' + l, { width: 800, height: 500 }), page = await ctx.newPage(); await auLac(page, 'croisiere', { lang: l }); const g = await page.evaluate(() => ({ an: window.__spot().root.children.some(o => o.isInstancedMesh && o.count === window.__spot().CRO.AN.length && o.visible), menu: [...document.querySelectorAll('#spick button')].map(b => b.textContent).join('|') })); await partieLac(page);
    const r = await page.evaluate(P => { const S = window.__spot(), t = window.__dockTest(); return { bouton: S.T.glTip.replace(/^\S+ /, '').replace(/ ?: ?\{n\}$/, ''), L: t.objList, T: P.map(k => S.T[k]).concat(['go', 'far', 'farA', 'pFarA', 'pFar', 'scE', 'capC', 'zod', 'cote', 'ser', 'aim', 'sc'].map(k => S.T[k]), S.T.hi.croisiere, ...S.T.prof) }; }, CRO); for (const k of CRO) assert(r.L.includes(k), l + ' : objectif absent ' + k); assert(!r.L.some(k => ['trav', 'jet', 'yeah', 'salut', 'bouees', 'surfer'].includes(k)), l + ' : objectif impossible ici ' + r.L); assert(r.T.every(x => typeof x === 'string' && x.length > 3 && !/undefined|—/.test(x)), l + ' : texte manquant ' + JSON.stringify(r.T)); assert(!g.an, l + ' : les anneaux gênent au garage'); assert(r.T.some(x => x.includes(r.bouton)), l + ' : la Prof cite un bouton qui n\'existe pas : ' + r.bouton); assert(g.menu.split('|').length === 7, 'cartes du menu des spots : ' + g.menu); vus[l] = r.T; await done(ctx, page); }
  const L = Object.keys(vus); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const m = vus[L[i]].filter((x, k) => x === vus[L[j]][k]); assert(!m.length, L[i] + ' et ' + L[j] + ' : textes non traduits ' + JSON.stringify(m)); }
});
/* relecture Fable (01/01/2027) : à 80 m devant le bateau, l'alerte disait « le bateau s'éloigne : rattrape-le ! » puis « le bateau est parti sans toi » */
test('croisière : ses paliers de score sont plus hauts que sur les autres lacs, et le texte dit les mêmes', async () => {
  for (const [spot, lang, P] of [['croisiere', 'fr', [30000, 60000, 90000]], ['croisiere', 'de', [30000, 60000, 90000]], ['annecy', 'fr', [5000, 12000, 20000]]]) { const ctx = await newCtx('paliers-' + spot + lang, { width: 800, height: 500 }), page = await ctx.newPage(); await auLac(page, spot, { lang }); const noms = await page.evaluate(() => { document.getElementById('objg').click(); return document.getElementById('objp').textContent; }); await partieLac(page, true);
    const r = await page.evaluate(P => { const T = () => window.__dockTest(), fait = k => ((JSON.parse(localStorage.getItem('dock-obj') || '{}'))[T().objKey] || []).includes(k), O = []; P.forEach((p, i) => { for (const s of [p - 2500, p + 10]) { const t = T(); t.swim = t.crashA = t.takeoff = t.pumpUp = null; window.__dockFly(0, -50, Math.PI/2); t.manual = true; t.v = t.vl*1.2; t.score = s; window.__dockTemps(1, 16); O.push(fait('s' + (i + 1))); } }); return O; }, P);
    assert(r.join() === 'false,true,false,true,false,true', spot + ' : paliers ' + r); const n = noms.replace(/[\s.,\u202f\u00a0]/g, ''); if (n) assert(P.every(p => n.includes(String(p))), spot + ' ' + lang + ' : textes ' + noms.slice(0, 120)); else throw new Error('liste des objectifs vide'); await done(ctx, page); }
});
test('croisière : loin devant le bateau on dit de l\'attendre, loin derrière de le rattraper, et la chute dit la même chose', async () => {
  const ctx = await newCtx('croisiere-devant', { width: 800, height: 480 }), page = await ctx.newPage(); await auLac(page, 'croisiere'); await partieLac(page, true);
  const r = await page.evaluate(() => { window.__dockHold(true); const t = window.__dockTest(), S = window.__spot(), O = {}, B = () => S.promoP(window.__seaU.t.value), al = document.getElementById('shore'); S.AV.forEach(o => { o.zc = 900; }); window.__dockFly(0, -52, Math.PI/2); window.__dockTemps(120, 50);
    for (const [nom, d] of [['devant', -1], ['derriere', 1]]) { let alerte = '', k = 0; for (let e = 40; e < 400 && !alerte; e += 4) { t.swim = t.crashA = null; window.__dockFly(B().x + d*e, B().z + 16, Math.PI/2); t.v = 5.6; window.__dockTemps(1, 16); if (al.classList.contains('on') && !/⚠️/.test(al.textContent)) { alerte = al.textContent; k = e; } } O[nom] = { alerte, m: k, chute: S.T.pFar }; } return O; });
  console.log('      ' + JSON.stringify(r)); assert(/attends le bateau/.test(r.devant.alerte) && /semé le bateau/.test(r.devant.chute), 'devant : ' + JSON.stringify(r.devant)); assert(/rattrape-le/.test(r.derriere.alerte) && /parti sans toi/.test(r.derriere.chute), 'derrière : ' + JSON.stringify(r.derriere)); await done(ctx, page);
});
/* poids du dessin sur les lacs, pour rester fluide sur un petit appareil : même idée que Kühlungsborn et Carnon */
for (const tel of [false, true]) test('lacs : dessin léger sur les trois spots, ' + (tel ? 'téléphone' : 'ordinateur'), async () => {
  const R = {}; for (const spot of ['aix', 'annecy', 'croisiere']) { const ctx = await newCtx('leger-' + spot + tel, tel ? { width: 844, height: 390 } : { width: 1280, height: 720 }, false, tel), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
    R[spot] = await page.evaluate(() => { const t = window.__dockTest(), g = window.__gl; window.__dockHold(true); const O = { dessins: 0, triangles: 0 };
      for (const [x, z, h] of [[0, -30, 0], [0, -45, Math.PI/2], [-30, -45, -Math.PI/2], [0, -100, Math.PI]]) { t.swim = t.crashA = t.takeoff = null; window.__dockFly(x, z, h); window.__dockTemps(20, 16); window.__cam.updateMatrixWorld(); g.render(window.__scene, window.__cam); O.dessins = Math.max(O.dessins, g.info.render.calls); O.triangles = Math.max(O.triangles, Math.round(g.info.render.triangles)); } return O; }); await done(ctx, page); }
  console.log('      ' + JSON.stringify(R)); for (const k in R) assert(R[k].dessins > 5 && R[k].dessins <= 48 && R[k].triangles <= (tel ? 350000 : 800000), 'trop lourd : ' + JSON.stringify(R));   /* ombres comprises. Mesuré : 41 dessins au plus, 715 000 triangles sur ordinateur, 303 000 sur téléphone */
});
/* sur un lac, il n'y a ni houle ni série : le conseil de houle ne sort pas, et surfer la vague du bateau s'appelle « sillage du bateau » (02/01/2027) */
test('lacs : jamais de conseil de houle au décollage, et la vague du bateau porte son nom, dans les 5 langues ; à Maguelone le conseil reste', async () => {
  const NOM = { fr: 'SILLAGE DU BATEAU', en: 'BOAT WAKE', es: 'ESTELA DEL BARCO', it: 'SCIA DELLA BARCA', de: 'HECKWELLE' };
  /* le rider passe la vitesse de vol après le départ : c'est là que le conseil sortait */
  const decolle = page => page.evaluate(() => { const t = window.__dockTest(); window.__dockHold(true); t.swim = t.crashA = t.takeoff = null; t.manual = true; window.__dockFly(-0.9, -8, 0); t.readTip = 0; document.getElementById('toast').textContent = ''; t.pumpUp = { t0: performance.now() }; t.v = t.vl*1.2; t.sta = 100; window.__dockTemps(2, 16); return { vol: !t.pumpUp, conseil: document.getElementById('toast').textContent }; });
  for (const [l, spot] of [['fr', 'aix'], ['en', 'annecy'], ['es', 'aix'], ['it', 'annecy'], ['de', 'aix']]) { const ctx = await newCtx('lac-textes-' + l, { width: 900, height: 560 }), page = await ctx.newPage(); await auLac(page, spot, { lang: l }); await partieLac(page, true); const d = await decolle(page);
    await page.evaluate(() => { window.__pops = []; new MutationObserver(M => M.forEach(m => m.addedNodes.forEach(n => window.__pops.push(n.textContent)))).observe(document.getElementById('pops'), { childList: true }); });
    await page.evaluate(SURF, { a0: 3.1, v0: 5.6, dur: 6, vague: true }); const P = await page.evaluate(() => window.__pops), houle = Object.values(await page.evaluate(k => Object.fromEntries(Object.entries(window.DOCK_I18N).map(([l, d]) => [l, d.ui[k]])), 'pSwell'));
    console.log('      ' + l + ' ' + spot + ' ' + JSON.stringify([d, P])); assert(d.vol, l + ' : le décollage n\'a pas eu lieu'); assert(!d.conseil, l + ' : conseil de houle sur un lac : ' + d.conseil); assert(P.some(x => x.startsWith(NOM[l])), l + ' : la vague du bateau n\'a pas son nom : ' + P); assert(!P.some(x => houle.some(h => x.startsWith(h))), l + ' : surf de houle sur un lac : ' + P); await done(ctx, page); }
  const ctx = await newCtx('mer-conseil', { width: 900, height: 560 }), page = await ctx.newPage(); await page.addInitScript(ATT_LAC); await page.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', alea: '0' }); await partieLac(page); const m = await decolle(page); console.log('      maguelone ' + JSON.stringify(m)); assert(m.vol && /série/.test(m.conseil), 'le conseil de houle a disparu à Maguelone : ' + JSON.stringify(m)); await done(ctx, page);
});
/* le voile vert « bien placé » : une lueur au bord sur un lac, où l'on suit la vague du bateau longtemps ; en mer, inchangé */
test('voile vert : discret sur les lacs pendant qu\'on suit la vague du bateau, aussi fort qu\'avant en mer', async () => {
  const VOILE = () => { window.__vert = 0; const e = document.getElementById('vig'), f = window.__att; window.__att = async ms => { await f(ms); if (e.classList.contains('up')) window.__vert = Math.max(window.__vert, +e.style.opacity); }; }, L = {};
  for (const spot of ['aix', 'annecy']) { const ctx = await newCtx('voile-' + spot, { width: 900, height: 560 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true); await page.evaluate(VOILE); await page.evaluate(SURF, { a0: 3.1, v0: 5.6, dur: 6, vague: true }); L[spot] = await page.evaluate(() => window.__vert); await done(ctx, page); }
  const ctx = await newCtx('voile-mer', { width: 900, height: 560 }), page = await ctx.newPage(); await page.addInitScript(ATT_LAC); await page.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', alea: '0' }); await partieLac(page); await page.evaluate(VOILE);
  L.mer = await page.evaluate(async () => { const T = () => window.__dockTest(); T().swim = T().crashA = T().takeoff = null; T().manual = true; T().pumpUp = null; window.__dockFly(-10, -110, Math.PI); T().v = 7; const t0 = T().fT; while (T().fT - t0 < 12 && !T().swim && !T().crashA) { T().h = Math.PI; T().om = 0; T().sta = 100; T().v = Math.max(T().v, 6); await window.__att(16); } return window.__vert; });
  console.log('      ' + JSON.stringify(L)); for (const k of ['aix', 'annecy']) assert(L[k] > 0.1 && L[k] <= 0.3, k + ' : voile vert à ' + L[k]); assert(L.mer >= 0.6, 'voile vert de la mer : ' + L.mer); await done(ctx, page);
});
/* 🏰 étiquette du château et bulles du bateau : elles se rangent à côté des compteurs et des autres textes (02/01/2027 : « Bourdeau » passait sur la vitesse, « YEAH ! » sur le score, « ATTRAPE ! » sur « MIAM ! ») */
for (const [spot, lang, w, h, tel] of [['aix', 'fr', 568, 320, 1], ['annecy', 'de', 568, 320, 1], ['aix', 'de', 667, 375, 1], ['annecy', 'fr', 844, 390, 1], ['aix', 'es', 932, 430, 1], ['aix', 'fr', 1280, 720], ['annecy', 'it', 1000, 640]]) test('lacs, ' + spot + ' en ' + w + 'x' + h + ' : l\'étiquette du château et la bulle du bateau ne recouvrent ni les compteurs, ni les boutons, ni un autre texte', async () => {
  const ctx = await newCtx('lac-etiq-' + spot + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await auLac(page, spot, { lang }); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), T = () => window.__dockTest(), $ = i => document.getElementById(i), R = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, touche = (a, b) => a[2] > a[0] && b[2] > b[0] && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1; for (const i of ['dban', 'toast']) if ($(i)) $(i).style.display = 'none';
    const st = document.createElement('style'); st.textContent = '.pop{animation:none !important;}'; document.head.append(st); const C = { barre: $('tbar'), houle: $('nfswave'), score: document.querySelector('.nfs-score'), vitesse: document.querySelector('.nfs-gauge'), chrono: $('ntime'), gauche: $('tl'), droite: $('tr'), pump: $('tp') }, O = { etiq: 0, bulle: 0, fleches: 0, vus: 0, n: 0, F: {} };
    const note = (k, e) => { const a = R(e); if (a[0] < 0 || a[2] > innerWidth || a[1] < 0 || a[3] > innerHeight) O.F[k + ' hors de l\'écran'] = (O.F[k + ' hors de l\'écran'] || 0) + 1; for (const [c, q] of Object.entries(C)) if (q && getComputedStyle(q).display !== 'none' && touche(a, R(q))) { const s = k + ' sur ' + c; O.F[s] = (O.F[s] || 0) + 1; } for (const q of document.querySelectorAll('.pop, .slow.on, #ofeed.near div')) if (touche(a, R(q))) { const s = k + ' sur « ' + q.textContent.slice(0, 18) + ' »'; O.F[s] = (O.F[s] || 0) + 1; } };
    const P = ['', S.T.pSwell + '<em>+352</em>', S.T.in, S.T.miam + '<em>+500</em>'];
    for (const [x, z] of [[-0.9, -14], [30, -60], [-35, -50], [S.TV.x*0.5, S.TV.z*0.5]]) for (let a = 0; a < 24; a++) { const t = T(), hd = a*Math.PI/12; t.swim = t.crashA = t.takeoff = null; t.manual = true; t.pumpUp = null; t.done = false; t.tv = 0; t.tvI = 0; window.__dockFly(x, z, hd); t.om = 0; t.sta = 100;
      $('pops').innerHTML = P[a % 4] ? '<div class="pop" style="margin-left:' + (a % 3 - 1)*10 + 'px">' + P[a % 4] + '</div>' : ''; $('shore').classList.toggle('on', a % 5 === 1); if (a % 5 === 1) $('shore').textContent = S.T.wO;
      S.CRI.txt = S.T.y[a % S.T.y.length]; S.CRI.qui = a % 6 === 5 ? S.VIE.lanceur : null; if (S.CRI.qui) S.CRI.txt = S.T.hep; S.CRI.fin = window.__seaU.t.value*1000 + 1e6; for (let i = 0; i < 30; i++) { t.h = hd; t.v = 5.5; window.__dockTemps(1, 16); if (!$('shore').classList.contains('on') && a % 5 === 1) $('shore').classList.add('on'); } O.n++;
      const B = $('lacyeah'), G = $('lactrav'); if (+B.style.opacity > 0) { O.bulle++; note('bulle', B); } if (+G.style.opacity > 0) { O.etiq++; if (/◀|▶/.test(G.textContent)) O.fleches++; else O.vus++; note('étiquette', G); } S.CRI.fin = 0; window.__dockTemps(1, 16); }
    /* le texte d'aide sous la petite vague tient dans son cadre */ const W = R($('nfswave')); O.aide = []; for (const k of ['aim', 'face', 'climb']) { $('wlab').className = 'wlab' + (S.T[k].length > 24 ? ' lg' : ''); $('wl2').textContent = S.T[k]; const g = document.createRange(); g.selectNodeContents($('wl2')); const b = g.getBoundingClientRect(); O.aide.push([S.T[k], Math.round(Math.min(b.left - W[0], W[2] - b.right))]); } return O; });
  console.log('      ' + JSON.stringify(r)); assert(r.bulle >= r.n - 3 && r.etiq > r.n*0.5 && r.fleches > 5 && r.vus >= 2, 'textes absents : ' + JSON.stringify(r)); assert(!Object.keys(r.F).length, 'textes superposés : ' + JSON.stringify(r.F)); assert(r.aide.every(a => a[1] >= 2), 'texte d\'aide coupé : ' + JSON.stringify(r.aide)); await done(ctx, page);
});
/* accord de Paul (01/01/2027) : la dent du Chat, la montagne en face d'Aix, se voit en entier en partant vers le large : sommet sous la barre du haut, à côté du château, et une vraie pointe (avant : un mur vert qui montait derrière la barre) */
test('lacs, aix : la dent du Chat se voit en entier, entre la barre du haut et le château, sur ordinateur et téléphone', async () => {
  await Promise.all([[1280, 720, 0], [844, 390, 1], [568, 320, 1]].map(async ([w, h, tel]) => { const ctx = await newCtx('dent-' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await auLac(page, 'aix'); await partieLac(page, true);
    await page.waitForFunction(() => { let p = null; window.__spot().root.traverse(m => { if (m.userData.pret) p = m; }); return p && p.visible && p.material.map; }, null, { timeout: 20000 });
    const r = await page.evaluate(() => { const T = window.__THREE, S = window.__spot(), C = window.__cam; let P = null; S.root.traverse(m => { if (m.userData.pret) P = m; }); window.__dockFly(0, -30, 0); for (let i = 0; i < 90; i++) window.__dockTemps(1, 1000/60); C.updateMatrixWorld(); P.updateWorldMatrix(true, false);
      const pos = P.geometry.attributes.position, uv = P.geometry.attributes.uv, L = []; for (let i = 0; i < pos.count; i++) if (uv.getY(i) === 1) { const v = new T.Vector3().fromBufferAttribute(pos, i), az = Math.atan2(v.x, -v.z)*180/Math.PI, el = Math.atan2(v.y, Math.hypot(v.x, v.z))*180/Math.PI; v.applyMatrix4(P.matrixWorld); if (Math.abs(az) < 60) L.push({ az, el, u: uv.getX(i), v }); }
      const s = L.filter(q => Math.abs(q.az) < 32).sort((a, b) => b.el - a.el)[0], creux = d => Math.min(...L.filter(q => d*(q.az - s.az) > 0 && d*(q.az - s.az) < 22).map(q => q.el));
      const I = P.material.map.image, k = document.createElement('canvas'); k.width = 1; k.height = I.height; const c = k.getContext('2d'); c.drawImage(I, Math.min(I.width - 1, Math.floor(s.u*I.width)), 0, 1, I.height, 0, 0, 1, I.height); const X = c.getImageData(0, 0, 1, I.height).data; let haut = 0; while (haut < I.height && X[4*haut + 3] < 128) haut++;
      /* la vraie pointe : là où l'image commence, pas le haut du cadre */ const o = P.getWorldPosition(new T.Vector3()); s.v.y = o.y + (s.v.y - o.y)*(1 - haut/I.height); const e = s.v.clone().project(C), x = (e.x + 1)/2*innerWidth, y = (1 - e.y)/2*innerHeight;
      const ray = new T.Raycaster(C.position.clone(), s.v.clone().sub(C.position).normalize(), 0.5, 360), M = []; S.root.traverse(m => { if (m.isMesh && m !== P && !m.isSkinnedMesh && m.visible) M.push(m); }); const cache = ray.intersectObjects(M, false).map(q => Math.round(q.distance)).slice(0, 3);
      const sur = [...document.querySelectorAll('#tbar, .nfs-score, .nfs-gauge, #ntime, #lactrav, .dfp, [id$="bar"]')].filter(q => { const b = q.getBoundingClientRect(); return b.width && getComputedStyle(q).visibility !== 'hidden' && getComputedStyle(q).display !== 'none' && +getComputedStyle(q).opacity > 0.05 && x > b.left && x < b.right && y > b.top - 2 && y < b.bottom + 2; }).map(q => q.id || q.className);
      return { ecran: innerWidth + 'x' + innerHeight, az: Math.round(s.az), hauteur: +s.el.toFixed(1), x: Math.round(x), y: Math.round(y), gauche: +(s.el - creux(-1)).toFixed(1), droite: +(s.el - creux(1)).toFixed(1), image: +(1 - haut/I.height).toFixed(2), cache, sur }; });
    console.log('      ' + JSON.stringify(r)); assert(r.x > 0.05*w && r.x < 0.95*w && r.y > 8 && r.y < 0.35*h, 'le sommet sort de l\'écran : ' + JSON.stringify(r)); assert(!r.sur.length, 'le sommet est derrière un compteur : ' + JSON.stringify(r)); assert(!r.cache.length, 'le sommet est caché par le décor : ' + JSON.stringify(r)); assert(r.gauche > 2 && r.droite > 1.5, 'pas de pointe, un mur : ' + JSON.stringify(r)); assert(r.image > 0.85, 'l\'image et la ligne de crête ne vont plus ensemble : ' + JSON.stringify(r)); await done(ctx, page); }));
});
/* retour Paul (capture) : « ils ont des têtes vraiment irréalistes les mecs de la fondue ». En séparant la peinture du corps et celle de la tête (fluidité), les gens du décor avaient perdu la seconde : cheveux, yeux et lunettes couleur peau. On change la couleur des cheveux de chaque groupe : l'image de sa tête doit changer */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : les gens du décor et les rameurs ont une vraie tête, pas une statue couleur peau', async () => {
  const ctx = await newCtx('tetes-' + spot, { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, spot); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => !!window.__dockTest());
  /* les gens bougent et baissent la tête : on la regarde à quatre moments et on garde le meilleur (une tête pas peinte reste à 0) */
  let r = null; for (let z = 0; z < 4; z++) { const vue = await page.evaluate(z => { window.__dockHold(true); window.__dockTemps(z ? 47 : 1, 1000/60); const T = window.__THREE, gl = window.__gl, sc = window.__scene, N = 72, rt = new T.WebGLRenderTarget(N, N), cam = new T.PerspectiveCamera(26, 1, 0.1, 8), px = [new Uint8Array(4*N*N), new Uint8Array(4*N*N)], R = []; cam.layers.set(7); sc.traverse(o => { if (o.isLight) o.layers.enable(7); });
    const fond = sc.background, brume = sc.fog, av = gl.getRenderTarget(), C0 = new T.Color(); gl.getClearColor(C0); const A0 = gl.getClearAlpha(); sc.background = null; window.__dockHold(true); gl.setClearColor(0x000000, 0);
    window.__spot().root.traverse(m => { if (!m.isMesh || m.skeleton || !m.material.defines || !('CORPS' in m.material.defines)) return; const vu = []; for (let o = m; o; o = o.parent) { vu.push([o, o.visible]); o.visible = true; } m.updateWorldMatrix(true, false);
      const M = new T.Matrix4(), t = new T.Vector3(), f = new T.Vector3(); if (m.isInstancedMesh) { m.getMatrixAt(0, M); M.premultiply(m.matrixWorld); t.set(0, 0.62, 0).applyMatrix4(M); f.set(-1, 0, 0).transformDirection(M); } else { const P = m.geometry.attributes.iP, z = m.geometry.attributes.zone, h = m.geometry.attributes.position, K = m.geometry.attributes.iK.getZ(0); let n = 0; for (let k = 0; k < h.count; k++) if (z.getX(k) > 7.75 && z.getX(k) < 14) { t.x += h.getX(k); t.y += h.getY(k); t.z += h.getZ(k); n++; } t.multiplyScalar(K/n); t.applyAxisAngle(new T.Vector3(0, 1, 0), P.getW(0)); t.x += P.getX(0); t.y += P.getY(0); t.z += P.getZ(0); t.applyMatrix4(m.matrixWorld); f.set(-Math.sin(P.getW(0)), 0, -Math.cos(P.getW(0))).transformDirection(m.matrixWorld); }
      cam.position.copy(t).addScaledVector(f, 0.9); cam.position.y += 0.1; cam.lookAt(t); cam.updateMatrixWorld(); const iH = m.geometry.attributes.iH, vieux = iH && iH.array.slice(), U = m.material.userData.U, u0 = U.cHair.value.clone(); m.layers.enable(7);
      [[1, 0, 1], [0, 1, 0]].forEach((c, i) => { if (iH) { for (let k = 0; k < iH.count; k++) iH.setXYZ(k, ...c); iH.needsUpdate = true; } else U.cHair.value.set(...c); gl.setRenderTarget(rt); gl.clear(); gl.render(sc, cam); gl.readRenderTargetPixels(rt, 0, 0, N, N, px[i]); });
      let tete = 0, change = 0; for (let k = 0; k < 4*N*N; k += 4) { if (px[0][k + 3] < 128) continue; tete++; if (Math.abs(px[0][k] - px[1][k]) + Math.abs(px[0][k + 1] - px[1][k + 1]) + Math.abs(px[0][k + 2] - px[1][k + 2]) > 60) change++; }
      if (iH) { iH.array.set(vieux); iH.needsUpdate = true; } else U.cHair.value.copy(u0); m.layers.disable(7); vu.forEach(([o, v]) => { o.visible = v; }); R.push([m.name || 'rameurs', tete, +(100*change/Math.max(tete, 1)).toFixed(1)]); });
    gl.setRenderTarget(av); gl.setClearColor(C0, A0); sc.background = fond; sc.fog = brume; rt.dispose(); return R; }, z); r = r ? r.map((g, i) => vue[i][2] > g[2] ? vue[i] : g) : vue; }
  console.log('      ' + spot + ' [groupe, pixels, % de cheveux] ' + JSON.stringify(r)); assert(r.length >= 15 && r.some(g => g[0] === 'rameurs'), 'les gens du décor manquent : ' + r.length); assert(r.every(g => g[1] > 300), 'une tête n\'est pas dans l\'image : ' + JSON.stringify(r)); assert(r.every(g => g[2] > 8), 'une tête n\'est pas peinte : ' + JSON.stringify(r.filter(g => !(g[2] > 8)))); await done(ctx, page); });
/* relecture : au garage d'Aix, la table à fondue et ses convives cachaient le foil. On compte les points du foil à l'image, avec puis sans le décor, tout autour et de près comme de loin */
test('lacs, aix : au garage, le décor ne cache le foil sous aucun angle ; la table à fondue est bien là au départ', async () => {
  for (const [w, h, tel] of [[1280, 720, 0], [844, 390, 1], [568, 320, 1]]) { const ctx = await newCtx('aix-garage-' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await auLac(page, 'aix'); await page.waitForTimeout(1200);
    const r = await page.evaluate(tel => { const S = window.__spot(), g = window.__gl, c = window.__cam, sc = window.__scene, F = window.__dockFoil(), x = g.getContext(), W = x.drawingBufferWidth, H = x.drawingBufferHeight, lis = () => { g.render(sc, c); const b = new Uint8Array(W*H*4); x.readPixels(0, 0, W, H, x.RGBA, x.UNSIGNED_BYTE, b); return b; };
      /* le foil repeint en rose vif, sans lumière ni brume : ses points se reconnaissent à coup sûr */
      const rose = new window.__THREE.MeshBasicMaterial({ color: '#ff00ff', fog: false, toneMapped: false, side: 2 }), av = []; F.traverse(o => { if (o.isMesh) { av.push([o, o.material]); o.material = rose; } });
      const masque = () => { const a = lis(), M = new Uint8Array(W*H); let n = 0; for (let i = 0; i < W*H; i++) if (a[4*i] > 235 && a[4*i + 1] < 25 && a[4*i + 2] > 235) { M[i] = 1; n++; } return [M, n]; };
      const O = [], p0 = c.position.clone(), q0 = c.quaternion.clone(); for (const R of tel ? [0] : [3.6, 5.85, 7.1]) for (let k = 0; k < (R ? 12 : 1); k++) { if (R) { const a = k*Math.PI/6 + 0.424; c.position.set(R*Math.sin(a), 1.45, R*Math.cos(a)); c.lookAt(0, 1.2, 0); } c.updateMatrixWorld(true);
        const [vu] = masque(), v0 = S.root.visible; S.root.visible = false; const [tout, n] = masque(); S.root.visible = v0; let ca = 0; for (let i = 0; i < W*H; i++) if (tout[i] && !vu[i]) ca++; O.push({ R, k, n, cache: +(ca/Math.max(1, n)).toFixed(3) }); } for (const [o, m] of av) o.material = m; c.position.copy(p0); c.quaternion.copy(q0); return O; }, tel);
    const pire = r.reduce((a, b) => a.cache > b.cache ? a : b); console.log('      ' + w + 'x' + h + ' pire : ' + JSON.stringify(pire) + ', vues : ' + r.length + ', moyenne ' + (r.reduce((s, q) => s + q.cache, 0)/r.length).toFixed(3)); assert(r.every(q => q.n > 300), 'foil introuvable : ' + JSON.stringify(r)); assert(pire.cache < 0.12, w + 'x' + h + ' : le décor cache ' + Math.round(pire.cache*100) + ' % du foil ' + JSON.stringify(pire));
    /* départ : la table reprend sa place au bord du ponton avant la première image, et elle est dans le champ */
    if (!tel) { const d = await page.evaluate(async () => { const S = window.__spot(), t = S.root.getObjectByName('fondue'); if (!t) return null; const au = t.position.z, O = []; document.getElementById('test').click(); /* on regarde les 0,75 premières secondes de JEU : en comptant les images, une machine lente regardait bien plus tard, le rider déjà parti */ for (let i = 0, t0 = null; i < 900; i++) { await new Promise(k => requestAnimationFrame(k)); if (!window.__dockTest()) continue; const T = window.__seaU.t.value; if (t0 === null) t0 = T; O.push([+t.position.z.toFixed(2), window.__cam.position.distanceTo(new window.__THREE.Vector3(2.4, 1.45, 5.3)) < 0.5]); if (O.length >= 3 && T - t0 >= 0.75) break; } const p = new window.__THREE.Vector3(1.75, 1.2, 1.4).project(window.__cam); document.getElementById('tback').click(); await new Promise(k => setTimeout(k, 400)); return { au, images: O.length, saute: O.filter(q => q[1] && q[0] === 0).length, fin: O[O.length - 1], x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: p.z, retour: t.position.z }; });
      console.log('      ' + JSON.stringify(d)); assert(d && d.au > 9 && d.fin[0] === 0 && d.z < 1 && Math.abs(d.x) < 0.95 && Math.abs(d.y) < 0.9 && d.retour > 9, 'la table à fondue n\'est pas au départ : ' + JSON.stringify(d)); assert(d.saute === 0, 'la table apparaît devant le foil pendant ' + d.saute + ' images'); } await done(ctx, page); }
});
for (const [w, h, tel] of [[568, 320, 1], [844, 390, 1], [1280, 720], [1000, 640]]) test('deux messages de suite en ' + w + 'x' + h + ' : l\'ancien laisse la place au nouveau, sans se recouvrir', async () => {
  const ctx = await newCtx('deux-messages-' + w, { width: w, height: h }, false, !!tel), page = await ctx.newPage(); await auLac(page, 'aix'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), t = window.__dockTest(), T = S.T, O = { ensemble: 0, pire: 0, vus: [] }; t.swim = t.crashA = t.takeoff = null; t.manual = true; t.pumpUp = null; document.getElementById('pops').textContent = '';
    /* deux vrais messages du jeu : « mi-chemin », puis « grosse vague » 0,45 s après. Leur animation est avancée à la main, de 25 en 25 ms : une machine lente voit les mêmes instants qu'une rapide */ t.mi = t.tv = 0; t.x = S.TV.x*0.6; t.z = S.TV.z*0.6; S.suivi(t, 0.01, false, t.fT); { const p = S.promoP(t.fT); let a = null; for (let i = 14; i < 72 && !a; i += 2) for (const [dx, dz] of [[-i, 0.354*(i + 14)], [i, 0.354*(i + 14)], [-i, -0.354*(i + 14)], [i, -0.354*(i + 14)]]) if (S.surGrosse(p.x + dx, p.z + dz, t.fT)) { a = [p.x + dx, p.z + dz]; break; } t.x = a[0]; t.z = a[1]; t.grS = 2.99; t.grB = 0; S.suivi(t, 0.05, true, t.fT); }
    const P = [...document.querySelectorAll('.pop')].map((e, i) => { const [a] = e.getAnimations(); a.pause(); return [a, i ? 0 : 450]; }); for (let i = 0; i < 40; i++) { for (const [a, d] of P) a.currentTime = d + i*25; const L = [...document.querySelectorAll('.pop')].filter(e => +getComputedStyle(e).opacity > 0.12).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom, e.textContent]; }); for (const q of L) if (!O.vus.includes(q[4])) O.vus.push(q[4]); if (L.length > 1) { O.ensemble++; const [a, b] = L; O.pire = Math.max(O.pire, Math.round(Math.min(a[3], b[3]) - Math.max(a[1], b[1]))); } } return O; });
  console.log('      ' + JSON.stringify(r)); assert(r.vus.length === 2 && r.ensemble > 10, 'il manque un message : ' + JSON.stringify(r)); assert(r.pire <= 2, 'messages l\'un sur l\'autre de ' + r.pire + ' px'); await done(ctx, page);
});
test('lacs : le casse-croûte attrapé, « ATTRAPE ! » s\'efface devant « MIAM ! »', async () => {
  const ctx = await newCtx('lac-miam', { width: 568, height: 320 }, false, true), page = await ctx.newPage(); await auLac(page, 'aix'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), t = window.__dockTest(), B = document.getElementById('lacyeah'), O = { hep: 0, deux: 0, miam: 0 }, vus = []; new MutationObserver(M => M.forEach(m => m.addedNodes.forEach(n => vus.push(n)))).observe(document.getElementById('pops'), { childList: true }); t.swim = t.crashA = t.takeoff = null; t.manual = true; t.pumpUp = null; t.loinP = 1; window.__dockFly(-2, -22, 0.2); for (let i = 0; i < 220; i++) { t.v = 5; t.h = 0.2; t.sta = 60; window.__dockTemps(1, 16); const m = [...document.querySelectorAll('.pop')].some(e => e.textContent.startsWith(S.T.miam)), b = +B.style.opacity > 0 && B.textContent.includes(S.T.hep); if (b) O.hep++; if (m) O.miam++; if (m && b) O.deux++; } return O; });
  console.log('      ' + JSON.stringify(r)); assert(r.hep > 10 && r.miam > 10, 'casse-croûte absent : ' + JSON.stringify(r)); assert(!r.deux, '« ATTRAPE ! » et « MIAM ! » ensemble pendant ' + r.deux + ' images'); await done(ctx, page);
});
test('lacs, annecy : le ponton a la forme du vrai (terrasse ronde, bords courbes), et on se cogne dessus là où on le voit', async () => {
  const ctx = await newCtx('lac-ponton', { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, 'annecy');
  const r = await page.evaluate(() => { const S = window.__spot(), dans = [[0, 0], [5, 1], [-5, 1.5], [12, 4], [-20, 5], [-40, 3.2], [30, 2.5], [-70, -6]], eau = [[0, -2], [10, 1.2], [-12, 1], [20, 0], [-30, 2], [-70, -10], [38, 0]]; return { dans: dans.filter(p => S.contour(...p) >= 0), eau: eau.filter(p => S.contour(...p) <= 0), rive: [-90, -60, 0, 34, 60].map(x => +S.shoreZ(x).toFixed(1)) }; });
  assert(!r.dans.length, 'pas de ponton en ' + JSON.stringify(r.dans)); assert(!r.eau.length, 'ponton invisible en ' + JSON.stringify(r.eau)); assert(r.rive[2] > 8.5 && r.rive[0] < -5, 'la rive ne suit pas le ponton : ' + r.rive); await done(ctx, page);
});
/* retour de Paul : « lors de la chute au démarrage à Annecy, la personne traverse le bois » */
for (const spot of ['aix', 'annecy']) test('départ raté, ' + (spot || 'maguelone') + ' : le rider tombe dans l\'eau devant le départ, jamais à travers le bois ou la tôle', async () => {
  const ctx = await newCtx('plouf-' + (spot || 'maguelone'), { width: 640, height: 400 }), page = await ctx.newPage(); await ctx.addInitScript(l => { window.__LIEU = l; }, spot === 'carnon' ? spot : ''); if (/aix|annecy/.test(spot)) await auLac(page, spot); else await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9' });
  await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.takeoff && t.takeoff.phase === 'plouf'; }, null, { timeout: 30000, polling: 16 });
  const r = await page.evaluate(() => new Promise(ok => { const g = window.__dockH_.RUN.g.parent.position, y0 = g.y, P = [], t0 = performance.now(); let bas = 9; const f = () => { const tk = window.__dockTest().takeoff; if (!tk || tk.phase !== 'plouf' || performance.now() - t0 > 6000) return ok({ y0, P, bas, n: P.length }); bas = Math.min(bas, g.y); P.push([g.x, g.y, g.z]); requestAnimationFrame(f); }; f(); }));
  /* le bord du départ est à z = -1,2 : dès qu'il est nettement plus bas que le plateau, il doit être devant */
  const trav = r.P.filter(p => p[1] < r.y0 - 0.45 && p[2] > -1.2); console.log('      ' + (spot || 'maguelone') + ' : ' + r.n + ' images, le plus bas à ' + r.bas.toFixed(2) + ' m, ' + trav.length + ' dans le bois'); assert(r.n > 10 && r.bas < r.y0 - 0.45, 'pas de chute vue : ' + JSON.stringify({ n: r.n, bas: r.bas, y0: r.y0 })); assert(!trav.length, 'il traverse le départ en ' + JSON.stringify(trav[0])); await done(ctx, page);
});
/* demande de Paul : « ajouter de l'aviron qui se balade et bloque » */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : les avirons se baladent, ne touchent ni le ponton ni le bateau, et bloquent le passage', async () => {
  const ctx = await newCtx('lac-aviron-' + spot, { width: 900, height: 560 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), t0 = S.RUN.t0, O = { n: S.AV.length, v: [], pont: 99, bat: 99, entre: 99, cap: 1 }; let av = null; for (let t = t0; t < t0 + 160; t += 0.25) { const A = S.avirons(t).map(o => ({ x: o.x, z: o.z, ux: o.ux, uz: o.uz, L: o.L })), b = S.bateau(t); A.forEach((o, i) => { for (const k of [-0.5, 0, 0.5]) { const x = o.x + k*o.L*o.ux, z = o.z + k*o.L*o.uz; O.pont = Math.min(O.pont, S.contour(x, z)); O.bat = Math.min(O.bat, Math.hypot(x - b.x, z - b.z)); A.forEach((q, j) => { if (j > i) O.entre = Math.min(O.entre, S.coqueA({ ...q }, x, z)); }); } if (av) { const d = Math.hypot(o.x - av[i].x, o.z - av[i].z); O.v.push(d/0.25); O.cap = Math.min(O.cap, ((o.x - av[i].x)*o.ux + (o.z - av[i].z)*o.uz)/d); } }); av = A; } O.v = [Math.min(...O.v), Math.max(...O.v)].map(v => +v.toFixed(2)); for (const k of ['pont', 'bat', 'entre', 'cap']) O[k] = +O[k].toFixed(2); return O; });
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r.n >= 2, 'pas d\'aviron'); assert(r.v[0] > 2.5 && r.v[1] < 5, 'les avirons n\'avancent pas à une allure normale'); assert(r.pont > 4 && r.bat > 6 && r.entre > 4, 'un aviron touche quelque chose'); assert(r.cap > 0.9, 'un aviron avance de travers');
  /* droit dessus : prévenu, puis arrêté net avec le bon message */
  const c = await page.evaluate(async () => { const S = window.__spot(), T = () => window.__dockTest(), att = window.__att, O = { alerte: '' }; T().swim = T().crashA = null; const o = S.avirons(T().fT)[0]; window.__dockFly(o.x + o.ux*3.3*1.6, o.z + 9, 0); T().v = 5.5; T().om = 0; const n0 = T().falls || 0, t0 = T().fT; while (T().fT - t0 < 6 && (T().falls || 0) === n0) { O.alerte = O.alerte || S.alerte(T().x, T().z, -Math.sin(T().h), -Math.cos(T().h)); await att(16); } O.chute = (T().falls || 0) - n0; O.d = +S.coqueA(S.avirons(T().fT)[0], T().x, T().z).toFixed(1); await att(250); O.pops = [...document.querySelectorAll('.pop')].map(e => e.textContent).join(' | '); return O; });
  console.log('      ' + JSON.stringify(c)); assert(/Aviron/.test(c.alerte), 'aucune alerte avant le choc'); assert(c.chute === 1 && c.d < 3, 'on passe à travers l\'aviron : ' + JSON.stringify(c)); assert(/AVIRON/.test(c.pops), 'mauvais message : ' + c.pops); await done(ctx, page);
});
/* demande de Paul : plus de fun, plus de réalisme */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : les cygnes s\'écartent du rider, le gamin saute dans l\'eau et non dans le ponton, parapentes et bateau-promenade restent à leur place', async () => {
  const ctx = await newCtx('lac-vie-' + spot, { width: 900, height: 520 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page);
  const r = await page.evaluate(() => { const S = window.__spot(), V = S.VIE, te = window.__dockTest(), O = { cyg: 99, rive: 99, avi: 99, saut: 0 }; window.__dockHold(true); te.manual = true; te.swim = te.crashA = null; te.takeoff = false; const t0 = S.RUN.t0 + 5;
    /* 60 s tranquilles, puis le rider fonce sur eux : ils restent sur l'eau, loin du bois, et il ne les touche jamais */
    for (let i = 0; i < 1200; i++) { V.tick(0.05, t0 + i*0.05, 0, -60, false, te); for (const o of V.ois) { O.rive = Math.min(O.rive, S.d(o.x, o.z)); } } O.file = Math.max(...V.ois.slice(1).map((o, i) => Math.hypot(o.x - V.ois[i].x, o.z - V.ois[i].z)));
    const c = { x: V.ois[0].x, z: V.ois[0].z - 14 }; for (let i = 0; i < 100; i++) { c.z += 0.05*4.2; V.tick(0.05, t0 + 60 + i*0.05, c.x, c.z, false, te); for (const o of V.ois) O.cyg = Math.min(O.cyg, Math.hypot(o.x - c.x, o.z - c.z)); } O.fuite = Math.max(...V.ois.map(o => o.a)); O.pardon = [...document.querySelectorAll('.pop')].some(e => /cygnes/.test(e.textContent)) || te.score >= 0;
    /* la bombe : départ sur le bois, arrivée dans l'eau, devant le ponton */
    V.bombe(); const T1 = t0 + 80, g = V.gam.position; V.tick(0.02, T1, 0, -60, false, te); O.debut = +S.d(g.x, g.z).toFixed(1); let h = -9; for (let i = 0; i < 260; i++) { V.tick(0.02, T1 + i*0.02, 0, -60, false, te); if (V.gam.visible) { h = Math.max(h, g.y); if (g.y < 0.2) { O.dans = O.dans === undefined ? +S.contour(g.x, g.z).toFixed(1) : O.dans; } } } O.haut = +h.toFixed(1);
    O.promo = [999, 0]; for (let t = 0; t < 140; t += 1) { V.tick(0.05, T1 + 10 + t, 0, -60, false, te); const p = V.promo.position; O.promo = [Math.min(O.promo[0], -p.z), Math.max(O.promo[1], Math.abs(p.x))]; } for (const k of ['cyg', 'rive', 'file', 'fuite']) O[k] = +O[k].toFixed(2); O.promo = O.promo.map(Math.round); return O; });
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r.rive > 0.3, 'un cygne monte sur la rive ou le ponton'); assert(r.file < 4, 'les cygnes se dispersent'); assert(r.cyg > 0.9 && r.fuite > 0.8, 'le rider passe à travers un cygne'); assert(r.dans > 0.5 && r.haut > 1 && r.haut < 3.5, 'le gamin ne tombe pas dans l\'eau devant le ponton'); assert(r.promo[0] > 120 && r.promo[1] < 170, 'le bateau-promenade vient trop près ou sort du lac'); await done(ctx, page);
});
/* retours de Paul : « on peut passer à travers les structures gonflables », « ce bateau devrait produire une grosse vague, et si on le percute ça nous fait tomber », « fais-moi la même analyse sur Annecy » */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : rien de solide ne se traverse, dans toute la zone de jeu (seuls les roseaux, les cygnes qui s\'écartent et le canard à attraper)', async () => {
  const ctx = await newCtx('lac-solide-' + spot, { width: 480, height: 300 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
  /* tous les triangles dessinés entre 0,25 et 2 m au-dessus de l'eau, à plus de 1,2 m de ce que le jeu tient pour un obstacle */
  const r = await page.evaluate(() => { window.__dockHold(true); window.__dockTemps(1, 16); /* décor et obstacles au même instant */ const T = window.__THREE, S = window.__spot(), O = {}, I = new T.Matrix4(), P = new T.Vector3(), A = [0, 1, 2].map(() => new T.Vector3()), C = new T.Color(); let vus = 0; S.root.updateMatrixWorld(true);
    S.root.traverse(o => { if (!o.isMesh || o === S.eau || o === S.JET3.px) return; /* px : gouttes et fumée, rien de solide */ for (let q = o; q; q = q.parent) if (!q.visible) return; const a = o.geometry.attributes.position, c = o.geometry.attributes.color, aP = o.geometry.attributes.aP, ix = o.geometry.index, N = ix ? ix.count : a.count; if (!a || N > 400000) return;
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, I); I.premultiply(o.matrixWorld); } else I.copy(o.matrixWorld);
        for (let i = 0; i + 2 < N; i += 3) { for (let j = 0; j < 3; j++) { const v = ix ? ix.getX(i + j) : i + j; A[j].fromBufferAttribute(a, v); if (aP) { const cy = Math.cos(aP.getW(v)), sy = Math.sin(aP.getW(v)); A[j].set(A[j].x*cy + A[j].z*sy + aP.getX(v), A[j].y + aP.getY(v), -A[j].x*sy + A[j].z*cy + aP.getZ(v)); } A[j].applyMatrix4(I); }
          P.copy(A[0]).add(A[1]).add(A[2]).multiplyScalar(1/3); if (P.y < 0.25 || P.y > 2 || Math.hypot(P.x, P.z) > 238 || S.shoreZ(P.x) - P.z < 2) continue; vus++; if (S.rock(P.x, P.z) < 1.2 || S.d(P.x, P.z) < 1.5 || (S.name === 'aix' && Math.hypot(P.x - 137, P.z + 66) < 2.5)) continue;
          if (c) { const v = ix ? ix.getX(i) : i; C.setRGB(c.getX(v), c.getY(v), c.getZ(v)); } else C.copy(o.material.color || C); const n = C.getHexString() + ' vers ' + Math.round(P.x/8)*8 + ',' + Math.round(P.z/8)*8; O[n] = (O[n] || 0) + 1; } } }); return { vus, O }; });
  const mou = /^(9a7f4c|757b43|a58f5e|8c713a|fbfbf7|f07a1a|17181b|101114)/, dur = Object.entries(r.O).filter(([k]) => !mou.test(k)); console.log('      ' + spot + ' ' + r.vus + ' triangles, ' + Object.keys(r.O).length + ' zones molles'); assert(r.vus > 2000, 'le décor n\'a pas été lu'); assert(!dur.length, 'on passe à travers : ' + JSON.stringify(dur.slice(0, 8)));
  /* et chaque obstacle fait vraiment tomber, avec son message et une alerte avant */
  const c = await page.evaluate(() => { const S = window.__spot(), T = () => window.__dockTest(), O = [], vus = {}, fonce = (nom, x, z, X, Z) => { const l = Math.hypot(X - x, Z - z), t = T(); t.swim = t.crashA = t.takeoff = null; t.done = false; window.__dockFly(x, z, Math.atan2(-(X - x)/l, -(Z - z)/l)); t.v = 5.6; t.om = 0; const n0 = t.falls || 0; let al = ''; for (let i = 0; i < 300 && (t.falls || 0) === n0; i++) { t.sta = 100; t.v = Math.max(t.v, 5); window.__dockTemps(1, 16 + i % 3); const e = document.getElementById('shore'); if (e.classList.contains('on')) al = e.textContent; } O.push([nom, (t.falls || 0) - n0, al, [...document.querySelectorAll('.pop')].map(e => e.textContent).join(' | '), +S.rock(t.x, t.z).toFixed(1)]); };
    for (const g of S.FIXES) for (const f of g.F) { const cle = g.k === 'gon' ? 'gon' + f.x + ',' + f.z : g.k; if (vus[cle]) continue; vus[cle] = 1; const X = g.x + f.x, Z = g.z + f.z, D = g.k === 'ile' ? 24 : g.k === 'gon' ? 9 : 8; let b = g.k === 'digue' ? [X, Z - 10, 9] : g.k === 'cap' ? [S.TV.x + (X - S.TV.x)*0.2, S.TV.z + (Z - S.TV.z)*0.2, 9] : null; if (!b) for (let i = 0; i < 24; i++) { const x = X + D*Math.cos(i*Math.PI/12), z = Z + D*Math.sin(i*Math.PI/12), k = S.rock(x, z); if (S.d(x, z) > 6 && (!b || k > b[2])) b = [x, z, k]; } fonce(cle, b[0], b[1], X, Z); }
    S.placer(20); window.__dockTemps(1, 16); const B = S.promoP(window.__seaU.t.value); fonce('gros', B.x - 12, B.z + 12, B.x - 12, B.z); return O; });
  console.log('      ' + JSON.stringify(c.map(x => x[0] + ' ' + x[1]))); const M = { voil: /VOILIER/, bou: /BOUÉE/, gon: /GONFLABLES/, digue: /DIGUE/, ile: /PRESQU'ÎLE/, cap: /ROCHER DU CHÂTEAU/, gros: /GROS BATEAU/ }; for (const [k, n, al, pop] of c) { assert(n === 1, 'on traverse : ' + k); assert(M[k.replace(/[-\d.,]+$/, '')].test(pop), k + ' : mauvais message ' + pop); assert(/vire|gros bateau/.test(al), k + ' : pas d\'alerte avant le choc (' + al + ')'); } assert(c.some(x => x[0] === 'gros') && c.length >= (spot === 'aix' ? 15 : 4), 'obstacles manquants');
  /* les bateaux, eux, évitent tout */
  const m = await page.evaluate(() => { const S = window.__spot(), t0 = window.__seaU.t.value; let m = 99; for (let t = 0; t < 240; t += 0.5) { const c = S.promoP(t0 + t), b = S.bateau(t0 + t); for (const x of [-13, 0, 13]) m = Math.min(m, S.fixe(c.x + x*c.ux, c.z + x*c.uz)); m = Math.min(m, S.fixe(b.x, b.z)); for (const o of S.avirons(t0 + t)) for (const e of [-6, 0, 6]) m = Math.min(m, S.fixe(o.x + e*o.ux, o.z + e*o.uz)); } return +m.toFixed(1); });
  assert(m > 6, 'un bateau passe à ' + m + ' m d\'un obstacle'); await done(ctx, page);
});
/* « comme aller à un autre endroit où il faut pomper longtemps pour y arriver ? » : le château de Bourdeau à Aix, celui de Duingt à Annecy */
for (const [spot, nom] of [['aix', 'Bourdeau'], ['annecy', 'Duingt']]) test('lacs, ' + spot + ' : la traversée jusqu\'au château se fait en pompant sans tomber, avec une aile conseillée, et paie 20 000 points une seule fois', async () => {
  const ctx = await newCtx('lac-trav-' + spot, { width: 800, height: 480 }), page = await ctx.newPage(); await auLac(page, spot); await page.evaluate(() => window.__dockGoW('Alpine Foil RSX 1400 G2')); await partieLac(page, true);
  const r = await page.evaluate(() => { window.__dockHold(true); const S = window.__spot(), V = S.TV, t = window.__dockTest(), vrai = performance.now.bind(performance), O = { D: V.D, tags: [], alerte: 0, voie: 99 }; performance.now = () => t.last || vrai(); S.rock = () => 99; /* endurance seule : les bateaux ont leurs propres tests */
    const vol = (x, z) => { t.swim = t.crashA = t.takeoff = null; t.done = false; window.__dockFly(x, z, Math.atan2(-(V.x - x), -(V.z - z))); t.v = t.vl*1.25; t.om = 0; t.up = 0; }; vol(0, -9); t.sta = 100; t.lastPump = 0; t.tv = t.mi = 0; const n0 = t.falls || 0, p0 = t.pumps, s0 = t.score; let T = 0, tp = -9, i = 0; O.mini = 100;
    while (T < 115 && !t.tv && (t.falls || 0) === n0) { const g = V.reste(t.x, t.z); t.h = Math.atan2(-(V.x - t.x), -(V.z - t.z)); if (t.v < t.vl*1.2 && T - tp > 0.7) { tp = T; t.fN = t.last; window.__pump(); } const d = 16 + i++ % 3; window.__dockTemps(1, d); T += d/1000; O.mini = Math.min(O.mini, t.sta); if (t.farOn) O.alerte++; O.voie = Math.min(O.voie, S.fixe(t.x, t.z)); if (t.mi && O.miA === undefined) O.miA = Math.round(g); if (i % 700 === 50) document.getElementById('pops').textContent = ''; /* le temps du jeu va plus vite que celui de la page : un message qui passe efface l'étiquette, on lui laisse la place */ if (i % 700 === 60 && g > 70) O.tags.push(V.TG.textContent + '|' + V.TG.style.opacity); }
    Object.assign(O, { T: +T.toFixed(0), pumps: t.pumps - p0, chutes: (t.falls || 0) - n0, arrive: !!t.tv, points: Math.round(t.score - s0), energie: Math.round(t.sta), mini: Math.round(O.mini), voie: +O.voie.toFixed(1), fait: ['mi', 'trav'].filter(k => t.objPaid.includes(k)), pop: [...document.querySelectorAll('.pop')].map(e => e.textContent).join(' | ') }); window.__dockTemps(3, 16); O.fete = V.enFete; O.cache = V.TG.style.opacity;
    /* deuxième passage : la fête est finie, plus de points */
    const s1 = t.score; vol(V.x*0.95, V.z*0.95); t.sta = 100; for (let k = 0; k < 200; k++) { t.v = Math.max(t.v, 4.5); window.__dockTemps(1, 16); if (V.reste(t.x, t.z) < 6) break; } O.encore = Math.round(t.score - s1);
    /* château hors de l'écran : une flèche au bord, du bon côté, 12 s au plus */
    t.tv = 0; t.tvI = 0; O.fleche = []; for (const h of [Math.PI/2, -Math.PI/2]) { t.swim = t.crashA = null; t.done = false; window.__dockFly(0, -70, h); t.v = 5; for (let k = 0; k < 60; k++) { t.h = h; t.sta = 100; t.v = 5; window.__dockTemps(1, 16); } O.fleche.push(V.TG.textContent + '|' + V.TG.style.opacity); } t.tvI = 13; window.__dockTemps(2, 16); O.fleche.push(V.TG.style.opacity); t.tv = 1;
    /* couloir : on peut aller au château, mais pas se perdre ailleurs au large */
    O.loin = [[V.x, V.z], [V.x*0.7, V.z*0.7], [-V.x, V.z*0.95], [V.x*1.4, V.z*1.4]].map(([x, z]) => Math.round(S.loin(x, z))); performance.now = vrai; return O; });
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r.arrive && !r.chutes, 'la traversée ne se fait pas : ' + JSON.stringify(r)); assert(r.D >= 280 && r.T >= 45 && r.T <= 95 && r.pumps >= 30, 'trop facile ou trop long : ' + r.T + ' s, ' + r.pumps + ' pumps'); assert(r.points >= 27000 && /20\s?000/.test(r.pop.replace(/[\u202f\u00a0,.]/g, ' ')), 'points de la traversée : ' + r.points + ' ' + r.pop); assert(r.fait.length === 2 && r.miA > 100, 'objectifs : ' + r.fait + ', mi-chemin à ' + r.miA + ' m'); assert(!r.alerte, '« trop au large » pendant la traversée'); assert(r.voie > 1.5, 'la route directe touche un obstacle fixe : ' + r.voie); assert(r.energie >= 95 && r.fete && r.cache === '0', 'pas de fête à l\'arrivée : ' + JSON.stringify(r)); assert(r.encore < 5000, 'la traversée paie deux fois');
  const m = r.tags.map(x => +(x.match(/· (\d+) m\|0\.92/) || [])[1]); assert(r.tags.length >= 3 && m.every((v, i) => v > 0 && (!i || v < m[i - 1])) && r.tags.every(x => x.includes(nom)), 'distance restante mal affichée : ' + r.tags); assert(r.loin[0] < 5 && r.loin[1] < 5 && r.loin[2] > 240 && r.loin[3] > 240, 'zone de jeu : ' + r.loin); /* h = +90° : face à la gauche. À Annecy le château est à gauche, à Aix presque en face */ assert(r.fleche.some(x => /◀|▶/.test(x) && /\|0\.92/.test(x)) && (spot !== 'aix' || (/▶/.test(r.fleche[0]) && /◀/.test(r.fleche[1]))) && (spot !== 'annecy' || /◀/.test(r.fleche[1])) && r.fleche[2] === '0', 'flèche vers le château : ' + r.fleche); await done(ctx, page);
});
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : la grosse vague du bateau-promenade porte sans pomper et donne 10 000 points, une seule fois', async () => {
  const ctx = await newCtx('lac-grosse-' + spot, { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), t = window.__dockTest(), now = () => window.__seaU.t.value, O = []; window.__dockHold(true); for (let k = 0; k < 2; k++) { S.placer(118); window.__dockTemps(1, 16); const B = S.promoP(now()); t.swim = t.crashA = t.takeoff = null; t.done = false; const { GV, GO } = S, w0 = (4*Math.PI + GV.P0 - 1)/GV.kc/(GV.cw - GV.ca*GV.R), cap = () => { const w = t.x - S.promoP(now()).x + GV.B, a = t.z - GO.z1, f = GV.kc*(GV.cw*w - GV.ca*a) - GV.P0 - 4*Math.PI + 1; return Math.PI/2 + Math.max(-0.7, Math.min(0.9, (GV.R*w - a)*0.12 - f*0.35)); }; window.__dockFly(B.x + w0 - GV.B, GO.z1 + GV.R*w0, Math.PI/2); t.v = 5.5; t.om = 0; t.sta = 80; if (!k) t.grB = 0; t.grS = 0; const s0 = t.score, p0 = t.pumps, n0 = t.falls || 0; let T = 0, sur = 0, gronde = 0, i = 0; while (T < 8 && (t.falls || 0) === n0) { const d = 16 + i++ % 3; { const e = cap() - t.h; t.h += Math.max(-0.02, Math.min(0.02, Math.atan2(Math.sin(e), Math.cos(e)))); t.om = 0; } window.__dockTemps(1, d); T += d/1000; if (t.sill === 4) sur += d/1000; if (T > 1 && /gros bateau/.test(S.alerte(t.x, t.z, -Math.sin(t.h), -Math.cos(t.h)))) gronde++; } O.push({ T: +T.toFixed(1), sur: +sur.toFixed(1), gronde, pumps: t.pumps - p0, points: Math.round(t.score - s0), fait: (t.objPaid || []).includes('gros'), pop: [...document.querySelectorAll('.pop')].map(e => e.textContent).join(' | '), joie: +S.VIE.joieP.value.toFixed(2) }); } return O; });
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r[0].T >= 8 && r[0].pumps === 0 && r[0].sur > 5, 'la grosse vague ne porte pas : ' + JSON.stringify(r[0])); assert(r[0].fait && r[0].points >= 10000, 'pas de bonus de 10 000'); assert(!r[0].gronde, '« trop près » alors qu\'on surfe au bon endroit'); assert(r[0].joie > 0.8, 'les passagers ne lèvent pas les bras'); assert(r[1].points < 10000, 'le bonus tombe deux fois'); await done(ctx, page);
});
test('lacs, aix : le canard doré au milieu des gonflables vaut 10 000 points, une seule fois, et le passage est assez large', async () => {
  const ctx = await newCtx('lac-canard', { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, 'aix'); await partieLac(page, true);
  const r = await page.evaluate(() => { const S = window.__spot(), t = window.__dockTest(), O = []; window.__dockHold(true); for (let k = 0; k < 2; k++) { t.swim = t.crashA = t.takeoff = null; t.done = false; window.__dockFly(116, -66, -Math.PI/2); t.om = 0; if (!k) t.can = 0; const s0 = t.score, n0 = t.falls || 0; let m = 99, i = 0; while (i < 900 && t.x < 160 && (t.falls || 0) === n0) { t.sta = 100; t.v = Math.max(t.v, 5.2); window.__dockTemps(1, 16 + i++ % 3); m = Math.min(m, S.rock(t.x, t.z)); } O.push({ x: Math.round(t.x), chute: (t.falls || 0) - n0, marge: +m.toFixed(1), points: Math.round(t.score - s0), fait: (t.objPaid || []).includes('canard') }); } return O; });
  console.log('      ' + JSON.stringify(r)); for (const x of r) assert(x.x >= 160 && !x.chute && x.marge > 1.5, 'le passage entre les gonflables ne se fait pas : ' + JSON.stringify(x)); assert(r[0].fait && r[0].points >= 10000, 'le canard ne donne pas 10 000 points'); assert(r[1].points < 10000, 'le canard paie deux fois'); await done(ctx, page);
});
/* « gros problème sur le "pied avant" avec la RSX 1400 G2, en quelques pumps, comme si on était dans une grosse vague » */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : la RSX 1400 G2 pompe sur l\'eau plate sans jamais demander le pied avant', async () => {
  const ctx = await newCtx('lac-pied-' + spot, { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, spot); await page.evaluate(() => window.__dockGoW('Alpine Foil RSX 1400 G2')); await partieLac(page);
  const r = await page.evaluate(() => { window.__dockHold(true); const t = window.__dockTest(), vrai = performance.now.bind(performance), O = [], g = window.__gl, dessin = g.render; /* 36 s de vol calculées image par image : sans dessiner les 2 100 images (3 min sans carte graphique), on ne lit que la physique */ g.render = () => {}; performance.now = () => t.last || vrai(); for (const pas of [0.8, 1.1, 1.5]) { /* eau vraiment plate : le gros bateau est de l'autre côté de son tour, ses vagues aussi */ window.__spot().placer(270); let vague = 0; t.swim = t.crashA = null; window.__dockFly(0, -60, 0); t.v = t.vl*1.25; t.up = 0; t.sta = 100; t.lastPump = 0; t.done = false; const n0 = t.falls || 0; let n = 0, al = 0, haut = 0, T = 0, i = 0; while (T < 12 && (t.falls || 0) === n0) { if (T/pas > n && t.sta > 20) { n++; t.fN = t.last; window.__pump(); } const d = 16 + i++ % 3; window.__dockStep(1, d); t.h = 0; T += d/1000; if (t.footCue) al += d/1000; if (t.sill) vague += d/1000; haut = Math.max(haut, t.up); } O.push({ pas, vague: +vague.toFixed(2), pumps: n, pied: +al.toFixed(2), haut: +haut.toFixed(2), T: +T.toFixed(1) }); } performance.now = vrai; g.render = dessin; return { big: t.big, ff: t.ff, O }; }); assert(!r.ff, 'au lac, le pied avant ne sert jamais');
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r.O.every(x => x.pumps >= 6), 'le robot n\'a pas pompé'); assert(r.O.every(x => x.vague === 0), 'le robot n\'est pas sur l\'eau plate : ' + JSON.stringify(r.O)); assert(r.O.every(x => x.pied < 0.1), '« pied avant » sur le lac plat : ' + JSON.stringify(r.O)); await done(ctx, page);
});
/* retour Paul (01/01/2027, Flare 1050 dans 2,5 m) : « la houle me double, normalement elle doit m'envoyer à 35 km/h ». Un rider automatique lancé sur la face enchaîne les carves 10 s, sans pomper. Six départs à des heures fixes de la mer : un départ seul peut tomber derrière la crête, on juge sur les médianes */
test('houle de 2,5 m : lancé dans la vague, on file à 35 km/h et elle ne double presque plus, à 80 comme à 65 kg ; dans 1 m rien ne change, et une très grande aile reste plus lente', async () => {
  const ctx = await newCtx('houle-vitesse', { width: 480, height: 300 }), F = 'Takoon Flare 1050', P = 'Takoon Pump One 2000'; const R = await Promise.all([[2.5, F, 80], [1, F, 80], [2.5, P, 80], [2.5, F, 65], [2.5, P, 65]].map(async ([h, aile, kg]) => { const page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', spot: 'maguelone', defiday: '2027-01-02' }); await page.waitForFunction(() => window.__dockGoW && !document.getElementById('boot'));
    assert(await page.evaluate(([h, aile, kg]) => { const fixe = (k, v) => Object.defineProperty(window.__dockST, k, { get: () => v, set() {}, configurable: true }); fixe('kg', kg); const r = window.__dockGoW(aile); fixe('H', h); return r; }, [h, aile, kg]), 'aile introuvable'); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    return page.evaluate(aile => { window.__dockHold(true); const t = window.__dockTest(), dt = 1/60, p0 = t.pumps, M = [], X = [], D = [], med = A => [...A].sort((a, b) => a - b)[3]; let f = 0, dos = false; const go = () => { t.takeoff = t.swim = t.crashA = null; t.done = false; window.__dockFly(0, -215, Math.PI); t.v = t.vl*1.5; t.sta = 80; t.up = t.footR = t.vagK = 0; f = t.falls || 0; dos = false; };
      { const h = window.__dockST.H; t.sw = { h, to: h, next: 1e9, i0: 0 }; window.__seaU.H.value = 2*h; } /* en partie, la houle change d'un cran toutes les 30 s : ici on la bloque */
      for (let k = 0; k < 6; k++) { window.__dockTemps(1, 1000*Math.max(0.001, 1500 + 31.3*k - window.__seaU.t.value)); let T = 0, som = 0, n = 0, max = 0, double = 0; go(); while (T < 10) { if (t.z > -25 || t.swim || t.crashA || (t.falls || 0) !== f) go(); t.h = Math.PI + 0.9*Math.sin(T*1.7); window.__dockTemps(1, 1000*dt); T += dt; som += t.v*3.6; n++; max = Math.max(max, t.v*3.6); if (t.onBack && !dos) { double++; dos = true; } else if (t.onFace) dos = false; } M.push(som/n); X.push(max); D.push(double); }
      return { aile, kg: window.__dockST.kg, houle: +(window.__seaU.H.value/2).toFixed(1), depart: Math.round(window.__seaU.t.value - 10), moyenne: +med(M).toFixed(1), max: +med(X).toFixed(1), plusHaut: +Math.max(...X).toFixed(1), double: med(D), pumps: t.pumps - p0 }; }, aile); }));
  console.log('      [médianes de 6 départs] ' + JSON.stringify(R)); const [g, p, gros, g65, gros65] = R; for (const r of [g, g65]) { assert(r.max > 34.5 && r.plusHaut < 37.5 && r.moyenne > 27 && r.pumps === 0, '2,5 m : trop lent ou trop rapide : ' + JSON.stringify(r)); assert(r.double <= 2, '2,5 m : la houle double encore : ' + JSON.stringify(r)); } for (const r of [gros, gros65]) assert(r.max > 20 && r.plusHaut < 27, 'une très grande aile reste plus lente : ' + JSON.stringify(r)); assert(p.plusHaut < 28.5, '1 m : la vitesse a changé : ' + JSON.stringify(p)); await ctx.close();
});
/* retour Paul (01/01/2027) : « 35 km/h pour 2000 cm² : là on tomberait, le foil sortirait de l'eau ». Douze départs tout droit sur la face, à des moments différents de la houle, sans pied avant */
test('grosse houle : une aile de 2000 cm² n\'atteint jamais 35 km/h, elle sort de l\'eau avant et on tombe ; une aile normale y reste', async () => {
  const ctx = await newCtx('gros-foil', { width: 480, height: 300 }), R = await Promise.all([['Takoon Pump One 2000', 2.5], ['Takoon Pump One 2000', 1.75], ['Takoon Flare 1050', 2.5]].map(async ([aile, h]) => { const page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', spot: 'maguelone', defiday: '2027-01-02' }); await page.waitForFunction(() => window.__dockGoW && !document.getElementById('boot'));
    assert(await page.evaluate(([h, aile]) => { const r = window.__dockGoW(aile); Object.defineProperty(window.__dockST, 'H', { get: () => h, set() {}, configurable: true }); return r; }, [h, aile]), 'aile introuvable'); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    return page.evaluate(aile => { window.__dockHold(true); const t = window.__dockTest(), dt = 1/60, A = []; let max = 0, sorties = 0; for (let k = 0; k < 12; k++) { t.takeoff = t.swim = t.crashA = null; t.done = false; window.__dockFly(0, -215, Math.PI); t.v = t.vl*1.5; t.sta = 80; t.up = t.footR = t.vagK = 0; const f = t.falls || 0; let T = 0, v = 0; while (T < 12 && t.z < -25 && (t.falls || 0) === f && !t.swim) { v = t.v*3.6; max = Math.max(max, v); t.h = Math.PI; window.__dockTemps(1, 1000*dt); T += dt; } if ((t.falls || 0) !== f && t.lastFall === 'vent') { sorties++; A.push(Math.round(v)); } window.__dockTemps(42, 1000*dt); } return { aile, houle: window.__dockST.H, max: +max.toFixed(1), sorties, aVitesse: A }; }, aile); }));
  console.log('      ' + JSON.stringify(R)); for (const r of R.slice(0, 2)) assert(r.max < 27 && r.sorties >= 4 && r.aVitesse.every(v => v > 19), 'le gros foil doit sortir de l\'eau avant 27 km/h : ' + JSON.stringify(r)); assert(R[2].sorties === 0 && R[2].max > 27, 'une aile normale ne sort pas de l\'eau : ' + JSON.stringify(R[2])); await ctx.close();
});
/* retour Paul (01/01/2027) : « pied avant » trop sensible, « seulement avec des gros foils dans de grosses vagues, sinon on le met pas ». Un rider automatique reste calé sur la houle 40 s et appuie quand on le lui demande */
test('pied avant : seulement un gros foil dans une grosse houle, quelques fois par minute, et un appui suffit', async () => {
  const ctx = await newCtx('pied-avant', { width: 480, height: 300 }), cas = [['Alpine Foil RSX 1400 G2', 2.5, 0], ['Takoon Pump One 2000', 1, 0], ['Takoon Pump One 2000', 2.5, 1]];
  const R = await Promise.all(cas.map(async ([aile, h, oui]) => { const page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', spot: 'maguelone', defiday: '2027-01-02' }); await page.waitForFunction(() => window.__dockGoW && !document.getElementById('boot'));
    assert(await page.evaluate(([a, h]) => { const r = window.__dockGoW(a); Object.defineProperty(window.__dockST, 'H', { get: () => h, set() {}, configurable: true }); return r; }, [aile, h]), 'aile introuvable : ' + aile); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    const r = await page.evaluate(() => { window.__dockHold(true); const t = window.__dockTest(), K = window.__dockKeys, vrai = performance.now.bind(performance), dt = 1/60; performance.now = () => t.last || vrai(); let T = 0, al = 0, n = 0, on = false, c = 0, pousse = 0, lent = 0, av = 0; const dep = () => { t.takeoff = t.swim = t.crashA = null; t.done = false; window.__dockFly(0, -170, Math.PI); t.v = t.vl*1.4; t.sta = 90; }; dep(); let f = t.falls || 0;
      while (T < 40) { if ((t.falls || 0) !== f || t.swim || t.crashA || t.z > -25) { f = t.falls || 0; dep(); } t.h = Math.PI + 0.7*Math.sin(T*1.1); if (t.v < t.vl*1.25 && t.sta > 15 && T - av > 0.8) { av = T; t.fN = t.last; window.__pump(); } c = t.footCue ? c + dt : 0; if (c > 0.35) K.f = true; if (K.f && t.up < 0.08) K.f = false; if (t.swS > 1) pousse += dt; window.__dockTemps(1, 1000*dt); T += dt; if (t.footCue) { al += dt; if (!on) n++; lent = Math.max(lent, c); } on = t.footCue; }
      performance.now = vrai; return { ff: t.ff, houle: +(window.__seaU.H.value/2).toFixed(1), pousse: +pousse.toFixed(0), alertes: n, secondes: +al.toFixed(1), plusLongue: +lent.toFixed(1), objectif: t.objList.includes('tamed') }; }); return { aile, h, oui, ...r }; }));
  for (const r of R) console.log('      ' + JSON.stringify(r)); for (const r of R) { assert(r.pousse > 8, 'le robot n\'est pas resté sur la vague : ' + JSON.stringify(r)); if (r.oui) assert(r.ff && r.objectif && r.alertes >= 1 && r.alertes <= 5 && r.plusLongue < 1.2, 'gros foil, grosse houle : mauvaise dose : ' + JSON.stringify(r)); else assert(!r.ff && r.alertes === 0 && !r.objectif, '« pied avant » de trop : ' + JSON.stringify(r)); } await ctx.close();
});
/* relecture Fable (01/01/2027) : la même vitesse maximale pour tous donnait plus de points de vol aux poids légers (curseur à 50 kg). Même rider automatique, mêmes départs, seul le poids change */
test('grosse houle : régler un poids plus léger ne rapporte pas plus de points de vol', async () => {
  const ctx = await newCtx('points-poids', { width: 480, height: 300 }), R = await Promise.all([50, 65, 80].map(async kg => { const page = await ctx.newPage(); await open(page, { lang: 'fr', mode: 'carve', duosrv: 'ws://localhost:9', spot: 'maguelone', defiday: '2027-01-02' }); await page.waitForFunction(() => window.__dockGoW && !document.getElementById('boot'));
    assert(await page.evaluate(kg => { const fixe = (k, v) => Object.defineProperty(window.__dockST, k, { get: () => v, set() {}, configurable: true }); fixe('kg', kg); const r = window.__dockGoW('Takoon Flare 1050'); fixe('H', 2.5); return r; }, kg), 'aile introuvable'); await page.evaluate(() => document.getElementById('test').click()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
    return page.evaluate(kg => { window.__dockHold(true); const t = window.__dockTest(), dt = 1/60; let f = 0, pts = 0, som = 0, n = 0; t.sw = { h: 2.5, to: 2.5, next: 1e9, i0: 0 }; window.__seaU.H.value = 5; const go = () => { t.takeoff = t.swim = t.crashA = null; t.done = false; window.__dockFly(0, -215, Math.PI); t.v = t.vl*1.5; t.sta = 80; f = t.falls || 0; };
      for (let k = 0; k < 6; k++) { window.__dockTemps(1, 1000*Math.max(0.001, 1500 + 31.3*k - window.__seaU.t.value)); go(); for (let T = 0; T < 10; T += dt) { if (t.z > -25 || t.swim || t.crashA || (t.falls || 0) !== f) go(); t.h = Math.PI + 0.9*Math.sin(T*1.7); t.flow = 0; const s0 = t.score; window.__dockTemps(1, 1000*dt); const d = t.score - s0; if (d > 0 && d < 5) pts += d; som += t.v/t.vl; n++; } }
      return { kg, points: Math.round(pts), rapport: +(som/n).toFixed(2) }; }, kg); }));
  console.log('      ' + JSON.stringify(R)); const ref = R[2].points; assert(ref > 1000 && R[0].rapport > R[2].rapport + 0.1, 'mesure sans valeur : ' + JSON.stringify(R)); for (const r of R.slice(0, 2)) assert(r.points < 1.06*ref, 'un poids léger rapporte plus : ' + JSON.stringify(R)); await ctx.close();
});
/* « les bonhommes font vraiment artisanales » : tout le monde sort du même atelier que les riders */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : les gens sont de vrais personnages, posés sur le sol, et le jeu ne les refait pas à chaque image', async () => {
  const ctx = await newCtx('lac-gens-' + spot, { width: 640, height: 400 }), page = await ctx.newPage(); await auLac(page, spot);
  const r = await page.evaluate(() => { const S = window.__spot(), O = { gens: 0, formes: 0, tri: 0, min: 1e9, skin: 0 }; S.root.traverse(o => { if (!o.isMesh) return; if (o.isSkinnedMesh) O.skin++; const g = o.geometry; if (!g.attributes.bras) return; const n = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1, t = (g.index ? g.index.count : g.attributes.position.count)/3; O.formes++; O.gens += n; O.tri += n*t; O.min = Math.min(O.min, t); }); return O; });
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r.gens >= 20, 'trop peu de monde : ' + r.gens); assert(r.min > 900, 'il reste des bonhommes grossiers : ' + r.min + ' triangles'); await done(ctx, page);
});
test('lacs : trois jet skis d\'affilée valent de plus en plus, puis l\'objectif « 3 jet skis »', async () => {
  const ctx = await newCtx('lac-jet3', { width: 800, height: 480 }), page = await ctx.newPage(); await auLac(page, 'aix'); await partieLac(page, true);
  const r = await page.evaluate(async () => { const S = window.__spot(), J = S.JS, T = () => window.__dockTest(), att = window.__att, O = []; for (let k = 0; k < 3; k++) { if (k) { S.JET3.V.eau -= 60; await att(150); } J.dep = T().fT - (J.e0 + 15)/J.v; T().swim = T().crashA = null; await att(80); const n0 = J.n; window.__dockFly(J.x + J.ux*16, J.z + 3.4, 0); T().v = 6; T().om = 0; const t0 = T().fT; let av = 0, ap = 0, pop = ''; while (T().fT - t0 < 8 && J.n === n0) { T().v = Math.max(T().v, 5.6); T().sta = 100; av = T().score; await att(4); } ap = T().score; await att(120); pop = [...document.querySelectorAll('.pop')].map(e => e.textContent).join(' | '); O.push({ n: J.n - n0, jets: T().jets, points: Math.round(ap - av), pop, jet3: T().objPaid.includes('jet3') }); window.__dockFly(0, -60, 0); await att(400); } return O; });
  console.log('      ' + JSON.stringify(r)); assert(r.every((x, i) => x.n === 1 && x.jets === i + 1), 'un jet ski n\'explose pas'); assert(r[1].points - r[0].points > -4000 && r[2].points >= 4500 && /×3/.test(r[2].pop) && /×2/.test(r[1].pop), 'la série ne paie pas de plus en plus'); assert(!r[1].jet3 && r[2].jet3, 'objectif « 3 jet skis » validé trop tôt ou jamais'); await done(ctx, page);
});
/* demande de Paul : « sur les spots lac, conseiller les ailes qui glissent un peu mieux » */
test('lacs, garage : ailes qui glissent bien conseillées, dans toutes les marques ; l\'aile choisie par le joueur reste, avec le conseil à côté', async () => {
  const ctx = await newCtx('lac-ailes', { width: 1200, height: 760 }), page = await ctx.newPage(); await auLac(page, 'aix', { alea: '1' });
  const lu = () => page.evaluate(() => ({ aile: document.getElementById('wb').textContent + ' ' + document.getElementById('wn').textContent, badge: document.getElementById('fitb').textContent, bouton: document.getElementById('fitall').textContent, prof: document.getElementById('bub').textContent, glisse: parseInt(document.querySelectorAll('#stats .val')[[...document.querySelectorAll('#stats .lab b')].findIndex(e => /Glisser/.test(e.textContent))].textContent) }));
  const L = await page.evaluate(() => window.__wingRnd.liste().map(([i, w]) => [document.getElementById('brand').options[i].textContent, w.map(x => x[0])])), ok = new Set(L.flatMap(([m, w]) => w.map(n => m + ' ' + n))), nb = await page.evaluate(() => window.FOIL_WINGS.length);
  assert(L.length === nb && L.every(x => x[1].length), 'marque sans aile conseillée au lac : ' + L.length + '/' + nb); const a = await lu(); assert(ok.has(a.aile) && /Glisse bien/.test(a.badge) && a.glisse >= 60, 'aile de départ au lac : ' + JSON.stringify(a));
  await page.evaluate(() => window.__dockGoW('Alpine Foil DW 1180')); const d = await lu(); assert(d.aile === 'Alpine Foil DW 1180' && /Conseil lac : /.test(d.badge) && d.glisse < 60 && await page.getAttribute('#fitb', 'role') === 'button', 'DW 1180 au lac : ' + JSON.stringify(d));
  await page.click('#fitb'); const c = await lu(); assert(c.aile === 'Alpine Foil ' + d.badge.split(' : ')[1] && /Glisse bien/.test(c.badge) && c.glisse >= 60 && !/undefined|\{/.test(c.prof), 'le conseil ne mène pas à l\'aile annoncée : ' + JSON.stringify([d.badge, c]));
  /* retour en mer : la règle de Carve revient, l'aile choisie ne bouge pas ; de nouveau au lac : pareil */
  await page.evaluate(() => window.__dockGoW('Alpine Foil DW 1180')); const va = async k => { await page.evaluate(k => window.__spotSet(k), k); await page.waitForFunction(k => (window.__spot() ? window.__spot().name : '') === k, k, { timeout: 15000 }); return lu(); };
  const m = await va(''), l = await va('annecy'); console.log('      ' + JSON.stringify([a.aile, c.aile, m.badge, l.badge])); assert(m.aile === 'Alpine Foil DW 1180' && !/lac|Glisse/.test(m.badge + m.bouton), 'le conseil du lac reste en mer : ' + JSON.stringify(m)); assert(l.aile === 'Alpine Foil DW 1180' && /Conseil lac/.test(l.badge), 'aile du joueur changée au lac : ' + JSON.stringify(l)); await done(ctx, page);
});
test('spots : on passe de l\'un à l\'autre dans tous les sens sans recharger la page, chacun garde sa mer', async () => {
  const ctx = await newCtx('spots-tour', { width: 800, height: 480 }), page = await ctx.newPage(); await auLac(page, 'aix'); const lu = () => page.evaluate(() => { const S = window.__spot(), t = window.__seaU.t.value; return { nom: S ? S.name : '', lac: !!(S && S.lac), objets: S ? S.root.children.length > 5 && !!S.root.parent : true, etat: window.__scene.children.length }; }), vus = [];
  for (const k of ['annecy', 'carnon', 'aix', '', 'annecy', 'aix', 'carnon', '']) { await page.evaluate(async k => { await window.__spotSet(k); }, k); await page.waitForTimeout(250); const r = await lu(); vus.push(r); assert(r.nom === k && r.objets, 'spot demandé : ' + (k || 'maguelone') + ', obtenu : ' + JSON.stringify(r)); }
  const n = k => vus.filter(v => v.nom === k).map(v => v.etat); console.log('      ' + JSON.stringify(vus.map(v => [v.nom, v.etat]))); for (const k of ['annecy', 'aix', 'carnon', '']) assert(new Set(n(k)).size === 1, (k || 'maguelone') + ' : des objets d\'un autre spot restent dans la scène ' + n(k)); await done(ctx, page);
});
test('lacs : objectifs propres aux lacs, écrits dans les 5 langues, et chacun se valide quand on le fait', async () => {
  const PROPRES = ['mi', 'trav', 'jet', 'jet3', 'yeah', 'deux', 'carvw', 'frole', 'bouees', 'salut', 'wk5', 'wk25', 'gros'], vus = {};
  for (const [l, spot] of [['fr', 'aix'], ['en', 'annecy'], ['es', 'aix'], ['it', 'annecy'], ['de', 'aix']]) { const ctx = await newCtx('lac-obj-' + l, { width: 800, height: 500 }), page = await ctx.newPage(); await auLac(page, spot, { lang: l }); await partieLac(page);
    const r = await page.evaluate(P => { const S = window.__spot(), t = window.__dockTest(); return { L: t.objList, T: P.map(k => S.T[k]), autres: ['hA', 'sA', 'wA', 'jB', 'jH', 'jC', 'cy', 'cyP', 'bo', 'hep', 'miam', 'glOk', 'glNo', 'glTip', 'canard', 'wO', 'wR', 'canP', 'grP', 'grT', 'miP', 'tvP', 'tvT'].map(k => S.T[k]).concat(...Object.values(S.T.ob), S.T.jP, S.T.prof[0], S.T.prof[1]) }; }, PROPRES); for (const k of PROPRES) assert(r.L.includes(k), l + ' : objectif absent ' + k); assert(!r.L.some(k => ['surfer', 'gate', 'rase', 'dolph', 'fished', 'paddle', 'lostb'].includes(k)), l + ' : objectif de mer au lac ' + r.L); const tous = [...r.T, ...r.autres]; assert(tous.every(x => typeof x === 'string' && x.length > 3 && !/undefined|—/.test(x)), l + ' : texte manquant ' + JSON.stringify(tous)); vus[l] = tous;
    if (l === 'fr' || l === 'en') { /* on rejoue chaque geste à la main, image par image, dans les fonctions du jeu */
      const f = await page.evaluate(() => { const S = window.__spot(), te = window.__dockTest(), O = {}, pas = (x, z, h, face, t) => { te.x = x; te.z = z; te.h = h; S.suivi(te, 0.1, face, t); }, fait = k => te.objPaid.includes(k); window.__dockHold(true); te.objPaid = te.objPaid || []; S.RUN.att = 0; const t = S.RUN.t0 + 40; O.avant = te.objPaid.slice();
        { const o = { ...S.avirons(t)[0] }; pas(o.x, o.z + 2.4, 0, false, t); O.froleTot = fait('frole'); pas(o.x, o.z + 9, 0, false, t); O.frole = fait('frole'); }
        pas(-S.OV.h, S.OV.zc, 0, false, t); O.bouee1 = fait('bouees'); pas(S.OV.h, S.OV.zc, 0, false, t); O.bouees = fait('bouees'); /* le casse-croûte : loin d'abord, puis il vole jusqu'au rider */ const mange = (z, n) => { te.x = 0; te.z = z; for (let i = 0; i < n; i++) S.VIE.tick(0.05, t + i*0.05, 0, z, false, te); }; te.manual = true; te.swim = te.crashA = null; te.takeoff = false; mange(-20, 40); mange(-90, 3); O.salutTot = fait('salut'); te.sta = 40; const pt = te.score; mange(-10, 4); O.vole = S.VIE.mor.visible; mange(-10, 40); O.salut = fait('salut'); O.energie = Math.round(te.sta) - 40; O.pointsPain = te.score - pt >= 500; O.mange = !S.VIE.mor.visible;
        { const V = S.TV; te.mi = te.tv = 0; pas(V.x*0.3, V.z*0.3, 0, false, t); O.miTot = fait('mi'); pas(V.x*0.6, V.z*0.6, 0, false, t); O.mi = fait('mi'); O.travTot = fait('trav'); pas(V.x, V.z, 0, false, t); O.trav = fait('trav'); }
        /* les deux vagues : on cherche, autour de la première ligne droite, un point sur chaque bras */
        const b = S.bateau(t); let A = null, B = null; const T1 = S.RUN.t0 + 14; for (let x = -50; x < 50 && !(A && B); x += 2) for (let z = -75; z < -12; z += 1.5) { pas(x, z, 0, false, T1); if (te.sill === 1) A = A || [x, z]; if (te.sill === 2) B = B || [x, z]; } O.bras = [A, B]; if (A) pas(...A, 0, true, T1); O.deuxTot = fait('deux'); if (B) pas(...B, 0, true, T1); O.deux = fait('deux'); te.lcN = 0; te.lcT = window.__dockTest().fT + 1e6; S.carve(te); S.carve(te); O.carvwTot = fait('carvw'); S.carve(te); O.carvw = fait('carvw'); return O; });
      console.log('      ' + l + ' ' + JSON.stringify(f)); assert(f.energie === 35, l + ' : le casse-croûte rend ' + f.energie + ' d\'énergie'); for (const k of ['mi', 'trav', 'frole', 'bouees', 'vole', 'salut', 'pointsPain', 'mange', 'deux', 'carvw']) assert(f[k], l + ' : objectif jamais validé : ' + k); for (const k of ['miTot', 'travTot', 'froleTot', 'bouee1', 'salutTot', 'deuxTot', 'carvwTot']) assert(!f[k], l + ' : validé trop tôt : ' + k); }
    await done(ctx, page); }
  const L = Object.keys(vus); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const m = vus[L[i]].filter((x, k) => x === vus[L[j]][k]); assert(m.length <= 1, L[i] + ' et ' + L[j] + ' : textes non traduits ' + JSON.stringify(m)); }
});
/* demande de Paul : « couper la route à un jet ski pour qu'il explose » */
for (const spot of ['aix', 'annecy']) test('lacs, ' + spot + ' : on coupe la route au jet ski, il explose sous nos yeux, le pilote va bien, et le rider continue', async () => {
  const ctx = await newCtx('lac-jet-' + spot, { width: 1000, height: 600 }), page = await ctx.newPage(); await auLac(page, spot); await partieLac(page, true);
  /* son trajet : arrive à l'heure, ne touche ni ponton, ni bateau, ni aviron, ni rive */
  await page.evaluate(async () => { window.__dockFly(0, -12, 0); for (let i = 0; i < 100 && window.__spot().JS.dep === null; i++) await window.__att(100); });
  const r = await page.evaluate(() => { const S = window.__spot(), J = S.JS, O = { arrive: +(J.dep - S.RUN.t0).toFixed(1), pont: 99, bat: 99, avi: 99, rive: 99, v: [99, 0] }; let a = null; for (let t = J.dep; t < J.dep + 70; t += 0.1) { const [x, z] = S.JET3.lieu((t - J.dep)*J.v - J.e0), b = S.bateau(t); O.pont = Math.min(O.pont, S.contour(x, z)); O.rive = Math.min(O.rive, S.d(x, z)); O.bat = Math.min(O.bat, Math.hypot(b.x - x, b.z - z)); for (const o of S.avirons(t)) O.avi = Math.min(O.avi, S.coqueA(o, x, z)); if (a) { const v = Math.hypot(x - a[0], z - a[1])/0.1; O.v = [Math.min(O.v[0], v), Math.max(O.v[1], v)]; } a = [x, z]; } for (const k of ['pont', 'bat', 'avi', 'rive']) O[k] = +O[k].toFixed(1); O.v = O.v.map(v => +v.toFixed(1)); return O; });
  console.log('      ' + spot + ' ' + JSON.stringify(r)); assert(r.pont > 8 && r.rive > 8 && r.bat > 7 && r.avi > 5, 'le jet ski touche quelque chose'); assert(r.v[0] > 11 && r.v[1] < 17, 'le jet ski saute d\'un endroit à l\'autre'); assert(r.arrive >= 8 && r.arrive < 30, 'il arrive trop tôt ou trop tard');
  /* le rider passe devant lui */
  const e = await page.evaluate(async () => { const S = window.__spot(), J = S.JS, T = () => window.__dockTest(), att = window.__att, vu = o => { const p = o.position.clone().project(window.__cam); return p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1; }, O = { boum: 0, pil: 0, bulle: '' }; J.dep = T().fT - (J.e0 + 15)/J.v; T().swim = T().crashA = null; await att(80); const s0 = T().score, n0 = T().falls || 0; window.__dockFly(J.x + J.ux*18, J.z + 3.8, 0); T().v = 6; T().om = 0; O.score0 = Math.round(s0); const t0 = T().fT; let px = 0;
    while (T().fT - t0 < 9) { T().v = Math.max(T().v, 5.6); T().sta = 100; if (J.et === 3) { if (!O.t) { O.t = +(T().fT - t0).toFixed(1); O.jet = S.JET3.jet.visible; O.pos = [J.x, J.z]; } px = Math.max(px, S.JET3.px.count); if (vu(S.JET3.kg)) O.pil++; const B = document.getElementById('lacyeah'); if (+B.style.opacity === 1) O.bulle = B.textContent; if (T().fT - t0 < O.t + 0.6) { const v = new window.__THREE.Vector3(J.x, 1, J.z).project(window.__cam); if (v.z < 1 && Math.abs(v.x) < 1) O.boum++; } if (O.t && T().fT - t0 > O.t + 2.6) break; } await att(16); }
    return { ...O, px, gain: Math.round(T().score - s0), paye: T().objPaid.includes('jet'), chutes: (T().falls || 0) - n0, eau: !!S.JET3.V.eau, n: J.n }; });
  console.log('      ' + JSON.stringify(e)); assert(e.t && e.t < 4 && e.n === 1 && !e.jet, 'il n\'explose pas'); assert(e.boum > 10 && e.px > 40, 'explosion hors de l\'écran ou invisible'); assert(e.pil > 30 && e.eau, 'on ne voit pas le pilote retomber'); assert(/pump|foil|silence/i.test(e.bulle), 'le pilote ne dit rien'); assert(e.paye && e.gain >= 6500, 'pas de points'); assert(!e.chutes, 'l\'explosion fait tomber le rider');
  /* plus tard, un autre arrive ; au départ suivant, tout est remis à zéro */
  const n = await page.evaluate(async () => { const S = window.__spot(), J = S.JS, att = window.__att; S.JET3.V.eau -= 60; await att(200); const O = { et: J.et, dep: +(J.dep - window.__dockTest().fT).toFixed(0), pil: S.JET3.kg.visible }; J.dep = window.__dockTest().fT - 1; await att(200); O.retour = J.et === 1 && S.JET3.jet.visible && S.JET3.kg.visible; S.depart(4); O.raz = J.et === 0 && !S.JET3.jet.visible && J.n === 0; return O; });
  console.log('      ' + JSON.stringify(n)); assert(n.et === 0 && !n.pil && n.dep > 10 && n.dep < 45, 'pas de deuxième jet ski prévu'); assert(n.retour && n.raz, 'le deuxième jet ski ne vient pas, ou reste après le départ'); await done(ctx, page);
});
/* mêmes conditions fixes (houle de 2 m régulière) : chiffres relevés sur la version d'avant les lacs. Si l'un change, la mer ou la physique de Maguelone ou de Carnon a changé */
const AVANT_LACS = { '': { h: [0.073, -0.84, 0.021, -0.848, 0.081, -0.869, 0.032, -0.826, 0.059, -0.879, 0.051, -0.816, 0.024, -0.858, 0.06, -0.821, -0.005, -0.815, 0.042, -0.826, -0.017, -0.77, -0.003, -0.811], p: [0, -131.212, 4.712, 0, 0, 5.045, -103.674, 2.975, 1, 0, -34.721, -75.263, 2.966, 1, 0] },
  /* relevé refait le 31/12/2026 avec Carnon aux vraies mesures : la digue plus longue change l'eau de 4 mm au plus, dans la baie ; trajectoires et chocs identiques */
  carnon: { h: [-0.2, -0.63, -0.113, -0.818, 0.076, -0.868, 0.031, -0.826, 0.059, -0.879, 0.051, -0.816, 0.024, -0.858, 0.06, -0.821, -0.005, -0.815, 0.042, -0.826, -0.017, -0.77, -0.003, -0.811], p: [0, -131.271, 4.479, 0, 0, 5.1, -103.734, 3.263, 0, 0, -34.73, -75.291, 2.964, 1, 0] } };
for (const spot of ['', 'carnon']) test('lacs : ' + (spot || 'maguelone') + ' n\'a pas changé (houle, bord, trajectoire, chocs)', async () => {
  const ctx = await newCtx('lac-avant-' + (spot || 'maguelone'), { width: 640, height: 400 }), page = await ctx.newPage(); await ctx.addInitScript(l => { window.__LIEU = l; }, spot); await open(page, { lang: 'fr', mode: 'carve', defiday: '2026-12-30' /* jour des chiffres relevés : la mer change chaque jour */ }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  const r = await page.evaluate(() => { window.__dockHold(true); window.__gl.render = () => {}; const t = window.__dockTest(), O = { h: [], p: [] }, n = v => +v.toFixed(3); t.dur = 9e9; const fixe = () => { window.__dockH(2); window.__IRR.on = 0; if (window.__dockSET) window.__dockSET.on = 0; };
    fixe(); for (let i = 0; i < 24; i++) O.h.push(n(window.__seaH(-70 + i*6.1, 4 - i*8.7, 1000 + i*0.37)));
    /* horloge et hasard fixés, temps de jeu remis à zéro avant chaque vol : le même vol donne le même chiffre au millimètre */ let H = 5e6, g = 7; performance.now = () => H; Math.random = () => (g = (g*16807) % 2147483647)/2147483647;
    for (const [x, z, h] of [[0, -150, Math.PI], [20, -120, 2.4], [-30, -60, 0.3]]) { t.swim = t.crashA = t.takeoff = null; t.om = 0; window.__dockDefiSync(H); window.__dockFly(x, z, h); for (let i = 0; i < 240; i++) { fixe(); H += 16.7; window.__dockStep(1, 16.7); } O.p.push(n(t.x), n(t.z), n(t.v), t.swim ? 1 : 0, t.crashA ? 1 : 0); } return O; });
  if (process.env.DOCK_REF) console.log('REF ' + JSON.stringify({ [spot]: r })); else { const A = AVANT_LACS[spot], e = k => Math.max(...A[k].map((v, i) => Math.abs(v - r[k][i]))); console.log('      écart houle ' + e('h').toFixed(3) + ' m, trajectoire ' + e('p').toFixed(3)); assert(e('h') <= 0.002, 'la houle a changé'); assert(e('p') <= 0.01, 'la trajectoire a changé : ' + JSON.stringify(r.p) + ' au lieu de ' + JSON.stringify(A.p)); } await done(ctx, page);
});
/* retour de Paul : « ça donne le vomi quand on tourne, le joueur est décalé sur le côté, et quand la caméra le recentre une fois le virage fini, ça me donne mal à la tête » */
test('caméra : en virage le rider reste au milieu de l\'écran, sans glisser pour se recentrer, ni à-coup, ni zoom qui pompe', async () => {
  const ctx = await newCtx('camera-virage', { width: 960, height: 540 }), page = await ctx.newPage(); await ctx.addInitScript(() => { window.__LIEU = ''; }); await open(page, { lang: 'fr', mode: 'carve' }); await page.evaluate(() => window.__dockDefiStart()); await page.waitForFunction(() => { const t = window.__dockTest(); return t && t.fN !== undefined; }, null, { timeout: 30000 });
  const r = await page.evaluate(() => { window.__dockHold(true); window.__gl.render = () => {}; const cam = window.__cam, t = window.__dockTest(), O = {}, V = cam.position.clone(), key = (d, k) => dispatchEvent(new KeyboardEvent(d, { key: k, code: k }));
    /* un virage de 1,2 s puis tout droit ; puis des carves enchaînés, 1 s de chaque côté */
    for (const [nom, N, touche] of [['carve', 280, i => i >= 60 && i < 135 ? 'ArrowRight' : ''], ['enchaines', 480, i => i < 60 || i >= 360 ? '' : (Math.floor((i - 60)/60) % 2 ? 'ArrowLeft' : 'ArrowRight')]]) {
      t.swim = t.crashA = t.takeoff = null; window.__dockFly(0, -170, Math.PI); t.sta = 100; cam.position.set(0, 2.4, -176.4); let k0 = '', ax = 0, ay = 0, af = 0; const m = O[nom] = { decale: 0, glisse: 0, rot: 0, cap: 0, zoom: 0, retour: 0, tourne: 0 };
      for (let i = 0; i < N; i++) { const k = touche(i); if (k !== k0) { if (k0) key('keyup', k0); if (k) key('keydown', k); k0 = k; } const h = t.h; window.__dockStep(1, 16.7); t.v = Math.max(t.v, t.vl*1.25); t.sta = 100; cam.updateMatrixWorld(true);
        const P = window.__dockFoil().position, x = V.set(P.x, P.y + 1, P.z).project(cam).x*100, D = cam.getWorldDirection(V), y = Math.atan2(-D.x, -D.z)*57.3, dy = ((y - ay + 540) % 360 - 180)/0.0167;
        if (i > 45) { m.decale = Math.max(m.decale, Math.abs(x)); m.glisse = Math.max(m.glisse, Math.abs(x - ax)/0.0167); m.rot = Math.max(m.rot, Math.abs(dy)); m.cap = Math.max(m.cap, Math.abs(t.h - h)*57.3/0.0167); m.zoom = Math.max(m.zoom, Math.abs(cam.fov - af)/0.0167); if (i >= 60 && i < 135) m.tourne += dy; if (nom === 'carve' && i > 150) m.retour = Math.max(m.retour, -dy*Math.sign(m.tourne)); } ax = x; ay = y; af = cam.fov; }
      if (k0) key('keyup', k0); for (const c in m) m[c] = +m[c].toFixed(1); } return O; });
  console.log('      ' + JSON.stringify(r)); for (const n in r) { const m = r[n]; assert(m.cap > 50, n + ' : pas de vrai virage'); assert(m.decale < 5, n + ' : rider décalé de ' + m.decale + ' % du centre'); assert(m.glisse < 10, n + ' : le rider glisse à l\'écran, ' + m.glisse + ' % par seconde'); assert(m.rot < m.cap*1.02, n + ' : la caméra tourne plus vite que le rider'); assert(m.zoom < 5, n + ' : zoom qui pompe, ' + m.zoom + '° par seconde'); }
  assert(r.carve.retour < 3, 'la caméra dépasse puis revient après le virage : ' + r.carve.retour + '° par seconde'); await done(ctx, page);
});
/* ---------- exécution ---------- */
async function done(ctx, page) {
  /* capture de chaque scénario réussi : pour regarder en local. Sur GitHub, personne ne la voit (seuls les échecs sont gardés) et elle coûte 0,5 s ou plus sans carte graphique : on laisse seulement passer une image, pour voir une erreur de dernière minute */
  if (page) await (process.env.CI ? page.evaluate(() => new Promise(ok => { requestAnimationFrame(() => ok()); setTimeout(ok, 5000); })) : page.screenshot({ path: path.join(OUT, ctx.name + '.png') })).catch(() => {});
  const errs = ctx.errors.splice(0);
  await ctx.tracing.stop().catch(() => {}); await ctx.close();
  assert(!errs.length, 'erreurs dans la console :\n  ' + errs.join('\n  '));
}
const NOMS = tests.map(t => t.name), OU = LOT && repartir(NOMS, NAV, LOT[1]).lot, inLot = t => !LOT || OU.get(unite(t.name)) === LOT[0];
if (ARGS.includes('--plan')) { console.log(JSON.stringify(matrice(NOMS))); process.exit(0); }
if (ARGS.includes('--list')) { for (const t of tests.filter(inLot)) console.log(t.name); process.exit(0); }
let fails = 0;
for (const t of tests) {
  if (!inLot(t)) continue;
  if (ONLY && !new RegExp(ONLY).test(t.name)) continue;
  const t1 = Date.now();
  try { await t.fn(); console.log('OK    ' + t.name + '  (' + ((Date.now() - t1) / 1000).toFixed(1) + ' s)'); }
  catch (e) {
    fails++; console.log('ÉCHEC ' + t.name + '\n      ' + String(e.message).split('\n').join('\n      '));
    /* traces pour comprendre : capture de chaque page ouverte, trace Playwright (npx playwright show-trace) */
    for (const c of browser.contexts()) { for (const [i, p] of c.pages().entries()) await p.screenshot({ path: path.join(OUT, 'echec-' + (c.name || 'ctx') + '-' + i + '.png') }).catch(() => {});
      await c.tracing.stop({ path: path.join(OUT, 'trace-' + (c.name || 'ctx') + '.zip') }).catch(() => {}); await c.close().catch(() => {}); }
    if (shared && t.name.startsWith('défi')) shared = shared.page && !shared.page.isClosed() ? shared : null;
  }
}
if (shared && shared.page && !shared.page.isClosed()) await shared.close().catch(() => {});
await browser.close();
if (prodHits.length) { fails++; console.log('ÉCHEC garde prod : requêtes vers la prod bloquées\n      ' + prodHits.join('\n      ')); }
else console.log('OK    garde prod : aucune requête vers workers.dev ni simulator.foil-house.com');
console.log(`\n${tests.filter(t => inLot(t) && (!ONLY || new RegExp(ONLY).test(t.name))).length - fails + (prodHits.length ? 1 : 0)} scénario(s) OK, ${fails} échec(s), ${sec()}. Captures : _tests/out/`);
site.close(); await mock.close();
process.exit(fails ? 1 : 0);
