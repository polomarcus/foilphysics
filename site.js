/* Menus, titres et boutons : sans émoji devant, dans toutes les langues (les cartes et les fiches gardent les leurs, qui servent de repères) */
(function(){ var Q = '.tb-tab, .tb-menu a, .tb-more summary, #xp-btn, .h1b, h1, h2, h3, h3 a, .tl-go a, .tl-fold, .tunebtn, .expertbtn, details.fold > summary, .deep summary, .disclaimer, .preset-btn, .k, [data-i18n="deb-cta"], .atl-view button', RE = /^[\s\u200d\ufe0f\u20e3\p{Extended_Pictographic}\p{Emoji_Modifier}]+(?=\S)/u, busy = false;
  function clean(){ if(busy) return; busy = true; document.querySelectorAll(Q).forEach(function(e){ var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), n; while((n = w.nextNode())){ if(!n.data.trim()) continue; if(/^\s*\p{Extended_Pictographic}/u.test(n.data)){ var r = n.data.replace(RE, ''); if(r === n.data) r = ''; n.data = r; if(!r.trim()) continue; } break; } }); setTimeout(function(){ busy = false; }, 0); }
  clean(); var again = 0; new MutationObserver(function(){ if(busy || again) return; again = requestAnimationFrame(function(){ again = 0; clean(); }); }).observe(document.body, {childList: true, subtree: true}); })();
/* Menu : replié sur téléphone, collé en haut une fois qu'on défile */
(function(){ var n = document.querySelector('.topbar'), b = n && n.querySelector('.tb-burger'); if(!n) return;
  function pin(){ n.classList.toggle('pin', scrollY > 60); } addEventListener('scroll', pin, {passive: true}); pin();
  if(!b) return; function open(v){ n.classList.toggle('open', v); b.setAttribute('aria-expanded', v); } b.addEventListener('click', function(){ open(!n.classList.contains('open')); });
  document.addEventListener('click', function(e){ if(!n.contains(e.target)) open(false); }); document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && n.classList.contains('open')){ open(false); b.focus(); } }); })();
/* Carte des ailes : redessinée quand sa place change (polices chargées, panneau de droite) */
(function(){ var c = document.getElementById('atl-scroll'); if(!c || !window.ResizeObserver) return; var w = 0, q = 0, go = function(){ clearTimeout(q); q = setTimeout(function(){ dispatchEvent(new Event('resize')); }, 80); };
  new ResizeObserver(function(){ if(Math.abs(c.clientWidth - w) > 4){ w = c.clientWidth; go(); } }).observe(c); if(document.fonts) document.fonts.ready.then(go); addEventListener('load', go); })();
