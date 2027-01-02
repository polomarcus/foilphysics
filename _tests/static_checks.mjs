// Contrôles statiques du Dock (rapides, sans navigateur) : node _tests/static_checks.mjs (ne lisent que les fichiers publics du site)
// Chaque contrôle protège d'un piège déjà rencontré : voir le message de chaque échec.
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const html = read('dock.html'), i18n = read('dock-i18n.js');
let fails = 0, passes = 0;
const check = (name, ok, detail = '') => { if (ok) { passes++; console.log('OK    ' + name); } else { fails++; console.log('ÉCHEC ' + name + (detail ? '\n      ' + String(detail).split('\n').slice(0, 12).join('\n      ') : '')); } };

/* 1. syntaxe : le gros module de dock.html (extrait dans un .mjs) et dock-i18n.js */
const mods = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map(m => m[1]);
const main = mods.sort((a, b) => b.length - a.length)[0] || '';
const tmp = mkdtempSync(path.join(tmpdir(), 'dock-ci-'));
const syntax = (file, code) => { const f = path.join(tmp, file); writeFileSync(f, code); try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); return ''; } catch (e) { return String(e.stderr || e.message); } };
check('dock.html : le module principal (' + Math.round(main.length / 1024) + ' Ko) est du JavaScript valide', main.length > 100000 && !syntax('dock-main.mjs', main), syntax('dock-main.mjs', main));
for (const [i, m] of mods.entries()) if (m !== main) { const e = syntax('dock-mod' + i + '.mjs', m); check('dock.html : module secondaire n°' + i + ' valide', !e, e); }
/* tous les scripts du site : une marque de conflit ou une faute de frappe y passait sans être vue */
for (const f of [...readdirSync(ROOT), ...readdirSync(path.join(ROOT, 'lang')).map(x => 'lang/' + x)].filter(x => x.endsWith('.js') && x !== 'dock-i18n.js')) { const code = read(f), e = syntax(f.replace('/', '-').replace(/\.js$/, /^\s*(import|export)\b/m.test(code) ? '.mjs' : '.js'), code); check(f + ' : JavaScript valide', !e, e); }
const e18 = syntax('dock-i18n.js', i18n); check('dock-i18n.js : JavaScript valide', !e18, e18);

/* 2. traductions : chaque clé du français existe dans les 4 autres langues (objets imbriqués compris, listes de même longueur) */
const sb = { window: {} }; sb.globalThis = sb.window; vm.createContext(sb);
let I = {};
try { vm.runInContext(i18n, sb); I = sb.window; } catch (e) { check('dock-i18n.js : s\'exécute', false, e.message); }
const LANGS = ['fr', 'en', 'es', 'it', 'de'], missing = [];
const walk = (fr, other, where) => {
  for (const k of Object.keys(fr)) {
    const a = fr[k], b = other == null ? undefined : other[k];
    if (b === undefined || b === null || b === '') { if (a !== '' && a != null) missing.push(where + '.' + k); continue; }
    if (Array.isArray(a)) { if (!Array.isArray(b) || b.length !== a.length) missing.push(where + '.' + k + ' (liste de ' + a.length + ')'); }
    else if (a && typeof a === 'object') walk(a, b, where + '.' + k);
  }
};
const dicts = Object.keys(I).filter(n => /I18N/.test(n) && I[n] && I[n].fr);
for (const n of dicts) for (const l of LANGS.slice(1)) walk(I[n].fr, I[n][l], n + '.' + l);
check('traductions : ' + dicts.join(', ') + ' complets dans les 5 langues', dicts.length >= 2 && missing.length === 0, missing.slice(0, 20).join('\n'));

/* 3. pas de tiret cadratin (règle de rédaction de Paul) dans les textes du jeu */
const dash = f => read(f).split('\n').map((l, i) => l.includes('—') ? f + ':' + (i + 1) : '').filter(Boolean);
check('aucun tiret cadratin dans dock.html et dock-i18n.js', !dash('dock.html').length && !dash('dock-i18n.js').length, dash('dock.html').concat(dash('dock-i18n.js')).join('\n'));

