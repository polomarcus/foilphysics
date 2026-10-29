// Vérifie la v3 telle qu'écrite dans la page (trim non réduit, comme le code) sur les repères GPS
import {FIXED, power} from './unified.mjs';
const P0 = {...FIXED, cda:0, etaK:0.7, etaInf:0.82, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4};
const pw = (w, st, v) => { const p = {...P0}; const r = power(w, 78, {mast:0.065, fus:0.045, stab:st}, p, {v:v/3.6});
  const B = w.b/100, S = w.S/1e4, q = 0.5*1025*(v/3.6)**2; return r.P - q*S*w.cd0*(1 - 0.68)*(v/3.6)/r.eta; };   // profil × 0,68 seulement
const cp = 2.9*70*Math.pow(78/70, 0.67)*0.81, wp = 16000;
for(const [n, w, st, v, real, sea] of [['PP lac', {b:151,S:1750,cd0:0.011,clMax:1.1}, 0.020, 15.7, 22.1, 1], ['Manta mer', {b:175,S:2000,cd0:0.013,clMax:1.3}, 0.026, 14.35, 30, 1.1], ['RSX 130', {b:112,S:1100,cd0:0.014,clMax:1.5}, 0.052, 15, '≤5', 1]]){
  const P = pw(w, st, v)*sea; console.log(n.padEnd(10), P.toFixed(0), 'W → ', (wp/(P - cp)/60).toFixed(1), 'min (réel', real+') · seuil', cp.toFixed(0)); }
