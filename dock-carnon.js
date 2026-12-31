/* 🪨 Carnon : deuxième spot du Dock, chargé seulement quand on le choisit au garage. Même physique et mêmes points qu'à Maguelone ; ici : le lieu, et la houle qui se calme derrière les digues.
   Plage en croissants, digues détachées en gros rochers, front de mer bas. Le plan est relevé sur six vues aériennes calées entre elles et redressées, en mètres ;
   l'échelle vient de mesures faites sur place et sur la carte : digue ouest 148 m et digue est 102 m entre les repères (156 et 107 m avec les derniers rochers), ouverture 135 m, 107 m d'eau au milieu de la baie, 28 m de sable devant les jardins.
   Aucune image n'est embarquée : formes et textures sont faites par le code.
   Repère du jeu : l'échelle Piouz est en (0, 0), le large vers −z. La côte est redressée : les digues sont le long de x. En regardant le large, l'est est à gauche. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* bord de l'eau, d'ouest (x > 0) en est : baie de gauche, pointe de sable, baie centrale jusqu'à l'épi, puis la grande baie de droite fermée par un épi. Aux deux bouts, hors des vues : prolongé dans le même style */
const BAYS = [
  [[301.6, 28.3], [296, 42.7], [288.1, 54.1], [276.7, 61.8], [262.2, 64.2], [245.5, 63.2], [226.2, 57.4], [208.3, 47.4], [195.1, 35.6], [183.2, 20.9], [172.4, 4.2], [163.2, -15.7], [157, -34], [152.8, -50.2], [149.3, -62.6], [148.9, -67.5]],
  [[137.5, -67.5], [137.3, -61.3], [136.3, -47.7], [135.2, -34.8], [130.7, -18.9], [124, -8.5], [114.2, 3.8], [103.8, 15.8], [92.1, 26.3], [78.3, 35.2], [65, 41.2], [51.6, 45.7], [37.7, 49.6], [22.6, 52.4], [8, 54.1], [-9.5, 54.9], [-26.2, 54], [-41.9, 51.1], [-56.5, 45.9], [-70.5, 39.7], [-83.2, 30.6], [-95.1, 20], [-103.9, 10.1], [-113.1, 0.8], [-117.8, -6], [-117.2, -22], [-114.8, -44.3], [-112.8, -66]],
  [[-126, -66], [-124.5, -45], [-128.9, -29.9], [-133.1, -23.6], [-145.2, -7.5], [-162.7, 7.1], [-183.3, 17.5], [-207, 23.8], [-231.6, 26.6], [-257, 25.9], [-285.6, 21.1], [-308.5, 15.4], [-321, 11]]];
const WEST = [[560, 27], [400, 27], [366, 27], [345, 27], [318, 26], [304, 26.5]], EAST = [[-331.5, 7.7], [-358.8, 2.4], [-387.8, -1.6], [-417.9, -3.1], [-445, -4.3], [-600, -6]];
/* pied des jardins : là où le sable s'arrête, d'ouest en est. Il se rapproche de l'eau vers l'est */
const JARD = [[300, 90], [262, 91], [245, 97], [215, 103], [172, 99], [150, 93], [128, 88], [110, 90], [66, 88], [55, 85], [30, 87], [15, 82], [5, 90], [-20, 88], [-60, 88], [-80, 86], [-115, 83], [-135, 80], [-160, 77], [-185, 69], [-215, 62], [-230, 58], [-262, 55], [-290, 52], [-345, 48], [-375, 46], [-440, 44], [-600, 42]];
const jard = x => { if(x >= JARD[0][0]) return JARD[0][1]; for(let i = 1; i < JARD.length; i++) if(x >= JARD[i][0]){ const [a, u] = JARD[i - 1], [b, v] = JARD[i]; return v + (u - v)*(x - b)/(a - b); } return JARD[JARD.length - 1][1]; };
/* échelles de départ (retour Paul) : à l'abri derrière la digue ouest, houle d'environ un quart de celle du large ; on vire à gauche pour sortir par l'ouverture. À plusieurs, les dernières sont au bord de l'ouverture */
const SLOTS = [88, 80, 96, 72, 64, 56, 48, 40], SZ = 22;   /* SZ : tout le plan est reculé de 22 m vers la plage, pour laisser 40 m d'eau entre l'échelle et la digue */
/* digues : [bout, bout, demi-largeur, hauteur], arrondies aux bouts : ouest, est, celle de la baie de gauche. Puis le grand épi de la baie de droite et l'épi de pierres qui rejoint la plage */
const J = [
  {a: [74.1, -70.8], b: [217.1, -71.6], r: 6.5, h: 2.1}, {a: [-74.8, -69.6], b: [-167.5, -70.6], r: 7.2, h: 2.1},
  {a: [281, 18.4], b: [352, 21.6], r: 5.6, h: 1.9}, {a: [-322.6, 9], b: [-313, -84], r: 3, h: 1.6}, {a: [-121.8, 30], b: [-113.6, -63], r: 1.9, h: 0.75}], R = 6.6;

const G = {x0: -440, z0: -205, w: 840, d: 330, nx: 560, nz: 220};   /* grille des distances : 1,5 m par case, lue pareil par le jeu et par les shaders */
const rng = s => () => (s = (s*16807) % 2147483647)/2147483647;
const seg = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0])*ux + (z - a[1])*uz)/(ux*ux + uz*uz || 1))); return Math.hypot(x - a[0] - ux*k, z - a[1] - uz*k); };
/* courbe douce qui passe par les points, un point tous les `step` mètres */
const smooth = (P, step) => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.max(2, Math.round(c.getLength()/step))).map(v => [v.x, v.z]); };
let OX = 0;   /* décalage du décor au garage : on y est devant son échelle, la digue derrière le foil */
const rockP = (x, z) => { let d = 1e3; for(const j of J) d = Math.min(d, seg(x, z, j.a, j.b) - j.r); return d; }, rock = (x, z) => rockP(x + OX, z - SZ),
  /* vecteur unité qui s'éloigne le plus vite des rochers (ou du sable, avec F = d) */
  away = (F, x, z) => { const a = F(x + 0.6, z) - F(x - 0.6, z), b = F(x, z + 0.6) - F(x, z - 0.6), l = Math.hypot(a, b) || 1; return [a/l, b/l]; },
  /* repousse un point (x, z) à au moins m mètres des rochers */
  out = (p, m) => { for(let i = 0; i < 5; i++){ const k = rock(p.x, p.z); if(k >= m) break; const n = away(rock, p.x, p.z); p.x += n[0]*(m - k + 0.02); p.z += n[1]*(m - k + 0.02); } return p; };   /* …P : repère du plan ; sans P : repère du jeu */

/* ---------- houle derrière les digues ----------
   Part de la hauteur de houle en un point : 1 au large, presque tout dans l'ouverture, de moins en moins au fond de la baie, très peu à l'abri des digues.
   Diffraction simplifiée (Fresnel) par les ouvertures de la ligne des digues : moyenne d'énergie sur trois longueurs d'onde et cinq directions, comme une vraie houle un peu désordonnée.
   Seule la hauteur change, pas la direction des vagues. Elle ne dépend que de la position : même valeur pour l'image, la physique et tous les joueurs. */
const ZL = -70, GAPS = [[J[1].a[0] + J[1].r, J[0].a[0] - J[0].r], [J[0].b[0] + J[0].r, 5000], [-5000, J[1].b[0] - J[1].r]];
const CALM = {lam: [[17, 1], [21, 1.4], [27, 1]], dir: [[-0.42, 0.5], [-0.2, 1], [0, 1.4], [0.2, 1], [0.42, 0.5]], bay: 0.5, bayD: 105, thru: 0.13};
/* intégrales de Fresnel (approximation rationnelle, erreur < 0,002) */
const fres = u => { const x = Math.abs(u), f = (1 + 0.926*x)/(2 + 1.792*x + 3.104*x*x), g = 1/(2 + 4.142*x + 3.492*x*x + 6.670*x*x*x), a = Math.PI*x*x/2, s = Math.sin(a), c = Math.cos(a), k = u < 0 ? -1 : 1; return [k*(0.5 + f*s - g*c), k*(0.5 - f*c - g*s)]; };
const sst = v => { const k = Math.max(0, Math.min(1, v)); return k*k*(3 - 2*k); };
const shelter = (x, y) => { let e = 0, w = 0; for(const [l, wl] of CALM.lam) for(const [th, wd] of CALM.dir){ const q = Math.sqrt(2/(l*y)), X = x + th*y; let c = 0, s = 0; for(const [a, b] of GAPS){ const A = fres((a - X)*q), B = fres((b - X)*q); c += B[0] - A[0]; s += B[1] - A[1]; } e += wl*wd*(c*c + s*s)/2; w += wl*wd; }
  const k = Math.sqrt(e/w)*(1 - CALM.bay*sst(y/CALM.bayD)); return Math.min(1, Math.sqrt(k*k + CALM.thru*CALM.thru)); };

