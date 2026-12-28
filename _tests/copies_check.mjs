// Copies par langue à jour ? (node _tests/copies_check.mjs, sans dépendance) : chaque page /en, /es, /it, /de doit avoir le même contenu que sa page française.
// Seuls les liens (src, href) et le <head> traduit diffèrent. Les copies se refont avec tools/i18n-pages.py (automatique au commit sur le Mac de Paul).
import { existsSync, readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => readFileSync(path.join(ROOT, f), 'utf8');
const body = h => h.slice(h.indexOf('</head>')).replace(/\b(src|href)="[^"]*"/g, '$1').replace(/(data-t="[^"]+"[^>]*>)[^<]*/g, '$1');   // accueil : textes data-t traduits dans chaque copie
const SLUG = JSON.parse(read('lang/xl.js').match(/X\.SLUG = (\{.*\});/)[1]), late = []; let n = 0;
const same = (fr, copy) => { n++; if (!existsSync(path.join(ROOT, copy))) late.push(copy + ' (absente)'); else if (body(read(copy)) !== body(read(fr))) late.push(copy + ' (en retard sur ' + fr + ')'); };
for (const [fr, d] of Object.entries(SLUG)) for (const [l, f] of Object.entries(d)) { const c = l + '/' + f; same(fr, c);
  /* ES / IT : dictionnaire chargé avant la page, sinon la carte reste en anglais */
  if (l !== 'en' && existsSync(path.join(ROOT, c)) && !read(c).split('</head>')[0].includes('lang/' + l + '.js')) late.push(c + ' (dictionnaire pas chargé dans le <head>)'); }
for (const l of ['en', 'es', 'it', 'de']) same('dock.html', l + '/dock.html');
for (const l of ['en', 'es', 'it', 'de']) same('index.html', l + '/index.html');
console.log(late.length ? 'ÉCHEC copies par langue à refaire (tools/i18n-pages.py) :\n  ' + late.join('\n  ') : 'OK    ' + n + ' copies par langue à jour');
process.exit(late.length ? 1 : 0);
