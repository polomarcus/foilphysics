/* FABRIQUÉ par tools/rider3d.py à partir de dock.html : ne pas modifier à la main. Le rider du jeu, pour l'accueil et les pages. */
import * as THREE from 'three';
import {attachSkin, setLow} from './dock-corps.js?v=20261230zd';
function makeHuman(tenue){
  const g = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); g.add(torso, head);
  const limb = (L1, L2) => { const a = new THREE.Group(), b = new THREE.Group(), e = new THREE.Group(); g.add(a); a.add(b); b.position.y = -L1; b.add(e); e.position.y = -L2; return {a, b, e, L1, L2}; };
  const H = {g, torso, head, aL: limb(0.27, 0.25), aR: limb(0.27, 0.25), lL: limb(0.43, 0.42), lR: limb(0.43, 0.42)};
  attachSkin(H, tenue);
  const V = () => new THREE.Vector3();
  // la pose : des points dans le repère du personnage (y vers le haut). face = vers où regarde le torse, look = vers où regarde la tête
  H.p = {pel: V().set(0, 0.92, 0), neck: V().set(0, 1.45, 0), face: V().set(0, 0, -1), look: V().set(0, 0, -1), fL: V().set(-0.1, 0.07, 0), fR: V().set(0.1, 0.07, 0), toeL: V().set(0, 0, -1), toeR: V().set(0, 0, -1),
    kL: V().set(0, 0, -1), kR: V().set(0, 0, -1), hL: V().set(-0.3, 0.9, 0), hR: V().set(0.3, 0.9, 0), eL: V().set(-0.3, -1, 0.4), eR: V().set(0.3, -1, 0.4)};
  const up = V(), f = V(), z = V(), x = V(), o = V(), d = V(), ax = V(), u = V(), y = V(), zz = V(), l = V(), y2 = V(), UP = V().set(0, 1, 0), FW = V().set(0, 0, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const clamp1 = v => Math.max(-1, Math.min(1, v));
  const solve = (L, tg, pole) => { L.a.position.copy(o); d.copy(tg).sub(o); const D = Math.max(Math.abs(L.L1 - L.L2) + 0.02, Math.min(L.L1 + L.L2 - 0.004, d.length())); d.normalize();
    const A = Math.acos(clamp1((L.L1*L.L1 + D*D - L.L2*L.L2)/(2*L.L1*D))); ax.crossVectors(d, pole); if(ax.lengthSq() < 1e-6) ax.set(1, 0, 0); ax.normalize();
    u.copy(d).applyAxisAngle(ax, A); y.copy(u).negate(); zz.crossVectors(ax, y); m4.makeBasis(ax, y, zz); L.a.quaternion.setFromRotationMatrix(m4);
    l.copy(d).multiplyScalar(D).addScaledVector(u, -L.L1).normalize(); L.b.rotation.x = Math.atan2(-l.dot(zz), -l.dot(y)); };
  const basis = (fw, hint, target) => { z.copy(fw).normalize().negate(); x.crossVectors(Math.abs(z.dot(hint)) > 0.98 ? FW : hint, z).normalize(); y.crossVectors(z, x); m4.makeBasis(x, y, z); target.setFromRotationMatrix(m4); };
  /* pointe tendue vers le bas (nageur, surfeur allongé) : le dessus du pied regarde vers l'avant du corps, la semelle vers l'arrière */
  const foot = (L, toe) => { const down = toe.y < 0 && toe.y*toe.y > 0.96*toe.lengthSq(); if(down) y2.copy(H.tz).negate(); basis(toe, down ? y2 : UP, q); q2.copy(L.a.quaternion).multiply(L.b.quaternion).invert(); L.e.quaternion.copy(q2).multiply(q); };
  const pt = (a, b, c) => o.copy(H.p.pel).addScaledVector(H.tx, a).addScaledVector(H.ty, b).addScaledVector(H.tz, c);
  H.tx = V(); H.ty = V(); H.tz = V();
  H.apply = () => { const p = H.p; up.copy(p.neck).sub(p.pel).normalize(); f.copy(p.face).addScaledVector(up, -p.face.dot(up)); if(f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    H.ty.copy(up); H.tz.copy(f).negate(); H.tx.crossVectors(H.ty, H.tz).normalize(); m4.makeBasis(H.tx, H.ty, H.tz); torso.quaternion.setFromRotationMatrix(m4); torso.position.copy(p.pel);
    pt(0, 0.63, 0); head.position.copy(o); if(p.hu) u.copy(p.hu).normalize(); else u.copy(up).add(UP).normalize(); f.copy(p.look).addScaledVector(u, -p.look.dot(u)); if(f.lengthSq() < 1e-6) f.copy(H.tz).negate(); basis(f, u, head.quaternion);
    pt(-H.sw, 0.45, 0); solve(H.aL, p.hL, p.eL); pt(H.sw, 0.45, 0); solve(H.aR, p.hR, p.eR);
    pt(-0.095, 0, 0); solve(H.lL, p.fL, p.kL); foot(H.lL, p.toeL); pt(0.095, 0, 0); solve(H.lR, p.fR, p.kR); foot(H.lR, p.toeR); H.pose2(); };
  H.apply(); return H; }
const lerp = (a, b, k) => a + (b - a)*k, sstep = k => { k = Math.max(0, Math.min(1, k)); return k*k*(3 - 2*k); };

const PIOUZ_TX = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d', {willReadFrequently: true});
  x.fillStyle = 'rgba(255,247,230,0)'; x.fillRect(0, 0, 512, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 128px system-ui, -apple-system, Segoe UI, sans-serif'; x.fillStyle = '#fff7e6'; x.fillText('PIOUZ', 256, 100);
  x.font = '800 44px system-ui, -apple-system, Segoe UI, sans-serif'; x.fillStyle = '#7dd3fc'; x.fillText('piouz.org', 256, 200);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.premultiplyAlpha = false; return tx; })();
