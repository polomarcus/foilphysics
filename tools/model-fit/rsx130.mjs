import {FIXED, power} from './unified.mjs';
const p = {...FIXED, cda:0, etaK:2, etaInf:0.80, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4}, cp = 2.9*70*Math.pow(78/70, 0.67)*0.81;
for(const [n, st] of [['stab 100', 0.040], ['stab 130', 0.052], ['stab 150 (carte)', 0.060]]){
  const r = power({b:112, S:1100, cd0:0.014, clMax:1.5}, 78, {mast:0.065, fus:0.045, stab:st}, p);
  console.log(n.padEnd(17), r.P.toFixed(0), 'W @', r.kmh.toFixed(1), 'km/h →', (18000/(r.P - cp)/60).toFixed(1), 'min (seuil', cp.toFixed(0), 'W)');
}
