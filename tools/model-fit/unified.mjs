// Modèle UNIFIÉ candidat (une seule physique pour les 4 pages) + calage conjoint sur les repères terrain.
// Usage : node unified.mjs  → meilleur jeu de paramètres, résidus par repère, sensibilités.
export const FIXED = {rho:1025, G:9.81, e:0.91, mImm:0.55, cdMast:0.008, cm0a:6, cm0b:0.012, arm:0.65, rhoAir:1.2};
// paramètres libres (valeur de départ, bornes, a priori log-normal {mu, sd} quand la littérature en donne un)
export const FREE = {
  etaInf:  {x0:0.83, lo:0.5,  hi:0.95},
  margin:  {x0:1.30, lo:1.02, hi:1.45},                     // croisière ≥ margin × décrochage
  cdFus:   {x0:0.010, lo:0.004, hi:0.02, prior:{mu:0.008, sd:0.5}},
  cdStab:  {x0:0.020, lo:0.008, hi:0.05, prior:{mu:0.016, sd:0.5}},
  strap:   {x0:1.20, lo:1.0,  hi:1.4,  prior:{mu:1.2, sd:0.1}},
  wPrime:  {x0:12300, lo:6000, hi:40000, prior:{mu:14000, sd:0.3}},
  cpPaul:  {x0:160, lo:110, hi:260, prior:{mu:157, sd:0.15}},   // 0,65-0,8 × ~218 W « course à pied » (littérature : transfert d'un sport à l'autre)                        // seuil de POMPAGE de Paul (78 kg)
};
export function power(w, kg, rig, p, opt = {}){
  const b = w.b/100, S = w.S/1e4, W = kg*p.G, AR = b*b/S;
  const K = S*w.cd0 + rig.mast*p.mImm*p.cdMast + rig.fus*p.cdFus + rig.stab*p.cdStab;
  const A = W*W/(0.5*p.rho*Math.PI*b*b*p.e);
  const eta = p.etaInf*AR/(AR + (p.etaK ?? 2))*(opt.straps ? p.strap : 1);
  // traînée induite : portance oscillante (⟨L²⟩ = L̄²(1 + a²/2)) × effet de surface (miroir négatif, Wieselsberger signe inversé)
  const hb = (p.depth ?? 0)/b, fs = p.depth ? 1 + Math.max(0, (1 - 1.32*hb)/(1.05 + 7.4*hb)) : 1, kInd = (1 + 0.5*(p.aLift ?? 0)**2)*fs;
  // portance max 3D = pente finie × (angle de décrochage − angle de portance nulle) : une aile cambrée porte déjà à 0° (α0 ≈ −2 à −5°)
  const clMax = Math.min((2*Math.PI/(1 + 2/AR))*((13 + (w.a0 ?? p.a0 ?? 0))*Math.PI/180), w.clMax);
  const vStall = Math.sqrt(W/(0.5*p.rho*S*clMax)), vOpt = Math.pow(A/(3*0.5*p.rho*K), 0.25);
  const v = opt.v || Math.max(vOpt, vStall*p.margin, (opt.floor || 12)/3.6);
  const Dt = 2*W*(p.cm0a*w.cd0 + p.cm0b)*(S/b)*S/(p.arm*Math.PI*b*b*p.e);
  const air = 0.5*p.rhoAir*(opt.cda ?? (p.cda ?? 0.5))*v*v;
  return {P: (kInd*A/(v*v) + 0.5*p.rho*v*v*K + Dt + air)*v/eta, kInd, kmh: v*3.6, AR, eta, vStallK: vStall*3.6};
}
const RIG_LD = {mast:0.065, fus:0.045, stab:0.060}, RIG_RACE = {mast:0.050, fus:0.028, stab:0.020};
const W_ = {
  sirusXL: {b:136, S:1700, cd0:0.013, clMax:1.5}, ut4xl: {b:188, S:2000, cd0:0.016, clMax:1.5},
  pp1750: {b:151, S:1750, cd0:0.011, clMax:1.10}, rsx1100: {b:112, S:1100, cd0:0.014, clMax:1.5},
  blade600: {b:79, S:600, cd0:0.0095, clMax:0.80},
};
// repères : type 'P' (puissance mesurée) ou 'T' (durée tenue), erreur en log (sd)
export const ANCHORS = [
  {id:'Sirus XL 79 kg — 240 W (Foilmotion)', type:'P', fn:p => power(W_.sirusXL, 79, RIG_LD, p).P, obs:240, sd:0.10},
  {id:'Ultra Trail 4XL 12,9 km/h — 198 W (Foilmotion, 79 kg supposé)', type:'P', fn:p => power(W_.ut4xl, 79, RIG_LD, p, {v:12.9/3.6}).P, obs:198, sd:0.12},
  {id:'Lame 600 sanglée 30 km/h ≈ 750 W (terrain)', type:'P', fn:p => power(W_.blade600, 75, RIG_RACE, p, {v:30/3.6, straps:true, cda:0.45}).P, obs:750, sd:0.15},
  {id:'Lame 600 sanglée 33 km/h ≈ 1 000 W (terrain)', type:'P', fn:p => power(W_.blade600, 75, RIG_RACE, p, {v:33/3.6, straps:true, cda:0.45}).P, obs:1000, sd:0.15},
  {id:'Paul 78 kg — Pump Pro 1750 + stab 75, lac : 25-30 min', type:'T', fn:p => hold(power(W_.pp1750, 78, {...RIG_LD, stab:0.030}, p).P, p), obs:27.5, sd:0.15},
  {id:'Paul 78 kg — RSX Carve 1100, plat : 5 min', type:'T', fn:p => hold(power(W_.rsx1100, 78, {...RIG_LD, stab:0.036}, p).P, p), obs:5, sd:0.3},
];
export const hold = (P, p) => P <= p.cpPaul ? 600 : Math.min(600, p.wPrime/(P - p.cpPaul)/60);
export function loss(p, names){
  let L = 0;
  for(const a of ANCHORS){ const m = a.fn(p); const r = Math.log(m/a.obs)/a.sd; L += r*r; }
  for(const k of names){ const f = FREE[k]; if(f.prior){ const r = Math.log(p[k]/f.prior.mu)/f.prior.sd; L += r*r; } }
  return L;
}
// Nelder-Mead dans l'espace normalisé [0,1] des bornes
export function fit(names, base = {}){
  const toP = u => { const p = {...FIXED, ...base}; names.forEach((k, i) => { const f = FREE[k]; p[k] = f.lo + (f.hi - f.lo)*Math.min(1, Math.max(0, u[i])); }); return p; };
  const f = u => loss(toP(u), names);
  const n = names.length; let S = [names.map(k => (FREE[k].x0 - FREE[k].lo)/(FREE[k].hi - FREE[k].lo))];
  for(let i = 0; i < n; i++){ const u = S[0].slice(); u[i] += 0.1; S.push(u); }
  let F = S.map(f);
  for(let it = 0; it < 4000; it++){
    const ord = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); S = ord.map(i => S[i]); F = ord.map(i => F[i]);
    const c = Array(n).fill(0); for(let i = 0; i < n; i++) for(let j = 0; j < n; j++) c[j] += S[i][j]/n;
    const xr = c.map((v, j) => v + (v - S[n][j])), fr = f(xr);
    if(fr < F[0]){ const xe = c.map((v, j) => v + 2*(xr[j] - v)), fe = f(xe); if(fe < fr){ S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
    else if(fr < F[n-1]){ S[n] = xr; F[n] = fr; }
    else { const xc = c.map((v, j) => v + 0.5*(S[n][j] - v)), fc = f(xc);
      if(fc < F[n]){ S[n] = xc; F[n] = fc; } else { for(let i = 1; i <= n; i++){ S[i] = S[i].map((v, j) => S[0][j] + 0.5*(v - S[0][j])); F[i] = f(S[i]); } } }
  }
  return {p: toP(S[0]), L: F[0]};
}
export function report(p){
  return ANCHORS.map(a => { const m = a.fn(p); return a.id+' → modèle '+(a.type === 'P' ? m.toFixed(0)+' W' : m.toFixed(1)+' min')+' / réel '+a.obs+' ('+((m/a.obs - 1)*100).toFixed(0)+' %)'; }).join('\n');
}
if(import.meta.url === 'file://'+process.argv[1]){
  const cur = {...FIXED, cda:0, etaInf:0.83, margin:1.30, cdFus:0.010, cdStab:0.020, strap:1.2, wPrime:12300, cpPaul:172};
  console.log('=== modèle actuel (long-distance) ===\n'+report(cur)+'\nperte', loss(cur, Object.keys(FREE)).toFixed(2));
  const names = Object.keys(FREE), r = fit(names);
  console.log('\n=== calage conjoint ===');
  for(const k of names) console.log(k.padEnd(8), +r.p[k].toPrecision(4));
  console.log(report(r.p)+'\nperte', r.L.toFixed(2));
}
