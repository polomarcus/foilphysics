// Premier job de la CI (.github/workflows/tests.yml) : node _tests/plan_ci.mjs >> "$GITHUB_OUTPUT"
// Écrit lots=[…], la liste des tâches E2E, ou lots=[] quand il n'y a rien à refaire.
// Rien à refaire : un push sur main dont les fichiers sont, au bit près, ceux qu'une PR vient de passer au vert sur les trois navigateurs. Au moindre doute (réponse absente, PR en retard sur main, vieux passage…), tout est relancé.
// Seules des adresses publiques de l'API GitHub sont lues, avec le jeton en lecture seule du job. Aucun texte venu d'une PR n'est écrit dans la sortie.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHA = /^[0-9a-f]{40}$/, JOUR = 864e5;
/* rend l'adresse du passage qui a déjà testé ce contenu, ou '' et la raison. api(chemin) rend le JSON de l'API du dépôt (remplacée par une fausse dans lots_check.mjs) */
export async function dejaTeste({ evenement, ref, sha, maintenant = Date.now() }, api) {
  const non = pourquoi => ({ url: '', pourquoi });
  if (evenement !== 'push' || ref !== 'refs/heads/main' || !SHA.test(sha || '')) return non('pas un push sur main');
  const c = await api('commits/' + sha), [avant, pr] = (c.parents || []).map(p => p.sha);
  if ((c.parents || []).length !== 2 || !SHA.test(avant) || !SHA.test(pr)) return non('pas une fusion de PR');
  const tete = await api('commits/' + pr);
  if (!SHA.test(c.commit?.tree?.sha || '') || c.commit.tree.sha !== tete.commit?.tree?.sha) return non('le contenu fusionné n\'est pas celui de la PR');
  /* la PR contenait déjà tout main : GitHub a donc testé exactement ces fichiers, pas un mélange avec un main plus ancien */
  const ecart = await api('compare/' + avant + '...' + pr);
  if (ecart.behind_by !== 0) return non('la PR n\'était pas à jour avec main');
  /* le même commit proposé aussi vers une autre branche : son passage a pu tester un autre mélange */
  const prs = await api('commits/' + pr + '/pulls');
  if (!Array.isArray(prs) || !prs.length || prs.some(p => p.base?.ref !== 'main')) return non('PR introuvable, ou pas vers main');
  const runs = (await api('actions/workflows/tests.yml/runs?event=pull_request&status=success&head_sha=' + pr)).workflow_runs || [];
  const bon = runs.find(r => r.conclusion === 'success' && r.event === 'pull_request' && r.head_sha === pr && maintenant - Date.parse(r.updated_at) < JOUR);   /* un jour au plus : la mer et le spot changent chaque jour */
  return bon ? { url: 'https://github.com/' + (process.env.GITHUB_REPOSITORY || '') + '/actions/runs/' + Number(bon.id), pourquoi: '' } : non('pas de passage vert de la PR depuis moins de 24 h');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const E = process.env, api = async chemin => { const r = await fetch((E.GITHUB_API_URL || 'https://api.github.com') + '/repos/' + E.GITHUB_REPOSITORY + '/' + chemin, { headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(E.GH_TOKEN ? { Authorization: 'Bearer ' + E.GH_TOKEN } : {}) }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('réponse ' + r.status + ' de GitHub'); return r.json(); };
  let d; try { d = await dejaTeste({ evenement: E.GITHUB_EVENT_NAME, ref: E.GITHUB_REF, sha: E.GITHUB_SHA }, api); } catch (e) { d = { url: '', pourquoi: 'vérification impossible (' + e.message + ')' }; }
  const lots = d.url ? '[]' : execFileSync(process.execPath, [fileURLToPath(new URL('./e2e.mjs', import.meta.url)), '--plan'], { encoding: 'utf8' }).trim(), L = JSON.parse(lots);
  const dit = d.url ? 'Rien à refaire : ces fichiers exacts viennent de passer tous les tests dans leur PR (' + d.url + ').' : L.length + ' lots, le plus long prévu en ' + Math.ceil(Math.max(...L.map(l => l.prevu)) / 60) + ' min sur une machine moyenne (' + d.pourquoi + ').';
  console.error(dit); if (E.GITHUB_STEP_SUMMARY) appendFileSync(E.GITHUB_STEP_SUMMARY, dit + '\n');
  console.log('lots=' + lots);
}
