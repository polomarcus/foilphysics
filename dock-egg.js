/* 👻 Les secrets du large (Carve seulement), selon le côté où l'on part trop loin du ponton :
   tout droit : la brume tombe et un double en négatif glisse à côté, en miroir ; à droite : l'image bugue et un foil en gros pixels sort de l'eau ;
   à gauche : la police des dauphins. Chacun reste tant qu'on s'éloigne ; dès qu'on rentre, tout s'efface.
   Décor pur : aucun point, aucune collision, rien ne change à la physique, à la houle ni au tirage du défi. */
import * as THREE from 'three';

const TXT = {
  fr: {ghost: '👻 C\'ÉTAIT… TOI ?', prof: '👩‍🔬 La Prof : « Quelqu\'un d\'autre, là-bas ? Non. Personne. »',
    bug: 'UN F0#L S4UV▒GE APPARAÎT !', bugEnd: '🤫 TU N\'AS RIEN VU', bugProf: '👩‍🔬 La Prof : « Un bug ? Chez moi ? Imp0ss#ble. »',
    cop: ['Hep ! Police des dauphins 🐬', 'T\'as une autorisation pour être ici ?', 'Ici, c\'est deux nageoires minimum.', 'Demi-tour, ou je siffle !'], copEnd: '🐬 ALLEZ, CIRCULE !', copProf: '👩‍🔬 La Prof : « Une amende en sardines ? Paie, discute pas. »'},
  en: {ghost: '👻 WAS THAT… YOU?', prof: '👩‍🔬 The Prof: "Someone else out there? No. Nobody."',
    bug: 'A W#LD F0▒L APPEARS!', bugEnd: '🤫 YOU SAW NOTHING', bugProf: '👩‍🔬 The Prof: "A bug? In my sea? Imp0ss#ble."',
    cop: ['Oi! Dolphin police 🐬', 'Got a licence for that foil?', 'Two fins minimum out here.', 'Turn around, or I whistle!'], copEnd: '🐬 MOVE ALONG!', copProf: '👩‍🔬 The Prof: "A fine in sardines? Just pay it."'},
  es: {ghost: '👻 ¿ERAS… TÚ?', prof: '👩‍🔬 La Profe: «¿Alguien más allí? No. Nadie.»',
    bug: '¡APARECE UN F0#L S4LV▒JE!', bugEnd: '🤫 NO HAS VISTO NADA', bugProf: '👩‍🔬 La Profe: «¿Un bug? ¿Aquí? Imp0s#ble.»',
    cop: ['¡Eh! Policía de delfines 🐬', '¿Tienes permiso para estar aquí?', 'Aquí, mínimo dos aletas.', '¡Media vuelta o pito!'], copEnd: '🐬 ¡VENGA, CIRCULA!', copProf: '👩‍🔬 La Profe: «¿Una multa en sardinas? Paga y calla.»'},
  it: {ghost: '👻 ERI… TU?', prof: '👩‍🔬 La Prof: «Qualcun altro laggiù? No. Nessuno.»',
    bug: 'APPARE UN F0#L S3LV▒TICO!', bugEnd: '🤫 NON HAI VISTO NIENTE', bugProf: '👩‍🔬 La Prof: «Un bug? Da me? Imp0ss#bile.»',
    cop: ['Ehi! Polizia dei delfini 🐬', 'Ce l\'hai il permesso per stare qui?', 'Qui, minimo due pinne.', 'Torna indietro o fischio!'], copEnd: '🐬 CIRCOLARE!', copProf: '👩‍🔬 La Prof: «Una multa in sardine? Paga e zitto.»'},
  de: {ghost: '👻 WARST DAS… DU?', prof: '👩‍🔬 Die Prof: „Noch jemand da draußen? Nein. Niemand.“',
    bug: 'EIN W#LDES F0▒L ERSCHEINT!', bugEnd: '🤫 DU HAST NICHTS GESEHEN', bugProf: '👩‍🔬 Die Prof: „Ein Bug? Bei mir? Unm0gl#ch.“',
    cop: ['He! Delfinpolizei 🐬', 'Hast du eine Genehmigung?', 'Hier gilt: mindestens zwei Flossen.', 'Umdrehen, oder ich pfeife!'], copEnd: '🐬 WEITERFAHREN!', copProf: '👩‍🔬 Die Prof: „Bußgeld in Sardinen? Einfach zahlen.“'}
};
/* distances en m depuis le bout du ponton (la limite du jeu, la chute, reste à 240) : on = la brume tombe, back = recul qui l'arrête, dock = le ponton à l'envers sort de la brume */
const FAR = {on: 165, back: 8, dock: 198, end: 236, side: 0.6};   /* side : au-delà de cet angle (rad, environ 34°) par rapport à l'axe du ponton, on est parti à droite ou à gauche */
/* place du double (m) : écart de côté et avance sur le rider ; plus serré et plus loin sur un écran en hauteur, sinon il sort du cadre */
const WIDE = {min: 2.6, max: 5.2, ahead: 4, dock: 8}, TALL = {min: 1.5, max: 2.3, ahead: 7.5, dock: 2.5};

