import {FREE, ANCHORS, fit, report, power} from './unified.mjs';
const names = Object.keys(FREE).filter(k => k !== 'margin');
for(const a0 of [0, 2, 3, 4, 5]){
  for(const base of [{etaK:2}, {etaK:0.7, aLift:0.45, depth:0.40}]){
    const r = fit(names, {margin:1.3, a0, ...base});
    const rs = power({b:112, S:1100, cd0:0.014, clMax:1.5}, 78, {mast:0.065, fus:0.045, stab:0.036}, r.p);
    console.log('α0 −'+a0+'°', base.depth ? 'V3' : 'V0', '| perte', r.L.toFixed(2), '| RSX', rs.P.toFixed(0), 'W @', rs.kmh.toFixed(1), '|', names.map(k => k+' '+(+r.p[k].toPrecision(3))).join(' · '));
  }
}
