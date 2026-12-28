/* 🏄 Le matos : planche, mât, fuselage, aile et stab du Dock.
   Tout est calculé ici (aucune image à télécharger) : vrais profils d'aile, mât effilé, planche à rails ronds, visserie.
   La déco suit la marque de l'aile choisie, avec le nom écrit en lettres simples (pas de logo copié).
   Visuel seulement : l'envergure et la surface viennent du jeu, rien ne change à la physique.
   Repère : x = droite, y = haut, z = arrière (le nez est vers -z), en mètres. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif', L = 1.09, BW = 0.46;   // L, BW : cadre de la déco de planche
/* shape : contour de la planche (w demi-largeur, pn / pt arrondi du nez / de l'arrière, nose / tail largeur relative, waist creux au milieu) */
const EGGY = {w: 0.212, pn: 2.7, pt: 3.2, nose: 0.93, tail: 0.86, waist: 0}, OVAL = {w: 0.212, pn: 3.0, pt: 3.6, nose: 0.97, tail: 0.92, waist: 0}, WOOD = {w: 0.215, pn: 4.2, pt: 7, nose: 0.93, tail: 0.95, waist: 0}, WAIST = {w: 0.218, pn: 3.8, pt: 3.8, nose: 0.94, tail: 0.98, waist: 0.1};
const AXI = {w: 0.212, pn: 3.3, pt: 3.6, nose: 0.88, tail: 0.86, waist: 0}, FISH = {w: 0.212, pn: 1.75, pt: 2.3, nose: 0.96, tail: 0.84, waist: 0}, BONE = {w: 0.216, pn: 3.4, pt: 3.2, nose: 0.92, tail: 0.94, waist: 0.36}, LONG = {w: 0.21, pn: 2.5, pt: 3.4, nose: 0.92, tail: 0.86, waist: 0};
/* vraies tailles (len = longueur, w = demi-largeur, en m) : 80 cm par défaut, 45 cm de large au plus. Les dessins gardent un cadre de 1,08 m, AR les ramène à la longueur réelle sans déformer les lettres */
const LEN = {ens: 0.98, alp: 0.78, axs: 0.88, ket: 0.85, code: 0.9, tak: 0.86}, sized = k => { const s = {...KIT[k].shape, len: LEN[k] || 0.8}; if(k === 'sab') s.w = 0.17; if(k === 'ket') s.w = 0.196; if(k === 'ens') s.w = 0.19; return s; };
let AR = 1;
const PRO = {w: 0.215, pn: 3.2, pt: 6, nose: 0.93, tail: 0.6, waist: 0};   /* Pocket Pro : large devant, arrière étroit et carré */
const CHAMF = {w: 0.212, pn: 4.2, pt: 4.2, nose: 0.94, tail: 0.95, waist: 0, cut: 0.52};   /* Code Foils Dock : bouts à pans coupés */
const KIT = {
  alp: {look: 'band', shape: PRO, a: '#2496ea', b: '#e5322d', base: '#1f2328', pad: '#353d49', ink: '#f4f7fb'},
  gng: {look: 'split', shape: OVAL, a: '#19c9c4', b: '#1b2536', base: '#f1f4f7', pad: '#93a1a8', ink: '#131a26'},
  tak: {look: 'wood', shape: WOOD, a: '#5c2f2c', b: '#c49a68', base: '#c49a68', pad: '#c49a68', ink: '#ffffff'},
  ket: {look: 'raw', shape: WAIST, a: '#e8e6dc', b: '#8f8a80', base: '#25252a', pad: '#2f2e33', ink: '#f1efe6'},
  axs: {look: 'own', shape: AXI, a: '#f0383f', b: '#c9cdd2', base: '#1b1d21', pad: '#55585d', ink: '#ffffff'},
  sab: {look: 'own', shape: BONE, a: '#e02a24', b: '#ffffff', base: '#26282c', pad: '#303237', ink: '#ffffff'},
  afs: {look: 'own', shape: LONG, a: '#d6127c', b: '#3a2cc0', base: '#1f2023', pad: '#2f3034', ink: '#ffffff'},
  ind: {look: 'own', shape: EGGY, a: '#56cf35', b: '#f2f4f3', base: '#f2f4f3', pad: '#b9bdbf', ink: '#17191c'},
  arm: {look: 'own', shape: LONG, a: '#f0f2f4', b: '#2b49d8', base: '#191b1f', pad: '#a4a8ad', ink: '#ffffff'},
  code: {look: 'own', shape: CHAMF, a: '#f58a2c', b: '#8d9299', base: '#2b2e33', pad: '#17181b', ink: '#b4bcc6'},
  fone: {look: 'own', shape: FISH, a: '#ef4a38', b: '#e6ddd2', base: '#e6ddd2', pad: '#d3cabc', ink: '#1c2530'},
  duo: {look: 'own', shape: LONG, a: '#45bfdd', b: '#e0218a', base: '#8492a3', pad: '#35444f', ink: '#ffffff'},
  srk: {look: 'own', shape: EGGY, a: '#8fd9c4', b: '#e9f3f0', base: '#1d1f22', pad: '#26282b', ink: '#ffffff'},
  nor: {look: 'own', shape: LONG, a: '#35b4d0', b: '#0d2f3d', base: '#2a9fbd', pad: '#263a47', ink: '#0c1a22'},
  ens: {look: 'own', shape: {w: 0.19, pn: 2.6, pt: 3, nose: 0.98, tail: 0.92, waist: 0}, a: '#ef5a20', b: '#f2c51d', base: '#1b1d1e', pad: '#2b2d2c', ink: '#eef0f2'},
  hor: {look: 'plain', shape: OVAL, a: '#c8b04c', b: '#8d7a30', base: '#17191d', pad: '#24272d', ink: '#d2ba55'},
  f4: {look: 'plain', shape: OVAL, a: '#e23a2e', b: '#ffffff', base: '#17191d', pad: '#292c32', ink: '#ffffff'}};
/* les autres marques : la couleur de leur carte dans le jeu, le pad légèrement teinté */
for(const k in KIT) KIT[k].shape = sized(k);
const PLAIN = {...OVAL, len: 0.8};
const mix = (c, d, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString(), inkOn = c => { const h = new THREE.Color(c).getHexString(), v = i => parseInt(h.slice(i, i + 2), 16); return 0.3*v(0) + 0.59*v(2) + 0.11*v(4) > 165 ? '#14181f' : '#ffffff'; };
const kitOf = br => KIT[br.k] || {look: 'plain', shape: PLAIN, a: br.c || '#22b8e6', b: '#f4f7fb', base: '#23272e', pad: mix('#343b46', br.c || '#22b8e6', 0.12), ink: '#f4f7fb'};

/* ---------- maillages ---------- */
const geo = (pos, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
/* deux sommets au même endroit (couture entre deux faces de la déco) : même normale, la couture ne se voit pas */
const weld = (g, pairs) => { const n = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for(const [a, b] of pairs){ v.fromBufferAttribute(n, a); w.fromBufferAttribute(n, b); v.add(w).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; };

/* demi-largeur de la planche ; v = -1 au nez, 1 à l'arrière */
const halfOf = (s, v) => { const p = v < 0 ? s.pn : s.pt, k = (1 + v)/2, h = s.w*Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), p)), 1/p)*(s.nose + (1 - s.nose)*Math.sin(Math.PI*Math.min(1, k*1.05)) + (s.tail - s.nose)*k*k*k)*(1 - s.waist*Math.exp(-(((v - 0.02)/0.3)**2))); if(!s.cut || h <= 0) return h; const c = s.w*(s.cut + (1 - Math.abs(v))*1.75); return (h**-7 + c**-7)**(-1/7); };   /* cut : pans coupés aux bouts */
function boardGeo(s){
  const TOP = 0.036, BOT = -0.03, R = 0.024, RINGS = 6, H = [], pos = [], uv = [], idx = [], pairs = [];
  /* un demi-contour, du nez à l'arrière */
  const half = v => halfOf(s, v);
  for(let i = 0; i <= 14; i++) H.push(-1 + 0.3*(1 - Math.cos(i/14*Math.PI/2))**1.6); for(let i = 1; i < 16; i++) H.push(-0.7 + 1.4*i/16); for(let i = 14; i >= 0; i--) H.push(1 - 0.3*(1 - Math.cos(i/14*Math.PI/2))**1.6);
  const n = H.length, P = H.map(v => [half(v), v*0.54]);
  for(let i = n - 2; i > 0; i--) P.push([-P[i][0], P[i][1]]);
  const N = P.length, NR = P.map((p, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz/l, dx/l]; });   // normale vers l'intérieur
  const mid = (TOP + BOT)/2;   /* planche de pump : plate, sans rocker */
  for(const up of [1, -1]){ const o = pos.length/3, h = up > 0 ? TOP - mid : mid - BOT;
    for(let r = 0; r <= RINGS; r++){ const a = r/RINGS*Math.PI/2, d = R*(1 - Math.cos(a)), y = Math.sin(a);
      for(let i = 0; i < N; i++){ const x = P[i][0] + NR[i][0]*d, z = P[i][1] + NR[i][1]*d; pos.push(x, mid + up*h*y, z); uv.push((up*x/BW + 0.5)/2 + (up > 0 ? 0 : 0.5), 0.5 - z/L); } }
    for(let r = 0; r < RINGS; r++) for(let i = 0; i < N; i++){ const a = o + r*N + i, b = o + r*N + (i + 1) % N, c = a + N, e = b + N; up > 0 ? idx.push(a, c, b, b, c, e) : idx.push(a, b, c, b, e, c); }
    const q = o + RINGS*N, m = i => q + (N - i) % N;   /* dessus et dessous : bandes entre le bord droit et le bord gauche */
    for(let i = 0; i < n - 1; i++){ const a = q + i, b = q + i + 1, c = m(i), e = m(i + 1); if(up > 0){ idx.push(a, c, b); if(b !== e) idx.push(b, c, e); } else { idx.push(a, b, c); if(b !== e) idx.push(b, e, c); } }
    if(up > 0) for(let i = 0; i < N; i++) pairs.push([i, (RINGS + 1)*N + i]); }
  const g = weld(geo(pos, uv, idx), pairs); g.scale(1, 1, s.len/1.08); return g; }

/* profil d'aile (NACA à 4 chiffres) : épaisseur t et cambrure m en fraction de corde ; k = 0 au bord d'attaque, 1 au bord de fuite */
const thick = (k, t) => 5*t*(0.2969*Math.sqrt(k) - 0.126*k - 0.3516*k*k + 0.2843*k**3 - 0.1036*k**4), camber = (k, m) => k < 0.4 ? m/0.16*(0.8*k - k*k) : m/0.36*(0.2 + 0.8*k - k*k);
/* contour d'une aile vue de dessus, calé sur la vraie envergure et la vraie surface. n, q : effilement (2 et 0,5 = ellipse) ; tip : bouts carrés ; sw : 1 = bord de fuite droit, 0,5 = symétrique, moins = bord de fuite en pointe ; curl, cp : bouts en faucille */
function plan(b, S, {n = 2, q = 0.5, tip = 0, sw = 0.74, curl = 0, cp = 4, lead = 0.38} = {}, NS = 48){
  const f = a => Math.max(0.012, (tip + (1 - tip)*Math.max(0, 1 - a**n)**q)*Math.sqrt(Math.max(0, 1 - a**60))), E = i => -Math.cos(i/NS*Math.PI);
  let I = 0; for(let i = 0; i < NS; i++) I += (f(Math.abs(E(i))) + f(Math.abs(E(i + 1))))/2*(E(i + 1) - E(i));
  const c0 = 2*S/(b*I), z0 = -lead*c0, c = e => c0*f(Math.min(1, Math.abs(e))), le = e => z0 + c0*(sw*(1 - f(Math.min(1, Math.abs(e)))) + curl*Math.abs(e)**cp);
  let z1 = z0; for(let i = 0; i <= NS; i++) z1 = Math.max(z1, le(E(i)) + c(E(i))); z1 += 0.02*c0; return {c0, z0, z1, D: z1 - z0, c, le, y: (e, k) => le(e) + k*c(e) - (z0 + z1)/2}; }
/* aile : vrai profil, bouts fins qui tombent un peu */
function wingGeo(b, S, {t = 0.13, m = 0.025, drop = 0.03, flat = 0, bumps = null, lite = false, ...sh} = {}){
  /* bosses du bord d'attaque : vagues douces (AFS) ou dents pointues (Horue) ; at = 1re bosse, per = écart, en demi-envergure ; moyenne nulle, donc même surface. Le centre reste lisse */
  const bump = e => { const a = Math.abs(e); if(!bumps || a < bumps.at/2 || a > 0.87) return 0; const w = Math.cos((a - bumps.at)/bumps.per*2*Math.PI); return (bumps.sharp ? (0.5 + 0.5*w)**6 - 0.2256 : w)*Math.min(1, (a - bumps.at/2)/0.03, (0.87 - a)/0.35); };
  const NS = lite ? 14 : bumps ? 144 : 48, NC = lite ? 4 : 14, pl = plan(b, S, sh, NS), {c0, z0, z1} = pl, pos = [], uv = [], idx = [], pairs = [], row = NC + 1;
  for(const up of [1, -1]){ const o = pos.length/3;
    for(let i = 0; i <= NS; i++){ const e = -Math.cos(i/NS*Math.PI), c = pl.c(e), le = pl.le(e), y0 = -drop*b*(flat ? (1 - Math.cos(Math.PI*Math.abs(e)**1.2))/2 : Math.abs(e)**2.4), tt = t*(1 - 0.3*e*e), bp = bump(e);
      for(let j = 0; j <= NC; j++){ const k = (1 - Math.cos(j/NC*Math.PI))/2, z = le + k*c - bp*(bumps ? bumps.amp : 0)*c0*(1 - k)**2; pos.push(e*b/2, y0 + c*(camber(k, m) + up*thick(k, tt)*(1 + 0.22*bp*(1 - k)**2)), z); uv.push(0.5 + up*e/2, (up > 0 ? 1 : 0.5) - (z - z0)/(z1 - z0)/2); } }
    for(let i = 0; i < NS; i++) for(let j = 0; j < NC; j++){ const a = o + i*row + j, d = a + 1, c = a + row, e = c + 1; up > 0 ? idx.push(a, d, c, c, d, e) : idx.push(a, c, d, c, e, d); }
    if(up > 0) for(let i = 0; i <= NS; i++) pairs.push([i*row, (NS + 1)*row + i*row]); }
  const g = weld(geo(pos, uv, idx), pairs); g.userData = pl; return g; }

