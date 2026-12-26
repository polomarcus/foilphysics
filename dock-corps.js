/* Le Dock : corps des personnages et des dauphins, tout en code (rien à télécharger).
   Personnage : une seule peau continue, sculptée par une fonction de distance puis maillée au chargement, animée par un squelette.
   Un personnage = 1 appel de dessin (avant : une quarantaine de petites pièces). Les vêtements sont peints dans le shader, à partir de la position au repos. */
import * as THREE from 'three';

/* ---------- maillage d'une forme donnée par f(x, y, z) < 0 à l'intérieur (surface nets), par blocs : on ne calcule que près de la surface ---------- */
export function netMesh(f, lo, hi, h){
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i])/h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx*ny*nz), B = 5, R = B*h*0.87 + h;
  for(let bz = 0; bz < nz; bz += B) for(let by = 0; by < ny; by += B) for(let bx = 0; bx < nx; bx += B){
    const c = f(lo[0] + (bx + (B - 1)/2)*h, lo[1] + (by + (B - 1)/2)*h, lo[2] + (bz + (B - 1)/2)*h), skip = Math.abs(c) > R*1.5;
    for(let k = bz; k < Math.min(nz, bz + B); k++) for(let j = by; j < Math.min(ny, by + B); j++) for(let i = bx; i < Math.min(nx, bx + B); i++) V[i + nx*(j + ny*k)] = skip ? c : f(lo[0] + i*h, lo[1] + j*h, lo[2] + k*h); }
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
  for(let i = 0; i < N; i++){ let x = pos[3*i], y = pos[3*i + 1], z = pos[3*i + 2], gx, gy, gz, l;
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
const PEL = 0.92, SHX = 0.186, SHY = PEL + 0.45, HIPX = 0.095, UA = 0.27, FA = 0.25, TH = 0.43, SN = 0.42, D0 = [Math.SQRT1_2, -Math.SQRT1_2, 0], HEADY = PEL + 0.63;
const TORSO = curve([[-0.13, 0.07, 0.05, 0.0], [-0.08, 0.124, 0.09, 0.006], [-0.02, 0.146, 0.1, 0.006], [0.05, 0.142, 0.096, 0.004], [0.15, 0.132, 0.088, 0.0], [0.25, 0.144, 0.096, -0.004], [0.35, 0.163, 0.106, -0.004], [0.42, 0.162, 0.097, 0.002], [0.47, 0.122, 0.078, 0.008], [0.505, 0.07, 0.06, 0.012], [0.54, 0.051, 0.053, 0.012], [0.62, 0.047, 0.05, 0.008]]);
const ARM = curve([[0, 0.044], [0.06, 0.05], [0.13, 0.0485], [0.2, 0.045], [0.27, 0.0395], [0.33, 0.0425], [0.39, 0.0395], [0.46, 0.032], [0.52, 0.0285]]);
const LEG = curve([[0, 0.09, 0], [0.1, 0.09, -0.004], [0.2, 0.083, -0.01], [0.32, 0.067, -0.008], [0.43, 0.056, -0.004], [0.5, 0.055, 0.006], [0.56, 0.0575, 0.013], [0.66, 0.05, 0.01], [0.76, 0.039, 0.003], [0.85, 0.036, 0]]);
function sdBody(x, y, z){ const ax = Math.abs(x), Y = y - PEL, yc = Math.max(-0.13, Math.min(0.62, Y));
  const a = TORSO(yc, 1), b = TORSO(yc, 2), cz = TORSO(yc, 3), q = Math.hypot(ax/a, (z - cz)/b); let d = (q - 1)*Math.min(a, b); if(Y !== yc) d = Math.hypot(Math.max(d, 0), Y - yc);
  d = smin(d, ell(ax - 0.074, Y - 0.375, z + 0.074, 0.078, 0.055, 0.036), 0.05);            // pectoraux
  d = smin(d, ell(ax - 0.088, Y - 0.36, z - 0.07, 0.06, 0.085, 0.034), 0.05);               // omoplates
  d = smin(d, ell(ax - 0.066, Y + 0.05, z - 0.038, 0.076, 0.076, 0.06), 0.05);             // fessiers
  d = smin(d, cap(ax, Y, z, 0.035, 0.505, 0.016, 0.175, 0.445, 0.006, 0.03, 0.042), 0.05);   // trapèzes
  { const px = ax - SHX, py = y - SHY, t = Math.max(0, Math.min(UA + FA, px*D0[0] + py*D0[1])), r = ARM(t, 1); let da = Math.hypot(px - D0[0]*t, py - D0[1]*t, z) - r;
    da = smin(da, ell(px + 0.006, py + 0.022, z, 0.056, 0.062, 0.058), 0.045); d = smin(d, da, 0.05); }
  { const t = Math.max(0, Math.min(TH + SN, -Y)), r = LEG(t, 1), cz2 = LEG(t, 2), dl = Math.hypot(ax - HIPX, -Y - t, z - cz2) - r; d = smin(d, dl, 0.045); }
  return d; }
/* tête (repère de la tête) : crâne, mâchoire, nez, arcades, lèvres, oreilles, cou */
function sdSkull(x, y, z){ const ax = Math.abs(x); let d = ell(x, y - 0.022, z - 0.012, 0.077, 0.087, 0.094);
  d = smin(d, ell(x, y + 0.040, z + 0.026, 0.0565, 0.060, 0.060), 0.042); d = smin(d, ell(x, y + 0.081, z + 0.057, 0.027, 0.017, 0.022), 0.028); d = smin(d, ell(ax - 0.043, y + 0.060, z + 0.004, 0.016, 0.022, 0.026), 0.030); return smin(d, ell(ax - 0.044, y + 0.013, z + 0.054, 0.019, 0.013, 0.020), 0.034); }
function sdHead(x, y, z){ const ax = Math.abs(x); let d = sdSkull(x, y, z);
  d = smin(d, cap(ax, y, z, 0.010, 0.0285, -0.0815, 0.046, 0.0315, -0.0645, 0.0112, 0.0095), 0.018); d = smax(d, -ell(ax - 0.031, y - 0.010, z + 0.1005, 0.020, 0.0125, 0.0180), 0.012);
  d = smin(d, cap(x, y, z, 0, 0.020, -0.084, 0, -0.014, -0.1025, 0.0062, 0.0092), 0.012); d = smin(d, ell(ax - 0.0105, y + 0.02, z + 0.094, 0.0075, 0.0065, 0.009), 0.008);
  { const ys = y - 4*x*x - 0.05*x, zs = z - 8*x*x; d = smin(d, ell(x, ys + 0.0418, zs + 0.0835, 0.0235, 0.0040, 0.0080), 0.006); d = smin(d, ell(x, ys + 0.0510, zs + 0.0825, 0.0200, 0.0052, 0.0085), 0.006); }
  d = smin(d, ell(ax - 0.078, y + 0.002, z - 0.012, 0.0085, 0.029, 0.018), 0.01);
  return smin(d, cap(x, y, z, 0, -0.045, 0.024, 0, -0.145, 0.014, 0.044, 0.044), 0.022); }
/* casque de watersport : coque lisse coupée par un plan incliné (front et nuque), bord arrondi, petite visière */
function sdHelmet(x, y, z){ const o = ell(x, y - 0.03, z - 0.012, 0.099, 0.098, 0.115), cut = -(y - 0.022 + z*0.42 + 0.016*stp(0.05, 0.09, Math.abs(x))), v = ell(x, y - 0.062, z + 0.108, 0.07, 0.0075, 0.022); return smax(smin(o, v, 0.014), cut, 0.012); }
/* lunettes enveloppantes : le visage, gonflé de 6 mm, limité à un bandeau */
function sdLens(x, y, z){ const ax = Math.abs(x), hh = 0.0175 - 0.007*stp(0.02, 0.075, ax) - 0.006*Math.exp(-ax*ax/0.00016)*(y < 0.01 ? 1 : 0); return smax(smin(sdSkull(x, y, z) - 0.0085, ell(x, y - 0.01, z + 0.075, 0.066, 0.05, 0.03), 0.02), Math.max(Math.abs(y - 0.0115 - 0.05*Math.max(0, z + 0.05)) - hh, z + 0.002), 0.006); }
/* cheveux : le crâne gonflé, mèches, ligne d'implantation */
function sdHair(x, y, z){ const w = 0.0035*Math.sin(x*95 + 3*Math.sin(z*30)) + 0.003*Math.sin(z*70 + x*40), d = ell(x, y - 0.03, z - 0.014, 0.086, 0.092, 0.103) - w, line = -(y - 0.040 + 0.75*Math.max(-0.075, Math.min(0.06, z + 0.0)) - 0.01*Math.sin(x*60)*(z < -0.04 ? 1 : 0)); return smax(d, line, 0.014); }
function sdMane(x, y, z){ const th = Math.atan2(x, z), w = 0.0050*Math.sin(th*13 + y*34) + 0.0032*Math.sin(th*29 - y*21), low = Math.max(0, -y - 0.02);
  const d = ell(x, y + 0.040, z - 0.030, 0.090 + 0.10*low, 0.128, 0.082 + 0.12*low) - w; return smax(smax(d, -(z - 0.012 - 0.10*low + 0.35*Math.max(0, 0.02 - Math.abs(y + 0.03))), 0.012), -(y + 0.128 + 0.014*Math.sin(th*8 + 1) + 0.008*Math.sin(th*19)), 0.010); }
/* main droite au repos (poignet à l'origine, doigts vers −y, pouce vers −z, paume vers −x) : doigts à demi repliés */
function sdHand(x, y, z){ let d = cap(x, y, z, 0, 0.03, 0, 0, -0.012, 0, 0.024, 0.0235); d = smin(d, ell(x - 0.002, y + 0.05, z, 0.0155, 0.044, 0.037), 0.02);
  for(let i = 0; i < 4; i++){ const zz = -0.0255 + 0.0168*i, l = [0.031, 0.035, 0.033, 0.026][i], y0 = -0.082 + (i === 3 ? 0.007 : 0), r = i === 3 ? 0.0074 : 0.0084, y1 = y0 - l; d = smin(d, Math.min(cap(x, y, z, 0.002, y0, zz, -0.007, y1, zz*1.06, r, r*0.94), cap(x, y, z, -0.007, y1, zz*1.06, -0.024, y1 - l*0.62, zz*1.04, r*0.94, r*0.8)), 0.007); }
  d = smin(d, cap(x, y, z, -0.004, -0.028, -0.024, -0.012, -0.062, -0.047, 0.0135, 0.0098), 0.014); return smin(d, cap(x, y, z, -0.012, -0.062, -0.047, -0.02, -0.088, -0.045, 0.0096, 0.008), 0.004); }
/* chausson (cheville à l'origine, orteils vers −z, semelle à y = −0,071) */
function sdFoot(x, y, z){ let d = cap(x, y, z, 0, 0.075, 0.004, 0, -0.012, 0.004, 0.0425, 0.041); d = smin(d, ell(x, y + 0.042, z - 0.03, 0.036, 0.034, 0.04), 0.03);
  d = smin(d, cap(x, y, z, 0, -0.022, -0.015, 0.003, -0.05, -0.105, 0.036, 0.026), 0.03); d = smin(d, ell(x - 0.002, y + 0.052, z + 0.118, 0.047, 0.024, 0.06), 0.03); return smax(d, -(y + 0.071), 0.012); }

/* ---------- maillages (calculés une fois), un numéro de matière par pièce ---------- */
const Z = {suit: 0, hand: 1, foot: 2, head: 3, helmet: 4, lens: 5, hair: 6, mane: 6, strap: 7}, CACHE = {};
let LOW = false; export const setLow = b => { LOW = b; };
const piece = (k, mk) => CACHE[k] || (CACHE[k] = mk());
function parts(){ const q = LOW ? 1.3 : 1; return {
  suit: () => piece('suit', () => netMesh(sdBody, [-0.66, 0.03, -0.17], [0.66, 1.58, 0.19], 0.0195*q)),
  hand: () => piece('hand', () => netMesh(sdHand, [-0.05, -0.16, -0.075], [0.04, 0.04, 0.05], 0.0072*q)),
  foot: () => piece('foot', () => netMesh(sdFoot, [-0.07, -0.09, -0.2], [0.07, 0.095, 0.085], 0.0125*q)),
  head: () => piece('head', () => netMesh(sdHead, [-0.11, -0.16, -0.135], [0.11, 0.125, 0.125], 0.0095*q)),
  helmet: () => piece('helmet', () => netMesh(sdHelmet, [-0.125, -0.07, -0.15], [0.125, 0.15, 0.15], 0.0095*q)),
  lens: () => piece('lens', () => netMesh(sdLens, [-0.11, -0.03, -0.14], [0.11, 0.05, 0.02], 0.0078*q)),
  hair: () => piece('hair', () => netMesh(sdHair, [-0.115, -0.07, -0.13], [0.115, 0.15, 0.14], 0.0125*q)),
  mane: () => piece('mane', () => netMesh(sdMane, [-0.125, -0.165, -0.03], [0.125, 0.07, 0.14], 0.0095*q)),
  strap: () => piece('strap', () => netMesh((x, y, z) => smax(smax(Math.abs((z + 0.004)*0.957 - (y - 0.012)*0.29) - 0.0062, sdSkull(x, y, z) - 0.0042, 0.002), y - 0.02, 0.002), [-0.1, -0.12, -0.07], [0.1, 0.03, 0.03], 0.0042)) }; }

/* os : 0 buste, 1 tête, puis par bras (épaule sans torsion, avant-bras sans torsion, main), par jambe (hanche sans torsion, cuisse, tibia, pied) */
const BONES = 16, B_ARM = s => s < 0 ? 2 : 5, B_LEG = s => s < 0 ? 8 : 12;
const R0 = s => new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.SQRT1_2, s*Math.SQRT1_2, 0), new THREE.Vector3(-s*Math.SQRT1_2, Math.SQRT1_2, 0), new THREE.Vector3(0, 0, 1));   // main au repos dans l'axe du bras écarté
function buildGeo(list){ const P = [], N = [], RP = [], ZN = [], SI = [], SW = [], ID = [], v = new THREE.Vector3(), n = new THREE.Vector3(); let base = 0; const G = parts();
  const add = (m, zone, mat, mirror, weight) => { const c = m.pos.length/3; for(let i = 0; i < c; i++){ const x = m.pos[3*i], y = m.pos[3*i + 1], z = m.pos[3*i + 2]; v.set(mirror ? -x : x, y, z); n.set(mirror ? -m.nor[3*i] : m.nor[3*i], m.nor[3*i + 1], m.nor[3*i + 2]); RP.push(v.x, y, z);
      const w = weight(x, y, z).filter(q => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, q) => a + q[1], 0); for(let k = 0; k < 4; k++){ SI.push(w[k] ? w[k][0] : 0); SW.push(w[k] ? w[k][1]/s : 0); }
      if(mat){ v.applyMatrix4(mat); n.transformDirection(mat); } P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); ZN.push(zone); }
    for(let i = 0; i < m.idx.length; i += 3) mirror ? ID.push(base + m.idx[i], base + m.idx[i + 2], base + m.idx[i + 1]) : ID.push(base + m.idx[i], base + m.idx[i + 1], base + m.idx[i + 2]); base += c; };
  add(G.suit(), Z.suit, null, false, (x, y, z) => { const s = x < 0 ? -1 : 1, ax = Math.abs(x), Y = y - PEL, w = [];
    const px = ax - SHX, py = y - SHY, t = px*D0[0] + py*D0[1], lat = px*D0[1] - py*D0[0];   // t : le long du bras · lat > 0 : dessous (aisselle)
    const arm = Y > -0.05 ? stp(-0.055, 0.075, t)*(1 - stp(0.05, 0.1, lat)) : 0, A = B_ARM(s), L = B_LEG(s);
    const el = stp(UA - 0.045, UA + 0.045, t), hw = 0.85*stp(UA + 0.08, UA + FA, t); w.push([A, arm*(1 - el)], [A + 1, arm*el*(1 - hw)], [A + 2, arm*el*hw]);
    const leg = (1 - arm)*stp(0.035, -0.115, Y)*stp(-0.012, 0.03, ax + Math.max(0, -Y - 0.09)), tw = stp(0.02, 0.32, -Y), kn = stp(TH - 0.055, TH + 0.05, -Y); w.push([L, leg*(1 - kn)*(1 - tw)], [L + 1, leg*(1 - kn)*tw], [L + 2, leg*kn]);
    const hd = 0.5*stp(0.52, 0.62, Y)*(1 - arm); w.push([1, hd], [0, Math.max(0, 1 - arm - leg - hd)]); return w; });
  for(const s of [-1, 1]){ add(G.hand(), Z.hand, new THREE.Matrix4().makeTranslation(s*(SHX + D0[0]*(UA + FA)), SHY + D0[1]*(UA + FA), 0).multiply(R0(s)).scale(new THREE.Vector3(0.94, 0.94, 0.94)), s < 0, () => [[B_ARM(s) + 2, 1]]);
    add(G.foot(), Z.foot, new THREE.Matrix4().makeTranslation(s*HIPX, PEL - TH - SN, 0), s < 0, (x, y) => { const k = 0.8*stp(-0.01, 0.07, y); return [[B_LEG(s) + 3, 1 - k], [B_LEG(s) + 2, k]]; }); }
  const HM = new THREE.Matrix4().makeTranslation(0, HEADY, 0); add(G.head(), Z.head, HM, false, (x, y) => { const k = stp(-0.075, -0.125, y); return [[1, 1 - k], [0, k]]; });
  for(const k of list) add(G[k](), Z[k], HM, false, (x, y) => { const c = k === 'mane' ? 0.6*stp(-0.05, -0.14, y) : 0; return [[1, 1 - c], [0, c]]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('rp', new THREE.Float32BufferAttribute(RP, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(ZN, 1));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(ID); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.2); return g; }
const GEO = {}, geoFor = list => { const k = list.join('+'); return GEO[k] || (GEO[k] = buildGeo(list)); };

/* ---------- la matière : tenue peinte d'après la position au repos (coutures, panneaux, genouillères, lettrage) ---------- */
const SKIN_FN = `
  uniform vec3 cTop, cLeg, cAcc, cSkin, cShoe, cHat, cHair, cEye; uniform vec4 uCut, uOpt; uniform sampler2D uBack; varying vec3 vRp; varying float vZ; varying vec3 vRn;
  float ln(float d, float w){ float a = fwidth(d); return 1.0 - smoothstep(w, w + a*1.5, abs(d)); }
  float bx(float a, float b, float x){ float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x)*(1.0 - smoothstep(b - w, b + w, x)); }
  float up(float a, float x){ float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x); }
  float hs1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
  void paint(out vec3 col, out float ro, out float me, out float rim){ vec3 p = vRp; float ax = abs(p.x); ro = 0.7; me = 0.0; rim = 0.0; col = cSkin;
    vec3 sk = cSkin*(0.94 + 0.06*vRn.y);
    if(vZ < 0.5){ float Y = p.y - ${PEL.toFixed(2)}, t = (ax - ${SHX.toFixed(2)})*0.70711 - (p.y - ${SHY.toFixed(3)})*0.70711, lat = -(ax - ${SHX.toFixed(2)})*0.70711 - (p.y - ${SHY.toFixed(3)})*0.70711, arm = step(0.0, t)*step(-0.05, Y)*step(lat, 0.085);
      float th = atan(p.x, p.z*1.5), side = up(1.15, abs(th))*(1.0 - up(1.95, abs(th)));
      vec3 top = cTop, leg = cLeg; float suit = uOpt.x;
      /* haut : flancs et dessous de manche en couleur, coutures plates, col */
      float rag = ax + 0.42*(Y - 0.44) - 0.135, inA = up(0.0, rag)*step(0.2, Y);
      float pan = side*(1.0 - inA)*up(0.09, Y)*(1.0 - up(0.40 - 0.25*(ax - 0.1), Y)); top = mix(top, cAcc, pan*suit);
      top = mix(top, cTop*1.9 + 0.035, max(ln(rag, 0.0016)*step(0.2, Y), max(ln(abs(th) - 1.15, 0.012), ln(abs(th) - 1.95, 0.012))*(1.0 - inA)*step(0.09, Y))*0.75*suit);
      top = mix(top, vec3(0.93), bx(0.395, 0.413, Y + 0.25*ax)*(1.0 - inA)*step(p.z, 0.0)*suit*uOpt.w);
      top = mix(top, cAcc, bx(0.475, 0.497, t)*arm*suit);
      if(uOpt.z > -5.0){ float ca = cos(uOpt.z), sa = sin(uOpt.z); vec2 uv = vec2(0.5 + (p.x*ca - p.z*1.35*sa)/0.235, (Y - 0.2)/0.215); vec4 b = texture2D(uBack, uv); vec2 m2 = step(vec2(0.02), uv)*step(uv, vec2(0.98)); top = mix(top, b.rgb/max(b.a, 0.01), b.a*m2.x*m2.y*step(0.0, p.z*ca + p.x*sa)); }
      /* bas : taille, bande sur le côté, genouillères */
      float w1 = up(0.075 + 0.02*cos(th), Y); float yL = -Y; vec2 kq = vec2((ax - ${HIPX.toFixed(3)})/0.052, (yL - 0.43)/0.082); float kd = length(kq*kq), kn = (1.0 - up(1.0, kd))*step(p.z, 0.0);
      leg = mix(leg, cLeg*0.55, ln(ax - 0.16 + 0.07*yL, 0.009)*step(0.1, yL)*suit); leg = mix(leg, vec3(0.022, 0.026, 0.034), kn*suit); leg = mix(leg, vec3(0.09), kn*suit*max(ln(yL - 0.405, 0.002), ln(yL - 0.455, 0.002)));
      col = mix(leg, top, max(w1, arm)); col = mix(col, vec3(0.03), ln(Y - 0.075 - 0.02*cos(th), 0.004)*(1.0 - arm)*0.8);
      ro = mix(0.78, 0.6, max(w1, arm)*suit); ro = mix(ro, 0.42, kn*suit); rim = 0.16 + 0.1*suit;
      /* peau nue au-delà des manches et des jambes, au-dessus du col */
      float bare = max(max(up(uCut.x, t)*arm, up(uCut.y, yL)*(1.0 - arm)), up(0.545 + 0.12*p.z, Y)*step(ax, 0.12)); col = mix(col, sk, bare); ro = mix(ro, 0.62, bare); rim = mix(rim, 0.1, bare); }
    else if(vZ < 1.5){ col = sk*mix(vec3(1.0), vec3(1.05, 0.9, 0.86), smoothstep(-0.09, -0.13, p.y)); ro = 0.6; rim = 0.1; if(uOpt.x > 0.5 && p.x < 0.0){ col = mix(col, vec3(0.05), bx(0.006, 0.03, p.y)); ro = mix(ro, 0.3, bx(0.006, 0.03, p.y)); } }
    else if(vZ < 2.5){ if(uCut.z > 0.5){ col = sk; ro = 0.65; } else { col = cShoe; float sole = 1.0 - up(-0.055, p.y); col = mix(col, vec3(0.07), sole); col = mix(col, cShoe*0.55, max(ln(p.y + 0.012 - 0.25*(p.z + 0.03), 0.0035), ln(p.y - 0.045, 0.003))); col = mix(col, cAcc, bx(0.052, 0.09, p.y)*uOpt.x); ro = 0.62; } rim = 0.1; }
    else if(vZ < 3.5){ float cheek = exp(-dot(vec2(ax - 0.045, p.y + 0.018), vec2(ax - 0.045, p.y + 0.018))*2200.0); col = sk + vec3(0.060, 0.006, 0.002)*cheek*(0.4 + sk.r); ro = 0.56; rim = 0.12;
      float jaw = -0.036 + 0.030*smoothstep(0.030, 0.066, ax) + 0.010*exp(-ax*ax/0.0004), beard = smoothstep(jaw + 0.004, jaw - 0.006, p.y)*smoothstep(-0.125, -0.10, p.y)*(1.0 - smoothstep(0.0, 0.02, p.z)); col = mix(col, mix(cHair*0.50, cHair, step(0.8, uCut.w)) + sk*0.12, beard*uCut.w*(0.70 + 0.45*hs1(floor(vec2(atan(p.x, -p.z)*90.0, p.y*1000.0)))));
      float fz = step(p.z, -0.06); vec3 c0 = col; { float aa = fwidth(p.y)*0.8 + 1e-5, ys = p.y + 0.0462 - 4.0*p.x*p.x - 0.05*p.x, wm = ax/0.0240;   /* lèvres fermées, un coin de la bouche un peu plus haut */
        float lip = (1.0 - smoothstep(0.0, aa*1.5, ys - 0.0042*(1.0 - wm*wm)))*(1.0 - smoothstep(0.0, aa*1.5, -ys - 0.0062*(1.0 - wm*wm)))*step(wm, 1.0); col = mix(col, sk*vec3(0.88, 0.60, 0.55), lip*0.75);
        col = mix(col, sk*vec3(0.26, 0.14, 0.13), (1.0 - smoothstep(0.0007, 0.0007 + aa*1.3, abs(ys)))*(1.0 - smoothstep(0.92, 1.04, wm)));
        col = mix(col, sk*0.66, 0.55*(1.0 - smoothstep(0.0010, 0.0040, length(vec2(ax - 0.0262, (p.y + 0.0440 - 0.05*p.x)*0.7)))));   /* coins de la bouche */
        /* œil en amande, arrondi en haut, souligné en bas par la joue qui remonte */
        vec2 c2 = vec2(ax - 0.0312, p.y - 0.0112); float ex = c2.x/0.0152, hi = 0.0046*pow(max(1.0 - ex*ex, 0.0), 0.65) - 0.0009*ex, lo = 0.0036*pow(max(1.0 - ex*ex, 0.0), 0.6) + 0.0006*ex; float ew = (1.0 - smoothstep(0.0, aa, c2.y - hi))*(1.0 - smoothstep(0.0, aa, -c2.y - lo))*step(abs(ex), 1.0);
        vec2 ir = c2 - vec2(-0.0006, 0.0008); float r = length(ir); vec3 eye = mix(vec3(0.86, 0.85, 0.82), cEye*0.35, 1.0 - smoothstep(0.0063, 0.0063 + aa, r)); eye = mix(eye, cEye*(0.8 + 0.5*smoothstep(0.003, -0.004, ir.y)), (1.0 - smoothstep(0.0046, 0.0060, r))*0.85); eye = mix(eye, vec3(0.008), 1.0 - smoothstep(0.0029, 0.0029 + aa, r)); eye *= 0.50 + 0.50*smoothstep(0.0048, 0.0005, c2.y); eye += 0.75*(1.0 - smoothstep(0.0009, 0.0009 + aa, length(ir - vec2(0.0018, 0.0016))));
        col = mix(col, eye, ew); ro = mix(ro, 0.18, ew); float lid = (1.0 - smoothstep(0.0009, 0.0009 + aa, abs(c2.y - hi - 0.0006)))*step(abs(ex), 1.04); col = mix(col, vec3(0.045, 0.028, 0.024), lid*0.85); col = mix(col, sk*0.70, (1.0 - smoothstep(0.0005, 0.0005 + aa*1.5, abs(c2.y - hi - 0.0030)))*step(abs(ex), 0.85)*0.45); col = mix(col, sk*0.72, (1.0 - smoothstep(0.0006, 0.0006 + aa*1.5, abs(-c2.y - lo - 0.0014)))*step(abs(ex), 0.9)*0.5);
        float by = p.y - 0.0262 - 0.07*(ax - 0.014) + 5.5*pow(max(ax - 0.034, 0.0), 1.5), bh = 0.0034 - 0.075*max(0.0, ax - 0.034), bw = (1.0 - smoothstep(bh, bh + aa*1.4, abs(by)))*smoothstep(0.0135, 0.0165, ax)*(1.0 - smoothstep(0.049, 0.053, ax)); col = mix(col, min(cHair*0.55, vec3(0.16, 0.11, 0.07)), bw*0.88);
        for(int i = 0; i < 2; i++){ float k = float(i)*2.0 - 1.0; col = mix(col, sk*0.74, (1.0 - smoothstep(0.0004, 0.0004 + aa*1.4, abs(c2.y + 0.0004 - k*0.0018 - k*0.35*(ax - 0.0475))))*smoothstep(0.0470, 0.0490, ax)*(1.0 - smoothstep(0.0540, 0.0575, ax))*0.5); } col = mix(c0, col, fz); } }
    else if(vZ < 4.5){ col = cHat; ro = 0.22; rim = 0.12; float edge = p.y - 0.022 + p.z*0.42; col = mix(col, vec3(0.05), 1.0 - up(0.012, edge)); col = mix(col, cAcc, bx(0.024, 0.036, edge)); col = mix(col, cAcc, bx(0.012, 0.019, ax)*up(0.036, edge)*step(p.y, 0.4));
      vec2 q = vec2((ax - 0.045)/0.0075, (p.z + 0.01)/0.026), q2 = vec2((ax - 0.045)/0.0065, (p.z - 0.052)/0.02); float ve = max(1.0 - up(1.0, dot(q, q)), 1.0 - up(1.0, dot(q2, q2)))*up(0.07, p.y); col = mix(col, vec3(0.03), ve); ro = mix(ro, 0.8, ve); }
    else if(vZ < 5.5){ float g = smoothstep(-0.012, 0.032, p.y); col = mix(vec3(0.02, 0.05, 0.075), vec3(0.05, 0.02, 0.03), g); ro = 0.08; me = 0.75; rim = 0.45; }
    else if(vZ < 6.5){ float s = hs1(floor(vec2(p.x*420.0 + 40.0*sin(p.z*25.0), 0.0))); float an = atan(p.x, p.z), st = 0.5 + 0.5*sin(an*46.0 + p.y*60.0 + 5.0*sin(p.y*22.0)); col = mix(cHair*(0.62 + 0.4*s), min(cHair*1.55 + 0.03, vec3(1.0)), st*smoothstep(0.05, -0.10, p.y)*0.65 + 0.12*st); ro = 0.66; rim = 0.18; }
    else { col = vec3(0.04); ro = 0.7; } }`;
export function skinMat(o){ const c = v => { const k = new THREE.Color(v); return {value: new THREE.Vector3(k.r, k.g, k.b)}; };   // couleurs converties en linéaire
  const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.7}), U = m.userData.U = {cTop: c(o.top), cLeg: c(o.leg), cAcc: c(o.acc || '#14a3c2'), cSkin: c(o.skin || '#d99a72'), cShoe: c(o.shoe || '#e3e6e9'), cHat: c(o.hat || '#f1f3f5'), cHair: c(o.hair || '#3a2a1f'), cEye: c(o.eye || '#6b4a2a'),
    uCut: {value: new THREE.Vector4(o.sleeve === undefined ? 9 : o.sleeve, o.short === undefined ? 9 : o.short, o.barefoot ? 1 : 0, o.beard || 0)}, uOpt: {value: new THREE.Vector4(o.suit === false ? 0 : 1, o.loose || 0, o.back === undefined ? -9 : o.back, o.band === false ? 0 : 1)}, uBack: {value: o.backTex || null}};
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec4 uCut, uOpt; attribute vec3 rp; attribute float zone; varying vec3 vRp; varying float vZ; varying vec3 vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRp = rp; vZ = zone; vRn = normal; if(uOpt.y > 0.0 && zone < 0.5){ float Y = rp.y - 0.92, ax = abs(rp.x), t = (ax - 0.186)*0.70711 - (Y - 0.45)*0.70711, lat = -(ax - 0.186)*0.70711 - (Y - 0.45)*0.70711; bool arm = t > 0.0 && Y > -0.05 && lat < 0.085; float k = arm ? 1.0 - smoothstep(uCut.x - 0.01, uCut.x + 0.012, t) : (1.0 - smoothstep(uCut.y - 0.01, uCut.y + 0.012, -Y))*(1.0 - smoothstep(0.42, 0.52, Y)); if(!arm && Y < 0.02) k *= 1.0 + 1.6*smoothstep(0.0, 0.35, -Y); transformed += normal*uOpt.y*k; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKIN_FN).replace('#include <map_fragment>', 'float pRo, pMe, pRim; vec3 pC; paint(pC, pRo, pMe, pRim); diffuseColor.rgb = pC;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pMe;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); totalEmissiveRadiance += (pC*0.6 + 0.25)*fr*pRim; }'); };
  m.customProgramCacheKey = () => 'corps6'; return m; }

