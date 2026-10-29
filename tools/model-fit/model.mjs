// Banc d'essai du modèle (reproduit ldEval de long-distance.html, paramètres modifiables) — outil local de calage
export const BASE = {rho:1025, G:9.81, e:0.91, mImm:0.55, cdMast:0.008, cdFus:0.010, cdStab:0.020,
  etaInf:0.83, etaK:2, margin:1.30, vFloor:12/3.6, cm0a:6, cm0b:0.012, arm:0.65, cpFrac:1, wPrime:12300};
// aile : {b cm, S cm², cd0, clMax} · rig : {mast m², fus m², stab m² (aire « mouillée » du code : 0,0004 × cm²), mat}
export function evalWing(w, kg, rig, p = BASE, vForce){
  const b = w.b/100, S = w.S/1e4, W = kg*p.G, AR = b*b/S;
  const K = S*w.cd0 + rig.mast*p.mImm*p.cdMast + rig.fus*p.cdFus + rig.stab*p.cdStab;
  const A = W*W/(0.5*p.rho*Math.PI*b*b*p.e);
  const eta = Math.min(0.85, p.etaInf*AR/(AR + p.etaK)*(rig.mat || 1));
  const clMax = Math.min((2*Math.PI/(1 + 2/AR))*(13*Math.PI/180), w.clMax);
  const vStall = Math.sqrt(W/(0.5*p.rho*S*clMax)), vOpt = Math.pow(A/(3*0.5*p.rho*K), 0.25);
  const v = vForce || Math.max(vOpt, vStall*p.margin, p.vFloor);
  const Dt = 2*W*(p.cm0a*w.cd0 + p.cm0b)*(S/b)*S/(p.arm*Math.PI*b*b*p.e);
  const Di = A/(v*v), Dp = 0.5*p.rho*v*v*K;
  const P = (Di + Dp + Dt)*v/eta;
  return {P, kmh: v*3.6, AR, eta, vStallK: vStall*3.6, vOptK: vOpt*3.6, Pi: Di*v/eta, Pp: Dp*v/eta, Pt: Dt*v/eta};
}
export const cpCardio = (wkg, kg) => wkg*70*Math.pow(kg/70, 0.67);
export const holdMin = (P, cp, Wp = 12300) => P <= cp ? Infinity : Wp/(P - cp)/60;
export const RIG_LD = {mast:0.065, fus:0.045, stab:0.060, mat:1};
