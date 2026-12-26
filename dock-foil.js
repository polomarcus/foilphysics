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
const LEN = {alp: 0.78, axs: 0.88, ket: 0.85, code: 0.9, tak: 0.86}, sized = k => { const s = {...KIT[k].shape, len: LEN[k] || 0.8}; if(k === 'sab') s.w = 0.17; if(k === 'ket') s.w = 0.196; return s; };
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
  afs: {look: 'own', shape: LONG, bumps: {at: 0.12, per: 0.1, amp: 0.03}, a: '#d6127c', b: '#3a2cc0', base: '#1f2023', pad: '#2f3034', ink: '#ffffff'},
  ind: {look: 'own', shape: EGGY, a: '#56cf35', b: '#f2f4f3', base: '#f2f4f3', pad: '#b9bdbf', ink: '#17191c'},
  arm: {look: 'own', shape: LONG, a: '#f0f2f4', b: '#2b49d8', base: '#191b1f', pad: '#a4a8ad', ink: '#ffffff', stripes: true},
  code: {look: 'own', shape: CHAMF, a: '#f58a2c', b: '#8d9299', base: '#2b2e33', pad: '#17181b', ink: '#b4bcc6'},
  fone: {look: 'own', shape: FISH, a: '#ef4a38', b: '#e6ddd2', base: '#e6ddd2', pad: '#d3cabc', ink: '#1c2530'},
  duo: {look: 'own', shape: LONG, a: '#45bfdd', b: '#e0218a', base: '#8492a3', pad: '#35444f', ink: '#ffffff'},
  srk: {look: 'own', shape: EGGY, a: '#8fd9c4', b: '#e9f3f0', base: '#1d1f22', pad: '#26282b', ink: '#ffffff'},
  nor: {look: 'own', shape: LONG, a: '#35b4d0', b: '#0d2f3d', base: '#2a9fbd', pad: '#263a47', ink: '#0c1a22'},
  hor: {look: 'plain', shape: OVAL, bumps: {at: 0.2, per: 0.18, amp: 0.085, sharp: true}, sweep: 0.95, a: '#c8b04c', b: '#8d7a30', base: '#17191d', pad: '#24272d', ink: '#d2ba55', wi: '#d2ba55'},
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
/* aile : corde en ellipse calée sur la vraie surface, bord d'attaque qui part en arrière, bouts fins qui tombent un peu */
function wingGeo(b, S, {t = 0.13, m = 0.025, drop = 0.03, lead = 0.38, bumps = null, sweep = 0.74} = {}){
  /* bosses du bord d'attaque : vagues douces (AFS) ou dents pointues (Horue) ; at = 1re bosse, per = écart, en demi-envergure ; moyenne nulle, donc même surface. Le centre reste lisse */
  const bump = e => { const a = Math.abs(e); if(!bumps || a < bumps.at/2 || a > 0.87) return 0; const w = Math.cos((a - bumps.at)/bumps.per*2*Math.PI); return (bumps.sharp ? (0.5 + 0.5*w)**6 - 0.2256 : w)*Math.min(1, (a - bumps.at/2)/0.03, (0.87 - a)/0.35); };
  const c0 = 4*S/(Math.PI*b), NS = bumps ? 144 : 48, NC = 14, pos = [], uv = [], idx = [], pairs = [], z0 = -lead*c0, z1 = z0 + c0*1.02, row = NC + 1;
  for(const up of [1, -1]){ const o = pos.length/3;
    for(let i = 0; i <= NS; i++){ const e = -Math.cos(i/NS*Math.PI), c = c0*Math.max(0.012, Math.sin(i/NS*Math.PI)), le = z0 + sweep*(c0 - c), y0 = -drop*b*Math.abs(e)**2.4, tt = t*(1 - 0.3*e*e), bp = bump(e);
      for(let j = 0; j <= NC; j++){ const k = (1 - Math.cos(j/NC*Math.PI))/2, z = le + k*c - bp*(bumps ? bumps.amp : 0)*c0*(1 - k)**2; pos.push(e*b/2, y0 + c*(camber(k, m) + up*thick(k, tt)*(1 + 0.22*bp*(1 - k)**2)), z); uv.push(0.5 + up*e/2, (up > 0 ? 1 : 0.5) - (z - z0)/(z1 - z0)/2); } }
    for(let i = 0; i < NS; i++) for(let j = 0; j < NC; j++){ const a = o + i*row + j, d = a + 1, c = a + row, e = c + 1; up > 0 ? idx.push(a, d, c, c, d, e) : idx.push(a, c, d, c, e, d); }
    if(up > 0) for(let i = 0; i <= NS; i++) pairs.push([i*row, (NS + 1)*row + i*row]); }
  const g = weld(geo(pos, uv, idx), pairs); g.userData = {D: z1 - z0}; return g; }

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
  D: [[0, 0, 0.8, 0, 1, 0.2, 1, 0.8, 0.8, 1, 0, 1, 0, 0]], F: [[1, 0, 0, 0, 0, 1], [0, 0.5, 0.85, 0.5]], I: [[0.5, 0, 0.5, 1]], L: [[0, 0, 0, 1, 1, 1]], S: [[1, 0, 0.15, 0, 0, 0.15, 0, 0.35, 0.15, 0.5, 0.85, 0.5, 1, 0.65, 1, 0.85, 0.85, 1, 0, 1]], 1: [[0.3, 0.15, 0.6, 0, 0.6, 1]], 0: [[0.15, 0, 0.85, 0, 1, 0.2, 1, 0.8, 0.85, 1, 0.15, 1, 0, 0.8, 0, 0.2, 0.15, 0]],
  7: [[0, 0, 1, 0, 0.35, 1]], 8: [[0.3, 0, 0.7, 0, 0.95, 0.15, 0.95, 0.33, 0.7, 0.47, 1, 0.64, 1, 0.84, 0.7, 1, 0.3, 1, 0, 0.84, 0, 0.64, 0.3, 0.47, 0.05, 0.33, 0.05, 0.15, 0.3, 0], [0.3, 0.47, 0.7, 0.47]], 4: [[0.75, 1, 0.75, 0, 0, 0.68, 1, 0.68]], 2: [[0, 0.2, 0.2, 0, 0.8, 0, 1, 0.2, 1, 0.4, 0, 1, 1, 1]]};