const e19 = syntax('dock-duo.js', read('dock-duo.js')); check('dock-duo.js : JavaScript valide, sans tiret cadratin', !e19 && !read('dock-duo.js').includes('\u2014'), e19);
for (const f of ['dock-lacs.js', 'dock-lieux.js', 'dock-baignade.js', 'dock-lieu-zoug.js', 'dock-baltique.js', 'dock-savines.js']) { const e = syntax(f, read(f)); check(f + ' (spot caché) : JavaScript valide, sans tiret cadratin, chargé seulement par son adresse, absent du plan du site', !e && !read(f).includes('\u2014') && !new RegExp('modulepreload[^>]+' + f).test(html) && !/spot=(aix|annecy|zoug|kuhlungsborn|savines)/.test(read('sitemap.xml')), e); }
/* un lac décrit dans son fichier ne doit jamais tomber, en silence, dans la version d'Annecy : dans le moteur, tout choix entre Aix et Annecy passe d'abord par « X ? … : ». Et le fichier d'un lieu ne parle que de ce lieu */
{ const L = read('dock-lacs.js').split('\n'), seuls = L.flatMap((l, i) => [...l.matchAll(/AIX \?/g)].filter(m => !/^\s*\/[*/]/.test(l) && !/: \(?$/.test(l.slice(0, m.index))).map(m => 'dock-lacs.js:' + (i + 1) + ' : ' + l.slice(Math.max(0, m.index - 40), m.index + 40))); check('lacs : aucun choix « Aix sinon Annecy » sans le cas d\'un lieu décrit à part', read('dock-lacs.js').includes('AIX ?') && !seuls.length, seuls.join('\n'));
  const autres = readdirSync(ROOT).filter(f => /^dock-lieu-.+\.js$/.test(f)).flatMap(f => (read(f).match(/annecy|duingt|reblochon|albigny|bourdeau|aix-les|cyclable|impérial|fondue volante/gi) || []).map(x => f + ' : ' + x)); check('lieux décrits à part : aucun nom d\'un autre lac', !autres.length, autres.join('\n')); }
{ const morts = ['en', 'es', 'it', 'de'].flatMap(l => { const b = read(l + '/index.html'); return [...b.slice(0, b.indexOf('var TR = {')).matchAll(/href="([^"#?:]+\.html)[^"]*"/g)].map(m => path.posix.join(l, m[1])).filter(f => !existsSync(path.join(ROOT, f))); }); check('accueils traduits : chaque lien mène à une vraie page, sans attendre le script', !morts.length, [...new Set(morts)].join(', ')); }
const e20 = syntax('dock-carnon.js', read('dock-carnon.js')); check('dock-carnon.js : JavaScript valide, sans tiret cadratin, chargé seulement à la demande', !e20 && !read('dock-carnon.js').includes('\u2014') && !/modulepreload[^>]+dock-carnon/.test(html), e20);
/* 4. cache-buster : sans ?v=, les navigateurs gardent l'ancien dock-i18n.js après une mise en ligne */
check('dock.html charge dock-i18n.js avec un cache-buster ?v=', /<script[^>]+src="dock-i18n\.js\?v=[0-9]{8}[a-z]*"/.test(html));

/* 4 bis. ?debug=1 n'ouvre les crochets __dock* qu'en local : sinon n'importe qui piloterait le jeu depuis l'adresse du vrai site */
const dbgDef = (html.match(/var DOCK_DBG = [^\n]*/) || [''])[0];
check('?debug=1 réservé au local (DOCK_DBG limité à localhost, 127.0.0.1, [::1], *.localhost, *.test)', /location\.hostname/.test(dbgDef) && /localhost/.test(dbgDef) && !/\[\?&\]debug=1\/\.test\(location\.search\)\s*\)/.test(html.replace(dbgDef, '')) && (html.match(/\[\?&\]debug=1/g) || []).length === 1,
  'chaque lecture de debug=1 doit passer par DOCK_DBG (une seule définition, avec le test du nom d\'hôte)');
/* 4 ter. le toast (message éphémère, z-index au-dessus de la carte de fin) ne doit jamais recevoir de clic, même éteint (opacité 0) :
   sinon il couvre le bas des boutons Partager / Retenter / Menu (retour de joueur, 2026-12-17) */
const toastCss = (html.match(/\.toast\{[^}]*\}/) || [''])[0];
check('le toast ne capte aucun clic (pointer-events:none)', /pointer-events:\s*none/.test(toastCss), toastCss);
/* 5. classement : l'adresse de prod du Worker, et ?lb= limité à localhost */
check('LB_PROD pointe vers le vrai Worker', /var LB_PROD = 'https:\/\/dock-leaderboard\.foilhouse\.workers\.dev'/.test(html));
check('?lb= n\'accepte que localhost (pas de classement détourné par un lien)', /\/\^http:\\\/\\\/\(localhost\|127\\\.0\\\.0\\\.1\):\\d\+\$\//.test(html));

/* 6. piège connu : dans dock.html les lignes sont longues ; un « // commentaire » au milieu d'une ligne avale tout le code qui suit */
const strip = line => { let out = '', q = '', i = 0;
  for (; i < line.length; i++) { const c = line[i];
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = ''; out += ' '; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; out += ' '; continue; }
    if (c === '\\') { out += '  '; i++; continue; }
    if (c === '/' && line[i + 1] === '/') return { code: out, comment: line.slice(i + 2) };
    if (c === '/' && line[i + 1] === '*') { const j = line.indexOf('*/', i + 2); if (j < 0) return { code: out, comment: '' }; out += ' '.repeat(j + 2 - i); i = j + 1; continue; }
    out += c; }
  return { code: out, comment: null }; };
const swallowed = [];
/* code reconnu après le commentaire : point-virgule collé (« ; » avec une espace avant est de la typographie française), puis instruction, appel ou affectation ; ou accolade fermante en fin de ligne */
const CODE_AFTER = /((?<=\S);\s*(const|let|var|if|for|while|return|function|await|[\w$.[\]]+\s*\(|[\w$.[\]]+\s*[+\-*/]?=[^=>]))|([\w$.\]]+\s*[+\-*/]?=\s*[^=>\s][^;]*(?<=\S);)|(\)\s*;\s*\}?\s*$)|(\}\s*\)\s*;?\s*$)|(\}\s*$)/;
const inModule = (() => { const lines = html.split('\n'), out = []; let on = false;
  for (const [n, l] of lines.entries()) { if (/<script type="module">/.test(l)) on = true; if (on) out.push([n + 1, l]); if (/<\/script>/.test(l)) on = false; } return out; })();
