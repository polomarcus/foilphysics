/* 🌊 Les foils en 3D des pages du site (accueil, longue distance, vitesse, carve, débuter).
   Les ailes viennent de dock-foil.js : mêmes formes et mêmes décos que le garage du jeu, à l'échelle. L'eau, la lumière et les remous sont calculés ici, sans image.
   Illustration seulement : aucun chiffre du site n'est calculé dans ce fichier.
   Repère : x = droite, y = haut, z = arrière (le nez est vers -z), en mètres. */
import * as THREE from 'three';
import {makeRider} from './rider3d.js?v=20261228a';
import {makeGear, wingShape, wingPaint} from './dock-foil.js?v=20261228a';

const lerp = (a, b, k) => a + (b - a)*k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k*k*(3 - 2*k), V3 = (...a) => new THREE.Vector3(...a);
export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };

/* ---------- catalogue ---------- */
export const ALL = () => (window.FOIL_WINGS || []).flatMap(br => br.w.map(([n, b, S]) => ({br, n, b, S, full: br.n + ' ' + n})));
const flatName = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '');
/* retrouve une aile par son nom complet, son modèle seul, sinon la plus proche en envergure et surface */
export function findWing(name, b, S){ const L = ALL(), q = flatName(name || ''); let w = L.find(o => flatName(o.full) === q) || L.find(o => flatName(o.n) === q) || L.find(o => q && (q.endsWith(flatName(o.n)) || flatName(o.full).includes(q)));
  if(w && b && (Math.abs(w.b - b) > 3 || Math.abs(w.S - S) > 60)) w = {...w, b, S, edited: true}; if(!w && b) w = {...L.reduce((m, o) => { const d = Math.abs(o.b - b)/20 + Math.abs(o.S - S)/200; return d < m.d ? {o, d} : m; }, {d: 1e9}).o, b, S, edited: true}; return w; }

