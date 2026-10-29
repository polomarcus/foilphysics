// Hypothèse : la marge 1,3 est bonne (ailes fines calées à ~14 km/h) ; c'est la portance max de la RSX Carve 1100 (1,15) qui est trop basse
import {FREE, ANCHORS, fit, report, power} from './unified.mjs';
const rsxA = ANCHORS.find(a => /RSX Carve/.test(a.id)), RIG = {mast:0.065, fus:0.045, stab:0.036};
const names = Object.keys(FREE).filter(k => k !== 'margin');
for(const cl of [1.15, 1.3, 1.4, 1.5]){
  rsxA.fn = p => { const P = power({b:112, S:1100, cd0:0.014, clMax:cl}, 78, RIG, p).P; return P <= p.cpPaul ? 600 : Math.min(600, p.wPrime/(P - p.cpPaul)/60); };
  for(const base of [{etaK:2}, {etaK:0.7, aLift:0.45, depth:0.40}]){
    const r = fit(names, {margin:1.3, ...base});
    const rs = power({b:112, S:1100, cd0:0.014, clMax:cl}, 78, RIG, r.p);
    console.log('clMax RSX', cl, base.depth ? 'V3' : 'V0', '| perte', r.L.toFixed(2), '| RSX', rs.P.toFixed(0), 'W @', rs.kmh.toFixed(1), 'km/h |', names.map(k => k+' '+(+r.p[k].toPrecision(3))).join(' · '));
  }
}