/* back : angle du centre du lettrage autour du buste (0 = plein dos). Le rider se tient de biais sur sa planche : on décale vers la partie du dos que voit la caméra de jeu */
const piouzFit = back => ({top: '#252d3b', leg: '#5b6472', acc: '#16aace', skin: '#dc9c72', shoe: '#39414e', hat: '#f1f3f5', hair: '#a9803f', eye: '#5d8ea6', beard: 0.20, mane: true, helmet: true, back, backTex: PIOUZ_TX});
export function makeRider({mob = false} = {}){ setLow(mob); const RID = makeHuman(piouzFit(0.4));
let LIFT_S = 0;  /* extension du pump lissée : fait monter les bras façon dunk */
let TURN_S = 0;  /* bascule d'un virage à l'autre, lissée : vitesse de changement de gîte, + vers les talons, − vers les orteils */
let ARM_S = 0;   // balancier des bras lissé : +1 devant (mains jointes à la poitrine), −1 derrière le dos, 0 le long du corps
const TOUR = 0.09;   // écart de la main arrière quand elle passe à côté de la cuisse (m)
const FOOT_B = 0.09, FOOT_F = -0.46;   // z des pieds sur la planche : arrière juste derrière le mât (z = 0,05), avant vers le nez
const HU = new THREE.Vector3(), HF = new THREE.Vector3(), HT = new THREE.Vector3();
/* geste mesuré image par image : flexion à 20 % du cycle, corps étiré à 60 %, puis les genoux replient tout de suite pour préparer l'appui suivant. Bras : un pump sur deux devant, l'autre derrière, ils pendent pendant la flexion */
const GESTE = {dt: 560, sq: [[0, 0.5], [0.2, 0.95], [0.54, -0.5], [0.6, -0.5], [1, 0.5], [2, 0]], arm: [[0, 0.3], [0.17, 0], [0.54, 1], [0.62, 1], [1, 0.3], [1.9, 0]],
  at(L, u){ if(u >= L[L.length - 1][0]) return 0; let i = 1; while(L[i][0] < u) i++; const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1])*sstep((u - a[0])/(b[0] - a[0])); },
  /* temps entre deux pumps du joueur : le geste prend son rythme */
  pump(gap){ if(gap < 1100) this.dt += (Math.max(400, Math.min(820, gap)) - this.dt)*0.6; else this.dt = 560; }};
