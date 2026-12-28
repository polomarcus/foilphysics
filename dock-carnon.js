/* 🪨 Carnon : deuxième spot du Dock, chargé seulement quand on le choisit au garage. Même physique et mêmes points qu'à Maguelone ; ici : le lieu, et la houle qui se calme derrière les digues.
   Plage en croissants, digues détachées en gros rochers, front de mer bas. Le plan est relevé sur deux vues aériennes (points en pixels ci-dessous) ; l'échelle de la baie centrale
   vient d'une mesure : 135 m d'ouverture entre les deux digues. Aucune image n'est embarquée : formes et textures sont faites par le code.
   Repère du jeu : l'échelle Piouz est en (0, 0), le large vers −z. La côte est redressée : les digues sont le long de x. En regardant le large, l'est est à gauche. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const PX = 0.31, A = 26.3*Math.PI/180, CA = Math.cos(A), SA = Math.sin(A), O = [990, 442], ZJ = -68;
/* pixel de la vue aérienne → mètres du jeu */
const m = ([px, py]) => { const dx = px - O[0], dy = py - O[1]; return [-(CA*dx - SA*dy)*PX, ZJ - (SA*dx + CA*dy)*PX]; };
/* même chose pour la vue mesurée : baie centrale, digues et épi. Milieu de l'ouverture en x = 0 */
const P2 = 135.16/635.2, m2 = ([px, py]) => { const dx = px - 722.5, dy = py - 711; return [-(0.9052*dx - 0.425*dy)*P2, -70.4 - (0.425*dx + 0.9052*dy)*P2]; };

/* bord de l'eau, d'ouest (x > 0) en est : baie de gauche, pointe de sable, baie centrale, pointe et épi, baie de droite. « est » : hors de l'image, inventé dans le même style */
const BAYS = [
  [[75, 560], [78, 500], [108, 450], [160, 415], [230, 400], [310, 405], [380, 430], [440, 458]].map(m).concat([[-45, 845], [30, 915], [84, 972]].map(m2)),
  [[152, 938], [122, 895], [104, 800], [100, 700], [111, 610], [138, 510], [178, 420], [235, 338], [310, 262], [395, 198], [485, 150], [570, 116], [660, 96], [760, 90], [860, 96], [950, 114], [1025, 138], [1080, 165], [1106, 215], [1137, 285], [1160, 360], [1178, 428]].map(m2),
  [[1268, 398], [1215, 330], [1196, 250], [1203, 150], [1240, 40]].map(m2).concat([[-173, 26], [-190, 36], [-212, 37], [-232, 26], [-245, 4], [-251, -24], [-254, -52]])];
const WEST = [[430, 40], [372, 38], [352, 22], [338, 16], [306, 20], [284, 22]], EAST = [[-266, -52], [-268, -24], [-278, 6], [-298, 28], [-330, 38], [-430, 42]];
/* échelles de départ (retour Paul) : à l'abri derrière la digue ouest, houle d'environ un quart de celle du large ; on vire à gauche pour sortir par l'ouverture. À plusieurs, les dernières sont au bord de l'ouverture */
const SLOTS = [88, 80, 96, 72, 64, 56, 48, 40], SZ = 22;   /* SZ : tout le plan est reculé de 22 m vers la plage, pour laisser 40 m d'eau entre l'échelle et la digue */
/* digues : [bout, bout, demi-largeur, hauteur], arrondies aux bouts. La dernière est hors de l'image (inventée). Puis l'épi de pierres qui rejoint la plage */
const R = 6.6, J = [
  {a: [67.6 + R, -70.6], b: [195.5, -72.4], r: R, h: 2.1}, {a: [-67.6 - R, -65], b: [-151.5, -67], r: R, h: 2.1},
  {a: [255, 10], b: [330, 12], r: 5.6, h: 1.9}, {a: [-238, -60], b: [-318, -62], r: R, h: 2.1}, {a: [-120.5, 5], b: [-115.6, -57], r: 1.9, h: 1.1}];

