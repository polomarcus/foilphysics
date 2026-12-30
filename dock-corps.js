/* Le Dock : corps des personnages et des dauphins, tout en code (rien à télécharger).
   Personnage : une seule peau continue, sculptée par une fonction de distance puis maillée au chargement, animée par un squelette.
   Un personnage = 1 appel de dessin (avant : une quarantaine de petites pièces). Les vêtements sont peints dans le shader, à partir de la position au repos. */
import * as THREE from 'three';

/* ---------- maillage d'une forme donnée par f(x, y, z) < 0 à l'intérieur (surface nets), par blocs : on ne calcule que près de la surface ---------- */
/* netPas : la même fabrication, en tranches (yield) pour ne pas figer l'image au garage ; netMesh : d'un trait */
export const netMesh = (f, lo, hi, h) => { const g = netPas(f, lo, hi, h); for(;;){ const r = g.next(); if(r.done) return r.value; } };
function* netPas(f, lo, hi, h){
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i])/h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx*ny*nz), B = 5, R = B*h*0.87 + h;
  for(let bz = 0; bz < nz; bz += B) for(let by = 0; by < ny; by += B){ if(by % (4*B) === 0) yield; for(let bx = 0; bx < nx; bx += B){
    const c = f(lo[0] + (bx + (B - 1)/2)*h, lo[1] + (by + (B - 1)/2)*h, lo[2] + (bz + (B - 1)/2)*h), skip = Math.abs(c) > R*1.5;
    for(let k = bz; k < Math.min(nz, bz + B); k++) for(let j = by; j < Math.min(ny, by + B); j++) for(let i = bx; i < Math.min(nx, bx + B); i++) V[i + nx*(j + ny*k)] = skip ? c : f(lo[0] + i*h, lo[1] + j*h, lo[2] + k*h); } }
  yield;
  const id = new Int32Array(nx*ny*nz).fill(-1), pos = [], idx = [], at = (i, j, k) => V[i + nx*(j + ny*k)];
  const E = [[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]];
  for(let k = 0; k < nz - 1; k++) for(let j = 0; j < ny - 1; j++) for(let i = 0; i < nx - 1; i++){
    let m = 0; for(let q = 0; q < 8; q++) if(at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) < 0) m++;
    if(m === 0 || m === 8) continue; let x = 0, y = 0, z = 0, c = 0;
    for(const e of E){ const a = at(i + e[0], j + e[1], k + e[2]), b = at(i + e[3], j + e[4], k + e[5]); if((a < 0) === (b < 0)) continue; const u = a/(a - b); x += e[0] + (e[3] - e[0])*u; y += e[1] + (e[4] - e[1])*u; z += e[2] + (e[5] - e[2])*u; c++; }
    id[i + nx*(j + ny*k)] = pos.length/3; pos.push(lo[0] + (i + x/c)*h, lo[1] + (j + y/c)*h, lo[2] + (k + z/c)*h); }
  const quad = (a, b, c, d, fl) => { if(a < 0 || b < 0 || c < 0 || d < 0) return; if(fl) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }, I = (i, j, k) => id[i + nx*(j + ny*k)];
  for(let k = 1; k < nz - 1; k++) for(let j = 1; j < ny - 1; j++) for(let i = 1; i < nx - 1; i++){ const s = at(i, j, k) < 0;
    if(s !== at(i + 1, j, k) < 0) quad(I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k), !s);
    if(s !== at(i, j + 1, k) < 0) quad(I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1), !s);
    if(s !== at(i, j, k + 1) < 0) quad(I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k), !s); }
  /* sommets recollés sur la surface, normales prises sur la forme elle-même (lisse même avec peu de triangles) */
  const N = pos.length/3, nor = new Float32Array(N*3), e = h*0.35;
  for(let i = 0; i < N; i++){ if(i % 400 === 0) yield; let x = pos[3*i], y = pos[3*i + 1], z = pos[3*i + 2], gx, gy, gz, l;
    for(let q = 0; q < 2; q++){ gx = (f(x + e, y, z) - f(x - e, y, z))/(2*e); gy = (f(x, y + e, z) - f(x, y - e, z))/(2*e); gz = (f(x, y, z + e) - f(x, y, z - e))/(2*e); l = Math.hypot(gx, gy, gz) || 1;
      if(q === 0){ const d = Math.max(-h*0.5, Math.min(h*0.5, f(x, y, z)/l))/l; x -= gx*d; y -= gy*d; z -= gz*d; } }
    pos[3*i] = x; pos[3*i + 1] = y; pos[3*i + 2] = z; nor[3*i] = gx/l; nor[3*i + 1] = gy/l; nor[3*i + 2] = gz/l; }
  return {pos: new Float32Array(pos), nor, idx}; }

/* ---------- briques de sculpture ---------- */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0)/k; return Math.min(a, b) - h*h*k*0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, a, b, c) => { const k = Math.hypot(x/a, y/b, z/c); return (k - 1)*Math.min(a, b, c); };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => { const ux = bx - ax, uy = by - ay, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax)*ux + (y - ay)*uy + (z - az)*uz)/(ux*ux + uy*uy + uz*uz))); return Math.hypot(x - ax - ux*t, y - ay - uy*t, z - az - uz*t) - (r0 + (r1 - r0)*t); };
const stp = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); };
/* profil lissé : table [t, v1, v2, …], interpolation cubique (Catmull-Rom) */
const curve = T => { const n = T.length, m = T[0].length; return (t, c) => { if(t <= T[0][0]) return T[0][c]; if(t >= T[n - 1][0]) return T[n - 1][c]; let i = 1; while(T[i][0] < t) i++;
  const p1 = T[i - 1], p2 = T[i], p0 = T[Math.max(0, i - 2)], p3 = T[Math.min(n - 1, i + 1)], d = p2[0] - p1[0], u = (t - p1[0])/d, m1 = (p2[c] - p0[c])/((p2[0] - p0[0]) || 1)*d, m2 = (p3[c] - p1[c])/((p3[0] - p1[0]) || 1)*d, u2 = u*u, u3 = u2*u;
  return (2*u3 - 3*u2 + 1)*p1[c] + (u3 - 2*u2 + u)*m1 + (3*u2 - 2*u3)*p2[c] + (u3 - u2)*m2; }; };

/* ---------- le corps au repos : debout, bassin à PEL, bras écartés à 45°, regard vers −z ---------- */
/* 👩 looks : visage, coiffure, silhouette et couleurs d'un personnage. Sans look : le rider d'origine, au chiffre près */
const LK0 = {}; let LK = LK0;
const PEL = 0.92, SHY = PEL + 0.45, HIPX = 0.095, UA = 0.27, FA = 0.25, TH = 0.43, SN = 0.42, D0 = [Math.SQRT1_2, -Math.SQRT1_2, 0], HEADY = PEL + 0.63;
let SHX = 0.186;   // demi-largeur des épaules (change avec le look)
const TORSO = curve([[-0.13, 0.07, 0.05, 0.0], [-0.08, 0.112, 0.086, 0.006], [-0.02, 0.140, 0.1, 0.006], [0.05, 0.146, 0.1, 0.004], [0.15, 0.146, 0.099, 0.0], [0.25, 0.150, 0.104, -0.004], [0.35, 0.160, 0.111, -0.004], [0.42, 0.150, 0.099, 0.002], [0.47, 0.104, 0.077, 0.008], [0.505, 0.060, 0.059, 0.012], [0.54, 0.0475, 0.053, 0.012], [0.62, 0.046, 0.05, 0.008]]), TORSE = curve([[0.42, 0.150, 0.099, 0.002], [0.47, 0.100, 0.076, 0.008], [0.505, 0.058, 0.060, 0.012], [0.540, 0.0490, 0.0515, 0.012], [0.556, 0.0330, 0.035, 0.011], [0.62, 0.0330, 0.035, 0.008]]);   // TORSE : cou plus fin de la nouvelle tête
const ARM = curve([[0, 0.040], [0.06, 0.0465], [0.13, 0.0465], [0.2, 0.041], [0.27, 0.0365], [0.33, 0.0405], [0.39, 0.0365], [0.46, 0.0285], [0.52, 0.0238]]);
/* jambe : rayon, centre en z, centre en x (cuisse rentrée sous le bassin, mollet légèrement vers l'extérieur) */
const LEG = curve([[0, 0.079, 0, -0.013], [0.1, 0.081, -0.004, -0.009], [0.2, 0.076, -0.01, -0.003], [0.32, 0.063, -0.009, 0], [0.43, 0.0525, -0.004, 0], [0.5, 0.0515, 0.007, 0.001], [0.57, 0.0565, 0.015, 0.004], [0.66, 0.0485, 0.012, 0.002], [0.76, 0.037, 0.003, 0], [0.82, 0.0355, 0, 0], [0.85, 0.0375, 0, 0]]);
/* silhouette féminine : taille et bras plus fins, épaules moins larges, hanches un rien plus marquées ; sportive, sous le même maillot ample */
const FEM = curve([[-0.13, 1.0, 1.0], [-0.03, 1.035, 1.0], [0.05, 0.98, 0.97], [0.15, 0.85, 0.92], [0.25, 0.855, 0.92], [0.35, 0.875, 0.93], [0.42, 0.88, 0.93], [0.47, 0.90, 0.92], [0.505, 0.88, 0.88], [0.62, 0.86, 0.86]]);
function sdBody(x, y, z, wear){ const ax = Math.abs(x), Y = y - PEL, yc = Math.max(-0.13, Math.min(0.62, Y)), K = LK.corps, W1 = LK.fem ? FEM(yc, 1) : K ? K.large : 1, W2 = LK.fem ? FEM(yc, 2) : K ? K.large : 1, BR = LK.fem ? 0.86 : K ? K.bras : 1, LR = LK.fem ? 0.94 : K ? K.jambes : 1;
  const TO = wear && yc > 0.42 ? TORSE : TORSO, a = TO(yc, 1)*W1, b = TO(yc, 2)*W2, cz = TO(yc, 3), q = Math.hypot(ax/a, (z - cz)/b); let d = (q - 1)*Math.min(a, b); if(Y !== yc) d = Math.hypot(Math.max(d, 0), Y - yc);
  d = LK.fem ? smin(d, ell(ax - 0.056, Y - 0.335, z + 0.064, 0.056, 0.054, 0.046), 0.055) : smin(d, ell(ax - 0.070, Y - 0.365, z + 0.076, 0.074, 0.056, 0.032), 0.06);            // buste
  d = smin(d, ell(ax - 0.082, Y - 0.36, z - 0.07, 0.06, 0.085, 0.034), 0.05);               // omoplates
  d = smin(d, ell(ax - 0.060, Y + 0.05, z - 0.042, 0.070, 0.072, 0.056), 0.05);             // fessiers
  d = smin(d, cap(ax, Y, z, 0.026, 0.512, 0.018, 0.158*W1, 0.438, 0.008, 0.022*W1*W1, 0.034*W1*W1), 0.05);   // trapèzes
  if(wear) d = smin(d, ell(x, Y + 0.035, z - 0.058, 0.070, 0.075, 0.036), 0.04);         // le tissu passe droit entre les fesses
  if(K) d = smin(d, ell(x, Y - K.v[0], z + K.v[1], K.v[2], K.v[3], K.v[4]), 0.12);                 // bon ventre, fondu dans le buste
  const dt = d; let sh = 1; { const px = ax - SHX, py = y - SHY, t0 = px*D0[0] + py*D0[1], t = Math.max(0, Math.min(UA + FA, t0)), r = ARM(t, 1)*BR; let da = Math.hypot(px - D0[0]*t, py - D0[1]*t, z) - r;
    da = smin(da, ell(px + 0.015, py + 0.030, z, 0.047*BR, 0.056*BR, 0.053*BR), 0.045); d = smin(d, da, 0.05); sh = stp(0.01, 0.06, da); }
  { const t = Math.max(0, Math.min(TH + SN, -Y)), r = LEG(t, 1)*LR + (K ? 0.013*stp(0.50, 0.52, t) + 0.006*Math.exp(-Math.pow((t - 0.527)/0.011, 2)) + 0.010*stp(0.62, 0.80, t) : 0), lx = ax - HIPX - LEG(t, 3), lz = z - LEG(t, 2); let dl = Math.hypot(lx, -Y - t, lz) - r;
    if(Y < -0.3) dl = smin(dl, ell(ax - HIPX, Y + 0.425, z + 0.038, 0.030, 0.038, 0.020), 0.03);   // rotule
    dl = smax(dl, -Y - 0.842, 0.006); d = smin(d, dl, 0.045);
  }
  return d; }
/* tête (repère de la tête) : crâne, mâchoire, nez, arcades, lèvres, oreilles, cou */
function sdSkull(x, y, z){ const ax = Math.abs(x); let d = ell(x, y - 0.022, z - 0.012, 0.0755, 0.087, 0.094);
  d = smin(d, ell(x, y + 0.038, z + 0.024, 0.0480, 0.060, 0.060), 0.042); d = smin(d, ell(x, y + 0.083, z + 0.056, 0.024, 0.017, 0.022), 0.030); d = smin(d, ell(ax - 0.035, y + 0.058, z + 0.004, 0.014, 0.020, 0.026), 0.030); return smin(d, ell(ax - 0.039, y + 0.016, z + 0.056, 0.017, 0.013, 0.019), 0.030); }
function sdHead(x, y, z){ const ax = Math.abs(x); let d = sdSkull(x, y, z);
  d = smin(d, cap(ax, y, z, 0.012, 0.0315, -0.0805, 0.046, 0.0340, -0.0635, 0.0105, 0.0090), 0.020); d = smax(d, -ell(ax - 0.031, y - 0.011, z + 0.1005, 0.021, 0.0135, 0.0160), 0.014);
  d = smin(d, ell(ax - 0.0305, y - 0.0115, z + 0.0725, 0.0165, 0.0130, 0.0130), 0.004);   // globe de l'œil, un peu bombé
  d = smin(d, cap(x, y, z, 0, 0.022, -0.083, 0, -0.012, -0.1015, 0.0060, 0.0086), 0.012); d = smin(d, ell(ax - 0.0105, y + 0.0165, z + 0.093, 0.0078, 0.0068, 0.009), 0.009);
  { const ys = y - 9*x*x - 0.03*x, zs = z - 8*x*x; d = smin(d, ell(x, ys + 0.0428, zs + 0.0830, 0.0245, 0.0038, 0.0078), 0.007); d = smin(d, ell(x, ys + 0.0520, zs + 0.0815, 0.0200, 0.0050, 0.0082), 0.007); }
  d = smin(d, ell(ax - 0.077, y + 0.002, z - 0.012, 0.0085, 0.027, 0.018), 0.01);
  return smin(d, cap(x, y, z, 0, -0.045, 0.024, 0, -0.145, 0.014, 0.042, 0.042), 0.020); }
/* casque de watersport : coque lisse coupée par un plan incliné (front et nuque), bord arrondi, petite visière */
function sdHelmet(x, y, z){ const o = ell(x, y - 0.03, z - 0.012, 0.099, 0.098, 0.115), cut = -(y - 0.022 + z*0.42 + 0.016*stp(0.05, 0.09, Math.abs(x))), v = ell(x, y - 0.062, z + 0.108, 0.07, 0.0075, 0.022); return smax(smin(o, v, 0.014), cut, 0.012); }
/* lunettes enveloppantes : le visage, gonflé de 6 mm, limité à un bandeau */
function sdLens(x, y, z){ const ax = Math.abs(x), hh = 0.0175 - 0.007*stp(0.02, 0.075, ax) - 0.006*Math.exp(-ax*ax/0.00016)*(y < 0.01 ? 1 : 0); return smax(smin(sdSkull(x, y, z) - 0.0085, ell(x, y - 0.01, z + 0.075, 0.066, 0.05, 0.03), 0.02), Math.max(Math.abs(y - 0.0115 - 0.05*Math.max(0, z + 0.05)) - hh, z + 0.002), 0.006); }
/* cheveux : le crâne gonflé, mèches, ligne d'implantation */
function sdHair(x, y, z){ const w = 0.0035*Math.sin(x*95 + 3*Math.sin(z*30)) + 0.003*Math.sin(z*70 + x*40), d = ell(x, y - 0.03, z - 0.014, 0.086, 0.092, 0.103) - w, line = -(y - 0.040 + 0.75*Math.max(-0.075, Math.min(0.06, z + 0.0)) - 0.01*Math.sin(x*60)*(z < -0.04 ? 1 : 0)); return smax(d, line, 0.014); }
function sdMane(x, y, z){ const th = Math.atan2(x, z), w = 0.0050*Math.sin(th*13 + y*34) + 0.0032*Math.sin(th*29 - y*21), low = Math.max(0, -y - 0.02);
  const d = ell(x, y + 0.040, z - 0.030, 0.090 + 0.10*low, 0.128, 0.082 + 0.12*low) - w; return smax(smax(d, -(z - 0.012 - 0.10*low + 0.35*Math.max(0, 0.02 - Math.abs(y + 0.03))), 0.012), -(y + 0.128 + 0.014*Math.sin(th*8 + 1) + 0.008*Math.sin(th*19)), 0.010); }
