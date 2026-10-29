import {FIXED, power} from './unified.mjs';
const LD = {mast:0.065, fus:0.045, stab:0.060};
for(const [n, a0, Wp, f] of [['avant', 0, 12300, 0.79], ['après', 4, 18000, 0.78]]){
  const p = {...FIXED, cda:0, etaK:2, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020, a0};
  const s = power({b:136, S:1700, cd0:0.013, clMax:1.5}, 79, LD, p), u = power({b:188, S:2000, cd0:0.016, clMax:1.5}, 79, LD, p, {v:12.9/3.6});
  const pp = power({b:151, S:1750, cd0:0.011, clMax:1.10}, 78, {...LD, stab:0.030}, p), cp = 181 - Wp/1650;
  const rsx = power({b:112, S:1100, cd0:0.014, clMax:1.15}, 78, LD, p), rsx15 = power({b:112, S:1100, cd0:0.014, clMax:1.5}, 78, LD, p);
  const cpP = 2.9*70*Math.pow(78/70, 0.67)*f;
  console.log(n, '| Sirus XL 79 kg', s.P.toFixed(0), 'W @', s.kmh.toFixed(1), '| UT4XL 12,9', u.P.toFixed(0), '| PP', pp.P.toFixed(1), 'W → seuil', cp.toFixed(0), '=', (cp/218).toFixed(3), '| seuil Paul', cpP.toFixed(0),
    '| RSX (clMax 1,15)', rsx.P.toFixed(0), 'W @', rsx.kmh.toFixed(1), '→', (Wp/(rsx.P - cpP)/60).toFixed(1), 'min | RSX (clMax 1,5)', rsx15.P.toFixed(0), 'W @', rsx15.kmh.toFixed(1), '→', (Wp/(rsx15.P - cpP)/60).toFixed(1), 'min | PP', (Wp/(pp.P - cpP)/60).toFixed(1), 'min');
}
