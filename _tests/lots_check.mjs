// Les lots de la CI contiennent-ils tous les scénarios, une seule fois chacun ? (node _tests/lots_check.mjs, sans navigateur ni dépendance ; lancé par npm test)
// On demande à e2e.mjs, avec les options de la CI, ce que chaque lot lancerait : c'est le vrai chemin qui est vérifié, pas une copie.
// Vérifie aussi que main n'est dispensé de tests que pour un contenu déjà passé au vert, à l'identique (plan_ci.mjs).
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { MACHINES, NAVS, lireDurees, matrice, repartir, unite } from './lots.mjs';
import { dejaTeste } from './plan_ci.mjs';
const E2E = fileURLToPath(new URL('./e2e.mjs', import.meta.url)), lance = promisify(execFile);
const demande = async (...a) => (await lance(process.execPath, [E2E, ...a], { maxBuffer: 1 << 26 })).stdout.trim().split('\n').filter(Boolean);
let fails = 0; const check = (nom, ok, detail = '') => { if (!ok) fails++; console.log((ok ? 'OK    ' : 'ÉCHEC ') + nom + (ok || !detail ? '' : '\n      ' + detail)); };
const compte = L => { const m = new Map(); for (const x of L) m.set(x, (m.get(x) || 0) + 1); return m; };
/* ce qui manque ou revient en trop dans les lots, par rapport à la liste complète */
const ecarts = (tous, lots) => { const A = compte(tous), B = compte(lots.flat()); return [...new Set([...A.keys(), ...B.keys()])].filter(k => A.get(k) !== B.get(k)).map(k => (B.get(k) || 0) + ' fois au lieu de ' + (A.get(k) || 0) + ' : ' + k); };

/* le lot se lit dans la liste en avançant toujours (un même nom peut y être deux fois) */
const dansLOrdre = (tous, lot) => { let k = -1; return lot.every(x => (k = tous.indexOf(x, k + 1)) >= 0); };