/* ---------- eau ---------- */
const CAUS = `float caus(vec2 p, float t){ p = mod(p, 6.28318) - 250.; vec2 i = p; float c = 1.; for(int n = 0; n < 4; n++){ float q = t*(1. - .29*float(n)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1./length(vec2(p.x/(sin(i.x + q)/.005), p.y/(cos(i.y + q)/.005))); } c /= 4.; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.); }`;
const BACK = `precision highp float; varying vec2 vN; uniform mat4 uIP, uCW; uniform vec3 uCam; uniform float uT, uLine, uAir, uTop, uAsp;
${CAUS}
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
vec3 under(vec3 o, vec3 d){ float u = d.y; vec3 c = mix(vec3(.008, .045, .2), vec3(.012, .17, .56), smoothstep(-.6, .06, u)); c = mix(c, vec3(.05, .47, .86), smoothstep(-.02, .3, u)); c = mix(c, vec3(.45, .86, .97), smoothstep(.18, .7, u));
  vec3 s = normalize(vec3(-.32, .86, -.4)); float m = max(dot(d, s), 0.);
  if(u > .02){ float t = (uTop - o.y)/u; vec2 p = o.xz + d.xz*t; float k = min(caus(p*1.5, uT*.5), 1.), f = exp(-t*.085), w = ns(p*1.7 + uT*.35)*.6 + ns(p*4.1 - uT*.5)*.4; c += f*(vec3(.62, .85, .85)*k*.62*smoothstep(.02, .3, u) + vec3(.3, .5, .5)*(w - .45)*smoothstep(.02, .4, u)); c += f*vec3(1., 1., .92)*pow(m, 22.)*(.55 + w*.7); }
  vec3 a = normalize(cross(s, vec3(0, 0, 1))), b = cross(s, a); if(u < -.02){ float t = (o.y + 3.2)/-u; vec2 p = o.xz + d.xz*t; float f = exp(-t*.11); c = mix(c, vec3(.02, .26, .62), f*.75); c += f*vec3(.35, .75, .85)*min(caus(p*1.25, uT*.45), 1.)*.5 + f*vec3(.03, .07, .08)*(ns(p*.9) - .5); }
  float g = atan(dot(d, a), dot(d, b)), r = ns(vec2(g*7., uT*.16))*ns(vec2(g*17. + 4., uT*.24 + 7.)); c += vec3(.45, .82, 1.)*smoothstep(.14, .62, r)*pow(m, 2.4)*.5;
  return c; }
vec3 air(vec3 o, vec3 d){ vec3 s = normalize(vec3(-.25, .1, -1.)); float m = max(dot(d, s), 0.); vec3 c = mix(vec3(1., .74, .52), vec3(.36, .56, .93), smoothstep(0., .5, d.y)); c = mix(vec3(1., .86, .66), c, smoothstep(0., .13, d.y)); c += vec3(1., .72, .4)*pow(m, 60.)*.7 + vec3(1., .95, .8)*smoothstep(.9988, .9992, m);
  if(d.y < 0.){ float t = (uTop - o.y)/min(d.y, -.002); vec2 p = o.xz + d.xz*t; float w = ns(p*vec2(.8, 2.) + uT*.5)*.6 + ns(p*vec2(2.4, 5.) - uT*.7)*.4, f = exp(-t*.02); vec3 q = mix(vec3(.93, .66, .5), mix(vec3(.02, .19, .56), vec3(.12, .5, .86), w), clamp(f, 0., 1.)); q += vec3(1., .8, .55)*pow(max(1. - abs(d.x/max(-d.z, .1) + .25)*2.2, 0.), 2.)*smoothstep(.5, .75, w)*.9; c = q; } return c; }
void main(){ vec4 v = uIP*vec4(vN, 1., 1.); vec3 d = normalize((uCW*vec4(normalize(v.xyz/v.w), 0.)).xyz); float x = vN.x*uAsp, y = (vN.y + 1.)/2., q = min(uLine, 1. - uLine), l = uLine + (sin(x*3. + uT*1.7)*.008 + sin(x*7.3 - uT*2.6)*.004)*smoothstep(-.02, .06, q), e = l - y;
  vec4 c; if(e > 0.){ c = vec4(under(uCam, d), 1.); if(uLine < 1.02) c.rgb = mix(c.rgb, vec3(.78, .95, 1.), smoothstep(.02, 0., e)*.75); } else if(uAir > .5) c = vec4(air(uCam, d), 1.); else c = vec4(0.); c.rgb += (h1(gl_FragCoord.xy + fract(uT)) - .5)*.012*c.a; gl_FragColor = c; }`;

/* matières mouillées : reflets de la surface qui courent sur le dessus, eau qui bleuit avec la distance ; flat : aplat noir (l'aile dessinée sur la diapo) */
const SURF = {value: 99};   /* hauteur de la surface dans le décor : au-dessus, tout est au sec */
const T = {value: 0}, ZERO = {value: 0}, WET = {value: 1};
function wet(m, flat = ZERO, haze = 0.05){ m.onBeforeCompile = s => { Object.assign(s.uniforms, {uT: T, uFlat: flat, uWet: WET, uSurf: SURF});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix*vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vWn; uniform float uT, uFlat, uWet, uSurf;\n' + CAUS).replace('#include <opaque_fragment>', `float wt = uWet*(1. - smoothstep(uSurf - .015, uSurf + .015, vWp.y)); outgoingLight += (diffuseColor.rgb*.9 + .1)*vec3(.7, .95, 1.)*min(caus(vWp.xz*7., uT*.8), 1.2)*clamp(vWn.y, 0., 1.)*.7*wt;
      outgoingLight = mix(outgoingLight, vec3(.012, .1, .42), (1. - exp(-max(distance(vWp, cameraPosition) - 3., 0.)*${haze.toFixed(3)}))*wt); outgoingLight = mix(outgoingLight, vec3(.012), uFlat);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'wet' + haze; return m; }

/* une aile seule, avec sa déco */
export function wingMesh(w, flat, tex = 2048){ const g = wingShape(w.br, w.n, w.b, w.S), m = new THREE.Mesh(g, wet(new THREE.MeshStandardMaterial({map: wingPaint(g, w.br, w.n, w.b, tex), roughness: 0.3, metalness: 0.1, envMapIntensity: 1}), flat)); m.userData.w = w; return m; }

/* remous de bout d'aile : trois filets enroulés qui tournent. r : rayon, a : force */
export function vortex(r, a, len = 3.2){ const g = new THREE.Group(), mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uT: T, uA: {value: a}}, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uT, uA; void main(){ float k = pow(1. - vU.x, 1.6)*smoothstep(0., .03, vU.x)*(.6 + .4*sin(vU.x*70. - uT*7.)); gl_FragColor = vec4(vec3(.72, .95, 1.)*k*uA, 1.); }'});
  for(let k = 0; k < 3; k++){ const P = []; for(let i = 0; i <= 260; i++){ const u = i/260, R = r*(1 - Math.exp(-u*9))*(1 + u*0.7), q = u*len*13. + k*2.094; P.push(V3(Math.cos(q)*R, Math.sin(q)*R, u*len)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 420, 0.0025 + r*0.045, 5), mat)); }
  g.userData.a = v => { mat.uniforms.uA.value = v; }; return g; }

