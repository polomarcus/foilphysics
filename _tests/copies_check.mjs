// Copies par langue à jour ? (node _tests/copies_check.mjs, sans dépendance) : chaque page /en, /es, /it, /de doit avoir le même contenu que sa page française.
// Seuls les liens (src, href) et le <head> traduit diffèrent. Les copies se refont avec tools/i18n-pages.py (automatique au commit sur le Mac de Paul).
import { existsSync, readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => readFileSync(path.join(ROOT, f), 'utf8');
/* textes traduits écrits dans chaque copie (data-i18n des pages, data-t de l'accueil) : seul leur contenu peut différer */
const sansTextes = h => { const re = /<script\b[\s\S]*?<\/script>|<!--[\s\S]*?-->|<([a-zA-Z][\w-]*)\b[^<>]*\bdata-i18n="([^"]+)"[^<>]*>/g; let out = '', i = 0, m; const T = {};
  while ((re.lastIndex = i, m = re.exec(h))) { const fin = m.index + m[0].length; out += h.slice(i, fin); i = fin; if (!m[2]) continue; const q = new RegExp('<(/?)' + m[1] + '\\b[^<>]*>', 'gi'); q.lastIndex = i; let d = 1, x; while (d && (x = q.exec(h))) d += x[1] ? -1 : 1; if (!x) throw new Error('balise non fermée : ' + m[2]); T[m[2]] = h.slice(i, x.index); i = x.index; }
  return { h: out + h.slice(i), T }; };
const body = h => sansTextes(h.slice(h.indexOf('</head>'))).h.replace(/\b(src|href)="[^"]*"/g, '$1').replace(/(data-t="[^"]+"[^>]*>)[^<]*/g, '$1');
const SLUG = JSON.parse(read('lang/xl.js').match(/X\.SLUG = (\{.*\});/)[1]), late = []; let n = 0;
const same = (fr, copy) => { n++; if (!existsSync(path.join(ROOT, copy))) late.push(copy + ' (absente)'); else if (body(read(copy)) !== body(read(fr))) late.push(copy + ' (en retard sur ' + fr + ')'); };
for (const [fr, d] of Object.entries(SLUG)) for (const [l, f] of Object.entries(d)) { const c = l + '/' + f; same(fr, c);
  /* ES / IT : dictionnaire chargé avant la page, sinon la carte reste en anglais */
  if (l !== 'en' && existsSync(path.join(ROOT, c)) && !read(c).split('</head>')[0].includes('lang/' + l + '.js')) late.push(c + ' (dictionnaire pas chargé dans le <head>)'); }
/* ce que lit Google avant le JavaScript : les phrases de la copie ne sont plus en français */
const phrases = f => { const h = read(f); return sansTextes(h.slice(h.indexOf('</head>'))).T; };
for (const [fr, d] of Object.entries(SLUG)) { const F = phrases(fr), longs = Object.keys(F).filter(k => F[k].replace(/<[^>]*>/g, '').trim().length > 25); for (const [l, f] of Object.entries(d)) { const C = phrases(l + '/' + f), reste = longs.filter(k => C[k] === F[k]); if (!longs.length || reste.length) late.push(l + '/' + f + ' (textes restés en français : ' + reste.slice(0, 5).join(', ') + ')'); } }
for (const l of ['en', 'es', 'it', 'de']) same('dock.html', l + '/dock.html');
for (const l of ['en', 'es', 'it', 'de']) same('index.html', l + '/index.html');
console.log(late.length ? 'ÉCHEC copies par langue à refaire (tools/i18n-pages.py) :\n  ' + late.join('\n  ') : 'OK    ' + n + ' copies par langue à jour');
process.exit(late.length ? 1 : 0);