const glyphs = (x, str, a, b, w, h, l, g, c) => { x.save(); x.strokeStyle = c; x.lineWidth = l; x.lineJoin = 'round'; for(const ch of str){ for(const p of GLY[ch] || []){ x.beginPath(); for(let i = 0; i < p.length; i += 2) x.lineTo(a + p[i]*w, b + p[i + 1]*h); x.stroke(); } a += (ch === ' ' ? 0.6*w : w) + g; } x.restore(); };
const poly = (x, c, ...L) => { x.fillStyle = c; x.beginPath(); for(const l of L){ l.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); } x.fill('evenodd'); };
/* bois clair : veines en flammes de chaque côté de la bande sombre */
const wood = (x, K, flip) => { const r = seed(23); for(let i = 0; i < 70; i++) box(x, r() > 0.5 ? 'rgba(120,78,36,.05)' : 'rgba(255,232,190,.07)', -0.24 + 0.48*r(), -0.6, 0.004 + 0.016*r(), 1.2);
  for(const d of [-1, 1]){ x.save(); x.beginPath(); x.rect(d < 0 ? -0.3 : 0, -0.6, 0.3, 1.2); x.clip(); const kx = d*0.105, kz = d*flip < 0 ? -0.2 : 0.12;
    for(let n = 0; n < 30; n++){ const a = 0.004 + n*0.0052, b = 0.03 + n*0.043 + 0.012*r(); x.strokeStyle = `rgba(112,70,30,${0.16 + 0.2*r()})`; x.lineWidth = 0.0008 + 0.0009*r(); x.beginPath(); for(let j = 0; j <= 60; j++){ const t = j/60*2*Math.PI, z = kz + b*Math.sin(t); x.lineTo(kx + a*Math.cos(t) + 0.004*Math.sin(z*11 + d) + 0.0014*Math.sin(z*37 + n*0.4), z); } x.stroke(); } x.restore(); }
  box(x, K.a, -0.0165, -0.6, 0.033, 1.2); };
const OWN = {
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

function paintWing(k, br, kit, name, b, D){ const W = k.width, H = k.height/2, c = k.getContext('2d'); c.fillStyle = '#20242b'; c.fillRect(0, 0, W, k.height); weave(k, 0, 0, W, k.height);
  if(kit.look === 'raw'){ c.fillStyle = 'rgba(255,255,255,.055)'; for(let i = 0; i < 40; i++) for(let j = 0; j < 10; j++) if((i + j) % 2) c.fillRect(i*W/40, j*k.height/10, W/40, k.height/10); }
  if(kit.stripes){ const n = 34; for(let i = 0; i < n; i++) if(i % 2 && Math.abs(i - n/2) > 1) { c.fillStyle = 'rgba(236,239,242,.92)'; c.fillRect(i*W/n, 0, W/n*(0.35 + 0.65*Math.abs(i/n - 0.5)*2), k.height); } }
  const lite = kit.wi ? kit.wi : kit.bumps || kit.look === 'wood' || kit.look === 'raw' ? '#eef1f4' : kit.a;
  if(!kit.stripes) for(const i of [0, 1]) face(k, 0, i*H, W, H, b, D, x => { const y = (0.38 + 0.12 - 0.5)*D + 0.04*D;
    text(x, name.toUpperCase(), b*0.27, y, D*0.2, b*0.2, kit.wi || '#eef1f4'); text(x, br.n.toUpperCase(), -b*0.27, y, D*0.2, b*0.2, lite);
    if(!kit.bumps) for(const d of [-1, 1]){ x.fillStyle = kit.a; x.fillRect(d*b*0.425 - b*0.005, -D, b*0.01, 2*D); x.fillStyle = kit.b; x.fillRect(d*b*0.44 - b*0.002, -D, b*0.004, 2*D); } }); }

/* ---------- montage ---------- */
export function makeGear({foil, dz = -0.2, mob = false}){
  const tex = (w, h) => { const t = new THREE.CanvasTexture(canvas(w, h)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const q = mob ? 0.5 : 1, bT = tex(1024*q, 1024*q), mT = tex(512*q, 1024*q), wT = tex(1024, 256);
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
    wing.geometry.dispose(); wing.geometry = wingGeo(b/100, S/1e4, {bumps: kit.bumps, sweep: kit.sweep}); paintWing(wT.image, br, kit, name, b/100, wing.geometry.userData.D); wT.needsUpdate = true;
    stab.geometry.dispose(); stab.geometry = wingGeo(Math.sqrt(sa/1e4*5.6), sa/1e4, {t: 0.1, m: -0.015, drop: -0.02}); };
  /* halfW(z) : demi-largeur de la planche à la hauteur z du foil (là où la main la tient) */
  return {board, mast, hard, wing, stab, set, halfW: z => halfOf(shape, (z - dz)*2/shape.len)}; }
