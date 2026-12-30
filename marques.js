/* 🏷️ Choix des marques sur les cartes d'ailes (Carve, Vitesse, Longue distance).
   Un bouton « Marques : toutes », les marques choisies en pastilles à retirer, et un panneau avec recherche et grille :
   sous le bouton sur ordinateur, feuille du bas sur téléphone.
   La rangée de boutons #atl-brands reste dans la page, cachée : c'est elle qui filtre, écrit l'adresse et compte les clics.
   Ici on la lit et on clique dessus, rien d'autre. */
(function(){
  var plat = function(s){ return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var esc = function(s){ return s.replace(/[&<>"]/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; }); };
  window.marquesUI = function(src, t){
    var dd = document.createElement('div'); dd.className = 'atl-bdd'; dd.fermer = function(){}; if(!src) return dd;
    dd.innerHTML = '<button type="button" class="bdd-b" aria-haspopup="dialog" aria-expanded="false" aria-controls="bdd-p"></button><div class="bdd-c"></div>'
      + '<dialog class="bdd-p" id="bdd-p"><div class="bdd-h"><input type="search" class="bdd-q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button type="button" class="bdd-x">×</button></div>'
      + '<div class="bdd-g" role="group"></div><p class="bdd-0" role="status"></p><div class="bdd-f"><button type="button" class="bdd-t" data-bk=""></button><button type="button" class="bdd-ok"></button></div></dialog>';
    var $ = function(c){ return dd.querySelector('.' + c); }, bt = $('bdd-b'), pa = $('bdd-p'), q = $('bdd-q'), g = $('bdd-g'), ch = $('bdd-c'), B = {}, tel = matchMedia('(max-width:700px), (max-height:500px)'), doigt = matchMedia('(pointer:coarse)');
    (window.FOIL_WINGS || []).forEach(function(b){ B[b.k] = {n: b.w.length, q: plat(b.n), w: plat(b.w.map(function(w){ return w[0]; }).join(' | '))}; });
    var L = function(){ return [].slice.call(src.querySelectorAll('button[data-k]')).filter(function(b){ return b.dataset.k; }).map(function(b){ var i = b.querySelector('i'); return {k: b.dataset.k, nom: b.textContent.trim(), c: i ? i.style.background : '', b: b}; }); };
    var toutes = function(){ var a = src.querySelector('button[data-k=""]'); return !a || a.classList.contains('on'); };
    var nb = function(k){ return B[k] ? B[k].n : 0; };
    // autant de pastilles que la ligne en porte, puis « +3 » (qui ouvre le panneau)
    var choisies = [], large = 0;
    function pastilles(){
      var n = choisies.length; do {
        ch.innerHTML = choisies.slice(0, n).map(function(m){ return '<button type="button" data-bk="' + m.k + '" aria-label="' + esc(t('Retirer', 'Remove') + ' ' + m.nom) + '"><i style="background:' + m.c + '"></i>' + esc(m.nom) + '<em aria-hidden="true">×</em></button>'; }).join('')
          + (n < choisies.length ? '<button type="button" class="bdd-n" aria-label="' + esc(t('Voir toutes les marques choisies', 'See all chosen brands')) + '">+' + (choisies.length - n) + '</button>' : '');
      } while(dd.scrollWidth > dd.clientWidth && --n > 0); large = dd.clientWidth;
    }
    function maj(){
      var l = L(), tt = toutes(), sel = tt ? [] : l.filter(function(m){ return m.b.classList.contains('on'); });
      bt.innerHTML = '<span>' + t('Marques :', 'Brands:') + '</span> <b>' + (sel.length ? sel.length : t('toutes', 'all')) + '</b><i aria-hidden="true"></i>';
      choisies = sel; pastilles();
      // grille : mêmes boutons gardés d'un clic à l'autre (le focus et le défilement ne bougent pas)
      if(g.children.length !== l.length) g.innerHTML = l.map(function(m){ return '<button type="button" data-bk="' + m.k + '"><i style="background:' + m.c + '"></i><span>' + esc(m.nom) + '</span><small></small></button>'; }).join('');
      l.forEach(function(m, i){ var b = g.children[i], n = nb(m.k); b.setAttribute('aria-pressed', !tt && m.b.classList.contains('on')); b.setAttribute('aria-label', m.nom + ', ' + n + ' ' + t('ailes', 'wings')); b.lastChild.textContent = n; });
      var tb = $('bdd-t'); tb.textContent = t('Toutes les marques', 'All brands'); tb.setAttribute('aria-pressed', tt);
      $('bdd-ok').textContent = t('Voir la carte', 'See the map'); $('bdd-x').setAttribute('aria-label', t('Fermer', 'Close'));
      q.placeholder = t('Marque ou aile', 'Brand or wing'); q.setAttribute('aria-label', t('Cherche une marque ou une aile', 'Search a brand or a wing'));
      pa.setAttribute('aria-label', t('Choisir les marques', 'Choose brands')); g.setAttribute('aria-label', pa.getAttribute('aria-label'));
      cherche();
    }
    // une marque répond à son nom ; sinon au nom d'une de ses ailes (« RSX » → Alpine Foil)
    function cherche(){
      var v = plat(q.value.trim()), l = [].slice.call(g.children), par = function(c){ return l.filter(function(b){ return B[b.dataset.bk] && B[b.dataset.bk][c].indexOf(v) >= 0; }); }, ok = !v ? l : par('q'); if(!ok.length) ok = par('w');
      l.forEach(function(b){ b.hidden = ok.indexOf(b) < 0; }); $('bdd-0').textContent = ok.length ? '' : t('Rien à ce nom.', 'Nothing by that name.'); return ok;
    }
    // ordinateur : juste sous le bouton (au-dessus s'il n'y a pas la place) ; téléphone : feuille du bas (CSS)
    function place(){
      pa.classList.toggle('bas', tel.matches); pa.style.cssText = ''; if(tel.matches) return;
      var r = bt.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight, sous = H - r.bottom - 18, haut = r.top - 18, up = sous < 340 && haut > sous;
      pa.style.maxHeight = Math.max(220, up ? haut : sous) + 'px'; pa.style.left = Math.max(10, Math.min(r.left, W - Math.min(560, W - 20) - 10)) + 'px';
      if(up) pa.style.bottom = H - r.top + 8 + 'px'; else pa.style.top = Math.max(10, r.bottom + 8) + 'px';
    }
    function ouvre(){
      if(pa.open) return; q.value = ''; maj(); q.autofocus = !doigt.matches; $('bdd-x').autofocus = doigt.matches;   // au doigt, le clavier ne s'ouvre pas tout seul
      place();   // avant l'ouverture : sinon le focus fait défiler la page vers la position d'origine du panneau
      if(pa.showModal) pa.showModal(); else pa.setAttribute('open', ''); g.scrollTop = 0; bt.setAttribute('aria-expanded', 'true');
      addEventListener('resize', place); addEventListener('scroll', place, true);
    }
    dd.fermer = function(){ if(!pa.open) return; if(pa.close) pa.close(); else { pa.removeAttribute('open'); fini(); } };
    function fini(){ bt.setAttribute('aria-expanded', 'false'); removeEventListener('resize', place); removeEventListener('scroll', place, true); }
    pa.addEventListener('close', function(){ fini(); bt.focus({preventScroll: true}); });   // Safari ne le fait pas après un clic
    var bascule = function(k){ var b = src.querySelector('button[data-k="' + k + '"]'); if(b) b.click(); };   // l'état revient par la rangée cachée
    dd.addEventListener('click', function(e){
      var b = e.target.closest('button');
      if(!b){ if(e.target === pa) dd.fermer(); return; }   // le fond autour du panneau
      if(b === bt || b.classList.contains('bdd-n')) ouvre();
      else if(b.classList.contains('bdd-x') || b.classList.contains('bdd-ok')) dd.fermer();
      else if(b.dataset.bk !== undefined){ var i = [].indexOf.call(ch.children, b); bascule(b.dataset.bk);
        if(i >= 0) setTimeout(function(){ (ch.children[Math.min(i, ch.children.length - 1)] || bt).focus(); }, 0); }   // pastille retirée : le focus passe à la suivante
    });
    q.addEventListener('input', function(){ cherche(); g.scrollTop = 0; });
    pa.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ e.stopPropagation(); if(!pa.showModal) dd.fermer(); return; }   // Échap ferme le panneau, pas le plein écran de la carte
      var v = [].slice.call(g.children).filter(function(b){ return !b.hidden; }), i = v.indexOf(document.activeElement);
      if(e.target === q){ if(e.key === 'Enter'){ e.preventDefault(); if(q.value.trim() && v.length === 1) bascule(v[0].dataset.bk); } else if(e.key === 'ArrowDown' && v[0]){ e.preventDefault(); v[0].focus(); } return; }
      if(i < 0) return; var col = getComputedStyle(g).gridTemplateColumns.split(' ').length, j = {ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + col, ArrowUp: i - col, Home: 0, End: v.length - 1}[e.key]; if(j === undefined) return;
      e.preventDefault(); if(j < 0) q.focus(); else if(v[j]) v[j].focus();
    });
    src.addEventListener('click', function(e){ var b = e.target.closest('button[data-k]'); if(b && window.gcEv) gcEv('marque/' + (b.dataset.k ? b.textContent.trim() : 'toutes')); }, true);
    new MutationObserver(maj).observe(src, {childList: true}); maj();
    if(window.ResizeObserver) new ResizeObserver(function(){ if(dd.clientWidth !== large) pastilles(); }).observe(dd); if(document.fonts && document.fonts.ready) document.fonts.ready.then(pastilles);
    return dd;
  };
})();