/* main droite au repos (poignet à l'origine, doigts vers −y, pouce vers −z, paume vers −x) : main détendue, doigts de plus en plus repliés vers l'auriculaire */
function sdHand(x, y, z){ let d = cap(x, y, z, 0, 0.03, 0, 0, -0.012, 0, 0.0225, 0.0222); d = smin(d, ell(x - 0.002, y + 0.048, z, 0.0160, 0.042, 0.034), 0.02);
  for(let i = 0; i < 4; i++){ const zz = -0.0235 + 0.0155*i, l = [0.030, 0.034, 0.032, 0.025][i], y0 = -0.078 + (i === 3 ? 0.007 : 0), r = i === 3 ? 0.0074 : 0.0085, c = 0.35 + 0.17*i, x1 = 0.002 - l*Math.sin(c), y1 = y0 - l*Math.cos(c), l2 = l*0.72, x2 = x1 - l2*Math.sin(c*2.1), y2 = y1 - l2*Math.cos(c*2.1), z2 = zz*0.9; d = smin(d, smin(cap(x, y, z, 0.002, y0, zz, x1, y1, zz, r, r*0.94), cap(x, y, z, x1, y1, zz, x2, y2, z2, r*0.94, r*0.8), 0.003), 0.007); }
  d = smin(d, cap(x, y, z, -0.004, -0.026, -0.022, -0.015, -0.060, -0.040, 0.0135, 0.0098), 0.014); return smin(d, cap(x, y, z, -0.015, -0.060, -0.040, -0.026, -0.084, -0.036, 0.0096, 0.008), 0.004); }
/* main droite fermée sur un manche rond, dans l'axe z de la main, centré en MANCHE */
export const MANCHE = [-0.026, -0.092];
function sdPoing(x, y, z){ let d = cap(x, y, z, 0, 0.03, 0, 0, -0.012, 0, 0.0225, 0.0222); d = smin(d, ell(x - 0.003, y + 0.048, z, 0.0165, 0.042, 0.035), 0.02);
  for(let i = 0; i < 4; i++){ const zz = -0.0245 + 0.0162*i, r = i === 3 ? 0.0082 : 0.0092, k = i === 3 ? 0.9 : 1, P = [[0.002, -0.076], [-0.003, -0.076 - 0.031*k], [-0.029, -0.076 - 0.042*k], [-0.0500, -0.084]]; let f = 9; for(let q = 0; q < 3; q++) f = smin(f, cap(x, y, z, P[q][0], P[q][1], zz, P[q + 1][0], P[q + 1][1], zz, r, r*0.95), 0.004); d = smin(d, f, 0.006); }
  d = smin(d, cap(x, y, z, -0.004, -0.026, -0.022, -0.032, -0.058, -0.037, 0.0138, 0.0108), 0.014); return smin(d, cap(x, y, z, -0.032, -0.058, -0.037, -0.052, -0.083, -0.036, 0.0106, 0.0090), 0.004); }
/* chausson (cheville à l'origine, orteils vers −z, semelle à y = −0,071) : le haut est une boule centrée sur la cheville, cachée sous la jambe, donc jamais de trou quand le pied pivote */
function sdFoot(x, y, z){ let d = Math.hypot(x, y, z) - 0.0345; d = smin(d, ell(x, y + 0.044, z - 0.026, 0.0315, 0.0285, 0.036), 0.03);
  d = smin(d, cap(x, y, z, 0, -0.020, -0.012, 0.003, -0.051, -0.098, 0.0325, 0.0215), 0.03); d = smin(d, ell(x - 0.002, y + 0.055, z + 0.112, 0.0425, 0.0190, 0.056), 0.028); return smax(d, -(y + 0.071), 0.009); }
/* ---------- 🙂 tête du rider (choix de Paul, 2026-12-28) ----------
   Des pièces de vrai volume (globes, paupières, nez, dents, lèvres, oreilles, mèches) au lieu de traits peints à plat, toujours dans le même appel de dessin. */
let EY = [0.0300, 0.0200, -0.0605], ER = 0.0255;   // centre et rayon de l'œil
/* le visage sans la bouche : haut, étroit au menton, un peu de travers ; le nez est la pièce maîtresse */
function sdFace(x, y, z, nez = true){ if(LK.face) return sdFaceF(x, y, z, nez); x -= 0.05*Math.min(0, y + 0.03); const ax = Math.abs(x); let d = ell(x, y - 0.036, z - 0.014, 0.0735, 0.080, 0.090);
  d = smin(d, ell(x, y + 0.012, z + 0.010, 0.0600, 0.072, 0.066), 0.040); d = smin(d, ell(x, y + 0.066, z + 0.026, 0.0430, 0.043, 0.048), 0.046); d = smin(d, ell(x, y + 0.103, z + 0.066, 0.0215, 0.0155, 0.0195), 0.020);
  d = smax(d, -ell(ax - 0.030, y - 0.021, z + 0.094, 0.027, 0.027, 0.019), 0.014);                                                    // orbites
  d = smin(d, ell(ax - 0.0395, y + 0.026, z + 0.060, 0.0200, 0.0180, 0.0190), 0.020);                                                 // pommettes relevées par le sourire
  d = smin(d, Math.hypot(ax - EY[0], y - EY[1], z - EY[2]) - ER + 0.0034, 0.011); if(!nez) return d;                                 // le globe pousse la peau autour de lui
  d = smin(d, cap(x, y, z, 0, 0.026, -0.070, 0, -0.010, -0.094, 0.0075, 0.0135), 0.013); d = smin(d, ell(x, y + 0.0175, z + 0.106, 0.0215, 0.0205, 0.0205), 0.010);   // arête et bout du nez
  return smin(d, ell(ax - 0.0165, y + 0.0265, z + 0.092, 0.0092, 0.0090, 0.0140), 0.010); }
/* le même visage, avec ses réglages : j joues, m mâchoire, c menton (largeur, hauteur), p pommettes, n nez [arête, bout, ailes] */
function sdFaceF(x, y, z, nez){ const F = LK.face, n = F.n; x -= 0.03*Math.min(0, y + 0.03); const ax = Math.abs(x); let d = ell(x, y - 0.036, z - 0.014, 0.0735, 0.080, 0.090);
  d = smin(d, ell(x, y + 0.010, z + 0.010, 0.0600*F.j, 0.070, 0.066), 0.040); d = smin(d, ell(x, y + 0.054, z + 0.026, 0.0430*F.m, 0.039, 0.048), 0.046); d = smin(d, ell(x, y + F.c[1], z + 0.064, 0.0200*F.c[0], 0.0145, 0.0185), 0.022);
  d = smax(d, -ell(ax - EY[0], y - 0.021, z + 0.094, 0.029, 0.029, 0.019), 0.014); d = smin(d, ell(ax - 0.0400, y + 0.024, z + 0.058, 0.0205*F.p, 0.0185*F.p, 0.0190*F.p), 0.022);
  d = smin(d, Math.hypot(ax - EY[0], y - EY[1], z - EY[2]) - ER + 0.0034, 0.011); if(!nez) return d;
  const [a, b, w] = n; d = smin(d, cap(x, y, z, 0, a[0], a[1], 0, a[2], a[3], a[4], a[5]), 0.013); d = smin(d, ell(x, y - b[0], z - b[1], b[2], b[3], b[4]), 0.010); return smin(d, ell(ax - w[0], y - w[1], z - w[2], w[3], w[4], w[5]), 0.009); }
