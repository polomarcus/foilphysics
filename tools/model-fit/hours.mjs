// Repères « des heures » (records publics) : un expert tient ~90 % de son seuil 2 h, ~80 % 4 h (courbe puissance-durée)
import {FREE, FIXED, fit, power} from './unified.mjs';
const names = Object.keys(FREE).filter(k => k !== 'margin');
const cand = fit(names, {margin:1.3, a0:4, etaK:2}).p;
const cur = {...FIXED, cda:0, a0:0, etaK:2, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020, strap:1.2, wPrime:12300, cpPaul:172};
const LD = {mast:0.065, fus:0.045, stab:0.060};
const cpExp = kg => 0.95*3.4*70*Math.pow(kg/70, 0.67);   // seuil de pompage « expert » (forme 3,4 W/kg, technique 0,95)
const R = [
  ['Iten 4 h 02 · Condor XL 2274/169,6 · 13,6 km/h · ~70 kg', {b:169.6, S:2274, cd0:0.014, clMax:1.4}, 70, 13.6, 0.80],
  ['Pimbel 2 h · UT 4XL · 13 km/h · 60 kg', {b:188, S:2000, cd0:0.016, clMax:1.5}, 60, 13, 0.90],
  ['UT 5XL 2 h 38 · 12 km/h · ~75 kg', {b:200, S:2250, cd0:0.016, clMax:1.5}, 75, 12, 0.87],
];
for(const [n, p] of [['ACTUEL', cur], ['CANDIDAT', cand]]){
  console.log('\n=== '+n);
  for(const [id, w, kg, v, frac] of R){ const P = power(w, kg, LD, p, {v:v/3.6}).P, lim = frac*cpExp(kg);
    console.log(id.padEnd(55), P.toFixed(0), 'W · tenable par un expert :', lim.toFixed(0), 'W →', (P/lim*100).toFixed(0)+' %'); }
}
