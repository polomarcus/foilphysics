// Lots de la CI : chaque scénario va sur une machine, selon sa durée mesurée (durees.json, en secondes : [Chrome, Safari, Firefox]).
// Règle : du plus long au plus court, chaque scénario va dans le lot le moins chargé. Un scénario nouveau ou renommé, absent de durees.json, compte comme la moyenne de son navigateur.
// Les scénarios « défi » partagent une partie : toujours dans le même lot, dans l'ordre du fichier. Mêmes entrées, mêmes lots : un échec se rejoue avec la même commande.
// Mettre les durées à jour (facultatif, quand les lots se déséquilibrent) : node _tests/durees.mjs <numéro d'un passage GitHub réussi>
import { readFileSync } from 'node:fs';
export const NAVS = ['chromium', 'webkit', 'firefox'];
/* un compte GitHub gratuit a 20 tâches en même temps (https://docs.github.com/en/actions/reference/limits) : 19 lots et le contrôle des copies */
export const MACHINES = 19;
export const lireDurees = () => JSON.parse(readFileSync(new URL('./durees.json', import.meta.url), 'utf8'));
export const unite = nom => nom.startsWith('défi') ? 'défi' : nom;
/* durée prévue de chaque unité (un scénario, ou le groupe « défi ») pour un navigateur */
export function unites(noms, nav, durees) {
  const c = NAVS.indexOf(nav), vu = Object.values(durees).map(d => d[c]).filter(s => s > 0), moyenne = vu.length ? vu.reduce((a, b) => a + b, 0) / vu.length : 1, U = new Map();
  for (const nom of noms) U.set(unite(nom), (U.get(unite(nom)) || 0) + (durees[nom]?.[c] > 0 ? durees[nom][c] : moyenne));
  return U;
}
/* rend { lot: unité -> numéro de lot (1 à n), charge: secondes prévues par lot } */
export function repartir(noms, nav, n, durees = lireDurees()) {
  const charge = Array(n).fill(0), lot = new Map(), U = [...unites(noms, nav, durees)].map(([u, s], i) => ({ u, s, i }));
  for (const { u, s } of U.sort((a, b) => b.s - a.s || a.i - b.i)) { const k = charge.indexOf(Math.min(...charge)); charge[k] += s; lot.set(u, k + 1); }
  return { lot, charge };
}
/* machines par navigateur : une chacun, puis chaque machine de plus va au navigateur dont les lots sont les plus longs */
export function machines(noms, durees = lireDurees(), total = MACHINES) {
  const S = NAVS.map(nav => [...unites(noms, nav, durees).values()].reduce((a, b) => a + b, 0)), n = NAVS.map(() => 1);
  for (let k = NAVS.length; k < total; k++) { const L = S.map((s, i) => s / n[i]); n[L.indexOf(Math.max(...L))]++; }
  return Object.fromEntries(NAVS.map((nav, i) => [nav, n[i]]));
}
/* la liste des tâches GitHub : { nav, lot, sur, prevu } */
export const matrice = (noms, durees = lireDurees()) => Object.entries(machines(noms, durees)).flatMap(([nav, sur]) => repartir(noms, nav, sur, durees).charge.map((s, i) => ({ nav, lot: i + 1, sur, prevu: Math.round(s) })));