const MW = 0.2, MH = 0.76;   // cadre de la déco du mât
function mastGeo(){ const pos = [], uv = [], idx = [], pairs = [], NC = 12, row = NC + 1, Y = [-0.79, -0.77, -0.74, -0.68, -0.5, -0.3, -0.16, -0.1, -0.07, -0.05, -0.04, -0.032];
  for(const sd of [1, -1]){ const o = pos.length/3;
    Y.forEach(y => { const k = (y + 0.79)/0.76, top = Math.max(0, (y + 0.12)/0.088)**2, foot = Math.max(0, (-0.73 - y)/0.06)**2, c = 0.112 + 0.014*k + 0.04*top + 0.025*foot, w = 0.15 + 0.17*top + 0.05*foot;
      for(let j = 0; j <= NC; j++){ const q = (1 - Math.cos(j/NC*Math.PI))/2, z = 0.05 + (q - 0.5)*c; pos.push(sd*c*thick(q, w), y, z); uv.push((0.5 - sd*(z - 0.05)/MW)/2 + (sd > 0 ? 0 : 0.5), (y + 0.79)/MH); } });
    for(let i = 0; i < Y.length - 1; i++) for(let j = 0; j < NC; j++){ const a = o + i*row + j, d = a + 1, c = a + row, e = c + 1; sd > 0 ? idx.push(a, c, d, d, c, e) : idx.push(a, d, c, d, e, c); }
    if(sd > 0) for(let i = 0; i < Y.length; i++) pairs.push([i*row, Y.length*row + i*row]); }
  return weld(geo(pos, uv, idx), pairs); }

/* fuselage, platine et vis : une seule pièce, couleurs portées par les sommets */
function hardGeo(){ const tint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n*3); for(let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i*3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const FU = [[0, -0.345], [0.006, -0.342], [0.0105, -0.333], [0.0145, -0.315], [0.0165, -0.28], [0.0175, -0.15], [0.02, -0.03], [0.0205, 0.05], [0.0185, 0.13], [0.0145, 0.25], [0.0115, 0.4], [0.0105, 0.455], [0.007, 0.468], [0, 0.472]];
  const out = [tint(new THREE.LatheGeometry(FU.map(([r, z]) => new THREE.Vector2(r, z)), 16).rotateX(Math.PI/2).translate(0, -0.776, 0), '#2c323b')];
  const sh = new THREE.Shape(), w = 0.05, h = 0.095, r = 0.014; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
  out.push(tint(new THREE.ExtrudeGeometry(sh, {depth: 0.007, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 6}).rotateX(Math.PI/2).translate(0, -0.03, 0.05), '#2c323b'));
  const bolt = (x, y, z, r = 0.0055) => out.push(tint(new THREE.CylinderGeometry(r, r, 0.003, 10).translate(x, y, z), '#d5dbe3'), tint(new THREE.CylinderGeometry(r*0.45, r*0.45, 0.0034, 6).translate(x, y, z), '#30353d'));
  for(const x of [-0.037, 0.037]) for(const z of [-0.028, 0.128]) bolt(x, -0.0395, z, 0.0065);
  for(const z of [-0.305, -0.275, -0.245]) bolt(0, -0.7605 + (z < -0.29 ? -0.0015 : 0), z, 0.0045); for(const z of [0.405, 0.44]) bolt(0, -0.7645, z, 0.004);
  return mergeGeometries(out.map(g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }), false); }

