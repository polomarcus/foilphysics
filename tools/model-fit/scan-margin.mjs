import {evalWing, BASE} from './model.mjs';
const rsx = {b:112, S:1100, cd0:0.014, clMax:1.15}, pp = {b:151, S:1750, cd0:0.011, clMax:1.10};
const rig = {mast:0.065, fus:0.045, stab:0.030, mat:1};
for(const m of [1.05, 1.1, 1.15, 1.2, 1.25, 1.3]){
  const p = {...BASE, margin:m}, a = evalWing(rsx, 78, rig, p), b = evalWing(pp, 78, rig, p);
  const Wp = (a.P - b.P)/(1/300 - 1/1650), CP = b.P - Wp/1650;
  console.log('margin', m, '| RSX', a.P.toFixed(0), 'W @', a.kmh.toFixed(1), '| PP', b.P.toFixed(0), 'W @', b.kmh.toFixed(1), '| W′ implied', (Wp/1000).toFixed(1), 'kJ, CP', CP.toFixed(0));
}