/* ruban laissé par un bout d'aile */
function ribbon(n = 70, col = '#bfeaff'){ const g = new THREE.BufferGeometry(), pos = new Float32Array(n*6), al = new Float32Array(n*2), ix = []; for(let i = 0; i < n; i++){ al[2*i] = al[2*i + 1] = (1 - i/(n - 1))**1.5; if(i < n - 1) ix.push(2*i, 2*i + 1, 2*i + 2, 2*i + 1, 2*i + 3, 2*i + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(al, 1)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {c: {value: new THREE.Color(col)}}, vertexShader: 'attribute float al; varying float vA; void main(){ vA = al; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying float vA; uniform vec3 c; void main(){ gl_FragColor = vec4(c*vA*.5, 1.); }'})); m.frustumCulled = false;
  m.userData.set = f => { for(let i = 0; i < n; i++){ const [a, b] = f(i/(n - 1)); pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i*6); } g.attributes.position.needsUpdate = true; }; return m; }

/* ---------- la scène commune : rendu, eau, lumière, caméra ---------- */
export function makeSea(cv, {small = false} = {}){
  const gl = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance'}); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.05, 160);
  const U = {uIP: {value: cam.projectionMatrixInverse}, uCW: {value: cam.matrixWorld}, uCam: {value: cam.position}, uT: T, uLine: {value: 1.1}, uAir: {value: 0}, uTop: {value: 1.7}, uAsp: {value: 1}};
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: U, vertexShader: 'varying vec2 vN; void main(){ vN = position.xy; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: BACK, depthTest: false, depthWrite: false, blending: THREE.NoBlending})); bg.frustumCulled = false; bg.renderOrder = -10; sc.add(bg);
  /* reflets : un ciel clair en haut, le bleu profond en bas, deux longues lumières */
  { const es = new THREE.Scene(), add = (g, c, k, f) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); f && f(m); es.add(m); }; add(new THREE.SphereGeometry(20, 24, 12), '#0a3fae', 0.8); add(new THREE.PlaneGeometry(16, 16), '#d8f4ff', 1.5, m => { m.position.y = 9; m.rotation.x = Math.PI/2; }); add(new THREE.PlaneGeometry(1.6, 14), '#ffffff', 5, m => { m.position.set(-9, 3, 4); m.lookAt(0, 0, 0); }); add(new THREE.PlaneGeometry(10, 1.2), '#9fdcff', 4, m => { m.position.set(3, 1.5, 10); m.lookAt(0, 0, 0); });
    const pm = new THREE.PMREMGenerator(gl); sc.environment = pm.fromScene(es, 0.03).texture; pm.dispose(); }
  const hemi = new THREE.HemisphereLight('#d5f1ff', '#1144b4', 1.15), sun = new THREE.DirectionalLight('#ffffff', 2.6); sun.position.set(-2, 6, 3); sc.add(hemi, sun);
  const fill = new THREE.DirectionalLight('#9fd8ff', 1.1); sc.add(fill, fill.target);
  /* particules en suspension */
  const N = small ? 160 : 320, pp = new Float32Array(N*3); for(let i = 0; i < N; i++) pp.set([(Math.random() - 0.5)*12, (Math.random() - 0.5)*6, (Math.random() - 0.7)*9], i*3); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({color: '#bfe9ff', size: 0.014, transparent: true, opacity: 0.55, depthWrite: false})); sc.add(dust);
  const S = {gl, sc, cam, U, sun, small, W: 1, H: 1, dust, sx: 0, sy: 0, look: V3(0, 0, 0)};
  S.size = () => { const w = cv.clientWidth, h = cv.clientHeight; if(!w || !h || (w === S.W && h === S.H)) return; S.W = w; S.H = h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.75 : 1.5)); gl.setSize(w, h, false); U.uAsp.value = w/h; };
  S.tall = () => S.W/S.H < 0.85;
  S.frame = () => { cam.aspect = S.W/S.H; cam.setViewOffset(S.W, S.H, -S.sx*S.W, S.sy*S.H, S.W, S.H); cam.lookAt(S.look); cam.updateMatrixWorld(); };
  /* recul selon la forme de l'écran : une aile tient en largeur sur un téléphone debout */
  S.zoom = free => { const a = S.W/S.H; return free ? 1.1 : S.tall() ? clamp(0.86/a, 1.2, 1.95)*(S.H < 740 ? 1.42 : 1) : a < 1.3 ? 1.12 : 1; };
  S.draw = t => { T.value = CALM ? 12 : t; WET.value = 1 - U.uAir.value*0.999; dust.visible = U.uAir.value < 0.5 && U.uLine.value > 1; if(!CALM) dust.position.y = (t*0.03) % 1; S.frame(); fill.position.copy(cam.position); fill.target.position.copy(S.look); gl.render(sc, cam); };
  /* niveau de l'eau à l'écran pour une surface à la hauteur y du décor, et l'inverse (pour savoir ce qui est mouillé) */
  S.lineAt = y => 1 - S.at(V3(0, y, 0))[1]/S.H; S.line = v => { U.uLine.value = v; const a = S.lineAt(0), b = S.lineAt(1); SURF.value = v > 1.05 ? 99 : v < 0 ? -99 : (v - a)/(b - a); };
  /* position à l'écran d'un point 3D (pixels du canevas), et rectangle d'un objet */
  const q = V3(); S.at = p => { q.copy(p).project(cam); return [(q.x + 1)/2*S.W, (1 - q.y)/2*S.H, q.z]; };
  S.rect = o => { o.updateWorldMatrix(true, false); if(!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const {min, max} = o.geometry.boundingBox, P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count/260)); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const v = V3(); for(let i = 0; i < P.count; i += st){ v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const [x, y] = S.at(v); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return {x: a, y: b, w: c - a, h: d - b, min, max}; };
  return S; }

