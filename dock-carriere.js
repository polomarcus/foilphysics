/* 🏁 Le Dock : mode carrière et foil d'or de la Prof Foil (demandes de Paul, 01 et 02/01/2027).
   On choisit une marque et on finit tous les lieux avec elle. Un lieu est fini quand 80 % de ses objectifs sont réussis avec les ailes de cette marque, et qu'on y a joué une vraie partie. Chaque lieu fini ouvre le suivant, dans l'ordre de CARTES.
   Tout vit dans le navigateur. « dock-car » : la marque choisie (sa clé dans ailes.js). Poche « dock-e » : car = lieux finis, « marque-lieu » (tak-car), gar = récompenses gagnées. On n'y retire jamais rien : gagné, c'est gagné, et chaque marque garde sa progression.
   Chargé au garage, peu après l'arrivée. Textes : T.car dans dock-i18n.js. */

/* la règle, à un seul endroit. Le texte « 8 objectifs sur 10 » (T.car.et.or, 5 langues) doit dire pareil */
export const SEUIL = 0.8;
/* les étapes : une ligne chacune. compte : où on en est, [fait, total], à partir de la liste des lieux ; l'étape est gagnée quand fait = total · gain : ce qui entre au garage · ico : son image · textes : T.car.et[id] = [nom, ce qu'il faut faire, une fois gagné, titre de la fête] */
export const ETAPES = [
  {id: 'or', compte: L => [L.filter(l => l.fini).length, L.length], gain: 'or', ico: '👑'}];

/* lieux : [{k, ids: objectifs du lieu (vide : pas encore connus, le lieu ne peut pas être fini), faits: ceux réussis avec la marque, joue: vraie partie jouée avec elle}] ; poche : {car, gar} ; marque : sa clé. Rend l'état de chaque lieu et de chaque étape, et ce qui vient d'être gagné.
   ouvert : tous les lieux d'avant sont finis (ou celui-ci l'est déjà : rien de réussi ne se referme) · attend : le lieu à finir pour l'ouvrir · suite : le lieu à jouer maintenant */
export function bilan(lieux, poche, marque, etapes = ETAPES){
  const L = lieux.map(x => { const t = x.ids.length, n = x.faits.length, but = Math.ceil(SEUIL*t - 1e-9), deja = poche.car.includes(marque + '-' + x.k); return {...x, t, n, but, reste: Math.max(0, but - n), fini: deja || (t > 0 && n >= but && x.joue), neuf: false, deja}; });
  let attend = ''; L.forEach(x => { x.neuf = x.fini && !x.deja; x.ouvert = x.fini || !attend; x.attend = attend; if(!x.fini) attend = x.nom; });
  const E = etapes.map(e => { const [n, t] = e.compte(L), deja = poche.gar.includes(e.gain), ok = deja || (t > 0 && n >= t); return {...e, n, t, ok, neuf: ok && !deja}; });
  const plus = (a, b) => [...new Set([...a, ...b])];
  return {lieux: L, etapes: E, finis: L.filter(x => x.fini).length, suite: L.find(x => x.ouvert && !x.fini), /* ce spot vient de s'ouvrir : un de ceux d'avant vient d'être fini */ ouvre: L.slice(0, L.findIndex(x => !x.fini)).some(x => x.neuf), neuf: L.some(x => x.neuf) || E.some(e => e.neuf),
    poche: {...poche, car: plus(poche.car, L.filter(x => x.fini).map(x => marque + '-' + x.k)), gar: plus(poche.gar, E.filter(e => e.ok).map(e => e.gain))}}; }

