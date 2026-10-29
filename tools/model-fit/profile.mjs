// Profil de vraisemblance : on fixe la marge de croisière, on recale le reste → ce que les données disent vraiment
import {FREE, fit, report} from './unified.mjs';
const others = Object.keys(FREE).filter(k => k !== 'margin');
for(const m of [1.02, 1.1, 1.2, 1.3]){
  const r = fit(others, {margin:m});
  console.log('marge', m, '| perte', r.L.toFixed(2), '|', others.map(k => k+' '+(+r.p[k].toPrecision(3))).join(' · '));
}