/* sourire ouvert, plus haut d'un côté : s de −1 (coin gauche) à 1 (coin droit) */
let MX = 0.0025, MW = 0.0335, MB = [-0.0535, 0.0055, 0.0105, 0.0290]; const mLine = s => MB[0] + MB[1]*s, mTop = s => mLine(s) - MB[2]*(1 - s*s), mBot = s => mLine(s) - MB[3]*Math.pow(Math.max(0, 1 - s*s), 0.72);
function sdTete(x, y, z, nez = false){ let d = sdFace(x, y, z, nez); if(z < -0.03 && y < -0.035 && y > -0.1){ const s = Math.max(-1, Math.min(1, (x - MX)/MW)), c = Math.max(Math.abs(x - MX) - MW, mBot(s) - y, y - mTop(s)) - 0.0012; d = smax(d, -Math.max(c, -0.014 - d), 0.0025); } return smin(d, cap(x, y, z, 0, -0.045, 0.014, 0, -0.165, 0.010, LK.fem ? 0.0285 : 0.0330, LK.fem ? 0.0315 : 0.0372), 0.020); }
const onFace = (x, y) => { let z = -0.17; for(let i = 0; i < 22; i++){ const d = sdFace(x, y, z); if(d < 2e-4) break; z += d*0.95; } return z; };
/* nappe paramétrée : f(u, v) donne la position ; normales lissées sur les faces ; wrap : fermée en u */
function sheet(nu, nv, zone, f, {wrap = false, flip = false, rp = null, sw = 0} = {}){ const mu = wrap ? nu : nu + 1, pos = [], idx = [], R = []; for(let j = 0; j <= nv; j++) for(let i = 0; i < mu; i++){ const p = f(i/nu, j/nv); pos.push(p[0], p[1], p[2]); const r = rp ? rp(i/nu, j/nv, p) : p; R.push(r[0], r[1], r[2]); }
  for(let j = 0; j < nv; j++) for(let i = 0; i < nu; i++){ const a = j*mu + i, b = j*mu + (i + 1) % mu, c = a + mu, d = b + mu; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const nor = new Float32Array(pos.length); for(let t = 0; t < idx.length; t += 3){ const [a, b, c] = [3*idx[t], 3*idx[t + 1], 3*idx[t + 2]], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx; for(const k of [a, b, c]){ nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; } }
  for(let i = 0; i < nor.length; i += 3){ const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } return {pos, nor, idx, rp: R, zone, sw}; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
/* ruban ou mèche : tube aplati le long d'une courbe ; w(t) demi-largeur, h(t) demi-épaisseur, out(p) : côté du dessus */
function tube(zone, n, m, P, w, h, out, o = {}){ const C = [], S = [], U = []; for(let j = 0; j <= n; j++){ const t = j/n, p = P(t), q = P(Math.min(1, t + 0.01)), r = P(Math.max(0, t - 0.01)), T = nrm(sub(q, r)), s = nrm(crs(T, out(p))); C.push(p); S.push(s); U.push(crs(s, T)); }
  return sheet(m, n, zone, (u, v) => { const j = Math.round(v*n), a = 2*Math.PI*u, c = Math.cos(a)*w(v), e = Math.sin(a)*h(v); return [0, 1, 2].map(k => C[j][k] + S[j][k]*c + U[j][k]*e); }, {wrap: true, flip: true, rp: (u, v) => [v, u, o.k || 0], ...o}); }
const bez = (a, b, c, d) => t => { const s = 1 - t; return [0, 1, 2].map(k => s*s*s*a[k] + 3*s*s*t*b[k] + 3*s*t*t*c[k] + t*t*t*d[k]); };
/* casque : coque lisse posée bas, bord roulé, petite visière ; bord(z) : hauteur du bord, au-dessus des oreilles */
const HC = [0, 0.042, 0.014], HR = [0.0885, 0.0930, 0.1090], bord = z => 0.0455 - 0.27*z;
const coque = (a, e, k = 1) => [HC[0] + HR[0]*k*Math.cos(e)*Math.sin(a), HC[1] + HR[1]*k*Math.sin(e), HC[2] - HR[2]*k*Math.cos(e)*Math.cos(a)], bas = a => { let e = 0; for(let i = 0; i < 5; i++){ const p = coque(a, e); e += (bord(p[2]) - p[1])/0.09; } return e; };
function teteParts(){ const L = [], q = LOW ? 0.88 : 1, N = n => Math.max(4, Math.round(n*q)), up = p => nrm(sub(p, [0, 0.01, 0.012]));
  /* peau : nappe radiale, serrée sur le visage, large derrière */
  { const nu = 2*N(29), nv = N(40), C = [0, -0.018, -0.012], k = 0.36, pos = [], nor = [], idx = [], ao = []; for(let j = 0; j <= nv; j++) for(let i = 0; i < nu; i++){ const s = 2*i/nu - 1, a = Math.PI*(k*s + (1 - k)*s*s*s), v = j/nv, e = -1.32 + 2.22*v + 0.13*Math.sin(2*Math.PI*v), ce = Math.cos(e), D = [ce*Math.sin(a), Math.sin(e), -ce*Math.cos(a)]; let r = 0.16; for(let t = 0; t < 26; t++){ const d = sdTete(C[0] + D[0]*r, C[1] + D[1]*r, C[2] + D[2]*r); if(d < 1.5e-4) break; r -= d*0.92; }
      const x = C[0] + D[0]*r, y = C[1] + D[1]*r, z = C[2] + D[2]*r, h = 0.0012, f0 = sdTete(x, y, z), n = nrm([sdTete(x + h, y, z) - f0, sdTete(x, y + h, z) - f0, sdTete(x, y, z + h) - f0]); pos.push(x, y, z); nor.push(...n); const g = 0.016; ao.push(Math.max(0, Math.min(1, sdTete(x + n[0]*g, y + n[1]*g, z + n[2]*g, true)/g + stp(-0.085, -0.115, y)*stp(-0.04, -0.01, z) + 0.45*stp(-0.03, -0.05, z)*Math.exp(-Math.pow((Math.abs(x) - 0.031)/0.024, 2) - Math.pow((y + 0.004)/0.013, 2))))); }
    for(let j = 0; j < nv; j++) for(let i = 0; i < nu; i++){ const a = j*nu + i, b = j*nu + (i + 1) % nu, c = a + nu, d = b + nu; idx.push(a, c, b, b, c, d); } L.push({pos, nor, idx, rp: pos, zone: 8, ao, cou: 1}); }
  /* nez : sa propre nappe, tirée du centre du nez, pour que les côtés soient aussi nets que le bout */
  { const nu = N(28), nv = N(13), C = [0, -0.012, -0.082], g = 0.014, ao = [], M = sheet(nu, nv, 8, (u, v) => { const a = 2*Math.PI*u, f = (1.72 - 0.42*Math.max(0, Math.sin(a)))*v + 1e-3, D = [Math.sin(f)*Math.cos(a), Math.sin(f)*Math.sin(a), -Math.cos(f)]; let r = 0.002; for(let t = 0; t < 24; t++){ const d = sdFace(C[0] + D[0]*r, C[1] + D[1]*r, C[2] + D[2]*r); if(d > -1e-4) break; r = Math.min(0.046, r - d*0.92); } return [C[0] + D[0]*r, C[1] + D[1]*r, C[2] + D[2]*r + (v > 0.99 ? 0.0010 : 0)]; }, {wrap: true}); M.rp = M.pos;
    for(let i = 0; i < M.pos.length; i += 3){ const [x, y, z] = M.pos.slice(i, i + 3), h = 0.001, f0 = sdFace(x, y, z), n = nrm([sdFace(x + h, y, z) - f0, sdFace(x, y + h, z) - f0, sdFace(x, y, z + h) - f0]); M.nor[i] = n[0]; M.nor[i + 1] = n[1]; M.nor[i + 2] = n[2]; ao.push(Math.max(0, Math.min(1, sdFace(x + n[0]*g, y + n[1]*g, z + n[2]*g)/g))); } M.ao = ao; L.push(M); }
  for(const s of [-1, 1]){ const E = [s*EY[0], EY[1], EY[2]], sph = (a, e, r) => [E[0] + r*Math.sin(a), E[1] + r*Math.cos(a)*Math.sin(e), E[2] - r*Math.cos(a)*Math.cos(e)];
    { L.push(sheet(N(14), N(12), 9, (u, v) => sph((u - 0.5)*3.0, (v - 0.5)*2.6, ER), {flip: true, rp: (u, v) => { const p = sph((u - 0.5)*3.0, (v - 0.5)*2.6, 1); return [p[0] - E[0], p[1] - E[1], p[2] - E[2]]; }}));
      /* paupières épaisses : charnière aux coins de l'œil ; celle du haut tombe un peu vers l'extérieur (détendu, sûr de lui) */
      const hi = LK.hi ? u => LK.hi[0] + LK.hi[1]*s*(u - 0.5) + (s > 0 ? LK.hi[2] : 0) : u => 0.49 + 0.06*s*(u - 0.5) + (s > 0 ? 0.06 : 0), lo = LK.lo ? u => LK.lo + 0.12*Math.sin(Math.PI*u) : u => -0.68 + 0.12*Math.sin(Math.PI*u), lid = (E0, E1, z) => L.push(sheet(N(14), 5, 16, (u, v) => { const k = Math.min(1, v/0.72), roll = Math.max(0, (v - 0.72)/0.28), a = (u - 0.5)*3.06, e = E0 + (E1(u) - E0)*k + (E1(u) > 0 ? -1 : 1)*0.035*roll; return sph(a, e, ER*((E0 > 0 ? 1.105 : 1.035) - (E0 > 0 ? 0.115 : 0.045)*roll*roll)); }, {flip: E0 < 0, rp: (u, v) => [u, v, z]})); lid(1.62, hi, 1); lid(-1.62, lo, 0);
      /* cils : quelques gros cils recourbés au coin de l'œil, lisibles de loin, dans le même style que les mèches */
      if(LK.cils) for(const [a, l] of LK.cils){ const u = 0.5 + s*a/3.06, e = hi(u) - 0.02, q0 = sph(s*a, e, ER*1.07), q1 = sph(s*a, e + 0.05, ER*(1.07 + 0.20*l)), q2 = sph(s*(a + 0.10*l), e + 0.24*l, ER*(1.07 + 0.36*l)), q3 = sph(s*(a + 0.20*l), e + 0.50*l, ER*(1.07 + 0.42*l)); L.push(tube(12, 5, 4, bez(q0, q1, q2, q3), t => 0.0023*(1 - 0.80*t), t => 0.0014*(1 - 0.7*t), () => [0, 0.2, -1], {k: 3})); } }
    /* sourcils fins, haut placés, en arc joyeux ; l'un plus haut que l'autre */
    if(LK.sc){ const [w, h, arc, pente, dec] = LK.sc, B = t => { const x = s*(0.0120 + 0.0410*t), y = h + (s > 0 ? dec : 0) + arc*Math.sin(Math.PI*Math.min(1, 0.10 + 0.80*t)) + pente*t; return [x, y, Math.min(onFace(x, y), E[2] - 0.0100 + 0.35*Math.max(0, Math.abs(x) - 0.034)) - 0.0022]; }; L.push(tube(12, N(9), 6, B, t => w*Math.sqrt(Math.sin(Math.PI*(0.18 + 0.80*t)))*(1.1 - 0.5*t), t => 0.0030, () => [0, 0.2, -1], {k: 2})); }
    else { const by = s > 0 ? 0.0045 : 0, B = t => { const x = s*(0.0125 + 0.0400*t), y = 0.0478 + by + 0.0095*Math.sin(Math.PI*Math.min(1, 0.16 + 0.80*t)) + 0.0015*t; return [x, y, Math.min(onFace(x, y), E[2] - 0.0100 + 0.35*Math.max(0, Math.abs(x) - 0.034)) - 0.0022]; }; L.push(tube(12, N(9), 6, B, t => 0.0050*Math.sqrt(Math.sin(Math.PI*(0.14 + 0.82*t))), t => 0.0034, () => [0, 0.2, -1], {k: 2})); }
    /* oreilles décollées : pavillon creux, bord roulé */
    const d = [0.70*s, 0, 0.714], n = [0.714*s, 0, -0.70], O = [s*(LK.fem ? 0.0600 : 0.0645), -0.004, 0.006], OK = LK.fem ? 0.82 : 1; L.push(sheet(N(16), 9, 17, (u, v) => { const a = 2*Math.PI*u, w = v*2, r = w < 1 ? w : 1 - (w - 1)*(0.25 + 0.30*(w - 1)), F = w < 1 ? 0.0085*Math.pow(r, 3) - 0.002*Math.exp(-Math.pow((r - 0.45)/0.2, 2)) : 0.0085 - 0.0215*Math.pow(w - 1, 0.8), X = r*(0.0165 + 0.0025*Math.sin(a))*Math.cos(a) + 0.0125, Y = r*0.0285*Math.sin(a) - 0.0035*r*Math.cos(a); return [0, 1, 2].map(k => O[k] + OK*(d[k]*X + (k === 1 ? Y : 0) + n[k]*F)); }, {wrap: true, flip: s < 0, rp: (u, v) => [v*2, u, 0]})); }
  /* bouche : fond sombre et langue, rangée de dents, lèvres en relief */
  { const X = s => MX + MW*s, Zm = (s, y) => onFace(X(s*0.98), y); const T = [], nx = N(16); for(let i = 0; i <= nx; i++){ const s = 2*i/nx - 1; T.push([Zm(s, mTop(s)), Zm(s, (mTop(s) + mBot(s))/2), Zm(s, mBot(s))]); }
    const zz = (u, v) => { const t = T[Math.round(u*nx)]; return v < 0.5 ? t[0] + (t[1] - t[0])*2*v : t[1] + (t[2] - t[1])*(2*v - 1); };
    L.push(sheet(nx, 4, 10, (u, v) => { const s = 2*u - 1, y = mTop(s)*(1 - v) + mBot(s)*v; return [X(s), y, zz(u, v) + 0.0075]; }, { rp: (u, v) => [u, v, 0]}));
    L.push(sheet(nx, 3, 10, (u, v) => { const s = (2*u - 1)*0.94, t = mTop(s) + 0.001, h = Math.min(0.0098, (t - mBot(s))*0.62), y = t - h*v; return [X(s), y, zz(u, v*0.5) + (LK.fem ? 0.0006 : 0.0030) - 0.0010*Math.sin(Math.PI*v)]; }, { rp: (u, v) => [u, v, 1]}));
    const lip = (F, w) => L.push(tube(11, nx, 6, t => { const s = 2*t - 1, y = F(s); return [X(s*1.02), y, zz(t, F === mTop ? 0 : 1) + 0.0004]; }, t => w*(0.45 + 0.55*Math.sin(Math.PI*t)), t => 0.0030*(0.5 + 0.5*Math.sin(Math.PI*t)), () => [0, 0.05, -1], {rp: (u, v) => [v, u, LK.lev ? 1 : 0]})); lip(mTop, LK.lev ? LK.lev[0] : 0.0018); lip(mBot, LK.lev ? LK.lev[1] : 0.0030); }
  /* casque et doublure */
  if(LK.coiffe !== 'bob'){ const nu = N(36), K = [[1, 0], [1, 0], [1.012, -0.02], [1.004, -0.045], [0.965, -0.050], [0.880, -0.022], [0.870, 0.14]], nv = N(9), E = []; for(let i = 0; i <= nu; i++) E.push(bas(2*Math.PI*i/nu)); const vis = a => 1 + 0.10*Math.pow(Math.max(0, Math.cos(a)), 5);
    const pt = (u, e, k) => coque(2*Math.PI*u, e, k); L.push(sheet(nu, nv, 13, (u, v) => { const E0 = E[Math.round(u*nu)], e = 1.5708 + (E0 - 1.5708)*v; return pt(u, e, 1 + (vis(2*Math.PI*u) - 1)*Math.pow(v, 9)); }, {wrap: true, flip: false}));
    L.push(sheet(nu, 5, 15, (u, v) => { const j = 1 + Math.round(v*5), E0 = E[Math.round(u*nu)], [k, de] = K[j]; return pt(u, E0 + de, k + (vis(2*Math.PI*u) - 1)*(j < 5 ? 1 : 0)); }, {wrap: true, rp: () => [0, 0, 0]})); }
  /* jugulaire : du casque au menton, devant les oreilles */
  if(LK.coiffe !== 'bob'){ const n = N(30), P = t => { const a = -0.92 + (Math.PI + 1.84)*t, cx = Math.cos(a), cy = -Math.sin(a), D = [cx, cy*0.975, -cy*-0.22]; let r = 0.17; for(let i = 0; i < 22; i++){ const d = sdFace(D[0]*r, -0.018 + D[1]*r, -0.012 + D[2]*r); if(d < 3e-4) break; r -= d*0.9; } r += 0.0022; return [D[0]*r, -0.018 + D[1]*r, -0.012 + D[2]*r]; }; L.push(tube(15, n, 4, P, () => 0.0056, () => 0.0016, p => nrm([p[0], p[1] + 0.03, p[2]*0.4]), {rp: () => [1, 0, 0]})); }
  if(LK.coiffe){ const A = Math.PI, k = () => 0.13*(L.length % 7), dehors = p => nrm([p[0], 0, p[2] - 0.012]), pose = (a, de, q) => coque(a, bas(a) + de, q);
    /* mèche simple : P courbe, w largeur, e épaisseur */
    const meche = (P, w, e = 0.0085, sw = 1, n = 9, bout = 1) => L.push(tube(12, N(n), 6, bez(...P), t => w*Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.75) + 0.0004, t => e*(0.45 + 0.55*Math.min(1, 3*t))*Math.pow(1 - t*t*0.96, 0.8), dehors, {k: k(), sw, ...(bout < 1 ? {rp: (u, v) => [v*bout, u, 0.13*(L.length % 7)]} : {})}));
    const lien = (p, T, ra) => { const s = nrm(crs(T, [0, 0, 1])), u = crs(s, T); L.push(sheet(N(12), 4, 13, (a, v) => { const c = 2*Math.PI*a, h = (v - 0.5)*0.014, q = ra*(1 + 0.18*Math.sin(Math.PI*v)); return [0, 1, 2].map(i => p[i] + T[i]*h + (s[i]*Math.cos(c) + u[i]*Math.sin(c))*q); }, {wrap: true, flip: true, rp: () => [0.2, 0.06, 0], sw: 2})); };
    if(LK.coiffe === 'tresses'){ /* deux tresses, trois vrais brins qui se croisent, qui sautillent sur les épaules */
      for(const s of [-1, 1]){ const P = bez([s*0.056, -0.012, 0.052], [s*0.088, -0.045, 0.074], [s*0.092, -0.100, 0.082], [s*(0.122 + (s > 0 ? 0.006 : 0)), -0.150 - (s > 0 ? 0.006 : 0), 0.086]), n = 3.4;
        for(let b = 0; b < 3; b++) L.push(tube(12, N(34), 6, t => { const p = P(t), T = nrm(sub(P(Math.min(1, t + 0.02)), P(Math.max(0, t - 0.02)))), S = nrm(crs(T, [s*0.4, 0.1, 1])), U = crs(S, T), a = 2*Math.PI*(n*t/2 + b/3), q = 0.0125*(1 - 0.30*t); return [0, 1, 2].map(i => p[i] + S[i]*q*Math.sin(a) + U[i]*q*0.62*Math.sin(2*a)); }, t => 0.0112*(1 - 0.32*t), t => 0.0100*(1 - 0.32*t), () => [s*0.4, 0.1, 1], {k: 0.13*(b*2 + 1), sw: 2, rp: (u, v) => [0.10 + 0.75*Math.abs(Math.sin(Math.PI*(n*v + b/1.5))), u, 0.13*(b*2 + 1)]}));
        const e = P(1), T = nrm(sub(P(1), P(0.95))); lien([0, 1, 2].map(i => e[i] + T[i]*0.004), T, 0.0098); for(let q = 0; q < 6; q++){ const c = q*1.05, g = 0.010 + 0.006*(q % 2), f = [0, 1, 2].map(i => e[i] + T[i]*0.008), z = [f[0] + T[0]*0.036 + g*Math.cos(c), f[1] + T[1]*0.036 + 0.006*Math.sin(c*2), f[2] + T[2]*0.036 + g*Math.sin(c)]; meche([f, [f[0] + T[0]*0.012 + g*0.9*Math.cos(c), f[1] + T[1]*0.012, f[2] + T[2]*0.012 + g*0.9*Math.sin(c)], [z[0], z[1] + 0.012, z[2]], z], 0.0062, 0.0050, 2, 5); }
        /* cheveux tirés du casque vers la tresse, et mèche folle devant l'oreille */
        for(const [a, de] of [[A - s*0.18, 0.12], [A - s*0.52, 0.12], [A - s*0.90, 0.12], [A - s*1.28, 0.10]]){ const p0 = pose(a, de, 0.80), q = [s*0.058, -0.022, 0.054]; meche([p0, [p0[0]*1.04, p0[1] - 0.030, p0[2]*1.03], [q[0] + (p0[0] - q[0])*0.45, q[1] + 0.020, q[2] + (p0[2] - q[2])*0.45 + 0.004], q], 0.0190, 0.0080, 0, 8); }
        meche([[s*0.062, 0.050, -0.040], [s*0.074, 0.030, -0.050], [s*0.076, -0.004, -0.046], [s*(0.070 + 0.006*s), -0.040, -0.052]], 0.0060, 0.0050, 0, 9); }
      for(const P of [[[0.018, 0.074, -0.070], [0.004, 0.066, -0.088], [-0.020, 0.066, -0.092], [-0.046, 0.054, -0.080]], [[0.026, 0.074, -0.068], [0.034, 0.066, -0.083], [0.050, 0.060, -0.078], [0.062, 0.044, -0.062]], [[-0.022, 0.074, -0.068], [-0.038, 0.066, -0.080], [-0.054, 0.056, -0.072], [-0.066, 0.036, -0.056]]]) meche(P, 0.0098, 0.0052, 0, 8); }
    if(LK.coiffe === 'boucles'){ /* crinière bouclée : tire-bouchons autour d'une masse sombre, qui déborde du casque de tous les côtés */
      L.push(sheet(N(26), 7, 12, (u, v) => { const a = 0.95 + (2*A - 1.9)*u, p = pose(a, 0.10, 0.84), g = Math.sin(A*Math.min(1, 0.15 + 0.85*v)), q = 1 + 0.30*g; return [p[0]*q, p[1] - 0.118*v*(0.72 + 0.28*Math.sin(A*u)), (p[2] - 0.012)*q + 0.012]; }, {rp: (u, v) => [0.02, u, 0], sw: 1}));
      const vis = (a, de, len, out, ra, tours, w) => { const p = pose(a, de, 0.86), o = nrm([Math.sin(a), 0, -Math.cos(a)]), c = [o[2], 0, -o[0]], ph = a*5.3, K = k(); L.push(tube(12, N(Math.round(tours*8)), 6, t => { const h = 2*A*tours*t + ph, q = ra*Math.sqrt(Math.sin(A*(0.12 + 0.76*t))), d = out*Math.sin(A*0.5*Math.min(1, t*1.6)); return [p[0] + o[0]*(d + q*Math.cos(h)) + c[0]*q*Math.sin(h), p[1] - len*t, p[2] + o[2]*(d + q*Math.cos(h)) + c[2]*q*Math.sin(h)]; }, t => w*Math.sqrt(Math.sin(A*(0.10 + 0.82*t))), t => w*Math.sqrt(Math.sin(A*(0.10 + 0.82*t))), () => [0, 1, 0.01], {k: K, sw: 1, rp: (u, v) => [0.10 + 0.80*Math.pow(0.5 - 0.5*Math.cos(2*A*u), 1.5), 0.02*u + v*0.3, K]})); };
      for(let q = 0; q < 14; q++){ const a = 0.98 + (2*A - 1.96)*q/13, m = Math.sin(A*q/13); vis(a, 0.02, 0.112 + 0.012*Math.sin(q*2.3) + 0.016*m, 0.034 + 0.006*Math.sin(q*1.7), 0.0100, 3.2, 0.0115); } for(let q = 0; q < 13; q++){ const a = 1.10 + (2*A - 2.20)*q/12; vis(a, 0.05, 0.074 + 0.010*Math.cos(q*2.9), 0.054 + 0.005*Math.cos(q*1.3), 0.0105, 2.2, 0.0120); }
      for(const [x, y, z, l] of [[-0.044, 0.060, -0.078, 0.026], [0.050, 0.058, -0.074, 0.036], [-0.066, 0.056, -0.050, 0.066], [0.067, 0.054, -0.050, 0.070]]){ const s = Math.sign(x), K = k(); L.push(tube(12, N(Math.round(l*330)), 6, t => { const h = 2*A*l*32*t + s, q = 0.0062; return [x + s*0.012*t + q*Math.cos(h)*0.8, y - l*t, z - 0.006*Math.sin(A*t) + q*Math.sin(h)]; }, t => 0.0074*Math.sqrt(Math.sin(A*(0.10 + 0.82*t))), t => 0.0074*Math.sqrt(Math.sin(A*(0.10 + 0.82*t))), () => [0, 1, 0.01], {k: K, rp: (u, v) => [0.10 + 0.80*Math.pow(0.5 - 0.5*Math.cos(2*A*u), 1.5), 0.02*u, K]})); } }
    if(LK.coiffe === 'bob'){ /* 🎣 le pêcheur : bob en tissu un peu mou, barbe blanche en grosses mèches, moustache qui rebique, cheveux courts sur la nuque */
      const BOB = curve([[0, 0.001, 0.001, 0.1500], [0.07, 0.046, 0.056, 0.1495], [0.15, 0.076, 0.093, 0.1430], [0.21, 0.0855, 0.1045, 0.1290], [0.34, 0.0910, 0.1110, 0.0980], [0.46, 0.0945, 0.1145, 0.0680], [0.50, 0.0975, 0.1175, 0.0620], [0.62, 0.1170, 0.1390, 0.0500], [0.74, 0.1360, 0.1590, 0.0360], [0.82, 0.1450, 0.1690, 0.0280], [0.85, 0.1460, 0.1700, 0.0250], [0.88, 0.1435, 0.1670, 0.0255], [0.94, 0.1180, 0.1400, 0.0440], [1, 0.0900, 0.1090, 0.0610]]), TI = 0.20;
      const bob = (a, v) => { const w = stp(0.48, 0.85, v), x = BOB(v, 1)*Math.sin(a), z0 = -BOB(v, 2)*Math.cos(a), y0 = BOB(v, 3) + w*(0.0060*Math.sin(3*a + 0.7) + 0.0035*Math.sin(5*a + 2) + 0.010*Math.max(0, Math.cos(a))) - 0.0045*Math.exp(-Math.pow((v - 0.10)/0.09, 2))*Math.cos(2*a + 0.6), y1 = y0 - 0.055; return [x, 0.055 + y1*Math.cos(TI) - z0*Math.sin(TI), 0.010 + z0*Math.cos(TI) + y1*Math.sin(TI)]; };
      L.push(sheet(N(40), N(26), 18, (u, v) => bob(2*A*u, v), {wrap: true, rp: (u, v) => [u, v, 0]}));
      /* trois mouches piquées dans le ruban */
      for(const [a, c, l] of [[-0.95, 1, 0.030], [-0.62, 2, 0.036], [0.80, 3, 0.032]]){ const p = bob(a, 0.40), o = nrm([Math.sin(a), 0.1, -Math.cos(a)]), g = [o[2], 0, -o[0]]; for(let q = -1; q < 2; q++) L.push(tube(18, 5, 5, bez([p[0] + o[0]*0.002, p[1], p[2] + o[2]*0.002], [p[0] + o[0]*0.010 + g[0]*0.006*q, p[1] + l*0.3, p[2] + o[2]*0.010 + g[2]*0.006*q], [p[0] + o[0]*0.012 + g[0]*0.012*q, p[1] + l*0.7, p[2] + o[2]*0.012 + g[2]*0.012*q], [p[0] + o[0]*0.006 + g[0]*0.018*q, p[1] + l*(q ? 0.85 : 1.1), p[2] + o[2]*0.006 + g[2]*0.018*q]), t => 0.0042*(1 - 0.85*t), t => 0.0024*(1 - 0.8*t), () => o, {rp: (u, v) => [u, v, c]})); }
      /* barbe : peau(a, y) = distance de la peau dans la direction a (0 : devant) */
      const CZ = -0.012, peau = (a, y) => { const yy = Math.max(-0.100, y), S = Math.sin(a), C = -Math.cos(a); let q = 0.17; for(let i = 0; i < 26; i++){ const d = sdFace(S*q, yy, CZ + C*q, false); if(d < 3e-4) break; q -= d*0.9; } return q*(1 - 0.24*stp(-0.100, -0.185, y)); };
      const haut = a => -0.0850 + 0.098*stp(0.42, 1.36, Math.abs(a)) + 0.010*Math.exp(-Math.pow(a/0.12, 2)), fond = a => -0.166 + 0.098*Math.pow(stp(0.0, 1.60, Math.abs(a)), 1.3), bb = (a, y, e) => { const q = peau(a, y) + e; return [Math.sin(a)*q, y, CZ - Math.cos(a)*q]; };
      L.push(sheet(N(34), N(10), 12, (u, v) => { const a = (u - 0.5)*2.96, y = haut(a) + (fond(a) - haut(a))*v; return bb(a, y, -0.002 + 0.023*Math.sin(A*Math.min(1, 0.03 + 0.80*v))); }, {rp: (u, v) => [0.10 + 0.25*v, u*3, 0.13]}));
      for(const [f, n, w, l, e] of [[0.56, 9, 0.0215, 0.056, 0.015], [0.30, 10, 0.0205, 0.056, 0.014], [0.04, 11, 0.0170, 0.050, 0.005]]) for(let q = 0; q < n; q++){ const a = 1.36*(2*(q + 0.5)/n - 1) + 0.05*Math.sin(q*3.1 + f*9), y = haut(a) + (fond(a) - haut(a))*f, k1 = l*(1 + 0.16*Math.sin(q*2.3 + f*5))*(1 - 0.38*Math.pow(Math.abs(a)/1.4, 2)), da = -a*0.10 + 0.05*Math.sin(q*1.9 + 1); meche([bb(a, y, e - 0.003), bb(a + da*0.2, y - k1*0.35, e + 0.010), bb(a + da*0.6, y - k1*0.75, e + 0.011), bb(a + da + 0.04*Math.sign(a), y - k1, e + 0.004)], w, 0.0105, 0, 7, 0.75); }
      /* moustache : deux grosses mèches par côté */
      for(const s of [-1, 1]){ const m = (x, y, e) => [s*x, y, onFace(s*x, y) - e]; meche([m(0.0015, -0.0385, 0.006), m(0.016, -0.0375, 0.013), m(0.036, -0.0560, 0.012), [s*0.066, -0.0500 + 0.003*s, onFace(s*0.050, -0.055) - 0.010]], 0.0098, 0.0082, 0, 14, 0.8); meche([m(0.003, -0.0345, 0.004), m(0.018, -0.0310, 0.009), m(0.034, -0.0420, 0.009), m(0.050, -0.0520, 0.007)], 0.0078, 0.0070, 0, 11, 0.8); }
      /* tempes et nuque : deux rangs de mèches courtes, posées sur le crâne, sous le bob */
      for(const [y0, y1, n, a0, w, e] of [[0.030, -0.052, 7, 1.62, 0.0190, 0.006], [0.044, -0.020, 7, 1.50, 0.0185, 0.009]]) for(let q = 0; q < n; q++) for(const s of [-1, 1]){ const a = a0 + (A - 0.10 - a0)*q/(n - 1), l = (y0 - y1)*(0.72 + 0.28*stp(1.6, 2.4, a) + 0.08*Math.sin(q*2.7 + s)), P = (k, f, o = 0) => bb(s*(a + o), y0 - l*k, f); meche([P(0, -0.004), P(0.35, e), P(0.75, e + 0.002, 0.03), P(1, e + 0.006, 0.05)], w, 0.0095, 0, 7, 0.75); } }
    if(LK.coiffe === 'queue'){ /* queue-de-cheval basse, portée par le vent, et longue mèche sur le côté du front */
      const n0 = [0, -0.030, 0.098], T0 = nrm([0.10, -0.35, 1]); lien(n0, T0, 0.0200);
      for(const a of [-1.42, -1.10, -0.78, -0.46, -0.15, 0.15, 0.46, 0.78, 1.10, 1.42]){ const p0 = pose(A - a, 0.12, 0.80), q = [n0[0] + 0.010*Math.sin(a), n0[1], n0[2] - 0.006]; meche([p0, [p0[0]*1.05, p0[1] - 0.024, p0[2]*1.04], [q[0] + (p0[0] - q[0])*0.55, q[1] + 0.012, q[2] + (p0[2] - q[2])*0.45 + 0.006], q], 0.0200, 0.0085, 0, 8, 0.42); }
      for(let q = 0; q < 9; q++){ const c = q*0.698, g = q === 8 ? 0 : 1, x = 0.0130*g*Math.cos(c), y = 0.0130*g*Math.sin(c), l = 1 + 0.10*Math.sin(q*2.1), o = 0.024*g; meche([[n0[0] + x, n0[1] + y, n0[2] + 0.004], [0.012 + x*2.0, n0[1] + 0.010 + y*1.9, 0.150*l], [0.052 + x*1.7, -0.080 + y*1.5, 0.186*l], [0.072 + o*Math.cos(c + 0.5), -0.165*l + o*0.8*Math.sin(c), 0.168 + o*0.6*Math.sin(c + 1)]], 0.0185, 0.0125, 2, 20); }
      for(const P of [[[0.026, 0.075, -0.068], [0.000, 0.064, -0.093], [-0.034, 0.060, -0.094], [-0.066, 0.030, -0.066]], [[0.012, 0.075, -0.069], [-0.012, 0.068, -0.090], [-0.044, 0.060, -0.084], [-0.072, 0.012, -0.052]], [[0.034, 0.073, -0.064], [0.048, 0.064, -0.076], [0.062, 0.052, -0.064], [0.070, 0.022, -0.046]]]) meche(P, 0.0115, 0.0056, 0, 10); } }
  else /* cheveux mi-longs de surfeur : grosses mèches sculptées qui sortent du casque, poussées par le vent */
  { const m = (a, len, w, fl, lay = 0) => { const e = bas(a) + 0.16, p0 = coque(a, e, 0.80 - 0.05*lay), wv = Math.sin(a*7.3 + lay*2), sx = Math.sin(a), sz = -Math.cos(a), y1 = p0[1] - len; L.push(tube(12, N(9), 6, bez(p0, [p0[0] + sx*0.020 - 0.006*wv, p0[1] - len*0.35, p0[2] + sz*0.020], [p0[0] - sx*0.004 + 0.012*wv, p0[1] - len*0.78, p0[2] - sz*0.004 + 0.002], [p0[0] + sx*fl + 0.010, y1 + fl*0.35, p0[2] + sz*fl*0.8 + 0.012]), t => w*Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.75) + 0.0004, t => (0.0050 + 0.0075*Math.min(1, 3*t))*Math.pow(1 - t*t*0.96, 0.8), p => nrm([p[0], 0, p[2] - 0.012]), {k: 0.13*(L.length % 7), sw: 1})); };
    const A = Math.PI; for(const [a, l, w, f] of [[A - 0.06, 0.108, 0.019, 0.028], [A - 0.40, 0.122, 0.018, 0.020], [A - 0.74, 0.104, 0.019, 0.036], [A - 1.08, 0.114, 0.016, 0.026], [A - 1.42, 0.080, 0.013, 0.022], [A + 0.30, 0.092, 0.020, 0.036], [A + 0.66, 0.118, 0.018, 0.022], [A + 1.00, 0.098, 0.018, 0.034], [A + 1.36, 0.076, 0.013, 0.024]]) m(a, l, w, f); for(const [a, l, w, f] of [[A - 0.22, 0.138, 0.022, 0.012], [A + 0.12, 0.128, 0.022, 0.018], [A - 0.58, 0.132, 0.021, 0.014], [A + 0.48, 0.140, 0.022, 0.010], [A - 0.92, 0.124, 0.019, 0.014], [A + 0.84, 0.130, 0.020, 0.012], [A - 1.27, 0.104, 0.015, 0.010], [A + 1.20, 0.110, 0.016, 0.014]]) m(a, l, w, f, 1);
    /* mèches du front et des tempes */
    const fr = (P, w) => L.push(tube(12, N(8), 6, bez(...P), t => w*Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), 0.8) + 0.0003, t => 0.0050*(1 - 0.8*t), p => nrm([p[0]*0.8, 0.02, p[2]]), {k: 0.13*(L.length % 7)}));
