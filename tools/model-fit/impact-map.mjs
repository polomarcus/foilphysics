// Impact sur les ailes de la carte (ailes.js, profil moyen 0,013 / 1,3 hors catalogue)
import fs from 'fs';
import {FIXED, power} from './unified.mjs';
const src = fs.readFileSync('../../ailes.js', 'utf8'), win = {}; new Function('window', src)(win);
const base = {...FIXED, cda:0, etaK:2, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020};
const LD = {mast:0.065, fus:0.045, stab:0.060}, kg = 75;
const ws = win.FOIL_WINGS.flatMap(B => B.w.map(([n, b, S]) => ({n:B.k+' '+n, b, S, cd0:0.013, clMax:1.3})));
const d = ws.map(w => { const a = power(w, kg, LD, {...base, a0:0}), c = power(w, kg, LD, {...base, a0:4}); return {w, a, c, r: c.P/a.P - 1}; });
const q = x => d.filter(z => z.r <= x).length;
console.log(ws.length, 'ailes · Δ watts : ≤−15 %', q(-0.15), '· −15..−10', q(-0.10) - q(-0.15), '· −10..−5', q(-0.05) - q(-0.10), '· −5..−0,5', q(-0.005) - q(-0.05), '· ~0', ws.length - q(-0.005));
d.sort((x, y) => x.r - y.r).slice(0, 6).forEach(z => console.log(z.w.n.padEnd(28), 'AR', (z.w.b*z.w.b/z.w.S).toFixed(1), z.a.P.toFixed(0), 'W @', z.a.kmh.toFixed(1), '→', z.c.P.toFixed(0), 'W @', z.c.kmh.toFixed(1)));