export function makeEgg({scene, cam, foil, rider, RID, piouz, makeHuman, tenue, seaVis, beep, popUp, toast, lang, dockEnd, makeDolphin}){
  const T = TXT[lang] || TXT.en;
  const p = {built: false, on: false, mode: 'ghost', t0: 0, k: 0, ref: 0, said: {}, fog: null, near: 0, a: 0, side: 1, sep: 5, out: 0, lx: 0, lz: 0, dock: false};
  /* M > S > R > F : miroir vertical dans l'axe du rider (S retourne gauche et droite) */
  const G = new THREE.Group(), M = new THREE.Group(), S = new THREE.Group(), R = new THREE.Group(), F = new THREE.Group(); let TW = null, src = null, mist = null;
  G.visible = M.visible = false; scene.add(G, M); M.add(S); S.scale.x = -1; S.add(R); R.add(F); F.rotation.order = 'YXZ';
  /* le double : le personnage de la partie, en couleurs inversées */
  const jumeau = () => ({...tenue(), top: '#e2ded4', leg: '#b3aba0', acc: '#e95331', skin: '#7fb4d6', shoe: '#19161a', hat: '#0e0c0a', hair: '#5c86c4', eye: '#f4f7ff', beard: 0.5, backTex: null});
  const build = () => { p.built = true; const dk = piouz.clone(); dk.position.set(0.9, 0, -0.7); const w = new THREE.Group(); w.add(dk); w.rotation.z = Math.PI; w.scale.set(-2, 2, 2); w.position.y = 1.2; G.add(w); G.userData.w = w;
    TW = makeHuman(jumeau()); TW.g.position.copy(RID.g.position);
    src = new THREE.Group(); src.position.copy(rider.position); src.add(TW.g); F.add(src);
    /* mur de brume autour de la caméra : ce qui est à plus de 42 m disparaît, le ciel reste pâle au-dessus */
    mist = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 60, 40, 1, true).translate(0, 22, 0), new THREE.ShaderMaterial({side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, uniforms: {k: {value: 0}, col: {value: new THREE.Color()}, t: {value: 0}},
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
      fragmentShader: `uniform float k, t; uniform vec3 col; varying vec3 vP; void main(){ float a = atan(vP.z, vP.x), w = 3.0*sin(a*5.0 + t*0.25) + 2.0*sin(a*11.0 - t*0.4);
        gl_FragColor = vec4(col, k*(0.35 + 0.62*(1.0 - smoothstep(6.0, 34.0, vP.y + w)))); }`}));
    mist.renderOrder = 5; mist.frustumCulled = false; scene.add(mist); };
  const whiteM = new THREE.MeshStandardMaterial({color: '#dfeaf2', roughness: 0.5, emissive: '#5b7f99', emissiveIntensity: 0.35}); let wing = null, parts = [];
  /* le foil du double : mêmes formes que le vrai (l'aile choisie), en clair */
  const dress = () => { const w = foil.children.filter(c => c.isMesh), key = w.map(c => c.geometry.id).join(); if(key === wing) return; wing = key; parts.forEach(c => F.remove(c)); parts = w.map(c => { const n = new THREE.Mesh(c.geometry, whiteM); n.position.copy(c.position); n.quaternion.copy(c.quaternion); n.scale.copy(c.scale); F.add(n); return n; }); };
  const fogBack = () => { if(p.fog !== null){ scene.fog.density = p.fog; p.fog = null; } if(mist) mist.visible = false; };

  /* ---------- 👾 à droite : l'image bugue sur les bords (le rider reste net), un foil en gros pixels suit le rider ---------- */
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PIX = ['.XXXXXXXXXXX.', 'XXXXXXXXXXX..', '......XX.....', '..X...XX.....', '......XX..X..', '......X......', '.....XXX.....', 'XXXXXXXXXXXXX', '.XX.XXXXX.XX.', '...X..X......', '......X...X..', '....XXXXX....'];
  let B = null, bricks = [], step = -1, post = null; const COL = ['#17121f', '#17121f', '#3d2a5c', '#ff3fa4', '#35e0ff', '#f4f1ff'].map(c => new THREE.Color(c)), M4 = new THREE.Matrix4();
  const rnd = (a, b) => { const v = Math.sin(a*127.1 + b*311.7)*43758.5453; return v - Math.floor(v); };
  const buildBug = () => { PIX.forEach((l, y) => [...l].forEach((c, x) => { if(c === 'X') bricks.push([x - 6, 11 - y]); }));
    B = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({fog: false}), bricks.length); B.frustumCulled = false; B.visible = false; scene.add(B); };
  const bugStep = n => bricks.forEach(([x, y], i) => { const row = rnd(y, n) > 0.78 ? Math.round((rnd(n, y) - 0.5)*5) : 0, off = rnd(i, n) > 0.95 ? 1.5 : 0;
    B.setMatrixAt(i, M4.makeTranslation((x + row)*0.2, y*0.2 + off*0.2, off*0.2)); B.setColorAt(i, COL[Math.floor(rnd(i, Math.floor(n/3) + 7)*COL.length)]); B.instanceMatrix.needsUpdate = B.instanceColor.needsUpdate = true; });
  const buildPost = (w, h) => { if(post) post.tex.dispose(); const tex = new THREE.FramebufferTexture(w, h); tex.minFilter = tex.magFilter = THREE.LinearFilter;
    if(!post){ const m = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, toneMapped: false, uniforms: {map: {value: null}, k: {value: 0}, n: {value: 0}, asp: {value: 1}},
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform float k, n, asp; varying vec2 vU; float H(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
        void main(){ vec2 c = (vU - vec2(0.5, 0.47))*vec2(asp, 1.0); float e = smoothstep(0.26, 0.6, length(c))*k; vec2 u = vU;
          float row = floor(vU.y*26.0), h = H(vec2(row, n)); if(h > 0.72) u.x += (H(vec2(n, row)) - 0.5)*0.16*e;
          vec2 g = vec2(floor(vU.x*12.0*asp), floor(vU.y*12.0)); bool tile = H(g + floor(n/2.0)*3.7) > 0.93 && e > 0.35;
          if(tile){ vec2 q = vec2(96.0*asp, 96.0); u = (floor((u + vec2(0.07, -0.05))*q) + 0.5)/q; } u = clamp(u, 0.001, 0.999);
          float s = 0.0015*k + 0.006*e; vec3 col = vec3(texture2D(map, u + vec2(s, 0.0)).r, texture2D(map, u).g, texture2D(map, u - vec2(s, 0.0)).b); if(tile) col = mix(col, col.brg*vec3(1.1, 0.8, 1.25), 0.85);
          gl_FragColor = vec4(col, 1.0); }`}); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; post = {m, s: new THREE.Scene(), c: new THREE.Camera(), v: new THREE.Vector2(), o: new THREE.Vector2()}; post.s.add(q); }
    post.tex = tex; post.w = w; post.h = h; post.m.uniforms.map.value = tex; post.m.uniforms.asp.value = w/h; };

  /* ---------- 🐬 à gauche : un dauphin en casquette, la tête hors de l'eau, et deux collègues ---------- */
  let D = null, bub = null; const V3 = new THREE.Vector3();
  const buildCop = () => { D = new THREE.Group(); D.visible = false; scene.add(D); const chief = makeDolphin(), mates = [makeDolphin(), makeDolphin()]; [chief, ...mates].forEach(m => { m.rotation.order = 'YXZ'; m.castShadow = false; D.add(m); }); chief.scale.setScalar(1.4);
    const dark = new THREE.MeshStandardMaterial({color: '#0b0d14', roughness: 0.15, metalness: 0.2}), navy = new THREE.MeshStandardMaterial({color: '#1d3f8f', roughness: 0.6}), gold = new THREE.MeshStandardMaterial({color: '#ffcf3f', roughness: 0.35, emissive: '#7a5200', emissiveIntensity: 0.4});
    const add = (par, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; }, hat = new THREE.Group(), gl2 = new THREE.Group(); chief.add(hat, gl2); hat.position.set(0, 0.215, -0.8); hat.rotation.x = -0.22; hat.scale.setScalar(1.25); gl2.position.set(0, 0.075, -1.02); gl2.scale.setScalar(1.3);
    add(hat, new THREE.CylinderGeometry(0.15, 0.13, 0.07, 20), navy, 0, 0, 0); add(hat, new THREE.CylinderGeometry(0.19, 0.16, 0.06, 20), navy, 0, 0.06, 0); add(hat, new THREE.SphereGeometry(0.035, 10, 8), gold, 0, 0.05, -0.17); const pk = add(hat, new THREE.CylinderGeometry(0.15, 0.15, 0.018, 20), dark, 0, -0.03, -0.09); pk.scale.z = 0.8;
    const lamp = add(hat, new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({color: '#3b82ff', fog: false}), 0, 0.12, 0);
    const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d', {willReadFrequently: true}), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(120,170,255,1)'); g.addColorStop(1, 'rgba(40,90,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); lamp.add(halo);
    [-1, 1].forEach(s => { const l = add(gl2, new THREE.SphereGeometry(0.062, 14, 10), dark, s*0.075, 0, 0); l.scale.set(1.05, 0.8, 0.75); }); add(gl2, new THREE.BoxGeometry(0.26, 0.024, 0.03), dark, 0, 0.035, -0.015);
    D.userData = {chief, mates, hat, glasses: gl2, halo};
    bub = document.createElement('div'); bub.className = 'eggbub'; bub.style.cssText = 'position:fixed;left:0;top:0;z-index:7;pointer-events:none;max-width:min(300px,42vw);padding:8px 14px;border-radius:16px;background:#fffdf7;color:#0b1222;border:3px solid #0b1222;font:800 clamp(.85rem,2.6vh,1.15rem)/1.25 system-ui,sans-serif;text-align:center;text-wrap:balance;opacity:0;transition:opacity .25s;will-change:transform'; document.body.appendChild(bub); };
  const bubOff = () => { if(bub){ bub.style.opacity = 0; } };
  const sides = () => { if(B) B.visible = false; if(D) D.visible = false; bubOff(); };
  const reset = () => { fogBack(); sides(); G.visible = M.visible = p.on = p.dock = false; p.said = {}; p.k = p.out = p.ref = 0; };
  const END = {ghost: ['ghost', 'prof', [660, 520, 390, 260, 180], 'sine'], bug: ['bugEnd', 'bugProf', [220, 880, 330, 660, 440], 'square'], cop: ['copEnd', 'copProf', [1400, 1900, 1400, 1900], 'sine']};

  const bugTick = (now, t) => { const n = Math.floor(t*(CALM ? 0.5 : 2.5)); B.visible = p.k > 0.2; p.n = n; if(n !== step){ step = n; bugStep(n); }
    const X = foil.position.x, Z = foil.position.z, ux = -Math.sin(p.a), uz = -Math.cos(p.a), tall = cam.aspect < 1, sd = (tall ? 1.8 : 4)*p.side, ah = tall ? 9 : 7;
    B.position.set(X + ux*ah - uz*sd, 0, Z + uz*ah + ux*sd); B.position.y = seaVis(B.position.x, B.position.z, t) - 2.4 + 2.7*Math.min(1, p.k*1.15); B.rotation.y = Math.atan2(cam.position.x - B.position.x, cam.position.z - B.position.z);
    if(p.on && now > p.near){ p.near = now + 800; beep(110*Math.pow(2, Math.floor(rnd(n, 3)*18)/12), 0.12, 'square', 0.05); } };
  const copTick = (now, t) => { const U = D.userData, X = foil.position.x, Z = foil.position.z, ux = -Math.sin(p.a), uz = -Math.cos(p.a), nx = -uz, nz = ux, tall = cam.aspect < 1, sd = (tall ? 1.6 : 2.9)*p.side, ah = tall ? 7.5 : 5, up = Math.min(1, p.k*1.2); D.visible = p.k > 0.05;
    const cx = X + ux*ah + nx*sd, cz = Z + uz*ah + nz*sd; U.chief.position.set(cx, seaVis(cx, cz, t) - 1.5 + 1.9*up + 0.06*Math.sin(t*3), cz); U.chief.rotation.set(0.36 + 0.06*Math.sin(t*2.3), Math.atan2(cx - cam.position.x, cz - cam.position.z) - 0.5*p.side + 0.1*Math.sin(t*0.9), 0.07*Math.sin(t*3.1));
    U.halo.scale.setScalar(0.5 + 0.35*Math.sin(t*4));   /* gyrophare : pulsation douce (0,6 par seconde), pas de flash */
    U.mates.forEach((m, i) => { const s = i ? 1 : -1, af = 9 + 2*i, sf = s*(tall ? 2.6 : 5.5), x = X + ux*af + nx*sf, z = Z + uz*af + nz*sf, w = t*2.6 + i*1.9; m.position.set(x, seaVis(x, z, t) + 0.22 + 0.5*Math.sin(w) - 1.6*(1 - up), z); m.rotation.set(0.55*Math.cos(w), p.a, 0); });
    [U.chief, ...U.mates].forEach((m, i) => { const u = m.material.userData.U; if(u) u.uSw.value.set(t*(i ? 6 : 9) + i, i ? 0.06 : 0.05, 0.05); });
    const li = Math.floor((now - p.t0 - 700)/2900); if(p.on && li >= 0){ const l = T.cop[Math.min(li, T.cop.length - 1)]; if(p.li !== li){ p.li = li; if(li < T.cop.length){ bub.textContent = l; [1500, 2100, 1700].forEach((f, i) => setTimeout(() => beep(f, 0.09, 'sine', 0.06), i*90)); } }
      V3.set(0, 0.5, -0.85).applyMatrix4(U.chief.matrixWorld).project(cam); const w = bub.offsetWidth, h = bub.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, (V3.x + 1)/2*innerWidth - w/2)), y = Math.max(innerHeight*0.2, (1 - V3.y)/2*innerHeight - h - 16);
      bub.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; bub.style.opacity = V3.z < 1 && li < T.cop.length + 1 ? 1 : 0; } else bubOff(); };


  let last = null;
  return {
    state: () => ({on: p.on, mode: p.mode, k: p.k, bug: !!B && B.visible, cop: !!D && D.visible, bub: bub && +bub.style.opacity ? bub.textContent : '', twin: M.visible, pareil: !!TW && TW.skin.geometry === RID.skin.geometry, dock: G.visible, sep: p.sep, said: Object.keys(p.said)}), FAR,
    /* après le rendu de la scène : seulement pendant le bug (recopie de l'image, coût nul le reste du temps) */
    after(gl){ if(p.mode !== 'bug' || p.k < 0.02) return; const v = post ? post.v : new THREE.Vector2(); gl.getDrawingBufferSize(v); if(!post || post.w !== v.x || post.h !== v.y) buildPost(v.x, v.y);
      gl.setRenderTarget(null); gl.copyFramebufferToTexture(post.o, post.tex); post.m.uniforms.k.value = p.k; post.m.uniforms.n.value = (p.n || 0) % 997; const a = gl.autoClear; gl.autoClear = false; gl.render(post.s, post.c); gl.autoClear = a; },
    tick(test, now, t, dt){
      if(!test || test.done || !test.surf){ if(last) reset(); last = null; return; } if(test !== last){ reset(); last = test; }
      const fly = !test.swim && !test.takeoff && !test.crashA && rider.visible, far = Math.hypot(test.x, test.z - dockEnd);
      /* ref : le plus loin atteint pendant la brume, le plus près sinon ; on compare à lui, pas au cap, pour que les carves ne la coupent pas */
      if(p.on){ p.ref = Math.max(p.ref, far);
        if(!fly || far < p.ref - FAR.back){ p.on = false; p.ref = far;
          if(fly && !p.said[p.mode]){ p.said[p.mode] = true; const [e, pr, notes, wave] = END[p.mode]; popUp(T[e]); notes.forEach((f, i) => setTimeout(() => beep(f, 0.16, wave, wave === 'square' ? 0.05 : 0.1), i*110)); setTimeout(() => { if(last === test && !test.done) toast(T[pr]); }, 1900); } } }
      else { p.ref = Math.min(p.ref, far);
        if(fly && far > FAR.on && far > p.ref + FAR.back){ const an = Math.atan2(test.x, dockEnd - test.z), fresh = p.k < 0.25; p.on = true; p.ref = far;
          /* le côté se choisit au départ du secret, puis ne change plus tant qu'il est là */
          if(fresh){ const m = an > FAR.side ? 'bug' : an < -FAR.side ? 'cop' : 'ghost'; if(m !== p.mode){ fogBack(); sides(); G.visible = M.visible = false; p.mode = m; p.k = 0; } p.t0 = now; p.li = -1; p.near = 0;
            if(m === 'bug'){ if(!B) buildBug(); if(!p.said.bugIn){ p.said.bugIn = true; popUp(T.bug); } } else if(m === 'cop'){ if(!D) buildCop(); } else if(!p.built) build(); else TW.tenue(jumeau()); }
          if(fresh){ p.a = test.h; p.side = -p.side; p.sep = 4; p.out = 0; p.dock = false; p.lx = foil.position.x; p.lz = foil.position.z; } } }
      p.k += ((p.on ? 1 : 0) - p.k)*(1 - Math.exp(-dt*(p.on ? 1.3 : 1.1)));
      if(!p.on && p.k < 0.01){ p.k = 0; if(p.fog !== null) fogBack(); sides(); G.visible = M.visible = false; return; }
      if(p.mode !== 'ghost'){ if(p.on) p.a += Math.atan2(Math.sin(test.h - p.a), Math.cos(test.h - p.a))*(1 - Math.exp(-dt*0.8)); if(p.mode === 'bug') bugTick(now, t); else copTick(now, t); return; }
      if(p.fog === null) p.fog = scene.fog.density; scene.fog.density = p.fog + (0.017 - Math.min(0.017, p.fog))*p.k;
      const u = mist.material.uniforms; mist.visible = true; mist.position.set(cam.position.x, 0, cam.position.z); u.k.value = p.k; u.t.value = t; u.col.value.set('#c3d0d9').lerp(scene.fog.color, 0.35).convertLinearToSRGB();
      /* axe du miroir : suit doucement le cap du rider tant qu'on s'éloigne, puis reste vers le large */
      if(p.on) p.a += Math.atan2(Math.sin(test.h - p.a), Math.cos(test.h - p.a))*(1 - Math.exp(-dt*0.8));
      const SEP = cam.aspect < 1 ? TALL : WIDE, ux = -Math.sin(p.a), uz = -Math.cos(p.a), nx = -uz*p.side, nz = ux*p.side, X = foil.position.x, Z = foil.position.z;
      if(p.on) p.sep = Math.max(SEP.min, Math.min(SEP.max, p.sep - 2*((X - p.lx)*nx + (Z - p.lz)*nz))); p.lx = X; p.lz = Z;
      /* ponton à l'envers, droit devant, de l'autre côté du double */
      if(p.on && !p.dock && far > FAR.dock){ p.dock = true; const d = FAR.end - far; G.position.set(X + ux*d - nx*SEP.dock, 0, Z + uz*d - nz*SEP.dock); G.rotation.y = p.a + Math.PI/2; }
      G.visible = p.dock && p.k > 0.15; if(G.visible){ G.position.y = 0.5 + seaVis(G.position.x, G.position.z, t)*0.4 + 0.12*Math.sin(t*0.9) - (p.on ? 0 : 4.5*(1 - p.k)); G.userData.w.rotation.y = 0.05*Math.sin(t*0.5); }
      M.visible = p.k > 0.25 && (p.on || M.visible) && (fly || p.out > 0);
      if(M.visible){ dress();
        if(p.on){ M.position.set(X + nx*p.sep + ux*SEP.ahead, 0, Z + nz*p.sep + uz*SEP.ahead); M.rotation.y = p.a; R.rotation.y = -p.a; F.rotation.copy(foil.rotation); F.position.y = foil.position.y - seaVis(X, Z, t); }
        else { p.out += dt; M.position.x += ux*9*dt; M.position.z += uz*9*dt; }   /* on rentre : lui continue tout droit */
        M.position.y = seaVis(M.position.x, M.position.z, t);
        for(const k in RID.p){ if(TW.p[k]) TW.p[k].copy(RID.p[k]); else TW.p[k] = RID.p[k].clone(); } TW.apply();
        if(p.on && now > p.near){ p.near = now + 900; beep(150 + 90*p.k, 0.5, 'sine', 0.07); } }
    }
  };
}