/* pose → os. H : la marionnette (repères et cinématique inverse dans dock.html) */
export function attachSkin(H, o){ const list = []; if(o.helmet) list.push('helmet', 'strap'); if(o.hairOn) list.push('hair'); if(o.mane) list.push('mane'); if(o.glasses) list.push('lens');
  const mk = () => { const b = new THREE.Object3D(); H.g.add(b); return b; }, aux = {}; for(const k of ['SL', 'FL', 'HL', 'SR', 'FR', 'HR', 'TL', 'TR']) aux[k] = mk();
  const bones = [H.torso, H.head, aux.SL, aux.FL, aux.HL, aux.SR, aux.FR, aux.HR, aux.TL, H.lL.a, H.lL.b, H.lL.e, aux.TR, H.lR.a, H.lR.b, H.lR.e], inv = [], T = (x, y, z) => inv.push(new THREE.Matrix4().makeTranslation(-x, -y, -(z || 0)));
  T(0, PEL); T(0, HEADY); for(const s of [-1, 1]) for(const l of [0, UA, UA + FA]) T(s*(SHX + D0[0]*l), SHY + D0[1]*l); for(const s of [-1, 1]) for(const l of [0, 0, TH, TH + SN]) T(s*HIPX, PEL - l);
  const mesh = new THREE.SkinnedMesh(geoFor(list), skinMat(o)); mesh.castShadow = true; mesh.receiveShadow = false; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 2.4); H.g.add(mesh); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); H.skin = mesh;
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
  for(let w = 0; w < 64; w++){ const k = 2.5*Math.pow(22, Math.pow(r(), 1.15)), a = (r() + r() + r() - 1.5)*1.15, i = Math.round(k*Math.cos(a)), j = Math.round(k*Math.sin(a)); if(!i && !j) continue; const kk = Math.hypot(i, j), amp = Math.pow(kk, -0.42), ph = Math.floor(r()*N), ax = amp*i/kk, ay = amp*j/kk;
    for(let y = 0; y < N; y++){ let q = (j*y + ph) & m; const o = y*N; for(let x = 0; x < N; x++){ const v = SIN[q]; sx[o + x] += ax*v; sy[o + x] += ay*v; q = (q + i) & m; } } }
  let mx = 0; for(let i = 0; i < N*N; i++) mx = Math.max(mx, Math.abs(sx[i]), Math.abs(sy[i]));
  /* bruit de valeur et cellules, repliés sur les bords */
  const lat = n => { const T = new Float32Array(n*n); for(let i = 0; i < n*n; i++) T[i] = r(); return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a*a*(3 - 2*a); b = b*b*(3 - 2*b); const g = (p, q) => T[(p % n) + n*(q % n)]; return (g(i, j)*(1 - a) + g(i + 1, j)*a)*(1 - b) + (g(i, j + 1)*(1 - a) + g(i + 1, j + 1)*a)*b; }; };
  const cell = n => { const X = new Float32Array(n*n), Y = new Float32Array(n*n); for(let i = 0; i < n*n; i++){ X[i] = 0.1 + 0.8*r(); Y[i] = 0.1 + 0.8*r(); } return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9; for(let q = -1; q < 2; q++) for(let p = -1; p < 2; p++){ const c = ((i + p + n) % n) + n*((j + q + n) % n), dx = i + p + X[c] - u, dy = j + q + Y[c] - v, d = dx*dx + dy*dy; if(d < d1){ d2 = d1; d1 = d; } else if(d < d2) d2 = d; } return Math.sqrt(d2) - Math.sqrt(d1); }; };
  const n1 = lat(4), n2 = lat(9), n3 = lat(19), n4 = lat(41), c1 = cell(9), c2 = cell(23);
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const o = y*N + x, u = x/N, v = y/N, wx = u + 0.02*(n2(u, v) - 0.5), wy = v + 0.02*(n3(u, v) - 0.5), A = 0.48*n1(u, v) + 0.27*n2(u, v) + 0.16*n3(u, v) + 0.09*n4(u, v), e1 = 1 - Math.min(1, c1((wx + 1) % 1, (wy + 1) % 1)/0.42), e2 = 1 - Math.min(1, c2((wx + 1) % 1, (wy + 1) % 1)/0.5);
    D[4*o] = 127.5 + 127*sx[o]/mx; D[4*o + 1] = 127.5 + 127*sy[o]/mx; D[4*o + 2] = 255*Math.min(1, 0.55*Math.pow(e1, 1.4) + 0.42*Math.pow(e2, 1.3) + 0.22*n4(u, v)); D[4*o + 3] = 255*Math.max(0, Math.min(1, (A - 0.5)*1.9 + 0.5)); }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; }