/* départ de l'échelle Piouz : accroupi, mains sur les bords de la planche (1), puis il se relève (0) */
let SOL_S = 0; const SOL = {pel: [-0.2, 0.46, -0.13], neck: [0.03, 0.89, -0.27], hL: [0.3, 0.62, -0.66], hR: [0.12, 0.72, 0.36], eL: [0.5, -0.6, -0.4], eR: [0.3, -0.7, 0.5], look: [0.25, -0.12, -1], kL: [1, 0.1, -0.7], kR: [1, 0.1, 0.1]};
function solPose(p, k, x, y, z){ for(const n in SOL){ const o = n === 'pel' || n === 'neck' || n === 'hL' || n === 'hR', a = SOL[n]; p[n].lerp(HU.set(a[0] + (o ? x : 0), a[1] + (o ? y : 0), a[2] + (o ? z : 0)), k); } }
/* 💪 bras nets, juste avant l'affichage. Coude : il plie seulement vers l'avant du corps, quelle que soit la direction du bras (jamais à l'envers quand le bras part derrière). Main et avant-bras : poussés hors des cuisses, des genoux, des tibias et du ventre */
const BRV = Array.from({length: 20}, () => new THREE.Vector3()), BRQ = new THREE.Quaternion(), BRB = new THREE.Vector3(0, -1, 0);
const genou = (h, f, pole, L1, L2, out) => { const d = BRV[0].copy(f).sub(h), D = Math.max(0.03, Math.min(L1 + L2 - 0.004, d.length())); d.normalize(); const n = BRV[1].copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), c = (L1*L1 + D*D - L2*L2)/(2*L1*D), a = Math.acos(Math.max(-1, Math.min(1, c))); return out.copy(h).addScaledVector(d, L1*Math.cos(a)).addScaledVector(n, L1*Math.sin(a)); };
function brasNets(p, sol){ const [,, up, fr, x, sh, el, d, an, q, ab, push, hipL, hipR, knL, knR, o] = BRV;
  up.copy(p.neck).sub(p.pel).normalize(); fr.copy(p.face).addScaledVector(up, -p.face.dot(up)).normalize(); x.crossVectors(fr, up).normalize();
  hipL.copy(p.pel).addScaledVector(x, -0.095); hipR.copy(p.pel).addScaledVector(x, 0.095); genou(hipL, p.fL, p.kL, 0.43, 0.42, knL); genou(hipR, p.fR, p.kR, 0.43, 0.42, knR);
  for(let s = -1; s < 2; s += 2){ const H = s < 0 ? p.hL : p.hR, E = s < 0 ? p.eL : p.eR; sh.copy(p.pel).addScaledVector(up, 0.45).addScaledVector(x, 0.186*s);
    const coude = () => { d.copy(H).sub(sh); const l = d.length(); d.divideScalar(l || 1); if(l > 0.516) H.copy(sh).addScaledVector(d, 0.516);
      BRQ.setFromUnitVectors(o.copy(up).negate(), d); an.copy(fr).addScaledVector(x, -0.45*s).applyQuaternion(BRQ).negate();   /* vers où pointe le coude */
      const haut = sstep(1.3*(1 + d.dot(up)))*sstep(0.5 + 1.6*d.dot(fr) + 0.9*Math.abs(d.dot(x))); an.addScaledVector(BRB, 0.9*haut).normalize();   /* bras levé devant ou sur le côté : le coude tombe */
      if(sol > 0) an.lerp(o.copy(E).normalize(), sol); genou(sh, H, an, 0.27, 0.25, el); };
    for(let k = 0; k < 6; k++){ coude(); push.set(0, 0, 0); let pire = 0;
      const sort = (r, a, b, ra, rb, w) => { ab.copy(b).sub(a); const t = Math.max(0, Math.min(1, o.copy(q).sub(a).dot(ab)/ab.lengthSq())); o.copy(q).sub(a).addScaledVector(ab, -t); const l = o.length() || 1e-6, m = ra + (rb - ra)*t + r - l; if(m > 0){ push.addScaledVector(o, m*w/l); pire = Math.max(pire, m); } };
      for(let i = 0; i < 5; i++){ const u = [0.35, 0.7, 1, 1.2, 1.33][i], r = [0.042, 0.038, 0.034, 0.034, 0.026][i], w = [0.5, 0.5, 0.4, 0.4, 0.4][i]; q.copy(el).lerp(H, u);
        sort(r, hipL, knL, 0.098, 0.070, w); sort(r, hipR, knR, 0.098, 0.070, w); sort(r, knL, p.fL, 0.060, 0.044, w); sort(r, knR, p.fR, 0.060, 0.044, w);
        o.copy(q).sub(p.pel); const y = o.dot(up), X = o.dot(x), Z = o.dot(fr); if(y > -0.06 && y < 0.42){ const e = Math.hypot(X/0.155, Z/0.108), m = (1 - e)*0.12 + r; if(m > 0){ push.addScaledVector(x, m*w*X/0.155/(e || 1)).addScaledVector(fr, m*w*Z/0.108/(e || 1)); pire = Math.max(pire, m); } } }
      if(pire < 0.002) break; H.add(push); }
    coude(); E.copy(an); } }
