// Met à jour durees.json d'après un ou plusieurs passages GitHub : node _tests/durees.mjs 53134784825 [autre numéro…]   (il faut la commande gh, connectée)
// Pour chaque scénario et chaque navigateur : la médiane des durées « OK … (12.3 s) » lues dans les journaux. Un scénario absent des journaux garde sa durée, un scénario supprimé du fichier de tests disparaît.
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { NAVS, lireDurees } from './lots.mjs';
const runs = process.argv.slice(2); if (!runs.length || runs.some(r => !/^\d+$/.test(r))) { console.log('Donne le numéro d\'un passage GitHub (ou plusieurs).'); process.exit(1); }
const gh = a => execFileSync('gh', ['api', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }), R = 'repos/{owner}/{repo}/actions/' /* gh met le nom du dépôt */, vu = {};
for (const run of runs) for (const j of JSON.parse(gh([R + 'runs/' + run + '/jobs?per_page=100'])).jobs) {
  let nav = -1; for (const l of (/chromium|webkit|firefox/.test(j.name) ? gh(['--allow-escape-sequences', R + 'jobs/' + j.id + '/logs']) : '').split('\n')) {
    const n = l.match(/(chromium|webkit|firefox) [\d.]+ · 3D : /), m = l.match(/OK    (.+)  \(([\d.]+) s\)\s*$/); if (n) nav = NAVS.indexOf(n[1]); else if (m && nav >= 0) ((vu[m[1]] ||= [[], [], []])[nav]).push(+m[2]); } }
const noms = [...new Set(execFileSync(process.execPath, [fileURLToPath(new URL('./e2e.mjs', import.meta.url)), '--list'], { encoding: 'utf8' }).trim().split('\n'))], avant = lireDurees(), mediane = a => { const s = a.slice().sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const D = noms.map(n => [n, NAVS.map((_, i) => vu[n]?.[i].length ? Math.round(mediane(vu[n][i]) * 10) / 10 : avant[n]?.[i] || 0)]).filter(([, d]) => d.some(s => s > 0));
writeFileSync(new URL('./durees.json', import.meta.url), '{\n' + D.map(([n, d]) => '  ' + JSON.stringify(n) + ': [' + d.join(', ') + ']').join(',\n') + '\n}\n');
console.log(D.length + ' scénarios mesurés sur ' + noms.length + '. Total par navigateur : ' + NAVS.map((n, i) => n + ' ' + Math.round(D.reduce((a, [, d]) => a + d[i], 0) / 60) + ' min').join(', '));
