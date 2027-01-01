/* ⚓ Kühlungsborn (mer Baltique, Allemagne) : spot en partie libre, chargé seulement quand on l'ouvre (menu des spots, ou ?spot=kuhlungsborn).
   Départ de l'échelle Piouz entre la digue est et le premier épi, houle courte du large ; on longe la digue, on passe le coude, puis on entre dans le port de plaisance.
   Le plan est relevé sur une vue aérienne (points en pixels ci-dessous, 0,436 m par pixel d'après l'échelle de la carte) : distances vraies, sauf l'ouest du port (raccourci de 95 m) et la jetée (rapprochée de 410 m).
   Même physique et mêmes points qu'ailleurs. Aucune image n'est embarquée : formes et textures sont faites par le code.
   Repère du jeu : l'échelle Piouz est en (0, 0), le large (nord-nord-est) vers −z, l'est à droite. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TX = {
  fr: {echelle: 'Pars de l\'échelle Piouz', hi: '⚓ Kühlungsborn, mer Baltique : longe la digue, puis entre dans le port !', but: '🎯 Longe la digue, attrape la bouée boost, puis entre dans le port : +25 000', coude: '⚓ L\'entrée est à gauche : passe entre le feu rouge et le feu vert.', ici: '⚓ DANS LE PORT !', bravo: '📯 « Bravo ! » Tout le quai t\'applaudit. Willkommen in Kühlungsborn !', port: 'Entre dans le port', epis: 'Slalom entre les épis de la plage',
    ob: {digue: ['🪨 LA DIGUE !', '🪨 Garde quelques mètres d\'eau entre toi et les rochers.', '⚠️ Digue : vire !'], epi: ['🪵 L\'ÉPI !', '🪵 Les pieux vont jusqu\'au sable : contourne-les par le large.', '⚠️ Épi : vire !'], jetee: ['🪵 LA JETÉE !', '🪵 La Seebrücke est solide : passe au large de son bout.', '⚠️ Jetée : vire !'], bateau: ['⛵ LE BATEAU !', '⛵ Les voiliers dorment à quai : reste au milieu du bassin.', '⚠️ Bateau : vire !'], quai: ['⚓ LE QUAI !', '⚓ Reste au milieu du bassin, il y a toute la place.', '⚠️ Quai : vire !']}},
  en: {echelle: 'Start from the Piouz ladder', hi: '⚓ Kühlungsborn, Baltic Sea: follow the breakwater, then ride into the harbour!', but: '🎯 Follow the breakwater, catch the boost buoy, then ride into the harbour: +25,000', coude: '⚓ The entrance is on your left: go between the red light and the green light.', ici: '⚓ IN THE HARBOUR!', bravo: '📯 "Bravo!" The whole quay is cheering. Willkommen in Kühlungsborn!', port: 'Ride into the harbour', epis: 'Slalom around the beach groynes',
    ob: {digue: ['🪨 THE BREAKWATER!', '🪨 Keep a few metres of water between you and the rocks.', '⚠️ Breakwater: turn!'], epi: ['🪵 THE GROYNE!', '🪵 The posts go all the way to the sand: go around the sea end.', '⚠️ Groyne: turn!'], jetee: ['🪵 THE PIER!', '🪵 The Seebrücke is solid: go around its far end.', '⚠️ Pier: turn!'], bateau: ['⛵ THE BOAT!', '⛵ The sailboats are moored: stay in the middle of the basin.', '⚠️ Boat: turn!'], quai: ['⚓ THE QUAY!', '⚓ Stay in the middle of the basin, there is plenty of room.', '⚠️ Quay: turn!']}},
  es: {echelle: 'Sal desde la escalera Piouz', hi: '⚓ Kühlungsborn, mar Báltico: ¡sigue el espigón y entra en el puerto!', but: '🎯 Sigue el espigón, atrapa la boya boost y entra en el puerto: +25.000', coude: '⚓ La entrada está a la izquierda: pasa entre la luz roja y la luz verde.', ici: '⚓ ¡EN EL PUERTO!', bravo: '📯 «¡Bravo!» Todo el muelle te aplaude. ¡Willkommen in Kühlungsborn!', port: 'Entra en el puerto', epis: 'Eslalon entre los postes de la playa',
    ob: {digue: ['🪨 ¡EL ESPIGÓN!', '🪨 Deja unos metros de agua entre tú y las rocas.', '⚠️ Espigón: ¡gira!'], epi: ['🪵 ¡LOS POSTES!', '🪵 Los postes llegan hasta la arena: rodéalos por fuera.', '⚠️ Postes: ¡gira!'], jetee: ['🪵 ¡EL MUELLE DE MADERA!', '🪵 El Seebrücke es sólido: rodea su punta.', '⚠️ Muelle: ¡gira!'], bateau: ['⛵ ¡EL BARCO!', '⛵ Los veleros están amarrados: quédate en el centro de la dársena.', '⚠️ Barco: ¡gira!'], quai: ['⚓ ¡EL MUELLE!', '⚓ Quédate en el centro de la dársena, hay sitio de sobra.', '⚠️ Muelle: ¡gira!']}},
  it: {echelle: 'Parti dalla scala Piouz', hi: '⚓ Kühlungsborn, mar Baltico: costeggia il molo, poi entra nel porto!', but: '🎯 Costeggia il molo, prendi la boa boost, poi entra nel porto: +25.000', coude: '⚓ L\'ingresso è a sinistra: passa tra la luce rossa e la luce verde.', ici: '⚓ NEL PORTO!', bravo: '📯 «Bravo!» Tutta la banchina ti applaude. Willkommen in Kühlungsborn!', port: 'Entra nel porto', epis: 'Slalom tra i pennelli della spiaggia',
    ob: {digue: ['🪨 IL MOLO!', '🪨 Tieni qualche metro d\'acqua tra te e gli scogli.', '⚠️ Molo: vira!'], epi: ['🪵 IL PENNELLO!', '🪵 I pali arrivano fino alla sabbia: girali dal largo.', '⚠️ Pennello: vira!'], jetee: ['🪵 IL PONTILE!', '🪵 La Seebrücke è solida: gira intorno alla punta.', '⚠️ Pontile: vira!'], bateau: ['⛵ LA BARCA!', '⛵ Le barche sono ormeggiate: resta al centro della darsena.', '⚠️ Barca: vira!'], quai: ['⚓ LA BANCHINA!', '⚓ Resta al centro della darsena, c\'è tanto spazio.', '⚠️ Banchina: vira!']}},
  de: {echelle: 'Starte von der Piouz-Leiter', hi: '⚓ Kühlungsborn, Ostsee: Fahr an der Mole entlang und dann in den Hafen!', but: '🎯 Fahr an der Mole entlang, schnapp dir die Boost-Boje und dann ab in den Hafen: +25.000', coude: '⚓ Die Einfahrt ist links: Fahr zwischen dem roten und dem grünen Feuer durch.', ici: '⚓ IM HAFEN!', bravo: '📯 „Bravo!“ Der ganze Kai jubelt dir zu. Willkommen in Kühlungsborn!', port: 'Fahr in den Hafen', epis: 'Slalom um die Buhnen am Strand',
    ob: {digue: ['🪨 DIE MOLE!', '🪨 Halte ein paar Meter Abstand zu den Steinen.', '⚠️ Mole: Dreh ab!'], epi: ['🪵 DIE BUHNE!', '🪵 Die Pfähle reichen bis zum Sand: Fahr außen herum.', '⚠️ Buhne: Dreh ab!'], jetee: ['🪵 DIE SEEBRÜCKE!', '🪵 Die Seebrücke ist stabil: Fahr um den Brückenkopf herum.', '⚠️ Seebrücke: Dreh ab!'], bateau: ['⛵ DAS BOOT!', '⛵ Die Segelboote liegen am Steg: Bleib in der Mitte des Beckens.', '⚠️ Boot: Dreh ab!'], quai: ['⚓ DER KAI!', '⚓ Bleib in der Mitte des Beckens, da ist reichlich Platz.', '⚠️ Kai: Dreh ab!']}}};

/* pixel de la vue aérienne (1416 × 1094, nord en haut) → mètres du jeu ; la plage est redressée de 23,5° pour suivre l'axe x */
const PX = 0.436, A = 23.5*Math.PI/180, CA = Math.cos(A), SA = Math.sin(A), m = ([px, py]) => { const dx = px - 521, dy = py - 617; return [(CA*dx + SA*dy)*PX - 2, (CA*dy - SA*dx)*PX + 8]; };
/* bord de l'eau : plage de l'ouest (derrière le port), fond du port caché sous les quais, puis la grande plage vers l'est */
const PLAGE = [[470, 705], [530, 745], [620, 810], [710, 860], [820, 915], [925, 965], [1030, 1005], [1140, 1040], [1250, 1080], [1400, 1140]].map(m);
/* digues en gros blocs : est (coudée) puis nord ; r : demi-largeur, h : hauteur ; loin : blocs plus gros */
const ED = [[459, 700], [463, 600], [475, 480], [486, 345], [430, 301], [373, 274], [366, 205]].map(m), ND = [[543, 143], [520, 112], [480, 98], [300, 97], [150, 93], [0, 90]].map(m);
const J = []; ED.forEach((p, i) => { if(i) J.push({a: ED[i - 1], b: p, r: i < 2 ? 5.6 : 6.8, h: 2.1, n: 'e'}); }); ND.forEach((p, i) => { if(i) J.push({a: ND[i - 1], b: p, r: 6.8, h: 2.3, n: 'n', loin: i > 3}); });
/* épis de pieux : [côté sable, bout au large] ; le premier part de la digue, en diagonale */
const EPIS = [[[474, 700], [560, 632]], [[620, 812], [655, 735]], [[712, 862], [738, 782]], [[823, 912], [848, 842]], [[922, 962], [944, 898]], [[1024, 1006], [1045, 955]]].map(e => e.map(m));
/* chemins de quai le long des digues, côté port */
const QE = [[420, 770], [455, 355], [336, 300], [332, 215]].map(m), QN = [[205, 113], [0, 108]].map(m);
/* pontons : parallèles à l'axe z. Les plus à l'ouest ne sont pas repris */
const PONT = [{x: -127, z0: -22, z1: 108}, {x: -191, z0: -20, z1: 116}, {x: -248, z0: -81, z1: 116}];
const BOX = [[-316, 116, 270, 60], [-101, 108, 74, 60], [-46, 82, 26, 70]];   /* terre-pleins : x, z, largeur, profondeur */
const OUEST = {a: [-302, -112], b: [-316, 118]}, JET = {x: -372, z0: 84, z1: -142};   /* mole ouest ; Seebrücke : pied, tête (longueur vraie, 226 m) */
/* le bassin : on y est « dans le port » */
const TE = ED[ED.length - 1], BASSIN = [[TE[0] - 2, TE[1]], [TE[0] - 2, -181], ND[3], ND[5], OUEST.b, [-22, 90], QE[0], QE[1], QE[2], QE[3]];

const G = {x0: -330, z0: -230, w: 660, d: 330, nx: 440, nz: 220};   /* grille des distances : 1,5 m par case, lue pareil par le jeu et par les shaders */
const rng = s => () => (s = (s*16807) % 2147483647)/2147483647;
const sst = v => { const k = Math.max(0, Math.min(1, v)); return k*k*(3 - 2*k); };
const seg = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0])*ux + (z - a[1])*uz)/(ux*ux + uz*uz || 1))); return Math.hypot(x - a[0] - ux*k, z - a[1] - uz*k); };
const dans = (P, x, z) => { let s = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++) if((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0])*(z - P[i][1])/(P[j][1] - P[i][1]) + P[i][0]) s = !s; return s; };
const bord = (P, x, z) => { let d = 1e9; for(let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, seg(x, z, P[i], P[j])); return dans(P, x, z) ? d : -d; };
/* courbe douce qui passe par les points, un point tous les `step` mètres */
const smooth = (P, step) => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.max(2, Math.round(c.getLength()/step))).map(v => [v.x, v.z]); };

