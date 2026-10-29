// Impact de la phase 1 sur toutes les ailes du catalogue long-distance (rider régulier 75 kg, matériel standard de la carte)
import fs from 'fs';
import {FIXED, power} from './unified.mjs';
const src = fs.readFileSync('../../long-distance.html', 'utf8');
const items = [...src.matchAll(/\{n:'([^']+)',\s*b:([\d.]+),\s*s:(\d+),\s*cd0:([\d.]+),\s*clMax:([\d.]+)/g)].map(m => ({n:m[1], b:+m[2], S:+m[3], cd0:+m[4], clMax:+m[5]}));
const base = {...FIXED, cda:0, etaK:2, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020};
const before = {...base, a0:0, wPrime:12300}, after = {...base, a0:4, wPrime:18100};
const cpReg = kg => 2.9*70*Math.pow(kg/70, 0.67);
const LD = {mast:0.065, fus:0.045, stab:0.060}, kg = 75, cp0 = cpReg(kg)*0.79, cp1 = cpReg(kg)*0.78;
const hold = (P, cp, Wp) => P < 0.85*cp ? 'heures' : P < cp ? '~1 h' : (Wp/(P - cp)/60).toFixed(1)+' min';
const rows = items.map(w => { const a = power(w, kg, LD, before), b = power(w, kg, LD, after); return {w, a, b, d: b.P/a.P - 1}; });
rows.sort((x, y) => x.d - y.d);
console.log(items.length, 'ailes · seuil régulier 75 kg', cp0.toFixed(0), '→', cp1.toFixed(0), 'W\n');
for(const r of rows) if(Math.abs(r.d) > 0.005) console.log(r.w.n.padEnd(30), 'AR', (r.w.b*r.w.b/r.w.S).toFixed(1).padStart(4), '|', r.a.P.toFixed(0), 'W @', r.a.kmh.toFixed(1), '→', r.b.P.toFixed(0), 'W @', r.b.kmh.toFixed(1), '|', (r.d*100).toFixed(0).padStart(4)+' % |', hold(r.a.P, cp0, 12300).padStart(8), '→', hold(r.b.P, cp1, 18100));
console.log('\nailes inchangées (|Δ| < 0,5 %) :', rows.filter(r => Math.abs(r.d) <= 0.005).length);