/* cadre de sélection de diapo (8 poignées) posé sur une aile, avec sa cote */
export function selBox(host){ const e = document.createElement('div'); e.className = 'sel'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i></i>'.repeat(8) + '<b></b><u></u>'; host.append(e); const [b, u] = [e.querySelector('b'), e.querySelector('u')];
  return {el: e, show: v => { e.style.opacity = v; }, text: (s, z) => { b.textContent = s; u.textContent = z || ''; }, fit: (r, p = 12) => { e.style.transform = `translate(${(r.x - p).toFixed(1)}px,${(r.y - p).toFixed(1)}px)`; e.style.width = (r.w + 2*p).toFixed(1) + 'px'; e.style.height = (r.h + 2*p).toFixed(1) + 'px'; }}; }

/* ---------- les tableaux ----------
   Chaque tableau : g (groupe), cam (position, visée, focale), sx/sy (décalage pour laisser la place au texte), up(t, w) à chaque image, w = présence de 0 à 1 */
const gearOf = (S, w, stab, flat) => { const g = new THREE.Group(), G = makeGear({foil: g, dz: -0.2, mob: S.small}); G.set(w.br, w.n, w.b, w.S, stab); for(const k of ['board', 'mast', 'hard', 'wing', 'stab']) wet(G[k].material, k === 'wing' ? flat : ZERO); G.home = {}; for(const k of ['board', 'mast', 'hard', 'wing', 'stab']) G.home[k] = G[k].position.clone(); return {g, G}; };
const OUT = {board: [0, 0.3, 0], mast: [0, 0.06, 0], hard: [0, -0.1, 0], wing: [0, -0.12, -0.42], stab: [0, -0.06, 0.34]};
export const explode = (G, e) => { for(const k in OUT) G[k].position.set(...G.home[k].toArray().map((v, i) => v + OUT[k][i]*e)); };

