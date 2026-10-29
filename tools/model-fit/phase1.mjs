// Phase 1 = changement MINIMAL de long-distance : correction de cambrure (α0 = −4°) ; on garde η, marge, coefficients.
// On recale seulement ce que les repères de Paul contraignent : sa réserve W′ et son seuil de pompage.
import {FREE, FIXED, ANCHORS, fit, report, power} from './unified.mjs';
const LDfix = {cda:0, etaK:2, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020, strap:1.2};
const paul = ANCHORS.filter(a => /Paul/.test(a.id));
const keep = ANCHORS.splice(0); ANCHORS.push(...paul);
for(const a0 of [0, 4]){
  const r = fit(['wPrime', 'cpPaul'], {...LDfix, a0});
  console.log('α0 −'+a0+'° → W′', Math.round(r.p.wPrime), 'J · seuil Paul', r.p.cpPaul.toFixed(1), 'W (= '+(r.p.cpPaul/218).toFixed(2)+' × 218) · perte', r.L.toFixed(2)+'\n'+report(r.p));
}
ANCHORS.splice(0); ANCHORS.push(...keep);