const CSS = `
  .carriere{position:fixed; inset:0; z-index:60; display:flex; align-items:center; justify-content:center; background:rgba(6,14,34,.72); backdrop-filter:blur(3px); padding:calc(8px + var(--enc-t, env(safe-area-inset-top))) calc(8px + var(--enc-r, env(safe-area-inset-right))) calc(8px + var(--enc-b, env(safe-area-inset-bottom))) calc(8px + var(--enc-l, env(safe-area-inset-left))); color:#fff; font-family:'Instrument Sans', system-ui, sans-serif;}
  .carw{position:relative; box-sizing:border-box; display:flex; flex-direction:column; width:min(960px, 100%); max-height:100%; background:#071a44; border:1px solid rgba(255,255,255,.18); border-radius:20px; overflow:hidden; box-shadow:0 18px 60px rgba(3,18,63,.5);}
  .cart{display:flex; align-items:center; gap:10px; padding:12px 10px 8px 18px;} .cart b{flex:1; font-size:1.3rem; line-height:1.2; font-weight:900; outline:none; text-wrap:balance;} .carriere .carx{flex:none; width:44px; height:44px; border:0; border-radius:50%; background:rgba(255,255,255,.12); color:#fff; font-size:1.1rem; cursor:pointer;}
  .carl{flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; margin:0; padding:2px 14px 12px; list-style:none; display:grid; grid-template-columns:1fr 1fr; gap:10px;}
  .carl li{position:relative; display:flex; align-items:center; gap:12px; padding:8px; border-radius:14px; background:rgba(255,255,255,.07);} .carl li.fini{box-shadow:inset 0 0 0 1.5px rgba(255,213,74,.6);}
  .carp{position:relative; flex:none; width:112px; height:62px;} .carp img{width:100%; height:100%; object-fit:cover; border-radius:9px; display:block; background:#1b3a5c;} .fini .carp img{filter:saturate(.75) brightness(.75);}
  .carp i{position:absolute; left:50%; top:50%; transform:translate(-50%, -50%) rotate(-11deg); padding:2px 9px; border:2.5px solid #ffd54a; border-radius:7px; color:#ffd54a; background:rgba(7,20,48,.62); font:900 1rem/1.2 'Instrument Sans', system-ui, sans-serif; letter-spacing:.06em; text-transform:uppercase; white-space:nowrap;}
  .neuf .carp i{animation:cartampon .5s .35s cubic-bezier(.2,1.5,.4,1) backwards;} @keyframes cartampon{0%{opacity:0; transform:translate(-50%, -50%) rotate(-11deg) scale(3.2);}} @media (prefers-reduced-motion:reduce){ .neuf .carp i{animation:none;} }
  .cari{flex:1; min-width:0;} .cari b{display:block; font-size:1.02rem; line-height:1.2; overflow-wrap:anywhere;} .cari span:not(.carb){display:block; margin-top:5px; font-size:.94rem; line-height:1.25; color:#dbe7f5;} .cari span em{font-style:normal; color:#ffc3a6;}
  .carb{position:relative; display:block; height:8px; margin-top:6px; border-radius:8px; background:rgba(255,255,255,.18);} .carb i{position:absolute; left:0; top:0; bottom:0; border-radius:8px; background:#ff7a45;} .fini .carb i{background:#ffd54a;}
  .carriere .carg{flex:none; min-width:56px; min-height:44px; padding:0 14px; border:0; border-radius:12px; background:rgba(255,255,255,.14); color:#fff; font:800 .9rem/1.15 'Instrument Sans', system-ui, sans-serif; cursor:pointer;} .carriere .carg:hover{background:rgba(255,255,255,.26);}
  .cars{flex:none; display:flex; align-items:center; gap:14px; padding:10px 14px 12px 18px; border-top:1px solid rgba(255,213,74,.45); background:linear-gradient(90deg, rgba(242,185,15,.24), rgba(242,185,15,.07));} .cars svg{flex:none; width:84px; height:52px;} .cars:not(.ok) svg{opacity:.55;}
  .cars div{flex:1; min-width:0;} .cars b{display:block; font-size:1.05rem; line-height:1.2; color:#ffe08a;} .cars span{display:block; margin-top:3px; font-size:.88rem; line-height:1.3; color:#e6edf8; text-wrap:pretty;}
  .carriere .caro{flex:none; min-height:46px; padding:0 20px; border:0; border-radius:14px; background:#ffd54a; color:#1a1300; font:900 1rem/1.15 'Instrument Sans', system-ui, sans-serif; cursor:pointer;} .carn{flex:none; font-size:1.25rem; font-weight:900; color:#ffe08a; white-space:nowrap;}
  .carl li.clos .carp img{filter:grayscale(1) brightness(.5);} .carl li.clos{background:rgba(255,255,255,.035);} .clos .cari b{color:#c3cfe0;} .clos .cari span:not(.carb){color:#a9b8cf;} .carriere .clos .carg{background:rgba(255,255,255,.06); cursor:default;} .carriere .carsuiv .carg{background:#ffd54a; color:#1a1300;} .carriere .carsuiv .carg:hover{background:#ffe58a;}
  .carriere .carch{flex:none; min-height:44px; padding:0 14px; border:1.5px solid rgba(255,255,255,.35); border-radius:12px; background:none; color:#fff; font:700 .9rem/1.15 'Instrument Sans', system-ui, sans-serif; cursor:pointer;}
  .cartx{margin:0; padding:0 18px 10px; font-size:.94rem; line-height:1.35; color:#dbe7f5;} .carm{flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y; padding:4px 14px 14px; display:grid; grid-template-columns:repeat(4, 1fr); gap:10px;}
  .carriere .carm button{display:flex; align-items:center; gap:9px; min-width:0; min-height:50px; padding:5px 10px; border:2px solid transparent; border-radius:13px; background:rgba(255,255,255,.07); color:#fff; font:700 .95rem/1.15 'Instrument Sans', system-ui, sans-serif; text-align:left; cursor:pointer;} .carriere .carm button:hover{background:rgba(255,255,255,.15);} .carriere .carm button.on{border-color:#ffd54a;}
  .carm i{flex:none; display:grid; place-items:center; width:32px; height:32px; border-radius:50%; font:900 .8rem/1 'Instrument Sans', system-ui, sans-serif;} .carm span{flex:1; min-width:0;} .carm em{flex:none; font-style:normal; font-weight:800; font-size:.88rem; color:#ffe08a;}
  .carl .carsv{grid-column:1/-1; padding:0; background:none;} .carriere .carsv button{width:100%; min-height:44px; padding:0 12px; border:1.5px dashed rgba(255,255,255,.35); border-radius:12px; background:none; color:#fff; font:700 .9rem/1.2 'Instrument Sans', system-ui, sans-serif; cursor:pointer;}
  .carriere button:focus-visible{outline:3px solid #7dd3fc; outline-offset:2px;}
  .carc{position:absolute; inset:0; overflow:hidden; pointer-events:none;} .carc i{position:absolute; top:-16px; width:9px; height:14px; border-radius:2px; animation:cartombe linear forwards;} @keyframes cartombe{100%{transform:translate(var(--x), 110vh) rotate(var(--r)); opacity:.9;}}
  @media (max-width:760px){ .carl{grid-template-columns:1fr; gap:7px;} .carm{grid-template-columns:repeat(3, 1fr); gap:7px;} }
  @media (max-height:500px){ .cartx{padding:0 14px 7px; font-size:.86rem; line-height:1.3;} .carm{padding:0 10px 9px;} .carriere .carm button{min-height:46px; padding:3px 8px; gap:7px; font-size:.88rem;} .carm i{width:28px; height:28px; font-size:.8rem;} .cart{padding:4px 6px 4px 14px;} .cart b{font-size:1.08rem;} .carl{padding:0 10px 8px; gap:6px;} .carl li{padding:5px 6px; gap:10px;} .carp{width:84px; height:46px;} .carp i{font-size:.66rem; padding:1px 5px; border-width:2px;} .cari b{font-size:.94rem;} .cari span:not(.carb){font-size:.86rem; margin-top:3px;} .carb{height:6px; margin-top:4px;}
    .cars{padding:6px 10px 7px 14px; gap:10px;} .cars svg{width:60px; height:37px;} .cars b{font-size:.94rem;} .cars span{font-size:.84rem; line-height:1.25; margin-top:1px;} .carn{font-size:1.1rem;} }`;