const G = {x0: -330, z0: -205, w: 660, d: 330, nx: 440, nz: 220};   /* grille des distances : 1,5 m par case, lue pareil par le jeu et par les shaders */
const rng = s => () => (s = (s*16807) % 2147483647)/2147483647;
const seg = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0])*ux + (z - a[1])*uz)/(ux*ux + uz*uz || 1))); return Math.hypot(x - a[0] - ux*k, z - a[1] - uz*k); };
/* courbe douce qui passe par les points, un point tous les `step` mètres */
const smooth = (P, step) => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.max(2, Math.round(c.getLength()/step))).map(v => [v.x, v.z]); };
const rockP = (x, z) => { let d = 1e3; for(const j of J) d = Math.min(d, seg(x, z, j.a, j.b) - j.r); return d; }, rock = (x, z) => rockP(x, z - SZ),
  /* vecteur unité qui s'éloigne le plus vite des rochers (ou du sable, avec F = d) */
  away = (F, x, z) => { const a = F(x + 0.6, z) - F(x - 0.6, z), b = F(x, z + 0.6) - F(x, z - 0.6), l = Math.hypot(a, b) || 1; return [a/l, b/l]; },
  /* repousse un point (x, z) à au moins m mètres des rochers */
  out = (p, m) => { for(let i = 0; i < 5; i++){ const k = rock(p.x, p.z); if(k >= m) break; const n = away(rock, p.x, p.z); p.x += n[0]*(m - k + 0.02); p.z += n[1]*(m - k + 0.02); } return p; };   /* …P : repère du plan ; sans P : repère du jeu */

/* ---------- houle derrière les digues ----------
   Part de la hauteur de houle en un point : 1 au large, presque tout dans l'ouverture, de moins en moins au fond de la baie, très peu à l'abri des digues.
   Diffraction simplifiée (Fresnel) par les trois ouvertures de la ligne des digues : moyenne d'énergie sur trois longueurs d'onde et cinq directions, comme une vraie houle un peu désordonnée.
   Seule la hauteur change, pas la direction des vagues. Elle ne dépend que de la position : même valeur pour l'image, la physique et tous les joueurs. */
