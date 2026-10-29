const R = 1025, E = 0.91, kg = 75, W = kg*9.81, v = +process.argv[2]/3.6, q = 0.5*R*v*v;
const eta = AR => Math.min(0.85, 0.82*AR/(AR + 0.7));
for(const [b, S] of [[175, 1750], [112, 1100]]){
  const B = b/100, s = S/1e4, AR = B*B/s, Di = W*W/(q*Math.PI*B*B*E), K = s*0.013*0.68 + 0.065*0.55*0.008 + 0.045*0.010 + 0.060*0.020, Dp = q*K, Dt = 2*W*(6*0.013 + 0.012)*(s/B)*s/(0.65*Math.PI*B*B*E), e = eta(AR);
  console.log(S, 'η', e.toFixed(2), '| P', ((Di + Dp + Dt)*v/e).toFixed(0), '| porter', (Di*v/e).toFixed(0), '| frotter', ((Dp + Dt)*v/e).toFixed(0));
}
const cardio = 2.9*70*Math.pow(75/70, 0.67), cp = cardio*0.81; console.log('moteur', cardio.toFixed(0), 'seuil', cp.toFixed(0), '0,85 seuil', (0.85*cp).toFixed(0));