/* le foil d'or en petit : planche, mât, aile */
const FOIL = '<svg viewBox="0 0 84 52" aria-hidden="true"><defs><linearGradient id="carorg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="#f2b90f"/><stop offset="1" stop-color="#a86a05"/></linearGradient></defs><g fill="url(#carorg)"><rect x="14" y="4" width="56" height="7" rx="3.5"/><path d="M39 10h7l-1 31h-5z"/><path d="M4 45C18 36 66 36 80 45C64 42.500 20 42.500 4 45z"/></g></svg>';

/* H : ce que le jeu prête au module (voir carLoad dans dock.html) */
export function makeCarriere(H){
  const {T, OR} = H, C = T.car, $ = id => document.getElementById(id), fill = H.fill;
  { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; if(tag === 'button') e.type = 'button'; return e; };
  let fen = null, vu = '';

  /* calcule, garde ce qui vient d'être gagné, et rend le bilan */
  const fait = () => bilan(H.lieux(), H.poche(), H.marque().k), compte = () => { const b = fait(); if(b.neuf) H.pose(b.poche); return b; };

  function ligne(x, suite){ const li = el('li', (x.fini ? 'fini' : !x.ouvert ? 'clos' : x === suite ? 'carsuiv' : '') + (x.neuf ? ' neuf' : '')), ph = el('span', 'carp'), im = el('img'), info = el('div', 'cari'), bar = el('span', 'carb'), plein = el('i'), go = el('button', 'carg', x.ouvert ? C.aller : '🔒');
    li.dataset.k = x.k; im.alt = ''; im.width = 460; im.height = 200; im.decoding = 'async'; im.src = H.photo(x.k); ph.append(im); if(x.fini) ph.append(el('i', '', C.fini));
    plein.style.width = (x.fini ? 100 : 100*Math.min(1, x.n/(x.but || 1))) + '%'; bar.append(plein);
    /* le but, pas le total : « 20 sur 29 » */ const txt = el('span', '', x.fini ? '' : !x.ouvert ? fill(C.verrou, {l: x.attend}) : !x.but ? C.voir : fill(C.sur, {n: Math.min(x.n, x.but), t: x.but})); if(!x.fini && x.ouvert && !x.reste && x.but) txt.append(' · ', el('em', '', C.joue));
    info.append(el('b', '', x.nom), bar); if(txt.textContent) info.append(txt);
    if(x.ouvert){ go.setAttribute('aria-label', C.aller + ' : ' + x.nom); go.onclick = () => { ferme(); H.gc('carriere/va-' + x.k); H.aller(x.l); }; } else { go.disabled = true; go.setAttribute('aria-label', x.nom + ' : ' + txt.textContent); }
    li.append(ph, info, go); return li; }

  /* 💾 pas encore de compte : une ligne discrète en bas de la liste. Le bouton « svb » du menu n'existe que si le compte existe sur le site */
  function rappel(){ const s = $('svb'); let c = ''; try{ c = localStorage.getItem('dock-save'); }catch(e){} if(!s || c || !T.svCar) return []; const li = el('li', 'carsv'), b = el('button', '', T.svCar); b.onclick = () => { ferme(); s.click(); }; li.append(b); return [li]; }
  const etat = b => JSON.stringify([H.marque().k, b.lieux.map(x => [x.k, x.n, x.fini])]);

  function etape(e){ const [nom, but, note] = C.et[e.id], d = el('div', 'cars' + (e.ok ? ' ok' : '')), t = el('div'); d.dataset.e = e.id; d.innerHTML = FOIL;
    t.append(el('b', '', (e.ok ? e.ico : '🔒') + ' ' + nom), el('span', '', e.ok ? note : but)); d.append(t);
    if(e.ok && e.gain === 'or'){ const go = el('button', 'caro', C.voler); go.id = 'carvol'; go.onclick = () => { ferme(); H.carve(); oui(); }; d.append(go); }
    else { const n = el('span', 'carn', e.n + '/' + e.t); n.setAttribute('role', 'img'); n.setAttribute('aria-label', fill(C.lieux, {n: e.n, t: e.t})); d.append(n); }
    return d; }

  function fete(w){ if(H.calme) return; const c = el('div', 'carc'), K = ['#ffd54a', '#ff7a45', '#7dd3fc', '#fff', '#f472b6'];
    for(let i = 0; i < 46; i++){ const p = el('i'); p.style.cssText = 'left:' + (100*Math.random()).toFixed(1) + '%; background:' + K[i % 5] + '; --x:' + (160*Math.random() - 80).toFixed(0) + 'px; --r:' + (900*Math.random() - 450).toFixed(0) + 'deg; animation-duration:' + (2.2 + 2*Math.random()).toFixed(2) + 's; animation-delay:' + (0.9*Math.random()).toFixed(2) + 's'; c.append(p); }
    w.append(c); setTimeout(() => c.remove(), 5600); }

  /* touches : le garage derrière ne doit pas les recevoir (les flèches y changent d'aile) */
  const touche = e => { if(!fen) return; if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); ferme(); return; }
    if(e.key === 'Tab'){ const F = [...fen.querySelectorAll('button:not(:disabled)')], i = F.indexOf(document.activeElement); e.preventDefault(); F[i < 0 && e.shiftKey ? F.length - 1 : (i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); return; } e.stopPropagation(); };
  function ferme(){ if(!fen) return; fen.remove(); fen = null; removeEventListener('keydown', touche, true); H.maj(); if(ferme.de && ferme.de.isConnected) ferme.de.focus({preventScroll: true}); }

  /* la fenêtre : titre, croix, puis ce qu'on y met. Rend son cadre */
  function cadre(titre, plus){ ferme(); ferme.de = document.activeElement; fen = el('div', 'carriere'); fen.id = 'car'; const w = el('div', 'carw'), h = el('div', 'cart'), t = el('b', '', titre), x = el('button', 'carx', '✕');
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'cartt'); t.id = 'cartt'; t.tabIndex = -1; x.id = 'carx'; x.setAttribute('aria-label', C.ferme); x.onclick = ferme; fen.onclick = e => { if(e.target === fen) ferme(); };
    h.append(t, ...plus, x); w.append(h); fen.append(w); document.body.append(fen); addEventListener('keydown', touche, true); H.maj(); t.focus({preventScroll: true}); return w; }

  /* choisir sa marque. Chacune garde sa progression : on montre celles où il y a déjà un lieu fini */
  function marques(){ vu = ''; const w = cadre('🏁 ' + C.choix, []), g = el('div', 'carm'), ici = H.marque().k, P = H.poche();
    for(const m of H.marques()){ const b = el('button', m.k === ici ? 'on' : ''), i = el('i', '', m.i), n = bilan(H.lieux(m.k), P, m.k).finis; b.dataset.m = m.k; i.style.background = m.c; i.style.color = m.e; b.append(i, el('span', '', m.n)); if(n) b.append(el('em', '', n + '/' + H.lieux(m.k).length)); if(m.k === ici) b.setAttribute('aria-current', 'true');
      b.onclick = () => { H.choisir(m.k); H.gc('carriere/marque-' + m.k); ouvrir(); }; g.append(b); }
    w.append(el('p', 'cartx', C.choix2), g); const on = g.querySelector('.on'); if(on) on.scrollIntoView({block: 'nearest'}); H.gc('carriere/marques'); }

  function ouvrir(){ if(!H.marque().k) return marques(); const b = compte(), or = b.etapes.find(e => e.neuf), neufs = b.lieux.filter(x => x.neuf).map(x => x.nom), tout = b.neuf && b.finis === b.lieux.length, M = {m: H.marque().n}, ch = el('button', 'carch', C.changer); ch.id = 'carch'; ch.title = C.choix; ch.onclick = marques;
    const w = cadre(or ? or.ico + ' ' + C.et[or.id][3] : tout ? '👑 ' + fill(C.tout, M) : neufs.length ? '🏁 ' + (neufs.length > 2 ? fill(C.lieux, {n: b.finis, t: b.lieux.length}) : fill(neufs.length > 1 ? C.neufs : C.neuf, {l: neufs.join(', ')})) + (b.suite && b.ouvre ? '. ' + fill(C.ouvert, {l: b.suite.nom}) : '') : '🏁 ' + fill(C.avec, M), b.neuf ? [] : [ch]), l = el('ul', 'carl');
    /* pas pendant une fête : la redessiner l'effacerait, et elle n'a lieu qu'une fois */ vu = b.neuf ? '' : etat(b); l.append(...b.lieux.map(x => ligne(x, b.suite)), ...rappel()); w.append(l, ...b.etapes.map(e => etape(e)));
    const n = l.querySelector('.neuf') || l.querySelector('.carsuiv'); if(n) n.scrollIntoView({block: b.neuf ? 'start' : 'nearest'});
    if(b.neuf) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => H.beep(f, i === 3 ? 0.3 : 0.1, 'triangle', 0.13), 350 + 110*i));
    if(or || tout) fete(w); H.gc(or ? 'carriere/or' : neufs.length ? 'carriere/lieu' : 'carriere/ouvre'); }

  /* carte de fin d'une partie jouée avec la marque k au lieu l. Rien si le spot n'est pas réussi. En carrière, le prochain est celui qui vient de s'ouvrir ; en partie libre, le suivant de la liste pas encore réussi avec cette marque. Dernier spot de la carrière : le bouton ramène au garage, où la page fête le foil d'or.
     On range ce qui est gagné avant de partir, sinon la page s'ouvrirait au garage par-dessus le prochain spot */
  function fin(k, l, car, neuves){ const moi = k === H.marque().k, b = bilan(H.lieux(k), H.poche(), k), i = b.lieux.findIndex(x => x.l === l), x = b.lieux[i]; if(!x || !x.fini) return null;
    /* réussi à l'instant : pas encore rangé, ou pour une autre marque, il ne l'était pas sans les objectifs de cette partie */ const titre = (moi ? x.neuf : x.faits.filter(f => !neuves.includes(f)).length < x.but) ? C.reussi : C.deja, or = moi && b.etapes.find(e => e.neuf), s = car ? b.suite : [...b.lieux.slice(i + 1), ...b.lieux.slice(0, i)].find(y => !y.fini);
    if(or) return {titre, dit: fill(C.tout, {m: H.marque().n}), nom: or.ico + ' ' + C.et[or.id][3], va: H.rentre}; if(!s) return {titre};
    return {titre, dit: C.prochain, nom: s.nom, photo: H.photo(s.k), va: () => { if(moi) compte(); H.rentre(); H.gc('carriere/suite-' + s.k); (car ? H.aller : H.libre)(s.l); }}; }

  /* retour au garage après une partie : la page s'ouvre seulement s'il y a du nouveau, et jamais par-dessus une autre fenêtre ni pendant une partie */
  function retour(){ clearTimeout(retour.h); if(H.test() || fen || !H.marque().k || !fait().neuf) return;
    if(!H.garage() || [...document.querySelectorAll('[aria-modal="true"], #spick, #dlg:not(.hide)')].some(e => e.offsetParent || e.getClientRects().length)){ retour.h = setTimeout(retour, 1000); return; } ouvrir(); }

  /* la progression d'un autre appareil vient d'arriver pendant que la page est ouverte */
  addEventListener('dock-relu', () => { H.maj(); if(fen && vu && !H.test() && etat(fait()) !== vu) ouvrir(); });

  /* ---------- 👑 le foil d'or au garage ---------- */
  /* la peinture des vraies planches devient dorée : chaque couleur sombre passe à l'or, les lettres claires restent */
  const P = ['board', 'mast', 'wing'], M = [...P, 'hard', 'stab'];
  function dore(){ for(const k of P){ const m = H.gear[k].material.map, i = m.image, c = i.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'lighten'; c.fillStyle = '#f0b31a'; c.fillRect(0, 0, i.width, i.height); c.restore(); m.needsUpdate = true; }
    for(const k of M){ const m = H.gear[k].material, u = m.userData; if(!u.vrai) u.vrai = {color: m.color.getHex(), emissive: m.emissive.getHex(), metalness: m.metalness, roughness: m.roughness}; if(!m.map) m.color.set('#ffc227'); m.emissive.set(m.map ? '#4a3000' : '#7a5200'); m.metalness = 0.75; m.roughness = 0.28; } }
  function rend(){ const [n, b, S] = OR.w; $('wn').textContent = '👑 ' + n; $('wb').textContent = 'Prof Foil'; [...$('brands').children].forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); }); $('cmp').textContent = ''; $('dims').innerHTML = ''; $('dims').append(...C.carac.map(x => el('span', '', x)));
    document.querySelectorAll('#stats .st').forEach((e, i) => { e.querySelector('.lab b').textContent = T.stats[i]; e.querySelector('.val').textContent = ['100/100', '~' + Math.round(OR.vs/0.88*1.15*3.6) + ' km/h', '100/100', T.hourPlus][i]; e.querySelector('.dl').textContent = ''; e.classList.remove('vs'); const B = e.querySelector('.bar'); B.querySelector('i').style.width = '100%'; B.querySelector('b').style.left = '100%'; B.querySelector('u').style.display = 'none'; });
    H.setWing(b, S); dore(); H.maj(); }
  function oui(){ if(OR.on || H.test() || !H.poche().gar.includes('or')) return; H.seul(); H.sort(); OR.av = H.vraie()[0]; OR.on = true; $('wlink').tabIndex = -1; document.body.classList.add('enor'); H.render(true); H.comment(); H.duoBtn(); H.maj(); H.gc('carriere/vol-or'); }
  /* une vraie aile revient : les matières reprennent leurs valeurs, la peinture est refaite par le jeu */
  OR.clos = ferme; OR.rend = rend; OR.fin = () => { $('wlink').tabIndex = 0; for(const k of M){ const m = H.gear[k].material, v = m.userData.vrai; if(v){ m.color.setHex(v.color); m.emissive.setHex(v.emissive); m.metalness = v.metalness; m.roughness = v.roughness; } } };

  return {ouvrir: () => ouvrir(), retour, fin, oui, bilan: fait, ouverte: () => !!fen};
}