const ZL = -70, GAPS = [[J[1].a[0] + R, J[0].a[0] - R], [J[3].a[0] + R, J[1].b[0] - R], [J[0].b[0] + R, 5000], [-5000, J[3].b[0] - R]];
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
    return (F[n]*(1 - a) + F[n + 1]*a)*(1 - b) + (F[n + G.nx]*(1 - a) + F[n + G.nx + 1]*a)*b; }, dP = rd(D), calmP = rd(Q), d = (x, z) => dP(x, z - SZ), calm = (x, z) => calmP(x, z - SZ);
  /* bord de l'eau à l'abscisse x, en venant de la plage (repères posés sur le sable) */
  const shoreZ = x => { let z = 72; while(z > -60 && dP(x, z) < 0) z -= 0.5; return z + SZ; };

  const GL = `uniform sampler2D sdT; vec3 sdQ(vec2 p){ return texture2D(sdT, (p - vec2(${G.x0.toFixed(1)}, ${(G.z0 + SZ).toFixed(1)}))/vec2(${G.w.toFixed(1)}, ${G.d.toFixed(1)})).rgb; } vec2 sdA(vec2 p){ return sdQ(p).rg; }\n`;
  const kP = `(${S0} + ${KS}*abs(p.x))`, kW = `(${S0} + ${KS}*abs(vW.x))`, swap = (s, a, b) => { if(!s.includes(a)) throw new Error('Carnon : shader introuvable : ' + a); return s.split(a).join(b); };
  seaU.sdT = {value: sdT};
  const vert = s => GL + swap(swap(swap(s, 'float h(vec2 p){ ', 'float h(vec2 p){ vec3 sq = sdQ(p); '), 'p.y - ' + kP, '-sq.x'), 'edge*(H*WA*', 'edge*(sq.z*H*WA*');
  /* la mer et les rouleaux de Carnon : mêmes shaders, mêmes réglages, seule la forme du bord change (copies : ceux de Maguelone ne bougent pas) */
  const seaM = sea.material.clone(); seaM.uniforms = seaU; seaM.onBeforeCompile = sea.material.onBeforeCompile;
  seaM.vertexShader = vert(sea.material.vertexShader);
  /* 🪨 au pied des rochers : eau sombre, puis écume qui monte et retombe */
  /* eau du golfe : moins émeraude, sable remué près du bord */
  const murk = s => swap(swap(s, 'vec3(0.10,0.58,0.60), shal*0.8', 'vec3(0.075,0.36,0.38), shal*0.75'), 'vec3(0.56,0.80,0.68), sandV*0.62*fxq', 'vec3(0.50,0.55,0.43), sandV*0.66*fxq');
  seaM.fragmentShader = GL + swap(swap(murk(sea.material.fragmentShader), kW + ' - vW.z', 'sdA(vW.xz).x'), '/* ombre du rider', `{ float dR = sdA(vW.xz).y; if(dR < 12.0){ float hW = 0.5 + 0.5*vH, bz = texture2D(wt, p/9.0 + vec2(t*0.02, -t*0.03)).a, w = 0.9 + 2.0*hW + 3.6*(bz - 0.4) + 0.6*sin(t*0.9 + p.x*0.21);
        c = mix(c, c*vec3(0.55, 0.62, 0.62), (1.0 - smoothstep(0.0, 7.0, dR))*0.55); float am2 = 1.0 - smoothstep(0.0, max(w, 0.4), dR), f2 = am2*smoothstep(0.92 - 0.62*am2, 1.12 - 0.45*am2, 0.55*C.b + 0.45*B.b + 0.27); c = mix(c, vec3(0.88, 0.93, 0.93), clamp(f2, 0.0, 1.0)*0.74); } }
      /* ombre du rider`);
  const shM = shoreMesh.material.clone(); shM.uniforms = seaU; shM.onBeforeCompile = shoreMesh.material.onBeforeCompile; shM.vertexShader = vert(shoreMesh.material.vertexShader); shM.fragmentShader = shoreMesh.material.fragmentShader;
  /* une bande de rouleaux par baie, le long du sable ; elle s'arrête avant les digues */
  const shG = (() => { const pos = [], uv = [], idx = [], NV = 20; for(const [b, cut] of [[BAYS[0], [3, 3]], [BAYS[1], [5, 5]], [BAYS[2], [4, 4]]]){ const P = smooth(b, 1.2), k = 1/1.2, n0 = Math.round(cut[0]*3*k), Q = P.slice(n0, P.length - n0), base = pos.length/3, NX = Q.length - 1;
      Q.forEach((q, i) => { const a = Q[Math.max(0, i - 3)], c = Q[Math.min(NX, i + 3)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; let nx = (c[1] - a[1])/L, nz = -(c[0] - a[0])/L; if(dP(q[0] + nx*4, q[1] + nz*4) < 0){ nx = -nx; nz = -nz; }
        for(let j = 0; j <= NV; j++){ const v = j/NV, o = 16 - 17*v; pos.push(q[0] + nx*o, 0, q[1] + nz*o + SZ); uv.push(i/NX, v); } });
      for(let j = NV - 1; j >= 0; j--) for(let i = 0; i < NX; i++){ const a = base + i*(NV + 1) + j, b1 = a + 1, c1 = a + NV + 2, d1 = a + NV + 1; idx.push(a, b1, d1, b1, c1, d1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; })();

  const root = new THREE.Group(); root.position.z = SZ; const r = rng(77), MS = o => new THREE.MeshStandardMaterial(Object.assign({roughness: 0.95, envMapIntensity: ENV.k*0.5}, o)), TMP = new THREE.Color();
  /* ---------- sable : le contour de la plage, mouillé au bord ---------- */
  { const sh = new THREE.Shape(); LAND.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.lineTo(-430, 260); sh.lineTo(430, 260);
    const g = new THREE.ShapeGeometry(sh), u = g.attributes.uv; for(let i = 0; i < u.count; i++) u.setXY(i, u.getX(i)/680, u.getY(i)/680);
    const mt = MS({color: '#e8e1d6', map: sandTex, side: THREE.DoubleSide, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6}); mt.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; s.uniforms.uT = seaU.t; s.uniforms.sdT = seaU.sdT;
      s.vertexShader = 'varying vec3 vSw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSw = (modelMatrix*vec4(position, 1.0)).xyz;');
      s.fragmentShader = GL + 'uniform sampler2D wt; uniform float uT; varying vec3 vSw; float sWet;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float d = -sdA(vSw.xz).x, n = texture2D(wt, vSw.xz/26.0).a, n2 = texture2D(wt, vSw.xz/5.0).a, n3 = texture2D(wt, vSw.xz/61.0).a, run = 2.6 + 1.2*sin(uT*0.55 + vSw.x*0.045) + 1.3*(n - 0.5);
          sWet = 1.0 - smoothstep(4.2, 6.4, d + 2.2*(n - 0.5)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.55, 0.50), sWet); diffuseColor.rgb *= (0.90 + 0.16*n2)*(0.92 + 0.16*n3);
          float film = 1.0 - smoothstep(run - 0.25, run, d), foam = smoothstep(run - 0.9, run - 0.05, d)*film; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.62, 0.58), film*0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95), foam*smoothstep(0.25, 0.7, texture2D(wt, vSw.xz/2.4).b + 0.25)); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1.0, 0.32, sWet);'); };
    const s = new THREE.Mesh(g.rotateX(Math.PI/2), mt); s.position.y = -0.32; s.receiveShadow = true; root.add(s); }

  /* ---------- digues : gros blocs en instances sur un cœur sombre ---------- */
  const block = sd => { const q = rng(sd); let g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position;
    for(let i = 0; i < p.count; i++){ const f = v => Math.sign(v)*Math.pow(Math.abs(v), 0.62), k = 0.86 + 0.26*q(); p.setXYZ(i, f(p.getX(i))*k, f(p.getY(i))*k*0.92, f(p.getZ(i))*k); } g.computeVertexNormals(); g = g.toNonIndexed(); const so = g.attributes.normal.clone(); g.computeVertexNormals(); const n = g.attributes.normal, V = new THREE.Vector3(), W = new THREE.Vector3(); for(let i = 0; i < n.count; i++){ V.fromBufferAttribute(n, i).multiplyScalar(0.62).addScaledVector(W.fromBufferAttribute(so, i), 0.38).normalize(); n.setXYZ(i, V.x, V.y, V.z); } return g; };
  const BK = [block(5), block(23), block(61)], rockM = MS({color: '#ffffff', roughness: 0.92});
  /* teinte du bloc, taches, bas mouillé et presque noir, algues à la ligne d'eau */
  rockM.onBeforeCompile = s => { s.uniforms.wt = {value: WTEX}; s.vertexShader = 'varying vec3 vRk; varying vec3 vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { mat4 iM = modelMatrix;\n #ifdef USE_INSTANCING\n iM = iM*instanceMatrix;\n #endif\n vRk = (iM*vec4(position, 1.0)).xyz; vRn = normalize(mat3(iM)*normal); }');
    s.fragmentShader = 'uniform sampler2D wt; varying vec3 vRk; varying vec3 vRn; float rWet;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w = abs(vRn); vec2 q = w.y > 0.6 ? vRk.xz : w.x > w.z ? vRk.zy : vRk.xy; float a = texture2D(wt, q/3.1).a, b = texture2D(wt, q.yx/0.9 + 0.3).a, v = texture2D(wt, vec2(q.x/7.0, q.y/1.1)).a, big = texture2D(wt, vRk.xz/23.0).a;
        diffuseColor.rgb *= 0.38 + 0.62*a + 0.52*b; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.08, 0.95, 0.88), smoothstep(0.45, 0.65, v)*0.6); diffuseColor.rgb *= 1.0 - 0.45*smoothstep(0.10, 0.0, abs(v - 0.5))*step(0.5, b + 0.1); diffuseColor.rgb *= 0.86 + 0.3*big;
        float y = vRk.y + 0.9*(a - 0.5); rWet = 1.0 - smoothstep(0.35, 1.15, y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.36, 0.33, 0.31), rWet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.055, 0.03), (1.0 - smoothstep(-0.2, 0.35, y))*0.75); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.38, rWet);')
      /* grain de la roche : relief lu dans la texture de bruit */
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 w = abs(vRn); vec2 q = w.y > 0.6 ? vRk.xz : w.x > w.z ? vRk.zy : vRk.xy; vec2 g1 = texture2D(wt, q/2.3).rg - 0.5, g2 = texture2D(wt, q.yx/0.7).rg - 0.5; vec2 g = g1*1.1 + g2*0.7; vec3 T = normalize(cross(normal, vec3(0.31, 0.89, 0.33))), B2 = cross(normal, T); normal = normalize(normal + (T*g.x + B2*g.y)*${MOB ? '0.0' : '0.9'}); }`); };
  const O3 = new THREE.Object3D(), TINT = ['#918a82', '#827b75', '#a09890', '#79746f', '#93857a', '#aba59d', '#6e6a67'];
  const top = (j, o, h) => j.h*(1 - Math.pow(Math.min(1, Math.max(0, (Math.abs(o)/j.r - 0.42)/0.62)), 1.5))*h - 0.35;   /* coupe : plateau puis talus */
  J.forEach((j, n) => { const L = Math.hypot(j.b[0] - j.a[0], j.b[1] - j.a[1]), ux = (j.b[0] - j.a[0])/L, uz = (j.b[1] - j.a[1])/L, far = n === 2 || n === 3, st = (far ? 3.0 : 2.15)*(MOB ? 1.28 : 1), P = [];
    /* blocs en quinconce, dans la capsule (bouts arrondis) */
    for(let v = -j.r*0.74; v <= j.r*0.76; v += st*0.8){ const row = Math.round(v/st), e = Math.sqrt(Math.max(0, j.r*j.r*0.62 - v*v)); for(let q = -e + (row & 1)*st*0.5; q <= L + e; q += st*(0.86 + 0.28*r())){ const o = Math.max(Math.abs(v), q < 0 ? Math.hypot(v, q) : q > L ? Math.hypot(v, q - L) : 0); P.push([q, v + (r() - 0.5)*st*0.35, o]); } }
    /* une rangée de pied tout autour, enfoncée sous l'eau : pas de jour sous les blocs dans le creux des vagues */
    { const R1 = j.r*0.93, per = 2*L + 2*Math.PI*R1, k = Math.round(per/(st*0.82)); for(let i = 0; i < k; i++){ let e = i*per/k; if(e < L) P.push([e, R1, j.r]); else if((e -= L) < Math.PI*R1){ const a = e/R1; P.push([L + R1*Math.sin(a), R1*Math.cos(a), j.r]); } else if((e -= Math.PI*R1) < L) P.push([L - e, -R1, j.r]); else { const a = (e - L)/R1; P.push([-R1*Math.sin(a), -R1*Math.cos(a), j.r]); } } }
    BK.forEach((g, b) => { const W = P.filter((_, i) => i % 3 === b), im = new THREE.InstancedMesh(g, rockM, W.length); W.forEach(([q, v, o], i) => { const s = st*(0.50 + 0.17*r()), lo = Math.max(0, Math.min(1, (o/j.r - 0.7)/0.25)), big = r() < 0.12 ? 1.22 : 1;
        O3.position.set(j.a[0] + ux*q - uz*v, top(j, o, 0.9 + 0.2*r()) - s*0.25 + (r() - 0.5)*0.35 - lo*0.45, j.a[1] + uz*q + ux*v); O3.rotation.set((r() - 0.5)*0.5, r()*6.28, (r() - 0.5)*0.5); O3.scale.set(s*(1 + 0.35*r())*big, s*(0.62 + 0.25*r())*big*(1 + 0.75*lo), s*big); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix);
        im.setColorAt(i, TMP.set(TINT[Math.floor(r()*TINT.length)]).multiplyScalar(0.82 + 0.32*r())); });
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false; root.add(im); });
    /* cœur : ferme les trous entre les blocs */
    const K = new THREE.CapsuleGeometry(1, L/(j.r*0.86), 2, 10).rotateZ(Math.PI/2).scale(j.r*0.86, j.h*0.55, j.r*0.80), co = new THREE.Mesh(K, coreM()); co.position.set((j.a[0] + j.b[0])/2, -0.1, (j.a[1] + j.b[1])/2); co.rotation.y = -Math.atan2(uz, ux); root.add(co); });
  function coreM(){ return coreM.m || (coreM.m = MS({color: '#2b2521'})); }

  /* ---------- front de mer ---------- */
  const canvas = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /* loggia : cloisons et dalles blanches, fond sombre, baie vitrée, garde-corps (une case = 3,6 m × 2,9 m) */
  const balT = canvas(256, 256, c => { for(let i = 0; i < 2; i++) for(let k = 0; k < 2; k++){ const x = i*128, y = k*128; c.fillStyle = '#ffffff'; c.fillRect(x, y, 128, 128); c.fillStyle = '#4d5058'; c.fillRect(x + 12, y + 14, 104, 100); c.fillStyle = '#2b3440'; c.fillRect(x + 24, y + 30, 80, 84);
      c.fillStyle = ['#7f9db3', '#5d7688', '#90a4ae', '#6b8496'][i + 2*k]; c.fillRect(x + 28, y + 34, 34, 80); c.fillStyle = '#3e4e5c'; c.fillRect(x + 66, y + 34, 34, 80); if((i + k) & 1){ c.fillStyle = '#d9cdb8'; c.fillRect(x + 66, y + 34, 34, 40); }
      c.fillStyle = 'rgba(235,240,243,.92)'; c.fillRect(x + 8, y + 80, 112, 34); c.fillStyle = 'rgba(120,130,140,.55)'; for(let q = 0; q < 9; q++) c.fillRect(x + 14 + q*12, y + 84, 3, 28); } });
  /* mur de maison : enduit, une fenêtre à volets par case (4 m × 3 m) */
  const murT = canvas(256, 192, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 192); const q = rng(9); for(let i = 0; i < 500; i++){ c.fillStyle = 'rgba(120,100,80,' + (0.05*q()).toFixed(3) + ')'; c.fillRect(256*q(), 192*q(), 14*q(), 5*q()); }
    c.fillStyle = '#3a4650'; c.fillRect(96, 58, 64, 78); c.fillStyle = '#f4f4f0'; c.fillRect(126, 58, 4, 78); c.fillRect(96, 92, 64, 4); c.fillStyle = '#8fa9b5'; c.fillRect(66, 56, 28, 82); c.fillRect(162, 56, 28, 82); c.fillStyle = 'rgba(40,60,70,.35)'; for(let y = 60; y < 136; y += 7){ c.fillRect(68, y, 24, 2); c.fillRect(164, y, 24, 2); } c.fillStyle = 'rgba(80,70,60,.4)'; c.fillRect(92, 138, 72, 4); });
  const tilT = canvas(128, 128, c => { c.fillStyle = '#a8a29c'; c.fillRect(0, 0, 128, 128); for(let k = 0; k < 4; k++) for(let i = 0; i < 8; i++){ const x = i*16, y = k*32, g = c.createLinearGradient(x, 0, x + 16, 0), l = 200 + ((i*7 + k*13) % 5)*12; g.addColorStop(0, `rgb(${l*0.6|0},${l*0.6|0},${l*0.6|0})`); g.addColorStop(0.5, `rgb(${l},${l},${l})`); g.addColorStop(1, `rgb(${l*0.6|0},${l*0.6|0},${l*0.6|0})`); c.fillStyle = g; c.fillRect(x, y, 16, 30); } });
  const P = {bal: [], mur: [], til: [], uni: []};
  /* met la couleur, les cases de texture (en mètres) et range la pièce avec les autres de même matière */
  const put = (k, g, col, su, sv, y0 = 0) => { g = g.index ? g.toNonIndexed() : g; if(!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count*2), co = new Float32Array(p.count*3); TMP.set(col); let mx = Infinity, mz = Infinity; for(let i = 0; i < p.count; i++){ mx = Math.min(mx, p.getX(i)); mz = Math.min(mz, p.getZ(i)); }
    for(let i = 0; i < p.count; i++){ const X = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); uv[2*i] = (X ? p.getZ(i) - mz : p.getX(i) - mx)/(su || 1); uv[2*i + 1] = (p.getY(i) - y0)/(sv || 1); co[3*i] = TMP.r; co[3*i + 1] = TMP.g; co[3*i + 2] = TMP.b; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); P[k].push(g); };
  const box = (w, h, dp, x, y, z) => new THREE.BoxGeometry(w, h, dp).translate(x, y + h/2, z + dp/2), Y0 = -0.3;
  /* immeuble : loggias côté mer, pignons blancs qui dépassent, toit plat */
  const flat = (x, z, nb, ne, dp = 11, col = '#f7f5ef', y = Y0) => { const w = nb*3.6, h = ne*2.9; const f = new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y + h/2, z); put('bal', f, col, 7.2, 5.8, y); put('uni', box(w, h, dp, x, y, z + 0.05), col); put('uni', box(w + 0.6, 0.7, dp + 0.4, x, y + h, z - 0.2), '#ffffff'); for(const s of [-1, 1]) put('uni', box(0.35, h + 0.5, 1.3, x + s*w/2, y, z - 1.1), '#ffffff'); return h; };
  /* maison : murs à fenêtres, toit de tuiles à deux pentes ou à quatre pentes */
  const house = (x, z, w, ne, dp, wall, tile, hip) => { const h = ne*3; put('mur', box(w, h, dp, x, Y0, z), wall, 4, 3, Y0); const e = 0.5, H = 1.2 + w*0.11, a = [x - w/2 - e, Y0 + h, z - e], b = [x + w/2 + e, Y0 + h, z + dp + e], i = hip ? w*0.28 : 0, k = (a[2] + b[2])/2, l = [a[0] + i, a[1] + H, k], q = [b[0] - i, a[1] + H, k];
    const g = new THREE.BufferGeometry(), V = [a, l, q, a, q, [b[0], a[1], a[2]], b, q, l, b, l, [a[0], a[1], b[2]], [a[0], a[1], b[2]], l, a, [b[0], a[1], a[2]], q, b].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); put('til', g, tile, 2.2, 1.0); };
  const tree = (x, z, s, col) => { put('uni', new THREE.CylinderGeometry(0.16*s, 0.24*s, 2.4*s, 5).translate(x, Y0 + 1.2*s, z), '#5a4636'); for(let i = 0; i < 3; i++){ const g = new THREE.IcosahedronGeometry(1.5*s, 1), p = g.attributes.position, a = i*2.1 + x; for(let k = 0; k < p.count; k++){ const f = 0.88 + 0.24*Math.abs(Math.sin(p.getX(k)*7 + p.getY(k)*5 + p.getZ(k)*9 + i)); p.setXYZ(k, p.getX(k)*f, p.getY(k)*f*0.8, p.getZ(k)*f); } g.computeVertexNormals(); put('uni', g.translate(x + 1.1*s*Math.cos(a), Y0 + (2.7 + 0.5*i)*s, z + 0.9*s*Math.sin(a)), col); } };
  const WALL = ['#f3ead8', '#efe0c4', '#f7f2e8', '#e9cfae', '#f2e2d2', '#e6d3b8'], TILE = ['#c8674a', '#b95a3e', '#d07a55', '#c4714f', '#a9563f'], pick = a => a[Math.floor(r()*a.length)];
  { /* ouest (à gauche quand on regarde la plage) : maisons ocre et tuiles, relevées sur la vue aérienne, puis l'immeuble aux loggias et les arbres */
    [[252, 98, 11, 2], [236, 94, 10, 2], [220, 88, 12, 2], [204, 92, 9, 1], [190, 86, 11, 2], [173, 88, 12, 2]].forEach(([x, z, w, n], i) => house(x, z, w, n, 11, pick(WALL), TILE[i % 5], i % 2));
    flat(145, 90, 5, 3, 12, '#efe6d3'); flat(124, 92, 6, 4, 12, '#f6f1e6'); [[105, 90, 1.7], [98, 93, 1.4], [111, 95, 1.5], [161, 86, 1.1], [182, 84, 1], [93, 88, 1.1]].forEach(([x, z, s]) => tree(x, z, s, r() < 0.5 ? '#4f6b34' : '#5f7a3e'));
    house(80, 86, 11, 3, 12, '#faf7f0', '#c8674a', true); put('mur', box(9, 6.2, 11, 66, Y0, 88), '#ffffff', 4, 3, Y0); put('uni', box(9.6, 0.4, 11.6, 66, 5.9, 87.7), '#ffffff'); house(52, 90, 10, 2, 10, '#f0dcc0', '#d07a55', false); put('mur', box(12, 8.7, 11, 38, Y0, 87), '#fbfbf8', 4, 3, Y0); put('uni', box(6, 2.6, 7, 36, 8.4, 90), '#ffffff'); house(24, 85, 9, 1, 9, '#f3ead8', '#b95a3e', true); flat(8, 90, 4, 3, 10, '#f7f3ea'); house(-8, 86, 11, 2, 10, '#efe0c4', '#c4714f', false);
    /* est : la maison rouge brique, le grand immeuble blanc en gradins et son aile basse */
    house(-26, 82, 12, 2, 9, '#c9674a', '#b14e36', true); { let y = Y0, z = 92, n = 14; for(let e = 0; e < 3; e++){ y += flat(-58, z, n, e ? 1 : 3, 16 - 3*e, '#ffffff', y); z += 3.4; n -= 3; } } flat(-112, 90, 15, 3, 11, '#fbfaf6');
    [[-150, 88, 11, 2], [-165, 84, 10, 1], [-181, 88, 12, 2], [-198, 86, 10, 2], [-214, 90, 11, 2], [-232, 86, 12, 1], [-250, 90, 10, 2]].forEach(([x, z, w, n], i) => house(x, z, w, n, 10, pick(WALL), TILE[(i + 2) % 5], i % 3 === 0)); [[-140, 86, 1.1], [-173, 82, 1], [-206, 84, 1.2], [-20, 80, 0.9], [17, 82, 0.9]].forEach(([x, z, s]) => tree(x, z, s, '#5a7438'));
    /* deuxième et troisième rang : le village derrière la rue */
    for(let k = 0; k < 2; k++) for(let x = -300; x < 305; x += 17 + 9*r()) r() < 0.8 ? house(x, 118 + 24*k + 6*r(), 9 + 5*r(), r() < 0.6 ? 2 : 3, 11, pick(WALL), pick(TILE), r() < 0.4) : tree(x, 116 + 24*k, 1.5 + 0.5*r(), '#54703a');
    /* murets des jardins au ras du sable */
    for(let x = -258; x < 262; x += 13) put('uni', box(9 + 5*r(), 1.1, 0.3, x, Y0, 79 + 3*r()), pick(['#f1e8d6', '#e8dcc6', '#ffffff']));
    /* la grue du chantier */
    const Yl = '#e39a2d', bar = (a, b, t) => { const v = new THREE.Vector3().subVectors(b, a), g = new THREE.BoxGeometry(t, v.length(), t); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); const c = a.clone().add(b).multiplyScalar(0.5); put('uni', g.translate(c.x, c.y, c.z), Yl); }, V = (x, y, z) => new THREE.Vector3(x, y, z), gx = 14, gz = 150, H = 31;
    for(const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) bar(V(gx + a, 0, gz + b), V(gx + a, H, gz + b), 0.22); for(let y = 0; y < H - 2; y += 2.6) bar(V(gx - 0.8, y, gz - 0.8), V(gx + 0.8, y + 2.6, gz - 0.8), 0.14);
    bar(V(gx + 9, H, gz), V(gx - 30, H + 3, gz), 0.5); bar(V(gx, H, gz), V(gx, H + 6, gz), 0.4); bar(V(gx, H + 6, gz), V(gx - 20, H + 2.4, gz), 0.13); bar(V(gx, H + 6, gz), V(gx + 8, H, gz), 0.13); put('uni', box(3, 1.8, 1.4, gx + 8, H - 1.8, gz - 0.7), '#8b8f94'); bar(V(gx - 21, H + 2, gz), V(gx - 21, H - 9, gz), 0.1); }
  /* parasols et serviettes : la plage un jour de beau temps */
  { const PC = ['#e4572e', '#2f6fb3', '#f2b631', '#f4f1ea', '#2a9d8f']; for(let i = 0; i < (MOB ? 14 : 30); i++){ const x = -95 + 195*r(), z = 57 + 19*r(); if(dP(x, z) > -7) continue; put('uni', new THREE.ConeGeometry(1.15, 0.5, 8).translate(x, 1.75, z), PC[i % 5]); put('uni', new THREE.CylinderGeometry(0.03, 0.03, 2, 4).translate(x, 0.7, z), '#eeeeee'); put('uni', box(0.85, 0.04, 1.8, x + 1.1, -0.3, z - 0.6), PC[(i + 2) % 5]); } }
  const T = {bal: balT, mur: murT, til: tilT}; for(const k in P) if(P[k].length){ const me = new THREE.Mesh(mergeGeometries(P[k], false), MS({map: T[k] || null, vertexColors: true, side: k === 'til' ? THREE.DoubleSide : THREE.FrontSide})); root.add(me); }
  /* l'étang derrière le village, dans la brume */
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(1100, 120).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color: '#8fb4cc'})); l.position.set(0, -0.25, 262); root.add(l); }

  /* ---------- entrer, sortir ---------- */
  const O0 = {sea: sea.material, shM: shoreMesh.material, shG: shoreMesh.geometry}; let was = null;
  /* lumière de Carnon : le midi du jeu, mais le soleil est au large (la plage regarde le sud), eau vert-bleu, moins de brume */
  const light = () => { applyTod('midi'); const s = new THREE.Vector3(0.50, 0.62, -0.60).normalize(), su = sky.material.uniforms; su.sun.value.copy(s); seaU.sun.value.copy(s); sun.position.copy(s).multiplyScalar(55);
    scene.fog.color.set('#c3d8e8'); scene.fog.density = 0.0024; seaU.fogC.value.set(0.70, 0.82, 0.90); seaU.seaD.value.set(0.020, 0.145, 0.180); seaU.seaM.value.set(0.062, 0.315, 0.345); seaU.seaT.value.set(0.26, 0.60, 0.51); seaU.botK.value = 0.22; };
  /* pêcheur inventé, debout au bout de la digue est ; sa ligne part vers le large, à l'écart de l'ouverture */
  const FC = {bx: -70.2, bz: -67.1 + SZ, hx: -84.7, hz: -121.6 + SZ, tx: -62.7, tz: -71.6 + SZ};
  return {name: 'carnon', d, rock, calm, shoreZ, slots: SLOTS, away, out, light, root, J, open: [-67.6, 67.6], on: () => !!was,
    enter(){ if(was) return; was = {tod: TOD.k, bot: seaU.botK.value, fish: Object.assign({}, FISH), fy: fisher.position.y, j: [JELLY.C.x, JELLY.C.z]}; MAG.forEach(o => scene.remove(o)); scene.add(root);
      sea.material = seaM; shoreMesh.material = shM; shoreMesh.geometry = shG; Object.assign(FISH, FC, {h: Math.atan2(-(FC.hx - FC.bx), -(FC.hz - FC.bz))}); fisher.position.set(FC.bx, 1.95, FC.bz); fisher.rotation.y = FISH.h; JELLY.C.x = -100; JELLY.C.z = -142 + SZ; light(); },
    leave(){ if(!was) return; const w = was; was = null; scene.remove(root); MAG.forEach(o => scene.add(o)); sea.material = O0.sea; shoreMesh.material = O0.shM; shoreMesh.geometry = O0.shG; delete FISH.tx; delete FISH.tz; Object.assign(FISH, w.fish); fisher.position.set(FISH.bx, w.fy, FISH.bz); fisher.rotation.y = FISH.h; JELLY.C.x = w.j[0]; JELLY.C.z = w.j[1]; seaU.botK.value = w.bot; applyTod(w.tod); }};
}
