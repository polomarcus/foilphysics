// Sortie GPX du 16 août : 29,7 min de vol continu à 14,3 km/h, FC finit au max → effort juste au-dessus du seuil
import {FIXED, power} from './unified.mjs';
const p = {...FIXED, cda:0, etaK:2, etaInf:0.80, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4};
const LD = {mast:0.065, fus:0.045}, cp = 2.9*70*Math.pow(78/70, 0.67)*0.81;
for(const [n, w, st] of [['Pump Pro 1750 + stab 75', {b:151, S:1750, cd0:0.011, clMax:1.10}, 0.030], ['Manta 175/2000 + stab 75', {b:175, S:2000, cd0:0.013, clMax:1.3}, 0.030], ['RSX 1400 G2 + stab 130', {b:132, S:1400, cd0:0.012, clMax:1.5}, 0.052]]){
  const c = power(w, 78, {...LD, stab:st}, p), r = power(w, 78, {...LD, stab:st}, p, {v:14.3/3.6});
  console.log(n.padEnd(26), '| croisière modèle', c.kmh.toFixed(1), 'km/h', c.P.toFixed(0), 'W | à 14,3 km/h :', r.P.toFixed(0), 'W → modèle', (r.P <= cp ? 'sous le seuil' : (18000/(r.P - cp)/60).toFixed(1)+' min'), '| seuil', cp.toFixed(0), 'W ; pour tenir 29,7 min il faudrait', (cp + 18000/1782).toFixed(0), 'W');
}