fr([[-0.006, 0.074, -0.070], [-0.016, 0.066, -0.086], [-0.034, 0.066, -0.088], [-0.052, 0.050, -0.072]], 0.0088); { fr([[-0.030, 0.072, -0.066], [-0.048, 0.062, -0.074], [-0.066, 0.052, -0.058], [-0.070, 0.022, -0.046]], 0.0090); } fr([[0.016, 0.074, -0.070], [0.008, 0.066, -0.087], [-0.008, 0.068, -0.092], [-0.024, 0.060, -0.086]], 0.0076); fr([[0.040, 0.072, -0.062], [0.054, 0.062, -0.070], [0.068, 0.050, -0.054], [0.072, 0.018, -0.044]], 0.0088); }
  return L; }
const TETE_FN = `
  float pt2(vec2 p, float r){ vec2 i = floor(p), f = fract(p) - 0.5; float h = hs1(i); vec2 o = vec2(h, fract(h*17.3)) - 0.5; return (1.0 - smoothstep(r, r + 0.10 + fwidth(p.x), length(f - o*0.6)))*step(0.45, fract(h*7.7)); }
  void tete(vec3 sk, inout vec3 col, inout float ro, inout float me, inout float rim){ vec3 p = vRp; float ax = abs(p.x); vec3 rose = sk*vec3(1.12, 0.66, 0.58);
    if(vZ < 8.5){ col = sk; ro = 0.55; rim = 0.12; float nz = exp(-dot((p - vec3(0.0, -0.022, -0.112))/vec3(0.022, 0.020, 0.024), (p - vec3(0.0, -0.022, -0.112))/vec3(0.022, 0.020, 0.024))), ck = exp(-dot(vec2(ax - 0.042, p.y + 0.030)/vec2(0.018, 0.015), vec2(ax - 0.042, p.y + 0.030)/vec2(0.018, 0.015)))*step(p.z, -0.02);
      col = mix(col, rose, clamp(0.62*nz + 0.55*ck, 0.0, 1.0)*(1.0 - uFig.z));
      float fz = uFig.y*step(p.z, -0.03)*smoothstep(0.040, 0.020, abs(p.y + 0.016))*smoothstep(0.058, 0.046, ax); col = mix(col, sk*vec3(0.66, 0.44, 0.34), 0.34*fz*max(pt2(p.xy*190.0, 0.10), pt2(p.xy*150.0 + 7.3, 0.07)));
      /* crème solaire sur le nez */
      { vec2 q = vec2(p.x + 0.0015, p.y + 0.0100 - 0.10*p.x + 0.0012*sin(p.x*260.0)); float e = length(q/vec2(0.0225 + 0.0020*sin(p.y*900.0), 0.0058 + 0.0012*sin(p.x*330.0 + 1.0))), cr = (1.0 - smoothstep(0.80, 1.02, e))*step(p.z, -0.07)*step(uFig.x, 1.5)*step(0.5, uFig.x); col = mix(col, vec3(0.86, 0.83, 0.78), cr*(0.56 + 0.12*sin(p.y*2400.0 + p.x*300.0))); ro = mix(ro, 0.42, cr); }
      /* ou deux traits de stick solaire coloré sur chaque joue */
      if(uFig.x > 1.5){ float u = (ax - 0.0465)/0.0135, w = p.y + 0.0215 + 0.16*(ax - 0.0465), k = (1.0 - smoothstep(0.86, 1.04, abs(u) + 0.10*sin(p.y*900.0)))*step(p.z, -0.02), aa = fwidth(p.y) + 1e-5, h = 0.0021 + 0.0004*sin(p.x*700.0), cr = max(1.0 - smoothstep(h, h + aa*1.5, abs(w)), 1.0 - smoothstep(h, h + aa*1.5, abs(w + 0.0078)))*k; col = mix(col, uFig.x > 2.5 ? cTip*1.15 : vec3(0.90, 0.88, 0.83), 0.88*cr); ro = mix(ro, 0.45, cr); }
      /* racine des cheveux sur les tempes et la nuque ; creux au coin du sourire */
      { float hl = smoothstep(-0.006, 0.006, p.z + 0.022 - 0.45*max(0.0, 0.022 - p.y) + 0.0010*sin(p.y*300.0))*smoothstep(-0.066, -0.058, p.y + 0.0012*sin(atan(p.x, p.z)*22.0) - 0.030*smoothstep(0.05, 0.0, p.z)); col = mix(col, cHair*0.62, hl); ro = mix(ro, 0.75, hl); float cn = exp(-pow(length(vec2(ax - 0.0385, (p.y + 0.0505)*0.55))/0.0048, 2.0))*step(p.z, -0.04); col *= 1.0 - 0.17*cn; }
      /* narines, fossettes */
      float na = 1.0 - smoothstep(0.55, 1.0, length((p - vec3(sign(p.x)*uNar.x, uNar.y, uNar.z))/(vec3(0.0056, 0.0042, 0.0070)*uNar.w))); col = mix(col, sk*vec3(0.22, 0.09, 0.07), na); }
    else if(vZ < 9.5){ vec3 g = normalize(vec3(0.02, -0.03, -1.0)); float a = acos(clamp(dot(normalize(p), g), -1.0, 1.0)), aa = fwidth(a) + 0.004; col = vec3(0.78, 0.76, 0.73)*(0.52 + 0.48*smoothstep(0.85, 0.05, p.y)); ro = 0.13; rim = 0.05;
      vec3 ir = mix(cEye*1.10, cEye*0.32, smoothstep(0.38, 0.53, a)); ir *= 0.75 + 0.55*smoothstep(0.25, -0.35, p.y); col = mix(ir, col, smoothstep(0.53 - aa, 0.53 + aa, a)); col = mix(vec3(0.006), col, smoothstep(0.27 - aa, 0.27 + aa, a)); col += 0.95*(1.0 - smoothstep(0.085, 0.085 + aa, length(p.xy - vec2(0.17, 0.17)))) + 0.30*(1.0 - smoothstep(0.045, 0.045 + aa, length(p.xy - vec2(-0.15, -0.17)))); }
    else if(vZ < 10.5){ if(p.z > 0.5){ col = vec3(0.93, 0.91, 0.86)*(0.80 + 0.20*smoothstep(1.0, 0.55, abs(2.0*p.x - 1.0))); float k = abs(fract(p.x*9.0) - 0.5); col *= 1.0 - 0.16*smoothstep(0.44, 0.5, k); ro = 0.25; } else { col = mix(vec3(0.075, 0.012, 0.014), vec3(0.46, 0.11, 0.10), smoothstep(0.62, 0.80, p.y - 0.35*pow(abs(2.0*p.x - 1.0), 2.0))); ro = 0.5; } rim = 0.0; }
    else if(vZ < 11.5){ col = mix(sk*vec3(1.0, 0.74, 0.66), sk*vec3(1.04, 0.60, 0.56), p.z); ro = 0.40 - 0.08*p.z; rim = 0.08; }
    else if(vZ < 12.5){ if(p.z > 2.5){ col = vec3(0.012, 0.009, 0.009); ro = 0.6; } else if(p.z > 1.5){ col = uOpt.x > 2.5 ? cHair*0.72 : min(cHair*0.32, vec3(0.15, 0.09, 0.045)); ro = 0.8; } else { float st = 0.5 + 0.5*sin(p.y*50.0 + p.z*40.0 + 3.0*p.x), s2 = 0.5 + 0.5*sin(p.y*126.0 - p.x*5.0 + p.z*90.0); col = cHair*(0.70 + 0.26*st + 0.20*s2)*(0.78 + 0.42*fract(p.z*3.7)); col = mix(col*0.45, min(col*1.45 + 0.02, vec3(1.0)), smoothstep(0.02, 0.75, p.x)); col = mix(col, cTip*(0.55 + 0.35*st + 0.25*s2), uFig.w*smoothstep(0.42, 0.86, p.x)); ro = 0.55; } rim = 0.16; }
    else if(vZ < 13.5){ col = cHat; ro = 0.22; rim = 0.12; float e = p.y - 0.0455 + 0.27*p.z; col = mix(col, cAcc, bx(0.009, 0.020, e)); col = mix(col, cAcc, bx(0.012, 0.020, ax)*up(0.020, e)*step(-0.5, p.z)); vec2 q = vec2((ax - 0.044)/0.0068, (p.z + 0.012)/0.026), q2 = vec2((ax - 0.044)/0.0060, (p.z - 0.052)/0.021); float ve = max(1.0 - up(1.0, dot(q, q)), 1.0 - up(1.0, dot(q2, q2)))*up(0.08, p.y); col = mix(col, vec3(0.03), ve); ro = mix(ro, 0.8, ve); }
    else if(vZ < 14.5){ col = vec3(0.02); ro = 0.06; me = 0.0; rim = 0.0; }
    else if(vZ < 15.5){ col = mix(vec3(0.030, 0.034, 0.042), vec3(0.055), p.x); ro = 0.55; }
    else if(vZ < 16.5){ col = mix(sk*vec3(1.0, 0.92, 0.88), sk*vec3(0.98, 0.76, 0.69), smoothstep(0.45, 0.75, p.y)); float ls = smoothstep(0.80, 0.90, p.y); col = mix(col, vec3(0.030, 0.018, 0.014), ls*p.z); ro = 0.5; rim = 0.1; }
    else if(vZ > 17.75){ /* bob : toile, surpiqûres du bord, ruban, mouches */ if(p.z > 0.5){ col = p.z < 1.5 ? vec3(0.86, 0.62, 0.06) : p.z < 2.5 ? vec3(0.05, 0.42, 0.24) : vec3(0.75, 0.74, 0.70); col = mix(vec3(0.02), col, smoothstep(0.05, 0.35, p.y)); ro = 0.6; rim = 0.1; } else { float v = p.y, sq = 0.0; for(int i = 0; i < 5; i++) sq = max(sq, ln(v - 0.56 - 0.055*float(i), 0.0022)); sq = max(sq, ln(v - 0.185, 0.0025)); float du = min(fract(p.x*4.0), 1.0 - fract(p.x*4.0)); col = cHat*(0.95 + 0.05*sin(p.x*700.0)*sin(v*420.0)*(1.0 - smoothstep(0.0010, 0.0030, fwidth(v)))); col = mix(col, col*0.62, max(sq, ln(du, 0.006)*step(v, 0.40))*0.75); col = mix(col, cAcc, bx(0.395, 0.465, v)); ro = 0.9; rim = 0.14; } }
    else { col = mix(sk*vec3(0.92, 0.50, 0.42), mix(sk, rose, 0.45), smoothstep(0.25, 0.85, p.x)); ro = 0.55; rim = 0.14; } }`;