/* ---------- ce qui est solide ---------- */
/* voiliers à quai : tirage fixe, le même pour le dessin et pour les chocs. [x, z, sens, longueur, teinte] */
const BATEAUX = (() => { const r = rng(4242), B = []; for(const p of PONT) for(const s of [-1, 1]) for(let z = p.z0 + 5; z < p.z1 - 8; z += 4.7){ if(r() < 0.30) continue; const L = 0.86 + 0.30*r(); B.push([p.x + s*(1.7 + 4.9*L), z + 0.5*(r() - 0.5), s*(r() < 0.8 ? 1 : -1), L, r()]); } return B; })();
const cap = (d, x, z, a, b, r) => Math.min(d, seg(x, z, a, b) - r), boite = (x, z, [bx, bz, w, h]) => { const dx = Math.abs(x - bx - w/2) - w/2, dz = Math.abs(z - bz - h/2) - h/2; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); };
const dDigue = (x, z) => { let d = 1e3; for(const j of J) d = cap(d, x, z, j.a, j.b, j.r); return d; }, dEpi = (x, z) => { let d = 1e3; if(z > -12) for(const e of EPIS) d = cap(d, x, z, e[0], e[1], 0.3); return d; };
const dQuai = (x, z) => { let d = cap(1e3, x, z, OUEST.a, OUEST.b, 2.4); for(let i = 1; i < 4; i++) d = cap(d, x, z, QE[i - 1], QE[i], 1.7); d = cap(d, x, z, QN[0], QN[1], 1.7); for(const b of BOX) d = Math.min(d, boite(x, z, b)); return d; };
const dBat = (x, z) => { let d = 1e3; if(x > -330 && x < -90 && z > -110) { for(const p of PONT) d = cap(d, x, z, [p.x, p.z0], [p.x, p.z1], 1.1); for(const b of BATEAUX) if(Math.abs(z - b[1]) < 14) d = cap(d, x, z, [b[0] - 3.7*b[3], b[1]], [b[0] + 3.7*b[3], b[1]], 1.25); } return d; };
const dJetee = (x, z) => seg(x, z, [JET.x, JET.z0], [JET.x, JET.z1]) - 2.6;
const rock = (x, z) => Math.min(dDigue(x, z), dEpi(x, z), dQuai(x, z), dBat(x, z), dJetee(x, z));
/* le plus proche : [distance, sorte] */
const pres = (x, z) => { let b = [dDigue(x, z), 'digue']; for(const [d, k] of [[dEpi(x, z), 'epi'], [dQuai(x, z), 'quai'], [dBat(x, z), 'bateau'], [dJetee(x, z), 'jetee']]) if(d < b[0]) b = [d, k]; return b; };
/* vecteur unité qui s'éloigne le plus vite de F ; out : repousse un point à au moins m mètres des obstacles */
const away = (F, x, z) => { const a = F(x + 0.6, z) - F(x - 0.6, z), b = F(x, z + 0.6) - F(x, z - 0.6), l = Math.hypot(a, b) || 1; return [a/l, b/l]; };
const out = (p, m) => { for(let i = 0; i < 8; i++){ const k = rock(p.x, p.z); if(k >= m) break; const n = away(rock, p.x, p.z); p.x += n[0]*(m - k + 0.02); p.z += n[1]*(m - k + 0.02); } return p; };

/* ---------- houle ----------
   Part de la hauteur de houle en un point : 1 au large. La digue nord fait de l'ombre : diffraction (Fresnel) autour de son bout, moyenne d'énergie sur trois longueurs d'onde et cinq directions.
   Dans le bassin, encore moins. Seule la hauteur change ; elle ne dépend que de la position : même valeur pour l'image et pour la physique. */
const ZB = ND[0][1], XB = ND[0][0] + 6, CALM = {lam: [[17, 1], [21, 1.4], [27, 1]], dir: [[-0.42, 0.5], [-0.2, 1], [0, 1.4], [0.2, 1], [0.42, 0.5]]};
const fres = u => { const x = Math.abs(u), f = (1 + 0.926*x)/(2 + 1.792*x + 3.104*x*x), g = 1/(2 + 4.142*x + 3.492*x*x + 6.670*x*x*x), a = Math.PI*x*x/2, s = Math.sin(a), c = Math.cos(a), k = u < 0 ? -1 : 1; return [k*(0.5 + f*s - g*c), k*(0.5 - f*c - g*s)]; };
const shelter = (x, y) => { let e = 0, w = 0; for(const [l, wl] of CALM.lam) for(const [th, wd] of CALM.dir){ const q = Math.sqrt(2/(l*y)), A = fres((XB - x - th*y)*q), c = 0.5 - A[0], s = 0.5 - A[1]; e += wl*wd*(c*c + s*s)/2; w += wl*wd; } return Math.min(1, Math.sqrt(e/w)); };
/* z de l'axe de la digue nord à l'abscisse x (à l'ouest de son bout) */
const zNord = x => { for(let i = 1; i < ND.length; i++) if(x >= ND[i][0]) { const a = ND[i - 1], b = ND[i]; return a[1] + (b[1] - a[1])*(x - a[0])/(b[0] - a[0] || 1); } return ND[5][1]; };

