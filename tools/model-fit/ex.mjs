import {FIXED, power} from './unified.mjs';
const p = {...FIXED, cda:0, etaK:2, etaInf:0.80, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4}, LD = {mast:0.065, fus:0.045, stab:0.060};
const b = {b:175, S:1750, cd0:0.013, clMax:1.3}, c = {b:112, S:1100, cd0:0.013, clMax:1.3};
const split = (w) => { const r = power(w, 75, LD, p, {v:12/3.6}); const pi = power(w, 75, LD, {...p, cdFus:0, cdStab:0, cdMast:0}, {v:12/3.6}); return r; };
for(const w of [b, c]){ const r = power(w, 75, LD, p, {v:12/3.6});
  const B = w.b/100, S = w.S/1e4, W = 75*9.81, v = 12/3.6, A = W*W/(0.5*1025*Math.PI*B*B*0.91), Pi = A/(v*v)*v/r.eta;
  console.log(w.S, 'P', r.P.toFixed(0), 'porter', Pi.toFixed(0), 'frotter+trim', (r.P - Pi).toFixed(0)); }
const cardio = 2.9*70*Math.pow(75/70, 0.67), cp = cardio*0.81; console.log('moteur', cardio.toFixed(0), 'seuil', cp.toFixed(0), '0,85 seuil', (0.85*cp).toFixed(0));
const pc = power(c, 75, LD, p, {v:12/3.6}).P; console.log('carve réserve', (18000/(pc - cp)/60).toFixed(1), 'min');