/* ---------- maillages (calculés une fois), un numéro de matière par pièce ---------- */
const Z = {suit: 0, wear: 0, hand: 1, foot: 2, head: 3, helmet: 4, lens: 5, hair: 6, mane: 6, strap: 7}, CACHE = {};
let LOW = false; export const setLow = b => { LOW = b; };
const piece = (k, mk) => CACHE[k] || (CACHE[k] = mk());
const tenueCle = () => 'wear' + (LK.fem ? 'F' : LK.corps ? LK.nom : ''), tenueForme = () => [(x, y, z) => sdBody(x, y, z, 1), [-0.66, 0.03, LK.corps ? -0.27 : -0.19], [0.66, 1.58, 0.21], 0.0172*(LOW ? 1.3 : LK.corps ? 1.15 : 1)];
function parts(){ const q = LOW ? 1.3 : LK.corps ? 1.15 : 1; return {
  suit: () => piece('suit', () => netMesh(sdBody, [-0.66, 0.03, -0.17], [0.66, 1.58, 0.19], 0.0195*q)),
  wear: () => piece(tenueCle(), () => netMesh(...tenueForme())),
  hand: () => LK.corps ? piece('poing', () => netMesh(sdPoing, [-0.078, -0.14, -0.065], [0.04, 0.04, 0.05], 0.0072*q)) : piece('hand', () => netMesh(sdHand, [-0.05, -0.16, -0.075], [0.04, 0.04, 0.05], 0.0072*q)),
  foot: () => piece('foot', () => netMesh(sdFoot, [-0.07, -0.09, -0.2], [0.07, 0.095, 0.085], 0.0125*q)),
  head: () => piece('head', () => netMesh(sdHead, [-0.11, -0.16, -0.135], [0.11, 0.125, 0.125], 0.0080*q)),
  helmet: () => piece('helmet', () => netMesh(sdHelmet, [-0.125, -0.07, -0.15], [0.125, 0.15, 0.15], 0.0095*q)),
  lens: () => piece('lens', () => netMesh(sdLens, [-0.11, -0.03, -0.14], [0.11, 0.05, 0.02], 0.0078*q)),
  hair: () => piece('hair', () => netMesh(sdHair, [-0.115, -0.07, -0.13], [0.115, 0.15, 0.14], 0.0125*q)),
  mane: () => piece('mane', () => netMesh(sdMane, [-0.125, -0.165, -0.03], [0.125, 0.07, 0.14], 0.0095*q)),
  strap: () => piece('strap', strapMesh) }; }
/* jugulaire : un simple ruban qui suit la mâchoire, dans un plan incliné (avant : 5 900 triangles) */
function strapMesh(){ const pos = [], nor = [], idx = [], n = 34, W = 0.0062, T = [[-W, 0.0012], [-W*0.8, 0.0042], [W*0.8, 0.0042], [W, 0.0012]], uy = 0.957, uz = 0.29; for(let i = 0; i <= n; i++){ const a = -0.62 + (Math.PI + 1.24)*i/n, cx = Math.cos(a), cy = -Math.sin(a); let rr = 0.13; for(let k = 0; k < 24; k++) rr -= 0.8*(sdSkull(cx*rr, cy*uy*rr - 0.03, cy*uz*rr - 0.018)); 
    for(const [w, h] of T){ const q = rr + h; pos.push(cx*q, cy*uy*q - 0.03 - uz*w, cy*uz*q - 0.018 + uy*w); const s = w/W*0.7, l = Math.hypot(1, s); nor.push(cx/l, (cy*uy - uz*s)/l, (cy*uz + uy*s)/l); }
    if(i) for(let k = 0; k < 3; k++){ const u = (i - 1)*4 + k, v = i*4 + k; idx.push(u, u + 1, v, u + 1, v + 1, v); } } return {pos: new Float32Array(pos), nor: new Float32Array(nor), idx}; }
