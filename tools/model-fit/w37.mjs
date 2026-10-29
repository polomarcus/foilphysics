// Combien de watts pour 37 km/h sanglé ? Décomposition et sensibilité aux inconnues
import {FIXED, power} from './unified.mjs';
const v = 37/3.6, kg = 75, rig = {mast:0.050, fus:0.028, stab:0.020};
const base = {...FIXED, etaK:2, margin:1.3, a0:4, cdFus:0.006, cdStab:0.012, strap:1.2, etaInf:0.80};
const blade = {b:100, S:900, cd0:0.0095, clMax:0.8};   // lame de course type (Flow / Veloce : AR ~11)
const run = (lab, p, w = blade, opt = {}) => { const r = power(w, kg, rig, p, {v, straps:true, cda:0.45, ...opt}); console.log(lab.padEnd(52), Math.round(r.P), 'W  (η', r.eta.toFixed(2)+')'); return r.P; };
// décomposition (en watts de poussée, avant rendement)
const B = blade.b/100, S = blade.S/1e4, W = kg*9.81, q = 0.5*1025*v*v;
const Di = W*W/(q*Math.PI*B*B*0.91), Dw = q*S*blade.cd0, Dm = q*(rig.mast*0.55*0.008 + rig.fus*0.006 + rig.stab*0.012), Da = 0.5*1.2*0.45*v*v;
console.log('Poussée nécessaire à 37 km/h : porter', (Di*v).toFixed(0), 'W · aile', (Dw*v).toFixed(0), 'W · mât+fuselage+stab', (Dm*v).toFixed(0), 'W · air sur toi', (Da*v).toFixed(0), 'W → total', ((Di + Dw + Dm + Da)*v).toFixed(0), 'W avant rendement\n');
run('référence (η 0,80 × straps 1,2, air groupé 0,45)', base);
run('rendement sanglé 0,90 au lieu de 0,80', {...base, strap:1.35});
run('rider plus groupé (air 0,35 au lieu de 0,45)', base, blade, {cda:0.35});
run('aile plus fine (cd0 0,008)', base, {...blade, cd0:0.008});
run('lame 600 cm² (AR ~10)', base, {b:79, S:600, cd0:0.0095, clMax:0.8});
run('pointe GPS = 37, moyenne du cycle ~35,5 km/h', base, blade, {v:35.5/3.6});
run('tout favorable (η 0,90, air 0,35, cd0 0,008, 35,5 km/h)', {...base, strap:1.35}, {...blade, cd0:0.008}, {cda:0.35, v:35.5/3.6});