for (const [n, l] of inModule) {
  const { code, comment } = strip(l);
  if (comment === null || !code.trim() || /https?:$/.test(code.trimEnd())) continue;
  if (CODE_AFTER.test(comment)) swallowed.push('dock.html:' + n + '  //' + comment.slice(0, 110));
}
check('aucun « // commentaire » au milieu d\'une ligne suivi de code (le code serait désactivé)', swallowed.length === 0, swallowed.join('\n'));
/* le détecteur lui-même : il doit voir le piège, et laisser passer les commentaires de fin de ligne et les adresses */
const det = l => { const { code, comment } = strip(l); return comment !== null && !!code.trim() && CODE_AFTER.test(comment); };
check('détecteur de commentaire avaleur : attrape les cas connus, ignore les faux positifs',
  det("  const a = 1; // rayon du foil const b = 2; f(b); }") && det("x(); // à revoir y = 3;") && det("if(k){ go(); // fin } ") && !det("    title: 'Le Dock',   // pas T.title (le titre du garage)") && !det("const u = 'https://x.y/z'; f(u);") && !det("const r = /\\/\\//; f(r);"));

/* 6 bis. three.js est hébergé avec le site : aucun CDN, et chaque module importé (même par un autre module) est présent */
const T3 = 'assets/three/', need = new Set(['three.module.min.js', 'LICENSE']), todo = [...(html + read('prof3d.js') + read('dock-corps.js') + read('dock-foil.js')).matchAll(/from 'three\/addons\/([^']+)'/g)].map(m => 'jsm/' + m[1]);
while (todo.length) { const f = todo.pop(); if (need.has(f)) continue; need.add(f); if (existsSync(path.join(ROOT, T3 + f))) for (const m of read(T3 + f).matchAll(/from '(\.[^']+)'/g)) todo.push(path.posix.join(path.posix.dirname(f), m[1])); }
const lost = [...need].filter(f => !existsSync(path.join(ROOT, T3 + f)));
check('three.js : ' + need.size + ' fichiers présents dans assets/three, aucun CDN', !lost.length && need.size > 10 && !/unpkg|jsdelivr|cdnjs/.test(html), lost.join('\n'));
/* 6 bis b. préchargement : chaque <link rel="modulepreload"> vise exactement un module importé (?v= compris), sinon il est téléchargé deux fois ; et chaque fichier du décor existe */
const pre = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]), want = new Set([...[...need].filter(f => f.endsWith('.js')).map(f => T3 + f), ...[...main.matchAll(/^import [^\n]*from '\.\/([^']+)'/gm)].map(m => m[1])]);
check('modulepreload : ' + pre.length + ' liens identiques aux imports', pre.length === want.size && pre.every(f => want.has(f)), 'en trop : ' + pre.filter(f => !want.has(f)).join(', ') + '\nmanquants : ' + [...want].filter(f => !pre.includes(f)).join(', '));
const decor = [...main.matchAll(/natInst\(D \+ '([^']+)'/g)].map(m => 'assets/decor/' + m[1]), files = [...decor, ...new Set([...main.matchAll(/'(assets\/[^']+\.\w+)'/g)].map(m => m[1]))];
for (const g of decor) if (existsSync(path.join(ROOT, g))) { const j = JSON.parse(read(g)); files.push(...[...j.buffers, ...j.images].map(x => 'assets/decor/' + x.uri)); }
const gone = files.filter(f => !existsSync(path.join(ROOT, f)));
check('décor, ciel et logo : ' + new Set(files).size + ' fichiers présents', decor.length >= 7 && !gone.length, gone.join('\n'));
/* 6 ter. les copies par langue (tools/i18n-pages.py) suivent dock.html : tout ce qui suit le <head> doit être identique */
const bodyOf = h => h.slice(h.indexOf('</head>')), late = ['en', 'es', 'it', 'de'].filter(l => !existsSync(path.join(ROOT, l, 'dock.html')) || bodyOf(read(l + '/dock.html')) !== bodyOf(html));
check('copies /en/, /es/, /it/, /de/dock.html à jour', !late.length, 'à refaire avec tools/i18n-pages.py : ' + late.join(', '));

/* 6 quater. multijoueur : de chaque échelle, les 60 premiers mètres tout droit restent à plus de 10 m de la ligne du pêcheur (et à plus de 3 m du surfeur) */
{ const nums = (re, src) => (src.match(re) || []).slice(1).map(Number), slots = JSON.parse(read('dock-duo.js').match(/SLOT_X = (\[[^\]]+\])/)[1]), [bx, hx, far] = nums(/const bx = (-?\d+), bz = shoreZ\(-?\d+\) \+ 3, hx = (-?\d+), hz = shoreZ\(-?\d+\) - (\d+)/, html), [sx] = nums(/const SURF = \{x: (-?\d+)/, html);
  const near = slots.filter(x => { for (let k = 0; k <= 1; k += 0.05) if (Math.abs(x - (bx + (hx - bx)*k)) < 10) return true; return Math.abs(x - sx) < 3; });
  check('multijoueur : ' + slots.length + ' échelles loin de la ligne du pêcheur et du surfeur', slots.length === 8 && new Set(slots).size === 8 && far > 0 && !near.length, 'trop près : x = ' + near.join(', ')); }

/* 7. la trace derrière le foil a été retirée (retour de Paul) */
check('pas de « trail.visible = true »', !/trail\.visible\s*=\s*true/.test(html));
/* une image dessinée (canvas) qui devient une texture doit rester en mémoire normale : sinon, sans vraie carte graphique, elle arrive parfois noire ou vide. Seules exceptions : l'image à partager et le voile, qui ne vont pas dans la 3D */
{ const oubli = ['dock.html', 'dock-carnon.js', 'dock-egg.js', 'dock-corps.js', 'rider3d.js', 'dock-lacs.js', 'dock-lieux.js', 'dock-baignade.js', 'dock-lieu-zoug.js', 'dock-baltique.js', 'dock-savines.js'].filter(f => existsSync(path.join(ROOT, f))).flatMap(f => readFileSync(path.join(ROOT, f), 'utf8').split('\n').map((l, i) => /getContext\('2d'\)/.test(l) && !/function shareCanvas|w = Math\.max\(8, Math\.round\(W\/8\)\)/.test(l) ? f + ':' + (i + 1) : '').filter(Boolean)); check('images des textures gardées en mémoire normale (willReadFrequently)', !oubli.length, oubli.join(', ')); check('toiles des ailes et planches : en mémoire normale sans carte graphique', /k\.getContext\('2d', \{willReadFrequently: SANS\}\)/.test(readFileSync(path.join(ROOT, 'dock-foil.js'), 'utf8')) && /if\(SOFT\) sansCarte\(\);/.test(html)); }

/* 8. blocs partagés client/serveur présents (test.py vérifie qu'ils sont identiques) */
check('blocs DEFI-RULES et PSEUDO-RULES présents dans dock.html', /DEFI-RULES-START[\s\S]+DEFI-RULES-END/.test(html) && /PSEUDO-RULES-START[\s\S]+PSEUDO-RULES-END/.test(html));

/* 8 bis. la Prof Foil est une femme, dans toutes les langues */
{ const il = ['dock.html', 'dock-i18n.js', 'dock-egg.js', 'dock-duo.js', 'dock-carnon.js', 'dock-lacs.js', 'dock-lieu-zoug.js', 'dock-baltique.js', 'dock-savines.js', 'dock-carriere.js'].flatMap(f => (read(f).match(/['"«>][^'"«<\n]{0,12}\b(Le Prof|El Profe?|Il Prof|Der Prof)\b[^'"\n]{0,40}/g) || []).map(x => f + ' : ' + x));
  check('la Prof Foil au féminin partout', !il.length, il.join('\n')); }

/* 8 ter. pas de mot de marin : on dit « d'angle » ou « ça penche », jamais « gîte » (retour de Paul). Seulement les textes affichés, pas les commentaires du code */
{ const vu = ['index.html', 'accueil.html', 'carve.html', 'vitesse.html', 'debutant.html', 'long-distance.html', 'formules.html', 'dock.html'].filter(f => existsSync(path.join(ROOT, f))).flatMap(f => { const t = read(f), hors = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, ''); return [...(hors.match(/.{0,30}g[iî]te(?![\w"=])(?!\{).{0,20}/gi) || []), ...(t.match(/\bt\(['"`][^'"`]*gîte[^'"`]*/gi) || [])].map(x => f + ' : ' + x); });
  check("pas de « gîte » dans les textes affichés", !vu.length, vu.join('\n')); }

/* 8 quater. la version affichée au chargement du jeu est au moins aussi récente que chaque fichier qu'il charge */
{ const t = read('dock.html'), v = (/id="bootv" data-v="(\w+)"/.exec(t) || [])[1] || '', rang = x => x.slice(0, 8) + String(x.length).padStart(2, '0') + x.slice(8), max = [...t.matchAll(/\?v=(20\d{6}[a-z]*)/g)].map(m => m[1]).sort((a, b) => rang(a) < rang(b) ? 1 : -1)[0];
  check('version affichée au chargement du jeu à jour', v && rang(v) >= rang(max), 'dock.html affiche « ' + v + ' », le fichier le plus récent est « ' + max + ' » : change data-v de #bootv'); }

/* 9. images de partage (WhatsApp, Instagram…) : présentes, 1200 × 630, et assez légères pour être affichées en grand (WhatsApp ignore les images lourdes) */
{ const P = ['', 'en/', 'es/', 'it/', 'de/'].flatMap(d => readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.html')).map(f => d + f)), bad = new Set(); let n = 0;
  for (const f of P) { const m = read(f).match(/og:image" content="https:\/\/simulator\.foil-house\.com\/([\w-]+\.jpg)/); if (!m) continue; n++; const q = path.join(ROOT, m[1]); if (!existsSync(q)) { bad.add(m[1] + ' absente'); continue; }
    const b = readFileSync(q); let i = 2, w = 0, h = 0; while (i < b.length) { const k = b[i + 1]; if (k >= 0xc0 && k <= 0xc3) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; } i += 2 + b.readUInt16BE(i + 2); } if (w !== 1200 || h !== 630 || b.length > 300000) bad.add(m[1] + ' ' + w + '×' + h + ' ' + b.length + ' octets'); }
  check('images de partage : ' + n + ' pages, 1200 × 630, moins de 300 Ko', n > 20 && !bad.size, [...bad].join(', ')); }

/* 10. petite carrière (dock-carriere.js) : le calcul des lieux finis et du foil d'or. Gagné, c'est gagné, même si un lieu ou un objectif arrive ensuite */
{ const M = await import(new URL('../dock-carriere.js', import.meta.url)), ids = n => Array.from({ length: n }, (_, i) => 'o' + i), lieu = (k, t, n, joue = true) => ({ k, ids: ids(t), faits: ids(n), joue }), vide = { car: [], gar: [] }, B = (L, p = vide) => M.bilan(L.map(x => ({ nom: x.k, ...x })), p, 'm'), un = (...a) => B([lieu('a', ...a)]).lieux[0];
  const bon = [['rien joué', !un(36, 0, false).fini && un(36, 0, false).reste === 29], ['36 objectifs : 28 ne suffisent pas, 29 suffisent', !un(36, 28).fini && un(36, 28).reste === 1 && un(36, 29).fini && un(36, 29).reste === 0],
    ['80 % arrondi au-dessus', [[10, 8], [16, 13], [23, 19], [24, 20], [39, 32], [5, 4], [1, 1]].every(([t, b]) => un(t, 0).but === b && !un(t, b - 1).fini && un(t, b).fini)], ['objectifs réussis ailleurs, mais aucune partie ici', !un(36, 36, false).fini && un(36, 36, false).reste === 0], ['lieu dont la liste n\'est pas encore connue : jamais fini', !un(0, 0).fini],
    ['un seul lieu ne donne pas le foil d\'or', (b => b.neuf && b.finis === 1 && b.poche.car.join() === 'm-a' && !b.poche.gar.length)(B([lieu('a', 10, 8), lieu('b', 10, 7)]))], ['tous finis : foil d\'or, annoncé une seule fois', (b => b.poche.gar.join() === 'or' && b.etapes[0].neuf && !B([lieu('a', 10, 8), lieu('b', 10, 9)], b.poche).neuf)(B([lieu('a', 10, 8), lieu('b', 10, 9)]))],
    ['lieu ajouté après : le foil d\'or reste', (b => b.etapes[0].ok && !b.etapes[0].neuf && b.finis === 1 && b.poche.gar.join() === 'or')(B([lieu('a', 10, 8), lieu('c', 20, 0, false)], { car: ['m-a'], gar: ['or'] }))], ['objectif ajouté après : le lieu reste fini', (b => b.lieux[0].fini && !b.neuf)(B([lieu('a', 12, 8), lieu('b', 10, 0)], { car: ['m-a'], gar: [] }))],
    ['lieu retiré du jeu : rien ne se perd, ni les autres listes', (b => b.poche.car.join() === 'vieux,m-a' && b.poche.defi.join() === 'x')(B([lieu('a', 10, 8), lieu('b', 10, 0)], { car: ['vieux'], gar: [], defi: ['x'] }))], ['deux appareils additionnés : la moitié des lieux sur chacun suffit', (b => b.poche.gar.join() === 'or')(B([lieu('a', 10, 0), lieu('b', 10, 0)], { car: ['m-a', 'm-b'], gar: [] }))],
    ['un lieu après l\'autre : seul le premier est ouvert, puis le suivant', (b => b.lieux.map(x => +x.ouvert).join('') === '100' && b.suite.k === 'a' && b.lieux[2].attend === 'b')(B([lieu('a', 10, 7), lieu('b', 10, 0), lieu('c', 10, 0)])) && (b => b.lieux.map(x => +x.ouvert).join('') === '110' && b.suite.k === 'b')(B([lieu('a', 10, 8), lieu('b', 10, 0), lieu('c', 10, 0)]))],
    ['lieu déjà réussi hors de l\'ordre : il reste ouvert, mais n\'ouvre pas la suite', (b => b.lieux.map(x => +x.ouvert).join('') === '1010' && b.lieux[3].attend === 'b' && b.finis === 1 && b.suite.k === 'a')(B([lieu('a', 10, 0), lieu('b', 10, 0), lieu('c', 10, 9), lieu('d', 10, 0)]))],
    ['un spot fini hors de l\'ordre n\'annonce pas une ouverture, un spot fini dans l\'ordre oui', !B([lieu('a', 10, 0), lieu('b', 10, 0), lieu('c', 10, 9)]).ouvre && B([lieu('a', 10, 8), lieu('b', 10, 0)]).ouvre && !B([lieu('a', 10, 8), lieu('b', 10, 0), lieu('c', 10, 9)], { car: ['m-a'], gar: [] }).ouvre],
    ['une autre marque ne compte pas', (b => b.finis === 0 && b.poche.car.join() === 'x-a' && !b.neuf)(B([lieu('a', 10, 0)], { car: ['x-a'], gar: [] }))],
    ['lieux et récompenses gardés par le compte', !existsSync(path.join(ROOT, 'dock-save.js')) || await (async () => { const S = await import(new URL('../dock-save.js', import.meta.url)), W = {}, lieux = [...html.match(/const CARTES = \[(.*?)\]\];/)[1].matchAll(/\['\w*', '(\w+)'/g)].map(m => m[1]), marques = (new Function('window', read('ailes.js'))(W), W.FOIL_WINGS.filter(b => b.w.length).map(b => b.k)), car = marques.flatMap(m => lieux.map(l => m + '-' + l)), gar = M.ETAPES.map(e => e.gain), e = S.saveClean({ e: { car, gar } }).e; return lieux.length > 5 && marques.length > 20 && new Set(marques).size === marques.length && marques.every(m => S.saveClean({ p: { marque: [m, 1] } }).p.marque[0] === m) && car.every(k => e.car.includes(k)) && gar.every(k => e.gar.includes(k)); })()],
    ['codes acceptés par la sauvegarde', M.ETAPES.every(e => /^[A-Za-z0-9_-]{1,16}$/.test(e.gain))], ['une ligne de textes par étape, 5 langues', LANGS.every(l => M.ETAPES.every(e => ((I.DOCK_I18N_EXTRA[l].car || {}).et[e.id] || []).length === 4))]].filter(x => !x[1]).map(x => x[0]);
  check('carrière : calcul des lieux finis et du foil d\'or', !bon.length, bon.join('\n')); { const noms = [...new Set([...read('dock-carriere.js').split('const CSS = `')[1].split('`;')[0].matchAll(/\.([a-z][\w-]*)(?=[\s{.,:>)])/g)].map(m => m[1]))].filter(n => !['fini', 'neuf', 'ok', 'on'].includes(n)), pris = noms.filter(n => new RegExp('\\.' + n + '(?![\\w-])[^;}]*\\{').test(html)); check('dock-carriere.js : aucun nom de style déjà pris par le jeu (' + noms.length + ' noms)', noms.length > 10 && !pris.length, pris.join(', ')); }
  check('dock-carriere.js : sans tiret cadratin, chargé seulement à la demande', !read('dock-carriere.js').includes('\u2014') && !/modulepreload[^>]+dock-carriere/.test(html) && !/<script[^>]+dock-carriere/.test(html)); }

console.log(`\n${passes} OK, ${fails} échec(s)`);
process.exit(fails ? 1 : 0);