export const SCENES = {
  /* vue de coupe : la planche et le rider au sec, l'aile dans l'eau. carve : il enchaîne les virages */
  coupe(S, w, {carve = false, stab = 150} = {}){ const {g, G} = gearOf(S, w, stab, S.flat || (S.flat = {value: 0})), piv = new THREE.Group(), R = makeRider({mob: S.small}); g.add(R.g); piv.add(g);
    return {g: piv, G, R, w, surf: 0, cam: carve ? [[2.0, 0.3, -4.6], [0, 0.62, 0], 33] : [[3.6, 0.32, -4.2], [0, 0.66, 0], 33], sx: 0.21, sy: 0.05, up: t => { const s = t*1.25, r = carve ? 0.66*Math.sin(s + 0.5*Math.sin(2*s)*0.6) : 0; R.move(t, carve ? r/0.66*0.9 : 0); g.position.set(0, 0, 0); piv.rotation.set(0, (carve ? 0.45*Math.cos(s) : 0.1*Math.sin(t*0.4)), r, 'YXZ'); piv.position.set(carve ? 0.3*Math.sin(s) : 0, 0.3 + (carve ? -0.04 : 0.05*Math.cos(t*5.236)), 0); }}; },
  /* deux ailes de même surface : l'envergure et les remous */
  loin(S, a, b){ const g = new THREE.Group(), mk = (w, y, z) => { const h = new THREE.Group(), m = wingMesh(w), r = 0.05*(1.5/(w.b/100))**2, f = 0.9*(1.3/(w.b/100))**2, vx = [-1, 1].map(s => { const v = vortex(r, f); v.position.set(s*w.b/200*0.97, -0.03*w.b/100, 0.02); v.scale.x = s; h.add(v); return v; }); h.add(m); h.position.set(0, y, z); g.add(h); return {h, m, vx}; }, A = mk(a, 0.42, -0.2), B = mk(b, -0.42, 0.25);
    return {g, A, B, cam: [[0, 1.75, 3.9], [0, -0.12, 0.1], 34], sx: 0.26, sy: 0.17, up: t => { g.rotation.set(0.12, -0.42 + 0.06*Math.sin(t*0.3), 0, 'YXZ'); for(const [o, k] of [[A, 0], [B, 1.6]]){ o.h.position.y += (((o === A ? 0.42 : -0.42) + 0.045*Math.sin(t*1.1 + k)) - o.h.position.y); o.vx.forEach((v, i) => { v.rotation.z = (i ? -1 : 1)*t*3.2; }); } }}; },
  /* la petite aile rapide */
  vite(S, w){ const g = new THREE.Group(), m = wingMesh(w), N = 130, L = new THREE.InstancedMesh(new THREE.BoxGeometry(0.005, 0.005, 1.5), new THREE.MeshBasicMaterial({color: '#c9efff', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false}), N), M = new THREE.Matrix4(), P = Array.from({length: N}, () => { const a = Math.random()*6.283, r = 0.35 + Math.random()*2.6; return [Math.cos(a)*r, Math.sin(a)*r*0.7 - 0.95, Math.random()*14, 7 + Math.random()*9]; }); L.frustumCulled = false; g.add(m, L);
    const tr = [-1, 1].map(s => { const v = vortex(0.028, 0.75, 2.6); v.position.set(s*w.b/200*0.97, -0.03, 0.02); g.add(v); return v; });
    return {g, m, w, cam: [[0.95, 1.05, 1.85], [0, -0.1, 0.08], 36], sx: 0.22, sy: 0.17, up: t => { m.rotation.set(0.03*Math.sin(t*9), 0, 0.05*Math.sin(t*1.7)); m.position.y = 0.008*Math.sin(t*23); tr.forEach((v, i) => { v.rotation.z = (i ? -1 : 1)*t*9; }); P.forEach((p, i) => { M.makeTranslation(p[0], p[1], -7 + (p[2] + t*p[3]) % 14); L.setMatrixAt(i, M); }); L.instanceMatrix.needsUpdate = true; }}; },
  /* les cinq pièces */
  debut(S, w){ const {g, G} = gearOf(S, w, 300, ZERO), piv = new THREE.Group(); g.position.set(0, 0.36, 0); piv.add(g); const o = {g: piv, G, w, e: 1, cam: [[0, 0.95, 3.6], [0, -0.03, 0], 34], sx: 0.235, sy: 0.17, up: t => { explode(G, o.e*(1 + 0.03*Math.sin(t*0.8))); piv.rotation.set(0.12, 2.5 + 0.2*Math.sin(t*0.25), 0, 'YXZ'); }}; return o; },
  /* toutes les ailes, à l'échelle : à droite les plus larges, en haut les plus grandes surfaces */
  banc(S, L){ const g = new THREE.Group(), pos = [], nor = [], col = [], ph = [], idx = [], C = [], k = new THREE.Color(), dark = new THREE.Color('#0b1430'); let n = 0, seed = 5; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647;
    for(const w of L){ const G = wingShape(w.br, w.n, w.b, w.S, true).rotateX(0.95), p = G.attributes.position, m = G.attributes.normal, c = V3((w.b - 128)*0.115, (Math.min(w.S, 2700) - 1250)*0.0046, (rnd() - 0.5)*6), f = rnd()*6.283; C.push({w, c, f}); k.set(w.br.c || '#9fdcff');
      for(let i = 0; i < p.count; i++){ pos.push(p.getX(i) + c.x, p.getY(i) + c.y, p.getZ(i) + c.z); nor.push(m.getX(i), m.getY(i), m.getZ(i)); const e = Math.abs(p.getX(i))/(w.b/200), q = e > 0.6 ? 0.9 : 0.2; col.push(lerp(dark.r, k.r, q), lerp(dark.g, k.g, q), lerp(dark.b, k.b, q)); ph.push(f, p.getX(i)); } for(const i of G.index.array) idx.push(i + n); n += p.count; G.dispose(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 2)); G.setIndex(idx);
    const mt = wet(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.35, metalness: 0.1}), ZERO, 0.028), was = mt.onBeforeCompile; mt.onBeforeCompile = s => { was(s); s.vertexShader = 'attribute vec2 ph; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(uT*.9 + ph.x)*.14 + ph.y*sin(uT*.7 + ph.x*1.7)*.16 + ph.y*ph.y*.12*sin(uT*2.1 + ph.x);'); }; mt.customProgramCacheKey = () => 'banc'; const M = new THREE.Mesh(G, mt); M.frustumCulled = false; g.add(M);
    return {g, C, free: true, cam: [[-3.2, -1.6, 13.5], [0.9, 0.3, 0], 40], sx: 0.16, sy: -0.2, up: t => { g.rotation.y = 0.16*Math.sin(t*0.17); }, near: (x, y, r = 46) => { let b = null, d = r; const v = V3(); for(const o of C){ v.copy(o.c); v.y += Math.sin(T.value*0.9 + o.f)*0.14; v.applyMatrix4(g.matrixWorld); const [a, h] = S.at(v), q = Math.hypot(a - x, h - y); if(q < d){ d = q; b = {...o, x: a, y: h}; } } return b; }}; }};

