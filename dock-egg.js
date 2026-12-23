/* 👻 Le secret du large (Carve seulement) : loin du ponton, la brume tombe et un double en négatif glisse à côté, en miroir.
   Il reste tant qu'on s'éloigne ; dès qu'on rentre, il continue seul vers le large et tout s'efface.
   Décor pur : aucun point, aucune collision, rien ne change à la physique, à la houle ni au tirage du défi. */
import * as THREE from 'three';

const TXT = {
  fr: {ghost: '👻 C\'ÉTAIT… TOI ?', prof: '🧑‍🔬 Le Prof : « Quelqu\'un d\'autre, là-bas ? Non. Personne. »'},
  en: {ghost: '👻 WAS THAT… YOU?', prof: '🧑‍🔬 The Prof: "Someone else out there? No. Nobody."'},
  es: {ghost: '👻 ¿ERAS… TÚ?', prof: '🧑‍🔬 El Profe: «¿Alguien más allí? No. Nadie.»'},
  it: {ghost: '👻 ERI… TU?', prof: '🧑‍🔬 Il Prof: «Qualcun altro laggiù? No. Nessuno.»'},
  de: {ghost: '👻 WARST DAS… DU?', prof: '🧑‍🔬 Der Prof: „Noch jemand da draußen? Nein. Niemand.“'}
};
/* distances en m depuis le bout du ponton (la limite du jeu, la chute, reste à 240) : on = la brume tombe, back = recul qui l'arrête, dock = le ponton à l'envers sort de la brume */
const FAR = {on: 165, back: 8, dock: 198, end: 236};
/* place du double (m) : écart de côté et avance sur le rider ; plus serré et plus loin sur un écran en hauteur, sinon il sort du cadre */
const WIDE = {min: 2.6, max: 5.2, ahead: 4, dock: 8}, TALL = {min: 1.5, max: 2.3, ahead: 7.5, dock: 2.5};

export function makeEgg({scene, cam, foil, rider, RID, piouz, makeHuman, seaVis, beep, popUp, toast, lang, dockEnd}){
  const T = TXT[lang] || TXT.en;
  const p = {built: false, on: false, k: 0, ref: 0, said: false, fog: null, near: 0, a: 0, side: 1, sep: 5, out: 0, lx: 0, lz: 0, dock: false};
  /* M > S > R > F : miroir vertical dans l'axe du rider (S retourne gauche et droite) */
  const G = new THREE.Group(), M = new THREE.Group(), S = new THREE.Group(), R = new THREE.Group(), F = new THREE.Group(); let TW = null, src = null, mist = null;
  G.visible = M.visible = false; scene.add(G, M); M.add(S); S.scale.x = -1; S.add(R); R.add(F); F.rotation.order = 'YXZ';
  const build = () => { p.built = true; const dk = piouz.clone(); dk.position.set(0.9, 0, -0.7); const w = new THREE.Group(); w.add(dk); w.rotation.z = Math.PI; w.scale.set(-2, 2, 2); w.position.y = 1.2; G.add(w); G.userData.w = w;
    TW = makeHuman({top: '#e2ded4', leg: '#b3aba0', acc: '#e95331', skin: '#7fb4d6', shoe: '#19161a', hat: '#0e0c0a', hair: '#5c86c4', eye: '#f4f7ff', beard: 0.5, mane: true, helmet: true, back: 0.4, backTex: null}); TW.g.position.copy(RID.g.position);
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
  const reset = () => { fogBack(); G.visible = M.visible = p.on = p.said = p.dock = false; p.k = p.out = p.ref = 0; };

  let last = null;
  return {
    state: () => ({on: p.on, k: p.k, twin: M.visible, dock: G.visible, sep: p.sep, said: p.said}), FAR,
    tick(test, now, t, dt){
      if(!test || test.done || !test.surf){ if(last) reset(); last = null; return; } if(test !== last){ reset(); last = test; }
      const fly = !test.swim && !test.takeoff && !test.crashA && rider.visible, far = Math.hypot(test.x, test.z - dockEnd);
      /* ref : le plus loin atteint pendant la brume, le plus près sinon ; on compare à lui, pas au cap, pour que les carves ne la coupent pas */
      if(p.on){ p.ref = Math.max(p.ref, far);
        if(!fly || far < p.ref - FAR.back){ p.on = false; p.ref = far;
          if(fly && !p.said){ p.said = true; popUp(T.ghost); [660, 520, 390, 260, 180].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'sine', 0.1), i*110)); setTimeout(() => { if(last === test && !test.done) toast(T.prof); }, 1900); } } }
      else { p.ref = Math.min(p.ref, far);
        if(fly && far > FAR.on && far > p.ref + FAR.back){ if(!p.built) build(); p.on = true; p.ref = far;
          if(p.k < 0.25){ p.a = test.h; p.side = -p.side; p.sep = 4; p.out = 0; p.dock = false; p.lx = foil.position.x; p.lz = foil.position.z; } } }
      p.k += ((p.on ? 1 : 0) - p.k)*(1 - Math.exp(-dt*(p.on ? 1.3 : 1.1)));
      if(!p.on && p.k < 0.01){ p.k = 0; if(p.fog !== null) fogBack(); G.visible = M.visible = false; return; }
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