function riderPose(sq, pb, bk, press, t){ const p = RID.p, c = Math.max(-0.6, Math.min(1, sq || 0)), toe = Math.min(1, Math.max(0, -bk)), heel = Math.min(1, Math.max(0, bk)), ext = sstep(Math.max(0, -c)/0.4)*(1 - 0.7*sstep(toe + heel)), g = sstep(toe + heel);
  // 🧍 retour Paul : au repos le rider est DROIT, jambes tendues (pas de flexion) ; les genoux ne plient QUE pendant le pump (flexion) et se tendent à l'extension
  /* 🦵 retour Paul 2026-12-22 : flexion du pump bien plus marquée (0,19 → 0,36), plafonnée quand elle s'ajoute au carve */
  const fl = Math.min(0.42, 0.025 + 0.32*Math.max(0, c) - 0.02*ext + 0.04*pb + 0.03*press + 0.11*g), sw = 0.008*Math.sin(t*2.1);
  // 🏄 nuit 2026-12-11 : en carve on descend plus bas sur les jambes (centre de gravité bas), les épaules s'ouvrent vers le nez et la tête regarde la sortie du virage
  p.fL.set(0, 0.075, FOOT_F); p.fR.set(0, 0.075, FOOT_B); p.toeL.set(1, 0, -0.6);
  p.kL.set(1, 0, -0.4); p.kR.set(1, 0, -0.3);   // genoux vers l'avant du corps (ce réglage était avalé par un commentaire en milieu de ligne : genoux tordus vers le nez)
  // bassin au-dessus du pied arrière (jambe arrière quasi verticale, jambe avant en diagonale : le triangle des photos), fesses en arrière seulement quand on écrase
  p.pel.set(-0.01 - 0.15*Math.max(0, c) - 0.03*heel + 0.04*toe, 0.9 - fl, FOOT_B - 0.21 - 0.06*Math.max(0, c) - 0.08*press + sw);
  // buste droit : le cou est au-dessus du bassin (légère inclinaison vers les orteils, plus marquée en flexion)
  p.neck.set(p.pel.x + 0.05 + 0.36*Math.max(0, c) + 0.1*heel - 0.22*toe, p.pel.y + 0.5 - 0.08*Math.max(0, c), p.pel.z + 0.05 - 0.05*press - 0.1*Math.max(0, c));
  p.face.set(1, 0, -0.8 - 0.45*heel + 0.15*toe - 0.3*TURN_S); p.look.set(0.35 - 0.75*heel + 0.45*toe - 0.3*TURN_S, -0.08 - 0.06*g, -1);
  /* 🏀 retour Paul 2026-12-22 : fin du pump = extension COMPLÈTE, comme un dunk. Le bassin passe de « bas et derrière » à « haut et devant ». Le pied avant reste TOUJOURS à plat : c'est la jambe avant tendue qui limite la hauteur du bassin. La jambe arrière se tend aussi, et seul son talon se lève */
  { const zE = -0.285; p.neck.x += ext*(0.12 - p.neck.x); p.neck.y += ext*(1.5 - p.neck.y); p.neck.z += ext*(zE - 0.02 - p.neck.z); p.pel.x += ext*(0.01 - p.pel.x); p.pel.y += ext*(1 - p.pel.y); p.pel.z += ext*(zE - p.pel.z);
    /* axe des hanches : même calcul que makeHuman (H.apply) */
    HU.copy(p.neck).sub(p.pel).normalize(); HF.copy(p.face).addScaledVector(HU, -p.face.dot(HU)).normalize().negate(); HT.crossVectors(HU, HF).normalize();
    const reach = (sd, F, L) => Math.sqrt(Math.max(0.01, L*L - Math.pow(p.pel.x + sd*0.095*HT.x - F.x, 2) - Math.pow(p.pel.z + sd*0.095*HT.z - F.z, 2)));
    const over = p.pel.y - 0.095*HT.y - p.fL.y - reach(-1, p.fL, 0.845); if(over > 0){ p.pel.y -= over; p.neck.y -= over; }
    const up = Math.max(0, Math.min(0.09, p.pel.y + 0.095*HT.y - p.fR.y - reach(1, p.fR, 0.842))); p.fR.y += up; p.toeR.set(1, -9*up, 0.05); }
  // 🙌 balancier des bras = le geste d'un SAUT, calé image par image sur la vidéo de Paul (Pierra Manta, 57-59 s, cycle ~1,2 s) :
  //    flexion → bras ouverts en T, un peu vers l'arrière ; extension → les mains se rejoignent DEVANT, à hauteur de poitrine ; repos → bras le long du corps
  const cmp = Math.max(0, c);
  /* 🏄 balancier des bras en virage (vidéo de référence de Paul, 2026-12-22) : les bras partent un peu AVANT la planche (bka) ; bascule = bras ouverts en T */
  const bka = bk + 0.3*TURN_S, wh = sstep(bka), wt = sstep(-bka), wT = sstep(Math.abs(TURN_S)*1.2)*(1 - Math.max(wh, wt)), W = Math.min(1, wh + wt + wT);
  const af = Math.max(0, ARM_S)*(1 - 0.85*W), ab = Math.max(0, -ARM_S)*(1 - 0.85*W);
  /* 🙌 balancier du pump = celui de la prod du 21/12 (retour Paul), recalé sur la vidéo « 8 pro tips » (10:21) où le geste est mimé de face. Simple balancement d'avant en arrière, les deux bras ensemble : un pump sur deux devant, à hauteur de poitrine, l'autre franchement derrière ; entre les deux les mains repassent en bas, le long des cuisses */
  const bx = 0.781, bz = -0.625, sx = 0.625, sz = 0.781;   /* avant du buste, et sa droite */
  const shx = p.neck.x, shy = p.neck.y - 0.05, shz = p.neck.z, lf = LIFT_S;
  p.hL.set(0.1, p.pel.y - 0.1 + 0.04*pb, p.pel.z - 0.25); p.hR.set(0, p.pel.y - 0.12 + 0.04*pb, p.pel.z + 0.23);
  const arm = (H, k, f, o, y) => { H.x += k*(shx + f*bx + o*sx - H.x); H.y += k*(shy + y - H.y); H.z += k*(shz + f*bz + o*sz - H.z); };
  arm(p.hL, ab, -0.30, -0.35, -0.46 + 0.05*lf); arm(p.hR, ab, -0.35, 0.35, -0.46 + 0.07*lf);   /* bras derrière : presque tendus, mains à hauteur de hanche */
  arm(p.hL, af, 0.43, -0.12, -0.31 + 0.09*lf); arm(p.hR, af, 0.41, 0.12, -0.31 + 0.09*lf);
  /* retour de Paul : la main arrière coupait à travers la cuisse en passant de devant à derrière ; elle la contourne maintenant par l'extérieur */
  { const k = TOUR*Math.sin(Math.PI*Math.min(1, af/0.55)); p.hR.x += k*sx; p.hR.z += k*sz; }
  /* virage : main = épaule + décalage (x vers les orteils, y vers le haut, z vers le tail). Talons : bras avant tendu à hauteur d'épaule, main arrière devant le ventre ; orteils : main avant basse vers l'eau, main arrière ouverte derrière */
  { const slx = shx - 0.186*sx, slz = shz - 0.186*sz, srx = shx + 0.186*sx, srz = shz + 0.186*sz, n = W/Math.max(1e-6, wh + wt + wT), h = wh*n, o = wt*n, T = wT*n, m = 1 - W;
    p.hL.set(m*p.hL.x + W*slx + 0.12*h + 0.24*o + 0.06*T, m*p.hL.y + W*shy - 0.05*h - 0.37*o - 0.20*T, m*p.hL.z + W*slz - 0.47*h - 0.20*o - 0.46*T);
    p.hR.set(m*p.hR.x + W*srx + 0.23*h - 0.08*o - 0.02*T, m*p.hR.y + W*shy - 0.40*h - 0.22*o - 0.21*T, m*p.hR.z + W*srz - 0.10*h + 0.42*o + 0.46*T);
    /* coude : vers l'arrière quand le bras pend, vers le bas quand il est levé (jamais aligné avec le bras : calcul stable) */
    const lift = (H, x, z) => { const dy = H.y - shy, l = Math.hypot(H.x - x, dy, H.z - z) || 1; return sstep(1.25*(1 - Math.max(0, -dy)/l)); }, kL = lift(p.hL, slx, slz), kR = lift(p.hR, srx, srz);
    p.eL.set(-1 + 0.6*kL, -0.25 - 0.9*kL, 0.2 - 0.2*kL); p.eR.set(-1 + 0.6*kR, -0.25 - 0.9*kR, -0.2 + 0.2*kR);
p.eL.lerp(HU.set(-0.35*sx - 0.3*bx, -1, -0.35*sz - 0.3*bz), af); p.eR.lerp(HU.set(0.35*sx - 0.3*bx, -1, 0.35*sz - 0.3*bz), af); }   /* bras devant : coudes vers le bas, à peine ouverts */
  if(SOL_S > 0.001){ solPose(p, SOL_S, 0, 0, 0); const b = 4*SOL_S*(1 - SOL_S); p.hL.x += 0.20*b; p.hR.x += 0.24*b; p.hL.y += 0.06*b; p.hR.y += 0.06*b; }   /* en se relevant, les mains passent devant les genoux */
  brasNets(p, SOL_S);
  RID.apply(); }   // coudes vers l'arrière du corps (bras qui pendent : un axe presque vertical rendait l'IK instable, bras levés)
/* t : temps · bk : gîte (−1 … 1). Cycle de pump de 1,2 s ; les bras balancent un pump sur deux devant, l'autre derrière */
let last = 0, b0 = 0; const move = (t, bk = 0) => { const a = t*5.236, c = Math.cos(a), k = 1 - 0.8*Math.min(1, Math.abs(bk)*1.6), dt = Math.max(0.001, Math.min(0.1, t - last)); last = t; ARM_S = Math.sin(a/2)*k; LIFT_S = Math.max(0, -c)*k; TURN_S += (Math.max(-1, Math.min(1, (bk - b0)/dt/1.8)) - TURN_S)*(1 - Math.exp(-dt*7)); b0 = bk; riderPose((c > 0 ? 0.8*c : 0.5*c)*k, Math.max(0, c)*k, bk, 0, t); };
RID.g.position.y = 0.030; move(0); return {g: RID.g, move, H: RID}; }
