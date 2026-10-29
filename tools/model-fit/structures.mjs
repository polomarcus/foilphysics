// Compare des STRUCTURES de modèle (physique différente), chacune recalée sur les mêmes repères
import {FREE, fit, report} from './unified.mjs';
const V = {
  'V0 actuelle : AR/(AR+2)':                         {etaK:2},
  'V1 : AR/(AR+0,7)':                                 {etaK:0.7},
  'V2 : AR/(AR+0,7) + portance oscillante a=0,45':    {etaK:0.7, aLift:0.45},
  'V3 : V2 + effet de surface (aile à 0,40 m)':       {etaK:0.7, aLift:0.45, depth:0.40},
  'V4 : V3 avec aile à 0,30 m':                       {etaK:0.7, aLift:0.45, depth:0.30},
};
for(const [n, base] of Object.entries(V)){
  const names = Object.keys(FREE), r = fit(names, base);
  console.log('\n### '+n+' — perte '+r.L.toFixed(2)+'\n'+names.map(k => k+' '+(+r.p[k].toPrecision(3))).join(' · ')+'\n'+report(r.p));
}
