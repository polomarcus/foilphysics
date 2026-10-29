import {FIXED, power} from './unified.mjs';
const LD = {mast:0.065, fus:0.045, stab:0.060}, Wp = 18000;
const base = {...FIXED, cda:0, etaK:2, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4, etaInf:0.83};
const s = power({b:136, S:1700, cd0:0.013, clMax:1.5}, 79, LD, base).P, u = power({b:188, S:2000, cd0:0.016, clMax:1.5}, 79, LD, base, {v:12.9/3.6}).P;
const etaInf = 0.83*Math.exp((Math.log(s/240) + Math.log(u/198))/2), p = {...base, etaInf};
const s2 = power({b:136, S:1700, cd0:0.013, clMax:1.5}, 79, LD, p).P, u2 = power({b:188, S:2000, cd0:0.016, clMax:1.5}, 79, LD, p, {v:12.9/3.6}).P;
const pp = power({b:151, S:1750, cd0:0.011, clMax:1.10}, 78, {...LD, stab:0.030}, p).P, cp = pp - Wp/1650, f = cp/(2.9*70*Math.pow(78/70, 0.67));
console.log('η∞', etaInf.toFixed(3), '| Sirus', s2.toFixed(0), '(' + ((s2/240 - 1)*100).toFixed(0) + ' %) | UT', u2.toFixed(0), '(' + ((u2/198 - 1)*100).toFixed(0) + ' %) | PP', pp.toFixed(1), 'W → seuil Paul', cp.toFixed(1), 'f_pump', f.toFixed(3));
for(const cl of [1.15, 1.2, 1.3, 1.4, 1.5]){ const r = power({b:112, S:1100, cd0:0.014, clMax:cl}, 78, LD, p); console.log('RSX Carve 1100 clMax', cl, ':', r.P.toFixed(0), 'W @', r.kmh.toFixed(1), '→', (Wp/(r.P - cp)/60).toFixed(1), 'min'); }