/* cadre une caméra de tableau : k = 1 tout de suite, sinon glissement */
export function aim(S, c, k = 1){ const tl = S.tall(), z = S.zoom(c.free), [p, l, f] = c.cam, L = V3(...l), P = V3(...p).sub(L).multiplyScalar(z).add(L); S.cam.position.lerp(P, k); S.look.lerp(L, k); S.cam.fov = lerp(S.cam.fov, f, k); S.sx = lerp(S.sx, tl ? 0 : c.sx, k); S.sy = lerp(S.sy, tl ? c.sy : 0, k); }

/* ---------- bandeau 3D d'une page : <div class="hero3d" data-scene="loin" data-wings="Marque Modèle|Marque Modèle"><canvas></canvas></div> ---------- */
export function hero(box){ const cv = box.querySelector('canvas'); if(!cv || !hasGL()){ box.classList.add('nogl'); return; } const S = makeSea(cv, {small: true}), sc = box.dataset.scene, W = (box.dataset.wings || '').split('|').map(n => findWing(n)), o = sc === 'coupe' || sc === 'virage' ? SCENES.coupe(S, W[0], {carve: sc === 'virage'}) : SCENES[sc](S, ...W); S.sc.add(o.g); S.size(); aim(S, o); let on = true, raf = 0;
  const sel = [], pick = o.A ? [o.A.m, o.B.m] : [o.G ? o.G.wing : o.m]; if(box.dataset.scene === 'loin' || box.dataset.scene === 'vite') pick.forEach((m, i) => { const b = selBox(box); b.text(W[i].full, W[i].b + ' cm · ' + W[i].S.toLocaleString(document.documentElement.lang) + ' cm²'); sel.push([b, m]); });
  /* écran étroit : la scène se loge exactement dans la place laissée libre par le menu et les textes, quelle que soit la langue */
  const NEED = {loin: [2.05, 1.75, 0], vite: [1.45, 0.75, 0], debut: [2.5, 2.0, 0], coupe: [1.5, 2.7, 0.1], virage: [2.1, 2.7, 0.1]}[sc], txt = box.querySelector('.hero-in'), fit = () => { if(sc === 'loin' && S.H < 500) S.sy = -0.07; if(!S.tall() || !NEED || !txt) return; const top0 = box.getBoundingClientRect().top, split = sc === 'coupe' || sc === 'virage', hd = split ? txt.querySelector('h1') : null, lo = split ? txt.querySelector(sc === 'coupe' ? '.hsub' : '.t') : txt.querySelector('h1'); const a = (hd ? hd.getBoundingClientRect().bottom - top0 : S.W < 900 ? 74 : 90) + 14, b = lo.getBoundingClientRect().top - top0 - (split ? 4 : 30), free = Math.max(120, b - a), k = 2*Math.tan(S.cam.fov*Math.PI/360), d = Math.max(NEED[1]*S.H/free/k, NEED[0]*S.H/S.W/k); S.cam.position.sub(S.look).setLength(d).add(S.look); S.sy = 0.5 - (a + b)/2/S.H; };
  const tick = ms => { raf = 0; if(!on || document.hidden) return; S.size(); const t = ms/1000; o.up(CALM ? 2 : t, 1); aim(S, o, 1); fit(); S.frame(); S.line(o.surf !== undefined ? S.lineAt(o.surf) : sc === 'debut' ? 0.1 : 1 - 78/S.H); S.draw(t); if(!box.classList.contains('pret')) box.classList.add('pret'); sel.forEach(([b, m]) => { b.fit(S.rect(m)); b.show(1); }); if(box.onframe) box.onframe(S, o); box.classList.add('ok'); if(!CALM) go(); }, go = () => { if(!raf) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(e => { on = e[0].isIntersecting; go(); }).observe(box); document.addEventListener('visibilitychange', go); addEventListener('resize', go); go(); return {S, o}; }