/* os : 0 buste, 1 tête, puis par bras (épaule sans torsion, avant-bras sans torsion, main), par jambe (hanche sans torsion, cuisse, tibia, pied) */
const BONES = 16, B_ARM = s => s < 0 ? 2 : 5, B_LEG = s => s < 0 ? 8 : 12;
const R0 = s => new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.SQRT1_2, s*Math.SQRT1_2, 0), new THREE.Vector3(-s*Math.SQRT1_2, Math.SQRT1_2, 0), new THREE.Vector3(0, 0, 1));   // main au repos dans l'axe du bras écarté
function buildGeo(list){ const P = [], N = [], RP = [], ZN = [], SI = [], SW = [], ID = [], v = new THREE.Vector3(), n = new THREE.Vector3(); let base = 0; const G = parts();
  /* ombre douce des creux (aisselles, sous le maillot, sous le casque, entre les doigts), calculée une fois et rangée dans la partie décimale de zone */
  const occ = (f, d) => (x, y, z, a, b, c) => { let o = 0; for(const k of [1, 2.6]) o += Math.max(0, Math.min(1, f(x + a*d*k, y + b*d*k, z + c*d*k)/(d*k))); return o/2; }, one = () => 1, W = list.includes('wear'), BF = (x, y, z) => sdBody(x, y, z, W), HF = list.includes('helmet') ? (x, y, z) => Math.min(sdHead(x, y, z), sdHelmet(x, y, z)) : sdHead;
  const AO = {hand: occ(LK.corps ? sdPoing : sdHand, 0.008), foot: occ(sdFoot, 0.014), head: occ(HF, 0.011)};
  const add = (m, zone, mat, mirror, weight, ao = one) => { const c = m.pos.length/3; for(let i = 0; i < c; i++){ const x = m.pos[3*i], y = m.pos[3*i + 1], z = m.pos[3*i + 2]; v.set(mirror ? -x : x, y, z); n.set(mirror ? -m.nor[3*i] : m.nor[3*i], m.nor[3*i + 1], m.nor[3*i + 2]); m.rp ? RP.push(m.rp[3*i], m.rp[3*i + 1], m.rp[3*i + 2]) : RP.push(v.x, y, z);
      const w = weight(x, y, z).filter(q => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, q) => a + q[1], 0); for(let k = 0; k < 4; k++){ SI.push(w[k] ? w[k][0] : 0); SW.push(w[k] ? w[k][1]/s : 0); }
      if(mat){ v.applyMatrix4(mat); n.transformDirection(mat); } P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); ZN.push(zone + 0.4*(m.ao ? m.ao[i] : 1)*ao(x, y, z, m.nor[3*i], m.nor[3*i + 1], m.nor[3*i + 2])); }
    for(let i = 0; i < m.idx.length; i += 3) mirror ? ID.push(base + m.idx[i], base + m.idx[i + 2], base + m.idx[i + 1]) : ID.push(base + m.idx[i], base + m.idx[i + 1], base + m.idx[i + 2]); base += c; };
  add(W ? G.wear() : G.suit(), Z.suit, null, false, (x, y, z) => { const s = x < 0 ? -1 : 1, ax = Math.abs(x), Y = y - PEL, w = [];
    const px = ax - SHX, py = y - SHY, t = px*D0[0] + py*D0[1], lat = px*D0[1] - py*D0[0];   // t : le long du bras · lat > 0 : dessous (aisselle)
    const arm = Y > -0.05 ? stp(-0.055, 0.075, t)*(1 - stp(0.05, 0.1, lat)) : 0, A = B_ARM(s), L = B_LEG(s);
    const el = stp(UA - 0.045, UA + 0.045, t), hw = 0.85*stp(UA + 0.08, UA + FA, t); w.push([A, arm*(1 - el)], [A + 1, arm*el*(1 - hw)], [A + 2, arm*el*hw]);
    const leg = (1 - arm)*stp(0.035, -0.115, Y)*stp(-0.012, 0.03, ax + Math.max(0, -Y - 0.09)), tw = stp(0.02, 0.32, -Y), kn = stp(TH - 0.055, TH + 0.05, -Y); if(W){ /* bassin : le néoprène passe d'une cuisse à l'autre en douceur, sans pli au milieu */
      const lg = (1 - arm)*stp(0.035, -0.115, Y), wd = 0.002 + 0.055*(1 - stp(0.09, 0.17, -Y)), sd = stp(-wd, wd, x); for(const [B, k] of [[8, 1 - sd], [12, sd]]) w.push([B, lg*k*(1 - kn)*(1 - tw)], [B + 1, lg*k*(1 - kn)*tw], [B + 2, lg*k*kn]); w.push([0, Math.max(0, 1 - arm - lg)]); const hd = 0.5*stp(0.52, 0.62, Y)*(1 - arm); return hd ? [[1, hd], [0, 1 - hd]] : w; }
    w.push([L, leg*(1 - kn)*(1 - tw)], [L + 1, leg*(1 - kn)*tw], [L + 2, leg*kn]);
    const hd = 0.5*stp(0.52, 0.62, Y)*(1 - arm); w.push([1, hd], [0, Math.max(0, 1 - arm - leg - hd)]); return w; }, occ(BF, 0.022));
  const NT = W, HS = NT ? (LK.fem ? 0.94 : 1.06) : 0.94, FS = LK.fem ? 0.92 : LK.corps ? 1.16 : 1;   /* nouvelle tête : mains un peu plus grandes, pour l'accord */
  for(const s of [-1, 1]){ add(G.hand(), Z.hand, new THREE.Matrix4().makeTranslation(s*(SHX + D0[0]*(UA + FA)), SHY + D0[1]*(UA + FA), 0).multiply(R0(s)).scale(new THREE.Vector3(HS, HS, HS)), s < 0, () => [[B_ARM(s) + 2, 1]], AO.hand);
    add(G.foot(), Z.foot, new THREE.Matrix4().makeTranslation(s*HIPX, PEL - TH - SN, 0).multiply(new THREE.Matrix4().makeTranslation(0, -0.071*(1 - FS), 0)).scale(new THREE.Vector3(FS, FS, FS)), s < 0, () => [[B_LEG(s) + 3, 1]], AO.foot); }
  const HM = new THREE.Matrix4().makeTranslation(0, HEADY + (W ? 0.010 : 0), 0); if(W) HM.scale(new THREE.Vector3(1.05, 1.05, 1.05));   /* rider : tête un rien plus grande, façon film d'animation (pas les autres : leurs chapeaux sont à la taille d'origine) */ if(NT){ HM.makeTranslation(0, HEADY + 0.055, 0).scale(new THREE.Vector3(1.22, 1.22, 1.22)); for(const m of piece('tete' + (LK.nom || ''), teteParts)) add(m, m.zone, HM, false, (x, y, z) => { const c = m.sw > 1 ? 0.92*stp(-0.03, -0.13, y) : m.sw ? 0.45*stp(-0.04, -0.12, y) : m.cou ? stp(-0.070, -0.112, y)*stp(-0.045, -0.018, z) : 0; return [[1, 1 - c], [0, c]]; }); }
  else add(G.head(), Z.head, HM, false, (x, y) => { const k = stp(-0.075, -0.125, y); return [[1, 1 - k], [0, k]]; }, AO.head);
  for(const k of list) if(k !== 'wear' && !NT) add(G[k](), Z[k], HM, false, (x, y) => { const c = k === 'mane' ? 0.6*stp(-0.05, -0.14, y) : 0; return [[1, 1 - c], [0, c]]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('rp', new THREE.Float32BufferAttribute(RP, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(ZN, 1));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(ID); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.2); return g; }
/* le look règle les formes pendant la fabrication, puis tout revient au rider d'origine */
const avecLook = (o, f) => { const v = [LK, SHX, EY, ER, MX, MW, MB]; if(o){ LK = o; SHX = o.sh || SHX; EY = o.ey || EY; ER = o.er || ER; if(o.bo){ [MX, MW] = o.bo; MB = o.bo[2]; } } try { return f(); } finally { [LK, SHX, EY, ER, MX, MW, MB] = v; } };
const GEO = {}, cleGeo = (list, o) => list.join('+') + (o ? '/' + o.nom : ''), geoFor = (list, o) => { const k = cleGeo(list, o); return GEO[k] || (GEO[k] = avecLook(o, () => buildGeo(list))); };

/* ---------- la matière : tenue peinte d'après la position au repos (coutures, panneaux, genouillères, lettrage) ---------- */
const SKIN_FN = `
  uniform vec3 cTop, cLeg, cAcc, cSkin, cShoe, cHat, cHair, cEye; uniform vec4 uCut, uOpt, uFig, uNar; uniform vec3 cTip; uniform float uGold, uEp; uniform sampler2D uBack; varying vec3 vRp; varying float vZ; varying vec3 vRn;
  float ln(float d, float w){ float a = fwidth(d); return 1.0 - smoothstep(w, w + a*1.5, abs(d)); }
  float bx(float a, float b, float x){ float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x)*(1.0 - smoothstep(b - w, b + w, x)); }
  float up(float a, float x){ float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x); }
  float hs1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
  /* relief du tissu : plis au coude, au genou, à la taille, coutures ; en mètres */
  float fold(vec3 p){ float ax = abs(p.x), Y = p.y - ${PEL.toFixed(2)}, h = 0.0; if(vZ < 0.5){ float t = (ax - ${SHX.toFixed(3)})*0.70711 - (p.y - ${SHY.toFixed(3)})*0.70711, lat = -(ax - ${SHX.toFixed(3)})*0.70711 - (p.y - ${SHY.toFixed(3)})*0.70711, arm = smoothstep(-0.01, 0.05, t)*smoothstep(-0.05, 0.05, Y)*(1.0 - smoothstep(0.045, 0.080, lat)), yL = -Y;
      float e = exp(-pow((t - 0.27)/0.055, 2.0)), w = sin(p.z*38.0 + p.x*21.0); h += arm*0.0016*e*sin(t*175.0 + 1.6*w); h += arm*0.0011*exp(-pow((t - 0.03)/0.05, 2.0))*sin((t*1.0 + p.z*0.6)*150.0 + w);
      float th = atan(p.x, p.z*1.4), wa = (1.0 - arm)*exp(-pow((Y - 0.09)/0.10, 2.0)); h += wa*(uOpt.x > 1.5 ? 0.0011 : 0.0021)*sin(Y*62.0 + 2.2*sin(th*2.0 + 0.6) + 0.9*sin(p.x*47.0)); h += (1.0 - arm)*0.0012*exp(-pow((Y - 0.30)/0.06, 2.0))*sin((Y - 1.1*ax)*95.0 + 1.3*sin(p.z*30.0))*smoothstep(0.08, 0.12, ax)*(1.0 - smoothstep(0.13, 0.17, ax));
      float an = atan(ax - 0.09, p.z);
      h += (1.0 - arm)*0.0013*exp(-pow((yL - 0.44)/0.05, 2.0))*sin(yL*170.0 + 1.2*sin(an*2.0))*smoothstep(-0.02, 0.03, p.z); h += 0.0010*smoothstep(0.72, 0.80, yL)*sin(yL*210.0 + sin(an*2.0)); }
    else if(vZ > 1.5 && vZ < 2.5 && uCut.z < 0.5) h = 0.0010*exp(-pow((p.z + 0.035)/0.03, 2.0))*sin(p.z*230.0 + p.y*90.0)*smoothstep(-0.05, -0.02, p.y);
    return h; }
  ${TETE_FN}
  void paint(out vec3 col, out float ro, out float me, out float rim){ vec3 p = vRp; float ax = abs(p.x); ro = 0.7; me = 0.0; rim = 0.0; col = cSkin;
    vec3 sk = cSkin*(0.94 + 0.06*vRn.y);
    if(vZ < 0.5){ float Y = p.y - ${PEL.toFixed(2)}, t = (ax - ${SHX.toFixed(2)})*0.70711 - (p.y - ${SHY.toFixed(3)})*0.70711, lat = -(ax - ${SHX.toFixed(2)})*0.70711 - (p.y - ${SHY.toFixed(3)})*0.70711, arm = step(0.0, t)*step(-0.05, Y)*step(lat, 0.085);
      float th = atan(p.x, p.z*1.5), side = up(1.15, abs(th))*(1.0 - up(1.95, abs(th)));
      vec3 top = cTop, leg = cLeg; float suit = min(uOpt.x, 1.0), wear = step(1.5, uOpt.x);
      /* haut : flancs et dessous de manche en couleur, coutures plates, col */
      float rag = ax + 0.42*(Y - 0.44) - 0.135, inA = up(0.0, rag)*step(0.2, Y);
      float pan = side*(1.0 - inA)*up(0.09, Y)*(1.0 - up(0.40 - 0.25*(ax - 0.1), Y)); top = mix(top, cAcc, pan*suit*(1.0 - wear)); 
      top = mix(top, cTop*1.9 + 0.035, max(ln(rag, 0.0016)*step(0.2, Y), max(ln(abs(th) - 1.15, 0.010), ln(abs(th) - 1.95, 0.010))*(1.0 - inA)*step(0.09, Y))*0.55*suit);
      top = mix(top, vec3(0.93), bx(0.395, 0.413, Y + 0.25*ax)*(1.0 - inA)*step(p.z, 0.0)*suit*uOpt.w*(1.0 - wear));
      /* combinaison de rider : une bande droite sur la poitrine, reprise sur la manche */
      { float fr = (1.0 - inA)*step(p.z, 0.0)*(1.0 - up(1.95, abs(th)) + step(p.z, -0.02)), sl = arm*inA; fr = min(fr, 1.0); top = mix(top, cAcc, max(bx(0.268, 0.312, Y)*fr, bx(0.128, 0.172, t)*sl)*wear*uOpt.w); top = mix(top, vec3(0.90), max(bx(0.320, 0.329, Y)*fr, bx(0.111, 0.120, t)*sl)*wear*uOpt.w); }
      top = mix(top, cAcc, mix(bx(0.475, 0.497, t), up(0.475, t + (0.186 - uEp)*0.70711), wear)*arm*suit); vec3 neo = mix(cLeg, cLeg*0.42, wear);   /* néoprène sombre */
      float bord = 0.0;
      if(uOpt.z > -5.0){ float ca = cos(uOpt.z), sa = sin(uOpt.z); vec2 uv = vec2(0.5 + (p.x*ca - p.z*1.35*sa)/0.235, (Y - 0.2)/0.215); vec4 b = texture2D(uBack, uv); vec2 m2 = step(vec2(0.02), uv)*step(uv, vec2(0.98)); top = mix(top, b.rgb/max(b.a, 0.01), b.a*m2.x*m2.y*step(0.0, p.z*ca + p.x*sa));
        /* 💙 le même lettrage en petit sur le cœur : poitrine gauche, au-dessus de la bande ; plus près du centre sur des épaules étroites, sinon le Z se tord sous le bras */
        vec2 cv = vec2(0.5 - (p.x + 0.078 - 0.9*(0.186 - uEp))/0.092, 0.61 + (Y - 0.366)/0.046); vec4 cb = texture2D(uBack, cv); top = mix(top, cb.rgb/max(cb.a, 0.01), cb.a*step(0.04, cv.x)*step(cv.x, 0.96)*step(0.40, cv.y)*step(cv.y, 0.86)*step(p.z, 0.0)*(1.0 - arm)); }
      /* bas : taille, bande sur le côté, genouillères */
      float yw = 0.075 + 0.02*cos(th), w1 = max(up(yw, Y), 0.0); float yL = -Y; vec2 kq = vec2((ax - ${HIPX.toFixed(3)})/0.052, (yL - 0.43)/0.082); float kd = length(kq*kq), kn = (1.0 - up(1.0, kd))*step(p.z, 0.0);
      leg = mix(neo, neo*0.55, ln(ax - 0.16 + 0.07*yL, 0.009)*step(0.1, yL)*suit*(1.0 - wear)); leg = mix(leg, mix(vec3(0.022, 0.026, 0.034), neo*0.72, wear), kn*suit); leg = mix(leg, vec3(0.09), kn*suit*(1.0 - wear)*max(ln(yL - 0.405, 0.002), ln(yL - 0.455, 0.002)));
      leg = mix(leg, neo*1.8, wear*(ln(yL - 0.60 - 0.25*p.z, 0.0012) + ln(yL - 0.815, 0.0012))*0.6);
      if(wear > 0.5){ vec2 sd = vec2(ax - ${HIPX.toFixed(3)}, p.z); float an = sd.y/max(length(sd), 0.01), ext = step(0.0, sd.x); vec3 cote = neo; float pn = mix(up(1.25, abs(th))*(1.0 - up(1.85, abs(th))), (1.0 - up(0.42, abs(an)))*ext, up(0.0, yL))*(1.0 - inA); vec3 base = mix(cTop, cTop*0.60, kn); base = mix(base, cote, pn); leg = base; top = mix(top, cote, pn*(1.0 - arm)*(1.0 - up(0.40, Y)));  }
      col = mix(leg, top, max(w1, arm)); col = mix(col, vec3(0.03), ln(Y - yw, 0.004)*(1.0 - arm)*0.8*(1.0 - wear));
      ro = mix(0.78, 0.6, max(w1, arm)*suit); ro = mix(ro, 0.42, kn*suit); rim = 0.16 + 0.1*suit; if(wear > 0.5){ ro = 0.66; rim = 0.13; col *= 0.97 + 0.06*hs1(floor(p.xy*900.0 + p.z*700.0))*(1.0 - smoothstep(0.0006, 0.0016, fwidth(p.y))); }
      /* 🎣 pêcheur : pull en grosse maille, salopette à bavette, bretelles, poche, bottes */
      if(uOpt.x > 2.5){ float g = mix(atan(p.x, p.z)*0.16, atan(p.z, lat - 0.02)*0.055, arm)*330.0, fin = 1.0 - smoothstep(0.35, 1.4, fwidth(g)), cote = sin(g)*fin, gr = max(up(0.468, t)*arm, up(0.480 - 0.35*max(0.0, ax - 0.07), Y)*(1.0 - arm)); vec3 pull = cTop*(0.93 + 0.13*cote)*(1.0 - 0.22*gr);
        float av = step(p.z, 0.0), hb = av > 0.5 ? 0.335 - 1.15*max(0.0, ax - 0.090) : 0.215 + 0.55*max(0.0, 0.085 - ax), dans = (1.0 - arm)*(1.0 - up(hb, Y)); vec3 toile = cLeg*(0.96 + 0.08*hs1(floor(p.xy*700.0 + p.z*500.0))*(1.0 - smoothstep(0.0006, 0.0016, fwidth(p.y))));
        toile = mix(toile, toile*0.55, max(ln(Y - hb + 0.012, 0.0014), max(ln(ax - 0.165 + 0.07*max(yL, 0.0), 0.0016)*step(0.0, yL), ln(p.x, 0.0014)*bx(-0.10, 0.06, Y)*av))*0.8);
        { vec2 q = vec2(p.x + 0.004, Y - 0.222); float po = av*bx(-0.062, 0.062, q.x)*bx(-0.048, 0.048, q.y); toile = mix(toile, cLeg*1.10, po); toile = mix(toile, cLeg*0.42, av*max(max(ln(abs(q.x) - 0.062, 0.0014)*bx(-0.050, 0.050, q.y), ln(abs(q.y) - 0.048, 0.0014)*bx(-0.064, 0.064, q.x)), ln(q.y - 0.026, 0.0012)*bx(-0.062, 0.062, q.x))); }
        toile = mix(toile, cLeg*0.80, (1.0 - up(1.0, length(vec2((ax - 0.095)/0.050, (yL - 0.43)/0.075))))*av);
        col = mix(pull, toile, dans); ro = mix(0.92, 0.62, dans); rim = mix(0.20, 0.12, dans);
        float br = bx(0.066, 0.098, ax + 0.10*max(0.0, Y - 0.40))*(1.0 - arm)*up(hb - 0.030, Y)*(1.0 - up(0.515, Y)); col = mix(col, cAcc, br); ro = mix(ro, 0.7, br); float bo = av*bx(0.070, 0.095, ax)*bx(hb - 0.036, hb - 0.010, Y); col = mix(col, vec3(0.62, 0.52, 0.30), bo); ro = mix(ro, 0.3, bo);
        float bt = up(0.522, yL)*(1.0 - arm); col = mix(col, cShoe*(1.0 + 0.5*bx(0.522, 0.540, yL)), bt); ro = mix(ro, 0.34, bt); }
      /* peau nue au-delà des manches et des jambes, au-dessus du col */
      float bare = max(max(up(uCut.x, t)*arm, up(uCut.y, yL)*(1.0 - arm)), up(0.545 + 0.06*step(1.5, uOpt.x) + 0.12*p.z, Y)*step(ax, 0.12)); col = mix(col, sk, bare); ro = mix(ro, 0.62, bare); rim = mix(rim, 0.1, bare); }
    else if(vZ < 1.5){ col = sk*mix(vec3(1.0), vec3(1.05, 0.9, 0.86), smoothstep(-0.09, -0.13, p.y)); ro = 0.6; rim = 0.1; if(uOpt.x > 1.5){ float mc = up(0.001, p.y); col = mix(col, uOpt.x > 2.5 ? cTop*0.72 : mix(cAcc, cTop, up(uEp < 0.18 ? 0.0479 : 0.0425, p.y)), mc); ro = mix(ro, 0.66, mc); } else if(uOpt.x > 0.5 && p.x < 0.0){ col = mix(col, vec3(0.05), bx(0.006, 0.03, p.y)); ro = mix(ro, 0.3, bx(0.006, 0.03, p.y)); } }
    else if(vZ < 2.5){ if(uCut.z > 0.5){ col = sk; ro = 0.65; } else { col = cShoe; float sole = 1.0 - up(-0.0575, p.y); col = mix(col, cShoe*0.6, max(ln(p.z + 0.085 + 0.6*(p.y + 0.05), 0.0012), ln(p.y + 0.040 - 0.10*(p.z + 0.03), 0.0012))*0.8); col = mix(col, cAcc, bx(-0.070, -0.052, p.z + 0.5*p.y)*up(-0.045, p.y)*min(uOpt.x, 1.0)*step(uOpt.x, 2.5)); col = mix(col, vec3(0.045), sole); ro = mix(uOpt.x > 2.5 ? 0.34 : 0.72, 0.9, sole); } rim = 0.1; }
    else if(vZ < 3.5){ float cheek = exp(-dot(vec2(ax - 0.045, p.y + 0.018), vec2(ax - 0.045, p.y + 0.018))*2200.0); col = sk + vec3(0.060, 0.006, 0.002)*cheek*(0.4 + sk.r); ro = 0.56; rim = 0.12;
      float jaw = -0.036 + 0.030*smoothstep(0.030, 0.066, ax) + 0.010*exp(-ax*ax/0.0004), beard = smoothstep(jaw + 0.004, jaw - 0.006, p.y)*smoothstep(-0.125, -0.10, p.y)*(1.0 - smoothstep(0.0, 0.02, p.z)); col = mix(col, mix(cHair*0.50, cHair, step(0.8, uCut.w)) + sk*0.12, beard*uCut.w*(0.70 + 0.45*hs1(floor(vec2(atan(p.x, -p.z)*90.0, p.y*1000.0)))));
      float fz = step(p.z, -0.06); vec3 c0 = col; { float aa = fwidth(p.y)*0.8 + 1e-5, ys = p.y + 0.0476 - 9.0*p.x*p.x - 0.03*p.x, wm = ax/0.0262;   /* lèvres fermées, un coin de la bouche un peu plus haut */
        float lip = (1.0 - smoothstep(0.0, aa*1.5, ys - 0.0042*(1.0 - wm*wm)))*(1.0 - smoothstep(0.0, aa*1.5, -ys - 0.0062*(1.0 - wm*wm)))*step(wm, 1.0); col = mix(col, sk*vec3(0.92, 0.62, 0.56), lip*0.70);
        col = mix(col, sk*vec3(0.30, 0.13, 0.11), (1.0 - smoothstep(0.0008, 0.0008 + aa*1.3, abs(ys)))*(1.0 - smoothstep(0.92, 1.04, wm)));
        col = mix(col, sk*0.66, 0.55*(1.0 - smoothstep(0.0010, 0.0040, length(vec2(ax - 0.0278, (p.y + 0.0410 - 0.03*p.x)*0.7)))));   /* coins de la bouche */
        /* œil en amande, arrondi en haut, souligné en bas par la joue qui remonte */
        vec2 c2 = vec2(ax - 0.0306, p.y - 0.0118); float ex = c2.x/0.0160, hi = 0.0064*pow(max(1.0 - ex*ex, 0.0), 0.60) - 0.0006*ex, lo = 0.0044*pow(max(1.0 - ex*ex, 0.0), 0.60) + 0.0003*ex; float ew = (1.0 - smoothstep(0.0, aa, c2.y - hi))*(1.0 - smoothstep(0.0, aa, -c2.y - lo))*step(abs(ex), 1.0);
        vec2 ir = c2 - vec2(-0.0006, 0.0010); float r = length(ir); vec3 eye = mix(vec3(0.90, 0.88, 0.85), cEye*0.35, 1.0 - smoothstep(0.0070, 0.0070 + aa, r)); eye = mix(eye, cEye*(0.8 + 0.5*smoothstep(0.003, -0.004, ir.y)), (1.0 - smoothstep(0.0052, 0.0067, r))*0.9); eye = mix(eye, vec3(0.008), 1.0 - smoothstep(0.0031, 0.0031 + aa, r)); eye *= 0.60 + 0.40*smoothstep(0.0066, 0.0020, c2.y); eye += 0.85*(1.0 - smoothstep(0.0011, 0.0011 + aa, length(vec2(p.x - sign(p.x)*0.0306, ir.y) - vec2(0.0020, 0.0020))));
        col = mix(col, eye, ew); ro = mix(ro, 0.18, ew); float lid = (1.0 - smoothstep(0.0010, 0.0010 + aa, abs(c2.y - hi - 0.0006)))*step(abs(ex), 1.04); col = mix(col, vec3(0.045, 0.028, 0.024), lid*0.85); col = mix(col, sk*0.70, (1.0 - smoothstep(0.0005, 0.0005 + aa*1.5, abs(c2.y - hi - 0.0030)))*step(abs(ex), 0.85)*0.45); col = mix(col, sk*0.72, (1.0 - smoothstep(0.0006, 0.0006 + aa*1.5, abs(-c2.y - lo - 0.0014)))*step(abs(ex), 0.9)*0.5);
        float by = p.y - 0.0300 - 0.10*(ax - 0.014) + 5.5*pow(max(ax - 0.034, 0.0), 1.5), bh = 0.0033 - 0.075*max(0.0, ax - 0.034), bw = (1.0 - smoothstep(bh, bh + aa*1.4, abs(by)))*smoothstep(0.0135, 0.0165, ax)*(1.0 - smoothstep(0.049, 0.053, ax)); col = mix(col, min(cHair*0.55, vec3(0.16, 0.11, 0.07)), bw*0.88);
        for(int i = 0; i < 2; i++){ float k = float(i)*2.0 - 1.0; col = mix(col, sk*0.74, (1.0 - smoothstep(0.0004, 0.0004 + aa*1.4, abs(c2.y + 0.0004 - k*0.0018 - k*0.35*(ax - 0.0475))))*smoothstep(0.0470, 0.0490, ax)*(1.0 - smoothstep(0.0540, 0.0575, ax))*0.5); } col = mix(c0, col, fz); } }
    else if(vZ < 4.5){ col = cHat; ro = 0.22; rim = 0.12; float edge = p.y - 0.022 + p.z*0.42; col = mix(col, vec3(0.05), 1.0 - up(0.012, edge)); col = mix(col, cAcc, bx(0.024, 0.036, edge)); col = mix(col, cAcc, bx(0.012, 0.019, ax)*up(0.036, edge)*step(p.y, 0.4));
      vec2 q = vec2((ax - 0.045)/0.0075, (p.z + 0.01)/0.026), q2 = vec2((ax - 0.045)/0.0065, (p.z - 0.052)/0.02); float ve = max(1.0 - up(1.0, dot(q, q)), 1.0 - up(1.0, dot(q2, q2)))*up(0.07, p.y); col = mix(col, vec3(0.03), ve); ro = mix(ro, 0.8, ve); }
    else if(vZ < 5.5){ float g = smoothstep(-0.012, 0.032, p.y); col = mix(vec3(0.02, 0.05, 0.075), vec3(0.05, 0.02, 0.03), g); ro = 0.08; me = 0.75; rim = 0.45; }
    else if(vZ < 6.5){ float s = hs1(floor(vec2(p.x*420.0 + 40.0*sin(p.z*25.0), 0.0))); float an = atan(p.x, p.z), st = 0.5 + 0.5*sin(an*46.0 + p.y*60.0 + 5.0*sin(p.y*22.0)); col = mix(cHair*(0.62 + 0.4*s), min(cHair*1.55 + 0.03, vec3(1.0)), st*smoothstep(0.05, -0.10, p.y)*0.65 + 0.12*st); ro = 0.66; rim = 0.18; }
    else if(vZ < 7.5){ col = vec3(0.04); ro = 0.7; } else tete(sk, col, ro, me, rim); }`;
const reglages = o => { const c = v => { const k = new THREE.Color(v); return {value: new THREE.Vector3(k.r, k.g, k.b)}; };   // couleurs converties en linéaire
  return {cTop: c(o.top), cLeg: c(o.leg), cAcc: c(o.acc || '#14a3c2'), cSkin: c(o.skin || '#d99a72'), cShoe: c(o.shoe || '#e3e6e9'), cHat: c(o.hat || '#f1f3f5'), cHair: c(o.hair || '#3a2a1f'), cEye: c(o.eye || '#6b4a2a'),
    uCut: {value: new THREE.Vector4(o.sleeve === undefined ? 9 : o.sleeve, o.short === undefined ? 9 : o.short, o.barefoot ? 1 : 0, o.beard || 0)}, uOpt: {value: new THREE.Vector4(o.look && o.look.corps ? 3 : o.suit === false ? 0 : o.helmet && o.shorts !== false ? 2 : 1, o.loose || 0, o.back === undefined ? -9 : o.back, o.band === false ? 0 : 1)}, uBack: {value: o.backTex || null}, uGold: {value: 0}, uEp: {value: o.look && o.look.sh || SHX},
    /* visage : crème solaire (0 rien, 1 nez, 2 joues blanc, 3 joues en couleur), taches de rousseur, joues moins roses, pointes de cheveux teintes ; place des narines */
    uFig: {value: new THREE.Vector4(...(o.fig || [1, 1, 0, 0]))}, uNar: {value: new THREE.Vector4(...(o.nar || [0.0100, -0.0390, -0.1020, 1]))}, cTip: c(o.tip || '#000000')}; };   // uGold : lumière du couchant (pages du site), 0 dans le jeu
export function skinMat(o){ const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.7}), U = m.userData.U = reglages(o);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec4 uCut, uOpt; attribute vec3 rp; attribute float zone; varying vec3 vRp; varying float vZ; varying vec3 vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRp = rp; vZ = zone; vRn = normal; if(uOpt.y > 0.0 && zone < 0.5){ float Y = rp.y - 0.92, ax = abs(rp.x), t = (ax - 0.186)*0.70711 - (Y - 0.45)*0.70711, lat = -(ax - 0.186)*0.70711 - (Y - 0.45)*0.70711; bool arm = t > 0.0 && Y > -0.05 && lat < 0.085; float k = arm ? 1.0 - smoothstep(uCut.x - 0.01, uCut.x + 0.012, t) : (1.0 - smoothstep(uCut.y - 0.01, uCut.y + 0.012, -Y))*(1.0 - smoothstep(0.42, 0.52, Y)); if(!arm && Y < 0.02) k *= 1.0 + 1.6*smoothstep(0.0, 0.35, -Y); transformed += normal*uOpt.y*k; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKIN_FN).replace('#include <map_fragment>', 'float pRo, pMe, pRim; vec3 pC; paint(pC, pRo, pMe, pRim); { float ao = clamp((vZ - floor(vZ + 0.25))*2.5, 0.0, 1.0); pC *= mix(vec3(0.42), vec3(1.0), ao*ao*(3.0 - 2.0*ao)); } diffuseColor.rgb = pC;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pMe;')
      /* relief du tissu : pente de fold(), estompée au loin pour ne pas scintiller */
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef RELIEF
        { vec3 px = dFdx(vRp), py = dFdy(vRp); float fa = 1.0 - smoothstep(0.003, 0.0065, max(length(px), length(py))); float h0 = 0.0; if(fa > 0.0 && vZ < 2.5) h0 = fold(vRp)*fa; float hx = dFdx(h0), hy = dFdy(h0); if(fa > 0.0){ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt)*normal - sign(dt)*(hx*r1 + hy*r2)); } }
        #endif`)
      /* ambiance chaude, lumière de face adoucie et contre-jour doré qui accroche les bords */
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if(uGold > 0.0){ vec3 wn = inverseTransformDirection(normal, viewMatrix), am = mix(vec3(0.50, 0.33, 0.30), vec3(1.05, 0.84, 0.74), 0.5 + 0.5*wn.y); reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb*am*0.80, uGold); reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.22, 0.96, 0.76), uGold); reflectedLight.indirectSpecular *= mix(vec3(1.0), vec3(1.0, 0.74, 0.60), uGold); reflectedLight.directSpecular *= mix(vec3(1.0), vec3(1.0, 0.85, 0.7), uGold);
          float e = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 1.7)*clamp(0.25 + dot(normal, vec3(-0.62, 0.42, -0.66)), 0.0, 1.0); totalEmissiveRadiance += vec3(1.0, 0.56, 0.26)*(0.40 + pC)*e*2.6*uGold; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); totalEmissiveRadiance += (pC*0.8 + 0.16)*fr*pRim; if(vZ > 2.75 && vZ < 3.5 || vZ > 0.75 && vZ < 1.5 || vZ > 7.75 && vZ < 8.5 || vZ > 15.75 && vZ < 17.75) totalEmissiveRadiance += pC*vec3(0.11, 0.045, 0.02); }'); };
  if(!LOW) m.defines.RELIEF = 1;   /* plis au pixel : pas sur téléphone, et seulement de près ailleurs */
  m.customProgramCacheKey = () => 'corps10' + (LOW ? 'l' : ''); return m; }

