// Calage v3 sur les traces GPS de Paul (78 kg) : vitesse RÉELLE imposée, durée jusqu'à épuisement
import {FIXED, power} from './unified.mjs';
const W = {pp:{b:151,S:1750,cd0:0.011,clMax:1.10}, manta:{b:175,S:2000,cd0:0.013,clMax:1.3}, rsx:{b:112,S:1100,cd0:0.014,clMax:1.5}};
const rig = st => ({mast:0.065, fus:0.045, stab:st});
const A = [  // [nom, aile, stab, km/h, minutes, sd log, mer ?]
  ['Pump Pro 1750 · stab 50 · lac · 15,7 km/h · 22,1 min', 'pp', 0.020, 15.7, 22.1, 0.15, false],
  ['Manta 175/2000 · stab 65 · mer · 14,3 km/h · 29,7 min (16 août)', 'manta', 0.026, 14.3, 29.7, 0.15, true],
  ['Manta 175/2000 · stab 65 · mer · 14,4 km/h · 30,2 min (29 juil.)', 'manta', 0.026, 14.4, 30.2, 0.2, true],
  ['RSX Carve 1100 · stab 130 · plat · ≤ 5 min (ressenti, vitesse inconnue ~15)', 'rsx', 0.052, 15.0, 4.0, 0.4, false],
];
const base = {...FIXED, cda:0, etaK:2, etaInf:0.80, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4};
const holdOf = (x, a) => { const P = power(W[a[1]], 78, rig(a[2]), base, {v:a[3]/3.6}).P*x.k*(a[6] ? x.sea : 1); return P <= x.cp ? 300 : Math.min(300, x.wp/(P - x.cp)/60); };
const loss = x => { let L = 0; for(const a of A){ const r = Math.log(holdOf(x, a)/a[4])/a[5]; L += r*r; }
  const pr = (v, mu, sd) => (Math.log(v/mu)/sd)**2; return L + pr(x.cp/218, 0.8, 0.15) + pr(x.wp, 14000, 0.3) + pr(x.sea, 1.1, 0.1); };
// recherche en grille (4 paramètres, bornés)
let best = null;
for(let k = 0.55; k <= 1.15; k += 0.01) for(let cp = 140; cp <= 240; cp += 2) for(let wp = 8000; wp <= 26000; wp += 1000) for(let sea = 1.0; sea <= 1.3001; sea += 0.05){
  const x = {k, cp, wp, sea}, L = loss(x); if(!best || L < best.L) best = {...x, L}; }
console.log('meilleur : watts du modèle ×', best.k.toFixed(2), '· seuil de pompage', best.cp, 'W (=', (best.cp/218).toFixed(2), '× forme) · réserve', best.wp, 'J · surcoût mer ×', best.sea.toFixed(2), '· perte', best.L.toFixed(2));
for(const a of A){ const P = power(W[a[1]], 78, rig(a[2]), base, {v:a[3]/3.6}).P; console.log('  '+a[0].padEnd(70), 'modèle actuel', P.toFixed(0), 'W → recalé', (P*best.k*(a[6] ? best.sea : 1)).toFixed(0), 'W → tient', holdOf(best, a).toFixed(1), 'min (réel', a[4]+')'); }
// profil : que se passe-t-il si on impose k = 1 (modèle actuel) ?
let b1 = null; for(let cp = 140; cp <= 300; cp += 2) for(let wp = 8000; wp <= 40000; wp += 1000) for(let sea = 1.0; sea <= 1.3001; sea += 0.05){ const x = {k:1, cp, wp, sea}, L = loss(x); if(!b1 || L < b1.L) b1 = {...x, L}; }
console.log('\nsi on garde les watts actuels (k = 1) : seuil', b1.cp, 'W (=', (b1.cp/218).toFixed(2), '× forme) · réserve', b1.wp, '· mer ×', b1.sea.toFixed(2), '· perte', b1.L.toFixed(2));
