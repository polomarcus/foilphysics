/* 🌍 Espagnol / italien : dictionnaires chargés à la demande (lang/es.js, lang/it.js).
   Clé = le texte ANGLAIS de la page (t(fr, en) → XL.tr(en)) ; textes fixes (data-i18n) rangés par page.
   Modèles : une clé avec « {} » (valeur calculée) → traduction avec {1}, {2}… ; les morceaux capturés sont traduits s'ils sont connus.
   Ce qui manque reste en anglais (jamais de trou). */
(function(){
  var X = window.XL = {data: {}, s: {}, k: {}, tpl: [], cache: new Map(), lang: null, miss: new Set()};   // miss : textes anglais sans traduction (contrôle)
  var V = '20261212a';
  X.def = function(lang, d){ X.data[lang] = d; };
  X.load = function(lang){
    if(X.data[lang]) return Promise.resolve();
    return new Promise(function(ok, ko){ var sc = document.createElement('script'); sc.src = X.root+'lang/'+lang+'.js?v='+V; sc.onload = ok; sc.onerror = ko; document.head.appendChild(sc); });
  };
  var esc = function(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  X.use = function(lang){
    var d = X.data[lang] || {s: {}, k: {}}; X.lang = lang; X.s = d.s || {}; X.k = d.k || {}; X.cache = new Map();
    X.tpl = Object.keys(X.s).filter(function(k){ return k.indexOf('{}') >= 0; })
      .sort(function(a, b){ return b.length - a.length; })   // le modèle le plus précis d'abord
      .map(function(k){ return [new RegExp('^'+k.split('{}').map(esc).join('([\\s\\S]*?)')+'$'), X.s[k]]; });
  };
  var sub = function(v){ if(v === undefined) return ''; if(X.s[v] !== undefined) return X.s[v];
    var cap = v.charAt(0).toUpperCase() + v.slice(1); if(X.s[cap] !== undefined) return X.s[cap].charAt(0).toLowerCase() + X.s[cap].slice(1); return v; };
  X.tr = function(en){
    if(typeof en !== 'string') return en;
    var v = X.s[en]; if(v !== undefined) return v;
    if(X.cache.has(en)) return X.cache.get(en);
    var out = en;
    for(var i = 0; i < X.tpl.length; i++){ var m = X.tpl[i][0].exec(en); if(m){ out = X.tpl[i][1].replace(/\{(\d+)\}/g, function(_, n){ return sub(m[+n]); }); break; } }
    if(out === en && /[a-z]{3}/i.test(en.replace(/<[^>]*>/g, ''))) X.miss.add(en);
    X.cache.set(en, out); return out;
  };
  X.key = function(page, k){ return (X.k[page] || {})[k]; };
  X.LANGS = [['fr', '🇫🇷 FR'], ['en', '🇬🇧 EN'], ['es', '🇪🇸 ES'], ['it', '🇮🇹 IT']];
  X.locale = function(l){ return {fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT'}[l] || 'fr-FR'; };
  // 🔗 Une adresse par langue : /vitesse.html (FR), /en/speed.html, /es/velocidad.html, /it/velocita.html… (copies faites par tools/i18n-pages.py,
  //    dont le <head> est déjà traduit → bon aperçu WhatsApp / réseaux, qui ne lisent pas le JavaScript).
  //    Les autres pages (formules, dock…) gardent ?lang=…  ; l'accueil n'existe qu'en FR et /en/.
  // nom du fichier dans chaque langue (FR = nom d'origine). Lu aussi par tools/i18n-pages.py : garder ce JSON sur une ligne.
  X.SLUG = {"vitesse.html": {"en": "speed.html", "es": "velocidad.html", "it": "velocita.html"}, "long-distance.html": {"en": "long-distance.html", "es": "larga-distancia.html", "it": "lunga-distanza.html"}, "carve.html": {"en": "carve.html", "es": "carve.html", "it": "carve.html"}, "debutant.html": {"en": "beginner.html", "es": "principiante.html", "it": "principiante.html"}};
  X.LOC = Object.keys(X.SLUG);
  X.canon = function(f){ if(X.SLUG[f]) return f; for(var p in X.SLUG) for(var l in X.SLUG[p]) if(X.SLUG[p][l] === f) return p; return f; };   // speed.html → vitesse.html
  X.file = function(p, lang){ return lang === 'fr' || !X.SLUG[p] ? p : X.SLUG[p][lang]; };
  var PL = /\/(en|es|it)\/(?:[\w.-]+\.html)?$/.exec(location.pathname);
  X.pathLang = PL ? PL[1] : null;   // langue donnée par le dossier de l'adresse
  X.root = PL ? '../' : '';         // depuis /en/… les fichiers communs (lang/, ailes.js…) sont un cran plus haut
  X.cur = X.pathLang || 'fr';
  X.page = function(){ var m = /([\w.-]+\.html)$/.exec(location.pathname); return m ? X.canon(m[1]) : ''; };
  // adresse d'un lien du site dans la langue voulue (null = lien externe ou simple ancre : on n'y touche pas)
  X.ref = function(h, lang){
    if(!h || /^(https?:|mailto:|tel:|\/\/|data:|javascript:|blob:)/i.test(h)) return null;
    var m = /^(\.\.\/)?(?:(?:en|es|it)\/)?([\w.-]+\.html|\.\/?|)(\?[^#]*)?(#.*)?$/.exec(h);
    if(!m || (!m[1] && !m[2] && !m[3] && m[4] !== undefined && h.charAt(0) === '#')) return null;
    var pg = /^\.\/?$/.test(m[2]) ? '' : (m[2] === '' && !m[1] && h.charAt(0) === '?') ? X.page() : X.canon(m[2]), home = pg === '' || pg === 'index.html';
    var q = new URLSearchParams((m[3] || '').slice(1)); q.delete('lang');
    var byPath = X.LOC.indexOf(pg) >= 0 || (home && (lang === 'fr' || lang === 'en'));
    if(!byPath && lang !== 'fr') q.set('lang', lang);
    var f = home ? '' : byPath ? X.file(pg, lang) : pg;
    var p = (byPath && lang !== 'fr' && lang === X.pathLang) ? f   // même dossier de langue : lien court
      : X.root + (byPath && lang !== 'fr' ? lang + '/' : '') + f, qs = q.toString();
    return (p || './') + (qs ? '?' + qs : '') + (m[4] || '');
  };
  // liens vers les autres pages du site (menu, textes) : ils suivent la langue choisie
  // → changer de page garde la langue, même sans mémoire du navigateur (fichiers locaux, navigation privée)
  X.links = function(lang){
    X.cur = lang;
    document.querySelectorAll('a[href]').forEach(function(a){ var n = X.ref(a.getAttribute('href'), lang); if(n) a.setAttribute('href', n); });
  };
  // liens fabriqués plus tard par le JavaScript (ex. « essayer dans le Dock ») : corrigés au moment du clic
  ['click', 'auxclick', 'contextmenu'].forEach(function(ev){
    document.addEventListener(ev, function(e){ var a = e.target && e.target.closest && e.target.closest('a[href]'); if(!a) return;
      var n = X.ref(a.getAttribute('href'), X.cur); if(n) a.setAttribute('href', n); }, true);
  });
  // langue demandée par l'adresse : dossier /en/ > ?lang=…
  X.fromUrl = function(){ if(X.pathLang) return X.pathLang; var m = /[?&]lang=(fr|en|es|it)\b/i.exec(location.search); return m ? m[1].toLowerCase() : null; };
  // pages à adresse par langue : si la langue voulue n'est pas celle du fichier affiché, on va sur le bon fichier
  // (garde l'ancre et les réglages). true = on part, la page appelante s'arrête là.
  X.go = function(lang){
    var pg = X.page();
    if(X.LOC.indexOf(pg) < 0) return false;
    if((X.pathLang || 'fr') === lang && !/[?&]lang=/i.test(location.search)) return false;
    try{ localStorage.setItem('lcw-lang', lang); }catch(e){}   // avant de partir : sinon la page FR renverrait vers l'ancienne langue
    var q = new URLSearchParams(location.search); q.delete('lang'); var qs = q.toString();
    location.replace(X.root + (lang === 'fr' ? '' : lang + '/') + X.file(pg, lang) + (qs ? '?' + qs : '') + location.hash);
    return true;
  };
})();