/* pose → os. H : la marionnette (repères et cinématique inverse dans dock.html) */
const liste = o => { const list = []; if(o.helmet) list.push('helmet', 'strap'); if(o.hairOn) list.push('hair'); if(o.mane) list.push('mane'); if(o.glasses) list.push('lens'); if(o.helmet && o.shorts !== false) list.push('wear'); return list; };
/* repos des os : seule la largeur d'épaules change d'un personnage à l'autre */
const epaules = o => o.look && o.look.sh || SHX, repos = o => { const inv = [], T = (x, y, z) => inv.push(new THREE.Matrix4().makeTranslation(-x, -y, -(z || 0)));
  T(0, PEL); T(0, HEADY); for(const s of [-1, 1]) for(const l of [0, UA, UA + FA]) T(s*(epaules(o) + D0[0]*l), SHY + D0[1]*l); for(const s of [-1, 1]) for(const l of [0, 0, TH, TH + SN]) T(s*HIPX, PEL - l); return inv; };
/* 🎲 changer de personnage sans refaire la marionnette : mêmes os, autre maillage, autres couleurs. pret : maillage déjà fabriqué ; etapes : sa fabrication en petits morceaux, à faire un par un au garage (un à-coup de moins en jeu) */
export const forme = o => geoFor(liste(o), o.look), pret = o => !!GEO[cleGeo(liste(o), o.look)];
/* chaque étape rend true tant qu'il lui reste du travail : la rappeler */
const tranches = o => { let g = null; return () => avecLook(o.look, () => { const k = tenueCle(); if(CACHE[k]) return false; g = g || netPas(...tenueForme()); const t = performance.now(); let r; do r = g.next(); while(!r.done && performance.now() - t < 9); if(r.done) CACHE[k] = r.value; return !r.done; }); };
export const etapes = o => pret(o) ? [] : [tranches(o), () => { avecLook(o.look, () => piece('tete' + (LK.nom || ''), teteParts)); }, () => { forme(o); }];
function changer(H, o){ H.sw = epaules(o); H.skin.geometry = forme(o); H.skin.skeleton.boneInverses = repos(o); const U = H.skin.material.userData.U, N = reglages(o); for(const k in N) if(k !== 'uGold') U[k].value = N[k].value; }
export function attachSkin(H, o){ H.sw = epaules(o); H.tenue = t => changer(H, t);
  const mk = () => { const b = new THREE.Object3D(); H.g.add(b); return b; }, aux = {}; for(const k of ['SL', 'FL', 'HL', 'SR', 'FR', 'HR', 'TL', 'TR']) aux[k] = mk();
  const bones = [H.torso, H.head, aux.SL, aux.FL, aux.HL, aux.SR, aux.FR, aux.HR, aux.TL, H.lL.a, H.lL.b, H.lL.e, aux.TR, H.lR.a, H.lR.b, H.lR.e];
  const mesh = new THREE.SkinnedMesh(forme(o), skinMat(o)); mesh.castShadow = true; mesh.receiveShadow = false; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.4); H.g.add(mesh); mesh.bind(new THREE.Skeleton(bones, repos(o)), new THREE.Matrix4()); H.skin = mesh;
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qi = new THREE.Quaternion(), d = new THREE.Vector3(), r = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), Y180 = new THREE.Quaternion(0, 1, 0, 0), RI = [-1, 1].map(s => new THREE.Quaternion().setFromRotationMatrix(R0(s)).invert());
  /* balancement sans torsion : l'épaule et la hanche ne se vrillent pas, quelle que soit la direction du coude ou du genou */
  const swing = (parent, rest, dir, out) => { qi.copy(parent).invert(); d.copy(dir).applyQuaternion(qi); return out.copy(parent).multiply(q2.setFromUnitVectors(rest, d)); }, w = new THREE.Vector3();
  H.pose2 = () => { [[H.aL, 'L', -1], [H.aR, 'R', 1]].forEach(([A, k, s], i) => { const S = aux['S' + k], F = aux['F' + k], Q = aux['H' + k]; r.set(s*D0[0], D0[1], 0);
      S.position.copy(A.a.position); w.copy(DOWN).applyQuaternion(A.a.quaternion); swing(H.torso.quaternion, r, w, S.quaternion); F.position.copy(S.position).addScaledVector(w, UA);
      q.copy(A.a.quaternion).multiply(A.b.quaternion); w.copy(DOWN).applyQuaternion(q); swing(S.quaternion, r, w, F.quaternion); Q.position.copy(F.position).addScaledVector(w, FA);
      /* main : pouce à l'opposé du coude, torsion du poignet limitée à 75° */
      q.multiply(Y180).multiply(RI[i]); qi.copy(F.quaternion).invert().multiply(q); const tw = 2*Math.atan2(qi.x*r.x + qi.y*r.y, qi.w), t2 = Math.max(-1.3, Math.min(1.3, tw > Math.PI ? tw - 2*Math.PI : tw < -Math.PI ? tw + 2*Math.PI : tw)); Q.quaternion.copy(F.quaternion).multiply(q2.setFromAxisAngle(r, t2));
      /* prise : p.gL / p.gR = orientation voulue de la main (identité = doigts vers le bas, pouce devant, paume vers le corps), dosée par p.gk */
      if(H.p.gk > 0 && H.p['g' + k]) Q.quaternion.slerp(q2.copy(H.p['g' + k]).multiply(RI[i]), H.p.gk); });
    [[H.lL, 'TL'], [H.lR, 'TR']].forEach(([L, k]) => { const S = aux[k]; S.position.copy(L.a.position); w.copy(DOWN).applyQuaternion(L.a.quaternion); swing(H.torso.quaternion, DOWN, w, S.quaternion); }); };
  return mesh; }

