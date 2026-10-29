import {FIXED, power} from './unified.mjs';
const p = {...FIXED, cda:0, etaK:0.7, etaInf:0.82, margin:1.30, cdFus:0.010, cdStab:0.020, a0:4}, s = 0.68, cp = 176, wp = 16000, LD = {mast:0.065, fus:0.045, stab:0.060};
const hold = P => P < 0.85*cp ? 'des heures' : P < cp ? '~1 h' : (wp/(P - cp)/60).toFixed(0)+' min';
const ws = [['Manta 175/2000', {b:175,S:2000,cd0:0.013,clMax:1.3}], ['Pump Pro 1750', {b:151,S:1750,cd0:0.011,clMax:1.10}], ['RSX 1400 G2', {b:132,S:1400,cd0:0.012,clMax:1.5}], ['RSX Carve 1100', {b:112,S:1100,cd0:0.014,clMax:1.5}], ['DW 980', {b:93,S:980,cd0:0.014,clMax:1.3}]];
for(const fl of [12, 13, 13.5, 14]){
  console.log('plancher', fl, 'km/h :', ws.map(([n, w]) => { const r = power({...w, cd0:w.cd0*s}, 78, LD, {...p, margin:1.3}, {floor:fl}); return n+' '+r.kmh.toFixed(1)+' km/h '+r.P.toFixed(0)+' W → '+hold(r.P); }).join(' · '));
}
