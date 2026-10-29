import {FIXED, power} from './unified.mjs';
const p = {...FIXED, cda:0, etaK:2, etaInf:0.80, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4}, rig = {mast:0.065, fus:0.045, stab:0.026};
const manta = {b:175, S:2000, cd0:0.013, clMax:1.3}, pp = {b:151, S:1750, cd0:0.011, clMax:1.10};
const cpNow = 2.9*70*Math.pow(78/70, 0.67)*0.81;
for(const [n, w, st] of [['Manta stab 65', manta, 0.026], ['Pump Pro stab 75', pp, 0.030]]){
  const c = power(w, 78, {...rig, stab:st}, p);
  console.log(n, '| décrochage', c.vStallK.toFixed(1), 'km/h | croisière modèle', c.kmh.toFixed(1), '→ 14,4 km/h =', (14.4/c.vStallK).toFixed(2), '× décrochage');
  for(const v of [12, 13, 14.4]) { const r = power(w, 78, {...rig, stab:st}, p, {v:v/3.6}); console.log('   ', v, 'km/h :', r.P.toFixed(0), 'W'); }
}
const m = power(manta, 78, rig, p, {v:14.4/3.6}).P;
console.log('\nManta 14,4 km/h, 30 min jusqu’à épuisement → seuil = P − 18 kJ/1 800 s :');
for(const sea of [1.0, 1.1, 1.2]) console.log('  surcoût mer ×'+sea, '→ seuil', (m*sea - 10).toFixed(0), 'W (=', ((m*sea - 10)/218).toFixed(2), '× ta forme de course 218 W) · seuil actuel du modèle', cpNow.toFixed(0), 'W');