/* ---------- déco (dessinée en mètres sur des toiles) ---------- */
const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
let TW = null; const twill = () => { if(TW) return TW; TW = canvas(8, 8); const x = TW.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.05)'; for(let i = 0; i < 8; i += 2) for(let j = 0; j < 4; j++) x.fillRect((i + j) % 8, i, 1, 2); return TW; };   // tissage carbone, discret
/* prépare une face : la zone px de la toile devient un repère en mètres, origine au centre */
const face = (k, X, Y, W, H, w, h, fn) => { const x = k.getContext('2d'); x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X + W/2, Y + H/2); x.scale(W/w, H/h); fn(x); x.restore(); };
const weave = (k, X, Y, W, H) => { const x = k.getContext('2d'); x.fillStyle = x.createPattern(twill(), 'repeat'); x.fillRect(X, Y, W, H); };
/* texte centré, h = hauteur de lettre, max = largeur à ne pas dépasser (mesuré en gros puis réduit : les polices n'aiment pas les tailles en mètres) */
const text = (x, s, px, py, h, max, col, rot = 0, it = true) => { x.save(); x.translate(px, py); x.scale(AR, 1); x.rotate(rot); x.font = `${it ? 'italic ' : ''}900 100px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(s).width, k = Math.min(h/72, max/w); x.scale(k, k); x.fillStyle = col; x.fillText(s, 0, 0); x.restore(); };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

/* ---------- les planches de chaque marque, d'après leurs vraies planches de pump (couleurs et motifs ; noms en lettres simples) ---------- */
const box = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
/* contour du pad, à d cm du bord, entre z0 et z1 : fn dessine dedans */
const inPad = (x, s, d, z0, z1, fn) => { x.save(); x.beginPath(); x.rect(-0.3, z0, 0.6, z1 - z0); x.clip(); x.beginPath(); const out = v => { if(s.cut) return Math.max(0, halfOf(s, v) - d); const p = v < 0 ? s.pn : s.pt; return (s.w - d)*Math.pow(Math.max(0, 1 - Math.abs(v)**p), 1/p)*(1 - (1 - (v < 0 ? s.nose : s.tail))*Math.abs(v)**1.5)*(1 - s.waist*Math.exp(-(((v - 0.02)/0.3)**2))); };
  for(let i = 0; i <= 80; i++){ const v = Math.sin((i/80 - 0.5)*Math.PI); x.lineTo(out(v), v*(0.54 - d)); } for(let i = 80; i >= 0; i--){ const v = Math.sin((i/80 - 0.5)*Math.PI); x.lineTo(-out(v), v*(0.54 - d)); } x.closePath(); x.clip(); fn(x); x.restore(); };
/* chevron pointe vers le nez : z = pointe, e = épaisseur, p = pente ; w = demi-largeur */
const chev = (x, c, z, e, p = 0.6, w = 0.3) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, z); x.lineTo(w, z + w*p); x.lineTo(w, z + w*p + e); x.lineTo(0, z + e); x.lineTo(-w, z + w*p + e); x.lineTo(-w, z + w*p); x.closePath(); x.fill(); };
const grooves = (x, a = 0.16) => { for(let i = -62; i < 62; i++) box(x, `rgba(0,0,0,${a})`, -0.3, i*0.0095, 0.6, 0.0024); };
const weaveIn = x => { x.save(); x.rotate(0.5); for(let i = -90; i < 90; i++) box(x, 'rgba(255,255,255,.035)', -0.8, i*0.008, 1.6, 0.003); x.restore(); };
const seed = q => () => (q = (q*16807) % 2147483647)/2147483647;
const brush = (x, dark, lite) => { const r = seed(11); for(let i = 0; i < 90; i++){ x.globalAlpha = 0.05 + 0.13*r(); box(x, r() > 0.5 ? dark : lite, -0.24 + 0.48*r(), -0.6 + 0.5*r(), 0.004 + 0.02*r(), 0.3 + 0.8*r()); } x.globalAlpha = 1; };
const star = (x, c, a, b, q) => { x.fillStyle = c; x.beginPath();  for(let i = 0; i < 10; i++){ const t = -Math.PI/2 + i*Math.PI/5, d = i % 2 ? q*0.42 : q; x.lineTo(a + d*AR*Math.cos(t), b + d*Math.sin(t)); } x.closePath(); x.fill(); };
const UP = -Math.PI/2, DN = Math.PI/2;
const hex = (x, c, a, b, q, line) => { x.beginPath(); for(let i = 0; i < 6; i++){ const t = Math.PI/6 + i*Math.PI/3; x.lineTo(a + q*AR*Math.cos(t), b + q*Math.sin(t)); } x.closePath(); if(line){ x.strokeStyle = c; x.lineWidth = line; x.stroke(); } else { x.fillStyle = c; x.fill(); } };
/* Sabfoil : deux barres blanches en biais de part et d'autre de la ligne rouge */
const slash = (x, a, b, q) => { x.fillStyle = '#f1f3f5'; for(const d of [1, -1]){ x.beginPath(); x.moveTo(a + d*0.018*q*AR, b - d*0.075*q); x.lineTo(a + d*0.05*q*AR, b - d*0.075*q); x.lineTo(a + d*0.058*q*AR, b - d*0.055*q); x.lineTo(a + d*0.058*q*AR, b + d*0.085*q); x.lineTo(a + d*0.026*q*AR, b + d*0.045*q); x.lineTo(a + d*0.026*q*AR, b - d*0.045*q); x.lineTo(a + d*0.018*q*AR, b - d*0.045*q); x.closePath(); x.fill(); } };
/* Ketos Kobun : dégradé orange vers jaune et griffures noires, en évitant les zones de texte [x0, z0, x1, z1] */
const claws = (x, n, free) => { const g = x.createLinearGradient(0, -0.54, 0, 0.54); g.addColorStop(0, '#e2701a'); g.addColorStop(0.45, '#ee7a22'); g.addColorStop(0.58, '#eeb014'); g.addColorStop(1, '#ecc40c'); box(x, g, -0.3, -0.6, 0.6, 1.2);
  const r = seed(n), C = Math.cos(0.75), S = Math.sin(0.75); x.fillStyle = '#23201f';
  for(let i = 0; i < 14; i++) for(let j = 0; j < 5; j++){ const l = 0.08 + 0.09*r(), w = 0.009 + 0.008*r(), a = -0.2 + j*0.1 + (i % 2)*0.05 + 0.03*(r() - 0.5), b = -0.54 + i*0.083 + 0.03*(r() - 0.5), P = []; let ok = true;
    for(let k = 0; k <= 12; k++){ const u = -l/2 + l*k/12, X = a + u*C, Y = b - u*S; if(free.some(f => X > f[0] && X < f[2] && Y > f[1] && Y < f[3])) ok = false; P.push([X, Y, w*Math.sin(Math.PI*(k/12)**0.75)*(0.7 + 0.6*r())]); }
    if(!ok) continue; x.beginPath(); for(const [X, Y, h] of P) x.lineTo(X - S*h/2, Y - C*h/2); for(const [X, Y, h] of P.reverse()) x.lineTo(X + S*h/2, Y + C*h/2); x.closePath(); x.fill(); } };
const slots = (x, c) => { x.fillStyle = c; for(const d of [-1, 1]) for(const z of [0.15, 0.355]){ rr(x, d*0.05 - 0.005, z, 0.01, 0.13, 0.005); x.fill(); } };
/* petites lettres techniques tracées au trait, à pans coupés : a, b = coin haut gauche, w x h = une lettre, l = épaisseur, g = écart */
const GLY = {P: [[0, 1, 0, 0, 0.8, 0, 1, 0.2, 1, 0.45, 0.8, 0.62, 0, 0.62]], O: [[0.15, 0, 0.85, 0, 1, 0.2, 1, 0.8, 0.85, 1, 0.15, 1, 0, 0.8, 0, 0.2, 0.15, 0]], C: [[1, 0, 0.15, 0, 0, 0.2, 0, 0.8, 0.15, 1, 1, 1]], K: [[0, 0, 0, 1], [1, 0, 0.3, 0.5, 1, 1], [0, 0.5, 0.3, 0.5]], E: [[1, 0, 0, 0, 0, 1, 1, 1], [0, 0.5, 0.85, 0.5]], T: [[0, 0, 1, 0], [0.5, 0, 0.5, 1]], R: [[0, 1, 0, 0, 0.8, 0, 1, 0.2, 1, 0.42, 0.8, 0.58, 0, 0.58], [0.5, 0.58, 1, 1]],
  N: [[0, 1, 0, 0, 0.8, 0, 1, 0.2, 1, 1]], D: [[0, 0, 0.8, 0, 1, 0.2, 1, 0.8, 0.8, 1, 0, 1, 0, 0]], F: [[1, 0, 0, 0, 0, 1], [0, 0.5, 0.85, 0.5]], I: [[0.5, 0, 0.5, 1]], L: [[0, 0, 0, 1, 1, 1]], S: [[1, 0, 0.15, 0, 0, 0.15, 0, 0.35, 0.15, 0.5, 0.85, 0.5, 1, 0.65, 1, 0.85, 0.85, 1, 0, 1]], 1: [[0.3, 0.15, 0.6, 0, 0.6, 1]], 0: [[0.15, 0, 0.85, 0, 1, 0.2, 1, 0.8, 0.85, 1, 0.15, 1, 0, 0.8, 0, 0.2, 0.15, 0]],
  7: [[0, 0, 1, 0, 0.35, 1]], 8: [[0.3, 0, 0.7, 0, 0.95, 0.15, 0.95, 0.33, 0.7, 0.47, 1, 0.64, 1, 0.84, 0.7, 1, 0.3, 1, 0, 0.84, 0, 0.64, 0.3, 0.47, 0.05, 0.33, 0.05, 0.15, 0.3, 0], [0.3, 0.47, 0.7, 0.47]], 3: [[0, 0, 0.85, 0, 1, 0.15, 1, 0.35, 0.85, 0.5, 0.3, 0.5], [0.85, 0.5, 1, 0.65, 1, 0.85, 0.85, 1, 0, 1]], 5: [[1, 0, 0, 0, 0, 0.45, 0.85, 0.45, 1, 0.6, 1, 0.85, 0.85, 1, 0, 1]], 6: [[1, 0, 0.15, 0, 0, 0.2, 0, 0.85, 0.15, 1, 0.85, 1, 1, 0.85, 1, 0.6, 0.85, 0.45, 0, 0.45]], 9: [[1, 0.55, 0.15, 0.55, 0, 0.4, 0, 0.15, 0.15, 0, 0.85, 0, 1, 0.15, 1, 0.8, 0.85, 1, 0, 1]], 4: [[0.75, 1, 0.75, 0, 0, 0.68, 1, 0.68]], 2: [[0, 0.2, 0.2, 0, 0.8, 0, 1, 0.2, 1, 0.4, 0, 1, 1, 1]]};
const glyphs = (x, str, a, b, w, h, l, g, c) => { x.save(); x.strokeStyle = c; x.lineWidth = l; x.lineJoin = 'round'; for(const ch of str){ for(const p of GLY[ch] || []){ x.beginPath(); for(let i = 0; i < p.length; i += 2) x.lineTo(a + p[i]*w, b + p[i + 1]*h); x.stroke(); } a += (ch === ' ' ? 0.6*w : w) + g; } x.restore(); };
const poly = (x, c, ...L) => { x.fillStyle = c; x.beginPath(); for(const l of L){ l.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); } x.fill('evenodd'); };
/* bois clair : veines en flammes de chaque côté de la bande sombre */
const wood = (x, K, flip) => { const r = seed(23); for(let i = 0; i < 70; i++) box(x, r() > 0.5 ? 'rgba(120,78,36,.05)' : 'rgba(255,232,190,.07)', -0.24 + 0.48*r(), -0.6, 0.004 + 0.016*r(), 1.2);
  for(const d of [-1, 1]){ x.save(); x.beginPath(); x.rect(d < 0 ? -0.3 : 0, -0.6, 0.3, 1.2); x.clip(); const kx = d*0.105, kz = d*flip < 0 ? -0.2 : 0.12;
    for(let n = 0; n < 30; n++){ const a = 0.004 + n*0.0052, b = 0.03 + n*0.043 + 0.012*r(); x.strokeStyle = `rgba(112,70,30,${0.16 + 0.2*r()})`; x.lineWidth = 0.0008 + 0.0009*r(); x.beginPath(); for(let j = 0; j <= 60; j++){ const t = j/60*2*Math.PI, z = kz + b*Math.sin(t); x.lineTo(kx + a*Math.cos(t) + 0.004*Math.sin(z*11 + d) + 0.0014*Math.sin(z*37 + n*0.4), z); } x.stroke(); } x.restore(); }
  box(x, K.a, -0.0165, -0.6, 0.033, 1.2); };
/* Ensis : mot en lettres techniques centré et tourné, drapeau suisse, dégradé bleu, orange, jaune */
const tag = (x, str, px, py, h, col, rot = 0) => { const w = h*0.92, g = h*0.26; x.save(); x.translate(px, py); x.scale(AR, 1); x.rotate(rot); glyphs(x, str, -(str.length*(w + g) - g)/2, -h/2, w, h, h*0.2, g, col); x.restore(); };
const swiss = (x, a, b, q, rot = 0) => { x.save(); x.translate(a, b); x.scale(AR, 1); x.rotate(rot); box(x, '#e2231a', -q/2, -q/2, q, q); box(x, '#ffffff', -q*0.32, -q*0.1, q*0.64, q*0.2); box(x, '#ffffff', -q*0.1, -q*0.32, q*0.2, q*0.64); x.restore(); };
const ACE = (x, x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); [[0, '#1f4f93'], [0.18, '#7a5080'], [0.47, '#ef5a20'], [0.74, '#f0a01a'], [1, '#d3c122']].forEach(q => g.addColorStop(...q)); return g; };
/* grand E argenté en biais, coupé par le bord : a, b = coin haut de la lettre */
const bigE = (x, a, b, w, h, l, rot) => { x.save(); x.translate(a, b); x.rotate(rot); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8d9197'); g.addColorStop(0.5, '#d3d6da'); g.addColorStop(1, '#a0a4aa'); x.strokeStyle = g; x.lineWidth = l; x.lineJoin = 'round'; x.beginPath(); x.moveTo(w, 0); x.lineTo(0, 0); x.lineTo(0, h); x.lineTo(w, h); x.moveTo(0, h/2); x.lineTo(w, h/2); x.stroke(); x.restore(); };
/* Hip Hop Ace : relevé sur le dessin de la planche, en pixels, ramené au cadre */
const HX = c => (a, b) => [(a - c)*0.001086, (b - 585)*0.00113];
const OWN = {
  ens: {rails: true, top(x, K){ const P = HX(228), D = (c, a, b, q = 15) => poly(x, c, [P(a, b - q), P(a + q, b), P(a, b + q), P(a - q, b)]);
      inPad(x, K.shape, 0.01, -0.54, 0.54, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); poly(x, '#474948', [P(228, 295), P(478, 545), P(391, 545), P(228, 708), P(65, 545), P(-22, 545)]); poly(x, '#474948', [P(228, 708), P(349, 829), P(228, 950), P(107, 829)]);
        x.strokeStyle = '#e8eaec'; x.lineWidth = 0.0022; for(const d of [-1, 1]){ x.beginPath(); x.moveTo(...P(228 - d*163, 545)); x.lineTo(...P(228 + d*150, 858)); x.stroke(); } });
      for(const a of [209, 245]) D('#f6e01c', a, 162); for(const b of [438, 477]) ['#ec5a1c', '#ef7a1c', '#f08a1c', '#f09c1c'].forEach((c, i) => D(c, 174 + i*35.5, b));
      for(const b of [690, 729]){ D('#77566f', 97, b); D('#935860', 132, b); D('#e0531f', 322, b); D('#e0531f', 357, b); } ['#63578e', '#7c5480', '#94535f', '#a85458'].forEach((c, i) => D(c, 174 + i*35.5, 836)); D('#665890', 209, 875); D('#80568a', 245, 875);
      text(x, 'HIP HOP', ...P(214, 597), 0.026, 0.15, K.ink, Math.PI/4); text(x, 'ACE', ...P(212, 650), 0.026, 0.09, K.ink, Math.PI/4); tag(x, 'ENSIS', ...P(302, 914), 0.027, '#d9dcdf', -Math.PI/4); swiss(x, ...P(228, 1027), 0.03); },
    bot(x, K){ const P = HX(1110); weaveIn(x); poly(x, ACE(x, ...P(950, 585), ...P(1270, 585)), [P(1300, 220), P(1300, 503), P(1191, 612), P(1300, 721), P(1300, 977), P(1062, 739), P(900, 901), P(900, 617)]);
      x.strokeStyle = 'rgba(30,30,32,.75)'; x.lineWidth = 0.0014; for(const [a, b, c, d] of [[950, 571, 1262, 883], [950, 733, 1268, 415]]){ x.beginPath(); x.moveTo(...P(a, b)); x.lineTo(...P(c, d)); x.stroke(); }
      tag(x, 'ENSIS', ...P(1118, 492), 0.052, '#25272a', -Math.PI/4); text(x, 'HIP HOP ACE', ...P(1112, 607), 0.02, 0.16, '#25272a', -Math.PI/4); text(x, '98 x 38 cm  13 L', ...P(1133, 645), 0.009, 0.12, '#25272a', -Math.PI/4, false);
      for(const a of [1066, 1154]) box(x, '#060708', P(a, 0)[0] - 0.0055, P(0, 709)[1], 0.011, 0.5); for(let i = 0; i < 17; i++) box(x, '#e6e8ea', P(1050, 0)[0] - (i % 8 ? 0.006 : 0.012), P(0, 805 + i*10)[1], i % 8 ? 0.006 : 0.012, 0.0014); }},
  tak: {rails: true, top(x, K, nm){ wood(x, K, 1); poly(x, K.ink, [[0.086, -0.382], [0.137, -0.382], [0.13, -0.362], [0.118, -0.356], [0.106, -0.328], [0.09, -0.328], [0.101, -0.36], [0.108, -0.367], [0.082, -0.367]], [[0.09, -0.377], [0.129, -0.377], [0.127, -0.37], [0.113, -0.363], [0.102, -0.333], [0.097, -0.333], [0.107, -0.361], [0.117, -0.371], [0.088, -0.371]]);
      [...nm].forEach((c, i) => text(x, c, (i - (nm.length - 1)/2)*0.0135, 0.19, 0.012, 0.012, K.ink, 0, false)); text(x, 'PUMP', 0, 0.208, 0.007, 0.03, K.ink, 0, false); },
    bot(x, K){ wood(x, K, -1); x.lineWidth = 0.007; x.strokeStyle = 'rgba(255,240,214,.4)'; x.lineCap = 'round'; for(const d of [-1, 1]){ x.beginPath(); x.moveTo(d*0.045, -0.47); x.bezierCurveTo(d*0.1, -0.3, d*0.125, 0, d*0.09, 0.56); x.stroke(); }
      for(const d of [-1, 1]){ x.fillStyle = '#1d1e20'; rr(x, d*0.049 - 0.02, 0.076, 0.04, 0.436, 0.02); x.fill(); x.fillStyle = '#060708'; rr(x, d*0.049 - 0.006, 0.1, 0.012, 0.388, 0.006); x.fill(); for(let i = 0; i < 19; i++) for(const e of [-1, 1]) box(x, 'rgba(203,164,110,.75)', d*0.049 + e*0.0135 - 0.003, 0.102 + i*0.021, 0.006, 0.0024); }
      box(x, K.ink, -0.001, 0.36, 0.0012, 0.13); for(let i = 0; i < 11; i++) box(x, K.ink, -0.001, 0.36 + i*0.0129, i % 5 ? 0.006 : 0.01, 0.0014); }},
  ket: {rails: true, top(x, K, nm){ claws(x, 9, [[-0.15, -0.055, 0.15, 0.03]]); text(x, nm, 0, -0.012, 0.05, 0.31, '#23201f', 0, false); x.fillStyle = '#23201f'; for(const z of [-0.44, -0.385, -0.21, -0.155]) for(const d of [-1, 1]) x.fillRect(d*0.05 - 0.003, z, 0.006, 0.006*AR); slots(x, '#f3f1ea'); },
    bot(x, K, nm){ claws(x, 21, [[-0.17, -0.5, -0.075, -0.07], [-0.075, -0.49, 0.15, -0.31]]); ['コ', 'ブ', 'ン'].forEach((c, i) => text(x, c, -0.106 + i*0.004, -0.405 + i*0.12, 0.09, 0.12, '#23201f', 0, false)); text(x, 'KOBUN', 0.035, -0.445, 0.042, 0.2, '#23201f', 0, false); text(x, 'BY', 0.035, -0.411, 0.012, 0.03, '#23201f', 0, false); text(x, nm, 0.035, -0.38, 0.038, 0.2, '#23201f', 0, false); text(x, 'FOIL', 0.045, -0.338, 0.03, 0.12, '#23201f', 0, false);
      slots(x, '#0b0d11'); box(x, '#23201f', -0.0009, 0.33, 0.0018, 0.16); for(let i = 0; i < 11; i++){ const h = i === 5 ? 0.036 : 0.008 + 0.018*(1 - Math.abs(i - 5)/5); box(x, '#23201f', -h, 0.338 + i*0.0145, 2*h, 0.0018); } }},
  alp: {top(x, K){ inPad(x, K.shape, 0.014, -0.54, 0.54, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); for(let i = -60; i < 60; i++){ box(x, 'rgba(0,0,0,.13)', i*0.0048, -0.6, 0.0016, 1.2); box(x, 'rgba(255,255,255,.045)', -0.3, i*0.0092, 0.6, 0.003); } });
      hex(x, '#e2342f', -0.133, 0.205, 0.058); hex(x, '#0878e6', -0.05, 0.205, 0.058); hex(x, K.ink, -0.0915, 0.3, 0.055, 0.0045);
      glyphs(x, 'POCKET PRO', -0.044, 0.312, 0.0145, 0.022, 0.0034, 0.0042, K.ink); glyphs(x, '78', 0.034, 0.352, 0.028, 0.062, 0.0026, 0.011, K.ink); glyphs(x, '42', 0.112, 0.366, 0.012, 0.03, 0.002, 0.005, K.ink);
      for(const a of [-0.1, 0, 0.1]) for(const b of [-0.35, -0.268]){ box(x, K.ink, a - 0.006, b - 0.0014, 0.012, 0.0028); box(x, K.ink, a - 0.001, b - 0.0083, 0.002, 0.0166); } },
    bot(x, K){ x.save(); x.rotate(0.5); for(let i = -90; i < 90; i++) box(x, 'rgba(255,255,255,.035)', -0.8, i*0.008, 1.6, 0.003); x.restore(); hex(x, K.b, 0.0, -0.335, 0.05); hex(x, K.a, 0.093, -0.335, 0.05); hex(x, K.ink, 0.0465, -0.254, 0.047, 0.005); text(x, 'AF', -0.115, 0.16, 0.085, 0.34, K.ink, UP); }},
  axs: {top(x, K, nm){ inPad(x, K.shape, 0.014, -0.54, 0.54, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 0.0018;
      for(const d of [-1, 1]){ for(let i = 0; i < 6; i++){ x.beginPath(); x.moveTo(d*0.045, 0.02 + i*0.013); x.quadraticCurveTo(d*0.1, 0.02 + i*0.013, d*0.23, 0.075 + i*0.013); x.stroke(); } x.beginPath(); x.moveTo(d*0.02, 0.29); x.quadraticCurveTo(d*0.05, 0.25, d*0.23, 0.31); x.stroke(); } });
      for(let i = 0; i < 6; i++) chev(x, K.a, -0.47 + i*0.056, 0.008, 0.45, 0.052); for(let i = 0; i < 4; i++) chev(x, K.a, -0.13 + i*0.025, 0.008 + i*0.003, 0.5, 0.036); chev(x, K.a, -0.03, 0.12, 0.5, 0.034); for(let i = 0; i < 4; i++) chev(x, K.a, 0.104 + i*0.025, 0.017 - i*0.003, 0.5, 0.034); for(let i = 0; i < 6; i++) chev(x, K.a, 0.21 + i*0.05, 0.008, 0.45, 0.03 + i*0.005);
      text(x, 'DOCK', 0, 0.05, 0.016, 0.055, K.ink, 0, false); for(const d of [-1, 1]) text(x, nm, d*0.135, 0.19, 0.034, 0.1, K.ink); },
    bot(x, K, nm){ box(x, K.a, -0.045, -0.56, 0.09, 0.27); text(x, nm, 0, -0.41, 0.058, 0.19, K.ink, DN); [1, 0.8, 0.6, 0.42, 0.25].forEach((o, i) => { x.globalAlpha = o; chev(x, K.a, -0.28 + i*0.055, 0.026, 0.75, 0.045); }); x.globalAlpha = 1; }},
  sab: {top(x, K, nm){ inPad(x, K.shape, 0.024, -0.52, 0.52, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); grooves(x, 0.2); }); box(x, K.a, -0.004, -0.47, 0.008, 0.12); text(x, nm, 0, -0.31, 0.03, 0.24, K.ink, 0, false); text(x, 'OSSO', 0, 0.43, 0.03, 0.14, K.ink, 0, false); },
    bot(x, K){ slash(x, 0, -0.33, 1); box(x, K.a, -0.0045, -0.5, 0.009, 0.36); text(x, 'OSSO', 0, 0.0, 0.05, 0.21, K.ink, DN, false); text(x, '80 x 33 x 3', 0.052, -0.02, 0.013, 0.14, K.a, DN, false); }},
  afs: {top(x, K, nm){ inPad(x, K.shape, 0.01, -0.54, 0.54, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); const r = seed(5); x.lineWidth = 0.0016; for(let i = 0; i < 900; i++){ const a = -0.22 + 0.44*r(), b = -0.54 + 1.08*r(), t = 6*Math.sin(a*14) + 5*Math.sin(b*11 + a*9), q = 0.012; x.strokeStyle = r() > 0.5 ? 'rgba(0,0,0,.3)' : 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + q*Math.cos(t), b + q*Math.sin(t), a + 2*q*Math.cos(t + 0.8), b + 2*q*Math.sin(t + 0.8)); x.stroke(); } });
      const g = x.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, K.a); g.addColorStop(0.5, K.a); g.addColorStop(0.5, K.b); g.addColorStop(1, K.b); text(x, nm, 0, 0, 0.24, 0.8, g, UP); },
    bot(x, K){ text(x, 'DOCK', 0, -0.31, 0.052, 0.2, K.ink, 0, false); text(x, 'STAR', 0, -0.245, 0.06, 0.2, K.ink, 0, false); star(x, K.a, 0.13, -0.25, 0.028); text(x, 'AFS', 0, 0.05, 0.03, 0.12, K.a); }},
  ind: {top(x, K, nm){ inPad(x, K.shape, 0.02, -0.38, 0.52, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); chev(x, K.a, -0.09, 0.09, 0.3); chev(x, K.a, 0.025, 0.022, 0.3); chev(x, K.a, 0.075, 0.6, 0.3); chev(x, '#dfe3e2', 0.2, 0.022, 0.3); grooves(x, 0.07); for(const a of [-0.14, -0.05, 0.05, 0.14]){ x.fillStyle = '#e8ebea'; x.beginPath(); x.arc(a, -0.045 + Math.abs(a)*0.3, 0.011, 0, 7); x.fill(); } }); text(x, nm, 0, -0.445, 0.034, 0.2, K.ink, 0, false); },
    bot(x, K, nm){ box(x, K.a, -0.3, -0.6, 0.6, 0.62); chev(x, K.b, -0.15, 0.09, 0.3); chev(x, K.a, -0.04, 0.03, 0.3); chev(x, K.b, 0.0, 0.7, 0.3); chev(x, K.a, 0.06, 0.03, 0.3); chev(x, K.a, 0.43, 0.035, 0.3); text(x, nm, 0, -0.36, 0.05, 0.27, K.ink, 0, false); text(x, 'FOIL', 0, -0.305, 0.028, 0.1, K.ink, 0, false); }},
  arm: {top(x, K, nm){ inPad(x, K.shape, 0.02, -0.29, 0.52, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); chev(x, '#3a3d43', 0.24, 0.6, -0.55); chev(x, '#23252a', 0.16, 0.6, 0.4); grooves(x, 0.12); }); for(const d of [-1, 1]) for(let i = 0; i < 26; i++) box(x, 'rgba(20,22,26,.55)', d*0.055 - 0.002, -0.24 + i*0.014, 0.004, 0.004); for(const d of [-1, 1]) box(x, K.b, d*0.045 - 0.002, 0.24, 0.004, 0.22); text(x, nm, 0, -0.37, 0.036, 0.23, K.ink, 0, false); box(x, '#e0342c', -0.03, -0.335, 0.06, 0.006); },
    bot(x, K, nm){ text(x, nm, 0, -0.2, 0.09, 0.5, K.ink, UP, false); box(x, K.b, -0.3, 0.075, 0.6, 0.012); box(x, '#e0342c', -0.3, 0.092, 0.6, 0.005); }},
  code: {top(x, K){ inPad(x, K.shape, 0.02, -0.52, 0.52, x => box(x, K.pad, -0.3, -0.6, 0.6, 1.2)); for(let i = 0; i < 18; i++){ const z = -0.43 + i*0.0465, o = Math.min(0.165, halfOf(K.shape, z/0.54) - 0.05); for(const d of [-1, 1]) box(x, K.a, d > 0 ? 0.045 : -o, z, o - 0.045, 0.0048); }
      glyphs(x, 'CODE FOILS', -0.072, 0.43, 0.0105, 0.016, 0.0022, 0.004, '#7c848e'); },
    bot(x, K){ x.strokeStyle = K.ink; x.lineWidth = 0.013; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-0.018, -0.402); x.lineTo(-0.108, -0.402); x.lineTo(-0.108, -0.352); x.lineTo(-0.018, -0.352); x.stroke();
      poly(x, K.a, [[-0.002, -0.41], [0.008, -0.344], [0.128, -0.344]], [[0.016, -0.387], [0.021, -0.36], [0.069, -0.36]]); glyphs(x, 'CODE FOILS', -0.114, -0.326, 0.0185, 0.022, 0.0034, 0.006, K.ink);
      glyphs(x, 'DOCK', -0.031, -0.06, 0.0125, 0.017, 0.0022, 0.004, K.ink); glyphs(x, '10L', -0.0225, -0.033, 0.0125, 0.017, 0.0022, 0.004, K.ink); for(let i = 0; i < 14; i++) box(x, 'rgba(180,188,198,.6)', -0.012, 0.2 + i*0.017, i % 2 ? 0.014 : 0.024, 0.0018); }},
  fone: {top(x, K, nm){ for(const d of [-1, 1]){ const g = x.createLinearGradient(0, -0.07, 0, 0.12); g.addColorStop(0, '#17191d'); g.addColorStop(1, 'rgba(23,25,29,0)'); x.fillStyle = g; x.fillRect(d > 0 ? 0.15 : -0.3, -0.07, 0.15, 0.19); } inPad(x, K.shape, 0.03, -0.32, 0.45, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); grooves(x, 0.05); }); box(x, '#bdb3a4', -0.15, 0.08, 0.3, 0.004); text(x, nm, 0, -0.37, 0.036, 0.17, K.ink); box(x, K.a, -0.02, 0.465, 0.07, 0.01); },
    bot(x, K, nm){ for(const d of [-1, 1]){ const g = x.createLinearGradient(0, -0.07, 0, 0.14); g.addColorStop(0, '#17191d'); g.addColorStop(1, 'rgba(23,25,29,0)'); x.fillStyle = g; x.fillRect(d > 0 ? 0.165 : -0.3, -0.07, 0.135, 0.21); } text(x, nm, 0, -0.32, 0.06, 0.25, K.ink); box(x, '#2b323b', -0.04, -0.12, 0.08, 0.1); x.save(); x.rotate(-0.06); box(x, K.a, -0.055, -0.035, 0.11, 0.018); x.restore(); text(x, 'PUMP', 0, 0.02, 0.026, 0.13, K.ink); }},
  duo: {top(x, K, nm){ brush(x, '#4f5c6c', '#b9c4cf'); inPad(x, K.shape, 0.022, -0.35, 0.5, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); for(let i = -40; i < 40; i++) box(x, 'rgba(0,0,0,.18)', i*0.0085, -0.6, 0.0026, 1.2); }); box(x, K.b, -0.022, -0.33, 0.044, 0.02); x.strokeStyle = K.b; x.lineWidth = 0.004; for(const i of [0, 1]){ x.beginPath(); x.moveTo(-0.035, 0.4 + i*0.022); x.lineTo(0.035, 0.36 + i*0.022); x.stroke(); } box(x, K.b, -0.3, 0.515, 0.6, 0.06); text(x, nm, 0, -0.415, 0.034, 0.22, K.ink, 0, false); },
    bot(x, K, nm){ brush(x, '#4f5c6c', '#b9c4cf'); inPad(x, K.shape, 0.03, -0.54, 0.54, x => { box(x, K.a, -0.3, -0.6, 0.6, 1.2); brush(x, '#2f9dbb', '#8fe0f2'); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 0.004; for(const i of [0, 1, 2]){ x.beginPath(); x.moveTo(-0.2, 0.08 + i*0.05); x.lineTo(0.2, -0.12 + i*0.05); x.stroke(); } }); box(x, K.b, -0.3, 0.515, 0.6, 0.06); text(x, nm, 0, -0.33, 0.05, 0.3, '#14222b', 0, false); text(x, 'PUMP', 0, -0.27, 0.022, 0.12, '#14222b', 0, false); }},
  srk: {top(x, K, nm){ inPad(x, K.shape, 0.012, -0.54, 0.54, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); [0.02, 0.13, 0.235, 0.34, 0.44].forEach((z, i) => box(x, K.a, -0.3, z, 0.6, i ? 0.055 : 0.06)); }); text(x, nm, 0, 0.051, 0.036, 0.2, '#16181b', 0, false); text(x, 'PUMP BOARD', 0, 0.512, 0.014, 0.16, K.a, 0, false); },
    bot(x, K, nm){ box(x, K.a, -0.036, -0.6, 0.072, 0.66); box(x, K.base, -0.017, -0.2, 0.006, 0.26); box(x, K.base, 0.011, -0.2, 0.006, 0.26); text(x, nm, 0, -0.36, 0.05, 0.24, '#16181b', DN, false); }},
  nor: {top(x, K, nm){ brush(x, '#14647c', '#7fdcee'); inPad(x, K.shape, 0.024, -0.24, 0.52, x => { box(x, K.pad, -0.3, -0.6, 0.6, 1.2); grooves(x, 0.12); }); for(const z of [-0.16, -0.12, -0.08]) { rr(x, -0.065, z, 0.13, 0.014, 0.006); x.fillStyle = '#121d25'; x.fill(); } text(x, nm, 0, -0.36, 0.042, 0.22, K.ink, 0, false); },
    bot(x, K, nm){ brush(x, '#0f4a5e', '#7fdcee'); text(x, nm, 0, -0.2, 0.12, 0.56, K.ink, DN, false); }}};

function paintBoard(k, br, kit){ const W = k.width/2, H = k.height, c = k.getContext('2d'), nm = br.n.toUpperCase(), s = kit.shape; c.fillStyle = kit.base; c.fillRect(0, 0, k.width, H);
  const grain = x => { let q = 7; const rnd = () => (q = (q*16807) % 2147483647)/2147483647; x.lineWidth = 0.0011; for(let i = 0; i < 74; i++){ const X = -0.23 + i*0.0063, kx = X < 0 ? -0.11 : 0.11, kz = X < 0 ? -0.12 : 0.2; x.strokeStyle = `rgba(38,92,48,${0.14 + 0.22*rnd()})`; x.beginPath(); for(let j = 0; j <= 44; j++){ const z = -0.55 + j*0.025, d = X - kx, p = Math.exp(-(((z - kz)/0.17)**2))*0.022*Math.sign(d || 1)*Math.exp(-Math.abs(d)/0.05), y = X + p + 0.0035*Math.sin(z*7 + i*0.35); j ? x.lineTo(y, z) : x.moveTo(y, z); } x.stroke(); } };
  /* DESSUS : le nez est en haut */
  const own = OWN[br.k];
  face(k, 0, 0, W, H, BW, L, x => {
    if(own){ own.top(x, kit, nm); return; }
    if(kit.look === 'wood'){ grain(x); x.fillStyle = kit.a; x.fillRect(-0.02, -0.6, 0.04, 1.2); text(x, nm, 0, 0.2, 0.017, 0.09, kit.ink, 0, false); return; }
    /* le pad suit le contour de la planche, 2,5 cm à l'intérieur */
    x.save(); x.beginPath(); const out = v => { const p = v < 0 ? s.pn : s.pt; return (s.w - 0.026)*Math.pow(Math.max(0, 1 - Math.abs(v)**p), 1/p)*(1 - s.waist*Math.exp(-(((v - 0.02)/0.3)**2)))*(0.99 - 0.07*Math.max(0, v)); };
    for(let i = 0; i <= 80; i++){ const v = Math.sin((i/80 - 0.5)*Math.PI); x.lineTo(out(v), v*0.505); } for(let i = 80; i >= 0; i--){ const v = Math.sin((i/80 - 0.5)*Math.PI); x.lineTo(-out(v), v*0.505); } x.closePath(); x.fillStyle = kit.pad; x.fill(); x.clip();
    x.fillStyle = 'rgba(0,0,0,.2)'; if(kit.look === 'split') for(let i = -40; i < 40; i++) x.fillRect(i*0.0085, -0.6, 0.0026, 1.2); else if(kit.look !== 'raw') for(let i = -62; i < 62; i++) x.fillRect(-0.3, i*0.0095, 0.6, 0.0024);
    x.restore();
    if(kit.look === 'raw'){ x.fillStyle = kit.ink; x.fillRect(-0.125, -0.285, 0.25, 0.005); x.fillRect(-0.135, 0.32, 0.27, 0.005); text(x, nm, 0, -0.02, 0.046, 0.26, kit.ink, 0, false); }
    else if(kit.look === 'split'){ x.fillStyle = kit.ink; rr(x, -0.05, -0.452, 0.1, 0.006, 0.003); x.fill(); for(const d of [-1, 1]){ rr(x, d*0.105 - 0.075, -0.004, 0.15, 0.008, 0.004); x.fill(); } text(x, nm, 0, -0.482, 0.024, 0.16, kit.ink, 0, false); }
    else { text(x, nm, 0, -0.33, 0.042, 0.27, kit.ink); x.fillStyle = kit.a; x.fillRect(-0.135, -0.29, 0.18, 0.009); x.fillStyle = kit.b; x.fillRect(0.05, -0.29, 0.085, 0.009); x.fillStyle = kit.ink; for(const [a, b] of [[0, 0.2], [-0.05, 0.25], [0.05, 0.25], [0, 0.3], [-0.05, 0.35], [0.05, 0.35]]){ x.fillRect(a - 0.007, b - 0.0012, 0.014, 0.0024); x.fillRect(a - 0.0012, b - 0.007, 0.0024, 0.014); } } });
  /* DESSOUS */
  face(k, W, 0, W, H, BW, L, x => {
    if(own && own.bot) own.bot(x, kit, nm);
    else if(kit.look === 'wood'){ grain(x); x.fillStyle = kit.a; x.fillRect(-0.02, -0.6, 0.04, 1.2); text(x, nm, 0, -0.22, 0.06, 0.34, kit.ink, 0, false); }
    else if(kit.look === 'split'){ x.strokeStyle = 'rgba(27,37,54,.16)'; x.lineWidth = 0.0012; for(let i = 0; i < 26; i++){ x.beginPath(); x.moveTo(-0.3 + i*0.02, -0.6); x.lineTo(0.1 + i*0.024, 0); x.stroke(); } x.fillStyle = kit.b; x.fillRect(-0.3, 0, 0.6, 0.7); text(x, nm, 0, -0.24, 0.085, 0.32, kit.ink); x.fillStyle = kit.a; x.fillRect(-0.3, -0.006, 0.6, 0.012); text(x, 'PUMP', 0, 0.075, 0.03, 0.2, '#f1f4f7', 0, false); }
    else if(kit.look === 'raw'){ text(x, nm, 0, -0.33, 0.055, 0.3, kit.ink, 0, false); text(x, 'PUMP FOIL', 0, -0.27, 0.024, 0.24, kit.ink, 0, false); }
    else { x.fillStyle = kit.a; x.fillRect(-0.3, -0.16, 0.6, 0.15); x.fillStyle = kit.b; x.fillRect(-0.3, 0.012, 0.6, 0.045); text(x, nm, 0, -0.085, 0.07, 0.34, inkOn(kit.a)); text(x, 'PUMP', 0, -0.33, 0.1, 0.3, kit.ink); }
    /* les deux rails où se visse le mât */
    if(own && own.rails) return; x.fillStyle = '#0b0d11'; for(const d of [-1, 1]){ rr(x, d*0.045 - 0.006, 0.25/AR - 0.13, 0.012, 0.25, 0.006); x.fill(); } }); }

/* mâts d'après les vrais : y = -0.38 en haut (platine), 0.38 en bas (fuselage) */
const MAST = {
  ens(x){ const line = (c, a, b, d, e) => { x.strokeStyle = c; x.lineWidth = 0.0011; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }; bigE(x, 0.043, -0.188, 0.13, 0.092, 0.021, 0.87); line('#e0641f', -0.02, -0.29, 0.042, -0.221); line('#e6c81c', 0.03, -0.236, 0.06, -0.202); line('#e6c81c', 0.062, -0.245, 0.03, -0.207); line('#b5391f', 0.03, -0.207, -0.03, -0.136);
    tag(x, 'ENSIS', 0.016, -0.27, 0.0135, '#c9ccd0', 0.87); text(x, 'MANIAC', 0.0, -0.234, 0.011, 0.05, '#b9bdc2', 0.87, false); text(x, 'Carbon 75', -0.004, -0.215, 0.0065, 0.036, '#a4a8ad', 0.87, false); swiss(x, 0.004, 0.31, 0.021); box(x, '#8b8f95', -0.02, 0.35, 0.048, 0.0009); for(let i = 0; i < 9; i++) box(x, '#8b8f95', -0.02 + i*0.0059, 0.348, 0.0009, 0.005); },
  arm(x, K, nm){ text(x, nm, 0, -0.268, 0.017, 0.105, '#eef0f2', 0, false); x.fillStyle = '#eef0f2'; x.beginPath(); x.moveTo(-0.022, -0.285); x.lineTo(-0.006, -0.325); x.lineTo(0.006, -0.325); x.lineTo(0.022, -0.285); x.closePath(); x.fill(); x.fillStyle = '#e0342c'; x.beginPath(); x.moveTo(-0.009, -0.285); x.lineTo(0, -0.304); x.lineTo(0.009, -0.285); x.closePath(); x.fill();
    for(const [y, q] of [[-0.246, 1], [0.3, -1]]){ box(x, '#e0342c', -0.1, y - 0.0015*q, 0.2, 0.004); box(x, '#eef0f2', -0.1, y + 0.0035*q, 0.2, 0.004); }
    for(let j = 0; j < 11; j++){ const h = 0.006 + 0.018*Math.sin(Math.PI*(j + 0.4)/10.8); box(x, '#eef0f2', -0.1, -0.198 + j*0.0455 - h/2, 0.2, h); } },
  gng(x){ const T = '#4fd6e0'; x.fillStyle = T; x.beginPath(); x.moveTo(-0.017, -0.305); x.lineTo(-0.004, -0.297); x.lineTo(-0.003, -0.302); x.quadraticCurveTo(0.012, -0.291, 0.012, -0.277); x.arc(0, -0.277, 0.012, 0, Math.PI*0.95); x.quadraticCurveTo(-0.013, -0.29, -0.017, -0.305); x.closePath(); x.fill(); x.fillStyle = '#1e2229'; x.beginPath(); x.ellipse(0, -0.279, 0.0045, 0.008, -0.35, 0, 7); x.fill();
    text(x, 'GONG', 0, -0.252, 0.017, 0.062, T, 0, false); text(x, '70', 0, -0.186, 0.012, 0.03, '#737981', 0, false); text(x, 'CARBON', 0, -0.171, 0.0105, 0.05, '#eef1f4', 0, false); text(x, 'PERF SERIES', 0, -0.16, 0.005, 0.04, '#737981', 0, false);
    x.strokeStyle = 'rgba(200,206,212,.6)'; x.lineWidth = 0.0009; for(const q of [1, -1]){ x.beginPath(); x.moveTo(0, -0.173 - q*0.05); x.lineTo(0, -0.173 - q*0.034); x.lineTo(-q*0.012, -0.173 - q*0.022); x.stroke(); } },
  tak(x){ for(let i = 0; i < 54; i++) box(x, i % 3 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.07)', -0.1, -0.38 + i*0.0142, 0.2, 0.0022);
    [...'TAKOON'].forEach((c, i) => text(x, c, (i - 2.5)*0.0125, -0.255, 0.013, 0.012, '#f1f3f5', 0, false)); box(x, '#f1f3f5', -0.01, -0.238, 0.02, 0.0014); text(x, 'CARBON 13', 0, -0.228, 0.0075, 0.045, '#d5d9dd', 0, false); text(x, 'TYPE 75', 0, -0.217, 0.0065, 0.035, '#d5d9dd'); },
  alp(x, K, nm, side){ const B = '#2aa7ea', R = '#e23a30', W = '#f2f4f7';
    if(side){ poly(x, R, [[0.039, -0.25], [0.036, -0.218], [-0.028, -0.135], [-0.024, -0.18]]); poly(x, B, [[0.047, -0.3], [0.042, -0.252], [-0.022, -0.168], [-0.018, -0.213]]);
      text(x, 'FOIL', 0.008, -0.24, 0.04, 0.165, W, UP); text(x, 'ALPINE', 0.008, -0.046, 0.04, 0.285, B, UP); text(x, 'HIGH PERFORMANCE HYDROFOIL', 0.041, -0.03, 0.0075, 0.2, W, UP, false);
      text(x, 'MADE', -0.02, -0.342, 0.0085, 0.03, B); text(x, 'IN', 0.0015, -0.342, 0.0085, 0.012, W); text(x, 'FRANCE', 0.027, -0.342, 0.0085, 0.037, R); }
    else { poly(x, R, [[-0.028, -0.232], [-0.024, -0.195], [0.044, -0.118], [0.041, -0.163]]); poly(x, B, [[-0.032, -0.283], [-0.03, -0.232], [0.038, -0.154], [0.036, -0.2]]);
      text(x, 'ALPINE', 0.008, -0.17, 0.04, 0.285, W, DN); text(x, 'FOIL', 0.008, 0.025, 0.04, 0.165, B, DN); text(x, 'HIGH PERFORMANCE HYDROFOIL', -0.024, -0.13, 0.0065, 0.2, W, DN, false);
      text(x, 'RSS', 0.004, -0.342, 0.0095, 0.03, W); text(x, 'HAWK', 0.002, 0.3, 0.011, 0.045, W); box(x, R, 0.026, 0.295, 0.009, 0.01); text(x, 'CARBON', 0.006, 0.316, 0.009, 0.045, B, 0, false); } },
  afs(x, K, nm){ text(x, nm, -0.018, -0.225, 0.03, 0.165, '#eef0f2', DN); text(x, 'ALIEN FOILING SYSTEM', -0.041, -0.225, 0.0085, 0.16, '#d5d9dd', DN); text(x, 'HM CARBON 80', -0.031, -0.105, 0.007, 0.055, '#9aa0a8', DN, false); },
  code(x, K){ const P = (c, L) => { x.fillStyle = c; x.beginPath(); for(const l of L){ l.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); } x.fill('evenodd'); };
    P('#f7871f', [[[0.035, -0.133], [-0.037, -0.179], [0.029, -0.335]], [[0.018, -0.16], [-0.014, -0.186], [0.018, -0.266]]]);
    x.strokeStyle = '#050607'; x.lineWidth = 0.015; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0.032, -0.115); x.lineTo(0.032, 0.069); x.lineTo(-0.025, 0.069); x.lineTo(-0.025, -0.12); x.stroke(); text(x, 'CODE FOILS', 0, -0.352, 0.0075, 0.07, '#f7871f', 0, false); },
  hor(x, K){ x.save(); x.translate(0, -0.12); x.rotate(DN); x.font = '100px Georgia, "Times New Roman", "Noto Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText('H\u03a9RUE').width; x.scale(0.27/w, 0.058/72); x.strokeStyle = K.ink; x.lineWidth = 2.6; x.lineJoin = 'round'; x.strokeText('H\u03a9RUE', 0, 0); x.restore(); text(x, 'UHM 80', 0, 0.045, 0.011, 0.055, K.ink); },
  f4(x, K){ text(x, 'F4', 0, -0.245, 0.085, 0.125, '#ffffff', DN, false); text(x, 'GP SERIES', 0, -0.09, 0.02, 0.155, '#ffffff', DN); text(x, 'RC', 0, 0.015, 0.02, 0.04, K.a, DN); },
  duo(x, K){ x.strokeStyle = K.a; x.lineWidth = 0.0016; for(let i = 0; i < 20; i++){ x.beginPath(); for(let j = 0; j <= 24; j++){ const X = -0.1 + j*0.2/24, Y = -0.33 + i*0.0058 + 0.004*Math.sin(X*70 + i*0.33) + 0.002*Math.sin(X*31 - i*0.5); j ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    box(x, '#f1f3f5', -0.022, -0.302, 0.044, 0.012); text(x, 'DUOTONE', 0, -0.296, 0.0075, 0.038, '#15171a', 0, false);
    x.fillStyle = '#f6f7f8'; for(const q of [[-0.022, 0.011], [-0.007, 0.03]]){ const [a, w] = q; x.beginPath(); if(w < 0.02){ x.moveTo(a, -0.244); x.lineTo(a + w, -0.236); x.lineTo(a + w, -0.216); x.lineTo(a, -0.205); } else { x.moveTo(a, -0.25); x.lineTo(a + w, -0.236); x.lineTo(a + w, -0.212); x.lineTo(a, -0.196); x.lineTo(a, -0.21); x.lineTo(a + w*0.5, -0.224); x.lineTo(a, -0.234); } x.closePath(); x.fill(); }
    text(x, 'SLS', -0.014, -0.168, 0.008, 0.016, K.a); text(x, '2.0', 0.016, -0.168, 0.008, 0.016, K.a, 0, false); text(x, '75', 0.017, -0.156, 0.008, 0.012, K.a, 0, false); box(x, K.a, -0.022, -0.146, 0.044, 0.0012); },
  ket(x, K, nm){ text(x, nm, -0.02, -0.14, 0.036, 0.26, '#eef1f4', UP, false); text(x, 'EVO2', 0.024, -0.225, 0.03, 0.085, '#eef1f4', UP, false); },
  axs(x, K, nm){ text(x, 'POWER CARBON', 0.012, -0.28, 0.009, 0.07, '#ffffff', 0, false); box(x, K.a, -0.024, -0.265, 0.072, 0.2); text(x, nm, 0.012, -0.165, 0.05, 0.18, '#ffffff', UP); text(x, 'HIGH', 0.012, -0.046, 0.014, 0.05, '#ffffff', 0, false); text(x, 'MODULUS', 0.012, -0.029, 0.008, 0.05, '#ffffff', 0, false); },
  sab(x, K, nm){ slash(x, 0, -0.225, 0.62); box(x, K.a, -0.0025, -0.3, 0.005, 0.18); box(x, '#4a4d52', -0.1, -0.118, 0.2, 0.09); text(x, '75', 0, -0.088, 0.024, 0.06, '#15171a', 0, false); text(x, nm, 0, -0.053, 0.012, 0.08, '#15171a', 0, false); text(x, 'PUMP FOIL', 0, 0.3, 0.01, 0.08, K.a); },
  fone(x, K){ text(x, '80', 0.008, -0.27, 0.015, 0.05, '#eef1f4', 0, false); box(x, K.a, -0.006, -0.257, 0.013, 0.004); box(x, '#eef1f4', 0.008, -0.257, 0.014, 0.004); text(x, 'F-one', 0.008, -0.145, 0.04, 0.17, '#e6e8ea', DN, false); }};

function paintMast(k, br, kit){ const W = k.width/2, H = k.height, c = k.getContext('2d'), nm = br.n.toUpperCase(), lite = kit.look === 'split' || kit.look === 'raw' || kit.look === 'wood'; c.fillStyle = '#1e2229'; c.fillRect(0, 0, k.width, H); weave(k, 0, 0, k.width, H);
  for(const i of [0, 1]) face(k, i*W, 0, W, H, MW, MH, x => { if(MAST[br.k]){ MAST[br.k](x, kit, nm, i); return; }
    if(!lite){ x.save(); x.transform(1, 0, 0.35, 1, 0, 0); x.fillStyle = kit.a; x.fillRect(-0.03, 0.17, 0.06, 0.028); x.fillStyle = kit.b; x.fillRect(-0.03, 0.202, 0.06, 0.012); x.restore(); }
    text(x, nm, 0, -0.06, 0.05, 0.4, lite ? (kit.look === 'split' ? kit.a : '#eef1f4') : '#ffffff', -Math.PI/2); text(x, 'PUMP FOIL', 0.036, -0.06, 0.012, 0.3, 'rgba(238,241,244,.75)', -Math.PI/2, false); }); }

/* ailes par gamme : contour (voir plan) ajusté sur les vues de dessus des fabricants, drop = tombée des bouts, flat = bouts qui s'aplatissent, + options de déco. La première ligne qui correspond au nom gagne */
const WING = {
  alp: [[/^RSX Carve/, {n: 2.18, q: 1.15, tip: 0.18, sw: 0.5, curl: 0.4, cp: 5.3}], [/^RSX Ultra/, {n: 1.4, q: 0.95, tip: 0.1, sw: 0.5, curl: 0.12}], [/^RSX 1540/, {n: 1.59, q: 0.76, tip: 0.13, sw: 0.43, curl: 0.27, cp: 3.8, flat: 1}], [/^RSX 1400/, {n: 1.85, q: 1.12, tip: 0.12, sw: 0.41, curl: 0.1, cp: 8.1, flat: 1}], [/^RSX/, {n: 1.68, q: 0.82, tip: 0.18, sw: 0.4, curl: 0.08, cp: 8.6, flat: 1}],
    [/^DK 1240/, {n: 2.38, q: 0.9, tip: 0.31, sw: 0.97, curl: -0.11}], [/^DK 1360/, {n: 2.32, q: 0.97, tip: 0.24, sw: 0.7, curl: 0.05, cp: 4.8}], [/^DK/, {n: 2.13, q: 0.98, tip: 0.18, sw: 0.45, curl: 0.12, cp: 9}],
    [/^DW 1180/, {n: 2.13, q: 0.73, tip: 0.2, sw: 0.89, curl: 0.01, cp: 3.1}], [/^DW 1680/, {n: 2.19, q: 0.9, tip: 0.3, sw: 0.52, curl: 0.17, cp: 2}], [/^DW/, {n: 2.2, q: 0.66, tip: 0.17, sw: 0.76, curl: -0.04, cp: 7.1}], [/./, {n: 1.87, q: 0.61, tip: 0.19, sw: 0.62, curl: 0.18, cp: 7.7}]],
  axs: [[/^Fireball 1[57]/, {n: 1.75, q: 1.29, tip: 0.25, sw: 0.34, curl: 0.13, cp: 2.3}], [/^Fireball/, {n: 2.18, q: 1.17, tip: 0.23, sw: 0.57, curl: -0.13, cp: 2}], [/^Tempo/, {n: 1.34, q: 1, tip: 0.19, sw: 0.24, curl: 0.21, cp: 2.8}], [/^ART Pro/, {n: 2.44, q: 0.93, tip: 0.29, sw: 0.64, curl: -0.15, cp: 2.2}], [/^ART/, {n: 1.98, q: 0.73, tip: 0.1, sw: 0.4}],
    [/^Spitfire/, {n: 2.4, q: 0.67, tip: 0.13, sw: 0.39, curl: 0.01, cp: 2.5}], [/^PNG/, {n: 1.92, q: 0.91, tip: 0.25, sw: 0.48, curl: 0.03, cp: 9}], [/./, {n: 2.12, q: 0.99, tip: 0.23, sw: 0.59, curl: 0.01, cp: 6.6}]],
  gng: [[/^Ypra Surf Free/, {n: 1.54, q: 0.87, tip: 0.22, sw: 0.79, curl: 0.13, cp: 3.2, drop: 0.025, c: 2}], [/^Ypra Surf Fast/, {n: 1.81, q: 0.79, tip: 0.2, sw: 0.59, curl: 0.51, cp: 2, drop: 0.038, c: 2}], [/^Ypra/, {n: 1.62, q: 0.65, tip: 0.19, sw: 0.67, curl: 0.32, cp: 2.5, drop: 0.035, c: 2}], [/^Supra/, {n: 1.78, q: 1.2, tip: 0.23, sw: 0.41, curl: 0.2, cp: 4.8, drop: 0.006, c: 2}],
    [/^Ultra/, {n: 2.04, q: 1.16, tip: 0.16, sw: 0.44, curl: 0.31, cp: 2.1, drop: 0.012, c: 2}], [/^Hyper/, {n: 1.79, q: 1.18, tip: 0.21, sw: 0.39, curl: 0.23, cp: 4.5, drop: 0.008, c: 2}], [/^Veloce XTR/, {n: 1.35, q: 0.86, tip: 0.1, sw: 0.14, curl: 0.24, cp: 2.9, drop: 0.011, c: 2}], [/^Veloce DW/, {n: 1.73, q: 0.81, tip: 0.17, sw: 0.38, curl: 0.28, cp: 5, drop: 0.017, c: 2}],
    [/^Veloce Free/, {n: 1.64, q: 0.92, tip: 0.19, sw: 0.39, curl: 0.27, cp: 4.4, drop: 0.021, c: 1}], [/^Veloce Light/, {n: 1.43, q: 0.89, tip: 0.17, sw: 0.24, curl: 0.31, cp: 4.4, drop: 0.016, c: 1}], [/^Veloce/, {n: 1.78, q: 0.73, tip: 0.14, sw: 0.5, curl: 0.25, cp: 6.1, drop: 0.023}], [/^Trail Atmo/, {n: 2.11, q: 1.18, tip: 0.21, sw: 0.46, curl: 0.09, cp: 7.5, drop: 0.005, c: 1}], [/^Trail/, {n: 1.95, q: 0.56, sw: 0.57, drop: 0.007}],
    [/^Sirus Atmo/, {n: 1.9, q: 0.92, tip: 0.18, sw: 0.59, curl: 0.18, cp: 5, drop: 0.01, c: 1}], [/^Sirus/, {n: 1.62, q: 0.77, tip: 0.18, sw: 0.63, curl: 0.22, cp: 5.4, drop: 0.006}], [/^Fluid/, {n: 1.85, q: 0.78, tip: 0.18, sw: 0.68, curl: 0.19, cp: 3.8, c: 1}], [/^Ascent/, {n: 1.67, q: 0.55, tip: 0.18, sw: 0.73, curl: 0.29, cp: 2.4}], [/^Curve/, {n: 1.72, q: 0.51, tip: 0.07, sw: 0.71, curl: 0.34, cp: 2.1, drop: 0.017}], [/./, {n: 1.86, q: 0.59, tip: 0.15, sw: 0.75, curl: 0.2, cp: 2.1, drop: 0.039}]],
  tak: [[/^Pump Pro/, {n: 1.35, q: 0.86, tip: 0.17, sw: 0.25, curl: 0.28, cp: 3.7, drop: 0.014}], [/^Pump One/, {n: 2.02, q: 0.79, tip: 0.13, sw: 0.31, curl: 0.25, cp: 5.8, drop: 0.015}], [/^Extreme/, {n: 1.35, q: 1.2, tip: 0.24, sw: 0.14, curl: 0.2, cp: 4.5, drop: 0.011}], [/^Pump/, {n: 1.61, q: 0.87, tip: 0.17, sw: 0.49, curl: 0.17, cp: 3.9, drop: 0.017}],
    [/^Flare V2/, {n: 1.76, q: 0.8, tip: 0.17, sw: 0.69, curl: 0.28, cp: 4.8, drop: 0.045}], [/^Flare/, {n: 2, q: 0.76, tip: 0.14, sw: 1.02, curl: 0.15, cp: 2.1, drop: 0.047}], [/^Flow/, {n: 1.35, q: 0.89, tip: 0.11, sw: 0.46, curl: 0.35, cp: 3.3, drop: 0.02}], [/^X-Glide/, {n: 2.21, q: 0.85, tip: 0.19, sw: 0.98, curl: 0.01, cp: 1.5, drop: 0.048}], [/./, {n: 2.36, q: 0.92, tip: 0.21, sw: 0.62, curl: 0.17, cp: 5.4, drop: 0.026}]],
  sab: [[/^Leviathan PRO/, {n: 2.49, q: 0.81, tip: 0.2, sw: 0.8, curl: 0.02, cp: 8.3, lev: 2}], [/^Leviathan/, {n: 2.45, q: 0.65, tip: 0.12, sw: 0.81, curl: 0.02, cp: 8.2, lev: 1}], [/FreeMove 1155/, {n: 1.68, q: 0.43, sw: 0.42, curl: 0.26, cp: 5.6}], [/FreeMove/, {n: 1.4, q: 0.75, tip: 0.12, sw: 0.35, curl: 0.2, cp: 7.2, balz: 1}], [/^Blackbird/, {n: 1.2, q: 1.03, tip: 0.25, sw: 0.29, curl: 0.11, cp: 3.7}], [/./, {n: 2.4, q: 0.66, tip: 0.16, sw: 0.64, curl: 0.11, cp: 8.9}]],
  ket: [[/^166/, {n: 1.2, q: 1.04, tip: 0.22, sw: 0.13, curl: 0.22, cp: 4.9, st: 'ld'}], [/^Rage/, {n: 1.2, q: 1.17, tip: 0.22, sw: 0.1, curl: 0.19, cp: 8, st: 'rage'}], [/^Kobun/, {n: 1.2, q: 0.86, tip: 0.18, sw: 0.21, curl: 0.29, cp: 4.9, st: 'kobun'}], [/^LR/, {n: 1.2, q: 0.86, tip: 0.21, sw: 0.26, curl: 0.23, cp: 3.9, st: 'pump'}], [/^Pump/, {n: 2.23, q: 0.7, tip: 0.16, sw: 0.94, curl: -0.1, cp: 6.1, st: 'pump'}],
    [/^Evo/, {n: 1.96, q: 0.68, tip: 0.2, sw: 0.95, curl: -0.16, cp: 2.3, st: 'pump'}], [/^Split/, {n: 1.83, q: 0.71, tip: 0.18, sw: 0.21, curl: 0.2, cp: 9, st: 'split'}], [/^Karve/, {n: 1.74, q: 1.03, tip: 0.28, sw: 0.93, curl: 0.25, cp: 3.4}], [/./, {n: 1.83, q: 0.89, tip: 0.22, sw: 0.61, curl: 0.21, cp: 5.6}]],
  afs: [[/^HA/, {n: 2.14, q: 0.97, tip: 0.22, sw: 0.58, curl: 0.13, cp: 9, bumps: {at: 0.12, per: 0.1, amp: 0.03}}], [/GLT/, {n: 1.78, q: 0.92, tip: 0.27, sw: 0.53, curl: 0.51, cp: 5.1, bumps: {at: 0.12, per: 0.1, amp: 0.03}}], [/./, {n: 1.52, q: 0.84, tip: 0.2, sw: 0.5, curl: 0.41, cp: 4.6, bumps: {at: 0.12, per: 0.1, amp: 0.03}}]],
  ind: [[/^Dolphin [SM]$/, {n: 1.71, q: 0.8, tip: 0.16, sw: 0.37, curl: 0.14, st: 'nu'}], [/^Dolphin/, {n: 2, q: 0.81, tip: 0.14, sw: 0.78, curl: -0.21, cp: 2, st: 'nu'}], [/^Marlin/, {n: 1.96, q: 0.57, tip: 0.12, sw: 0.83, curl: 0.08, cp: 2}], [/^Barracuda/, {n: 1.47, q: 0.6, tip: 0.06, sw: 0.63, curl: 0.15, cp: 8}],
    [/^Condor S/, {n: 1.83, q: 0.72, tip: 0.08, sw: 0.38, curl: 0.12, cp: 8}], [/^Condor M/, {n: 1.7, q: 0.47, sw: 0.74, curl: -0.25, cp: 2}], [/^Condor/, {n: 2.43, q: 0.79, tip: 0.16, sw: 1.03, curl: -0.3, cp: 2}], [/^Manta/, {n: 2.42, q: 0.47, tip: 0.02, sw: 0.85}], [/^Wake/, {n: 2.01, q: 0.56, tip: 0.07, sw: 0.83, curl: -0.3, cp: 2, st: 'wake'}], [/./, {n: 1.7, q: 0.56, sw: 0.55}]],
  arm: [[/^APF/, {n: 1.97, q: 1, tip: 0.32, sw: 0.55, curl: -0.09, cp: 2}], [/^UHA/, {n: 2, tip: 0.05, sw: 0.76}], [/^HA/, {n: 1.68, q: 0.72, tip: 0.23, sw: 0.4, curl: 0.2, cp: 8}], [/./, {n: 1.75, q: 0.64, tip: 0.17, sw: 1.05, curl: -0.1, cp: 2}]],
  f4: [[/Manta/, {n: 1.35, q: 0.99, tip: 0.21, sw: 0.36, curl: 0.6, cp: 2}], [/./, {n: 1.8, q: 0.55, sw: 0.6}]],
  code: [[/^X/, {n: 1.9, sw: 0.84, curl: 0.1}], [/^R /, {n: 1.65, q: 0.55, sw: 0.62, curl: 0.06}], [/^R2/, {n: 1.8, sw: 0.66}], [/^Kanga 2220/, {n: 2.1, sw: 0.6}], [/^Kanga/, {n: 2.1, sw: 0.92}], [/./, {n: 1.95, sw: 0.7}]],
  fone: [[/^Eagle X/, {n: 1.03, q: 0.7, tip: 0.17, sw: 0.35, curl: 0.4, cp: 2}], [/^Eagle/, {n: 1.78, q: 0.72, tip: 0.07, sw: 1, curl: -0.02, cp: 2}], [/^Seven/, {n: 1.48, q: 0.68, tip: 0.14, sw: 0.7, curl: 0.12, cp: 2}], [/^Momentum/, {n: 0.9, q: 0.86, tip: 0.2, sw: 0.57, curl: 0.25}], [/^Sushi/, {n: 1.7, q: 0.72, tip: 0.18, sw: 0.86, curl: 0.1, cp: 2}], [/^Jam/, {n: 2.1, tip: 0.12, sw: 0.97}], [/./, {n: 1.95, tip: 0.12, sw: 1}]],
  duo: [[/^Glide/, {n: 1.05, q: 1.08, tip: 0.24, sw: 0.28, curl: 0.32, cp: 2}], [/^AMP/, {n: 1.4, q: 0.86, tip: 0.24, sw: 0.58, curl: 0.02, cp: 2}], [/^Hyper/, {n: 1.8, q: 1.04, tip: 0.24, sw: 0.49, curl: 0.05, cp: 8, gold: true}], [/./, {n: 1.46, q: 0.95, tip: 0.26, sw: 0.79, curl: 0.11, flat: 1}]],
  srk: [[/^PF/, {n: 2.35, q: 0.64, tip: 0.04, sw: 0.8, curl: -0.06, cp: 2}], [/^UHA/, {n: 2.12, q: 0.62, tip: 0.01, sw: 0.82, curl: -0.05, cp: 2, red: true}], [/^DW/, {n: 2.23, q: 0.67, tip: 0.02, sw: 0.8, curl: -0.02, cp: 2, red: true}], [/^HA Lift/, {n: 2.15, q: 0.75, tip: 0.06, sw: 0.93, curl: -0.18, cp: 2}], [/^1350/, {n: 1.97, q: 0.65, tip: 0.01, sw: 1.05, curl: -0.28, cp: 2}], [/^1190/, {n: 2.1, sw: 0.76}], [/./, {n: 2.1, sw: 0.76, red: true}]],
  nor: [[/^Sonar P/, {n: 2.1, sw: 0.56}], [/^Sonar DW/, {n: 1.75, q: 0.54, sw: 0.52}], [/^Sonar HA/, {n: 1.66, q: 0.71, tip: 0.18, sw: 0.95, curl: -0.02, cp: 2}], [/^Sonar SF/, {n: 2, sw: 1}], [/^Sonar MA (1[58]|2)/, {n: 2.2, sw: 0.9}], [/./, {n: 2.2, sw: 0.78}]],
  kt: [[/^Atlas 1/, {n: 2.07, q: 0.69, tip: 0.21, sw: 0.82, curl: -0.1, cp: 2}], [/./, {n: 2.21, q: 0.78, tip: 0.24, sw: 0.72, curl: 0.09, cp: 8.5}]],
  ens: [[/^Flow/, {n: 1.5, q: 0.66, tip: 0.1, sw: 0.47}], [/./, {n: 1.5, q: 0.68, tip: 0.06, sw: 0.5}]],   /* Flow Ace : relevé sur le plan coté */
  hor: [[/./, {n: 1.6, q: 0.7, tip: 0.08, sw: 0.72, curl: 0.5, cp: 3, bumps: {at: 0.2, per: 0.18, amp: 0.085, sharp: true}}]]};
const wingOf = (k, name) => { const l = (WING[k] || []).find(l => l[0].test(name)); return l ? l[1] : {}; };
/* mots de l'aile : gamme et taille séparées (« DW 750 » → DW, 750) */
const split = nm => { const m = nm.match(/^(.*?)\s+((?:\d{3,4}|\d?X*[SML]\+?|\dXL)\b.*)$/i); return m ? [m[1], m[2]] : [nm, '']; };
const CARB = {ens: '#2a3038', code: '#2f2c2b', nor: '#3d464f', ind: '#2a2e33', duo: '#25272a'};
/* déco d'une face : x en mètres, nez en haut. w.T(texte, e, k, hauteur, largeur max, couleur, angle, italique) : e = -1..1 le long de l'aile, k = 0..1 dans la corde */
const DECO = {
  ens(x, w){ const c = w.c(0.7), h = c*0.95; bigE(x, w.X(0.7) + h/2, w.y(0.7, 0.42), c*0.9, h, c*0.17, DN); const e = 0.7 - h/w.b - 0.046/w.b; tag(x, 'ENSIS', w.X(e), w.y(e, 0.46), Math.min(0.0125, w.c(e)*0.13), '#c3cbd4', DN);
    const f = e - 0.054/w.b; x.strokeStyle = '#e6b81c'; x.lineWidth = 0.001; x.beginPath(); x.moveTo(w.X(f) + 0.0085, w.y(f, 0.95)); x.lineTo(w.X(f) + 0.0165, w.y(f, 0.3)); x.stroke(); w.T(w.fam.replace(' Ace', '').toUpperCase(), f, 0.36, 0.0105, w.c(f)*0.42, '#c3cbd4', DN, false);
    x.save(); x.translate(w.X(f), w.y(f, 0.74)); x.rotate(DN); const l = w.c(f)*0.26; poly(x, ACE(x, -l/2, 0, l/2, 0), [[-l/2, 0.0068], [-l/2 + 0.002, -0.0068], [l/2, -0.0068], [l/2 - 0.002, 0.0068]]); text(x, 'ACE', 0, 0, 0.009, l*0.8, '#ffffff'); x.restore();
    w.T(w.size, f - 0.036/w.b, 0.5, 0.011, w.c(f)*0.4, '#c3cbd4', DN, false); swiss(x, w.X(-0.09), w.y(-0.09, 0.6), 0.019); },
  alp(x, w){ if(!w.up) return; const B = '#38a3e6', R = '#e5322d', W = '#f4f7fb', dw = w.fam === 'DW', dk = w.fam === 'DK', reg = w.fam === 'Regata', old = /^(750|1180)$/.test(w.size), tri = dk && w.size === '1499', L = [...(dw || dk ? w.fam + (dk && !tri ? ' ' : '') + w.size : reg ? 'REGATA' : 'RSX')], h = dw || dk ? 0.017 : 0.0135, st = h*0.86;
    /* petit nom couché le long du bord d'attaque, près du bout gauche ; le dessous est en carbone nu */
    const e0 = -0.93, n = L.length + (dw ? 0.45 : 0), col = i => dw ? (old && !i ? B : W) : dk ? (tri ? [B, R][i] || W : W) : reg ? (i ? W : B) : [B, R, W][i]; let u = 0; L.forEach((c, i) => { const q = c === 'W' ? 1.45 : 1, e = e0 + (u + q/2)*st/(w.b/2), a = w.slope(e); text(x, c, w.X(e) - Math.sin(-a)*h*0.95, w.y(e, 0) + h*0.95, h, st*q, col(i), a); u += q; });
    if((dw && old) || reg){ const e = e0 + n*st/w.b, a = w.slope(e); text(x, reg ? 'performance' : 'High Performance', w.X(e) + 0.004, w.y(e, 0) + h*2.1, h*0.5, n*st*0.9, R, a, false); }
    if(reg || (dw && /^(980|1370)$/.test(w.size))) text(x, 'RTeam', w.X(0.86), w.y(0.86, 0) + h*0.95, h*0.75, 0.05, W, w.slope(0.86));
    if(/Ultra/.test(w.fam)){ const e = e0 + (n*st + 0.024)/(w.b/2); text(x, 'ULTRA', w.X(e), w.y(e, 0) + h*1.05, h*0.8, 0.04, W, w.slope(e), false); } },
  axs(x, w){ const h = w.c0; box(x, '#e2242f', w.X(-0.24) - h*0.24, w.y(0.24, 0.42) - h*0.1, h*0.48, h*0.2); w.T('AXIS', -0.24, 0.42, h*0.14, h*0.42, '#ffffff'); w.T(w.fam.toUpperCase(), 0.24, 0.35, h*0.12, h*0.5, '#f1f3f5', 0, false); w.T(w.size, 0.24, 0.5, h*0.1, h*0.4, '#d5d9dd', 0, false); },
  gng(x, w){ const c = ['#f4f6f8', '#5fe3ea', '#d83fc0'][w.o.c || 0]; if(!w.up){ [...'GONG'].forEach((l, i) => text(x, l, w.X((i - 1.5)*0.24), w.y((i - 1.5)*0.24, 0.5), w.c0*0.2, w.c0*0.25, c, 0, false)); return; }
    /* goutte penchée, pointe en bas à gauche, coupée d'un trait */
    const q = Math.min(0.016, w.c(0.72)*0.23), a = w.X(-0.72), y = w.y(-0.72, 0.46); x.save(); x.translate(a, y); x.rotate(0.55); x.strokeStyle = c; x.lineWidth = q*0.46; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, q*1.55); x.lineTo(-q*0.83, q*0.36); x.arc(0, -q*0.12, q*0.96, Math.PI*0.83, Math.PI*2.17); x.closePath(); x.stroke(); x.restore(); box(x, '#20242b', a - q*0.12, y + q*0.45, q*0.24, q*0.75);
    w.T(w.fam.replace(/ Atmo Team/, '').toUpperCase(), 0.72, 0.36, 0.0075, 0.062, c, 0, false); w.T(w.size + ' ' + Math.round(w.b*100), 0.72, 0.36 + 0.011/w.c(0.72), 0.0062, 0.03, '#c5cad0', 0, false);
    x.strokeStyle = c; x.lineWidth = 0.0011; for(const d of [-1, 1]){ const k = 0.86; x.beginPath(); x.moveTo(w.X(d*0.07), w.y(0.07, k)); x.lineTo(w.X(d*0.17), w.y(0.17, k)); x.lineTo(w.X(d*0.19), w.y(0.19, 0.95)); x.stroke(); } },
  tak(x, w){ [...'TAKOON'].forEach((c, i) => text(x, c, w.X(0.24) + (i - 2.5)*0.0165, w.y(0.24, 0.5), 0.0105, 0.012, '#eef1f4', 0, false));
    /* à gauche : la gamme, la taille dans un parallélogramme blanc, deux petites lignes */
    const n = w.fam === 'Extreme' ? 'Pump Extreme' : w.fam, a = w.X(-0.29), y = w.y(-0.27, 0.5); text(x, n, a - 0.026, y, 0.0125, 0.056, '#ffffff'); poly(x, '#ffffff', [[a + 0.0075, y - 0.0058], [a + 0.034, y - 0.0058], [a + 0.0315, y + 0.0058], [a + 0.005, y + 0.0058]]); text(x, w.size, a + 0.0195, y, 0.0085, 0.021, '#171b21');
    for(let i = 0; i < 2; i++) box(x, 'rgba(238,241,244,.6)', a + 0.039, y - 0.0034 + i*0.0052, i ? 0.013 : 0.017, 0.0012); },
  sab(x, w){ const R = '#e2342f', q = w.c(0.7), bar = e => { x.save(); x.translate(w.X(e), w.y(e, 0.5)); x.rotate(0.5); poly(x, '#f4f6f8', [[-q*0.17, -q*0.3], [-q*0.02, -q*0.3], [-q*0.02, q*0.2], [-q*0.17, q*0.05]], [[q*0.17, q*0.3], [q*0.02, q*0.3], [q*0.02, -q*0.2], [q*0.17, -q*0.05]]); box(x, '#171a1f', -q*0.035, -q*0.45, q*0.07, q*0.9); box(x, R, -q*0.018, -q*0.42, q*0.036, q*0.84); x.restore(); };
    if(w.o.lev){ bar(-0.76); w.T(w.o.lev === 2 ? 'PRO' : 'LEVIATHAN', 0.11, 0.48, w.o.lev === 2 ? 0.026 : 0.013, w.c0*0.8, w.o.lev === 2 ? '#f4f6f8' : R, UP); w.T(w.size, 0.86, 0.5, 0.012, 0.045, R); }
    else { if(w.o.balz && !w.up){ w.T('BALZ', 0, 0.5, w.c0*0.5, w.b*0.4, '#eef1f4', 0, false); return; } bar(0.47); for(const e of [-0.15, -0.3]) box(x, '#eef1f4', w.X(e) - 0.0012, w.y(e, 0.06), 0.0024, w.c(e)*0.88); box(x, 'rgba(255,255,255,.07)', w.X(-0.3), w.y(-0.3, 0.06), 0.075*w.b, w.c(0.3)*0.88); w.T(w.o.balz ? 'BALZ FW' : w.fam.split(' ')[0].toUpperCase(), -0.245, 0.5, 0.0125, w.c0*0.75, R, UP); w.T(w.size, -0.195, 0.5, 0.011, w.c0*0.5, R, UP); } },
  ket(x, w){ const C = '#d9ecf4', st = w.o.st; w.T('KETOS FOIL', 0.86, 0.5, 0.007, 0.065, C, 0, false); for(let i = 0; i < 4; i++) box(x, 'rgba(217,236,244,.75)', w.X(-0.89), w.y(-0.89, 0.3) + i*0.0042, i % 2 ? 0.013 : 0.018, 0.0013);
    const col = (t, e, h, k = 0.5) => w.T(t, e, k, h, w.c(e)*0.8, C, UP, false);
    if(st === 'pump'){ col('PUMP', -0.33, 0.03); col(w.nm.toUpperCase().replace('PUMP ', ''), -0.33 + 0.058/w.b, 0.021); } else if(st === 'split'){ col('SPLIT', -0.35, 0.026); col('Core', -0.35 + 0.044/w.b, 0.016); col(w.size + 'L', -0.47, 0.012); col(w.size + 'R', 0.47, 0.012); }
    else if(st === 'kobun'){ [...'コブン'].forEach((c, i) => text(x, c, w.X(-0.38), w.y(-0.38, 0.27) + i*w.c(0.38)*0.24, w.c(0.38)*0.2, 0.017, C, 0, false)); col(w.nm.replace(/\D/g, ''), -0.38 + 0.05/w.b, 0.019, 0.55); } else if(st === 'rage'){ const h = w.c(0.52)*0.31; w.T('RA', -0.53, 0.3, h, 0.05, '#a9e2f3', 0, false); w.T('GE', -0.53, 0.68, h, 0.05, '#a9e2f3', 0, false); }
    else if(st === 'ld') for(let i = 0; i < 9; i++) for(let j = 0; j < 3; j++) for(const d of [-1, 1]) if((i*5 + j*3) % 4 < 2) box(x, 'rgba(0,0,0,.5)', w.X(d*(0.42 + i*0.045)) - w.b*0.011, w.y(0.42 + i*0.045, j/3), w.b*0.0225, w.c(0.42 + i*0.045)/3); },
  afs(x, w){ const h = w.c0, g = /GLT/.test(w.nm); w.T('AFS', g ? 0.3 : -0.3, g ? 0.25 : 0.52, h*(g ? 0.17 : 0.26), h*0.7, '#f4f6f8'); if(/^HA/.test(w.fam)){ w.T('ADVANCED', -0.3, 0.76, h*0.1, h*0.5, '#e5322d'); w.T('HA', 0.25, 0.55, h*0.34, h*0.5, '#f4f6f8'); w.T('ULTRA', 0.25 + 0.95*h/w.b, 0.45, h*0.14, h*0.45, '#f4f6f8', 0, false); w.T(w.size, 0.25 + 0.95*h/w.b, 0.66, h*0.14, h*0.4, '#f4f6f8', 0, false); }
    else { w.T(w.fam.toUpperCase(), 0.3, 0.45, h*0.14, h*0.62, '#f4f6f8'); w.T(w.size, 0.28, 0.63, h*0.14, h*0.4, '#c9ced4'); if(!/GLT/.test(w.nm)) w.T('R', 0.28 + 0.66*h/w.b, 0.63, h*0.14, h*0.2, '#f08a2c'); } },
  ind(x, w){ const G = '#3ed63a', st = w.o.st; if(st === 'wake'){ const C = '#2ea9cf'; for(const d of [-1, 1]){ poly(x, C, [[w.X(d*0.86), -w.D], [w.X(d*1.01), -w.D], [w.X(d*1.01), w.D], [w.X(d*0.92), w.D]]); for(let i = 0; i < 3; i++){ const e = 0.825 - i*0.045; poly(x, C, [[w.X(d*e), -w.D], [w.X(d*(e + 0.018)), -w.D], [w.X(d*(e + 0.078)), w.D], [w.X(d*(e + 0.06)), w.D]]); } } x.strokeStyle = '#d02bb0'; x.lineWidth = 0.0032; x.beginPath(); for(let i = -40; i <= 40; i++) x.lineTo(w.X(i/46), w.y(i/46, 0.16)); x.stroke(); return; }
    const a = w.X(-0.28), y = w.y(-0.28, 0.42), g = st === 'nu' ? '#8b929a' : '#b9bfc6'; x.save(); x.translate(a, y - 0.012); x.rotate(-0.3); x.fillStyle = g; x.beginPath(); x.ellipse(0.004, 0, 0.021, 0.0052, 0, 0, 7); x.fill(); box(x, g, -0.03, -0.0005, 0.03, 0.0011); x.restore(); w.T('INDIANA', -0.28, 0.42 + 0.004/w.c(0.28), 0.011, 0.055, g, 0, false);
    if(st === 'nu') return; if(!w.up) w.T(w.nm.toUpperCase(), 0.25, 0.52, 0.0095, 0.075, G, 0, false); else { x.strokeStyle = 'rgba(185,191,198,.7)'; x.lineWidth = 0.0012; x.beginPath(); for(let i = -34; i <= 34; i++) x.lineTo(w.X(i/50), w.y(i/50, 0.12)); x.stroke(); for(let i = -6; i <= 6; i++) if(i) box(x, G, w.X(i*0.1) - 0.0013, w.y(i*0.1, 0.12) - 0.0013, 0.0026, 0.0026); for(let i = 0; i < 2; i++){ x.strokeStyle = G; x.lineWidth = 0.0022; x.beginPath(); x.moveTo(-0.014, w.y(0, 0.3 + i*0.09)); x.lineTo(0, w.y(0, 0.38 + i*0.09)); x.lineTo(0.014, w.y(0, 0.3 + i*0.09)); x.stroke(); } } const f = (d, e, k) => [w.X(d*e), w.y(e, k)];
    for(const d of [-1, 1]){ poly(x, G, [f(d, 0.8, 0.02), f(d, 1.02, -0.3), f(d, 1.02, 1.3), f(d, 0.93, 0.95), f(d, 0.86, 0.9)]); for(let i = 0; i < 4; i++){ const e = 0.775 - i*0.038; poly(x, G, [f(d, e, 0.06), f(d, e + 0.016, 0.06), f(d, e + 0.066 - i*0.012, 0.9 - i*0.14), f(d, e + 0.046 - i*0.012, 0.9 - i*0.14)]); } } },
  arm(x, w){ const W = '#eef0f2', bar = (e, t, d) => box(x, W, w.X(d*e) - t*w.b/2, w.y(e, 0.04), t*w.b, w.c(e)*0.9);
    [[0.14, 0.036], [0.27, 0.024], [0.4, 0.019], [0.53, 0.016], [0.66, 0.0095], [0.79, 0.007], [0.92, 0.005]].forEach(([e, t]) => { bar(e, t, 1); bar(e, t, -1); });
    const f = (e, k) => [w.X(e), w.y(0, k)]; for(const d of [-1, 1]) poly(x, W, [f(d*0.028, 0.3), f(d*0.055, 0.3), f(d*0.105, 1), f(d*0.05, 1)]); if(!/^UHA/.test(w.nm)) box(x, W, w.X(-0.034), w.y(0, 0.05), 0.034*w.b, w.c0*0.13);
    if(w.up) w.T('ARMSTRONG', -0.53, 0.5, 0.011, w.c(0.53)*0.8, '#14171b', UP, false); else w.T(w.nm, 0.53, 0.5, 0.011, w.c(0.53)*0.7, '#14171b', UP, false); },
  f4(x, w){ w.T(w.nm.toUpperCase(), 0.25, 0.7, Math.min(0.013, w.c0*0.13), w.b*0.2, '#ffffff', 0, false); },
  code(x, w){ },   /* rien sur l'aile : la taille et la gamme sont imprimées sur le fuselage */
  fone(x, w){ const mo = w.fam === 'Momentum', a = w.X(mo ? 0.46 : -0.37), y = w.y(mo ? 0.46 : -0.37, 0.52), q = 0.012; poly(x, '#ffffff', [[a - q*0.5, y - q*0.9], [a + q*1.3, y - q*0.9], [a + q*1.1, y - q*0.35], [a - q*0.02, y - q*0.35], [a - q*0.12, y - q*0.08], [a + q*0.9, y - q*0.08], [a + q*0.7, y + q*0.42], [a - q*0.32, y + q*0.42], [a - q*0.52, y + q*0.95], [a - q*1.1, y + q*0.95], [a - q*0.75, y + q*0.05], [a - q*1.2, y + q*0.05], [a - q*1.05, y - q*0.35], [a - q*0.6, y - q*0.35]]);
    if(mo){ [...'MOMENTUM'].forEach((c, i) => text(x, c, w.X(-0.4) + (i - 3.5)*0.0135, w.y(-0.4, 0.46), 0.0085, 0.009, '#f1f3f5', 0, false)); return; } w.T(w.fam.toUpperCase(), 0.37, 0.44, 0.015, 0.08, '#f1f3f5'); w.T(w.size, 0.37, 0.44 + 0.015/w.c(0.37), 0.0095, 0.03, '#c9ced4', 0, false); },
  duo(x, w){ const g = w.o.gold, T = g ? '#d49a2f' : '#25a9bd', wave = (e0, e1) => { x.save(); x.beginPath(); x.rect(w.X(e0), -w.D, w.X(e1) - w.X(e0), 2*w.D); x.clip(); x.strokeStyle = T; x.lineWidth = 0.0021; for(let i = 0; i < 16; i++){ x.beginPath(); for(let j = 0; j <= 16; j++){ const X = w.X(e0 + (e1 - e0)*j/16); x.lineTo(X, w.y(e0, 0) + i*0.0052 + 0.003*Math.sin(X*110 + i*0.35)); } x.stroke(); } x.restore(); };
    wave(0.46, 0.63); if(!g) wave(-0.62, -0.56); const a = w.X(0.665), y = w.y(0.665, 0.5), q = Math.min(0.5, w.c(0.66)*5.5); poly(x, '#f6f7f8', [[a - 0.016*q*1.2, y - 0.02*q], [a - 0.006*q, y - 0.012*q], [a - 0.006*q, y + 0.01*q], [a - 0.016*q*1.2, y + 0.02*q]]); poly(x, '#f6f7f8', [[a, y - 0.027*q], [a + 0.032*q, y - 0.012*q], [a + 0.032*q, y + 0.012*q], [a, y + 0.028*q], [a, y + 0.013*q], [a + 0.014*q, y], [a, y - 0.011*q]]);
    box(x, '#f1f3f5', w.X(-0.49) - 0.017, w.y(0.49, 0.28) - 0.0042, 0.034, 0.0084); w.T('DUOTONE', -0.49, 0.28, 0.0054, 0.03, '#15171a', 0, false); w.T(w.fam.toUpperCase(), -0.49, 0.28 + 0.011/w.c(0.49), 0.0068, 0.05, T, 0, false); w.T(w.size, -0.49, 0.28 + 0.0205/w.c(0.49), 0.0078, 0.03, g ? '#f1f3f5' : T, 0, false); },
  srk(x, w){ const G = '#93a4ab', B = 0.0062, hatch = (e, wd, sl) => { const X = w.X(e) - wd/2; x.save(); x.beginPath(); x.rect(X, -w.D, wd, 2*w.D); x.clip(); x.strokeStyle = G; x.lineWidth = 0.0019; for(let i = -30; i < 30; i++){ x.beginPath(); x.moveTo(X, i*0.0046); x.lineTo(X + wd, i*0.0046 + sl*wd); x.stroke(); } x.restore(); };
    hatch(-0.2, 0.012, 1); box(x, G, w.X(-0.2) + 0.008, -w.D, 0.013, 2*w.D); w.T('SROKA', -0.2 + 0.029/w.b, 0.5, 0.0075, 0.05, '#20252b', UP); hatch(-0.2 + 0.05/w.b, B, 0);
    hatch(0.15, 0.012, -1); if(w.o.red) box(x, '#e5323a', w.X(0.15) - 0.0115, -w.D, 0.003, 2*w.D); hatch(0.15 + 0.024/w.b, 0.011, 1); w.T(w.nm.toUpperCase(), 0.15 + 0.062/w.b, 0.5, 0.0085, w.c0*0.75, w.o.red ? '#f0565c' : '#c5ced3', UP); hatch(0.15 + 0.092/w.b, B, 0); },
  nor(x, w){ const T = '#3fbf9f'; for(let i = 0; i < 22; i++){ const e = 0.62 + i*0.0172, t = 0.0007 + 0.0042*(i/21)**1.4; for(const d of [-1, 1]) box(x, T, w.X(d*e) - t/2*w.b, -w.D, t*w.b, 2*w.D); }
    box(x, CARB.nor, w.X(0.74) - 0.0085, w.y(0.74, 0.2), 0.017, w.c(0.74)*0.6); w.T('NORTH', 0.74, 0.5, 0.0085, w.c(0.74)*0.55, '#ffffff', UP, false); box(x, CARB.nor, w.X(-0.74) - 0.0085, w.y(0.74, 0.12), 0.017, w.c(0.74)*0.76); w.T(w.nm.toUpperCase(), -0.74, 0.5, 0.0085, w.c(0.74)*0.7, '#f1f3f5', UP, false); },
  kt(x, w){ w.T('KT', -0.24, 0.56, 0.021, 0.05, '#ffffff'); box(x, '#f4f5f6', w.X(0.25) - 0.026, w.y(0.25, 0.56) - 0.008, 0.052, 0.016); w.T(w.nm, 0.25, 0.56, 0.0095, 0.046, '#14171b', 0, false); for(let i = 0; i < 3; i++) box(x, '#8d9299', w.X(0.36), w.y(0.36, 0.46) + i*0.0042, 0.018, 0.0012); const a = w.X(0.5), y = w.y(0.5, 0.5); poly(x, '#c69a4c', [[a - 0.009, y - 0.005], [a, y + 0.001], [a + 0.009, y - 0.005], [a, y + 0.007]]); },
  hor(x, w){ const G = '#d2ba55', a = w.X(-0.24), r = w.c0*0.27, y = w.y(-0.24, 0.46); w.T('KALA ' + w.size, 0.55, 0.52, 0.02, 0.12, G, 0, false); serif(x, 'H\u03a9RUE', a, y + r*0.72, r*2.3, r*0.42, G);
    x.save(); x.beginPath(); x.rect(a - r*1.1, y - r*1.1, r*2.2, r*1.48); x.clip(); x.strokeStyle = G; x.lineWidth = r*0.085; x.beginPath(); x.arc(a, y, r, 0, 7); x.stroke(); x.beginPath(); x.arc(a, y, r, 0, 7); x.clip(); for(let i = 0; i < 4; i++){ x.beginPath(); x.arc(a - r*0.45, y + r*0.05, r*(0.16 + i*0.2), Math.PI*0.9, Math.PI*1.75); x.stroke(); x.beginPath(); x.moveTo(a + r*(0.05 + i*0.22), y + r*0.4); x.quadraticCurveTo(a + r*(0.05 + i*0.22), y - r*0.35, a + r*(0.4 + i*0.22), y - r*0.8); x.stroke(); } x.restore(); }};
const serif = (x, s, a, b, w, h, c) => { x.save(); x.translate(a, b); x.font = 'bold 100px Georgia, "Times New Roman", "Noto Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const m = x.measureText(s).width; x.scale(w/m, h/72); x.fillStyle = c; x.fillText(s, 0, 0); x.restore(); };
function paintWing(k, br, kit, name, b, pl, o){ const W = k.width, H = k.height/2, c = k.getContext('2d'), [fam, size] = split(name); c.fillStyle = CARB[br.k] || '#20242b'; c.fillRect(0, 0, W, k.height); if(br.k !== 'code') weave(k, 0, 0, W, k.height);
  const X = e => e*b/2, w = {...pl, o, b, nm: name, fam, size, X, slope: e => Math.atan2(pl.le(e + 0.02) - pl.le(e - 0.02), 0.04*b/2)};
  for(const i of [0, 1]) face(k, 0, i*H, W, H, b, pl.D, x => { w.up = !i; w.T = (s, e, q, h, max, col, rot = 0, it = true) => s && text(x, s, X(e), pl.y(e, q), h, max, col, rot, it);
    if(DECO[br.k]) DECO[br.k](x, w); else { w.T(name.toUpperCase(), 0.54, 0.5, pl.D*0.2, b*0.2, '#eef1f4'); w.T(br.n.toUpperCase(), -0.54, 0.5, pl.D*0.2, b*0.2, kit.a); } }); }

/* ---------- pages du site (foil3d.js) : une aile seule, avec sa vraie déco, ou sa forme allégée (le banc d'ailes de l'accueil) ---------- */
export const wingShape = (br, name, b, S, lite) => wingGeo(b/100, S/1e4, {...wingOf(br.k, name), lite});
export function wingPaint(geo, br, name, b, w = 2048){ const t = new THREE.CanvasTexture(canvas(w, w/4)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; paintWing(t.image, br, kitOf(br), name, b/100, geo.userData, wingOf(br.k, name)); return t; }

/* ---------- montage ---------- */
export function makeGear({foil, dz = -0.2, mob = false}){
  const tex = (w, h) => { const t = new THREE.CanvasTexture(canvas(w, h)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const q = mob ? 0.5 : 1, bT = tex(1024*q, 1024*q), mT = tex(512*q, 1024*q), wT = tex(2048, 512);
  const mat = o => new THREE.MeshStandardMaterial({roughness: 0.42, metalness: 0.08, envMapIntensity: 0.6, ...o}), mesh = (g, m, sh) => { const o = new THREE.Mesh(g, m); o.castShadow = !!sh; foil.add(o); return o; };
  const board = mesh(boardGeo(PLAIN), mat({map: bT, roughness: 0.55}), true); board.position.z = dz;
  const mast = mesh(mastGeo(), mat({map: mT}), true), hard = mesh(hardGeo(), mat({vertexColors: true, roughness: 0.34, metalness: 0.45}));
  const wing = mesh(new THREE.BufferGeometry(), mat({map: wT, roughness: 0.34}), true), stab = mesh(new THREE.BufferGeometry(), mat({color: '#2a2f38', roughness: 0.34}));
  wing.position.set(0, -0.792, -0.28); stab.position.set(0, -0.772, 0.42);
  let brand = null, shape = PLAIN, last = '';
  /* br : la marque {k, n, c} ; name : le modèle ; b (cm), S (cm²) : l'aile ; sa (cm²) : le stab */
  const set = (br, name, b, S, sa) => { const kit = kitOf(br);
    if(brand !== br.k){ brand = br.k; if(kit.shape !== shape){ shape = kit.shape; board.geometry.dispose(); board.geometry = boardGeo(shape); } AR = shape.len/1.08; paintBoard(bT.image, br, kit); AR = 1; paintMast(mT.image, br, kit); bT.needsUpdate = mT.needsUpdate = true; }
    const key = [br.k, name, b, S, sa].join(); if(key === last) return; last = key;
    wing.geometry.dispose(); const o = wingOf(br.k, name); wing.geometry = wingGeo(b/100, S/1e4, o); paintWing(wT.image, br, kit, name, b/100, wing.geometry.userData, o); wT.needsUpdate = true;
    stab.geometry.dispose(); stab.geometry = wingGeo(Math.sqrt(sa/1e4*5.6), sa/1e4, {t: 0.1, m: -0.015, drop: -0.02}); };
  /* halfW(z) : demi-largeur de la planche à la hauteur z du foil (là où la main la tient) */
  return {board, mast, hard, wing, stab, set, halfW: z => halfOf(shape, (z - dz)*2/shape.len)}; }

/* ---------- 🔍 les deux vues du garage : l'aile de près et le foil complet, sous un éclairage neutre. Mêmes formes et mêmes textures que le foil du jeu ---------- */
export function makeLoupe(gl, G){
  const sc = new THREE.Scene(), g = new THREE.Group(), pivot = new THREE.Group(), keys = ['board', 'mast', 'hard', 'wing', 'stab'], M = {}; sc.add(g); g.add(pivot);
  sc.add(new THREE.HemisphereLight('#ffffff', '#8a96a3', 2.6)); const L = new THREE.DirectionalLight('#ffffff', 2.2); L.position.set(-1.2, 2, 3); sc.add(L);
  for(const k of keys){ M[k] = new THREE.Mesh(G[k].geometry, G[k].material.clone()); M[k].position.copy(G[k].position); pivot.add(M[k]); }
  /* halo clair derrière l'aile agrandie : le carbone sombre se détache de la mer */
  const hk = canvas(256, 128), hc = hk.getContext('2d'); hc.scale(1, 0.5); const gr = hc.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(226,234,240,.92)'); gr.addColorStop(0.62, 'rgba(214,225,233,.74)'); gr.addColorStop(1, 'rgba(214,225,233,0)'); hc.fillStyle = gr; hc.fillRect(0, 0, 256, 256);
  const ht = new THREE.CanvasTexture(hk); ht.colorSpace = THREE.SRGBColorSpace; const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: ht, transparent: true, depthWrite: false, toneMapped: false})); halo.position.z = -3; sc.add(halo);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 12), old = new THREE.Color(); cam.position.z = 4;
  /* r : rectangle en pixels de page ; view : 'aile' (la coupe avant enlève la platine et le haut du mât) ou 'foil' ; big : par-dessus la mer, sans fond ; lab : hauteur du texte en bas */
  return (r, view, t, big, lab = 0) => { const W = r.right - r.left, H = r.bottom - r.top, asp = W/(H - lab), aile = view === 'aile', pl = G.wing.geometry.userData; if(!(W > 20 && H > 20) || !pl.D) return;
    for(const k of keys){ M[k].geometry = G[k].geometry; M[k].visible = !aile || k === 'wing' || k === 'hard'; }
    let hw; g.scale.setScalar(1);
    if(aile){ const b = G.wing.geometry.boundingBox || (G.wing.geometry.computeBoundingBox(), G.wing.geometry.boundingBox), span = b.max.x - b.min.x; hw = Math.max(span/2*1.05, pl.D*0.75*asp); pivot.position.set(0, 0.792, 0.28 - (pl.z0 + pl.z1)/2); g.rotation.set(Math.PI/2 - (big ? 0.32 + 0.16*Math.sin(t*0.7) : 0), big ? 0.16*Math.sin(t*0.5) : 0, 0, 'XYZ'); }
    else { hw = Math.max(0.6, 0.66*asp); pivot.position.set(0, 0.42, 0.02); g.rotation.set(0.42, 2.5 + t*0.45, 0, 'XYZ'); }
    cam.left = -hw; cam.right = hw; cam.top = hw/asp; cam.bottom = hw/asp*(1 - 2*H/(H - lab)); cam.near = aile ? 3.5 : 0.01; cam.updateProjectionMatrix(); halo.visible = !!big; halo.scale.set(hw*2.2, hw/asp*2.1, 1);
    const y = innerHeight - r.bottom, ac = gl.autoClear, al = gl.getClearAlpha(); gl.getClearColor(old); gl.setViewport(r.left, y, W, H); gl.setScissor(r.left, y, W, H); gl.setScissorTest(true); gl.autoClear = false;
    if(!big){ gl.setClearColor('#d5dfe6', 1); gl.clear(true, true, false); } else gl.clearDepth();
    gl.render(sc, cam); gl.setScissorTest(false); gl.setViewport(0, 0, innerWidth, innerHeight); gl.setClearColor(old, al); gl.autoClear = ac; }; }