/* ---------- 🐬 le dauphin : corps lofté, bec et melon, ailerons profilés, robe à trois tons ; ondulation et cambrure dans le shader ---------- */
export function dolphinGeo(){ const P = [], ID = [];
  const S = curve([[-1.29, 0.014, 0.012, -0.052], [-1.278, 0.034, 0.026, -0.052], [-1.24, 0.046, 0.036, -0.049], [-1.17, 0.057, 0.048, -0.044], [-1.10, 0.076, 0.067, -0.032], [-1.055, 0.103, 0.100, -0.006], [-1.0, 0.132, 0.140, 0.010], [-0.9, 0.165, 0.178, 0.012], [-0.7, 0.203, 0.216, 0.004], [-0.4, 0.235, 0.248, 0.0], [-0.05, 0.234, 0.250, 0.002], [0.3, 0.190, 0.212, 0.012], [0.6, 0.128, 0.156, 0.020], [0.85, 0.074, 0.106, 0.022], [1.05, 0.036, 0.066, 0.016], [1.2, 0.024, 0.036, 0.010], [1.27, 0.012, 0.014, 0.008]]);
  const zs = [-1.29, -1.282, -1.268, -1.245, -1.21, -1.165, -1.125, -1.095, -1.07, -1.045, -1.015, -0.97, -0.91, -0.83, -0.73, -0.6, -0.45, -0.28, -0.1, 0.08, 0.25, 0.41, 0.56, 0.7, 0.83, 0.95, 1.06, 1.16, 1.24, 1.27], M = 20;
  zs.forEach((z, i) => { const a = S(z, 1), b = S(z, 2), c = S(z, 3); for(let k = 0; k < M; k++){ const t = 2*Math.PI*k/M; P.push(a*Math.sin(t), c + b*Math.cos(t), z); if(i){ const u = (i - 1)*M + k, v = (i - 1)*M + (k + 1) % M; ID.push(u, v, u + M, v, v + M, u + M); } } });
  /* aileron : profil d'aile mince ; f(s) → [bord d'attaque, corde, épaisseur], pt(s, c, e) → position */
  const fin = (n, m, f, pt) => { const b0 = P.length/3, w = 2*m; for(let i = 0; i <= n; i++){ const s = i/n, [le, ch, th] = f(s); for(let k = 0; k < w; k++){ const a = Math.PI*2*k/w, u = 0.5 - 0.5*Math.cos(a), e = Math.sign(Math.sin(a))*th*2.6*Math.sqrt(Math.max(u, 0))*(1 - u); const q = pt(s, le + ch*u, e); P.push(q[0], q[1], q[2]); } if(i) for(let k = 0; k < w; k++){ const u = b0 + (i - 1)*w + k, v = b0 + (i - 1)*w + (k + 1) % w; ID.push(u, u + w, v, v, u + w, v + w); } } };
  fin(8, 6, s => [0.36*Math.pow(s, 0.8), 0.40*(1 - s)*(1 - 0.35*s) + 0.012, 0.030*(1 - s) + 0.004], (s, c, e) => [e, 0.215 + 0.30*s, -0.13 + c]);                                      // dorsale en faucille
  for(const x of [-1, 1]){ fin(6, 5, s => [0.30*Math.pow(s, 1.1), 0.19*(1 - s)*(1 - 0.2*s) + 0.012, 0.024*(1 - s) + 0.004], (s, c, e) => [x*(0.15 + 0.27*s), -0.105 - 0.20*s + e*0.8, -0.66 + c]);   // pectorales
    fin(7, 5, s => [0.23*Math.pow(s, 1.25), 0.20*(1 - s)*(1 - 0.1*s) + 0.05*s*(1 - s) + 0.012, 0.020*(1 - s) + 0.004], (s, c, e) => [x*0.36*s, 0.012 + e, 1.09 + c]); }                        // caudale
  const g = new THREE.BufferGeometry(), F = new Float32Array(P.length/3).fill(1, zs.length*M); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('fin', new THREE.BufferAttribute(F, 1)); g.setIndex(ID); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); return g; }
export function dolphinMat(){ const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.24, side: THREE.DoubleSide}), U = m.userData.U = {uSw: {value: new THREE.Vector3()}};   // uSw : phase, amplitude de nage, cambrure
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec3 uSw; attribute float fin; varying float vF; varying vec3 vRp;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; vRp = position; vF = fin; { float q = max(position.z + 0.35, 0.0); transformed.y += uSw.y*q*q*sin(uSw.x - 1.5*position.z) - uSw.z*position.z*position.z; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; varying float vF;').replace('#include <map_fragment>', `{ vec3 p = vRp; float ax = abs(p.x), w = 0.035*sin(p.z*4.0 + 0.6);
      float cape = smoothstep(-0.03, 0.05, p.y - 0.075 - w + 0.16*smoothstep(0.1, 0.9, p.z)), bel = 1.0 - smoothstep(-0.035, 0.035, p.y + 0.085 + 0.5*w + 0.09*smoothstep(0.2, 0.9, p.z));
      vec3 c = mix(vec3(0.15, 0.205, 0.26), vec3(0.03, 0.047, 0.07), cape); c = mix(c, vec3(0.62, 0.65, 0.66), bel*(1.0 - smoothstep(0.75, 1.0, p.z))); c = mix(c, vec3(0.036, 0.054, 0.078), smoothstep(0.4, 0.6, vF));
      float fw = fwidth(p.y) + 1e-4; if(p.z < -0.98){ float my = p.y + 0.056 - 0.045*smoothstep(-1.16, -0.98, p.z); c = mix(c, vec3(0.03, 0.04, 0.05), (1.0 - smoothstep(0.002, 0.002 + fw, abs(my)))*step(p.z, -0.985)*0.85); }
      vec2 e = vec2(p.z + 0.925, p.y - 0.028); float r = length(e*vec2(0.8, 1.0)); if(ax > 0.05){ c = mix(c, vec3(0.045, 0.06, 0.08), (1.0 - smoothstep(0.02, 0.045, r))*0.8); c = mix(c, vec3(0.004), 1.0 - smoothstep(0.0125, 0.0165, r)); c += 0.9*(1.0 - smoothstep(0.003, 0.006, length(e - vec2(-0.005, 0.006)))); }
      diffuseColor.rgb = c; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.32, 0.42, 0.5)*0.35*pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);'); };
  m.customProgramCacheKey = () => 'dauphin3'; return m; }

/* ---------- 🌊 texture d'eau générée au chargement, répétable : R, G = pente du clapot · B = dentelle d'écume · A = bruit doux (risées, plaques, nuages) ---------- */
export function waterTex(size, aniso){ const N = size, D = new Uint8Array(N*N*4), SIN = new Float32Array(N); for(let i = 0; i < N; i++) SIN[i] = Math.sin(2*Math.PI*i/N);
  let sd = 77; const r = () => (sd = (sd*16807) % 2147483647)/2147483647, m = N - 1, sx = new Float32Array(N*N), sy = new Float32Array(N*N);
  /* clapot : 64 vaguelettes, directions groupées autour du vent (axe x de la texture), crêtes un peu pincées */
  for(let w = 0; w < 64; w++){ const k = 2.5*Math.pow(N/11, Math.pow(r(), 0.85)), a = (r() + r() + r() - 1.5)*1.15, i = Math.round(k*Math.cos(a)), j = Math.round(k*Math.sin(a)); if(!i && !j) continue; const kk = Math.hypot(i, j), amp = Math.pow(kk, -0.16), ph = Math.floor(r()*N), ax = amp*i/kk, ay = amp*j/kk;
    for(let y = 0; y < N; y++){ let q = (j*y + ph) & m; const o = y*N; for(let x = 0; x < N; x++){ const v = SIN[q]; sx[o + x] += ax*v; sy[o + x] += ay*v; q = (q + i) & m; } } }
  let mx = 0; for(let i = 0; i < N*N; i++) mx = Math.max(mx, Math.abs(sx[i]), Math.abs(sy[i]));
  /* bruit de valeur et cellules, repliés sur les bords */
  const lat = n => { const T = new Float32Array(n*n); for(let i = 0; i < n*n; i++) T[i] = r(); return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a*a*(3 - 2*a); b = b*b*(3 - 2*b); const g = (p, q) => T[(p % n) + n*(q % n)]; return (g(i, j)*(1 - a) + g(i + 1, j)*a)*(1 - b) + (g(i, j + 1)*(1 - a) + g(i + 1, j + 1)*a)*b; }; };
  const cell = n => { const X = new Float32Array(n*n), Y = new Float32Array(n*n); for(let i = 0; i < n*n; i++){ X[i] = 0.1 + 0.8*r(); Y[i] = 0.1 + 0.8*r(); } return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9; for(let q = -1; q < 2; q++) for(let p = -1; p < 2; p++){ const c = ((i + p + n) % n) + n*((j + q + n) % n), dx = i + p + X[c] - u, dy = j + q + Y[c] - v, d = dx*dx + dy*dy; if(d < d1){ d2 = d1; d1 = d; } else if(d < d2) d2 = d; } return Math.sqrt(d2) - Math.sqrt(d1); }; };
  const n1 = lat(4), n2 = lat(9), n3 = lat(19), n4 = lat(41), c1 = cell(9), c2 = cell(23);
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const o = y*N + x, u = x/N, v = y/N, wx = u + 0.02*(n2(u, v) - 0.5), wy = v + 0.02*(n3(u, v) - 0.5), A = 0.48*n1(u, v) + 0.27*n2(u, v) + 0.16*n3(u, v) + 0.09*n4(u, v), e1 = 1 - Math.min(1, c1((wx + 1) % 1, (wy + 1) % 1)/0.42), e2 = 1 - Math.min(1, c2((wx + 1) % 1, (wy + 1) % 1)/0.5);
    D[4*o] = 127.5 + 127*sx[o]/mx; D[4*o + 1] = 127.5 + 127*sy[o]/mx; D[4*o + 2] = 255*Math.min(1, 0.55*Math.pow(e1, 1.4) + 0.42*Math.pow(e2, 1.3) + 0.22*n4(u, v)); D[4*o + 3] = 255*Math.max(0, Math.min(1, (A - 0.5)*1.9 + 0.5)); }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; }

/* ---------- 👩 trois rideuses, même atelier que le rider : tenue (couleurs) et look (formes) ---------- */
export const LOOKS = {
  /* Lou : rousse, tresses qui sautillent, grand sourire, taches de rousseur */
  lou: {top: '#d9512c', leg: '#27405f', acc: '#ffd27a', skin: '#e8a581', shoe: '#2b3a52', hat: '#fff1d8', hair: '#a8481f', eye: '#4f8f5a', fig: [1, 1.7, 0, 0], nar: [0.0070, -0.0225, -0.0985, 0.60],
    look: {nom: 'lou', fem: 1, sh: 0.166, ey: [0.0318, 0.0195, -0.0590], er: 0.0286, bo: [0.0015, 0.0300, [-0.0450, 0.0030, 0.0095, 0.0225]], face: {j: 1.06, m: 0.84, c: [0.82, 0.0840], p: 1.14, n: [[0.020, -0.068, -0.003, -0.0880, 0.0056, 0.0088], [-0.0085, -0.0985, 0.0130, 0.0122, 0.0140], [0.0098, -0.0140, -0.0900, 0.0062, 0.0058, 0.0095]]},
      hi: [0.74, 0.05, 0.03], lo: -0.78, cils: [[0.66, 0.8], [0.93, 1.0], [1.18, 1.1]], sc: [0.0036, 0.0510, 0.0085, 0.0010, 0.0035], lev: [0.0026, 0.0038], coiffe: 'tresses'}},
  /* Inès : boucles brunes qui débordent du casque, éclat de rire, stick solaire sur les joues */
  ines: {top: '#0b7f7c', leg: '#1c3550', acc: '#ffc233', skin: '#8e5a3a', shoe: '#1b2f45', hat: '#ffc233', hair: '#3c2015', eye: '#6a3d1a', fig: [2, 0, 0.55, 0], nar: [0.0095, -0.0280, -0.0975, 0.72],
    look: {nom: 'ines', fem: 1, sh: 0.166, ey: [0.0320, 0.0195, -0.0592], er: 0.0280, bo: [0.0000, 0.0335, [-0.0425, 0.0010, 0.0090, 0.0300]], face: {j: 1.08, m: 0.92, c: [0.90, 0.0885], p: 1.22, n: [[0.018, -0.068, -0.006, -0.0855, 0.0062, 0.0098], [-0.0135, -0.0945, 0.0160, 0.0126, 0.0145], [0.0132, -0.0180, -0.0865, 0.0080, 0.0068, 0.0108]]},
      hi: [0.62, -0.03, 0.0], lo: -0.60, cils: [[0.60, 0.75], [0.88, 1.0], [1.14, 1.1]], sc: [0.0046, 0.0500, 0.0090, 0.0015, 0.0030], lev: [0.0032, 0.0050], coiffe: 'boucles'}},
  /* Maya : queue-de-cheval noire aux pointes turquoise, regard tranquille, sourire en coin */
  maya: {top: '#5b46c4', leg: '#232a3d', acc: '#ff8f6b', skin: '#d9a077', shoe: '#2a2f45', hat: '#23283a', hair: '#1d1a22', eye: '#3d2a1c', fig: [3, 0, 0.35, 1], tip: '#19b6c4', nar: [0.0072, -0.0275, -0.0980, 0.60],
    look: {nom: 'maya', fem: 1, sh: 0.166, ey: [0.0316, 0.0190, -0.0595], er: 0.0274, bo: [0.0035, 0.0265, [-0.0490, 0.0050, 0.0075, 0.0135]], face: {j: 1.03, m: 0.80, c: [0.78, 0.0885], p: 1.08, n: [[0.022, -0.068, -0.006, -0.0895, 0.0055, 0.0086], [-0.0130, -0.0985, 0.0124, 0.0120, 0.0138], [0.0096, -0.0185, -0.0895, 0.0060, 0.0060, 0.0098]]},
      hi: [0.42, 0.12, 0.02], lo: -0.66, cils: [[0.72, 0.8], [1.00, 1.05], [1.24, 1.2]], sc: [0.0038, 0.0485, 0.0065, 0.0045, 0.0060], lev: [0.0030, 0.0042], coiffe: 'queue'}}};
/* ---------- 🎣 le pêcheur, même atelier ---------- grand-père bien en chair : joues rouges, gros nez, barbe blanche, bob rouge, pull bleu, salopette grise, bottes vertes (mêmes couleurs qu'avant) */
export const PECHEUR = {helmet: true, top: '#1f4fc4', leg: '#8b9099', acc: '#e8b04a', skin: '#dd9a78', shoe: '#1c5a36', hat: '#cf2a22', hair: '#e6e1d6', eye: '#4f86b0', beard: 0, fig: [0, 0, 0, 0], nar: [0.0125, -0.0410, -0.1010, 1.0],
  look: {nom: 'pecheur', corps: {large: 1.10, bras: 1.20, jambes: 1.20, v: [0.120, 0.062, 0.186, 0.200, 0.172]}, er: 0.0238, bo: [0.0010, 0.0290, [-0.0520, 0.0030, 0.0090, 0.0190]], face: {j: 1.24, m: 1.26, c: [1.30, 0.0980], p: 1.34, n: [[0.024, -0.070, -0.008, -0.0925, 0.0080, 0.0135], [-0.0170, -0.1060, 0.0245, 0.0215, 0.0215], [0.0190, -0.0255, -0.0905, 0.0104, 0.0098, 0.0148]]},
    hi: [0.44, 0.16, 0.02], lo: -0.56, sc: [0.0082, 0.0480, 0.0075, -0.0040, 0.0030], coiffe: 'bob'}};