/* 1. les tâches prévues : pour chaque navigateur, les lots 1 à n, un de chaque */
const M = JSON.parse((await demande('--plan'))[0]), tous = await demande('--list'), ecrits = (readFileSync(E2E, 'utf8').match(/^(?:for \(.*\) )?test\('/gm) || []).length;
check('lots : ' + M.length + ' tâches, ' + MACHINES + ' au plus', M.length <= MACHINES && M.every(t => NAVS.includes(t.nav)));
check('liste : ' + tous.length + ' scénarios, au moins un par test( écrit dans e2e.mjs (' + ecrits + ')', ecrits > 200 && tous.length >= ecrits);
await Promise.all(NAVS.map(async nav => { const T = M.filter(t => t.nav === nav), n = T.length, L = await Promise.all(T.map(t => demande('--list', '--browser', nav, '--lot', t.lot + '/' + t.sur))), e = ecarts(tous, L);
  check(nav + ' : lots 1 à ' + n + ', un de chaque', n > 0 && T.every((t, i) => t.sur === n && t.lot === i + 1), JSON.stringify(T));
  /* 2. ce que chaque lot lance vraiment */
  check(nav + ' : chaque scénario est dans un lot et un seul', !e.length && L.every(l => l.length), e.slice(0, 8).join('\n      '));
  check(nav + ' : les « défi », qui partagent une partie, sont ensemble ; chaque lot suit l\'ordre du fichier', L.filter(l => l.some(x => x.startsWith('défi'))).length === 1 && L.every(l => dansLOrdre(tous, l))); }));
/* 3. la règle tient aussi quand durees.json est vide ou périmé : scénarios nouveaux, renommés ou disparus, et pour n'importe quel nombre de lots */
{ const noms = [...tous, 'scénario tout neuf', 'défi : tout neuf'], pb = []; for (const D of [{}, lireDurees(), { ...lireDurees(), 'scénario disparu': [999, 999, 999] }]) for (const nav of NAVS) for (let n = 1; n <= 20; n++) { const { lot } = repartir(noms, nav, n, D); if (noms.some(x => !(lot.get(unite(x)) >= 1 && lot.get(unite(x)) <= n)) || lot.has('scénario disparu') || new Set(lot.values()).size !== n) pb.push(nav + ' ' + n); }
  check('lots : règle juste pour 1 à 20 lots, même avec des scénarios nouveaux, renommés ou disparus', !pb.length && matrice(noms, {}).length === MACHINES, pb.join(', ')); }
/* 4. le contrôle lui-même voit un oubli et un doublon */
check('contrôle : un scénario oublié ou lancé deux fois serait vu', ecarts(['a', 'b'], [['a']]).length === 1 && ecarts(['a', 'b'], [['a'], ['a', 'b']]).length === 1 && !ecarts(['a', 'b', 'b'], [['b', 'b'], ['a']]).length);
/* 5. le workflow lance bien ces tâches, et rien d'autre */
{ const y = readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8'); check('workflow : les lots viennent de plan_ci.mjs', y.includes('include: ${{ fromJSON(needs.plan.outputs.lots) }}') && y.includes('--browser ${{ matrix.nav }} --lot ${{ matrix.lot }}/${{ matrix.sur }}') && y.includes('node plan_ci.mjs >> "$GITHUB_OUTPUT"'));
  check('workflow : ni secret, ni pull_request_target, ni droit d\'écriture, actions épinglées', !/secrets\.|pull_request_target:|:\s*write\b|\$\{\{\s*github\.(event|head_ref)/.test(y.replace(/^\s*#.*$/gm, '')) && [...y.matchAll(/uses: (\S+)/g)].every(m => /@[0-9a-f]{40}$/.test(m[1])) && /image: \S+@sha256:[0-9a-f]{64}/.test(y)); }

/* 6. push sur main : dispensé seulement si ces fichiers exacts sont déjà passés au vert */
const h = c => c.repeat(40), M0 = h('a'), AV = h('b'), PR = h('c'), ARBRE = h('d'), T0 = Date.parse('2027-01-01T12:00:00Z');
const faux = (x = {}) => async ch => { const R = { ['commits/' + M0]: { parents: [{ sha: AV }, { sha: PR }], commit: { tree: { sha: ARBRE } } }, ['commits/' + PR]: { commit: { tree: { sha: ARBRE } } }, ['compare/' + AV + '...' + PR]: { behind_by: 0 }, ['commits/' + PR + '/pulls']: [{ base: { ref: 'main' } }],
  ['actions/workflows/tests.yml/runs?event=pull_request&status=success&head_sha=' + PR]: { workflow_runs: [{ id: 5, event: 'pull_request', conclusion: 'success', head_sha: PR, updated_at: '2027-01-01T11:30:00Z' }] }, ...x }; if (!(ch in R)) throw new Error('chemin inattendu ' + ch); return R[ch]; };
const quoi = { evenement: 'push', ref: 'refs/heads/main', sha: M0, maintenant: T0 }, essai = async (q, x) => !!(await dejaTeste({ ...quoi, ...q }, faux(x))).url, runs = 'actions/workflows/tests.yml/runs?event=pull_request&status=success&head_sha=' + PR;
check('main : rien à refaire quand la PR a testé exactement ces fichiers', await essai());
const refus = { 'une PR': [{ evenement: 'pull_request', ref: 'refs/pull/1/merge' }], 'un lancement à la main': [{ evenement: 'workflow_dispatch' }], 'un push direct': [{}, { ['commits/' + M0]: { parents: [{ sha: AV }], commit: { tree: { sha: ARBRE } } } }], 'un contenu différent': [{}, { ['commits/' + PR]: { commit: { tree: { sha: h('e') } } } }],
  'une PR en retard sur main': [{}, { ['compare/' + AV + '...' + PR]: { behind_by: 2 } }], 'une PR vers une autre branche': [{}, { ['commits/' + PR + '/pulls']: [{ base: { ref: 'main' } }, { base: { ref: 'arche' } }] }], 'aucun passage vert': [{}, { [runs]: { workflow_runs: [] } }], 'un passage vert de la veille': [{ maintenant: T0 + 2 * 864e5 }], 'une réponse vide': [{}, { ['compare/' + AV + '...' + PR]: {} }] };
for (const [nom, [q, x]] of Object.entries(refus)) check('main : tout est relancé après ' + nom, !(await essai(q, x)));
process.exitCode = fails ? 1 : 0;
