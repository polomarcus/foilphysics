// Validation sur des repères NON utilisés pour le calage (comparaison modèle actuel vs candidat)
import {FREE, FIXED, fit, power} from './unified.mjs';
const names = Object.keys(FREE).filter(k => k !== 'margin');
const cand = fit(names, {margin:1.3, a0:4, etaK:2}).p;
const cur = {...FIXED, cda:0, a0:0, etaK:2, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020, strap:1.2, wPrime:12300, cpPaul:172};
const LD = {mast:0.065, fus:0.045, stab:0.060}, RACE = {mast:0.050, fus:0.028, stab:0.020};
const hold = (P, cp, Wp) => P <= cp ? '∞ ('+Math.round(100*P/cp)+' % du seuil)' : (Wp/(P - cp)/60).toFixed(1)+' min';
const cpReg75 = p => p.cpPaul*Math.pow(75/78, 0.67);   // rider « régulier » de 75 kg, même forme que Paul
const vmax = (w, kg, rig, p, P, opt) => { let lo = 5, hi = 20; for(let i = 0; i < 60; i++){ const m = (lo + hi)/2; power(w, kg, rig, p, {...opt, v:m}).P < P ? lo = m : hi = m; } return lo*3.6; };
const W = {ut5xl:{b:200,S:2250,cd0:0.016,clMax:1.5}, manta:{b:175,S:2000,cd0:0.013,clMax:1.3}, dw980:{b:93,S:980,cd0:0.014,clMax:1.3},
  rsx1100:{b:112,S:1100,cd0:0.014,clMax:1.5}, g2:{b:132,S:1400,cd0:0.012,clMax:1.5}, ultra930:{b:126.6,S:935,cd0:0.0095,clMax:0.8}, flow900:{b:100,S:900,cd0:0.0095,clMax:0.8}};
for(const [n, p] of [['ACTUEL', cur], ['CANDIDAT', cand]]){
  console.log('\n=== '+n);
  const ut = power(W.ut5xl, 75, LD, p, {v:12/3.6}); console.log('UT 5XL 12 km/h, rider régulier 75 kg :', ut.P.toFixed(0), 'W →', hold(ut.P, cpReg75(p), p.wPrime), '(réel : 2 h 38)');
  const ma = power(W.manta, 75, LD, p); console.log('Manta 175/2000, Paul 75 kg :', ma.P.toFixed(0), 'W @', ma.kmh.toFixed(1), '→ eau plate', hold(ma.P, p.cpPaul*Math.pow(75/78,0.67), p.wPrime), '· mer +30 %', hold(ma.P*1.3, p.cpPaul*Math.pow(75/78,0.67), p.wPrime), '(réel : 37 min en mer)');
  for(const k of ['dw980', 'rsx1100', 'g2']){ const r = power(W[k], 78, {...LD, stab:0.036}, p); console.log(k.padEnd(8), 'Paul 78 kg :', r.P.toFixed(0), 'W @', r.kmh.toFixed(1), '→', hold(r.P, p.cpPaul, p.wPrime)); }
  const P30 = 790;
  for(const k of ['ultra930', 'flow900']) console.log(k, '75 kg 790 W sanglé : vmax', vmax(W[k], 75, RACE, p, P30, {straps:true, cda:0.45}).toFixed(1), 'km/h · 1 300 W :', vmax(W[k], 75, RACE, p, 1300, {straps:true, cda:0.45}).toFixed(1), '(réel : courses 30-38, champion ~37 à 1 300 W)');
}
