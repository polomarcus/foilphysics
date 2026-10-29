// v3 physique : η littérature (0,82·AR/(AR+0,7), plafond 0,85) + traînée de profil × s (catalogue trop pessimiste) — s calé sur les traces GPS
import {FIXED, power} from './unified.mjs';
const W = {pp:{b:151,S:1750,cd0:0.011,clMax:1.10}, manta:{b:175.5,S:1760,cd0:0.013,clMax:1.3}, rsx:{b:112,S:1100,cd0:0.014,clMax:1.5}};
const rig = st => ({mast:0.065, fus:0.045, stab:st});
const A = [['PP lac 15,7 · 22,1 min', 'pp', 0.020, 15.7, 22.1, 0.15, false], ['Manta mer 14,3 · 29,7 min', 'manta', 0.026, 14.3, 29.7, 0.15, true],
  ['Manta mer 14,4 · 30,2 min', 'manta', 0.026, 14.4, 30.2, 0.2, true], ['RSX stab 130 ~15 · ≤ 5 min', 'rsx', 0.052, 15.0, 4.0, 0.4, false]];
const mk = s => ({...FIXED, cda:0, etaK:0.7, etaInf:0.82, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4, s});
const Pw = (w, kg, r, p, opt) => power({...w, cd0:w.cd0*p.s}, kg, r, p, opt);
const eta = AR => Math.min(0.85, 0.82*AR/(AR + 0.7));
const holdOf = (x, a) => { const P = Pw(W[a[1]], 78, rig(a[2]), mk(x.s), {v:a[3]/3.6}).P*(a[6] ? x.sea : 1)*(0.82*13/13.7)/eta(13)*0 + Pw(W[a[1]], 78, rig(a[2]), mk(x.s), {v:a[3]/3.6}).P*(a[6] ? x.sea : 1); return P <= x.cp ? 300 : Math.min(300, x.wp/(P - x.cp)/60); };
const loss = x => { let L = 0; for(const a of A){ const r = Math.log(holdOf(x, a)/a[4])/a[5]; L += r*r; } const pr = (v, mu, sd) => (Math.log(v/mu)/sd)**2; return L + pr(x.cp/218, 0.8, 0.15) + pr(x.wp, 14000, 0.3) + pr(x.sea, 1.1, 0.1) + pr(x.s, 0.8, 0.25); };
let best = null;
for(let s = 0.4; s <= 1.2; s += 0.02) for(let cp = 140; cp <= 240; cp += 2) for(let wp = 8000; wp <= 26000; wp += 1000) for(let sea = 1.0; sea <= 1.3001; sea += 0.05){ const x = {s, cp, wp, sea}, L = loss(x); if(!best || L < best.L) best = {...x, L}; }
console.log('profil × '+best.s.toFixed(2)+' · seuil', best.cp, 'W (', (best.cp/218).toFixed(2), '× forme) · réserve', best.wp, '· mer ×', best.sea.toFixed(2), '· perte', best.L.toFixed(2));
const p = mk(best.s);
for(const a of A){ const r = Pw(W[a[1]], 78, rig(a[2]), p, {v:a[3]/3.6}); console.log('  '+a[0].padEnd(28), r.P.toFixed(0), 'W (η', r.eta.toFixed(2)+') → tient', holdOf(best, a).toFixed(1), 'min (réel', a[4]+')'); }
// contrôles hors calage
const cpExp = (kg, wkg) => 0.95*wkg*70*Math.pow(kg/70, 0.67), LD = {mast:0.065, fus:0.045, stab:0.060};
console.log('\nrecords (part du seuil d’un expert à 3,4 W/kg, tenable : ~80 % sur 4 h, ~90 % sur 2 h) :');
for(const [n, w, kg, v] of [['Iten 4 h 02 Condor XL 13,6', {b:169.6,S:2274,cd0:0.014,clMax:1.4}, 70, 13.6], ['Pimbel 2 h UT 4XL 13', {b:188,S:2000,cd0:0.016,clMax:1.5}, 60, 13], ['UT 5XL 2 h 38 12 (75 kg)', {b:200,S:2250,cd0:0.016,clMax:1.5}, 75, 12]]){
  const P = Pw(w, kg, LD, p, {v:v/3.6}).P; console.log('  '+n.padEnd(30), P.toFixed(0), 'W =', (100*P/cpExp(kg, 3.4)).toFixed(0), '% du seuil expert'); }
console.log('\nFoilmotion (estimations) : Sirus XL 79 kg', Pw({b:136,S:1700,cd0:0.013,clMax:1.5}, 79, LD, p).P.toFixed(0), 'W (app : 240) · UT 4XL 12,9 km/h', Pw({b:188,S:2000,cd0:0.016,clMax:1.5}, 79, LD, p, {v:12.9/3.6}).P.toFixed(0), 'W (app : 198)');
console.log('croisière du modèle (vitesse la plus économique / 1,3 × décrochage / 12) :');
for(const [n, w, st] of [['Pump Pro 1750', W.pp, 0.020], ['Manta', W.manta, 0.026], ['RSX Carve 1100', W.rsx, 0.052]]){ const r = Pw(w, 78, rig(st), p); console.log('  '+n.padEnd(16), r.kmh.toFixed(1), 'km/h', r.P.toFixed(0), 'W'); }