export function makeBaltique(C){
  const {scene, gl, cam, sea, shoreMesh, seaU, sky, sun, WTEX, sandTex, MAG, FISH, fisher, JELLY, TOD, applyTod, MOB, ENV, S0, KS, lang, seaVis, OBJ_POS, popUp, toast, objDone, audio} = C, T = TX[lang] || TX.en;
  const LAND = [[-440, 78], [-400, 70], [-350, 66], [-322, 66], [-320, 172], [-24, 172], [-16, 70], ...smooth(PLAGE, 5)];
  /* ---------- distances : au sable (positive dans l'eau) et aux rochers ---------- */
  const N = G.nx*G.nz, D = new Float32Array(N), tex = new Uint16Array(N*4), Q = new Float32Array(N), half = THREE.DataUtils.toHalfFloat;
  /* l'abri varie doucement : calculé tous les 6 m, puis lissé sur la grille fine */
  const sN = Math.ceil(G.w/6) + 2, sM = Math.ceil((G.z0 + G.d - ZB)/6) + 2, SH = new Float32Array(sN*sM); for(let j = 0; j < sM; j++) for(let i = 0; i < sN; i++) SH[j*sN + i] = shelter(G.x0 + i*6, Math.max(4, j*6));
  const shel = (x, y) => { const u = Math.max(0, Math.min(sN - 1.001, (x - G.x0)/6)), v = Math.max(0, Math.min(sM - 1.001, y/6)), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j*sN + i; return (SH[n]*(1 - a) + SH[n + 1]*a)*(1 - b) + (SH[n + sN]*(1 - a) + SH[n + sN + 1]*a)*b; };
  for(let j = 0; j < G.nz; j++) for(let i = 0; i < G.nx; i++){ const x = G.x0 + (i + 0.5)*G.w/G.nx, z = G.z0 + (j + 0.5)*G.d/G.nz; let d2 = 1e9, inside = false;
    for(let k = 0; k + 1 < LAND.length; k++){ const ax = LAND[k][0], az = LAND[k][1], bx = LAND[k + 1][0], bz = LAND[k + 1][1], ux = bx - ax, uz = bz - az; let q = ((x - ax)*ux + (z - az)*uz)/(ux*ux + uz*uz); q = q < 0 ? 0 : q > 1 ? 1 : q;
      const ex = x - ax - ux*q, ez = z - az - uz*q, e = ex*ex + ez*ez; if(e < d2) d2 = e; if((ax > x) !== (bx > x) && z > az + (x - ax)*uz/ux) inside = !inside; }
    const n = j*G.nx + i, y = z - ZB, dv = x < ND[0][0] ? z - zNord(x) : y + 0.6*(x - ND[0][0]); D[n] = inside ? -Math.sqrt(d2) : Math.sqrt(d2);
    let q = 1 + (shel(x, y) - 1)*sst((dv + 7)/14); q *= 1 - 0.55*sst((bord(BASSIN, x, z) + 5)/12); Q[n] = Math.max(0.07, q);
    tex[4*n] = half(D[n]); tex[4*n + 1] = half(Math.min(60, dDigue(x, z), dEpi(x, z) + 1.2)); tex[4*n + 2] = half(Q[n]); tex[4*n + 3] = half(1); }
  const sdT = new THREE.DataTexture(tex, G.nx, G.nz, THREE.RGBAFormat, THREE.HalfFloatType); sdT.minFilter = sdT.magFilter = THREE.LinearFilter; sdT.needsUpdate = true;
  const rd = F => (x, z) => { const u = Math.max(0, Math.min(G.nx - 1.001, (x - G.x0)/G.w*G.nx - 0.5)), v = Math.max(0, Math.min(G.nz - 1.001, (z - G.z0)/G.d*G.nz - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j*G.nx + i;
    return (F[n]*(1 - a) + F[n + 1]*a)*(1 - b) + (F[n + G.nx]*(1 - a) + F[n + G.nx + 1]*a)*b; }, d = rd(D), calm = rd(Q);
  /* bord de l'eau à l'abscisse x, en venant de la plage (repères posés sur le sable) */
  const shoreZ = x => { let z = 92; while(z > -60 && d(x, z) < 0) z -= 0.5; return z; };

  const GL = `uniform sampler2D bqT; vec3 sdQ(vec2 p){ return texture2D(bqT, (p - vec2(${G.x0.toFixed(1)}, ${G.z0.toFixed(1)}))/vec2(${G.w.toFixed(1)}, ${G.d.toFixed(1)})).rgb; } vec2 sdA(vec2 p){ return sdQ(p).rg; }\n`;
  const kP = `(${S0} + ${KS}*abs(p.x))`, kW = `(${S0} + ${KS}*abs(vW.x))`, swap = (s, a, b) => { if(!s.includes(a)) throw new Error('Kühlungsborn : shader introuvable : ' + a); return s.split(a).join(b); };
  seaU.bqT = {value: sdT};
  const vert = s => GL + swap(swap(swap(s, 'float h(vec2 p){ ', 'float h(vec2 p){ vec3 sq = sdQ(p); '), 'p.y - ' + kP, '-sq.x'), 'edge*(H*WA*', 'edge*(sq.z*H*WA*').replace('am = edge*H*WA*', 'am = sq.z*edge*H*WA*');
  /* la mer et les rouleaux de la Baltique : mêmes shaders, mêmes réglages, seule la forme du bord change (copies : ceux de Maguelone ne bougent pas) */
  const seaM = sea.material.clone(); seaM.uniforms = seaU; seaM.onBeforeCompile = sea.material.onBeforeCompile;
  /* perf : la carte des distances est lue une seule fois par sommet, puis sert aux trois hauteurs (la vague et sa pente) */
  seaM.vertexShader = swap(swap(vert(sea.material.vertexShader), 'float h(vec2 p){ vec3 sq = sdQ(p); ', 'vec3 sq; float h(vec2 p){ '), 'vec4 w = modelMatrix*vec4(position, 1.0);', 'vec4 w = modelMatrix*vec4(position, 1.0); sq = sdQ(w.xz);');
  /* 🪨 au pied des rochers : eau sombre, puis écume qui monte et retombe */
  /* eau de la Baltique : gris-vert, peu salée, sable remué au bord ; petites crêtes blanches du vent un peu partout */
  const murk = s => swap(swap(swap(s, 'lin(vec3(0.10,0.58,0.60)), shal*0.8', 'lin(vec3(0.115,0.33,0.33)), shal*0.62'), 'lin(vec3(0.56,0.80,0.68)), sandV*0.62*fxq', 'lin(vec3(0.44,0.49,0.41)), sandV*0.62*fxq'), '0.20*cap*smoothstep(0.52, 0.8,', '0.46*max(cap, 0.35)*smoothstep(0.50, 0.74,');
  seaM.fragmentShader = GL + swap(swap(swap(murk(sea.material.fragmentShader), kW + ' - vW.z', 'sQ.x'), 'void main(){ vec3 V = cam - vW;', 'void main(){ vec3 sQ = sdQ(vW.xz); vec3 V = cam - vW;'), '/* ombre du rider', `{ float dR = sQ.y; if(dR < 16.0){ float hW = 0.5 + 0.5*vH, ex = sQ.z*smoothstep(0.03, 0.30, H*WA), bz = texture2D(wt, p/9.0 + vec2(t*0.02, -t*0.03)).a, w = (0.7 + 1.6*hW + 3.6*(bz - 0.4) + 0.6*sin(t*0.9 + p.x*0.21))*(0.75 + 1.5*ex);
        c = mix(c, c*vec3(0.55, 0.62, 0.62), (1.0 - smoothstep(0.0, 7.0, dR))*0.55);
        /* côté large : l'eau brassée blanchit jusqu'à une douzaine de mètres, en dentelle qui repart */
        float ret = (1.0 - smoothstep(1.0, 9.0 + 6.0*bz, dR))*ex, l2 = 0.55*texture2D(wt, p/4.1 + vec2(t*0.015, t*0.05)).b + 0.45*B.b; c = mix(c, vec3(0.80, 0.89, 0.88), ret*0.30); c = mix(c, vec3(0.90, 0.95, 0.95), ret*smoothstep(0.98 - 0.62*ret, 1.12 - 0.42*ret, l2 + 0.10)*0.62);
        float am2 = 1.0 - smoothstep(0.0, max(w, 0.4), dR), f2 = am2*smoothstep(0.92 - 0.72*am2, 1.12 - 0.55*am2, 0.55*C.b + 0.45*B.b + 0.30); c = mix(c, vec3(0.93, 0.96, 0.96), clamp(f2, 0.0, 1.0)*0.86); } }
      /* ombre du rider`);
  const shM = shoreMesh.material.clone(); shM.uniforms = seaU; shM.onBeforeCompile = shoreMesh.material.onBeforeCompile; shM.vertexShader = vert(shoreMesh.material.vertexShader); shM.fragmentShader = shoreMesh.material.fragmentShader;
  /* une bande de rouleaux par baie, le long du sable ; elle s'arrête avant les digues */
  /* rouleaux le long de la grande plage */
  const shG = (() => { const pos = [], uv = [], idx = [], NV = 20, P = smooth(PLAGE, MOB ? 2.4 : 1.6).filter(p => p[0] > 4 && p[0] < 345), NX = P.length - 1;
      P.forEach((q, i) => { const a = P[Math.max(0, i - 3)], c = P[Math.min(NX, i + 3)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let nx = (c[1] - a[1])/L, nz = -(c[0] - a[0])/L; if(nz > 0){ nx = -nx; nz = -nz; }
        for(let j = 0; j <= NV; j++){ const v = j/NV, o = 16 - 17*v; pos.push(q[0] + nx*o, 0, q[1] + nz*o); uv.push(i/NX, v); } });
      for(let j = NV - 1; j >= 0; j--) for(let i = 0; i < NX; i++){ const a = i*(NV + 1) + j, b1 = a + 1, c1 = a + NV + 2, d1 = a + NV + 1; idx.push(a, d1, b1, b1, d1, c1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; })();

  const root = new THREE.Group(), r = rng(77), MS = o => new THREE.MeshStandardMaterial(Object.assign({roughness: 0.95, envMapIntensity: ENV.k*0.5}, o)), TMP = new THREE.Color();
  /* ---------- sable ---------- */
  { const sh = new THREE.Shape(); LAND.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.lineTo(430, 260); sh.lineTo(-430, 260);
    const g = new THREE.ShapeGeometry(sh), u = g.attributes.uv; for(let i = 0; i < u.count; i++) u.setXY(i, u.getX(i)/680, u.getY(i)/680);
    const mt = MS({color: '#ded3c4', map: sandTex, side: THREE.DoubleSide, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6}); mt.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; s.uniforms.uT = seaU.t; s.uniforms.bqT = seaU.bqT;
      s.vertexShader = 'varying vec3 vSw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSw = (modelMatrix*vec4(position, 1.0)).xyz;');
      s.fragmentShader = GL + 'uniform sampler2D wt; uniform float uT; varying vec3 vSw; float sWet;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float d = -sdA(vSw.xz).x, n = texture2D(wt, vSw.xz/26.0).a, n2 = texture2D(wt, vSw.xz/5.0).a, n3 = texture2D(wt, vSw.xz/61.0).a, run = 2.6 + 1.2*sin(uT*0.55 + vSw.x*0.045) + 1.3*(n - 0.5);
          sWet = 1.0 - smoothstep(4.2, 6.4, d + 2.2*(n - 0.5)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.55, 0.50), sWet); diffuseColor.rgb *= (0.90 + 0.16*n2)*(0.92 + 0.16*n3);
          /* laisse de mer : une bande de galets sombres et d'algues, comme sur la photo */
          { float gal = smoothstep(2.6, 4.2, d + 2.0*(n - 0.5))*(1.0 - smoothstep(6.0, 10.5, d + 3.0*(n - 0.5))), p1 = texture2D(wt, vSw.xz/0.9).a, p2 = texture2D(wt, vSw.zx/0.37).a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.28, 0.27)*(0.55 + 0.9*p2), gal*smoothstep(0.42, 0.60, 0.55*p1 + 0.45*p2)*0.85); }
          float film = 1.0 - smoothstep(run - 0.25, run, d), foam = smoothstep(run - 0.9, run - 0.05, d)*film; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.62, 0.58), film*0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95), foam*smoothstep(0.25, 0.7, texture2D(wt, vSw.xz/2.4).b + 0.25)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1.0, 0.32, sWet);'); };
    const s = new THREE.Mesh(g.rotateX(Math.PI/2), mt); s.position.y = -0.32; s.receiveShadow = true; root.add(s); }

  /* ---------- digues : gros blocs en instances sur un cœur sombre ---------- */
  const block = (sd, lo) => { const q = rng(sd); let g = lo ? new THREE.OctahedronGeometry(1, 1) : new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position;
    for(let i = 0; i < p.count; i++){ const f = v => Math.sign(v)*Math.pow(Math.abs(v), 0.62), k = 0.86 + 0.26*q(); p.setXYZ(i, f(p.getX(i))*k, f(p.getY(i))*k*0.92, f(p.getZ(i))*k); } g.computeVertexNormals(); g = g.toNonIndexed(); const so = g.attributes.normal.clone(); g.computeVertexNormals(); const n = g.attributes.normal, V = new THREE.Vector3(), W = new THREE.Vector3(); for(let i = 0; i < n.count; i++){ V.fromBufferAttribute(n, i).multiplyScalar(0.62).addScaledVector(W.fromBufferAttribute(so, i), 0.38).normalize(); n.setXYZ(i, V.x, V.y, V.z); }
    /* les faces tournées vers le bas ne se voient jamais : retirées */
    const P0 = g.attributes.position.array, N0 = g.attributes.normal.array, PA = [], NA = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for(let i = 0; i < P0.length; i += 9){ a.fromArray(P0, i); b.fromArray(P0, i + 3).sub(a); c.fromArray(P0, i + 6).sub(a); if(b.cross(c).normalize().y < -0.45) continue; for(let k = 0; k < 9; k++){ PA.push(P0[i + k]); NA.push(N0[i + k]); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(PA, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(NA, 3)); return o; };
  const BK = [block(5), block(23), block(61), block(17, 1), block(29, 1)], rockM = MS({color: '#ffffff', roughness: 0.92});
  /* teinte du bloc, taches, bas mouillé et presque noir, algues à la ligne d'eau */
  rockM.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; for(const k of ['t', 'H', 'WA', 'WK']) s.uniforms[k] = seaU[k]; s.vertexShader = 'uniform float t, H, WA; uniform vec3 WK; attribute float aEx; varying vec3 vRk; varying vec3 vRn; varying vec3 vRw;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { mat4 iM = modelMatrix;\n #ifdef USE_INSTANCING\n iM = iM*instanceMatrix;\n #endif\n vRk = (iM*vec4(position, 1.0)).xyz; vRn = normalize(mat3(iM)*normal);
      /* niveau de l'eau devant le bloc (même vague que la mer), eau qui monte juste après la crête, hauteur dans le bloc */
      vec2 pc = vec2(iM[3][0], iM[3][2] - 2.0); float ph = dot(pc, WK.xy) + WK.z*t, am = H*WA*aEx; vRw = vec3(-0.4 + am*sin(ph), am*max(0.0, sin(ph - 0.7))*2.6, position.y); }`);
    s.fragmentShader = 'uniform sampler2D wt; varying vec3 vRk; varying vec3 vRn; varying vec3 vRw; float rWet, rBl;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w = abs(vRn); vec2 q = w.y > 0.6 ? vRk.xz : w.x > w.z ? vRk.zy : vRk.xy; float a = texture2D(wt, q/3.1).a, b = texture2D(wt, q.yx/0.9 + 0.3).a, v = texture2D(wt, vec2(q.x/7.0, q.y/1.1)).a, big = texture2D(wt, vRk.xz/23.0).a;
        /* granit clair : grandes taches, grain, lits de pierre à peine marqués ; plus sombre au pied de chaque bloc, là où la lumière n'entre pas */
        diffuseColor.rgb *= 0.46 + 0.52*a + 0.50*b; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.10, 0.97, 0.86), smoothstep(0.42, 0.68, v)*0.55); diffuseColor.rgb *= 1.0 - 0.16*smoothstep(0.06, 0.0, abs(v - 0.5))*step(0.42, b); diffuseColor.rgb *= 0.84 + 0.34*big;
        diffuseColor.rgb *= 0.42 + 0.58*smoothstep(-0.75, 0.30, vRw.z + 0.25*(a - 0.5));
        float y = vRk.y + 0.9*(a - 0.5), wl = vRw.x + 0.4; rWet = 1.0 - smoothstep(0.35 + 0.6*vRw.y, 1.15 + 1.5*vRw.y, y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.38, 0.35, 0.33), rWet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.055, 0.03), (1.0 - smoothstep(-0.2, 0.35, y))*0.75);
        /* l'eau blanche qui grimpe sur les blocs puis coule entre eux */
        float hau = vRk.y - vRw.x - vRw.y*(0.25 + 1.1*a*a), den = 0.6*texture2D(wt, vec2(q.x/1.1, q.y/3.4 + vRw.y*0.5)).b + 0.4*a, bl = (1.0 - smoothstep(-0.25, 0.35, hau))*smoothstep(0.03, 0.30, vRw.y); rBl = bl*smoothstep(0.62 - 0.20*bl, 0.86 - 0.16*bl, den + 0.22*(1.0 - smoothstep(-0.2, 0.5, vRk.y - vRw.x))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.87), rBl*0.80); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.38, rWet);')
      /* grain de la roche : relief lu dans la texture de bruit */
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 w = abs(vRn); vec2 q = w.y > 0.6 ? vRk.xz : w.x > w.z ? vRk.zy : vRk.xy; vec2 g1 = texture2D(wt, q/2.3).rg - 0.5, g2 = texture2D(wt, q.yx/0.7).rg - 0.5; vec2 g = g1*1.1 + g2*0.7; vec3 T = normalize(cross(normal, vec3(0.31, 0.89, 0.33))), B2 = cross(normal, T); normal = normalize(normal + (T*g.x + B2*g.y)*${MOB ? '0.0' : '0.9'}); }`); };
  const O3 = new THREE.Object3D(), TINT = ['#a7a19a', '#938c86', '#b9b2a9', '#857f7b', '#a8978a', '#c4beb5', '#8d8078'];
  const top = (j, o, h) => j.h*(1 - Math.pow(Math.min(1, Math.max(0, (Math.abs(o)/j.r - 0.42)/0.62)), 1.5))*h - 0.35;   /* coupe : plateau puis talus */
  /* 3 lots × 2 formes de bloc = 6 dessins pour les deux digues ; la digue nord, le pied de plage et le côté port, vus de plus loin, ont des blocs plus simples */
  const BL = Array.from({length: 6}, () => ({m: [], e: [], c: []}));
  J.forEach((j, n) => { const L = Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]), ux = (j.b[0] - j.a[0])/L, uz = (j.b[1] - j.a[1])/L, far = j.loin, fa = n === 0 || J[n - 1].n !== j.n, fb = n === J.length - 1 || J[n + 1].n !== j.n, st = (far ? 3.0 : j.n === 'n' ? 2.45 : 2.15)*(MOB ? 1.28 : 1), P = [];
    /* blocs en quinconce, dans la capsule (bouts arrondis) */
    for(let v = -j.r*0.74; v <= j.r*0.76; v += st*0.8){ const row = Math.round(v/st), e = Math.sqrt(Math.max(0, j.r*j.r*0.62 - v*v)); for(let q = -e*(fa ? 1 : 0.25) + (row & 1)*st*0.5; q <= L + e*(fb ? 1 : 0.25); q += st*(0.86 + 0.28*r())){ const o = Math.max(Math.abs(v), q < 0 ? Math.hypot(v, q) : q > L ? Math.hypot(v, q - L) : 0); P.push([q, v + (r() - 0.5)*st*0.35, o]); } }
    /* une rangée de pied tout autour, enfoncée sous l'eau : pas de jour sous les blocs dans le creux des vagues */
    { const R1 = j.r*0.93, per = 2*L + 2*Math.PI*R1, k = Math.round(per/(st*0.82)); for(let i = 0; i < k; i++){ let e = i*per/k; if(e < L) P.push([e, R1, j.r]); else if((e -= L) < Math.PI*R1){ if(!fb) continue; const a = e/R1; P.push([L + R1*Math.sin(a), R1*Math.cos(a), j.r]); } else if((e -= Math.PI*R1) < L) P.push([L - e, -R1, j.r]); else { if(!fa) continue; const a = (e - L)/R1; P.push([-R1*Math.sin(a), -R1*Math.cos(a), j.r]); } } }
    P.forEach(([q, v, o], i) => { const s = st*(0.50 + 0.17*r()), lo = Math.max(0, Math.min(1, (o/j.r - 0.7)/0.25)), big = r() < 0.12 ? 1.22 : 1;
        O3.position.set(j.a[0] + ux*q - uz*v, top(j, o, 0.9 + 0.2*r()) - s*0.25 + (r() - 0.5)*0.35 - lo*0.20, j.a[1] + uz*q + ux*v); O3.rotation.set((r() - 0.5)*0.5, r()*6.28, (r() - 0.5)*0.5); O3.scale.set(s*(1 + 0.35*r())*big, s*(0.62 + 0.25*r())*big*(1 + 1.05*lo), s*big); O3.updateMatrix(); const B = BL[2*(j.n === 'n' || O3.position.z > 18 || v < (MOB ? 2.4 : 1.0) ? 2 : n < 3 ? 0 : 1) + (i & 1)]; B.m.push(O3.matrix.clone()); B.e.push(o > j.r*0.45 ? calm(O3.position.x, O3.position.z - 3) : 0);
        B.c.push(new THREE.Color(TINT[Math.floor(r()*TINT.length)]).multiplyScalar(0.82 + 0.32*r())); }); });
  BL.forEach((B, b) => { const g = BK[b < 4 ? (b + (b >> 1)) % 3 : b - 1], gi = new THREE.BufferGeometry(); for(const k in g.attributes) gi.setAttribute(k, g.attributes[k]); gi.setAttribute('aEx', new THREE.InstancedBufferAttribute(new Float32Array(B.e), 1)); const im = new THREE.InstancedMesh(gi, rockM, B.m.length); B.m.forEach((q, i) => { im.setMatrixAt(i, q); im.setColorAt(i, B.c[i]); }); im.computeBoundingSphere(); root.add(im); C.champ && C.champ(im); });

  /* ---------- pièces fondues : une matière unie, une matière à fenêtres ---------- */
  const canvas = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d', {willReadFrequently: true})); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /* mur de villa : enduit clair, une fenêtre blanche par case (4 m × 3 m) */
  const murT = canvas(128, 96, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 128, 96); c.fillStyle = 'rgba(90,80,70,.12)'; c.fillRect(0, 90, 128, 6); c.fillStyle = '#f7f7f4'; c.fillRect(40, 24, 48, 50); c.fillStyle = '#4b6070'; c.fillRect(44, 28, 19, 42); c.fillRect(66, 28, 18, 42); c.fillStyle = '#93adbd'; c.fillRect(44, 28, 19, 14); c.fillRect(66, 28, 18, 14); c.fillStyle = 'rgba(70,60,50,.35)'; c.fillRect(38, 74, 52, 3); });
  const P = {uni: [], mur: []};
  /* met la couleur, les cases de texture (en mètres) et range la pièce avec les autres de même matière */
  const put = (k, g, col, su, sv, y0 = 0) => { g = g.index ? g.toNonIndexed() : g; if(!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count*2), co = new Float32Array(p.count*3); TMP.set(col); let mx = Infinity, mz = Infinity; for(let i = 0; i < p.count; i++){ mx = Math.min(mx, p.getX(i)); mz = Math.min(mz, p.getZ(i)); }
    for(let i = 0; i < p.count; i++){ const X = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); uv[2*i] = (X ? p.getZ(i) - mz : p.getX(i) - mx)/(su || 1); uv[2*i + 1] = (p.getY(i) - y0)/(sv || 1); co[3*i] = TMP.r; co[3*i + 1] = TMP.g; co[3*i + 2] = TMP.b; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); P[k].push(g); };
  const box = (w, h, dp, x, y, z) => new THREE.BoxGeometry(w, h, dp).translate(x, y + h/2, z + dp/2), Y0 = -0.3;
  const cyl = (a, b, h, x, y, z, n = 5) => new THREE.CylinderGeometry(a, b, h, n, 1, true).translate(x, y + h/2, z);
  /* villa : murs à fenêtres, toit à deux ou quatre pentes */
  const house = (x, z, w, ne, dp, wall, tile, hip, y = Y0) => { const h = ne*3; put('mur', box(w, h, dp, x, y, z), wall, 4, 3, y); const e = 0.5, H = 1.6 + w*0.20, a = [x - w/2 - e, y + h, z - e], b = [x + w/2 + e, y + h, z + dp + e], i = hip ? w*0.30 : 0, k = (a[2] + b[2])/2, l = [a[0] + i, a[1] + H, k], q = [b[0] - i, a[1] + H, k];
    const g = new THREE.BufferGeometry(), V = [a, l, q, a, q, [b[0], a[1], a[2]], b, q, l, b, l, [a[0], a[1], b[2]], [a[0], a[1], b[2]], l, a, [b[0], a[1], a[2]], q, b].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); put('uni', g, tile); };
  const pick = a => a[Math.floor(r()*a.length)], barre = (a, b, y, w, h, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); put('uni', new THREE.BoxGeometry(L, h, w).rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0])/2, y, (a[1] + b[1])/2), col); };
  /* le long d'un chemin : f(x, z, angle) tous les p mètres */
  const file = (a, b, p, f) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L/p)); for(let i = 0; i <= n; i++) f(a[0] + (b[0] - a[0])*i/n, a[1] + (b[1] - a[1])*i/n, i); };

  /* cœur des digues : ferme les trous entre les blocs */
  for(const j of J){ const L = Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]); put('uni', new THREE.CapsuleGeometry(1, L/(j.r*0.86), 2, 8).rotateZ(Math.PI/2).scale(j.r*0.86, j.h*0.55, j.r*0.80).rotateY(-Math.atan2(j.b[1] - j.a[1], j.b[0] - j.a[0])).translate((j.a[0] + j.b[0])/2, -0.1, (j.a[1] + j.b[1])/2), '#37322d'); }

  /* ---------- port : terre-pleins, chemins de quai, mole ouest ---------- */
  const YQ = 1.05, BETON = '#a9a7a2', BOIS = '#8d7a66';   /* dessus des quais */
  for(const [x, z, w, h] of BOX){ put('uni', box(w, YQ + 1.9, h, x + w/2, -1.9, z), '#b4b0a9'); put('uni', box(w + 0.2, 0.28, 0.7, x + w/2, YQ - 0.14, z - 0.1), '#d8d4cb'); }
  for(let i = 1; i < 4; i++) barre(QE[i - 1], QE[i], -0.35, 3.4, 2.8, BETON); barre(QN[0], QN[1], -0.35, 3.4, 2.8, BETON); barre(OUEST.a, OUEST.b, -0.2, 4.6, 3.2, '#a19c95');
  const rail = (a, b) => { file(a, b, MOB ? 6 : 3, (x, z) => put('uni', box(0.07, 1.0, 0.07, x, YQ, z), '#dfe5e8')); barre(a, b, YQ + 0.98, 0.07, 0.07, '#eef2f4'); if(!MOB) barre(a, b, YQ + 0.52, 0.05, 0.05, '#dfe5e8'); };
  { const dx = 1.5; rail([QE[0][0] - dx, QE[0][1]], [QE[1][0] - dx, QE[1][1] + 2]); rail([QE[1][0] - 2, QE[1][1] + dx], [QE[2][0] + 1, QE[2][1] + dx]); }
  /* réverbères */
  const lampe = (x, z, y = YQ, h = 4.2) => { put('uni', cyl(0.05, 0.08, h, x, y, z, 4), '#46525c'); put('uni', box(0.5, 0.16, 0.3, x, y + h, z - 0.15), '#fff4d2'); };
  file(QE[0], QE[1], 26, (x, z, i) => i && lampe(x + 1.2, z)); file(QN[0], QN[1], 26, (x, z) => lampe(x, z - 1.2));
  /* feux d'entrée : rouge à gauche en entrant (bout de la digue est), vert à droite (bout de la digue nord) */
  const FEUX = [[TE[0] + 0.5, TE[1] + 1.5, '#e3342b'], [ND[0][0] - 1.5, ND[0][1] - 0.6, '#169a52']];
  FEUX.forEach(([x, z, c]) => { put('uni', cyl(1.25, 1.5, 1.4, x, 1.1, z, 8), '#c9c5bd'); put('uni', cyl(0.62, 0.78, 3.4, x, 2.5, z, 8), c); put('uni', cyl(0.80, 0.80, 0.9, x, 3.7, z, 8), '#f4f4f0'); put('uni', new THREE.CylinderGeometry(1.0, 1.0, 0.16, 8).translate(x, 5.95, z), '#f4f4f0'); put('uni', cyl(0.42, 0.42, 0.75, x, 6.0, z, 6), c); put('uni', new THREE.ConeGeometry(0.62, 0.5, 8).translate(x, 7.0, z), c); });
  /* pontons de bois et leurs doigts */
  for(const p of PONT){ put('uni', box(2.2, 0.42, p.z1 - p.z0 + 4, p.x, -0.30, p.z0), BOIS); for(const s of [-1, 1]) for(let z = p.z0 + 2.6; z < p.z1 - 8; z += MOB ? 9.4 : 4.7) put('uni', box(6.2, 0.22, 0.55, p.x + s*4.0, -0.24, z), '#9b8871'); file([p.x, p.z0 + 3], [p.x, p.z1 - 4], 30, (x, z) => lampe(x + 0.8, z, 0.1, 2.2)); }

  /* ---------- voiliers : une seule forme en instances, les mâts se balancent ---------- */
  const TILLE = [], CT = [], tri = (a, b, c, col) => { TMP.set(col); for(const p of [a, b, c]){ TILLE.push(...p); CT.push(TMP.r, TMP.g, TMP.b); } }, quad = (a, b, c, e, col) => { tri(a, b, c, col); tri(a, c, e, col); };
  { const S = [[4.5, 1.05, 0.92], [2.4, 1.42, 0.90], [0, 1.52, 0.95], [-2.5, 1.12, 1.06], [-4.1, 0.50, 1.18], [-4.9, 0.02, 1.28]], sec = ([z, b, h]) => [[-b, h, z], [-b*0.90, 0.15, z*0.985], [0, -0.35, z*0.93], [b*0.90, 0.15, z*0.985], [b, h, z]];
    for(let i = 0; i + 1 < S.length; i++){ const a = sec(S[i]), b = sec(S[i + 1]); for(let k = 0; k < 4; k++) quad(a[k], b[k], b[k + 1], a[k + 1], k === 1 || k === 2 ? '#27394f' : '#fbfbf7'); quad([a[4][0], a[4][1], a[4][2]], b[4], b[0], a[0], '#cdb894'); } { const a = sec(S[0]); tri(a[0], a[1], a[2], '#eceae2'); tri(a[0], a[2], a[4], '#eceae2'); tri(a[4], a[2], a[3], '#eceae2'); }
    /* rouf, mât, bôme et sa voile pliée, bout-dehors et haubans */
    const bx = (x0, x1, y0, y1, z0, z1, q, col, vit = col) => { const A = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], B = [[x0*q, y1, z0 + 0.35], [x1*q, y1, z0 + 0.35], [x1*q, y1, z1], [x0*q, y1, z1]]; for(let i = 0; i < 4; i++){ const j = (i + 1) % 4; quad(A[i], B[i], B[j], A[j], i % 2 ? vit : col); } quad(B[0], B[3], B[2], B[1], col); };
    bx(-0.86, 0.86, 0.92, 1.42, -2.5, 1.2, 0.82, '#f6f5ef', '#51626e'); bx(-0.055, 0.055, 0.95, 11.6, -0.95, -0.45, 1, '#f4f6f7'); bx(-0.17, 0.17, 1.86, 2.18, -0.6, 3.6, 0.6, '#2d5f9e');
    if(!MOB) for(const s of [-1, 1]) tri([s*1.45, 0.95, -0.5], [s*1.41, 0.95, -0.45], [0, 10.8, -0.7], '#8b969c'); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(TILLE, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(CT, 3)); g.computeVertexNormals();
    const mt = MS({vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, envMapIntensity: ENV.k*1.5}); mt.onBeforeCompile = s => { s.uniforms.t = seaU.t; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float ph = instanceMatrix[3][0]*0.9 + instanceMatrix[3][2]*1.7; transformed.x += transformed.y*(0.014*sin(t*1.25 + ph) + 0.008*sin(t*2.1 + ph*1.6)); transformed.y += 0.05*sin(t*1.7 + ph); }'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*0.26;'); };   /* coques et mâts blancs restent clairs à contre-jour */
    const B = MOB ? BATEAUX.filter(b => b[0] > -205 || b[1] < 30) : BATEAUX, im = new THREE.InstancedMesh(g, mt, B.length), O = new THREE.Object3D(), TB = ['#ffffff', '#f6efe0', '#dfe9f2', '#f3dcd2', '#cfdde8', '#e9f0e2']; B.forEach(([x, z, s, L, c], i) => { O.position.set(x, -0.40, z); O.rotation.set(0, s*Math.PI/2, 0); O.scale.set(L, L*(0.92 + 0.2*c), L); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, TMP.set(TB[Math.floor(c*6)])); }); im.computeBoundingSphere(); root.add(im); }

  /* ---------- pieux : épis de la plage et jambes de la Seebrücke ---------- */
  { const W = [], q = rng(31), st = MOB ? 0.62 : 0.48; for(const [a, b] of EPIS){ const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round((L + 7)/st); for(let i = 0; i <= n; i++){ const k = (i*st - 7)/L, u = (b[0] - a[0])/L, v = (b[1] - a[1])/L; W.push([a[0] + (b[0] - a[0])*k + 0.07*(q() - 0.5), 0.42 + 0.30*q() + 0.16*Math.sin(i*0.23) - (k < 0 ? -k*L*0.02 : 0), a[1] + (b[1] - a[1])*k + 0.07*(q() - 0.5), st*0.55*(0.9 + 0.25*q()), 2.6]); }
      /* le dernier pieu, plus haut, balisé */ W.push([b[0], 1.5, b[1], 0.20, 4]); }
    for(let z = JET.z0 - 4; z > JET.z1; z -= 8) for(const s of [-1.5, 1.5]) W.push([JET.x + s, 3.1, z, 0.34, 6]); for(const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) W.push([JET.x + x, 3.1, JET.z1 + z, 0.34, 6]);
    const g = new THREE.CylinderGeometry(1, 1.06, 1, 5, 1).translate(0, -0.5, 0); { const p = g.index.array, k = []; for(let i = 0; i < p.length; i += 3){ const y = [0, 1, 2].map(n => g.attributes.position.getY(p[i + n])); if(y.every(v => v < -0.9)) continue; k.push(p[i], p[i + 1], p[i + 2]); } g.setIndex(k); }
    const mt = MS({color: '#ffffff', roughness: 0.9}); mt.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; s.vertexShader = 'varying vec3 vRk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRk = (modelMatrix*instanceMatrix*vec4(position, 1.0)).xyz;');
      s.fragmentShader = 'uniform sampler2D wt; varying vec3 vRk;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float a = texture2D(wt, vec2((vRk.x + vRk.z)*1.7, vRk.y*0.22)).a, b = texture2D(wt, vRk.xz*0.31).a; diffuseColor.rgb *= 0.55 + 0.85*a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.05, 0.028), (1.0 - smoothstep(-0.30, 0.12 + 0.3*b, vRk.y))*0.85); }`); };
    const im = new THREE.InstancedMesh(g, mt, W.length), O = new THREE.Object3D(); W.forEach(([x, y, z, e, h], i) => { O.position.set(x, y, z); O.rotation.set(0, i*1.3, h > 5 ? 0 : 0.04*Math.sin(i*2.7)); O.scale.set(e*0.62, h, e*0.62); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, TMP.set(h === 4 ? '#e9c23a' : ['#7a6552', '#66564a', '#8b745f', '#6f5d4e'][i % 4])); }); im.computeBoundingSphere(); root.add(im); C.champ && C.champ(im); /* hors champ : pas dessiné */ }

  /* ---------- Seebrücke : tablier, garde-corps, réverbères, tête avec abri ---------- */
  { const {x, z0, z1} = JET, L = z0 - z1, B2 = '#a08a72'; put('uni', box(3.6, 0.35, L, x, 3.05, z1), B2); put('uni', box(11, 0.35, 11, x, 3.05, z1 - 5.5), B2); for(const s of [-1.7, 1.7]){ put('uni', box(0.09, 0.10, L, x + s, 4.45, z1), '#cdbfa9'); put('uni', box(0.06, 0.07, L, x + s, 3.95, z1), '#b9a98f'); for(let z = z1; z < z0; z += MOB ? 8 : 4) put('uni', box(0.12, 1.1, 0.12, x + s, 3.4, z), '#b9a98f'); }
    for(let z = z1 + 12; z < z0; z += 24) lampe(x + 1.5, z, 3.4, 3.6); put('uni', box(4.4, 2.5, 3, x, 3.4, z1 - 4), '#dfe7ea'); put('uni', new THREE.ConeGeometry(3.7, 1.5, 4, 1).rotateY(Math.PI/4).translate(x, 6.6, z1 - 2.5), '#5d6d78'); }

  /* ---------- la ville derrière le port : villas claires, toits rouges ou ardoise, grand restaurant de verre ---------- */
  { const MUR = ['#fbf8f0', '#f4ead6', '#f7f3ea', '#efe3c8', '#e8eef0', '#f6e2cf'], TOIT = ['#a9503a', '#b45b41', '#5a6570', '#9c4a38', '#6a5f5c'], y = YQ - 0.05;
    put('mur', box(24, 5.6, 11, -150, y, 126), '#eef4f6', 3, 2.8, y); put('uni', box(25, 0.5, 12.5, -150, y + 5.6, 125.2), '#6f7a80'); put('uni', box(24, 0.3, 5, -150, y, 120.5), '#b98d5e'); for(let i = 0; i < 5; i++) put('uni', new THREE.ConeGeometry(1.5, 0.6, 6).translate(-160 + 5*i, y + 2.7, 122.5), i % 2 ? '#f4f1ea' : '#2d6f9e');
    [[-292, 132, 13, 3], [-272, 130, 11, 2], [-252, 133, 14, 3], [-231, 130, 11, 2], [-211, 132, 13, 3], [-190, 130, 11, 2], [-172, 133, 10, 2], [-122, 131, 12, 3], [-103, 128, 11, 2], [-86, 126, 10, 1], [-66, 128, 12, 1]].forEach(([x, z, w, n], i) => house(x, z, w, n, 11, MUR[i % 6], TOIT[i % 5], i % 3 !== 1, y));
    for(let k = 0; k < 2; k++) for(let x = -330; x < -40; x += 19 + 8*r()) house(x, 160 + 24*k + 6*r(), 10 + 5*r(), 2 + (r() < 0.4 ? 1 : 0), 11, pick(MUR), pick(TOIT), r() < 0.5, 1.5 + 1.5*k);
    /* petits bateaux tirés au sec près de la cale */
    for(let i = 0; i < 6; i++){ const g = new THREE.CapsuleGeometry(0.62, 2.8, 2, 6).rotateX(Math.PI/2).scale(1, 0.55, 1).rotateY(1.45 + 0.1*r()).translate(-34 + 0.4*i, YQ + 0.42, 88 + 3.6*i); put('uni', g, pick(['#ffffff', '#e4e9ec', '#2f5f8f', '#d9684a'])); } }

  /* tout ce qui est derrière la plage n'est dessiné que si la caméra regarde un peu vers la terre */
  const TERRE = [];
  /* ---------- dune, petite falaise ocre, arbres et buissons ---------- */
  const PIED = [[-24, 150], [40, 138], [100, 118], [160, 106], [220, 98], [290, 92], [360, 90], [440, 92]], base = x => { let i = 1; while(i < PIED.length - 1 && x > PIED[i][0]) i++; const a = PIED[i - 1], b = PIED[i], k = Math.max(0, Math.min(1, (x - a[0])/(b[0] - a[0]))); return a[1] + (b[1] - a[1])*k + 1.6*Math.sin(x*0.13) + 0.9*Math.sin(x*0.31 + 1); }, hf = x => 1.6 + 7.4*sst((x - 30)/150) + 0.8*Math.sin(x*0.09);
  { const nx = MOB ? 56 : 92, V = [], K = [], I = [], R0 = [[0, 0, '#d8ccb8'], [0.5, 0.16, '#dcae76'], [1.0, 0.50, '#e2ad6a'], [1.6, 0.82, '#c98f52'], [2.4, 1.0, '#8d8750'], [9, 1.12, '#8b8f55'], [34, 1.35, '#707d48'], [95, 1.7, '#617243']], q = rng(19);
    for(let i = 0; i <= nx; i++){ const x = -24 + 464*i/nx, z = base(x), h = hf(x); R0.forEach(([o, y, col], k) => { const b = k && k < 5 ? 1 : 0; V.push(x + b*1.2*(q() - 0.5), Y0 + y*h + b*0.35*(q() - 0.5), z + o*(k < 5 ? 0.6 + h*0.09 : 1) + b*0.8*(q() - 0.5)); TMP.set(col).multiplyScalar(0.88 + 0.24*q()); K.push(TMP.r, TMP.g, TMP.b); }); if(i) for(let k = 0; k + 1 < R0.length; k++){ const b = (i - 1)*R0.length + k, c = b + R0.length; I.push(b, c, b + 1, c, c + 1, b + 1); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); TERRE.push(new THREE.Mesh(g, MS({vertexColors: true, roughness: 1, side: THREE.DoubleSide, envMapIntensity: ENV.k*1.3}))); }
  /* arbre d'automne : tronc, branches, quelques touffes rousses ou vert sombre ; buisson : la touffe seule */
  { const G1 = [], add = (g, col) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); TMP.set(col); const n = g.attributes.position.count, c = new Float32Array(3*n); for(let i = 0; i < n; i++){ c[3*i] = TMP.r; c[3*i + 1] = TMP.g; c[3*i + 2] = TMP.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }, br = (a, b, w) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = d.length(), g = new THREE.CylinderGeometry(w*0.35, w, L, 3, 1, true).translate(0, L/2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(...a); }, q = rng(53);
    G1.push(add(br([0, 0, 0], [0.2, 2.6, 0], 0.22), '#57483b')); for(let i = 0; i < 7; i++){ const a = i*2.4, e = [0.2 + 1.7*Math.cos(a), 4.2 + 1.6*q(), 1.7*Math.sin(a)], s = [0.15, 1.7 + 0.16*i, 0]; G1.push(add(br(s, e, 0.10), '#5f4f41')); for(let k = 0; k < 1; k++){ const b = a + (k ? -0.6 : 0.7); G1.push(add(br([(s[0] + e[0])/2, (s[1] + e[1])/2, (s[2] + e[2])/2], [e[0] + 0.9*Math.cos(b), e[1] + 0.9*q() - 0.2, e[2] + 0.9*Math.sin(b)], 0.05), '#6b5a4a')); } }
    const touffe = (x, y, z, s, col, k) => { const g = new THREE.OctahedronGeometry(s, 1), p = g.attributes.position; for(let i = 0; i < p.count; i++){ const f = 0.80 + 0.34*Math.abs(Math.sin(p.getX(i)*5 + p.getY(i)*7 + p.getZ(i)*6 + k)); p.setXYZ(i, p.getX(i)*f, p.getY(i)*f*0.95, p.getZ(i)*f); g.attributes.normal.setXYZ(i, ...new THREE.Vector3(p.getX(i), p.getY(i) + 0.25*s, p.getZ(i)).normalize()); } return add(g.translate(x, y, z), col); };
    const arbre = mergeGeometries([...G1, touffe(0.8, 3.3, 0.5, 1.45, '#96733a', 1), touffe(-0.8, 3.7, -0.4, 1.4, '#7d7040', 2), touffe(0.1, 5.0, 0.1, 1.25, '#a07b3f', 3), touffe(0.1, 2.7, -0.7, 1.15, '#86783f', 5)], false), buisson = touffe(0, 0.55, 0, 1.25, '#ffffff', 4), O = new THREE.Object3D(), mt = MS({vertexColors: true, roughness: 1, envMapIntensity: ENV.k*1.2});
    const pose = (g, L) => { const im = new THREE.InstancedMesh(g, mt, L.length); L.forEach(([x, y, z, s, c], i) => { O.position.set(x, y, z); O.rotation.set(0, i*2.4, 0); O.scale.setScalar(s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, TMP.set(c)); }); im.computeBoundingSphere(); TERRE.push(im); C.champ && C.champ(im); };
    const TA = [], TB = []; for(let i = 0, n = MOB ? 44 : 76; i < n; i++){ const x = -10 + 440*(i + r())/n, o = 5 + 30*r()*r(), h = hf(x); TA.push([x, Y0 + h*1.08, base(x) + o, 0.95 + 0.75*r(), pick(['#ffffff', '#e8e0d0', '#f3e6cf'])]); } for(let i = 0; i < (MOB ? 5 : 12); i++) TA.push([-300 + 250*r(), YQ, 146 + 8*r(), 1.1 + 0.6*r(), '#dfe6d0']);
    for(let i = 0, n = MOB ? 76 : 150; i < n; i++){ const x = -20 + 450*(i + r())/n, h = hf(x), o = 2.2 + 9*r()*r(); TB.push([x, Y0 + h*(o < 3 ? 0.86 : 1.0), base(x) + o, 0.9 + 1.3*r(), pick(['#85704a', '#717543', '#92704a', '#63703f', '#a5824f'])]); }
    pose(arbre, TA); pose(buisson, TB); }

  /* ---------- la plage vit : Strandkörbe, promeneurs, drapeau ---------- */
  const SKIN = ['#e2a982', '#c98a62', '#f0c3a0', '#8d5a3b'], SUIT = ['#d9a441', '#c8483c', '#2c5d8a', '#3a7d6b', '#e9e6dd', '#5b4a78'];
  /* petit personnage : jambes, short, buste aux épaules rondes, cou, tête, cheveux, puis les deux bras (toujours en dernier) */
  const gens = (x, y, z, ry, suit, skin, pose) => { const g = [], sit = pose === 'sit', dy = sit ? -0.60 : 0, add = (q, X, Y, Z, col) => g.push([q.translate(X, Y, Z), col]), cy = (r1, r2, h, n = 6) => new THREE.CylinderGeometry(r1, r2, h, n, 1, true), sh = pick(['#1f2f4f', '#3a3f47', '#e9e4d8', '#2d5d6b', '#b5483a']);
    for(const s of [-0.095, 0.095]) if(sit){ add(cy(0.085, 0.07, 0.46).rotateX(1.35), s, 0.28, -0.24, sh); add(cy(0.065, 0.045, 0.46).rotateX(-0.35), s, 0.06, -0.52, skin); } else { add(cy(0.075, 0.048, 0.56), s, 0.30, 0, skin); add(cy(0.095, 0.088, 0.32), s, 0.70, 0, sh); }
    add(cy(0.155, 0.165, 0.18, 7).scale(1, 1, 0.68), 0, 0.90 + dy, 0, sh); add(cy(0.195, 0.150, 0.46, 7).scale(1, 1, 0.62), 0, 1.20 + dy, 0, suit); add(new THREE.SphereGeometry(0.195, 7, 3, 0, 6.283, 0, 1.571).scale(1, 0.42, 0.62), 0, 1.43 + dy, 0, suit); add(cy(0.05, 0.055, 0.12), 0, 1.53 + dy, 0, skin);
    add(new THREE.IcosahedronGeometry(0.118, 1).scale(0.88, 1.10, 0.98), 0, 1.67 + dy, 0, skin); add(new THREE.SphereGeometry(0.128, 8, 4, 0, 6.283, 0, 1.75).scale(0.92, 1.05, 1.02).rotateX(0.35), 0, 1.695 + dy, 0.02, pick(['#3b2a1e', '#1f1a17', '#8a5a2b', '#d9b26a']));
    for(const s of [-1, 1]) add(cy(0.050, 0.034, 0.60).rotateZ(s*0.05), s*0.225, 1.14 + dy, 0, skin); return g.map(([q, col]) => [q.rotateY(ry).translate(x, y, z), col]); };
  { /* corbeille de plage : banc, capote inclinée, toile rayée */
    const K = [], CK = [], b = (w, h, dp, x, y, z, rx, col) => { const g = new THREE.BoxGeometry(w, h, dp).rotateX(rx).translate(x, y, z).toNonIndexed(); g.deleteAttribute('uv'); TMP.set(col); const n = g.attributes.position.count, c = new Float32Array(3*n); for(let i = 0; i < n; i++){ c[3*i] = TMP.r; c[3*i + 1] = TMP.g; c[3*i + 2] = TMP.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); K.push(g); };
    b(1.35, 0.55, 0.95, 0, 0.30, 0, 0, '#ffffff'); b(1.35, 1.15, 0.12, 0, 1.05, 0.46, 0.18, '#ffffff'); b(1.35, 0.10, 0.80, 0, 1.62, 0.18, -0.16, '#ffffff'); for(const s of [-0.64, 0.64]) b(0.08, 0.95, 0.75, s, 1.08, 0.16, 0, '#f1ece2'); for(let i = 0; i < 4; i++) b(0.16, 0.86, 0.05, -0.45 + 0.30*i, 1.05, 0.37, 0.18, '#3f74b5'); b(1.15, 0.12, 0.62, 0, 0.62, -0.02, 0, '#4a7fbe');
    const g = mergeGeometries(K, false), W = []; for(let i = 0; i < (MOB ? 16 : 34); i++){ const x = 14 + 150*r(), z = 78 + 26*r(); if(d(x, z) > -9 || z > base(x) - 5) continue; W.push([x, z, -0.35 + 0.7*r()]); }
    const im = new THREE.InstancedMesh(g, MS({vertexColors: true}), W.length), O = new THREE.Object3D(); W.forEach(([x, z, a], i) => { O.position.set(x, Y0, z); O.rotation.set(0, a, 0); O.scale.setScalar(1.05); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, TMP.set(['#ffffff', '#f3e9d6', '#e6eef4'][i % 3])); }); im.computeBoundingSphere(); TERRE.push(im); C.champ && C.champ(im);
    for(let i = 0; i < (MOB ? 6 : 14); i++){ const x = 6 + 230*r(), z = shoreZ(x) + 6 + 14*r(); gens(x, Y0, z, 6.28*r(), pick(SUIT), pick(SKIN)).forEach(([g, c]) => put('uni', g, c)); }
    /* cailloux sombres dans l'eau, au bord */
    for(let i = 0; i < (MOB ? 14 : 30); i++){ const x = 25 + 290*r(), z = shoreZ(x) - 1 - 7*r()*r(); put('uni', new THREE.IcosahedronGeometry(0.25 + 0.35*r(), 0).scale(1.2, 0.7, 1).rotateY(6*r()).translate(x, -0.36, z), pick(['#3a3532', '#4a4540', '#2f2c2a'])); } }
  /* mâts des drapeaux : près de l'échelle, au bout du premier épi, puis à l'entrée du port */
  const MATS = [[EPIS[0][1][0], EPIS[0][1][1], 5.4], [QE[3][0] + 0.4, QE[3][1] + 1, 7.2]]; for(const [x, z, h] of MATS) put('uni', cyl(0.05, 0.07, h + 2, x, -1, z, 5), '#e9edf0');
  { const g = mergeGeometries(P.uni, false); root.add(new THREE.Mesh(g, MS({vertexColors: true, side: THREE.DoubleSide}))); root.add(new THREE.Mesh(mergeGeometries(P.mur, false), MS({map: murT, vertexColors: true}))); }

  /* ---------- toile imprimée : drapeau « OSTSEE » (la mer Baltique) et panneau du port ---------- */
  { const tx = canvas(512, 256, c => { c.fillStyle = '#0f6f86'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#ffd166'; c.fillRect(0, 108, 512, 20); c.fillStyle = '#ffffff'; c.font = '800 74px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OSTSEE', 256, 56); c.fillStyle = '#f7f9fa'; c.fillRect(0, 128, 512, 128); c.fillStyle = '#1d3f66'; c.fillRect(8, 136, 496, 112); c.fillStyle = '#ffffff'; c.font = '700 66px system-ui, sans-serif'; c.fillText('Kühlungsborn', 256, 194); });
    const PO = [], UV = [], FL = [], I = [], face = (o, ux, uz, w, h, v0, v1, fl, n) => { for(const s of [1, -1]){ const b = PO.length/3; for(let i = 0; i <= n; i++) for(const k of [0, 1]){ const u = i/n; PO.push(o[0] + ux*w*u + uz*0.02*s, o[1] - h*k, o[2] + uz*w*u - ux*0.02*s); UV.push(s > 0 ? u : 1 - u, v1 + (v0 - v1)*k); FL.push(fl*u); } for(let i = 0; i < n; i++){ const a = b + 2*i; s > 0 ? I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } };
    /* deux drapeaux, et le panneau face à l'entrée, sur le quai nord */
    for(const [x, z, h] of MATS) face([x, h, z], 1, 0, 2.7, 1.35, 0.5, 1, 1, MOB ? 6 : 10);
    face([QN[0][0] + 1.2, 4.6, QN[0][1] - 4.6], 0, 1, 9.2, 2.3, 0, 0.5, 0, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PO, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(FL, 1)); g.setIndex(I); g.computeVertexNormals();
    const mt = MS({map: tx, roughness: 0.8}); mt.onBeforeCompile = s => { s.uniforms.t = seaU.t; s.vertexShader = 'uniform float t; attribute float aF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += aF*0.28*sin(t*6.0 - aF*7.0 + position.x); transformed.y += aF*0.10*sin(t*4.3 - aF*4.0) - aF*aF*0.16;'); }; const me = new THREE.Mesh(g, mt); me.frustumCulled = false; root.add(me); }

  /* ---------- gerbes : la houle casse sur la digue nord et sur le coude ----------
     Tout est calculé par la carte graphique, en un seul dessin : chaque gerbe part quand la crête touche son rocher, plus haut quand la houle est plus grosse (rien sur mer plate). */
  const JETS = []; J.forEach(j => { if(!(j.n === 'n' && !j.loin || j.n === 'e' && Math.abs(j.b[0] - j.a[0]) > 20)) return; const L = Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]), ux = (j.b[0] - j.a[0])/L, uz = (j.b[1] - j.a[1])/L, st = MOB ? 5.4 : 3.4; for(let q = 0; q < L; q += st*(0.8 + 0.4*r())){ const w = j.r*0.86, x = j.a[0] + ux*q + (ux < 0 ? -1 : 1)*uz*w, z = j.a[1] + uz*q - Math.abs(ux)*w; if(calm(x, z - 4) > 0.35) JETS.push([x, z, r(), r()]); } });
  const spray = (() => { const nq = MOB ? 5 : 8, N = JETS.length*nq, P = new Float32Array(N*12), S = new Float32Array(N*16), C2 = new Float32Array(N*8), I = []; let k = 0; for(const j of JETS) for(let i = 0; i < nq; i++){ const s = [j[2], r(), r(), r()]; for(let c = 0; c < 4; c++){ P.set([j[0], 0.1, j[1]], (k*4 + c)*3); S.set(s, (k*4 + c)*4); C2.set([c & 1 ? 1 : -1, c & 2 ? 1 : -1], (k*4 + c)*2); } I.push(4*k, 4*k + 1, 4*k + 2, 4*k + 1, 4*k + 3, 4*k + 2); k++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setAttribute('aC', new THREE.BufferAttribute(C2, 2)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 6;
    const U = {}; for(const n of ['t', 'H', 'WA', 'WK', 'WS', 'wt', 'fogC', 'cam', 'sun']) U[n] = seaU[n];
    const mt = new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `uniform float t, H, WA; uniform vec3 WK, WS, cam; attribute vec4 aS; attribute vec2 aC; varying vec2 vC; varying vec4 vA;
        void main(){ vec3 p = (modelMatrix*vec4(position, 1.0)).xyz; float ph = dot(p.xz, WK.xy) + WK.z*t - 1.3 - 0.9*aS.x, cy = floor(ph/6.2831853), T = 6.2831853/max(WK.z, 0.2), age = fract(ph/6.2831853)*T - 0.16*aS.y;
          float kk = length(WK.xy), uu = (fract((-dot(p.xz, WK.xy)/kk - WK.z/kk*t)/WS.x) - 0.5)*WS.x/WS.y, env = abs(uu) < 0.5 ? pow(cos(3.14159265*uu), 2.0) : 0.0;   /* série : la même que celle de la mer */
          float hz = fract(sin(cy*12.9898 + aS.x*78.233)*43758.5453), a = H*WA*(1.0 + WS.z*env), pw = clamp((a - 0.07)*3.4, 0.0, 1.0)*(0.25 + 0.95*hz), life = 0.75 + 0.75*pw + 0.35*aS.z, k = age/life;
          vC = aC; vA = vec4(0.0); if(k < 0.0 || k > 1.0 || pw < 0.06){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float up = (2.6 + 5.4*sqrt(pw))*(0.45 + 0.75*aS.w); p += vec3((aS.y - 0.5)*2.6*age + (aS.z - 0.5)*1.6, up*age - 4.6*age*age, (0.9 + 1.6*aS.y)*age); p.y = max(p.y, -0.35);
          float s = (0.28 + 0.95*pw)*(0.45 + 1.0*k)*(0.6 + 0.8*aS.z), d = distance(p, cam); vA = vec4(smoothstep(0.0, 0.10, k)*pow(1.0 - k, 1.1)*(0.62 + 0.38*pw)*smoothstep(1.5, 5.0, d), aS.y, aS.z, smoothstep(80.0, 300.0, d));
          vec4 v = viewMatrix*vec4(p, 1.0); v.xy += aC*s*vec2(0.85, 1.15); gl_Position = projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D wt; uniform vec3 fogC; varying vec2 vC; varying vec4 vA;
        void main(){ float r = length(vC); if(r > 1.0) discard; vec2 q = vC*vec2(0.20, 0.13) + vA.yz*7.0; float n = texture2D(wt, q).a, m = texture2D(wt, q*3.1 + 0.2).b, g = texture2D(wt, q*7.0).a;
          /* cœur dense et déchiqueté, bords en gouttelettes */ float co = (1.0 - r)*(0.55 + 0.9*n), a = vA.x*clamp(smoothstep(0.30, 0.62, co + 0.42*(m - 0.45)) + 0.55*smoothstep(0.62, 0.80, 0.62*g + 0.55*co), 0.0, 1.0); if(a < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.95, 0.975, 0.985)*(0.90 + 0.14*n), fogC, vA.w*0.8), a); }`});
    const me = new THREE.Mesh(g, mt); me.renderOrder = 3; root.add(me); return me; })();

  /* ---------- public : il lève les bras quand un rider passe, et fait la fête quand il entre dans le port ---------- */
  let FOULE; const joie = {value: 0}, CROWD = []; { const q = rng(8), on = (a, b, k, dy) => { CROWD.push([a[0] + (b[0] - a[0])*k + 1.1*(q() - 0.5), a[1] + (b[1] - a[1])*k + 0.8*(q() - 0.5), q() < 0.75 ? 1 : 0, dy]); }; for(let i = 0; i < 6; i++) on(QE[3], QE[2], 0.04 + 0.075*i, YQ); for(let i = 0; i < 6; i++) on(QN[0], QN[1], 0.02 + 0.045*i, YQ); for(const [x, z] of [[-0.6, 0.8], [0.7, 1.6], [0, 3]]) CROWD.push([PONT[0].x + x, PONT[0].z0 + z, 1, 0.12]); }
  { const PO = [], CO = [], NO = [], AR = [], KP = []; CROWD.forEach(([x, z, up, sol], i) => gens(0, 0, 0, 0, SUIT[i % 6], SKIN[i % 4], '').forEach(([g, col], n, all) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, nn = g.attributes.normal, arm = n >= all.length - 2 ? (n === all.length - 1 ? 1 : -1) : 0; TMP.set(col); const y0 = sol;
      for(let k = 0; k < p.count; k++){ PO.push(p.getX(k), p.getY(k), p.getZ(k)); NO.push(nn.getX(k), nn.getY(k), nn.getZ(k)); CO.push(TMP.r, TMP.g, TMP.b); AR.push(arm, 1.42, i*1.7); KP.push(x, y0, z, (i < 6 ? -0.4 : i < 12 ? -1.6 : 0) + 0.4*Math.sin(i*2.3)); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PO, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(AR, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(KP, 4));
    const mt = MS({vertexColors: true, roughness: 0.85}); mt.onBeforeCompile = s => { s.uniforms.joie = joie; s.uniforms.t = seaU.t; s.vertexShader = 'uniform float joie, t; attribute vec3 aA; attribute vec4 aP;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; { float an = aA.x*(0.08 + joie*(2.60 + 0.28*sin(t*9.0 + aA.z))), ca = cos(an), sa = sin(an); vec2 q = transformed.xy - vec2(aA.x*0.21, aA.y); if(aA.x != 0.0) transformed.xy = vec2(aA.x*0.21, aA.y) + vec2(q.x*ca - q.y*sa, q.x*sa + q.y*ca);
        transformed.y += joie*0.13*abs(sin(t*6.0 + aA.z)); float cy = cos(aP.w), sy = sin(aP.w); transformed.xz = vec2(transformed.x*cy + transformed.z*sy, -transformed.x*sy + transformed.z*cy); transformed += aP.xyz; }`); };
    const me = new THREE.Mesh(g, mt); me.frustumCulled = false; root.add(me); FOULE = me; }

  /* ---------- confettis de l'arrivée ---------- */
  const fete = {value: -1}; const conf = (() => { const q = rng(99), n = MOB ? 70 : 150, PO = [], S = [], C2 = [], CO = [], I = []; for(let i = 0; i < n; i++){ const o = i % 2 ? [QE[3][0], QE[3][1]] : [QN[0][0] + 4, QN[0][1]], s = [q(), q(), q(), q()]; TMP.set(['#ff7a45', '#ffd166', '#2f9fb8', '#ffffff', '#e3342b', '#169a52'][i % 6]); for(let k = 0; k < 4; k++){ PO.push(o[0], 2.4, o[1]); S.push(...s); C2.push(k & 1 ? 1 : -1, k & 2 ? 1 : -1); CO.push(TMP.r, TMP.g, TMP.b); } I.push(4*i, 4*i + 1, 4*i + 2, 4*i + 1, 4*i + 3, 4*i + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PO, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C2, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.setIndex(I);
    const me = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: {k: fete}, side: THREE.DoubleSide, vertexColors: true, vertexShader: `uniform float k; attribute vec4 aS; attribute vec2 aC; varying vec3 vC; void main(){ vC = color; float a = max(0.0, k - 0.25*aS.w), an = aS.x*6.283, v = 3.0 + 6.0*aS.y; vec3 p = position + vec3(cos(an)*v*(1.0 - exp(-a*0.9)), (9.0 + 6.0*aS.z)*(1.0 - exp(-a*1.5)) - 1.5*a*a*0.55, sin(an)*v*(1.0 - exp(-a*0.9)));
      if(p.y < -0.3 || a <= 0.0){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 w = viewMatrix*vec4(p, 1.0); float r = a*(5.0 + 5.0*aS.w) + an; w.xy += vec2(aC.x*cos(r)*0.17, aC.y*0.13*(0.4 + 0.6*abs(sin(r*1.7)))); gl_Position = projectionMatrix*w; }`, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }'})); me.frustumCulled = false; me.visible = false; root.add(me); return me; })();

  /* ---------- cygnes près du bord ---------- */
  const cygnes = (() => { const g = [], add = (q, col) => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); TMP.set(col); const n = q.attributes.position.count, c = new Float32Array(3*n); for(let i = 0; i < n; i++){ c[3*i] = TMP.r; c[3*i + 1] = TMP.g; c[3*i + 2] = TMP.b; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.push(q); }, B = '#fbfaf5';
    add(new THREE.SphereGeometry(0.34, 8, 5).scale(0.72, 0.55, 1.25).translate(0, 0.12, 0), B); add(new THREE.ConeGeometry(0.16, 0.42, 5).rotateX(1.9).translate(0, 0.24, 0.48), B); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.18, -0.34], [0, 0.42, -0.50], [0, 0.66, -0.40], [0, 0.80, -0.50]].map(p => new THREE.Vector3(...p))), 7, 0.055, 5), B); add(new THREE.SphereGeometry(0.085, 6, 4).scale(0.85, 0.85, 1.2).translate(0, 0.80, -0.55), B); add(new THREE.ConeGeometry(0.035, 0.16, 4).rotateX(-1.75).translate(0, 0.775, -0.70), '#e8792b');
    const im = new THREE.InstancedMesh(mergeGeometries(g, false), MS({vertexColors: true, roughness: 0.7}), 3); im.frustumCulled = false; root.add(im); return im; })(), CY = [[38, 41, 0.4], [41, 43.5, 0.9], [140, 52, -0.6]], OC = new THREE.Object3D();

  /* ---------- horizon : cargos qui attendent, côte boisée à l'est ; il suit la caméra ---------- */
  const horizon = new THREE.Group(); { const V = [], K = [], I = [], air = new THREE.Color('#aebfca'), ptC = (a, y, R) => [R*Math.sin(a), y, -R*Math.cos(a)], pan = (a0, a1, y0, y1, col, k, R = 372) => { TMP.set(col).lerp(air, k); const b = V.length/3; for(const [a, y] of [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]) V.push(...ptC(a, y, R)); for(let i = 0; i < 4; i++) K.push(TMP.r, TMP.g, TMP.b); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const cargo = (a, s, dir, coq, k) => { const u = 0.0011*s, X = (x0, x1, y0, y1, c) => pan(a + dir*x0*u, a + dir*x1*u, 0.42*y0*s - 0.6, 0.42*y1*s - 0.6, c, k); X(-30, 30, 0.4, 1.7, coq); X(-30, 32, 1.7, 3.6, '#55626b'); X(-28, -19, 3.6, 9.2, '#f1f1ec'); X(-26, -23, 9.2, 11.6, '#c0632f'); X(-19, 29, 3.6, 4.2, '#8f7a66'); for(let i = 0; i < 4; i++){ X(-12 + 10*i, -11.2 + 10*i, 4.2, 8.6, '#e7dfc9'); X(-12 + 10*i, -6 + 10*i, 7.9, 8.5, '#e7dfc9'); } X(29, 32, 3.6, 4.9, '#55626b'); };
    cargo(-0.34, 1.0, 1, '#a24a3a', 0.40); cargo(0.10, 0.62, -1, '#39556d', 0.55); cargo(0.52, 0.85, 1, '#8b3f35', 0.48);
    /* côte : la falaise boisée continue vers l'est, puis s'efface */
    const crete = (L, col, k, R) => { TMP.set(col).lerp(air, k); L.forEach(([a, y], i) => { const b = V.length/3; V.push(...ptC(a, -3, R), ...ptC(a, y, R)); K.push(TMP.r, TMP.g, TMP.b, TMP.r, TMP.g, TMP.b); if(i) I.push(b - 2, b, b - 1, b, b + 1, b - 1); }); };
    /* un seul relief qui fait le tour côté terre : la côte boisée à l'est, les collines de la Kühlung derrière la ville, la côte à l'ouest */
    crete([[1.02, 0.1], [1.10, 0.9], [1.18, 1.5], [1.26, 2.0], [1.33, 3.4], [1.40, 4.6], [1.47, 5.4], [1.55, 6.6], [1.66, 7.4], [1.80, 7.8], [2.0, 8.6], [2.2, 10], [2.35, 9.6], [2.55, 12], [2.8, 13.5], [2.95, 13], [3.1, 15], [3.3, 14], [3.5, 15.5], [3.75, 12], [3.9, 12.4], [4.1, 10], [4.33, 9], [4.48, 7.5], [4.60, 6.2], [4.70, 4.4], [4.78, 2.6], [4.86, 1.0], [4.92, 0.1]], '#566a5c', 0.52, 370);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide})); me.frustumCulled = false; horizon.add(me); root.add(horizon); }

  /* ---------- ciel bas de la Baltique : mêmes calculs que le ciel du jeu, nuages plus larges et plus gris ---------- */
  const skyM = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: sky.material.uniforms, vertexShader: sky.material.vertexShader, fragmentShader: swap(swap(sky.material.fragmentShader, 'smoothstep(0.555, 0.70, d)', 'smoothstep(0.455, 0.590, d)'), 'smoothstep(0.60, 0.82, d)', 'smoothstep(0.50, 0.74, d)')}); skyM.onBeforeCompile = sky.material.onBeforeCompile;

  /* ---------- corne de brume et applaudissements ---------- */
  const son = () => { const a = audio && audio(); if(!a) return; try{ const {AC, out: O} = a, t0 = AC.currentTime + 0.02; for(const [dl, du] of [[0, 1.5], [1.9, 2.2]]) for(const [f, v] of [[87, 0.16], [87.8, 0.12], [130.5, 0.06]]){ const o = AC.createOscillator(), l = AC.createBiquadFilter(), g = AC.createGain(), t = t0 + dl; o.type = 'sawtooth'; o.frequency.setValueAtTime(f*0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.25); l.type = 'lowpass'; l.frequency.value = 430; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.12); g.gain.setValueAtTime(v, t + du - 0.35); g.gain.linearRampToValueAtTime(0, t + du); o.connect(l).connect(g).connect(O); o.start(t); o.stop(t + du + 0.05); }
    const n = Math.floor(AC.sampleRate*0.05), b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for(let i = 0; i < n; i++) q[i] = (Math.random()*2 - 1)*Math.exp(-i/n*7); for(let i = 0; i < 70; i++){ const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(), t = t0 + 0.4 + 3.6*Math.random(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = 900 + 1500*Math.random(); g.gain.value = 0.05*(1 - (t - t0)/5.5); s.connect(l).connect(g).connect(O); s.start(t); } }catch(e){} };

  TERRE.forEach(o => root.add(o));

  /* ---------- à chaque image : cygnes, horizon, public, objectifs du spot ---------- */
  const VD = new THREE.Vector3(); let fini = 9; const vol = te => te.manual && !te.done && !te.takeoff && !te.swim && !te.crashA && !te.pumpUp && te.surf;
  /* épis : on compte les couloirs visités à la suite (en deçà de la ligne des bouts), sans tomber */
  const couloir = (x, z) => { for(let i = 0; i + 1 < EPIS.length; i++){ const a = EPIS[i][1], b = EPIS[i + 1][1]; if(x > a[0] && x < b[0]) return z > a[1] + (b[1] - a[1])*(x - a[0])/(b[0] - a[0]) + 2 ? i : -1; } return -1; };
  const tick = (dt, x, z, garage, te) => { horizon.position.set(cam.position.x, 0, cam.position.z); { cam.getWorldDirection(VD); const la = Math.abs(Math.atan2(VD.x, -VD.z)) + Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect), vu = la > 1.36 || cam.position.z > 55 || VD.y < -0.5; if(TERRE[0].visible !== vu) TERRE.forEach(o => { o.visible = vu; }); } const t = seaU.t.value;
    CY.forEach(([cx, cz, a], i) => { const X = cx + 2.2*Math.sin(t*0.07 + i*2), Z = cz + 1.2*Math.cos(t*0.05 + i); OC.position.set(X, seaVis(X, Z, t) - 0.02, Z); OC.rotation.set(0.04*Math.sin(t*1.3 + i), a + 0.5*Math.sin(t*0.06 + i*1.7), 0); OC.scale.setScalar(1.25); OC.updateMatrix(); cygnes.setMatrixAt(i, OC.matrix); }); cygnes.instanceMatrix.needsUpdate = true;
    if(!garage && te && !te.done){ const q = te.balt || (te.balt = {der: -1, vus: 0, falls: te.falls});
      if(te.takeoff) q.ech = 1; if(te.falls !== q.falls){ q.falls = te.falls; q.vus = 0; q.der = -1; q.ech = 0; }
      if(vol(te)){
        if(q.ech && Math.hypot(x, z) > 14){ q.ech = 0; objDone('echelle'); if(!q.but){ q.but = 1; toast(T.but); } }
        if(!q.coude && !q.port && x < -36 && x > -92 && z < ED[3][1] + 6 && z > -150){ q.coude = 1; toast(T.coude); }
        if(!q.port && dans(BASSIN, x, z)){ q.port = 1; q.tp = (te.last - te.mt0)/1000; popUp(T.ici, 0); objDone('port'); fini = 0; setTimeout(() => toast(T.bravo), 1300); son(); }
        const c = couloir(x, z); if(c >= 0 && c !== q.der){ q.vus = q.der >= 0 && Math.abs(c - q.der) === 1 ? q.vus + 1 : 1; q.der = c; if(q.vus >= 3) objDone('epis'); } } }
    if(!te && fini < 9) fini = 9; fini = Math.min(9, fini + dt); fete.value = fini; conf.visible = fini < 6;
    FOULE.visible = Math.hypot(x + 175, z + 128) < 175; const pr = !garage && Math.min(...[0, 6, 12].map(i => Math.hypot(CROWD[i][0] - x, CROWD[i][1] - z))) < 46, v = pr || fini < 8 ? 1 : 0; joie.value += (v - joie.value)*(1 - Math.exp(-dt*(v ? 6 : 2))); return 0; };

  /* zone de jeu : autour de l'échelle comme partout, plus le port et la Seebrücke */
  const loin = (x, z) => Math.min(Math.hypot(x, z + 1.2), 80 + Math.hypot(x + 150, z + 110), 80 + Math.hypot(x + 290, z + 150));
  const LIM = {digue: 15, epi: 9, jetee: 15, bateau: 8, quai: 9}, alerte = (x, z, fx, fz) => { const [k, s] = pres(x, z); return k < (fini < 3 ? 6 : LIM[s]) && k > 0.5 && rock(x + fx*2, z + fz*2) < k - 0.9 ? T.ob[s][2] : ''; }, heurt = (x, z) => { const o = T.ob[pres(x, z)[1]]; return {p: o[0], s: o[1]}; };

  /* deux lettres de PUMP seraient dans la digue : elles jalonnent la route du port */
  const LETTRES = [[4, [-25, -50]], [6, [-41, -100]]];
  /* ---------- entrer, sortir ---------- */
  const O0 = {sea: sea.material, shM: shoreMesh.material, shG: shoreMesh.geometry, sky: sky.material}; let was = null;
  /* lumière : le midi du jeu, soleil du matin, à droite et dans le dos quand on regarde le large : il éclaire la digue qu'on longe et les bateaux qu'on voit en entrant, ciel gris-bleu, eau gris-vert */
  const light = () => { applyTod('midi'); const s = new THREE.Vector3(0.66, 0.47, 0.52).normalize(), su = sky.material.uniforms; su.sun.value.copy(s); seaU.sun.value.copy(s); sun.position.copy(s).multiplyScalar(55); sun.color.set('#fff0d8'); sun.intensity = 2.7;
    su.hC.value.set(0.70, 0.79, 0.85); su.hW.value.set(0.84, 0.87, 0.87); su.zE.value.set(0.27, 0.44, 0.68); su.cl.value.set(0.96, 0.96, 0.95); su.cs.value.set(0.50, 0.56, 0.64);
    scene.fog.color.set('#bccad3'); scene.fog.density = 0.0021; seaU.fogC.value.set(0.70, 0.79, 0.85); seaU.seaD.value.set(0.055, 0.165, 0.19); seaU.seaM.value.set(0.11, 0.285, 0.30); seaU.seaT.value.set(0.30, 0.50, 0.43); seaU.botK.value = 0.30; };
  /* pêcheur du jeu, au bout de la digue nord ; sa ligne part vers le large, à l'écart du passage */
  const FC = {bx: ND[0][0] - 5.2, bz: ND[0][1] - 4.6, hx: -52, hz: -236, tx: -70, tz: -196};
  return {name: 'kuhlungsborn', solo: true, T, obj: ['echelle', 'port', 'epis'], mer: {wave: 1, mod: 'aucun', period: 20, tod: 'midi', buoy: [-34, -86], lost: [28, -122], padz: -64, dolph: [24, -168]}, prix: {echelle: 3000, port: 25000, epis: 10000}, d, rock, calm, shoreZ, slots: [0], away, out, light, root, J, tick, joie, loin, alerte, heurt, pres, plan: {EPIS, BASSIN, TE, ED, ND, JET, BATEAUX, PONT, QE, QN}, on: () => !!was,
    enter(){ if(was) return; was = {tod: TOD.k, bot: seaU.botK.value, fish: Object.assign({}, FISH), fy: fisher.position.y, j: [JELLY.C.x, JELLY.C.z], lt: LETTRES.map(([i]) => OBJ_POS[i])}; LETTRES.forEach(([i, p]) => { OBJ_POS[i] = p; }); MAG.forEach(o => scene.remove(o)); scene.add(root);
      sea.material = seaM; shoreMesh.material = shM; shoreMesh.geometry = shG; Object.assign(FISH, FC, {h: Math.atan2(-(FC.hx - FC.bx), -(FC.hz - FC.bz))}); fisher.position.set(FC.bx, 2.05, FC.bz); fisher.rotation.y = FISH.h; if(fisher.userData.sac) fisher.userData.sac({seau: [-0.66, 0.62, 0.74], boite: [-1.18, 0.70, 0.80], tube: [0.58, 0.28, -0.12]}); JELLY.C.x = 128; JELLY.C.z = -120; light(); sky.material = skyM; },
    leave(){ if(!was) return; const w = was; was = null; LETTRES.forEach(([i], k) => { OBJ_POS[i] = w.lt[k]; }); sky.material = O0.sky; scene.remove(root); MAG.forEach(o => scene.add(o)); sea.material = O0.sea; shoreMesh.material = O0.shM; shoreMesh.geometry = O0.shG; delete FISH.tx; delete FISH.tz; Object.assign(FISH, w.fish); fisher.position.set(FISH.bx, w.fy, FISH.bz); fisher.rotation.y = FISH.h; if(fisher.userData.sac) fisher.userData.sac(); JELLY.C.x = w.j[0]; JELLY.C.z = w.j[1]; seaU.botK.value = w.bot; applyTod(w.tod); }};
}