export function makeCarnon(C){
  const {scene, gl, cam, sea, shoreMesh, seaU, sky, sun, WTEX, sandTex, MAG, FISH, fisher, JELLY, TOD, applyTod, MOB, ENV, S0, KS} = C;
  const LAND = [...smooth(WEST, 7), ...BAYS.flatMap(b => smooth(b, 5)), ...smooth(EAST, 7)];
  /* ---------- distances : au sable (positive dans l'eau) et aux rochers ---------- */
  const N = G.nx*G.nz, D = new Float32Array(N), tex = new Uint16Array(N*4), Q = new Float32Array(N), half = THREE.DataUtils.toHalfFloat;
  /* l'abri varie doucement : calculé tous les 6 m, puis lissé sur la grille fine */
  const sN = G.nx/4 + 2, sM = Math.ceil((G.z0 + G.d - ZL)/6) + 2, SH = new Float32Array(sN*sM); for(let j = 0; j < sM; j++) for(let i = 0; i < sN; i++) SH[j*sN + i] = shelter(G.x0 + i*6, Math.max(4, j*6));
  const shel = (x, y) => { const u = Math.max(0, Math.min(sN - 1.001, (x - G.x0)/6)), v = Math.max(0, Math.min(sM - 1.001, y/6)), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j*sN + i; return (SH[n]*(1 - a) + SH[n + 1]*a)*(1 - b) + (SH[n + sN]*(1 - a) + SH[n + sN + 1]*a)*b; };
  for(let j = 0; j < G.nz; j++) for(let i = 0; i < G.nx; i++){ const x = G.x0 + (i + 0.5)*G.w/G.nx, z = G.z0 + (j + 0.5)*G.d/G.nz; let d2 = 1e9, inside = false;
    for(let k = 0; k + 1 < LAND.length; k++){ const ax = LAND[k][0], az = LAND[k][1], bx = LAND[k + 1][0], bz = LAND[k + 1][1], ux = bx - ax, uz = bz - az; let q = ((x - ax)*ux + (z - az)*uz)/(ux*ux + uz*uz); q = q < 0 ? 0 : q > 1 ? 1 : q;
      const ex = x - ax - ux*q, ez = z - az - uz*q, e = ex*ex + ez*ez; if(e < d2) d2 = e; if((ax > x) !== (bx > x) && z > az + (x - ax)*uz/ux) inside = !inside; }
    const n = j*G.nx + i; D[n] = inside ? -Math.sqrt(d2) : Math.sqrt(d2); Q[n] = 1 + (shel(x, z - ZL) - 1)*sst((z - ZL + R)/(2*R)); tex[4*n] = half(D[n]); tex[4*n + 1] = half(Math.min(60, rockP(x, z))); tex[4*n + 2] = half(Q[n]); tex[4*n + 3] = half(1); }
  const sdT = new THREE.DataTexture(tex, G.nx, G.nz, THREE.RGBAFormat, THREE.HalfFloatType); sdT.minFilter = sdT.magFilter = THREE.LinearFilter; sdT.needsUpdate = true;
  const rd = F => (x, z) => { const u = Math.max(0, Math.min(G.nx - 1.001, (x - G.x0)/G.w*G.nx - 0.5)), v = Math.max(0, Math.min(G.nz - 1.001, (z - G.z0)/G.d*G.nz - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j*G.nx + i;
    return (F[n]*(1 - a) + F[n + 1]*a)*(1 - b) + (F[n + G.nx]*(1 - a) + F[n + G.nx + 1]*a)*b; }, dP = rd(D), calmP = rd(Q), 
    /* devant les digues, côté large, le sable de la pointe est derrière les rochers : il ne compte pas */
    d = (x, z) => { const k = dP(x + OX, z - SZ); return z - SZ < -69 ? Math.max(k, 40) : k; }, calm = (x, z) => calmP(x + OX, z - SZ);
  /* bord de l'eau à l'abscisse x, en venant de la plage (repères posés sur le sable) */
  const shoreZ = x => { let z = 72; while(z > -60 && dP(x, z) < 0) z -= 0.5; return z + SZ; };

  const GL = `uniform sampler2D sdT; uniform float sdX; vec3 sdQ(vec2 p){ return texture2D(sdT, (p + vec2(sdX, 0.0) - vec2(${G.x0.toFixed(1)}, ${(G.z0 + SZ).toFixed(1)}))/vec2(${G.w.toFixed(1)}, ${G.d.toFixed(1)})).rgb; } vec2 sdA(vec2 p){ return sdQ(p).rg; }\n`;
  const kP = `(${S0} + ${KS}*abs(p.x))`, kW = `(${S0} + ${KS}*abs(vW.x))`, swap = (s, a, b) => { if(!s.includes(a)) throw new Error('Carnon : shader introuvable : ' + a); return s.split(a).join(b); };
  seaU.sdT = {value: sdT}; seaU.sdX = {value: 0};
  const vert = s => GL + swap(swap(swap(s, 'float h(vec2 p){ ', 'float h(vec2 p){ vec3 sq = sdQ(p); '), 'p.y - ' + kP, '-sq.x'), 'edge*(H*WA*', 'edge*(sq.z*H*WA*').replace('am = edge*H*WA*', 'am = sq.z*edge*H*WA*');
  /* la mer et les rouleaux de Carnon : mêmes shaders, mêmes réglages, seule la forme du bord change (copies : ceux de Maguelone ne bougent pas) */
  const seaM = sea.material.clone(); seaM.uniforms = seaU; seaM.onBeforeCompile = sea.material.onBeforeCompile;
  /* perf : la carte des distances est lue une seule fois par sommet, puis sert aux trois hauteurs (la vague et sa pente) */
  seaM.vertexShader = swap(swap(vert(sea.material.vertexShader), 'float h(vec2 p){ vec3 sq = sdQ(p); ', 'vec3 sq; float h(vec2 p){ '), 'vec4 w = modelMatrix*vec4(position, 1.0);', 'vec4 w = modelMatrix*vec4(position, 1.0); sq = sdQ(w.xz);');
  /* 🪨 au pied des rochers : eau sombre, puis écume qui monte et retombe */
  /* eau du golfe : moins émeraude, sable remué près du bord */
  const murk = s => swap(swap(s, 'lin(vec3(0.10,0.58,0.60)), shal*0.8', 'lin(vec3(0.075,0.40,0.42)), shal*0.70'), 'lin(vec3(0.56,0.80,0.68)), sandV*0.62*fxq', 'lin(vec3(0.50,0.57,0.45)), sandV*0.62*fxq');
  seaM.fragmentShader = GL + swap(swap(swap(murk(sea.material.fragmentShader), kW + ' - vW.z', 'sQ.x'), 'void main(){ vec3 V = cam - vW;', 'void main(){ vec3 sQ = sdQ(vW.xz); vec3 V = cam - vW;'), '/* ombre du rider', `{ float dR = sQ.y; if(dR < 16.0){ float hW = 0.5 + 0.5*vH, ex = sQ.z*smoothstep(0.03, 0.30, H*WA), bz = texture2D(wt, p/9.0 + vec2(t*0.02, -t*0.03)).a, w = (0.7 + 1.6*hW + 3.6*(bz - 0.4) + 0.6*sin(t*0.9 + p.x*0.21))*(0.75 + 1.5*ex);
        c = mix(c, c*vec3(0.55, 0.62, 0.62), (1.0 - smoothstep(0.0, 7.0, dR))*0.55);
        /* côté large : l'eau brassée blanchit jusqu'à une douzaine de mètres, en dentelle qui repart */
        float ret = (1.0 - smoothstep(1.0, 9.0 + 6.0*bz, dR))*ex, l2 = 0.55*texture2D(wt, p/4.1 + vec2(t*0.015, t*0.05)).b + 0.45*B.b; c = mix(c, vec3(0.80, 0.89, 0.88), ret*0.30); c = mix(c, vec3(0.90, 0.95, 0.95), ret*smoothstep(0.98 - 0.62*ret, 1.12 - 0.42*ret, l2 + 0.10)*0.62);
        float am2 = 1.0 - smoothstep(0.0, max(w, 0.4), dR), f2 = am2*smoothstep(0.92 - 0.72*am2, 1.12 - 0.55*am2, 0.55*C.b + 0.45*B.b + 0.30); c = mix(c, vec3(0.93, 0.96, 0.96), clamp(f2, 0.0, 1.0)*0.86); } }
      /* ombre du rider`);
  const shM = shoreMesh.material.clone(); shM.uniforms = seaU; shM.onBeforeCompile = shoreMesh.material.onBeforeCompile; shM.vertexShader = vert(shoreMesh.material.vertexShader); shM.fragmentShader = shoreMesh.material.fragmentShader;
  /* une bande de rouleaux par baie, le long du sable ; elle s'arrête avant les digues et avant l'épi (maille plus large dans les deux baies de côté) */
  const shG = (() => { const pos = [], uv = [], idx = []; for(const [b, cut, pas] of [[BAYS[0], [3, 3], 2.2], [BAYS[1], [4, 21], 1.2], [BAYS[2], [4, 2], 2.2]]){ const P = smooth(b, pas), k = 1/pas, NV = pas > 2 ? 12 : 20, Q = P.slice(Math.round(cut[0]*3*k), P.length - Math.round(cut[1]*3*k)), base = pos.length/3, NX = Q.length - 1;
      Q.forEach((q, i) => { const a = Q[Math.max(0, i - 3)], c = Q[Math.min(NX, i + 3)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let nx = (c[1] - a[1])/L, nz = -(c[0] - a[0])/L; if(dP(q[0] + nx*4, q[1] + nz*4) < 0){ nx = -nx; nz = -nz; }
        for(let j = 0; j <= NV; j++){ const v = j/NV, o = 16 - 17*v; pos.push(q[0] + nx*o, 0, q[1] + nz*o + SZ); uv.push(i/NX, v); } });
      for(let j = NV - 1; j >= 0; j--) for(let i = 0; i < NX; i++){ const a = base + i*(NV + 1) + j, b1 = a + 1, c1 = a + NV + 2, d1 = a + NV + 1; idx.push(a, b1, d1, b1, c1, d1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; })();

  const root = new THREE.Group(); root.position.z = SZ; const r = rng(77), MS = o => new THREE.MeshStandardMaterial(Object.assign({roughness: 0.95, envMapIntensity: ENV.k*0.5}, o)), TMP = new THREE.Color();
  /* hauteur du sable : au niveau de l'eau sur les trois premiers mètres, +1,5 m à 28 m du bord */
  const SOL = (x, z) => -0.36 + 1.54*sst((-dP(x, z) - 3)/25);
  /* ---------- sable : le contour de la plage, mouillé au bord ---------- */
  { const sh = new THREE.Shape(); LAND.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.lineTo(-600, 260); sh.lineTo(560, 260);
    const g = new THREE.ShapeGeometry(sh), u = g.attributes.uv; for(let i = 0; i < u.count; i++) u.setXY(i, u.getX(i)/680, u.getY(i)/680);
    const mt = MS({color: '#e8e1d6', map: sandTex, side: THREE.DoubleSide, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6}); mt.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; s.uniforms.uT = seaU.t; s.uniforms.sdT = seaU.sdT; s.uniforms.sdX = seaU.sdX;
      s.vertexShader = 'varying vec3 vSw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSw = (modelMatrix*vec4(position, 1.0)).xyz;');
      s.fragmentShader = GL + 'uniform sampler2D wt; uniform float uT; varying vec3 vSw; float sWet;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float d = -sdA(vSw.xz).x, n = texture2D(wt, vSw.xz/26.0).a, n2 = texture2D(wt, vSw.xz/5.0).a, n3 = texture2D(wt, vSw.xz/61.0).a, run = 2.6 + 1.2*sin(uT*0.55 + vSw.x*0.045) + 1.3*(n - 0.5);
          sWet = 1.0 - smoothstep(4.2, 6.4, d + 2.2*(n - 0.5)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.55, 0.50), sWet); diffuseColor.rgb *= (0.90 + 0.16*n2)*(0.92 + 0.16*n3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.5)*1.05;
          float film = 1.0 - smoothstep(run - 0.25, run, d), foam = smoothstep(run - 0.9, run - 0.05, d)*film; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.62, 0.58), film*0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95), foam*smoothstep(0.25, 0.7, texture2D(wt, vSw.xz/2.4).b + 0.25)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1.0, 0.32, sWet);'); };
    const s = new THREE.Mesh(g.rotateX(Math.PI/2), mt); s.position.y = -0.32; s.receiveShadow = true; root.add(s);
    /* la plage monte : une grille posée sur le sable, qui plonge sous lui près de l'eau (sinon ses carreaux dépassent dans la baie), à plat au bord, un mètre et demi plus haut au pied des jardins ; derrière les maisons, un grand plateau */
    const X = [], Z = [], P = [], U = [], I = [], id = new Map(); for(let x = -600; x <= 560; x += 8) X.push(x); for(let z = -62; z <= 106; z += 6) Z.push(z);
    const pt = (i, j) => { const k = j*X.length + i; if(!id.has(k)){ id.set(k, P.length/3); P.push(X[i], SOL(X[i], Z[j]) - 0.45*Math.max(0, dP(X[i], Z[j]) + 3), Z[j]); U.push(X[i]/680, Z[j]/680); } return id.get(k); };
    for(let j = 0; j + 1 < Z.length; j++) for(let i = 0; i + 1 < X.length; i++){ if(Math.min(dP(X[i], Z[j]), dP(X[i + 1], Z[j]), dP(X[i], Z[j + 1]), dP(X[i + 1], Z[j + 1])) > -3) continue; const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), e = pt(i + 1, j + 1); I.push(a, c, b, b, c, e); }
    { const b = P.length/3, y = SOL(0, 106); P.push(-600, y, 106, 560, y, 106, -600, y, 260, 560, y, 260); U.push(-0.88, 0.16, 0.82, 0.16, -0.88, 0.38, 0.82, 0.38); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); h.setIndex(I); h.computeVertexNormals(); const du = new THREE.Mesh(h, mt); du.receiveShadow = true; root.add(du); }

  /* ---------- digues : gros blocs en instances sur un cœur sombre ---------- */
  const block = sd => { const q = rng(sd); let g = new THREE.DodecahedronGeometry(1.06); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position;
    for(let i = 0; i < p.count; i++){ const f = v => Math.sign(v)*Math.pow(Math.abs(v), 0.62), k = 0.86 + 0.26*q(); p.setXYZ(i, f(p.getX(i))*k, f(p.getY(i))*k*0.92, f(p.getZ(i))*k); } g.computeVertexNormals(); g = g.toNonIndexed(); const so = g.attributes.normal.clone(); g.computeVertexNormals(); const n = g.attributes.normal, V = new THREE.Vector3(), W = new THREE.Vector3(); for(let i = 0; i < n.count; i++){ V.fromBufferAttribute(n, i).multiplyScalar(0.62).addScaledVector(W.fromBufferAttribute(so, i), 0.38).normalize(); n.setXYZ(i, V.x, V.y, V.z); }
    /* les faces tournées vers le bas ne se voient jamais : retirées */
    const P0 = g.attributes.position.array, N0 = g.attributes.normal.array, PA = [], NA = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for(let i = 0; i < P0.length; i += 9){ a.fromArray(P0, i); b.fromArray(P0, i + 3).sub(a); c.fromArray(P0, i + 6).sub(a); if(b.cross(c).normalize().y < -0.45) continue; for(let k = 0; k < 9; k++){ PA.push(P0[i + k]); NA.push(N0[i + k]); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(PA, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(NA, 3)); return o; };
  const BK = [block(5), block(23), block(61)]   /* une trentaine de faces : de vrais blocs de carrière, deux fois plus légers qu'avant, donc deux fois plus nombreux */, rockM = MS({color: '#ffffff', roughness: 0.92});
  /* teinte du bloc, taches, bas mouillé et presque noir, algues à la ligne d'eau */
  rockM.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; for(const k of ['t', 'H', 'WA', 'WK', 'sdX']) s.uniforms[k] = seaU[k]; s.vertexShader = 'uniform float t, H, WA, sdX; uniform vec3 WK; attribute float aEx; varying vec3 vRk; varying vec3 vRn; varying vec3 vRw;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { mat4 iM = modelMatrix;\n #ifdef USE_INSTANCING\n iM = iM*instanceMatrix;\n #endif\n vRk = (iM*vec4(position, 1.0)).xyz; vRn = normalize(mat3(iM)*normal);
      /* niveau de l'eau devant le bloc (même vague que la mer), eau qui monte juste après la crête, hauteur dans le bloc */
      vec2 pc = vec2(iM[3][0], iM[3][2] - 2.0); float ph = dot(pc, WK.xy) + WK.z*t, am = H*WA*max(aEx, 0.0); vRw = vec3(aEx < 0.0 ? -9.0 : -0.4 + am*sin(ph), am*max(0.0, sin(ph - 0.7))*2.6, position.y); vRk.x += sdX; }`);
    s.fragmentShader = 'uniform sampler2D wt; varying vec3 vRk; varying vec3 vRn; varying vec3 vRw; float rWet, rBl;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w = abs(vRn); vec2 q = w.y > 0.6 ? vRk.xz : w.x > w.z ? vRk.zy : vRk.xy; float a = texture2D(wt, q/3.1).a, b = texture2D(wt, q.yx/0.9 + 0.3).a, v = texture2D(wt, vec2(q.x/7.0, q.y/1.1)).a, big = texture2D(wt, vRk.xz/23.0).a;
        /* calcaire gris : grandes taches, grain, lits de pierre à peine marqués ; plus sombre au pied de chaque bloc, là où la lumière n'entre pas */
        diffuseColor.rgb *= 0.46 + 0.52*a + 0.50*b; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.10, 0.97, 0.86), smoothstep(0.42, 0.68, v)*0.55); diffuseColor.rgb *= 1.0 - 0.16*smoothstep(0.06, 0.0, abs(v - 0.5))*step(0.42, b); diffuseColor.rgb *= 0.84 + 0.34*big;
        diffuseColor.rgb *= 0.42 + 0.58*smoothstep(-0.75, 0.30, vRw.z + 0.25*(a - 0.5));
        float y = vRk.y + 0.9*(a - 0.5) + (vRw.x < -5.0 ? 6.0 : 0.0), wl = vRw.x + 0.4; rWet = 1.0 - smoothstep(0.35 + 0.6*vRw.y, 1.15 + 1.5*vRw.y, y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.38, 0.35, 0.33), rWet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.055, 0.03), (1.0 - smoothstep(-0.2, 0.35, y))*0.75);
        /* l'eau blanche qui grimpe sur les blocs puis coule entre eux */
        float hau = vRk.y - vRw.x - vRw.y*(0.25 + 1.1*a*a), den = 0.6*texture2D(wt, vec2(q.x/1.1, q.y/3.4 + vRw.y*0.5)).b + 0.4*a, bl = (1.0 - smoothstep(-0.25, 0.35, hau))*smoothstep(0.03, 0.30, vRw.y); rBl = bl*smoothstep(0.62 - 0.20*bl, 0.86 - 0.16*bl, den + 0.22*(1.0 - smoothstep(-0.2, 0.5, vRk.y - vRw.x))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.87), rBl*0.80); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.38, rWet);')
      /* grain de la roche : relief lu dans la texture de bruit */
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 w = abs(vRn); vec2 q = w.y > 0.6 ? vRk.xz : w.x > w.z ? vRk.zy : vRk.xy; vec2 g1 = texture2D(wt, q/2.3).rg - 0.5, g2 = texture2D(wt, q.yx/0.7).rg - 0.5; vec2 g = g1*1.1 + g2*0.7; vec3 T = normalize(cross(normal, vec3(0.31, 0.89, 0.33))), B2 = cross(normal, T); normal = normalize(normal + (T*g.x + B2*g.y)*${MOB ? '0.0' : '0.9'}); }`); };
  const ROCE = [];   /* les blocs des deux grandes digues : le pêcheur et le public se posent dessus */
  const O3 = new THREE.Object3D(), TINT = ['#918a82', '#827b75', '#a09890', '#79746f', '#93857a', '#aba59d', '#6e6a67'];
  const top = (j, o, h) => j.h*(1 - Math.pow(Math.min(1, Math.max(0, (Math.abs(o)/j.r - 0.42)/0.62)), 1.5))*h - 0.35;   /* coupe : plateau puis talus */
  J.forEach((j, n) => { const L = Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]), ux = (j.b[0] - j.a[0])/L, uz = (j.b[1] - j.a[1])/L, st = (n === 2 ? 2.8 : n === 3 ? 2.1 : 1.6)*(MOB ? 1.3 : 1), P = [];
    /* blocs en quinconce, dans la capsule (bouts arrondis) */
    const NR = Math.max(1, Math.round(1.6*j.r/(st*0.8)));   /* rangées à écart égal jusqu'au bord : pas de vide au-dessus du pied */
    for(let row = 0; row <= NR; row++){ const v = j.r*(1.6*row/NR - 0.8), e = Math.sqrt(Math.max(0, j.r*j.r*0.70 - v*v)); for(let q = -e + (row & 1)*st*0.5; q <= L + e; q += st*(0.86 + 0.28*r())){ const o = Math.max(Math.abs(v), q < 0 ? Math.hypot(v, q) : q > L ? Math.hypot(v, q - L) : 0); P.push([q, v + (r() - 0.5)*st*0.35, o]); } }
    /* une rangée de pied tout autour, enfoncée sous l'eau : pas de jour sous les blocs dans le creux des vagues */
    { const R1 = j.r*0.93, per = 2*L + 2*Math.PI*R1, k = Math.round(per/(st*0.82)); for(let i = 0; i < k; i++){ let e = i*per/k; if(e < L) P.push([e, R1, j.r]); else if((e -= L) < Math.PI*R1){ const a = e/R1; P.push([L + R1*Math.sin(a), R1*Math.cos(a), j.r]); } else if((e -= Math.PI*R1) < L) P.push([L - e, -R1, j.r]); else { const a = (e - L)/R1; P.push([-R1*Math.sin(a), -R1*Math.cos(a), j.r]); } } }
    BK.forEach((g, b) => { const W = P.filter((_, i) => i % 3 === b), gi = new THREE.BufferGeometry(), ex = new Float32Array(W.length); for(const k in g.attributes) gi.setAttribute(k, g.attributes[k]); gi.setAttribute('aEx', new THREE.InstancedBufferAttribute(ex, 1)); const im = new THREE.InstancedMesh(gi, rockM, W.length); W.forEach(([q, v, o], i) => { const s = st*(0.52 + 0.17*r()), lo = Math.max(0, Math.min(1, (o/j.r - 0.7)/0.25)), big = r() < 0.12 ? 1.22 : 1;
        O3.position.set(j.a[0] + ux*q - uz*v, top(j, o, 0.9 + 0.2*r()) - s*0.25 + (r() - 0.5)*0.35 - lo*0.45, j.a[1] + uz*q + ux*v); O3.rotation.set((r() - 0.5)*0.5, r()*6.28, (r() - 0.5)*0.5); O3.scale.set(s*(1 + 0.35*r())*big, s*(0.62 + 0.25*r())*big*(1 + 0.75*lo)*(n === 4 ? 0.75 : 1), s*big); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix); ex[i] = dP(O3.position.x, O3.position.z) < -1.5 ? -1 : o > j.r*0.45 ? calmP(O3.position.x, O3.position.z - 3) : 0;   /* −1 : bloc posé sur le sable, toujours sec */
        im.setColorAt(i, TMP.set(TINT[Math.floor(r()*TINT.length)]).multiplyScalar(0.82 + 0.32*r())); });
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false; root.add(im); if(n < 2) ROCE.push(im); });
    /* cœur : ferme les trous entre les blocs */
    const K = new THREE.CapsuleGeometry(1, L/(j.r*0.86), 2, 10).rotateZ(Math.PI/2).scale(j.r*0.86, j.h*0.55, j.r*0.80), co = new THREE.Mesh(K, coreM()); co.position.set((j.a[0] + j.b[0])/2, -0.1, (j.a[1] + j.b[1])/2); co.rotation.y = -Math.atan2(uz, ux); root.add(co); });
  function coreM(){ return coreM.m || (coreM.m = MS({color: '#4d443d'})); }

  /* ---------- front de mer ---------- */
  const canvas = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d', {willReadFrequently: true})); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /* loggia : cloisons et dalles blanches, fond sombre, baie vitrée, garde-corps (une case = 3,6 m × 2,9 m) */
  const balT = canvas(256, 256, c => { for(let i = 0; i < 2; i++) for(let k = 0; k < 2; k++){ const x = i*128, y = k*128; c.fillStyle = '#ffffff'; c.fillRect(x, y, 128, 128); c.fillStyle = '#4d5058'; c.fillRect(x + 12, y + 14, 104, 100); c.fillStyle = '#2b3440'; c.fillRect(x + 24, y + 30, 80, 84);
      c.fillStyle = ['#7f9db3', '#5d7688', '#90a4ae', '#6b8496'][i + 2*k]; c.fillRect(x + 28, y + 34, 34, 80); c.fillStyle = '#3e4e5c'; c.fillRect(x + 66, y + 34, 34, 80); if((i + k) & 1){ c.fillStyle = '#d9cdb8'; c.fillRect(x + 66, y + 34, 34, 40); }
      c.fillStyle = 'rgba(235,240,243,.92)'; c.fillRect(x + 8, y + 80, 112, 34); c.fillStyle = 'rgba(120,130,140,.55)'; for(let q = 0; q < 9; q++) c.fillRect(x + 14 + q*12, y + 84, 3, 28); } });
  /* mur de maison : enduit, une fenêtre à volets par case (4 m × 3 m) */
  const murT = canvas(256, 192, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 192); const q = rng(9); for(let i = 0; i < 500; i++){ c.fillStyle = 'rgba(120,100,80,' + (0.05*q()).toFixed(3) + ')'; c.fillRect(256*q(), 192*q(), 14*q(), 5*q()); }
    c.fillStyle = '#3a4650'; c.fillRect(96, 58, 64, 78); c.fillStyle = '#f4f4f0'; c.fillRect(126, 58, 4, 78); c.fillRect(96, 92, 64, 4); c.fillStyle = '#8fa9b5'; c.fillRect(66, 56, 28, 82); c.fillRect(162, 56, 28, 82); c.fillStyle = 'rgba(40,60,70,.35)'; for(let y = 60; y < 136; y += 7){ c.fillRect(68, y, 24, 2); c.fillRect(164, y, 24, 2); } c.fillStyle = 'rgba(80,70,60,.4)'; c.fillRect(92, 138, 72, 4); });
  const tilT = canvas(128, 128, c => { c.fillStyle = '#a8a29c'; c.fillRect(0, 0, 128, 128); for(let k = 0; k < 4; k++) for(let i = 0; i < 8; i++){ const x = i*16, y = k*32, g = c.createLinearGradient(x, 0, x + 16, 0), l = 200 + ((i*7 + k*13) % 5)*12; g.addColorStop(0, `rgb(${l*0.6|0},${l*0.6|0},${l*0.6|0})`); g.addColorStop(0.5, `rgb(${l},${l},${l})`); g.addColorStop(1, `rgb(${l*0.6|0},${l*0.6|0},${l*0.6|0})`); c.fillStyle = g; c.fillRect(x, y, 16, 30); } });
  const P = {bal: [], mur: [], til: [], uni: []};
  let DY = 0; const pose = (x, z) => { DY = SOL(x, z) + 0.32; };   /* ce qu'on range ensuite est posé à cette hauteur (les pièces sont dessinées au niveau du bord de l'eau) */
  /* met la couleur, les cases de texture (en mètres) et range la pièce avec les autres de même matière */
  const put = (k, g, col, su, sv, y0 = 0) => { g = g.index ? g.toNonIndexed() : g; if(!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count*2), co = new Float32Array(p.count*3); TMP.set(col); let mx = Infinity, mz = Infinity; for(let i = 0; i < p.count; i++){ mx = Math.min(mx, p.getX(i)); mz = Math.min(mz, p.getZ(i)); }
    for(let i = 0; i < p.count; i++){ const X = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); uv[2*i] = (X ? p.getZ(i) - mz : p.getX(i) - mx)/(su || 1); uv[2*i + 1] = (p.getY(i) - y0)/(sv || 1); co[3*i] = TMP.r; co[3*i + 1] = TMP.g; co[3*i + 2] = TMP.b; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); if(DY) g.translate(0, DY, 0); P[k].push(g); };
  const box = (w, h, dp, x, y, z) => new THREE.BoxGeometry(w, h, dp).translate(x, y + h/2, z + dp/2), Y0 = -0.3;
  /* immeuble : loggias côté mer, pignons blancs qui dépassent, toit plat */
  const flat = (x, z, nb, ne, dp = 11, col = '#f7f5ef', y = Y0) => { const w = nb*3.6, h = ne*2.9; const f = new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y + h/2, z); put('bal', f, col, 7.2, 5.8, y); put('uni', box(w, h, dp, x, y, z + 0.45), col); put('uni', box(w + 0.6, 0.7, dp + 0.4, x, y + h, z - 0.2), '#ffffff'); for(const s of [-1, 1]) put('uni', box(0.35, h + 0.5, 1.3, x + s*w/2, y, z - 1.1), '#ffffff'); return h; };
  /* maison : murs à fenêtres, toit de tuiles à deux pentes ou à quatre pentes */
  const house = (x, z, w, ne, dp, wall, tile, hip) => { const h = ne*3; put('mur', box(w, h, dp, x, Y0, z), wall, 4, 3, Y0); const e = 0.5, H = 1.2 + w*0.11, a = [x - w/2 - e, Y0 + h, z - e], b = [x + w/2 + e, Y0 + h, z + dp + e], i = hip ? w*0.28 : 0, k = (a[2] + b[2])/2, l = [a[0] + i, a[1] + H, k], q = [b[0] - i, a[1] + H, k];
    const g = new THREE.BufferGeometry(), V = [a, l, q, a, q, [b[0], a[1], a[2]], b, q, l, b, l, [a[0], a[1], b[2]], [a[0], a[1], b[2]], l, a, [b[0], a[1], a[2]], q, b].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); put('til', g, tile, 2.2, 1.0); };
  const tree = (x, z, s, col, fin = 1) => { put('uni', new THREE.CylinderGeometry(0.16*s, 0.24*s, 2.4*s, 5).translate(x, Y0 + 1.2*s, z), '#5a4636'); for(let i = 0; i < 3; i++){ const g = new THREE.IcosahedronGeometry(1.5*s, fin), p = g.attributes.position, a = i*2.1 + x; for(let k = 0; k < p.count; k++){ const f = 0.88 + 0.24*Math.abs(Math.sin(p.getX(k)*7 + p.getY(k)*5 + p.getZ(k)*9 + i)); p.setXYZ(k, p.getX(k)*f, p.getY(k)*f*0.8, p.getZ(k)*f); } g.computeVertexNormals(); put('uni', g.translate(x + 1.1*s*Math.cos(a), Y0 + (2.7 + 0.5*i)*s, z + 0.9*s*Math.sin(a)), col); } };
  const WALL = ['#f3ead8', '#efe0c4', '#f7f2e8', '#e9cfae', '#f2e2d2', '#e6d3b8'], TILE = ['#c8674a', '#b95a3e', '#d07a55', '#c4714f', '#a9563f'], pick = a => a[Math.floor(r()*a.length)];
  /* maison blanche à toit plat ; avec sa terrasse au rez-de-chaussée, garde-corps clair */
  const cube = (x, z, w, ne, dp, col, ter) => { const h = ne*3; put('mur', box(w, h, dp, x, Y0, z), col, 4, 3, Y0); put('uni', box(w + 0.4, 0.4, dp + 0.4, x, Y0 + h, z - 0.2), '#ffffff'); if(ter){ put('mur', box(w - 0.6, 3, 4, x, Y0, z - 4), col, 4, 3, Y0); put('uni', box(w - 0.2, 0.25, 4.3, x, Y0 + 3, z - 4.3), '#ffffff'); put('uni', box(w - 0.4, 0.9, 0.08, x, Y0 + 3.25, z - 4.1), '#c9d6dc'); } };
  const bush = (x, z, s) => { const g = new THREE.IcosahedronGeometry(s, 0).scale(1.5, 0.75, 1); g.computeVertexNormals(); put('uni', g.translate(x, Y0 + 0.45*s, z), pick(['#4f6b34', '#5f7a3e', '#6f8548', '#46602f'])); };
  { DY = 1.48; /* d'ouest en est, [x, façade, largeur, étages, profondeur, mur, tuiles, quatre pentes] : place, taille et couleurs lues sur les vues aériennes */
    [[299.5, 98, 9, 2, 13, '#efe0c4', '#c98a62'], [285.5, 97, 10, 2, 13, '#f3ead8', '#c8543a', 1], [261, 103, 12, 2, 13, '#f2e2d2', '#c98a62'], [237, 106, 10.5, 2, 16, '#f3ead8', '#d98a52'], [218, 113, 16, 2, 12, '#efe0c4', '#cf8f68', 1],
      [70.5, 97, 8, 2, 11, '#f3ead8', '#cf8a72'], [45.5, 98, 14, 2, 13, '#efe0c4', '#b9745a', 1], [23.3, 98, 10.5, 2, 12, '#f3ead8', '#e0643c', 1], [-13, 92, 9, 2, 11, '#f0dcc0', '#cf8a72'], [-36, 92, 11, 2, 11, '#e9cfae', '#c4714f', 1],
      [-98.5, 92, 11, 2, 9, '#f3ead8', '#e8804e'], [-124, 87, 17, 2, 11, '#f2e2d2', '#e09a70', 1], [-163, 83, 10, 2, 16, '#e6d3b8', '#b9a08c'], [-193, 77, 18, 2, 13, '#f3ead8', '#dc946c', 1], [-208.5, 78, 11, 2, 19, '#efe0c4', '#e09a6e'],
      [-261.8, 64, 9, 3, 12, '#efe6d8', '#cf9a72', 1], [-269.2, 62, 5, 2, 10, '#efece6', '#a9806a'], [-306.5, 58, 12.5, 2, 11, '#c98468', '#d9532f', 1]].forEach(a => house(...a));
    /* toits plats : [x, façade, largeur, étages, profondeur, mur, terrasse] */
    [[274.5, 100, 9, 1, 10, '#e9e4da'], [248, 104, 8, 2, 15, '#e8ddcb'], [237, 100, 11, 1, 5, '#f7f2e8'], [195, 109, 14, 2, 12, '#faf7f0'], [182, 110, 11, 2, 11, '#d9d4cc'], [160, 99, 11, 1, 8, '#f7f2e8'], [143.5, 98, 16, 1, 7, '#f3e3d2'],
      [95, 100, 8, 2, 11, '#f7f2e8'], [86.5, 98, 8, 3, 18, '#fbfbf8', 1], [78.7, 99, 6.5, 2, 25, '#f4f1ea'], [60.5, 95, 10.5, 2, 28, '#ffffff', 1], [11, 97, 11, 2, 10, '#efece6', 1], [-1, 91, 11.5, 2, 12, '#ffffff'],
      [-24.5, 92, 10, 2, 13, '#f7f2e8'], [-47.5, 91, 9, 3, 14, '#fbfbf8', 1], [-66, 90, 7, 1, 12, '#e9dfcf'], [-76, 98, 12, 2, 20, '#fbf8f2'], [-76, 91, 11, 1, 7, '#f3e6da'], [-88, 95, 10, 2, 15, '#eef1f4', 1], [-110, 91, 9.5, 2, 27, '#e6dcd2'],
      [-144, 88, 8, 2, 14, '#f4f1ea'], [-152.5, 87, 8.5, 2, 16, '#e9edf0', 1], [-172, 84, 8, 2, 14, '#e9dccb'], [-180, 86, 7, 3, 20, '#f7f9fa'], [-193, 71, 17, 1, 6, '#fbfaf6'], [-208.5, 72, 11, 1, 6, '#ffffff'], [-277, 61, 9, 2, 14, '#e8ddd0', 1], [-288, 61, 10, 3, 15, '#fbfbf8', 1]].forEach(a => cube(...a));
    put('uni', box(11.4, 0.22, 4.5, -76, 2.8, 87), '#cf6f6c');
    /* immeubles à loggias : les deux de l'ouest, celui de la baie de droite, puis le grand blanc en gradins et son aile basse derrière la maison rouge */
    flat(162.3, 108, 5, 3, 17, '#f1e9da'); flat(143.6, 106, 5, 3, 15, '#efe6d3'); flat(-242.6, 66, 8, 4, 16, '#f7f3ea'); { let y = Y0, z = 78, n = 12; for(let e = 0; e < 3; e++){ y += flat(-318, z, n, e ? 1 : 3, 16 - 3*e, '#ffffff', y); z += 3.4; n -= 2; } } flat(-345.5, 58, 16, 3, 14, '#fbfaf6');
    /* grands arbres et haies des jardins */
    [[218, 108, 1.2], [226, 107, 1.1], [200, 106, 1.6], [192, 105, 1], [137, 95, 1.8], [131, 99, 2.1], [125, 95, 2], [119, 99, 2.2], [113, 96, 1.8], [110, 91, 1.2], [128, 91, 1.4], [69, 112, 1.9], [50, 114, 1.8], [10, 92, 0.9], [-98, 106, 1.7], [-121, 103, 1.8], [-154, 107, 1.3], [-188, 97, 1.8], [-267, 76, 1.5], [-292, 78, 1.4], [-381, 49, 1.4], [-387, 51, 1.2], [-392, 48, 1.1]].forEach(([x, z, s]) => tree(x, z, s, r() < 0.5 ? '#4f6b34' : '#5f7a3e'));
    [[296, 92], [277, 92], [266, 93], [178, 103], [166, 101], [148, 94], [120, 89], [114, 88], [54, 87], [49, 86.5], [44, 86.5], [39, 87], [31, 89], [18, 91], [-12, 87], [-16, 88], [-62, 87], [-96, 86], [-101, 85], [-118, 84], [-149, 79], [-155, 79], [-168, 77], [-190, 67], [-209, 64], [-229, 60], [-262, 57], [-280, 54.5], [-298, 53], [-336, 50.5], [-348, 49.5], [-360, 49], [-369, 48]].forEach(([x, z]) => bush(x + 2*r(), z, 0.9 + 0.7*r()));
    /* plus loin vers l'est, puis deuxième et troisième rang derrière la rue */
    for(let x = -402; x > -590; x -= 15 + 6*r()) r() < 0.6 ? house(x, jard(x) + 7 + 4*r(), 9 + 4*r(), 2, 11, pick(WALL), pick(TILE), r() < 0.4) : cube(x, jard(x) + 6 + 3*r(), 9 + 5*r(), r() < 0.5 ? 2 : 3, 12, '#fbfbf8');
    for(let k = 0; k < 2; k++) for(let x = -420; x < 330; x += 18 + 10*r()){ const z = jard(x) + 52 + 24*k + 5*r(); r() < 0.8 ? house(x, z, 9 + 5*r(), r() < 0.6 ? 2 : 3, 11, pick(WALL), pick(TILE), r() < 0.4) : tree(x, z, 1.5 + 0.5*r(), '#54703a', 0); }
    /* murets des jardins au ras du sable ; rien devant les rues qui débouchent sur la plage */
    for(let x = -396; x < 304; x += 11.5){ if([34, -58, -136, -217, -296].some(q => Math.abs(q - x) < 7) || (x > 104 && x < 142)) continue; put('uni', box(9 + 3*r(), 1.1, 0.3, x, Y0, jard(x) + 0.8*r()), pick(['#f1e8d6', '#e8dcc6', '#ffffff'])); }
    /* quelques palmiers dans les jardins : tronc et palmes tombantes (dessinées des deux côtés) */
    const palm = (x, z, h) => { const g = [], tr = new THREE.CylinderGeometry(0.14, 0.24, h, 5, 2, true), p = tr.attributes.position; for(let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.35*Math.pow(p.getY(i)/h + 0.5, 2)); put('uni', tr.translate(x, Y0 + h/2, z), '#7a6248');
      const V = [], n = MOB ? 7 : 9, top = [x + 0.35, Y0 + h, z]; for(let i = 0; i < n; i++){ const a = i*6.283/n + x, c = Math.cos(a), s = Math.sin(a), L = 2.3 + 0.5*r(), A = [top[0] + c*L*0.5, top[1] + 0.55, top[2] + s*L*0.5], B = [top[0] + c*L, top[1] - 0.75, top[2] + s*L], w = 0.42, l1 = [A[0] - s*w, A[1] - 0.12, A[2] + c*w], l2 = [A[0] + s*w, A[1] - 0.12, A[2] - c*w]; for(const T of [[top, l1, A], [top, A, l2], [l1, B, A], [A, B, l2]]){ V.push(...T[0], ...T[1], ...T[2], ...T[0], ...T[2], ...T[1]); } }
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); put('uni', f, r() < 0.5 ? '#5f8a3c' : '#4d7a34'); };
    for(const x of [204, 100, 52, 17, -31, -71, -130, -204, -233, -331]) palm(x, jard(x) + 3.5, 5.2 + 2.2*r()); }
  /* ---------- la plage vit : paillote, poste de secours, petits catamarans, promeneurs ---------- */
  /* petit personnage : jambes, short, buste aux épaules rondes, cou, tête, cheveux, puis les deux bras (toujours en dernier) */
  const gens = (x, y, z, ry, suit, skin, pose) => { const g = [], sit = pose === 'sit', dy = sit ? -0.60 : 0, add = (q, X, Y, Z, col) => g.push([q.translate(X, Y, Z), col]), cy = (r1, r2, h, n = 6) => new THREE.CylinderGeometry(r1, r2, h, n, 1, true), sh = pick(['#1f2f4f', '#3a3f47', '#e9e4d8', '#2d5d6b', '#b5483a']);
    for(const s of [-0.095, 0.095]) if(sit){ add(cy(0.085, 0.07, 0.46).rotateX(1.35), s, 0.28, -0.24, sh); add(cy(0.065, 0.045, 0.46).rotateX(-0.35), s, 0.06, -0.52, skin); } else { add(cy(0.075, 0.048, 0.56), s, 0.30, 0, skin); add(cy(0.095, 0.088, 0.32), s, 0.70, 0, sh); }
    add(cy(0.155, 0.165, 0.18, 7).scale(1, 1, 0.68), 0, 0.90 + dy, 0, sh); add(cy(0.195, 0.150, 0.46, 7).scale(1, 1, 0.62), 0, 1.20 + dy, 0, suit); add(new THREE.SphereGeometry(0.195, 7, 3, 0, 6.283, 0, 1.571).scale(1, 0.42, 0.62), 0, 1.43 + dy, 0, suit); add(cy(0.05, 0.055, 0.12), 0, 1.53 + dy, 0, skin);
    add(new THREE.IcosahedronGeometry(0.118, 1).scale(0.88, 1.10, 0.98), 0, 1.67 + dy, 0, skin); add(new THREE.SphereGeometry(0.128, 8, 4, 0, 6.283, 0, 1.75).scale(0.92, 1.05, 1.02).rotateX(0.35), 0, 1.695 + dy, 0.02, pick(['#3b2a1e', '#1f1a17', '#8a5a2b', '#d9b26a']));
    for(const s of [-1, 1]) add(cy(0.050, 0.034, 0.60).rotateZ(s*0.05), s*0.225, 1.14 + dy, 0, skin); return g.map(([q, col]) => [q.rotateY(ry).translate(x, y, z), col]); };
  const SKIN = ['#e2a982', '#c98a62', '#f0c3a0', '#8d5a3b'], SUIT = ['#2f6fb3', '#e0483e', '#f2b631', '#2a9d8f', '#f4f1ea', '#7a4fa3'];
  /* un point au hasard sur le sable, entre l'eau et les jardins : surtout la baie centrale, un peu la grande baie de droite */
  const sable = m => { const x = r() < 0.72 ? -108 + 225*r() : -300 + 160*r(), a = shoreZ(x) - SZ + m, b = jard(x) - 4; return [x, a + (b - a)*r()]; };
  { for(let i = 0; i < (MOB ? 14 : 34); i++){ const [x, z] = sable(3); if(dP(x, z) > -3) continue; pose(x, z); gens(x, Y0, z, 6.28*r(), pick(SUIT), pick(SKIN)).forEach(([g, c]) => put('uni', g, c)); }
    /* paillote de bois au toit de paille, avec sa terrasse */
    const px = 34, pz = 66; pose(px, pz - 1); put('uni', box(9, 0.35, 7, px, Y0, pz - 3), '#b98d5e'); put('uni', box(6.4, 2.5, 3.6, px, Y0 + 0.35, pz), '#a9774a'); put('uni', box(4.6, 1.1, 0.2, px, Y0 + 1.4, pz - 0.12), '#3a2c22'); put('uni', new THREE.ConeGeometry(5.6, 1.9, 4, 1).rotateY(Math.PI/4).scale(1.05, 1, 0.75).translate(px, Y0 + 3.75, pz + 1.2), '#d8b878'); for(const s of [-4.1, 4.1]) put('uni', new THREE.CylinderGeometry(0.07, 0.07, 2.6, 5).translate(px + s, Y0 + 1.5, pz - 2.7), '#8a6238');
    /* poste de secours : cabine blanche et bleue sur pilotis, drapeau vert */
    const sx = -34, sz = 60; pose(sx, sz + 1); for(const [a, b] of [[-1.1, 0.2], [1.1, 0.2], [-1.1, 2.2], [1.1, 2.2]]) put('uni', new THREE.CylinderGeometry(0.08, 0.08, 1.7, 5).translate(sx + a, Y0 + 0.85, sz + b), '#e9edf0'); put('uni', box(2.9, 1.9, 2.6, sx, Y0 + 1.6, sz), '#f7f9fa'); put('uni', box(3.0, 0.5, 2.7, sx, Y0 + 1.75, sz - 0.05), '#2f6fb3'); put('uni', box(3.5, 0.18, 3.3, sx, Y0 + 3.5, sz - 0.4), '#2f6fb3'); put('uni', new THREE.CylinderGeometry(0.04, 0.04, 5.6, 5).translate(sx + 2.1, Y0 + 2.8, sz), '#e9edf0'); put('uni', box(1.3, 0.8, 0.04, sx + 2.8, Y0 + 4.7, sz), '#2f9e58');
    /* petits catamarans de plage, voiles affalées ou hissées */
    [[-62, 51, 0.5, '#e4572e'], [-66.5, 51, 0.42, '#f2b631'], [-71, 51.5, 0.55, '#2f6fb3'], [62, 50, -0.5, '#2a9d8f'], [66.5, 49.5, -0.42, '#e4572e']].forEach(([x, z, ry, col], i) => { if(dP(x, z) > -2.5) return; pose(x, z); const L = (g, c) => put('uni', g.rotateY(ry).translate(x, Y0, z), c); for(const s of [-1.05, 1.05]) L(new THREE.CylinderGeometry(0.21, 0.16, 4.8, 5).rotateX(Math.PI/2).translate(s, 0.25, 0), '#f6f6f2'); L(new THREE.BoxGeometry(2.2, 0.06, 1.8).translate(0, 0.5, 0.3), '#2b2f36'); L(new THREE.CylinderGeometry(0.04, 0.05, 7.4, 5).translate(0, 4.1, -0.5), '#d9dde0');
      if(i % 2 === 0){ const V = [0, 0.95, -0.4, 0, 7.5, -0.45, 0, 0.95, 2.1], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...V, ...V.slice(0, 3), ...V.slice(6), ...V.slice(3, 6)], 3)); L(g, col); } }); }
  /* parasols et serviettes : la plage un jour de beau temps */
  { const PC = ['#e4572e', '#2f6fb3', '#f2b631', '#f4f1ea', '#2a9d8f']; for(let i = 0; i < (MOB ? 14 : 30); i++){ const [x, z] = sable(7); if(dP(x, z) > -7) continue; pose(x, z); put('uni', new THREE.ConeGeometry(1.15, 0.5, 8).translate(x, 1.75, z), PC[i % 5]); put('uni', new THREE.CylinderGeometry(0.03, 0.03, 2, 4).translate(x, 0.7, z), '#eeeeee'); put('uni', box(0.85, 0.04, 1.8, x + 1.1, -0.3, z - 0.6), PC[(i + 2) % 5]); } }
  const T = {bal: balT, mur: murT, til: tilT}; for(const k in P) if(P[k].length){ const me = new THREE.Mesh(mergeGeometries(P[k], false), MS({map: T[k] || null, vertexColors: true, side: k === 'til' ? THREE.DoubleSide : THREE.FrontSide})); root.add(me); }
  /* l'étang derrière le village, dans la brume */
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(1100, 120).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color: '#8fb4cc'})); l.position.set(0, -0.25, 262); root.add(l); }

  /* l'arrière-pays, bleu de distance : garrigue, puis le pic Saint-Loup (agrandi, pour le reconnaître depuis l'eau) */
  { const V = [], K = [], I = [], crete = (P, z, col) => { TMP.set(col); P.forEach(([x, y], i) => { const b = V.length/3; V.push(x, -2, z, x, y, z); K.push(TMP.r, TMP.g, TMP.b, TMP.r, TMP.g, TMP.b); if(i) I.push(b - 2, b, b - 1, b, b + 1, b - 1); }); };
    crete([[-300, 9], [-240, 14], [-190, 12], [-130, 17], [-70, 14], [-20, 18], [28, 21], [50, 26], [68, 33], [79, 37.5], [84, 38.5], [88, 37.5], [92, 32], [98, 26.5], [106, 22], [122, 20], [146, 22.5], [164, 26], [184, 26.5], [190, 21], [230, 16], [300, 10]], 330, '#a9c6e2'); crete([[-320, 8], [-220, 12.5], [-150, 9.5], [-60, 13], [10, 10], [90, 14.5], [160, 11], [240, 14], [320, 8]], 318, '#8fb0cf');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ece2de', vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide}))); }   /* color : la même lumière dorée que le reste */

  /* ---------- le port de Carnon, à 900 m à l'ouest : deux jetées basses, un phare blanc au bout de chacune (feu rouge au large, feu vert côté plage), des promeneurs dessus ----------
     placé d'après la vue aérienne. La mer dessinée s'arrête à 300 m : on le rapetisse autour de la caméra, l'image est la même et il pose sur l'horizon. Dessiné juste après le ciel : tout le reste passe devant */
  /* SOIR : la teinte du contre-jour, peinte sur tout le port sauf les deux phares */
  { const V = [], K = [], q = rng(77), SOIR = new THREE.Color('#c4b6ab'); let teinte = true; const tri = (a, b, c, col) => { TMP.set(col); if(teinte) TMP.multiply(SOIR); V.push(...a, ...b, ...c); for(let i = 0; i < 3; i++) K.push(TMP.r, TMP.g, TMP.b); }, quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
    /* un mur vu de l'est, d'un point à l'autre ; un bloc : la face est et la face sud (les deux que voit le rider) */
    const mur = (x0, z0, x1, z1, y0, ya, yb, col) => quad([x0, y0, z0], [x1, y0, z1], [x1, yb, z1], [x0, ya, z0], col), bloc = (x, z, l, p, y, h, col, omb) => { mur(x, z, x, z + l, y, y + h, y + h, col); mur(x + p, z, x, z, y, y + h, y + h, omb); };
    /* jetée : enrochements au ras de l'eau, muret plus clair au-dessus */
    const jetee = (P, h) => { for(let i = 1; i < P.length; i++){ const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.ceil(Math.hypot(bx - ax, bz - az)/7); let y = h*(0.86 + 0.2*q()); for(let k = 0; k < n; k++){ const f = k/n, g = (k + 1)/n, x0 = ax + (bx - ax)*f, z0 = az + (bz - az)*f, x1 = ax + (bx - ax)*g, z1 = az + (bz - az)*g, w = h*(0.86 + 0.2*q()); mur(x0, z0, x1, z1, -3, y, w, ['#8b9399', '#949ba0', '#858e95'][Math.floor(q()*3)]); mur(x0 + 1, z0, x1 + 1, z1, h*0.8, h*1.12, h*1.12, '#b3babd'); y = w; } } };
    const phare = (x, z, h, feu) => { for(const [y0, y1, a, b, c, o] of [[h, h + 11, 1.9, 1.35, '#f6f7f5', '#d3dce3']]){ quad([x, y0, z - a], [x, y0, z + a], [x, y1, z + b], [x, y1, z - b], c); quad([x + 2*a, y0, z - a], [x, y0, z - a], [x, y1, z - b], [x + 2*b, y1, z - b], o); } bloc(x, z + 1.6, 5.2, 4, h, 4.6, '#f1f3f2', '#d3dce3'); bloc(x - 0.2, z - 1.9, 3.8, 3.4, h + 11, 0.7, '#e9ecec', '#cfd8de'); bloc(x, z - 1.05, 2.1, 2, h + 11.7, 3.4, feu, feu); mur(x, z - 0.25, x, z + 0.25, h + 15.1, h + 17.6, h + 17.6, feu); };
    const gensLoin = (P, h, n) => { for(let i = 0; i < n; i++){ const k = Math.floor(q()*(P.length - 1)), f = q(), x = P[k][0] + (P[k + 1][0] - P[k][0])*f, z = P[k][1] + (P[k + 1][1] - P[k][1])*f; mur(x - 1, z, x - 1, z + 0.75, h, h + 1.9, h + 1.9, ['#56636f', '#6b7076', '#8a5f58', '#4f6a84'][i % 4]); } };
    /* collines pâles, tout au fond, au-dessus des terres */
    { const C = [[70, 0], [130, 15], [190, 24], [235, 19], [290, 29], [360, 36], [430, 30], [520, 34], [640, 20], [760, 0]]; for(let i = 1; i < C.length; i++) mur(1500, C[i - 1][0], 1500, C[i][0], -2, C[i - 1][1], C[i][1], '#b4cce2'); }
    /* du plus loin au plus près : résidences du port, plage, jetée du large, jetée côté plage */
    { const B = []; for(let z = 40; z < 250; z += 15 + 14*q()) B.push([955 + 90*q(), z, 13 + 13*q(), 6 + 9*q()]); B.sort((a, b) => b[0] - a[0]).forEach(([x, z, l, h]) => { bloc(x, z, l, 14, 0, h, ['#dfe4e6', '#dcdcd8', '#d6dde1'][Math.floor(q()*3)], '#c6d1d9'); if(q() < 0.45) bloc(x, z - 0.6, l + 1.2, 15, h, 1.5, '#cbab9f', '#c0a59d'); }); }
    mur(935, 2, 935, 280, -2, 1.5, 1.7, '#dbd6c9');
    const H = 4.6, large = [[1000, -249], [1090, -203], [1140, -100], [1193, 10]], plage = [[990, -169], [955, -80], [922, 4]]; const allume = (...a) => { teinte = false; phare(...a); teinte = true; }; jetee(large, H); gensLoin(large, H, 9); allume(1006, -244, H, '#c2473b'); jetee(plage, H - 0.8); gensLoin(plage, H - 0.8, 12); allume(990, -165, H - 0.8, '#2f7d5b');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const mt = new THREE.MeshBasicMaterial({vertexColors: true, fog: false, toneMapped: false, depthWrite: false, side: THREE.DoubleSide}); mt.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = gl_Position.w*0.99999;'); }; const me = new THREE.Mesh(g, mt); me.name = 'port'; me.renderOrder = 6; me.frustumCulled = false; me.matrixAutoUpdate = me.matrixWorldAutoUpdate = false; root.add(me);
    me.onBeforeRender = (_, sc, cm) => { const c = cm.matrixWorld.elements, k = 290/(990 + root.position.x - c[12]); me.matrixWorld.makeScale(k, k, k).setPosition(c[12]*(1 - k) + root.position.x*k, 0.5, c[14]*(1 - k) + SZ*k); }; }

  /* ---------- gerbes : la vague casse sur la digue ----------
     Tout est calculé par la carte graphique, en un seul dessin : chaque gerbe part quand la crête touche son rocher, plus haut quand la houle est plus grosse (rien sur mer plate). */
  const JET = []; for(const [n, side] of [[0, -1], [1, -1]]){ const j = J[n], L = Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]), ux = (j.b[0] - j.a[0])/L, uz = (j.b[1] - j.a[1])/L, st = MOB ? 4.6 : 2.9; for(let q = -j.r*0.8; q < L + j.r*0.8; q += st*(0.8 + 0.4*r())){ const e = q < 0 ? q : q > L ? q - L : 0, w = Math.sqrt(Math.max(0, j.r*j.r - e*e))*0.86; JET.push([j.a[0] + ux*q + (ux < 0 ? -1 : 1)*uz*w, j.a[1] + uz*q - Math.abs(ux)*w, r(), r()]); } }
  const spray = (() => { const nq = MOB ? 5 : 8, N = JET.length*nq, P = new Float32Array(N*12), S = new Float32Array(N*16), C2 = new Float32Array(N*8), I = []; let k = 0; for(const j of JET) for(let i = 0; i < nq; i++){ const s = [j[2], r(), r(), r()]; for(let c = 0; c < 4; c++){ P.set([j[0], 0.1, j[1]], (k*4 + c)*3); S.set(s, (k*4 + c)*4); C2.set([c & 1 ? 1 : -1, c & 2 ? 1 : -1], (k*4 + c)*2); } I.push(4*k, 4*k + 1, 4*k + 2, 4*k + 1, 4*k + 3, 4*k + 2); k++; }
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

  /* ---------- public sur les digues : quelques copains assis ou debout, qui lèvent les bras quand un rider passe devant ---------- */
  root.updateMatrixWorld(true); const RC = new THREE.Raycaster(), HAUT = (x, z) => { RC.set(new THREE.Vector3(x, 6, z + SZ), new THREE.Vector3(0, -1, 0)); const q = RC.intersectObjects(ROCE, false)[0]; return q ? q.point.y - 0.03 : 1.8; };   /* dessus du bloc en un point */
  const joie = {value: 0}, CROWD = [[73.4, -70.4, 1], [75.2, -69.6, 0], [77.6, -71.2, 1], [80.4, -70.2, 0], [-76.5, -69.2, 1], [-79, -70.4, 0], [-82.2, -69, 1]];
  { const PO = [], CO = [], NO = [], AR = [], KP = []; CROWD.forEach(([x, z, up], i) => gens(0, 0, 0, 0, SUIT[i % 6], SKIN[i % 4], up ? '' : 'sit').forEach(([g, col], n, all) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, nn = g.attributes.normal, arm = n >= all.length - 2 ? (n === all.length - 1 ? 1 : -1) : 0; TMP.set(col); const y0 = HAUT(x, z);
      for(let k = 0; k < p.count; k++){ PO.push(p.getX(k), p.getY(k), p.getZ(k)); NO.push(nn.getX(k), nn.getY(k), nn.getZ(k)); CO.push(TMP.r, TMP.g, TMP.b); AR.push(arm, up ? 1.42 : 0.82, i*1.7); KP.push(x, y0, z, (x > 0 ? 0.35 : -0.35) + 0.5*Math.sin(i*2.3)); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PO, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(AR, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(KP, 4));
    const mt = MS({vertexColors: true, roughness: 0.85}); mt.onBeforeCompile = s => { s.uniforms.joie = joie; s.uniforms.t = seaU.t; s.vertexShader = 'uniform float joie, t; attribute vec3 aA; attribute vec4 aP;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; { float an = aA.x*(0.08 + joie*(2.60 + 0.28*sin(t*9.0 + aA.z))), ca = cos(an), sa = sin(an); vec2 q = transformed.xy - vec2(aA.x*0.21, aA.y); if(aA.x != 0.0) transformed.xy = vec2(aA.x*0.21, aA.y) + vec2(q.x*ca - q.y*sa, q.x*sa + q.y*ca);
        transformed.y += joie*0.13*abs(sin(t*6.0 + aA.z)); float cy = cos(aP.w), sy = sin(aP.w); transformed.xz = vec2(transformed.x*cy + transformed.z*sy, -transformed.x*sy + transformed.z*cy); transformed += aP.xyz; }`); };
    const me = new THREE.Mesh(g, mt); me.frustumCulled = false; root.add(me); }

  /* chaque image : décor calé sur l'échelle au garage, public content quand un rider passe */
  const GX = SLOTS[0]; let near = 0;
  const cale = g => { const x = g ? GX : 0; if(x === OX) return false; OX = x; root.position.x = shoreMesh.position.x = -x; seaU.sdX.value = x; fisher.position.x = FC.bx - x; return true; };
  const tick = (dt, x, z, garage) => { near = 0; if(!garage) for(const [a, b] of CROWD) near = Math.max(near, 1 - Math.hypot(a - x, b + SZ - z)/42); joie.value += ((near > 0 ? 1 : 0) - joie.value)*(1 - Math.exp(-dt*(near > 0 ? 6 : 2)));
    if(cale(garage) && !garage){ cam.position.x += GX; return GX; } return 0; };

  /* ---------- entrer, sortir ---------- */
  const O0 = {sea: sea.material, shM: shoreMesh.material, shG: shoreMesh.geometry}; let was = null;
  /* lumière de Carnon : fin d'après-midi, soleil bas et doré au large (couleurs : TODP.soir dans dock.html), eau vert-bleu, peu de brume */
  const light = () => { applyTod('soir'); seaU.botK.value = 0.22; if(TOD.k === 'soir') return;
    /* page ouverte avant la mise en ligne : elle ne connaît pas « soir » et mettrait un coucher rose, soleil côté plage. On garde alors l'ancienne lumière de Carnon */
    applyTod('midi'); const s = new THREE.Vector3(0.50, 0.62, -0.60).normalize(); sky.material.uniforms.sun.value.copy(s); seaU.sun.value.copy(s); sun.position.copy(s).multiplyScalar(55);
    scene.fog.color.set('#c3d8e8'); scene.fog.density = 0.0024; seaU.fogC.value.set(0.70, 0.82, 0.90); seaU.seaD.value.set(0.07, 0.21, 0.25); seaU.seaM.value.set(0.12, 0.36, 0.39); seaU.seaT.value.set(0.25, 0.59, 0.50); };
  /* pêcheur inventé, debout au bout de la digue est ; sa ligne part vers le large, à l'écart de l'ouverture */
  const FC = {bx: -70.4, bz: -71.7 + SZ, hx: -84.9, hz: -126.2 + SZ, tx: -62.9, tz: -76.2 + SZ};
  /* on cherche tout près deux appuis à la même hauteur, puis on pose ses affaires sur les blocs voisins : juste aussi sur téléphone, où les blocs sont rangés autrement */
  const SAC = {seau: [-0.66, 0.62, 0], boite: [-1.18, 0.70, 0], tube: [0.58, 0.28, 0]}, FY = (() => { const h = Math.atan2(-(FC.hx - FC.bx), -(FC.hz - FC.bz)), ch = Math.cos(h), sh = Math.sin(h);
    const sol = (bx, bz, x, z) => HAUT(bx + x*ch + z*sh, bz - x*sh + z*ch - SZ) + 0.03; let best = [1e9];
    for(let i = -3; i <= 3; i++) for(let k = -3; k <= 3; k++){ const x = FC.bx + 0.35*i, z = FC.bz + 0.35*k, a = sol(x, z, -0.17, -0.18), b = sol(x, z, 0.17, 0.03), y = (a + b)/2; if(Math.abs(a - b) > 0.16 || y < 1.2) continue; const c = sol(x, z, -0.66, 0.62) - y, e = sol(x, z, -1.18, 0.70) - y, m = Math.abs(a - b)*4 + Math.max(0, Math.abs(c) - 0.25) + Math.max(0, Math.abs(e) - 0.25) + 0.06*Math.hypot(i, k); if(m < best[0]) best = [m, x, z, y, c, e]; }
    if(best.length < 2) return 1.84; const [, x, z, y, c, e] = best; FC.bx = x; FC.bz = z; SAC.seau[2] = c - 0.02; SAC.boite[2] = e - 0.02; SAC.tube[2] = sol(x, z, 0.58, 0.28) - y - 0.05; return y; })();
  return {name: 'carnon', d, rock, calm, shoreZ, jard: x => jard(x) + SZ, slots: SLOTS, away, out, light, root, J, tick, joie, open: [-67.6, 67.6], on: () => !!was,
    enter(){ if(was) return; was = {tod: TOD.k, bot: seaU.botK.value, fish: Object.assign({}, FISH), fy: fisher.position.y, j: [JELLY.C.x, JELLY.C.z]}; MAG.forEach(o => scene.remove(o)); scene.add(root);
      sea.material = seaM; shoreMesh.material = shM; shoreMesh.geometry = shG; Object.assign(FISH, FC, {h: Math.atan2(-(FC.hx - FC.bx), -(FC.hz - FC.bz))}); fisher.position.set(FC.bx, FY, FC.bz); fisher.rotation.y = FISH.h; if(fisher.userData.sac) fisher.userData.sac(SAC); JELLY.C.x = -100; JELLY.C.z = -142 + SZ; light(); cale(true); },
    leave(){ if(!was) return; cale(false); const w = was; was = null; scene.remove(root); MAG.forEach(o => scene.add(o)); sea.material = O0.sea; shoreMesh.material = O0.shM; shoreMesh.geometry = O0.shG; delete FISH.tx; delete FISH.tz; Object.assign(FISH, w.fish); fisher.position.set(FISH.bx, w.fy, FISH.bz); fisher.rotation.y = FISH.h; if(fisher.userData.sac) fisher.userData.sac(); JELLY.C.x = w.j[0]; JELLY.C.z = w.j[1]; seaU.botK.value = w.bot; applyTod(w.tod); }};
}
