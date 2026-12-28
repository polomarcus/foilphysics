// 🌍 Textes du Dock (maquette) : interface, dialogues du Prof. Foil, banque de répliques.
// Répliques : par mode et par palier ; {n} = nom de l'aile, {v} = vitesse de décollage (km/h), {min} = durée de session, {g} = glisse /100.
// Règles d'écriture : mots simples, une image drôle, l'info juste, un conseil ; on juge l'AILE, jamais le rider ; pas de tiret cadratin.
window.DOCK_I18N = {
fr: {
  ui: {title: 'Choisis ton aile', brandPrev: 'Marque précédente', brandNext: 'Marque suivante', brandAll: 'Toutes les marques', brandAllShort: '{n} marques', wingPrev: 'Aile précédente', wingNext: 'Aile suivante',
    linkSize: 'Fiche de cette aile chez {b}', linkRange: 'Page de la gamme chez {b}',
    tabs: {carve: '🔥 Carver à fond (recommandé, le plus fun)', vite: '🚀 Aller vite', loin: '🌊 Me balader longtemps', apprendre: '🎵 Le pump, une histoire de rythme'}, tabsAria: 'Que veux-tu faire ?',
    pages: {carve: 'Carve', vite: 'Vitesse', loin: 'Longue distance', apprendre: 'Débuter'}, detail: '📖 Le détail : page {p} →',
    stats: ['🔄 Tourner', '🚀 Décoller', '🌊 Glisser', '⏱️ Tenir la session'], hourPlus: '1 h +',
    stab: 'Stab', weight: 'Ton poids', swell: 'La houle', swells: ['0,5 m', '1 m', '1,5-2 m', '2,5 m'],
    note: 'Point blanc : l\'aile d\'avant, pour comparer. Mêmes calculs que la page Carve.',
    verdict: ['Elle s\'enroule au quart de tour : surf radical.', 'Elle tourne bien et relance encore : le bon compromis carve.', 'Elle tourne, mais en grandes courbes : faite pour enchaîner.', 'Elle est faite pour glisser loin, pas pour tourner court.'],
    prof: '◀ Prof. Foil', test: '🌊 Tester dans la vague', cont: 'Continuer ▶', back: '↩ Revenir au menu principal',
    testCap: '🌊 Test : {n} · {k}', turnKinds: ['virages serrés', 'courbes moyennes', 'grandes courbes'],
    next: '▼ clique pour continuer', pick: '◀ choisis dans le menu à gauche', open: '▶ ouvrir le Dock', who: 'Prof. Foil'},
  script: {
    intro: ['Bonjour foiler ! Bienvenue au Dock.', 'Moi, c\'est la Prof. Foil. J\'étudie les ailes de pump foil depuis que la mer est mouillée.', 'Que veux-tu faire aujourd\'hui ?'],
    carve: ['Pour carver, ce qui compte d\'abord, c\'est l\'envergure : plus elle est courte, plus l\'aile tourne vite.', 'Choisis ton aile avec les flèches. Je te dis ce que j\'en pense à chaque fois.'],
    vite: ['Ah, la vitesse ! Une petite surface, un petit stab… et des sangles pour pousser fort.', 'Choisis ton aile : ici je classe la glisse en premier. Pour les km/h précis, mon labo Vitesse est à un clic.'],
    loin: ['Se balader longtemps, c\'est l\'art de l\'envergure : beaucoup d\'envergure pour peu de surface, ça glisse et ça fatigue moins.', 'Choisis ton aile : ici je classe la durée de session en premier. Le comparateur complet est à un clic.'],
    apprendre: ['Tout le monde commence quelque part ! Grande aile, gros stab, et la sécurité d\'abord.', 'Ici je classe le décollage en premier : c\'est lui qui compte quand on débute. Mon guide complet est à un clic.']},
  lines: {
    carve: [
      ['Oh oh ! La {n} s\'enroule au quart de tour. Mais elle décolle vers {v} km/h : prévois de pomper fort.',
       'La {n}, c\'est une toupie ! Elle tourne sur place… et te demande de pomper fort pour partir.',
       'Cette {n} vire comme une mouette dans le vent. Pour la lancer, par contre, il faudra de l\'élan.',
       'Ah, la {n} ! Une aile de surf radical : chaque virage claque comme un coup de raquette.',
       'La {n} répond avant même que tu y penses. Mais elle ne pardonne pas les départs mous.'],
      ['La {n}, voilà une aile de carveur ! Elle tourne bien et tu tiens encore {min} de session.',
       'Bel équilibre, la {n} : elle virevolte sans te vider les jambes. Je l\'aime bien, celle-là.',
       'La {n} tourne comme un dauphin qui joue : serré quand tu veux, fluide le reste du temps.',
       'Avec la {n}, tu enchaînes les virages sans t\'épuiser. Le bon compromis pour la vague.',
       'La {n} ? Vive dans les virages, et elle relance encore bien entre deux vagues. Bon choix.'],
      ['Hmm, la {n} tourne, mais en grandes courbes. Plutôt pour enchaîner les vagues que pour les virages serrés.',
       'La {n} carve comme un paquebot qui fait demi-tour : ça passe, mais il faut de la place.',
       'La {n} préfère les grandes courbes tranquilles. Pour les virages secs, cherche plus court.',
       'Avec la {n}, tu traceras de belles lignes… bien larges. Elle glisse mieux qu\'elle ne tourne.',
       'La {n} est une voyageuse : elle tourne, mais elle a surtout envie d\'aller tout droit.'],
      ['La {n} glisse comme un albatros… mais pour carver, elle est trop longue. Essaie plus court, tu vas voir la différence.',
       'La {n} dans une vague serrée ? C\'est comme garer un camping-car dans une ruelle.',
       'La {n} est faite pour planer des heures, pas pour danser. Pour carver, prends plus court.',
       'Magnifique pour les longues balades, la {n}… mais en virage, elle a l\'agilité d\'un tracteur.',
       'La {n} file droit comme une flèche. Pour tourner court, il te faudra moins d\'envergure.']],
    loin: [
      ['La {n} ? Une vraie aile de balade : tu tiens {min} dans ces conditions.',
       'Avec la {n}, tu pars loin et tu reviens frais. {min}, ça fait de belles sorties.',
       'La {n} plane comme un albatros : {min} de session sans te vider.',
       'Pour se balader, la {n} est un tapis volant. {min} au compteur.',
       'La {n} économise tes jambes : {min} avant d\'avoir besoin d\'une pause.'],
      ['Avec la {n}, tu tiens {min}. Pour durer, cherche plus d\'envergure.',
       'La {n} te fatigue vite : {min}. Une aile plus longue t\'emmènerait plus loin.',
       '{min} avec la {n}… c\'est une sortie express. Pour les grandes balades, vise plus grand.',
       'La {n} est une sprinteuse, pas une marathonienne : {min} de session.',
       'Pour te balader longtemps, la {n} est trop gourmande : {min}. Essaie plus d\'envergure.']],
    vite: [
      ['La {n} glisse fort ({g}/100) : bonne base pour aller vite. Le chrono précis est sur la page Vitesse.',
       'Petite et allongée, la {n} : {g}/100 de glisse. Ajoute des sangles et ça part !',
       'La {n} fend l\'eau comme une lame : {g}/100. De quoi grappiller des km/h.',
       'Avec la {n}, la vitesse vient toute seule : {g}/100 de glisse.',
       'La {n} a du nerf : {g}/100. Pour le chrono exact, file voir mon labo Vitesse.'],
      ['La {n} n\'est pas faite pour la vitesse ({g}/100 de glisse). Vise moins de surface.',
       'La {n} est confortable, pas rapide : {g}/100 de glisse. Pour les km/h, il faut moins de surface.',
       'Avec la {n}, tu iras bien… mais pas vite : {g}/100 de glisse.',
       'La {n} porte trop de surface pour la vitesse : {g}/100 de glisse. Plus petite, ça ira mieux.',
       'Pour la course, la {n} est un peu lourde : {g}/100 de glisse. Regarde les ailes plus petites.']],
    apprendre: [
      ['La {n} décolle dès ~{v} km/h : parfait pour apprendre à l\'échelle Piouz.',
       'Avec la {n}, deux pas d\'élan suffisent : elle vole dès ~{v} km/h.',
       'La {n} pardonne beaucoup : elle décolle tôt (~{v} km/h) et reste stable.',
       'Idéale pour débuter, la {n} : ~{v} km/h et tu voles.',
       'La {n} est une école flottante : départ facile à ~{v} km/h.'],
      ['La {n} demande ~{v} km/h pour décoller : trop dur pour débuter. Prends plus grand.',
       'Pour apprendre, la {n} est trop exigeante : ~{v} km/h avant de voler.',
       'La {n} viendra plus tard ! Pour débuter, il te faut une aile qui vole dès 12-13 km/h.',
       '~{v} km/h pour décoller avec la {n}… garde-la pour dans quelques mois.',
       'La {n} est une aile de confirmé. Pour tes premiers vols, vise plus grand.']]}
},
en: {
  ui: {title: 'Choose your wing', brandPrev: 'Previous brand', brandNext: 'Next brand', brandAll: 'All brands', brandAllShort: '{n} brands', wingPrev: 'Previous wing', wingNext: 'Next wing',
    linkSize: 'This wing at {b}', linkRange: 'Range page at {b}',
    tabs: {carve: '🔥 Carve hard (recommended, most fun)', vite: '🚀 Go fast', loin: '🌊 Cruise for ages', apprendre: '🎵 Pumping is all about rhythm'}, tabsAria: 'What do you want to do?',
    pages: {carve: 'Carve', vite: 'Speed', loin: 'Long distance', apprendre: 'Beginner'}, detail: '📖 The details: {p} page →',
    stats: ['🔄 Turning', '🚀 Take-off', '🌊 Glide', '⏱️ Session length'], hourPlus: '1 h +',
    stab: 'Stab', weight: 'Your weight', swell: 'The swell', swells: ['0.5 m', '1 m', '1.5-2 m', '2.5 m'],
    note: 'White dot: the previous wing, to compare. Same maths as the Carve page.',
    verdict: ['It rolls in on a dime: radical surfing.', 'It turns well and still pumps back: the right carving compromise.', 'It turns, but in wide arcs: made for linking waves.', 'It is built to glide far, not to turn tight.'],
    prof: '◀ Prof. Foil', test: '🌊 Try it in the wave', cont: 'Continue ▶', back: '↩ Back to main menu',
    testCap: '🌊 Test: {n} · {k}', turnKinds: ['tight turns', 'medium arcs', 'wide arcs'],
    next: '▼ click to continue', pick: '◀ pick in the menu on the left', open: '▶ open the Dock', who: 'Prof. Foil'},
  script: {
    intro: ['Hello foiler! Welcome to the Dock.', 'I\'m Prof. Foil. I\'ve been studying pump foil wings since the sea was wet.', 'What do you want to do today?'],
    carve: ['For carving, span comes first: the shorter it is, the faster the wing turns.', 'Pick your wing with the arrows. I\'ll tell you what I think every time.'],
    vite: ['Ah, speed! A small area, a small stab… and straps to push hard.', 'Pick your wing: here I rank glide first. For exact km/h, my Speed lab is one click away.'],
    loin: ['Cruising for ages is the art of span: lots of span for little area glides and tires you less.', 'Pick your wing: here I rank session length first. The full comparator is one click away.'],
    apprendre: ['Everyone starts somewhere! Big wing, big stab, and safety first.', 'Here I rank take-off first: that\'s what matters when you start. My full guide is one click away.']},
  lines: {
    carve: [
      ['Whoa! The {n} rolls in on a dime. But it takes off around {v} km/h: plan to pump hard.',
       'The {n} is a spinning top! It turns on the spot… and makes you pump hard to get going.',
       'This {n} turns like a gull in the wind. Getting it going, though, takes some run-up.',
       'Ah, the {n}! A radical surf wing: every turn snaps like a racket shot.',
       'The {n} answers before you even think. But it won\'t forgive a lazy start.'],
      ['The {n}, now that\'s a carving wing! It turns well and you still last {min} per session.',
       'Nice balance, the {n}: it spins around without draining your legs. I like this one.',
       'The {n} turns like a playful dolphin: tight when you want, smooth the rest of the time.',
       'With the {n}, you link turns without burning out. The right compromise for waves.',
       'The {n}? Lively in turns, and it still pumps back well between waves. Good pick.'],
      ['Hmm, the {n} turns, but in wide arcs. Better for linking waves than for tight turns.',
       'The {n} carves like a cruise ship doing a U-turn: it works, but it needs room.',
       'The {n} prefers wide, easy arcs. For sharp turns, look for a shorter one.',
       'With the {n}, you\'ll draw beautiful lines… very wide ones. It glides better than it turns.',
       'The {n} is a traveller: it turns, but mostly it wants to go straight.'],
      ['The {n} glides like an albatross… but for carving it\'s too long. Try shorter, you\'ll feel the difference.',
       'The {n} in a tight wave? Like parking a camper van in a back alley.',
       'The {n} is made to soar for hours, not to dance. For carving, go shorter.',
       'Gorgeous for long cruises, the {n}… but in a turn it has the agility of a tractor.',
       'The {n} flies straight as an arrow. To turn tight, you\'ll need less span.']],
    loin: [
      ['The {n}? A real cruising wing: you last {min} in these conditions.',
       'With the {n}, you go far and come back fresh. {min} makes for great outings.',
       'The {n} soars like an albatross: {min} of session without draining you.',
       'For cruising, the {n} is a flying carpet. {min} on the clock.',
       'The {n} saves your legs: {min} before you need a break.'],
      ['With the {n}, you last {min}. To go longer, look for more span.',
       'The {n} tires you quickly: {min}. A longer wing would take you further.',
       '{min} with the {n}… that\'s an express outing. For long cruises, go bigger.',
       'The {n} is a sprinter, not a marathon runner: {min} per session.',
       'For long cruising, the {n} is too hungry: {min}. Try more span.']],
    vite: [
      ['The {n} glides hard ({g}/100): a good base to go fast. Exact times are on the Speed page.',
       'Small and stretched, the {n}: {g}/100 glide. Add straps and off you go!',
       'The {n} slices the water like a blade: {g}/100. Enough to grab some km/h.',
       'With the {n}, speed comes on its own: {g}/100 glide.',
       'The {n} has punch: {g}/100. For the exact time, head to my Speed lab.'],
      ['The {n} isn\'t built for speed ({g}/100 glide). Aim for less area.',
       'The {n} is comfy, not fast: {g}/100 glide. For km/h you need less area.',
       'With the {n}, you\'ll go well… but not fast: {g}/100 glide.',
       'The {n} carries too much area for speed: {g}/100 glide. Smaller will do better.',
       'For racing, the {n} is a bit heavy: {g}/100 glide. Look at smaller wings.']],
    apprendre: [
      ['The {n} takes off from ~{v} km/h: perfect for learning off the Piouz ladder.',
       'With the {n}, two steps of run-up are enough: it flies from ~{v} km/h.',
       'The {n} forgives a lot: it takes off early (~{v} km/h) and stays stable.',
       'Ideal to start, the {n}: ~{v} km/h and you\'re flying.',
       'The {n} is a floating school: easy start at ~{v} km/h.'],
      ['The {n} needs ~{v} km/h to take off: too hard to start with. Go bigger.',
       'For learning, the {n} is too demanding: ~{v} km/h before flying.',
       'The {n} will come later! To start, you need a wing that flies from 12-13 km/h.',
       '~{v} km/h to take off with the {n}… keep it for a few months from now.',
       'The {n} is an experienced rider\'s wing. For your first flights, go bigger.']]}
},
es: {
  ui: {title: 'Elige tu ala', brandPrev: 'Marca anterior', brandNext: 'Marca siguiente', brandAll: 'Todas las marcas', brandAllShort: '{n} marcas', wingPrev: 'Ala anterior', wingNext: 'Ala siguiente',
    linkSize: 'Ficha de esta ala en {b}', linkRange: 'Página de la gama en {b}',
    tabs: {carve: '🔥 Carvear a tope (recomendado, el más divertido)', vite: '🚀 Ir rápido', loin: '🌊 Pasear un buen rato', apprendre: '🎵 El pump, una cuestión de ritmo'}, tabsAria: '¿Qué quieres hacer?',
    pages: {carve: 'Carve', vite: 'Velocidad', loin: 'Larga distancia', apprendre: 'Principiantes'}, detail: '📖 Todos los detalles: página {p} →',
    stats: ['🔄 Girar', '🚀 Despegar', '🌊 Planear', '⏱️ Aguantar la sesión'], hourPlus: '1 h +',
    stab: 'Stab', weight: 'Tu peso', swell: 'Las olas', swells: ['0,5 m', '1 m', '1,5-2 m', '2,5 m'],
    note: 'Punto blanco: el ala anterior, para comparar. Los mismos cálculos que en la página Carve.',
    verdict: ['Gira en un pañuelo: surf radical.', 'Gira bien y aún relanza: el buen equilibrio para carvear.', 'Gira, pero en curvas amplias: hecha para encadenar olas.', 'Está hecha para planear lejos, no para girar cerrado.'],
    prof: '◀ Prof. Foil', test: '🌊 Probar en la ola', cont: 'Seguir ▶', back: '↩ Volver al menú principal',
    testCap: '🌊 Prueba: {n} · {k}', turnKinds: ['giros cerrados', 'curvas medias', 'curvas amplias'],
    next: '▼ haz clic para seguir', pick: '◀ elige en el menú de la izquierda', open: '▶ abrir el Dock', who: 'Prof. Foil'},
  script: {
    intro: ['¡Hola, foiler! Bienvenido al Dock.', 'Soy la Prof. Foil. Estudio las alas de pump foil desde que el mar está mojado.', '¿Qué quieres hacer hoy?'],
    carve: ['Para carvear, lo primero es la envergadura: cuanto más corta, más rápido gira el ala.', 'Elige tu ala con las flechas. Cada vez te digo lo que pienso.'],
    vite: ['¡Ah, la velocidad! Poca superficie, un stab pequeño… y straps para empujar fuerte.', 'Elige tu ala: aquí pongo el planeo primero. Para los km/h exactos, mi laboratorio de Velocidad está a un clic.'],
    loin: ['Pasear un buen rato es el arte de la envergadura: mucha envergadura para poca superficie planea y te cansa menos.', 'Elige tu ala: aquí pongo primero la duración de la sesión. El comparador completo está a un clic.'],
    apprendre: ['¡Todo el mundo empieza por algo! Ala grande, stab grande y la seguridad lo primero.', 'Aquí pongo primero el despegue: es lo que cuenta cuando empiezas. Mi guía completa está a un clic.']},
  lines: {
    carve: [
      ['¡Uy, uy! La {n} gira en un pañuelo. Pero despega hacia los {v} km/h: toca bombear fuerte.',
       '¡La {n} es una peonza! Gira sobre sí misma… y te pide bombear fuerte para arrancar.',
       'Esta {n} gira como una gaviota al viento. Eso sí, para lanzarla te hará falta impulso.',
       '¡Ah, la {n}! Un ala de surf radical: cada giro suena como un raquetazo.',
       'La {n} responde antes de que lo pienses. Pero no perdona las salidas flojas.'],
      ['¡La {n}, eso sí es un ala para carvear! Gira bien y aún aguantas {min} de sesión.',
       'Buen equilibrio, la {n}: va de giro en giro sin dejarte las piernas hechas polvo. Esta me gusta.',
       'La {n} gira como un delfín jugando: cerrado cuando quieres, suave el resto del tiempo.',
       'Con la {n} encadenas giros sin agotarte. El buen equilibrio para la ola.',
       '¿La {n}? Viva en los giros, y aún relanza bien entre dos olas. Buena elección.'],
      ['Mmm, la {n} gira, pero en curvas amplias. Más para encadenar olas que para giros cerrados.',
       'La {n} carvea como un crucero dando media vuelta: lo consigue, pero necesita sitio.',
       'La {n} prefiere las curvas amplias y tranquilas. Para giros secos, busca algo más corto.',
       'Con la {n} trazarás líneas preciosas… muy abiertas. Planea mejor de lo que gira.',
       'La {n} es una viajera: gira, pero sobre todo quiere ir recto.'],
      ['La {n} planea como un albatros… pero para carvear es demasiado larga. Prueba algo más corto, notarás la diferencia.',
       '¿La {n} en una ola cerrada? Es como aparcar una autocaravana en un callejón.',
       'La {n} está hecha para planear horas, no para bailar. Para carvear, coge algo más corto.',
       'Preciosa para los paseos largos, la {n}… pero en un giro tiene la agilidad de un tractor.',
       'La {n} va recta como una flecha. Para girar cerrado, necesitarás menos envergadura.']],
    loin: [
      ['¿La {n}? Un ala de paseo de verdad: aguantas {min} en estas condiciones.',
       'Con la {n} te vas lejos y vuelves fresco. {min} dan para buenas salidas.',
       'La {n} planea como un albatros: {min} de sesión sin dejarte seco.',
       'Para pasear, la {n} es una alfombra voladora. {min} en el marcador.',
       'La {n} cuida tus piernas: {min} antes de necesitar un descanso.'],
      ['Con la {n} aguantas {min}. Para durar más, busca más envergadura.',
       'La {n} te cansa rápido: {min}. Un ala más larga te llevaría más lejos.',
       '{min} con la {n}… es una salida exprés. Para los paseos largos, apunta a algo más grande.',
       'La {n} es una velocista, no una maratoniana: {min} de sesión.',
       'Para pasear un buen rato, la {n} gasta demasiado: {min}. Prueba con más envergadura.']],
    vite: [
      ['La {n} planea fuerte ({g}/100): buena base para ir rápido. El crono exacto está en la página Velocidad.',
       'Pequeña y alargada, la {n}: {g}/100 de planeo. ¡Ponle straps y a volar!',
       'La {n} corta el agua como un cuchillo: {g}/100. Para arañar unos km/h.',
       'Con la {n}, la velocidad llega sola: {g}/100 de planeo.',
       'La {n} tiene nervio: {g}/100. Para el crono exacto, pásate por mi laboratorio de Velocidad.'],
      ['La {n} no está hecha para la velocidad ({g}/100 de planeo). Apunta a menos superficie.',
       'La {n} es cómoda, no rápida: {g}/100 de planeo. Para los km/h, hace falta menos superficie.',
       'Con la {n} irás bien… pero no rápido: {g}/100 de planeo.',
       'La {n} lleva demasiada superficie para la velocidad: {g}/100 de planeo. Más pequeña, irá mejor.',
       'Para competir, la {n} es un poco pesada: {g}/100 de planeo. Mira las alas más pequeñas.']],
    apprendre: [
      ['La {n} despega desde ~{v} km/h: perfecta para aprender desde la escalera Piouz.',
       'Con la {n} bastan dos pasos de impulso: vuela desde ~{v} km/h.',
       'La {n} perdona mucho: despega pronto (~{v} km/h) y se mantiene estable.',
       'Ideal para empezar, la {n}: ~{v} km/h y ya vuelas.',
       'La {n} es una escuela flotante: salida fácil a ~{v} km/h.'],
      ['La {n} pide ~{v} km/h para despegar: demasiado difícil para empezar. Coge algo más grande.',
       'Para aprender, la {n} es demasiado exigente: ~{v} km/h antes de volar.',
       '¡La {n} vendrá más tarde! Para empezar, necesitas un ala que vuele desde 12-13 km/h.',
       '~{v} km/h para despegar con la {n}… guárdala para dentro de unos meses.',
       'La {n} es un ala para riders con experiencia. Para tus primeros vuelos, apunta a algo más grande.']]}
},
it: {
  ui: {title: 'Scegli la tua ala', brandPrev: 'Marca precedente', brandNext: 'Marca successiva', brandAll: 'Tutte le marche', brandAllShort: '{n} marche', wingPrev: 'Ala precedente', wingNext: 'Ala successiva',
    linkSize: 'Scheda di quest\'ala su {b}', linkRange: 'Pagina della gamma su {b}',
    tabs: {carve: '🔥 Carvare a manetta (consigliato, il più divertente)', vite: '🚀 Andare veloce', loin: '🌊 Girovagare a lungo', apprendre: '🎵 Il pump, una questione di ritmo'}, tabsAria: 'Cosa vuoi fare?',
    pages: {carve: 'Carve', vite: 'Velocità', loin: 'Lunga distanza', apprendre: 'Principianti'}, detail: '📖 Tutti i dettagli: pagina {p} →',
    stats: ['🔄 Girare', '🚀 Decollare', '🌊 Scivolare', '⏱️ Reggere la sessione'], hourPlus: '1 h +',
    stab: 'Stab', weight: 'Il tuo peso', swell: 'L\'onda', swells: ['0,5 m', '1 m', '1,5-2 m', '2,5 m'],
    note: 'Punto bianco: l\'ala di prima, per confrontare. Stessi calcoli della pagina Carve.',
    verdict: ['Gira su un fazzoletto: surf radicale.', 'Gira bene e rilancia ancora: il giusto compromesso per carvare.', 'Gira, ma con curve ampie: fatta per concatenare le onde.', 'È fatta per scivolare lontano, non per girare stretto.'],
    prof: '◀ Prof. Foil', test: '🌊 Provala sull\'onda', cont: 'Continua ▶', back: '↩ Torna al menu principale',
    testCap: '🌊 Test: {n} · {k}', turnKinds: ['curve strette', 'curve medie', 'curve ampie'],
    next: '▼ clicca per continuare', pick: '◀ scegli nel menu a sinistra', open: '▶ apri il Dock', who: 'Prof. Foil'},
  script: {
    intro: ['Ciao foiler! Benvenuto al Dock.', 'Io sono la Prof. Foil. Studio le ali da pump foil da quando il mare è bagnato.', 'Cosa vuoi fare oggi?'],
    carve: ['Per carvare, la prima cosa è l\'apertura alare: più è corta, più l\'ala gira in fretta.', 'Scegli la tua ala con le frecce. Ogni volta ti dico cosa ne penso.'],
    vite: ['Ah, la velocità! Poca superficie, uno stab piccolo… e gli strap per spingere forte.', 'Scegli la tua ala: qui metto al primo posto la scivolata. Per i km/h precisi, il mio laboratorio Velocità è a un clic.'],
    loin: ['Girovagare a lungo è l\'arte dell\'apertura alare: tanta apertura per poca superficie scivola e ti stanca meno.', 'Scegli la tua ala: qui metto al primo posto la durata della sessione. Il comparatore completo è a un clic.'],
    apprendre: ['Tutti iniziano da qualche parte! Ala grande, stab grande e prima di tutto la sicurezza.', 'Qui metto al primo posto il decollo: è quello che conta quando inizi. La mia guida completa è a un clic.']},
  lines: {
    carve: [
      ['Oh oh! La {n} gira su un fazzoletto. Ma decolla verso i {v} km/h: preparati a pompare forte.',
       'La {n} è una trottola! Gira su sé stessa… e ti chiede di pompare forte per partire.',
       'Questa {n} vira come un gabbiano nel vento. Per lanciarla, però, ci vuole slancio.',
       'Ah, la {n}! Un\'ala da surf radicale: ogni curva schiocca come un colpo di racchetta.',
       'La {n} risponde prima ancora che tu ci pensi. Ma non perdona le partenze molli.'],
      ['La {n}, questa sì che è un\'ala da carving! Gira bene e reggi ancora {min} di sessione.',
       'Bell\'equilibrio, la {n}: volteggia senza svuotarti le gambe. Questa mi piace.',
       'La {n} gira come un delfino che gioca: stretta quando vuoi, fluida il resto del tempo.',
       'Con la {n} concateni le curve senza sfinirti. Il giusto compromesso per l\'onda.',
       'La {n}? Vivace in curva, e rilancia ancora bene tra un\'onda e l\'altra. Bella scelta.'],
      ['Mmm, la {n} gira, ma con curve ampie. Più per concatenare le onde che per le curve strette.',
       'La {n} carva come una nave da crociera che fa inversione: ci riesce, ma le serve spazio.',
       'La {n} preferisce le curve ampie e tranquille. Per le curve secche, cerca qualcosa di più corto.',
       'Con la {n} disegnerai linee bellissime… molto larghe. Scivola meglio di quanto giri.',
       'La {n} è una viaggiatrice: gira, ma soprattutto ha voglia di andare dritta.'],
      ['La {n} plana come un albatro… ma per carvare è troppo lunga. Prova più corta, sentirai la differenza.',
       'La {n} in un\'onda stretta? È come parcheggiare un camper in un vicolo.',
       'La {n} è fatta per planare per ore, non per ballare. Per carvare, prendila più corta.',
       'Splendida per i giri lunghi, la {n}… ma in curva ha l\'agilità di un trattore.',
       'La {n} fila dritta come una freccia. Per girare stretto, ti servirà meno apertura alare.']],
    loin: [
      ['La {n}? Una vera ala da passeggio: reggi {min} in queste condizioni.',
       'Con la {n} vai lontano e torni fresco. {min} fanno delle belle uscite.',
       'La {n} plana come un albatro: {min} di sessione senza svuotarti.',
       'Per girovagare, la {n} è un tappeto volante. {min} sul contatore.',
       'La {n} risparmia le tue gambe: {min} prima di aver bisogno di una pausa.'],
      ['Con la {n} reggi {min}. Per durare di più, cerca più apertura alare.',
       'La {n} ti stanca in fretta: {min}. Un\'ala più lunga ti porterebbe più lontano.',
       '{min} con la {n}… è un\'uscita lampo. Per i giri lunghi, punta più in grande.',
       'La {n} è una velocista, non una maratoneta: {min} di sessione.',
       'Per girovagare a lungo, la {n} è troppo affamata: {min}. Prova con più apertura alare.']],
    vite: [
      ['La {n} scivola forte ({g}/100): buona base per andare veloce. Il cronometro preciso è sulla pagina Velocità.',
       'Piccola e allungata, la {n}: {g}/100 di scivolata. Aggiungi gli strap e si parte!',
       'La {n} taglia l\'acqua come una lama: {g}/100. Quanto basta per rubare qualche km/h.',
       'Con la {n} la velocità arriva da sola: {g}/100 di scivolata.',
       'La {n} ha grinta: {g}/100. Per il tempo esatto, fai un salto nel mio laboratorio Velocità.'],
      ['La {n} non è fatta per la velocità ({g}/100 di scivolata). Punta a meno superficie.',
       'La {n} è comoda, non veloce: {g}/100 di scivolata. Per i km/h serve meno superficie.',
       'Con la {n} andrai bene… ma non veloce: {g}/100 di scivolata.',
       'La {n} ha troppa superficie per la velocità: {g}/100 di scivolata. Più piccola andrà meglio.',
       'Per le gare, la {n} è un po\' pesante: {g}/100 di scivolata. Guarda le ali più piccole.']],
    apprendre: [
      ['La {n} decolla già a ~{v} km/h: perfetta per imparare dalla scala Piouz.',
       'Con la {n} bastano due passi di rincorsa: vola già a ~{v} km/h.',
       'La {n} perdona tanto: decolla presto (~{v} km/h) e resta stabile.',
       'Ideale per iniziare, la {n}: ~{v} km/h e voli.',
       'La {n} è una scuola galleggiante: partenza facile a ~{v} km/h.'],
      ['La {n} chiede ~{v} km/h per decollare: troppo difficile per iniziare. Prendila più grande.',
       'Per imparare, la {n} è troppo esigente: ~{v} km/h prima di volare.',
       'La {n} arriverà più avanti! Per iniziare ti serve un\'ala che voli già a 12-13 km/h.',
       '~{v} km/h per decollare con la {n}… tienila da parte per tra qualche mese.',
       'La {n} è un\'ala da rider esperti. Per i tuoi primi voli, punta più in grande.']]}
},
de: {
  ui: {title: 'Wähl deinen Flügel', brandPrev: 'Vorherige Marke', brandNext: 'Nächste Marke', brandAll: 'Alle Marken', brandAllShort: '{n} Marken', wingPrev: 'Vorheriger Flügel', wingNext: 'Nächster Flügel',
    linkSize: 'Dieser Flügel bei {b}', linkRange: 'Seite der Serie bei {b}',
    tabs: {carve: '🔥 Voll carven (empfohlen, am meisten Spaß)', vite: '🚀 Schnell fahren', loin: '🌊 Lange cruisen', apprendre: '🎵 Pumpen ist eine Frage des Rhythmus'}, tabsAria: 'Was willst du machen?',
    pages: {carve: 'Carve', vite: 'Speed', loin: 'Langstrecke', apprendre: 'Einsteiger'}, detail: '📖 Alle Details: Seite {p} →',
    stats: ['🔄 Drehen', '🚀 Abheben', '🌊 Gleiten', '⏱️ Session-Ausdauer'], hourPlus: '1 h +',
    stab: 'Stab', weight: 'Dein Gewicht', swell: 'Die Welle', swells: ['0,5 m', '1 m', '1,5-2 m', '2,5 m'],
    note: 'Weißer Punkt: der vorherige Flügel, zum Vergleichen. Gleiche Rechnung wie auf der Carve-Seite.',
    verdict: ['Er dreht auf dem Bierdeckel: radikales Surfen.', 'Er dreht gut und pumpt noch gut nach: der richtige Carve-Kompromiss.', 'Er dreht, aber in weiten Bögen: gemacht, um Wellen aneinanderzureihen.', 'Er ist zum weiten Gleiten gemacht, nicht für enge Kurven.'],
    prof: '◀ Prof. Foil', test: '🌊 In der Welle testen', cont: 'Weiter ▶', back: '↩ Zurück zum Hauptmenü',
    testCap: '🌊 Test: {n} · {k}', turnKinds: ['enge Kurven', 'mittlere Bögen', 'weite Bögen'],
    next: '▼ klick zum Weitermachen', pick: '◀ wähl im Menü links', open: '▶ Dock öffnen', who: 'Prof. Foil'},
  script: {
    intro: ['Hallo Foiler! Willkommen am Dock.', 'Ich bin Prof. Foil. Ich studiere Flügel fürs Pump Foil, seit das Meer nass ist.', 'Was willst du heute machen?'],
    carve: ['Fürs Carven zählt zuerst die Spannweite: je kürzer sie ist, desto schneller dreht der Flügel.', 'Wähl deinen Flügel mit den Pfeilen. Ich sag dir jedes Mal, was ich davon halte.'],
    vite: ['Ah, Speed! Wenig Fläche, ein kleiner Stab… und Straps, um richtig Druck zu machen.', 'Wähl deinen Flügel: hier zählt das Gleiten zuerst. Für die genauen km/h ist mein Speed-Labor nur einen Klick entfernt.'],
    loin: ['Lange cruisen ist die Kunst der Spannweite: viel Spannweite bei wenig Fläche gleitet und macht dich weniger müde.', 'Wähl deinen Flügel: hier zählt die Session-Dauer zuerst. Der komplette Vergleich ist nur einen Klick entfernt.'],
    apprendre: ['Jeder fängt mal an! Großer Flügel, großer Stab und Sicherheit zuerst.', 'Hier zählt das Abheben zuerst: darauf kommt es am Anfang an. Mein kompletter Guide ist nur einen Klick entfernt.']},
  lines: {
    carve: [
      ['Oho! Der {n} dreht auf dem Bierdeckel. Aber er hebt erst bei etwa {v} km/h ab: da musst du kräftig pumpen.',
       'Der {n} ist ein Kreisel! Er dreht auf der Stelle… und du musst kräftig pumpen, um loszukommen.',
       'Dieser {n} kurvt wie eine Möwe im Wind. Zum Losfliegen braucht er allerdings Schwung.',
       'Ah, der {n}! Ein Flügel für radikales Surfen: jede Kurve knallt wie ein Tennisschlag.',
       'Der {n} reagiert, bevor du überhaupt daran denkst. Aber einen lahmen Start verzeiht er nicht.'],
      ['Der {n}, das ist ein echter Carving-Flügel! Er dreht gut und du hältst trotzdem {min} Session durch.',
       'Schöne Balance, der {n}: er wirbelt herum, ohne dass dir die Beine schlappmachen. Den mag ich.',
       'Der {n} dreht wie ein verspielter Delfin: eng, wenn du willst, sonst schön flüssig.',
       'Mit dem {n} reihst du Kurven aneinander, ohne dich zu verausgaben. Der richtige Kompromiss für die Welle.',
       'Der {n}? Spritzig in den Kurven und pumpt zwischen zwei Wellen noch gut nach. Gute Wahl.'],
      ['Hmm, der {n} dreht, aber in weiten Bögen. Eher, um Wellen aneinanderzureihen, als für enge Kurven.',
       'Der {n} carvt wie ein Kreuzfahrtschiff beim Wenden: klappt, braucht aber Platz.',
       'Der {n} mag lieber weite, entspannte Bögen. Für knackige Kurven such dir was Kürzeres.',
       'Mit dem {n} ziehst du schöne Linien… sehr weite. Er gleitet besser, als er dreht.',
       'Der {n} ist ein Reisender: er dreht, will aber vor allem geradeaus.'],
      ['Der {n} gleitet wie ein Albatros… aber zum Carven ist er zu lang. Probier was Kürzeres, du wirst den Unterschied spüren.',
       'Der {n} in einer engen Welle? Wie ein Wohnmobil in einer engen Gasse einparken.',
       'Der {n} ist zum stundenlangen Schweben gemacht, nicht zum Tanzen. Zum Carven nimm was Kürzeres.',
       'Traumhaft für lange Touren, der {n}… aber in der Kurve hat er die Wendigkeit eines Traktors.',
       'Der {n} fliegt schnurgerade wie ein Pfeil. Für enge Kurven brauchst du weniger Spannweite.']],
    loin: [
      ['Der {n}? Ein echter Cruising-Flügel: du hältst {min} bei diesen Bedingungen durch.',
       'Mit dem {n} fährst du weit raus und kommst frisch zurück. {min}, das gibt schöne Sessions.',
       'Der {n} schwebt wie ein Albatros: {min} Session, ohne dass du platt bist.',
       'Zum Cruisen ist der {n} ein fliegender Teppich. {min} auf der Uhr.',
       'Der {n} schont deine Beine: {min}, bevor du eine Pause brauchst.'],
      ['Mit dem {n} hältst du {min} durch. Für länger such dir mehr Spannweite.',
       'Der {n} macht dich schnell müde: {min}. Ein längerer Flügel würde dich weiter bringen.',
       '{min} mit dem {n}… das ist eine Spritztour. Für lange Touren nimm was Größeres.',
       'Der {n} ist ein Sprinter, kein Marathonläufer: {min} Session.',
       'Zum langen Cruisen ist der {n} zu hungrig: {min}. Probier mehr Spannweite.']],
    vite: [
      ['Der {n} gleitet stark ({g}/100): eine gute Basis, um schnell zu sein. Die genaue Zeit steht auf der Speed-Seite.',
       'Klein und gestreckt, der {n}: {g}/100 Gleiten. Straps dran und ab geht\'s!',
       'Der {n} schneidet durchs Wasser wie eine Klinge: {g}/100. Genug, um ein paar km/h rauszuholen.',
       'Mit dem {n} kommt der Speed von allein: {g}/100 Gleiten.',
       'Der {n} hat Biss: {g}/100. Für die genaue Zeit schau in mein Speed-Labor.'],
      ['Der {n} ist nicht für Speed gemacht ({g}/100 Gleiten). Nimm weniger Fläche.',
       'Der {n} ist bequem, nicht schnell: {g}/100 Gleiten. Für km/h brauchst du weniger Fläche.',
       'Mit dem {n} kommst du gut voran… aber nicht schnell: {g}/100 Gleiten.',
       'Der {n} hat zu viel Fläche für Speed: {g}/100 Gleiten. Kleiner läuft besser.',
       'Fürs Rennen ist der {n} etwas schwerfällig: {g}/100 Gleiten. Schau dir kleinere Flügel an.']],
    apprendre: [
      ['Der {n} hebt schon ab ~{v} km/h ab: perfekt, um von der Piouz-Leiter aus zu lernen.',
       'Mit dem {n} reichen zwei Schritte Anlauf: er fliegt ab ~{v} km/h.',
       'Der {n} verzeiht viel: er hebt früh ab (~{v} km/h) und bleibt stabil.',
       'Ideal für den Einstieg, der {n}: ~{v} km/h und du fliegst.',
       'Der {n} ist eine schwimmende Schule: leichter Start bei ~{v} km/h.'],
      ['Der {n} braucht ~{v} km/h zum Abheben: zu schwer für den Anfang. Nimm was Größeres.',
       'Zum Lernen ist der {n} zu anspruchsvoll: ~{v} km/h, bevor er fliegt.',
       'Der {n} kommt später dran! Für den Einstieg brauchst du einen Flügel, der ab 12-13 km/h fliegt.',
       '~{v} km/h zum Abheben mit dem {n}… heb ihn dir für in ein paar Monaten auf.',
       'Der {n} ist ein Flügel für Erfahrene. Für deine ersten Flüge nimm was Größeres.']]}
}
};

// 🧩 ajouts (relectures UX / game design / rider) : « mon aile », message stab chiffré, recherche, résultat du test
window.DOCK_I18N_EXTRA = {
  fr: {mine: '⚖️ Comparer cette aile', mineOn: '⚖️ Aile de référence ✓', mineTip: 'Par exemple ton aile actuelle : en passant aux autres ailes, tu vois ce que tu gagnes ou perds (+11 pts pour tourner, −1 min de session…).', mineOnTip: 'C\'est ton aile de référence : chaque aile affichée est comparée à elle. Clique pour l\'enlever.', vsMine: 'comparé à ta {n}', vsPrev: 'comparé à la {n}', stabMsg: 'Stab {a} → {b} : {dt} pour tourner, {dv} au décollage, {ds} de session.', search: '🔍 Cherche une aile : RSX 1400…', replay: '🔁 Rejouer', pts: 'pts', fitOk: '✅ Faite pour « {m} »', fitNo: '⚠️ Pas faite pour « {m} »', fitAll: 'voir les {k} ailes', fitOnly: 'seulement les adaptées ({k})', pump: '💪 Pump', stall: 'décroche sous {v} km/h', energy: '💪 Énergie pour pumper', pumpNow: '💪 PUMP !', noEnergy: '😮‍💨 Plus d\'énergie, cherche la pente !', trough: '🕳️ dans le creux : tu ralentis', against: '↩️ contre la houle : tu ralentis', pCarve: 'CARVE', pSwell: 'SURF DE HOULE', pSave: 'RATTRAPÉ !', pScore: 'SCORE', newBest: '🏆 NOUVEAU RECORD !', best: 'record : {b}', res3: '⏱ {s} s en l\'air · 🔄 {t} carves · ⚡ pointe {vmax} km/h · 💪 {p} pumps', pFall: '💦 CHUTE !', pCrash: '💥 LA PIOUZ !', onFace: '🏄 dans la pente : tu accélères', slowing: '▼ TU RALENTIS', whyTrough: 'creux', whyAgainst: 'contre la houle', whyTurn: 'virage trop long', settings: 'Réglages', pBigCarve: 'GROS CARVE', pCutback: 'CUTBACK !', pRelance: '+ relance', beatHint: '🎵 ESPACE sur chaque note, HOP au bout de l\'échelle Piouz !', pPerfect: 'PARFAIT !', pGood: 'BIEN', pMiss: 'RATÉ', pLaunch: 'DÉCOLLAGE !', pLaunchTop: 'DÉCOLLAGE PARFAIT !', pPlouf: 'PLOUF ! on recommence', pEarly: 'TROP TÔT', pLate: 'TROP TARD', beatDemo: '👀 Prof. Foil : regarde… pas, pas, pas, HOP !', beatYou: 'À toi !', pMeh: 'BOF', rCool: 'COOL', rGood: 'BIEN', rMeh: 'BOF', rBad: 'AÏE', pAirborne: 'EN L\'AIR !', pumpUpCue: '💪 PUMPE ! PUMPE !', pNoTakeoff: '💦 PAS DÉCOLLÉ, pumpe plus vite !', uPump: 'U foilin\'', begWing: 'Aile débutant', begLent: '🎓 Prêtée par Prof. Foil', learnIntro: 'Tout le monde commence quelque part ! Pas besoin de choisir : je te prête une grande aile débutant, elle vole dès ~{v} km/h. Clique sur « Tester » pour ton premier départ de l\'échelle Piouz.', learnLines: ['Ton aile débutant pardonne beaucoup : elle vole dès ~{v} km/h. À toi de jouer !', 'Grande aile, gros stab : c\'est le kit pour apprendre. On teste le départ de l\'échelle Piouz ?', 'Avec cette aile, deux ou trois pumps suffisent pour décoller. Garde le rythme !', 'Ici, pas de choix à faire : concentre-toi sur le départ et le rythme du pump.'], testFlat: '🏄 Aller sur l\'eau', pWrong: 'MAUVAISE TOUCHE', laneLegend: '↓ appuie (fléchis) · ↑ déleste (relève-toi) · ← → pump en virage · ␣ gros pump avec les bras', pCrush: 'TU ÉCRASES LA PLANCHE, déleste !', pDeckHit: '💥 AÏE, SUR LE BOIS !', pBackDock: 'Retour à l\'échelle Piouz… à la dure', speedUpCue: '💪 PUMPE ! ça ne fatigue pas jusqu\'à {v} km/h', pGo: 'C\'EST PARTI !', kStep: 'pas d\'élan en rythme', kPumpUp: 'pumper pour décoller', kPress: 'appuie', kUnw: 'déleste', kTurn: 'virage', kBig: 'gros pump', kCarve: 'carver', kPump: 'pumper', kFace: 'reste dans la pente', goodPos: '🏄 BIEN PLACÉ ! la vague te pousse', pBreath: '😮‍💨 ESSOUFFLÉ ! tes pumps faiblissent', pHeart200: '💔 200 BPM ! respire…', pTempo: '⏩ TEMPO {p} %', slGates: 'PORTE {i}/{n}', slGate: '✅ PORTE {i}/{n}', slMiss: '❌ RATÉE +2 s', slDone: '🏁 Slalom bouclé en {t} s ({p} s de pénalité)', slDnf: '⏱️ 30 s dépassées : slalom pas fini', slDnfShort: 'PAS FINI', slChrono: 'CHRONO', slBest: 'record : {b} s'},
  en: {mine: '⚖️ Compare this wing', mineOn: '⚖️ Reference wing ✓', mineTip: 'For example your current wing: as you browse other wings, you see what you gain or lose (+11 pts turning, −1 min session…).', mineOnTip: 'This is your reference wing: every wing shown is compared to it. Click to remove.', vsMine: 'compared to your {n}', vsPrev: 'compared to the {n}', stabMsg: 'Stab {a} → {b}: {dt} turning, {dv} take-off, {ds} session.', search: '🔍 Find a wing: RSX 1400…', replay: '🔁 Replay', pts: 'pts', fitOk: '✅ Made for “{m}”', fitNo: '⚠️ Not made for “{m}”', fitAll: 'show all {k} wings', fitOnly: 'only the good fits ({k})', pump: '💪 Pump', stall: 'stalls below {v} km/h', energy: '💪 Pump energy', pumpNow: '💪 PUMP!', noEnergy: '😮‍💨 Out of energy, find the slope!', trough: '🕳️ in the trough: slowing down', against: '↩️ against the swell: slowing down', pCarve: 'CARVE', pSwell: 'SWELL RIDE', pSave: 'SAVED!', pScore: 'SCORE', newBest: '🏆 NEW RECORD!', best: 'best: {b}', res3: '⏱ {s} s in the air · 🔄 {t} carves · ⚡ top {vmax} km/h · 💪 {p} pumps', pFall: '💦 WIPEOUT!', pCrash: '💥 THE PIOUZ!', onFace: '🏄 on the slope: speeding up', slowing: '▼ SLOWING DOWN', whyTrough: 'trough', whyAgainst: 'against the swell', whyTurn: 'turn too long', settings: 'Settings', pBigCarve: 'BIG CARVE', pCutback: 'CUTBACK!', pRelance: '+ speed', beatHint: '🎵 SPACE on each note, HOP at the end of the Piouz ladder!', pPerfect: 'PERFECT!', pGood: 'GOOD', pMiss: 'MISS', pLaunch: 'TAKE-OFF!', pLaunchTop: 'PERFECT TAKE-OFF!', pPlouf: 'SPLASH! try again', pEarly: 'TOO EARLY', pLate: 'TOO LATE', beatDemo: '👀 Prof. Foil: watch… step, step, step, HOP!', beatYou: 'Your turn!', pMeh: 'MEH', rCool: 'COOL', rGood: 'GOOD', rMeh: 'MEH', rBad: 'OUCH', pAirborne: 'AIRBORNE!', pumpUpCue: '💪 PUMP! PUMP!', pNoTakeoff: '💦 NO TAKE-OFF, pump faster!', uPump: 'U foilin\'', begWing: 'Beginner wing', begLent: '🎓 Lent by Prof. Foil', learnIntro: 'Everyone starts somewhere! No need to choose: I\'m lending you a big beginner wing, it flies from ~{v} km/h. Click “Try it” for your first start from the Piouz ladder.', learnLines: ['Your beginner wing is very forgiving: it flies from ~{v} km/h. Your turn!', 'Big wing, big stab: the learning kit. Shall we try the Piouz ladder start?', 'With this wing, two or three pumps are enough to take off. Keep the rhythm!', 'No choice to make here: focus on the start and the pump rhythm.'], testFlat: '🏄 Hit the water', pWrong: 'WRONG KEY', laneLegend: '↓ press (bend) · ↑ unweight (rise) · ← → pump through the turn · ␣ big pump with the arms', pCrush: 'YOU\'RE CRUSHING THE BOARD, unweight!', pDeckHit: '💥 OUCH, ON THE WOOD!', pBackDock: 'Back on the Piouz ladder… the hard way', speedUpCue: '💪 PUMP! no energy used up to {v} km/h', pGo: 'LET\'S GO!', kStep: 'run-up steps in rhythm', kPumpUp: 'pump to take off', kPress: 'press', kUnw: 'unweight', kTurn: 'turn', kBig: 'big pump', kCarve: 'carve', kPump: 'pump', kFace: 'stay on the slope', goodPos: '🏄 GOOD SPOT! the wave pushes you', pBreath: '😮‍💨 OUT OF BREATH! your pumps weaken', pHeart200: '💔 200 BPM! breathe…', pTempo: '⏩ TEMPO {p}%', slGates: 'GATE {i}/{n}', slGate: '✅ GATE {i}/{n}', slMiss: '❌ MISSED +2 s', slDone: '🏁 Slalom done in {t} s ({p} s penalty)', slDnf: '⏱️ Over 30 s: slalom not finished', slDnfShort: 'DNF', slChrono: 'TIME', slBest: 'best: {b} s'},
  es: {mine: '⚖️ Comparar esta ala', mineOn: '⚖️ Ala de referencia ✓', mineTip: 'Márcala como tu ala: las demás alas se compararán con ella (velocidad, resistencia, manejo).', mineOnTip: 'Es tu ala de referencia: cada ala mostrada se compara con ella. Haz clic para quitarla.', vsMine: 'comparada con tu {n}', vsPrev: 'comparada con la {n}', stabMsg: 'Stab {a} → {b}: {dt} para girar, {dv} al despegar, {ds} de sesión.', search: '🔍 Busca un ala: RSX 1400…', replay: '🔁 Repetir', pts: 'pts', fitOk: '✅ Hecha para «{m}»', fitNo: '⚠️ No hecha para «{m}»', fitAll: 'ver las {k} alas', fitOnly: 'solo las adecuadas ({k})', pump: '💪 Pump', stall: 'se cae por debajo de {v} km/h', energy: '💪 Energía para bombear', pumpNow: '💪 ¡PUMP!', noEnergy: '😮‍💨 Sin energía, ¡busca la pendiente!', trough: '🕳️ en el seno: frenas', against: '↩️ contra el swell: frenas', pCarve: 'CARVE', pSwell: 'SURF DE SWELL', pSave: '¡SALVADO!', pScore: 'PUNTOS', newBest: '🏆 ¡NUEVO RÉCORD!', best: 'récord: {b}', res3: '⏱ {s} s en el aire · 🔄 {t} carves · ⚡ punta {vmax} km/h · 💪 {p} pumps', pFall: '💦 ¡CAÍDA!', pCrash: '💥 ¡LA PIOUZ!', onFace: '🏄 en la pendiente: aceleras', slowing: '▼ FRENAS', whyTrough: 'seno', whyAgainst: 'contra el swell', whyTurn: 'giro demasiado largo', settings: 'Ajustes', pBigCarve: 'GRAN CARVE', pCutback: '¡CUTBACK!', pRelance: '+ relanzado', beatHint: '🎵 ESPACIO en cada nota, ¡HOP al final de la escalera Piouz!', pPerfect: '¡PERFECTO!', pGood: 'BIEN', pMiss: 'FALLO', pLaunch: '¡DESPEGUE!', pLaunchTop: '¡DESPEGUE PERFECTO!', pPlouf: '¡PLAF! otra vez', pEarly: 'DEMASIADO PRONTO', pLate: 'DEMASIADO TARDE', beatDemo: '👀 Prof. Foil: mira… paso, paso, paso, ¡HOP!', beatYou: '¡Te toca!', pMeh: 'MEH', rCool: 'COOL', rGood: 'BIEN', rMeh: 'MEH', rBad: 'AY', pAirborne: '¡EN EL AIRE!', pumpUpCue: '💪 ¡BOMBEA! ¡BOMBEA!', pNoTakeoff: '💦 SIN DESPEGUE, ¡bombea más rápido!', uPump: 'U foilin\'', begWing: 'Ala de iniciación', begLent: '🎓 Prestada por Prof. Foil', learnIntro: '¡Todo el mundo empieza por algo! No hace falta elegir: te presto un ala grande de iniciación, vuela desde ~{v} km/h. Pulsa «Probar» para tu primera salida desde la escalera Piouz.', learnLines: ['Tu ala de iniciación perdona mucho: vuela desde ~{v} km/h. ¡Te toca!', 'Ala grande, stab grande: el kit para aprender. ¿Probamos la salida de la escalera Piouz?', 'Con esta ala, dos o tres bombeos bastan para despegar. ¡Mantén el ritmo!', 'Aquí no hay que elegir: concéntrate en la salida y en el ritmo del pump.'], testFlat: '🏄 Al agua', pWrong: 'TECLA EQUIVOCADA', laneLegend: '↓ presiona (flexiona) · ↑ descarga (levántate) · ← → bombeo en giro · ␣ gran bombeo con los brazos', pCrush: '¡APLASTAS LA TABLA, descarga!', pDeckHit: '💥 ¡AY, CONTRA LA MADERA!', pBackDock: 'De vuelta a la escalera Piouz… por las malas', speedUpCue: '💪 ¡BOMBEA! no cansa hasta {v} km/h', pGo: '¡VAMOS!', kStep: 'pasos de impulso en ritmo', kPumpUp: 'bombea para despegar', kPress: 'presiona', kUnw: 'descarga', kTurn: 'giro', kBig: 'gran bombeo', kCarve: 'carvear', kPump: 'bombear', kFace: 'quédate en la pendiente', goodPos: '🏄 ¡BIEN COLOCADO! la ola te empuja', pBreath: '😮‍💨 ¡SIN ALIENTO! tus bombeos flojean', pHeart200: '💔 ¡200 BPM! respira…', pTempo: '⏩ TEMPO {p} %', slGates: 'PUERTA {i}/{n}', slGate: '✅ PUERTA {i}/{n}', slMiss: '❌ FALLADA +2 s', slDone: '🏁 Slalom en {t} s ({p} s de penalización)', slDnf: '⏱️ Más de 30 s: slalom sin terminar', slDnfShort: 'SIN TERMINAR', slChrono: 'CRONO', slBest: 'récord: {b} s'},
  it: {mine: '⚖️ Confronta quest\'ala', mineOn: '⚖️ Ala di riferimento ✓', mineTip: 'Segnala come la tua ala: tutte le altre saranno confrontate con lei (velocità, resistenza, maneggevolezza).', mineOnTip: 'È la tua ala di riferimento: ogni ala mostrata viene confrontata con lei. Clicca per toglierla.', vsMine: 'rispetto alla tua {n}', vsPrev: 'rispetto alla {n}', stabMsg: 'Stab {a} → {b}: {dt} in curva, {dv} al decollo, {ds} di sessione.', search: '🔍 Cerca un\'ala: RSX 1400…', replay: '🔁 Rigioca', pts: 'pt', fitOk: '✅ Fatta per «{m}»', fitNo: '⚠️ Non fatta per «{m}»', fitAll: 'vedi tutte le {k} ali', fitOnly: 'solo le adatte ({k})', pump: '💪 Pump', stall: 'stalla sotto {v} km/h', energy: '💪 Energia per pompare', pumpNow: '💪 PUMP!', noEnergy: '😮‍💨 Niente energia, cerca la pendenza!', trough: '🕳️ nel cavo: rallenti', against: '↩️ contro l\'onda: rallenti', pCarve: 'CARVE', pSwell: 'SURF SULL\'ONDA', pSave: 'SALVATO!', pScore: 'PUNTI', newBest: '🏆 NUOVO RECORD!', best: 'record: {b}', res3: '⏱ {s} s in aria · 🔄 {t} carve · ⚡ punta {vmax} km/h · 💪 {p} pump', pFall: '💦 CADUTA!', pCrash: '💥 LA PIOUZ!', onFace: '🏄 sulla pendenza: acceleri', slowing: '▼ RALLENTI', whyTrough: 'cavo', whyAgainst: 'contro l\'onda', whyTurn: 'curva troppo lunga', settings: 'Impostazioni', pBigCarve: 'GRANDE CARVE', pCutback: 'CUTBACK!', pRelance: '+ rilancio', beatHint: '🎵 SPAZIO su ogni nota, HOP alla fine della scala Piouz!', pPerfect: 'PERFETTO!', pGood: 'BENE', pMiss: 'MANCATO', pLaunch: 'DECOLLO!', pLaunchTop: 'DECOLLO PERFETTO!', pPlouf: 'SPLASH! si riprova', pEarly: 'TROPPO PRESTO', pLate: 'TROPPO TARDI', beatDemo: '👀 Prof. Foil: guarda… passo, passo, passo, HOP!', beatYou: 'Tocca a te!', pMeh: 'MAH', rCool: 'COOL', rGood: 'BENE', rMeh: 'MAH', rBad: 'AHI', pAirborne: 'IN VOLO!', pumpUpCue: '💪 POMPA! POMPA!', pNoTakeoff: '💦 NIENTE DECOLLO, pompa più veloce!', uPump: 'U foilin\'', begWing: 'Ala principiante', begLent: '🎓 Prestata da Prof. Foil', learnIntro: 'Tutti iniziano da qualche parte! Niente scelta: ti presto una grande ala da principiante, vola da ~{v} km/h. Clicca «Prova» per la tua prima partenza dalla scala Piouz.', learnLines: ['La tua ala da principiante perdona molto: vola da ~{v} km/h. Tocca a te!', 'Ala grande, stab grande: il kit per imparare. Proviamo la partenza dalla scala Piouz?', 'Con quest\'ala bastano due o tre pump per decollare. Tieni il ritmo!', 'Qui non c\'è niente da scegliere: concentrati sulla partenza e sul ritmo del pump.'], testFlat: '🏄 In acqua', pWrong: 'TASTO SBAGLIATO', laneLegend: '↓ spingi (piegati) · ↑ alleggerisci (rialzati) · ← → pump in curva · ␣ grande pump con le braccia', pCrush: 'STAI SCHIACCIANDO LA TAVOLA, alleggerisci!', pDeckHit: '💥 AHI, SUL LEGNO!', pBackDock: 'Di nuovo sulla scala Piouz… nel modo duro', speedUpCue: '💪 POMPA! non stanca fino a {v} km/h', pGo: 'SI PARTE!', kStep: 'passi di rincorsa a ritmo', kPumpUp: 'pompa per decollare', kPress: 'spingi', kUnw: 'alleggerisci', kTurn: 'curva', kBig: 'grande pump', kCarve: 'carvare', kPump: 'pompare', kFace: 'resta sulla pendenza', goodPos: '🏄 BEN PIAZZATO! l\'onda ti spinge', pBreath: '😮‍💨 SENZA FIATO! i tuoi pump calano', pHeart200: '💔 200 BPM! respira…', pTempo: '⏩ TEMPO {p} %', slGates: 'PORTA {i}/{n}', slGate: '✅ PORTA {i}/{n}', slMiss: '❌ MANCATA +2 s', slDone: '🏁 Slalom chiuso in {t} s ({p} s di penalità)', slDnf: '⏱️ Oltre 30 s: slalom non finito', slDnfShort: 'NON FINITO', slChrono: 'CRONO', slBest: 'record: {b} s'},
  de: {mine: '⚖️ Diesen Flügel vergleichen', mineOn: '⚖️ Referenzflügel ✓', mineTip: 'Als deinen Flügel markieren: alle anderen Flügel werden mit ihm verglichen (Tempo, Ausdauer, Wendigkeit).', mineOnTip: 'Das ist dein Referenzflügel: jeder angezeigte Flügel wird mit ihm verglichen. Klicken zum Entfernen.', vsMine: 'im Vergleich zu deinem {n}', vsPrev: 'im Vergleich zum {n}', stabMsg: 'Stab {a} → {b}: {dt} beim Kurven, {dv} beim Abheben, {ds} Session.', search: '🔍 Flügel suchen: RSX 1400…', replay: '🔁 Nochmal', pts: 'Pkt', fitOk: '✅ Gemacht für „{m}“', fitNo: '⚠️ Nicht gemacht für „{m}“', fitAll: 'alle {k} Flügel zeigen', fitOnly: 'nur die passenden ({k})', pump: '💪 Pump', stall: 'stallt unter {v} km/h', energy: '💪 Pump-Energie', pumpNow: '💪 PUMP!', noEnergy: '😮‍💨 Keine Energie mehr, such den Hang!', trough: '🕳️ im Wellental: du wirst langsamer', against: '↩️ gegen die Dünung: du wirst langsamer', pCarve: 'CARVE', pSwell: 'DÜNUNGS-RIDE', pSave: 'GERETTET!', pScore: 'PUNKTE', newBest: '🏆 NEUER REKORD!', best: 'Rekord: {b}', res3: '⏱ {s} s in der Luft · 🔄 {t} Carves · ⚡ Spitze {vmax} km/h · 💪 {p} Pumps', pFall: '💦 STURZ!', pCrash: '💥 DIE PIOUZ!', onFace: '🏄 am Hang: du wirst schneller', slowing: '▼ DU WIRST LANGSAMER', whyTrough: 'Wellental', whyAgainst: 'gegen die Dünung', whyTurn: 'Kurve zu lang', settings: 'Einstellungen', pBigCarve: 'GROSSER CARVE', pCutback: 'CUTBACK!', pRelance: '+ Schwung', beatHint: '🎵 LEERTASTE auf jede Note, HOP am Ende der Piouz-Leiter!', pPerfect: 'PERFEKT!', pGood: 'GUT', pMiss: 'DANEBEN', pLaunch: 'ABFLUG!', pLaunchTop: 'PERFEKTER ABFLUG!', pPlouf: 'PLATSCH! nochmal', pEarly: 'ZU FRÜH', pLate: 'ZU SPÄT', beatDemo: '👀 Prof. Foil: schau… Schritt, Schritt, Schritt, HOP!', beatYou: 'Du bist dran!', pMeh: 'NAJA', rCool: 'COOL', rGood: 'GUT', rMeh: 'NAJA', rBad: 'AUA', pAirborne: 'IN DER LUFT!', pumpUpCue: '💪 PUMP! PUMP!', pNoTakeoff: '💦 NICHT ABGEHOBEN, schneller pumpen!', uPump: 'U foilin\'', begWing: 'Einsteiger-Flügel', begLent: '🎓 Geliehen von Prof. Foil', learnIntro: 'Jeder fängt mal an! Du musst nichts wählen: Ich leihe dir einen großen Einsteiger-Flügel, er fliegt ab ~{v} km/h. Klick auf „Testen“ für deinen ersten Dockstart.', learnLines: ['Dein Einsteiger-Flügel verzeiht viel: er fliegt ab ~{v} km/h. Du bist dran!', 'Großer Flügel, großer Stab: das Lern-Kit. Probieren wir den Dockstart?', 'Mit diesem Flügel reichen zwei, drei Pumps zum Abheben. Halte den Rhythmus!', 'Hier gibt es nichts zu wählen: konzentrier dich auf den Start und den Pump-Rhythmus.'], testFlat: '🏄 Aufs Wasser', pWrong: 'FALSCHE TASTE', laneLegend: '↓ drücken (beugen) · ↑ entlasten (aufrichten) · ← → Pump in der Kurve · ␣ großer Pump mit den Armen', pCrush: 'DU DRÜCKST DAS BOARD PLATT, entlaste!', pDeckHit: '💥 AUA, AUFS HOLZ!', pBackDock: 'Zurück auf der Piouz-Leiter… auf die harte Tour', speedUpCue: '💪 PUMPEN! kostet keine Kraft bis {v} km/h', pGo: 'LOS GEHT\'S!', kStep: 'Anlaufschritte im Takt', kPumpUp: 'pumpen zum Abheben', kPress: 'drücken', kUnw: 'entlasten', kTurn: 'Kurve', kBig: 'großer Pump', kCarve: 'carven', kPump: 'pumpen', kFace: 'bleib am Hang', goodPos: '🏄 GUT PLATZIERT! die Welle schiebt dich', pBreath: '😮‍💨 AUSSER ATEM! deine Pumps werden schwächer', pHeart200: '💔 200 BPM! atme…', pTempo: '⏩ TEMPO {p} %', slGates: 'TOR {i}/{n}', slGate: '✅ TOR {i}/{n}', slMiss: '❌ VERPASST +2 s', slDone: '🏁 Slalom in {t} s ({p} s Strafe)', slDnf: '⏱️ Über 30 s: Slalom nicht beendet', slDnfShort: 'NICHT BEENDET', slChrono: 'ZEIT', slBest: 'Rekord: {b} s'}
};

// 📱 mobile : écran « tourne ton téléphone », bouton du départ au doigt
(function(){ const add = {
  fr: {rotTxt: 'Tourne ton téléphone à l\'horizontale : Le Dock se joue à deux pouces.', rotOk: '⛶ Plein écran', kTap: 'TAPE', beatHintTap: '🎵 TAPE sur chaque note, HOP au bout !'},
  en: {rotTxt: 'Turn your phone sideways: The Dock is played with both thumbs.', rotOk: '⛶ Full screen', kTap: 'TAP', beatHintTap: '🎵 TAP each note, HOP at the end!'},
  es: {rotTxt: 'Gira el móvil en horizontal: El Dock se juega con los dos pulgares.', rotOk: '⛶ Pantalla completa', kTap: 'TOCA', beatHintTap: '🎵 TOCA cada nota, ¡HOP al final!'},
  it: {rotTxt: 'Gira il telefono in orizzontale: Il Dock si gioca con due pollici.', rotOk: '⛶ Schermo intero', kTap: 'TOCCA', beatHintTap: '🎵 TOCCA ogni nota, HOP alla fine!'},
  de: {rotTxt: 'Dreh dein Handy quer: Der Dock wird mit beiden Daumen gespielt.', rotOk: '⛶ Vollbild', kTap: 'TIPP', beatHintTap: '🎵 TIPPE jede Note, HOP am Ende!'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🌊 force de houle + 🦶 gros foils (≥ 1300 cm²) qui veulent sortir de l'eau : pied avant, ventilation
(function(){ const add = {
  fr: {kFoot: 'pied avant', footNow: '🦶 PIED AVANT !', pVent: '💨 VENTILÉ !', pNose: '⤵️ TROP D\'APPUI', pTamed: 'FOIL DOMPTÉ !', onBack: '⛰️ dos de la vague : ça freine', whyBack: 'dos de la vague',
    ventTip: 'Gros foil + vitesse : il veut sortir de l\'eau. Appuie sur le pied avant (↓ ou 🦶) quand la planche monte sur le mât.'},
  en: {kFoot: 'front foot', footNow: '🦶 FRONT FOOT!', pVent: '💨 BREACHED!', pNose: '⤵️ TOO MUCH PRESSURE', pTamed: 'FOIL TAMED!', onBack: '⛰️ back of the wave: it slows you', whyBack: 'back of the wave',
    ventTip: 'Big foil + speed: it wants to pop out of the water. Press your front foot (↓ or 🦶) when the board climbs the mast.'},
  es: {kFoot: 'pie delantero', footNow: '🦶 ¡PIE DELANTERO!', pVent: '💨 ¡VENTILADO!', pNose: '⤵️ DEMASIADA PRESIÓN', pTamed: '¡FOIL DOMADO!', onBack: '⛰️ espalda de la ola: te frena', whyBack: 'espalda de la ola',
    ventTip: 'Foil grande + velocidad: quiere salir del agua. Carga el pie delantero (↓ o 🦶) cuando la tabla sube por el mástil.'},
  it: {kFoot: 'piede anteriore', footNow: '🦶 PIEDE ANTERIORE!', pVent: '💨 VENTILATO!', pNose: '⤵️ TROPPA PRESSIONE', pTamed: 'FOIL DOMATO!', onBack: '⛰️ dorso dell\'onda: ti frena', whyBack: 'dorso dell\'onda',
    ventTip: 'Foil grande + velocità: vuole uscire dall\'acqua. Carica il piede anteriore (↓ o 🦶) quando la tavola sale sull\'albero.'},
  de: {kFoot: 'vorderer Fuß', footNow: '🦶 VORDERER FUSS!', pVent: '💨 VENTILIERT!', pNose: '⤵️ ZU VIEL DRUCK', pTamed: 'FOIL GEZÄHMT!', onBack: '⛰️ Wellenrücken: er bremst dich', whyBack: 'Wellenrücken',
    ventTip: 'Großer Foil + Tempo: er will aus dem Wasser. Belaste den vorderen Fuß (↓ oder 🦶), wenn das Board am Mast hochsteigt.'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🌊 shore break devant la plage : alerte à l'approche, chute si on entre dedans
(function(){ const add = {
  fr: {shoreWarn: '⚠️ Shore break : vire !', pShore: '🌊 SHORE BREAK !'},
  en: {shoreWarn: '⚠️ Shore break: turn away!', pShore: '🌊 SHORE BREAK!'},
  es: {shoreWarn: '⚠️ Rompiente de orilla: ¡gira!', pShore: '🌊 ¡ROMPIENTE!'},
  it: {shoreWarn: '⚠️ Shore break: vira!', pShore: '🌊 SHORE BREAK!'},
  de: {shoreWarn: '⚠️ Shorebreak: dreh ab!', pShore: '🌊 SHOREBREAK!'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🔧 corrections de cohérence : échouage sur la plage, limite de zone, badge « exigeante », libellés ARIA
(function(){ const add = {
  fr: {aLeft: 'virer à gauche', aRight: 'virer à droite', aPress: 'appuyer', aUnw: 'délester', aPump: 'pumper', aSearch: 'Chercher une aile', pBeach: '🏖️ ÉCHOUÉ ! le foil touche le fond', beachWarn: '⚠️ Plage : vire !', farWarn: '⚠️ Trop au large, reviens !', pFar: '🧭 TROP LOIN ! on ne voit plus l\'échelle Piouz', fitHard: '✅ mais exigeante pour « {m} »', hardFast: ['La {n} carve fort, mais elle se mérite : elle ne vole qu\'à partir de ~{v} km/h, il faut pumper sans relâche entre les vagues.', 'Vive comme tout, la {n}. Mais à ~{v} km/h au décollage, la moindre mollesse et tu touches l\'eau.'], hardWide: ['La {n} peut carver, mais en très grandes courbes : il lui faut de la place, et à haute vitesse elle veut sortir de l\'eau.', 'Avec la {n}, on enroule large et on garde le pied avant chargé : confortable, pas nerveuse.']},
  en: {aLeft: 'turn left', aRight: 'turn right', aPress: 'press down', aUnw: 'unweight', aPump: 'pump', aSearch: 'Find a wing', pBeach: '🏖️ BEACHED! the foil hit the bottom', beachWarn: '⚠️ Beach: turn away!', farWarn: '⚠️ Too far out, come back!', pFar: '🧭 TOO FAR! the Piouz ladder is out of sight', fitHard: '✅ but demanding for “{m}”', hardFast: ['The {n} carves hard, but you have to earn it: it only flies from ~{v} km/h, so you pump non-stop between waves.', 'Lively as anything, the {n}. But at ~{v} km/h take-off, ease off for a second and you touch down.'], hardWide: ['The {n} can carve, but in very wide arcs: it needs room, and at speed it wants to pop out of the water.', 'On the {n} you draw big lines and keep the front foot loaded: comfortable, not snappy.']},
  es: {aLeft: 'girar a la izquierda', aRight: 'girar a la derecha', aPress: 'cargar', aUnw: 'aligerar', aPump: 'bombear', aSearch: 'Buscar un ala', pBeach: '🏖️ ¡VARADO! el foil toca el fondo', beachWarn: '⚠️ Playa: ¡gira!', farWarn: '⚠️ Demasiado lejos, ¡vuelve!', pFar: '🧭 ¡DEMASIADO LEJOS! ya no se ve la escalera Piouz', fitHard: '✅ pero exigente para «{m}»', hardFast: ['La {n} carvea fuerte, pero hay que ganársela: solo vuela desde ~{v} km/h y toca bombear sin parar entre olas.', 'Vivísima, la {n}. Pero con ~{v} km/h de despegue, te relajas un segundo y tocas el agua.'], hardWide: ['La {n} puede carvear, pero en curvas muy amplias: necesita espacio y a alta velocidad quiere salir del agua.', 'Con la {n} se traza ancho y se carga el pie delantero: cómoda, no nerviosa.']},
  it: {aLeft: 'curva a sinistra', aRight: 'curva a destra', aPress: 'caricare', aUnw: 'alleggerire', aPump: 'pompare', aSearch: 'Cerca un\'ala', pBeach: '🏖️ ARENATO! il foil tocca il fondo', beachWarn: '⚠️ Spiaggia: vira!', farWarn: '⚠️ Troppo al largo, torna!', pFar: '🧭 TROPPO LONTANO! la scala Piouz non si vede più', fitHard: '✅ ma impegnativa per «{m}»', hardFast: ['La {n} carva forte, ma va meritata: vola solo da ~{v} km/h e bisogna pompare senza sosta tra le onde.', 'Vivacissima, la {n}. Ma con ~{v} km/h al decollo, ti rilassi un attimo e tocchi l\'acqua.'], hardWide: ['La {n} può carvare, ma in curve molto ampie: le serve spazio e ad alta velocità vuole uscire dall\'acqua.', 'Con la {n} si disegnano linee larghe e si carica il piede anteriore: comoda, non nervosa.']},
  de: {aLeft: 'nach links', aRight: 'nach rechts', aPress: 'belasten', aUnw: 'entlasten', aPump: 'pumpen', aSearch: 'Flügel suchen', pBeach: '🏖️ GESTRANDET! Der Foil setzt auf', beachWarn: '⚠️ Strand: dreh ab!', farWarn: '⚠️ Zu weit draußen, komm zurück!', pFar: '🧭 ZU WEIT! Die Piouz-Leiter ist außer Sicht', fitHard: '✅ aber anspruchsvoll für „{m}“', hardFast: ['Der {n} carvt kräftig, aber du musst ihn dir verdienen: er fliegt erst ab ~{v} km/h, also pumpst du zwischen den Wellen pausenlos.', 'Sehr lebendig, der {n}. Aber bei ~{v} km/h Abhebetempo reicht eine Sekunde Nachlassen und du setzt auf.'], hardWide: ['Der {n} kann carven, aber nur in sehr weiten Bögen: er braucht Platz und will bei Tempo aus dem Wasser.', 'Mit dem {n} fährst du große Linien und belastest den vorderen Fuß: bequem, nicht giftig.']}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🎯 objectifs de session : titres, et le nom de chaque objectif ({v} km/h, {f} × décollage, {a} {b} {c} m sont remplis par le jeu)
(function(){ const add = {
  fr: {objTitle: 'OBJECTIFS', objWin: 'OBJECTIF !', objNew: 'nouveau !', objSecret: '??? (la Prof a perdu quelque chose près de la plage)', objN: {
    s1: 'Score 5 000', s2: 'Score 12 000', s3: 'Score 20 000', s4: 'Score 50 000', s5: 'Score 100 000', carve: 'Petit carve (50°)', big: 'Gros carve (100°)', cut: 'Cutback (160°)', snake: 'Le serpent : 3 carves alternés', x3: 'Multiplicateur ×3',
    face: 'Dévale la vague à {f} × ta vitesse de décollage', waves: '3 vagues d\'affilée sans toucher l\'eau', foil: 'Attrape les lettres F-O-I-L', pump: 'Attrape les lettres P-U-M-P', shore: 'Frôle le shore break et ressors', tamed: 'Foil dompté au pied avant',
    nofall: 'Zéro chute en 2 min', kiss: 'Bisou à l\'échelle Piouz 💥', tour: 'Fais le tour de l\'échelle Piouz', secret: 'Le foil de la Prof',
    t30: 'Finir le slalom (moins de 30 s)', t25: 'Slalom en moins de 25 s', t21: 'Slalom en moins de 21 s', nopen: '8/8 portes, zéro pénalité', peak: 'Pointe à {v} km/h',
    d1: '{a} m', d2: '{b} m', d3: '{c} m', perf8: 'Mesure parfaite : 8 PARFAIT d\'affilée', zen: 'Cœur zen : finir sous 130 BPM', cardio: 'Cardio : 10 s au-dessus de 180 BPM', tempo: 'Tenir 4 accélérations de tempo',
    p4: '4 PARFAIT au départ', first: 'Décoller du premier coup', pumps: 'Décoller en moins de 3 pumps'}},
  en: {objTitle: 'GOALS', objWin: 'GOAL!', objNew: 'new!', objSecret: '??? (the Prof lost something near the beach)', objN: {
    s1: 'Score 5,000', s2: 'Score 12,000', s3: 'Score 20,000', s4: 'Score 50,000', s5: 'Score 100,000', carve: 'Small carve (50°)', big: 'Big carve (100°)', cut: 'Cutback (160°)', snake: 'The snake: 3 alternating carves', x3: '×3 multiplier',
    face: 'Race down the wave at {f} × your take-off speed', waves: '3 waves in a row without touching down', foil: 'Grab the letters F-O-I-L', pump: 'Grab the letters P-U-M-P', shore: 'Brush the shore break and get out', tamed: 'Foil tamed with the front foot',
    nofall: 'No wipeout for 2 min', kiss: 'Kiss the Piouz ladder 💥', tour: 'Go all the way round the Piouz ladder', secret: 'The Prof\'s foil',
    t30: 'Finish the slalom (under 30 s)', t25: 'Slalom under 25 s', t21: 'Slalom under 21 s', nopen: '8/8 gates, no penalty', peak: 'Top speed {v} km/h',
    d1: '{a} m', d2: '{b} m', d3: '{c} m', perf8: 'Perfect bar: 8 PERFECT in a row', zen: 'Zen heart: finish under 130 BPM', cardio: 'Cardio: 10 s above 180 BPM', tempo: 'Hold 4 tempo speed-ups',
    p4: '4 PERFECT on the run-up', first: 'Take off on the first try', pumps: 'Take off in fewer than 3 pumps'}},
  es: {objTitle: 'OBJETIVOS', objWin: '¡OBJETIVO!', objNew: '¡nuevo!', objSecret: '??? (la Profe perdió algo cerca de la playa)', objN: {
    s1: 'Puntuación 5 000', s2: 'Puntuación 12 000', s3: 'Puntuación 20 000', s4: 'Puntuación 50 000', s5: 'Puntuación 100 000', carve: 'Carve pequeño (50°)', big: 'Gran carve (100°)', cut: 'Cutback (160°)', snake: 'La serpiente: 3 carves alternos', x3: 'Multiplicador ×3',
    face: 'Baja la ola a {f} × tu velocidad de despegue', waves: '3 olas seguidas sin tocar el agua', foil: 'Atrapa las letras F-O-I-L', pump: 'Atrapa las letras P-U-M-P', shore: 'Roza la rompiente y sal', tamed: 'Foil domado con el pie delantero',
    nofall: 'Cero caídas en 2 min', kiss: 'Beso a la escalera Piouz 💥', tour: 'Da la vuelta a la escalera Piouz', secret: 'El foil de la Profe',
    t30: 'Terminar el slalom (menos de 30 s)', t25: 'Slalom en menos de 25 s', t21: 'Slalom en menos de 21 s', nopen: '8/8 puertas, sin penalización', peak: 'Punta de {v} km/h',
    d1: '{a} m', d2: '{b} m', d3: '{c} m', perf8: 'Compás perfecto: 8 PERFECTO seguidos', zen: 'Corazón zen: terminar por debajo de 130 BPM', cardio: 'Cardio: 10 s por encima de 180 BPM', tempo: 'Aguantar 4 aceleraciones de tempo',
    p4: '4 PERFECTO en la salida', first: 'Despegar a la primera', pumps: 'Despegar con menos de 3 bombeos'}},
  it: {objTitle: 'OBIETTIVI', objWin: 'OBIETTIVO!', objNew: 'nuovo!', objSecret: '??? (la Prof ha perso qualcosa vicino alla spiaggia)', objN: {
    s1: 'Punteggio 5 000', s2: 'Punteggio 12 000', s3: 'Punteggio 20 000', s4: 'Punteggio 50 000', s5: 'Punteggio 100 000', carve: 'Piccolo carve (50°)', big: 'Grande carve (100°)', cut: 'Cutback (160°)', snake: 'Il serpente: 3 carve alternati', x3: 'Moltiplicatore ×3',
    face: 'Scendi l\'onda a {f} × la tua velocità di decollo', waves: '3 onde di fila senza toccare l\'acqua', foil: 'Prendi le lettere F-O-I-L', pump: 'Prendi le lettere P-U-M-P', shore: 'Sfiora lo shore break ed esci', tamed: 'Foil domato col piede anteriore',
    nofall: 'Zero cadute in 2 min', kiss: 'Bacio alla scala Piouz 💥', tour: 'Fai il giro della scala Piouz', secret: 'Il foil della Prof',
    t30: 'Finire lo slalom (meno di 30 s)', t25: 'Slalom in meno di 25 s', t21: 'Slalom in meno di 21 s', nopen: '8/8 porte, zero penalità', peak: 'Punta a {v} km/h',
    d1: '{a} m', d2: '{b} m', d3: '{c} m', perf8: 'Battuta perfetta: 8 PERFETTO di fila', zen: 'Cuore zen: finire sotto i 130 BPM', cardio: 'Cardio: 10 s sopra i 180 BPM', tempo: 'Reggere 4 accelerazioni di tempo',
    p4: '4 PERFETTO alla partenza', first: 'Decollare al primo colpo', pumps: 'Decollare con meno di 3 pompate'}},
  de: {objTitle: 'ZIELE', objWin: 'ZIEL!', objNew: 'neu!', objSecret: '??? (die Prof hat am Strand etwas verloren)', objN: {
    s1: 'Punktzahl 5 000', s2: 'Punktzahl 12 000', s3: 'Punktzahl 20 000', s4: 'Punktzahl 50 000', s5: 'Punktzahl 100 000', carve: 'Kleiner Carve (50°)', big: 'Großer Carve (100°)', cut: 'Cutback (160°)', snake: 'Die Schlange: 3 Carves im Wechsel', x3: 'Multiplikator ×3',
    face: 'Fahr die Welle runter mit {f} × deinem Abhebetempo', waves: '3 Wellen am Stück ohne Aufsetzen', foil: 'Schnapp dir die Buchstaben F-O-I-L', pump: 'Schnapp dir die Buchstaben P-U-M-P', shore: 'Streif den Shorebreak und komm raus', tamed: 'Foil gezähmt mit dem vorderen Fuß',
    nofall: 'Kein Sturz in 2 min', kiss: 'Küsschen für die Piouz-Leiter 💥', tour: 'Einmal ganz um die Piouz-Leiter', secret: 'Das Foil der Professorin',
    t30: 'Slalom beenden (unter 30 s)', t25: 'Slalom unter 25 s', t21: 'Slalom unter 21 s', nopen: '8/8 Tore, keine Strafe', peak: 'Spitze {v} km/h',
    d1: '{a} m', d2: '{b} m', d3: '{c} m', perf8: 'Perfekter Takt: 8 PERFEKT am Stück', zen: 'Zen-Herz: unter 130 BPM ins Ziel', cardio: 'Cardio: 10 s über 180 BPM', tempo: '4 Tempo-Steigerungen durchhalten',
    p4: '4 PERFEKT beim Anlauf', first: 'Beim ersten Versuch abheben', pumps: 'Mit weniger als 3 Pumps abheben'}}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🏁 carte de fin : titre explicite
(function(){ const add = {
  fr: {endSession: '⏱ Fin de la session : 2 min de vol', endSlalom: '🏁 Slalom terminé', endSlalomDnf: '⏱ 30 s écoulées', endHint: '🔁 Rejouer, ou ↩ revenir au menu principal pour changer d\'aile'},
  en: {endSession: '⏱ Session over: 2 min of flight', endSlalom: '🏁 Slalom finished', endSlalomDnf: '⏱ 30 s up', endHint: '🔁 Replay, or ↩ back to main menu to change wing'},
  es: {endSession: '⏱ Fin de la sesión: 2 min de vuelo', endSlalom: '🏁 Slalom terminado', endSlalomDnf: '⏱ 30 s agotados', endHint: '🔁 Repetir, o ↩ volver al menú principal para cambiar de ala'},
  it: {endSession: '⏱ Fine sessione: 2 min di volo', endSlalom: '🏁 Slalom finito', endSlalomDnf: '⏱ 30 s scaduti', endHint: '🔁 Rigioca, o ↩ torna al menu principale per cambiare ala'},
  de: {endSession: '⏱ Session vorbei: 2 Min. Flug', endSlalom: '🏁 Slalom geschafft', endSlalomDnf: '⏱ 30 s vorbei', endHint: '🔁 Nochmal, oder ↩ zurück zum Hauptmenü, um den Flügel zu wechseln'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 📲 partage en story + 🌊 lecture de houle (stat sur 100, séries, conseils du Prof)
(function(){ const add = {
  fr: {lbStreak: '🔥 {n} jours d\'affilée', lbStreak1: '🔥 Jour 1 : reviens demain pour lancer ta série', lbStreakKeep: '🔥 {n} jours : rejoue aujourd\'hui', lbStreakBroke: 'Ta série de {b} jours s\'est arrêtée, c\'est reparti : 🔥 jour 1', lbYday: '👑 Hier : @{p} {s} · {w}', lbNext: '⏳ Nouveau défi dans {t}', lbHM: '{h} h {m}', lbMin: '{m} min', shDefi: '🏆 DÉFI DU JOUR', shRank: '{n}e aujourd\'hui', shBeatMe: 'Bats-moi sur simulator.foil-house.com/dock.html', shDefiText: '{v} au défi du jour du Dock. Bats-moi !', lbEShort: 'Envoi trop tôt : la partie doit durer ses 2 minutes.', lbEExpired: 'Ticket expiré (partie trop longue, mise en pause, ou page ouverte depuis hier) : relance une partie.', lbEImpl: 'Score hors des limites du classement, pas enregistré. Si c\'est une vraie partie, écris-nous en message privé Insta à @foilhouse 🙏', lbEReserved: 'Ce pseudo est réservé à l\'équipe : entre le code maison.', lbECode: 'Code maison incorrect.', lbETaken: 'Pseudo déjà pris aujourd\'hui depuis un autre appareil ou navigateur : choisis-en un autre (il se libère demain).', lbEMany: 'Trop de pseudos différents depuis ce réseau aujourd\'hui (3 au plus) : reprends un pseudo déjà utilisé.', lbEDay: 'Limite de parties classées du jour atteinte sur ce réseau : reviens demain.', lbERate: 'Trop d\'envois en 10 minutes : attends un peu.', lbEOff: 'Classement injoignable : ta partie compte pour toi, réessaie plus tard.', lbEWing: 'Aile inconnue du classement : recharge la page.', lbENoTicket: 'Pas de ticket pour cette partie (classement désactivé au départ) : la prochaine comptera.', lbPriv: 'Seuls ton pseudo, ton score et ton aile sont publiés. Pour les effacer : message privé Insta à @foilhouse.', lbPrivLink: 'Confidentialité', lbCode: 'code maison', lbAs: 'Tu joues en tant que @{p}', lbChange: 'changer', lbForget: 'oublier mon pseudo', lbForgot: 'Pseudo oublié : il te sera redemandé à la prochaine partie.', lbSee: 'Voir le classement', lbSeeShort: 'voir', lbSideOne: '🏆 1er @{p} {s}', lbFirstShort: '🏆 Sois le premier !', lbSideT: '🏆 Défi du jour · {d}', lbMine: 'Ton meilleur : {s} ({r})', lbSideWing: 'Meilleur du jour avec la {w} : {s} par @{p}', lbWingNone: 'Personne avec la {w} aujourd\'hui : à toi !', lbRetry: '🔁 Retenter le défi', lbSeeAll: '📋 Voir tout le classement', lbOrd: '{n}e', lbYou: 'toi', lbFirstPlace: '1er aujourd\'hui 👑', lbGap: 'Plus que {d} pts pour la {p} place 🔥', lbBeatProf: 'Tu bats la Prof Foil de {d} !', lbToProf: 'Plus que {d} pts pour battre la Prof Foil', lbToRec: 'Record de cette mer à {d} pts', lbRecBeat: '🏅 Record de cette mer !', lbNoRank: 'Jouer sans classement', lbJoin: '🏆 Participer au classement', lbOffNote: 'Classement désactivé : tu peux le réactiver depuis 🏆 Classement.', lbBanner: '🏆 Défi du jour', lbBannerRec: 'record {s}', lbSentChk: '✅ Score envoyé · {r}e du jour', lbAll: 'Tous les temps', lbRecord: '🏅 Record de cette mer : {s} par @{p}', lbFirst: '🏆 Sois le premier aujourd\'hui !', lbProf: 'Score de la Prof Foil', lbProfTip: 'Référence à battre, calculée d\'après les conditions du jour (pas un joueur)', lbInsta: 'Mets ton pseudo Instagram : on partage les meilleurs scores en story 📸 Pas besoin de compte, c\'est juste un pseudo.', lbCond: "🏆 Défi du {d} : conditions", lbSea: {"longue": ["longue houle tranquille", "grosse houle longue"], "boost2": ["boost doublé sur petite houle", "boost doublé sur grosse houle"], "serie": ["une série surprise arrive", "grosse série au large"], "huile": ["mer d'huile puis ça rentre", "mer d'huile puis ça rentre fort"], "dauphins": ["petite houle avec les dauphins", "grosse houle avec les dauphins"], "brume": ["petite houle dans la brume", "grosse houle dans la brume"], "aucun": ["petite houle {t}", "grosse houle {t}"]}, lbSeaT: {"matin": "du matin", "midi": "de midi", "coucher": "du soir"}, lbTods: {"matin": "🌅 matin", "midi": "☀️ midi", "coucher": "🌇 coucher de soleil"}, lbSeries: "séries toutes les {p} s", lbBuoy: "⚡ bouée boost à {m} m", lbMods: {"longue": ["🌊 Houle longue", "des séries plus espacées : prends ton temps pour remonter"], "boost2": ["⚡ Boost x2", "le boost Source dure deux fois plus longtemps"], "serie": ["🌊 Série surprise", "la houle forcit à 1 min de vol"], "huile": ["🪞 Mer d'huile puis ça rentre", "ça commence calme, la houle monte à 30 s"], "dauphins": ["🐬 Dauphins tout près", "les dauphins jouent près du bord aujourd'hui"], "brume": ["🌫️ Brume légère", "on voit moins loin : lis bien la houle"], "aucun": ["😎 Conditions classiques", "rien de spécial : à toi de jouer"]}, lbWings: 'Les ailes du jour', lbWingBest: '🥇 meilleur score ({s})', lbWingN: '× {n} dans le top', lbReplay: 'Ce score a déjà été envoyé : rejoue le défi pour un nouveau.', lbBtn: '🏆 Classement', lbTitle: '🏆 Défi du jour', lbRule: 'Même houle et même hasard pour tout le monde, 2 min de vol. Choisis ton aile dans le garage : c\'est ta stratégie !', lbWing: 'Ton aile', lbWave: 'Houle', lbToday: 'Aujourd\'hui', lbWeek: '7 jours', lbPlay: '▶ Jouer le défi', lbPseudo: '@ton_pseudo_insta', lbSend: '🏆 Envoyer mon score', lbSeeTop: '📋 Voir le classement', lbEmpty: 'Personne encore : sois le premier !', lbOff: 'Classement indisponible : réessaie plus tard.', lbBadPseudo: 'Ce pseudo n\'est pas accepté : lettres, chiffres, point ou tiret bas, sans insulte.', lbTaken: 'Ce pseudo est déjà pris aujourd\'hui : choisis-en un autre.', lbRate: 'Trop d\'envois : attends quelques minutes.', lbRefused: 'Score refusé par le classement.', lbPrivacy: 'Publiés : ton pseudo, ton score et ton aile. Rien d\'autre, supprimable sur demande.', shareBtn: '📲 Partager ma session', shareSaved: 'Image enregistrée : ajoute-la à ta story Instagram', shareCta: '🎮 Joue au Dock : lien dans la bio de @polofoil', shareBeat: 'Bats mon score !', shareText: '{v} au Dock avec la {n}. Bats mon score !', shDist: 'DISTANCE',
    readLbl: 'Lecture de houle', readShort: 'Houle', readW: ['tu subis la vague : regarde-la arriver', 'tu commences à la sentir', 'tu lis la houle comme un livre'], setSoon: '🌊 Série au large', setNow: '🌊🌊 SÉRIE !', pSet: 'SÉRIE SURFÉE',
    kRead: 'lis la houle : place-toi devant la crête', readTip: 'Lis la houle : regarde la vague arriver et place-toi devant la crête. Une série plus grosse arrive toutes les 25 s.',
    readLines: ['Avec la {n}, tout se joue à la lecture : regarde la vague arriver, place-toi devant la crête, et laisse-la te pousser.', 'Un conseil pour la {n} : guette les séries au large. Deux ou trois vagues plus grosses, et c\'est là qu\'on marque.']},
  en: {lbStreak: '🔥 {n} days in a row', lbStreak1: '🔥 Day 1: come back tomorrow to start a streak', lbStreakKeep: '🔥 {n} days: play today to keep it', lbStreakBroke: 'Your {b}-day streak ended. Fresh start: 🔥 day 1', lbYday: '👑 Yesterday: @{p} {s} · {w}', lbNext: '⏳ New challenge in {t}', lbHM: '{h}h {m}m', lbMin: '{m} min', shDefi: '🏆 DAILY CHALLENGE', shRank: '#{n} today', shBeatMe: 'Beat me at simulator.foil-house.com/dock.html', shDefiText: '{v} in today\'s Dock challenge. Beat me!', lbEShort: 'Sent too early: the run must last its full 2 minutes.', lbEExpired: 'Ticket expired (run too long, paused, or page open since yesterday): start a new run.', lbEImpl: 'Score outside the leaderboard limits, not saved. If it was a real run, DM us on Insta at @foilhouse 🙏', lbEReserved: 'This nickname is reserved for the team: enter the house code.', lbECode: 'Wrong house code.', lbETaken: 'Nickname already taken today from another device or browser: pick another one (it frees up tomorrow).', lbEMany: 'Too many different nicknames from this network today (3 max): reuse one you already played with.', lbEDay: 'Today\'s limit of ranked runs reached on this network: come back tomorrow.', lbERate: 'Too many sends in 10 minutes: wait a bit.', lbEOff: 'Leaderboard unreachable: your run still counts for you, try again later.', lbEWing: 'Wing unknown to the leaderboard: reload the page.', lbENoTicket: 'No ticket for this run (leaderboard was off at the start): the next one will count.', lbPriv: 'Only your nickname, score and wing are published. To remove them: DM @foilhouse on Instagram.', lbPrivLink: 'Privacy', lbCode: 'house code', lbAs: 'You\'re playing as @{p}', lbChange: 'change', lbForget: 'forget my name', lbForgot: 'Name forgotten: you\'ll be asked again next game.', lbSee: 'See the leaderboard', lbSeeShort: 'see', lbSideOne: '🏆 1st @{p} {s}', lbFirstShort: '🏆 Be the first!', lbSideT: '🏆 Daily challenge · {d}', lbMine: 'Your best: {s} (#{r})', lbSideWing: 'Today\'s best with the {w}: {s} by @{p}', lbWingNone: 'Nobody on the {w} today: your turn!', lbRetry: '🔁 Retry the challenge', lbSeeAll: '📋 See the full leaderboard', lbOrd: '{n}', lbYou: 'you', lbFirstPlace: '1st today 👑', lbGap: 'Only {d} pts to reach #{p} 🔥', lbBeatProf: 'You beat Prof Foil by {d}!', lbToProf: 'Only {d} pts to beat Prof Foil', lbToRec: 'Record for this sea is {d} pts away', lbRecBeat: '🏅 Record for this sea!', lbNoRank: 'Play without leaderboard', lbJoin: '🏆 Join the leaderboard', lbOffNote: 'Leaderboard off: turn it back on from 🏆 Leaderboard.', lbBanner: '🏆 Daily challenge', lbBannerRec: 'record {s}', lbSentChk: '✅ Score sent · #{r} today', lbAll: 'All time', lbRecord: '🏅 Record for this sea: {s} by @{p}', lbFirst: '🏆 Be the first today!', lbProf: 'Prof Foil\'s score', lbProfTip: 'Score to beat, worked out from today\'s conditions (not a player)', lbInsta: 'Use your Instagram handle: we share the best scores in our story 📸 No account needed, it\'s just a nickname.', lbCond: "🏆 Challenge of {d}: conditions", lbSea: {"longue": ["long, gentle swell", "big long-period swell"], "boost2": ["double boost on a small swell", "double boost on a big swell"], "serie": ["a surprise set is coming", "big set out the back"], "huile": ["glassy, then it picks up", "glassy, then it really picks up"], "dauphins": ["small swell with dolphins", "big swell with dolphins"], "brume": ["small swell in the mist", "big swell in the mist"], "aucun": ["small {t} swell", "big {t} swell"]}, lbSeaT: {"matin": "morning", "midi": "midday", "coucher": "evening"}, lbTods: {"matin": "🌅 morning", "midi": "☀️ midday", "coucher": "🌇 sunset"}, lbSeries: "sets every {p} s", lbBuoy: "⚡ boost buoy at {m} m", lbMods: {"longue": ["🌊 Long swell", "sets further apart: take your time heading out"], "boost2": ["⚡ Boost x2", "the Source boost lasts twice as long"], "serie": ["🌊 Surprise set", "the swell picks up after 1 min of flight"], "huile": ["🪞 Glassy, then it builds", "calm start, the swell builds at 30 s"], "dauphins": ["🐬 Dolphins up close", "the dolphins play near the shore today"], "brume": ["🌫️ Light haze", "you see less far: read the swell well"], "aucun": ["😎 Classic conditions", "nothing special: your turn"]}, lbWings: 'Wings of the day', lbWingBest: '🥇 best score ({s})', lbWingN: '× {n} in the top', lbReplay: 'This score was already sent: replay the challenge for a new one.', lbBtn: '🏆 Leaderboard', lbTitle: '🏆 Daily challenge', lbRule: 'Same swell and same luck for everyone, 2 min of flight. Pick your wing in the garage: that\'s your strategy!', lbWing: 'Your wing', lbWave: 'Swell', lbToday: 'Today', lbWeek: '7 days', lbPlay: '▶ Play the challenge', lbPseudo: '@your_insta_handle', lbSend: '🏆 Send my score', lbSeeTop: '📋 See the leaderboard', lbEmpty: 'Nobody yet: be the first!', lbOff: 'Leaderboard unavailable: try again later.', lbBadPseudo: 'This nickname isn\'t accepted: letters, digits, dot or underscore, no insults.', lbTaken: 'This nickname is already taken today: pick another one.', lbRate: 'Too many sends: wait a few minutes.', lbRefused: 'Score refused by the leaderboard.', lbPrivacy: 'Published: your nickname, score and wing. Nothing else, removable on request.', shareBtn: '📲 Share my session', shareSaved: 'Image saved: add it to your Instagram story', shareCta: '🎮 Play The Dock: link in @polofoil\'s bio', shareBeat: 'Beat my score!', shareText: '{v} on The Dock with the {n}. Beat my score!', shDist: 'DISTANCE',
    readLbl: 'Swell reading', readShort: 'Swell', readW: ['the wave is bossing you: watch it come', 'you are starting to feel it', 'you read the swell like a book'], setSoon: '🌊 Set out the back', setNow: '🌊🌊 SET!', pSet: 'SET SURFED',
    kRead: 'read the swell: get ahead of the crest', readTip: 'Read the swell: watch the wave come and get ahead of the crest. A bigger set rolls in every 25 s.',
    readLines: ['With the {n}, it is all about reading: watch the wave come, get ahead of the crest, and let it push you.', 'A tip for the {n}: look out the back for sets. Two or three bigger waves, and that is where you score.']},
  es: {lbStreak: '🔥 {n} días seguidos', lbStreak1: '🔥 Día 1: vuelve mañana para empezar tu racha', lbStreakKeep: '🔥 {n} días: juega hoy para seguir', lbStreakBroke: 'Tu racha de {b} días se cortó. Empiezas de nuevo: 🔥 día 1', lbYday: '👑 Ayer: @{p} {s} · {w}', lbNext: '⏳ Nuevo reto en {t}', lbHM: '{h} h {m}', lbMin: '{m} min', shDefi: '🏆 RETO DEL DÍA', shRank: '{n}.º hoy', shBeatMe: 'Gáname en simulator.foil-house.com/dock.html', shDefiText: '{v} en el reto del día del Dock. ¡Gáname!', lbEShort: 'Enviado demasiado pronto: la partida debe durar sus 2 minutos.', lbEExpired: 'Ticket caducado (partida demasiado larga, en pausa o página abierta desde ayer): empieza otra partida.', lbEImpl: 'Puntuación fuera de los límites del ranking, no guardada. Si fue una partida real, escríbenos por mensaje privado en Insta a @foilhouse 🙏', lbEReserved: 'Este apodo está reservado al equipo: introduce el código de la casa.', lbECode: 'Código de la casa incorrecto.', lbETaken: 'Apodo ya usado hoy desde otro dispositivo o navegador: elige otro (se libera mañana).', lbEMany: 'Demasiados apodos distintos desde esta red hoy (3 como máximo): reutiliza uno que ya hayas usado.', lbEDay: 'Límite de partidas clasificadas de hoy alcanzado en esta red: vuelve mañana.', lbERate: 'Demasiados envíos en 10 minutos: espera un poco.', lbEOff: 'Clasificación inaccesible: tu partida cuenta para ti, inténtalo más tarde.', lbEWing: 'Ala desconocida para la clasificación: recarga la página.', lbENoTicket: 'Sin ticket para esta partida (clasificación desactivada al empezar): la próxima contará.', lbPriv: 'Solo se publican tu apodo, tu puntuación y tu ala. Para borrarlos: mensaje privado a @foilhouse en Instagram.', lbPrivLink: 'Privacidad', lbCode: 'código de la casa', lbAs: 'Juegas como @{p}', lbChange: 'cambiar', lbForget: 'olvidar mi usuario', lbForgot: 'Usuario olvidado: te lo pediremos en la próxima partida.', lbSee: 'Ver la clasificación', lbSeeShort: 'ver', lbSideOne: '🏆 1.º @{p} {s}', lbFirstShort: '🏆 ¡Sé el primero!', lbSideT: '🏆 Reto del día · {d}', lbMine: 'Tu mejor: {s} ({r})', lbSideWing: 'Mejor del día con la {w}: {s} de @{p}', lbWingNone: 'Nadie con la {w} hoy: ¡te toca!', lbRetry: '🔁 Reintentar el reto', lbSeeAll: '📋 Ver toda la clasificación', lbOrd: '{n}.º', lbYou: 'tú', lbFirstPlace: '1.º hoy 👑', lbGap: 'Solo {d} pts para el {p} puesto 🔥', lbBeatProf: '¡Superas a la Profe Foil por {d}!', lbToProf: 'Solo {d} pts para superar a la Profe Foil', lbToRec: 'El récord de este mar está a {d} pts', lbRecBeat: '🏅 ¡Récord de este mar!', lbNoRank: 'Jugar sin clasificación', lbJoin: '🏆 Entrar en la clasificación', lbOffNote: 'Clasificación desactivada: puedes reactivarla desde 🏆 Clasificación.', lbBanner: '🏆 Reto del día', lbBannerRec: 'récord {s}', lbSentChk: '✅ Puntuación enviada · {r}.º del día', lbAll: 'Histórico', lbRecord: '🏅 Récord de este mar: {s} por @{p}', lbFirst: '🏆 ¡Sé el primero hoy!', lbProf: 'Puntuación de la Profe Foil', lbProfTip: 'Referencia a batir, calculada según las condiciones del día (no es un jugador)', lbInsta: 'Pon tu usuario de Instagram: compartimos las mejores puntuaciones en stories 📸 No hace falta cuenta, es solo un apodo.', lbCond: "🏆 Reto del {d}: condiciones", lbSea: {"longue": ["mar de fondo suave", "gran mar de fondo"], "boost2": ["boost doble con ola pequeña", "boost doble con ola grande"], "serie": ["llega una serie sorpresa", "gran serie mar adentro"], "huile": ["mar en calma y luego entra", "mar en calma y luego entra fuerte"], "dauphins": ["ola pequeña con delfines", "ola grande con delfines"], "brume": ["ola pequeña en la bruma", "ola grande en la bruma"], "aucun": ["ola pequeña {t}", "ola grande {t}"]}, lbSeaT: {"matin": "de la mañana", "midi": "de mediodía", "coucher": "de la tarde"}, lbTods: {"matin": "🌅 mañana", "midi": "☀️ mediodía", "coucher": "🌇 atardecer"}, lbSeries: "series cada {p} s", lbBuoy: "⚡ boya boost a {m} m", lbMods: {"longue": ["🌊 Oleaje largo", "series más espaciadas: tómate tu tiempo para salir"], "boost2": ["⚡ Boost x2", "el boost Source dura el doble"], "serie": ["🌊 Serie sorpresa", "el oleaje sube al minuto de vuelo"], "huile": ["🪞 Mar de aceite y luego entra", "empieza en calma, el oleaje sube a los 30 s"], "dauphins": ["🐬 Delfines muy cerca", "hoy los delfines juegan cerca de la orilla"], "brume": ["🌫️ Bruma ligera", "se ve menos lejos: lee bien el oleaje"], "aucun": ["😎 Condiciones clásicas", "nada especial: te toca"]}, lbWings: 'Las alas del día', lbWingBest: '🥇 mejor puntuación ({s})', lbWingN: '× {n} en el top', lbReplay: 'Esta puntuación ya se envió: vuelve a jugar el reto.', lbBtn: '🏆 Clasificación', lbTitle: '🏆 Reto del día', lbRule: 'Mismo oleaje y misma suerte para todos, 2 min de vuelo. Elige tu ala en el garaje: ¡es tu estrategia!', lbWing: 'Tu ala', lbWave: 'Oleaje', lbToday: 'Hoy', lbWeek: '7 días', lbPlay: '▶ Jugar el reto', lbPseudo: '@tu_usuario_insta', lbSend: '🏆 Enviar mi puntuación', lbSeeTop: '📋 Ver la clasificación', lbEmpty: 'Nadie todavía: ¡sé el primero!', lbOff: 'Clasificación no disponible: inténtalo más tarde.', lbBadPseudo: 'Este apodo no se acepta: letras, cifras, punto o guion bajo, sin insultos.', lbTaken: 'Este apodo ya está cogido hoy: elige otro.', lbRate: 'Demasiados envíos: espera unos minutos.', lbRefused: 'Puntuación rechazada por la clasificación.', lbPrivacy: 'Se publican tu apodo, tu puntuación y tu ala. Nada más, se puede borrar si lo pides.', shareBtn: '📲 Compartir mi sesión', shareSaved: 'Imagen guardada: añádela a tu historia de Instagram', shareCta: '🎮 Juega a El Dock: enlace en la bio de @polofoil', shareBeat: '¡Supera mi puntuación!', shareText: '{v} en El Dock con la {n}. ¡Supera mi puntuación!', shDist: 'DISTANCIA',
    readLbl: 'Lectura del swell', readShort: 'Swell', readW: ['la ola te domina: mírala llegar', 'empiezas a sentirla', 'lees el swell como un libro'], setSoon: '🌊 Serie al fondo', setNow: '🌊🌊 ¡SERIE!', pSet: 'SERIE SURFEADA',
    kRead: 'lee el swell: colócate delante de la cresta', readTip: 'Lee el swell: mira llegar la ola y colócate delante de la cresta. Cada 25 s llega una serie más grande.',
    readLines: ['Con la {n}, todo está en la lectura: mira llegar la ola, colócate delante de la cresta y deja que te empuje.', 'Un consejo para la {n}: vigila las series al fondo. Dos o tres olas más grandes, y ahí es donde se puntúa.']},
  it: {lbStreak: '🔥 {n} giorni di fila', lbStreak1: '🔥 Giorno 1: torna domani per iniziare la serie', lbStreakKeep: '🔥 {n} giorni: gioca oggi', lbStreakBroke: 'La tua serie di {b} giorni si è fermata. Si riparte: 🔥 giorno 1', lbYday: '👑 Ieri: @{p} {s} · {w}', lbNext: '⏳ Nuova sfida tra {t}', lbHM: '{h} h {m}', lbMin: '{m} min', shDefi: '🏆 SFIDA DEL GIORNO', shRank: '{n}° oggi', shBeatMe: 'Battimi su simulator.foil-house.com/dock.html', shDefiText: '{v} nella sfida del giorno del Dock. Battimi!', lbEShort: 'Inviato troppo presto: la partita deve durare i suoi 2 minuti.', lbEExpired: 'Ticket scaduto (partita troppo lunga, in pausa o pagina aperta da ieri): avvia un\'altra partita.', lbEImpl: 'Punteggio fuori dai limiti della classifica, non salvato. Se era una partita vera, scrivici in privato su Insta a @foilhouse 🙏', lbEReserved: 'Questo nome è riservato alla squadra: inserisci il codice di casa.', lbECode: 'Codice di casa errato.', lbETaken: 'Nome già preso oggi da un altro dispositivo o browser: scegline un altro (si libera domani).', lbEMany: 'Troppi nomi diversi da questa rete oggi (massimo 3): riusa un nome già usato.', lbEDay: 'Limite di partite in classifica di oggi raggiunto su questa rete: torna domani.', lbERate: 'Troppi invii in 10 minuti: aspetta un po\'.', lbEOff: 'Classifica irraggiungibile: la partita conta per te, riprova più tardi.', lbEWing: 'Ala sconosciuta alla classifica: ricarica la pagina.', lbENoTicket: 'Nessun ticket per questa partita (classifica disattivata all\'inizio): la prossima conterà.', lbPriv: 'Vengono pubblicati solo il tuo nickname, il punteggio e l\'ala. Per cancellarli: messaggio privato a @foilhouse su Instagram.', lbPrivLink: 'Privacy', lbCode: 'codice di casa', lbAs: 'Giochi come @{p}', lbChange: 'cambia', lbForget: 'dimentica il mio nome', lbForgot: 'Nome dimenticato: te lo chiederemo alla prossima partita.', lbSee: 'Vedi la classifica', lbSeeShort: 'vedi', lbSideOne: '🏆 1° @{p} {s}', lbFirstShort: '🏆 Sii il primo!', lbSideT: '🏆 Sfida del giorno · {d}', lbMine: 'Il tuo migliore: {s} ({r})', lbSideWing: 'Migliore di oggi con la {w}: {s} di @{p}', lbWingNone: 'Nessuno con la {w} oggi: tocca a te!', lbRetry: '🔁 Riprova la sfida', lbSeeAll: '📋 Vedi tutta la classifica', lbOrd: '{n}°', lbYou: 'tu', lbFirstPlace: '1° oggi 👑', lbGap: 'Solo {d} pt per il {p} posto 🔥', lbBeatProf: 'Batti la Prof Foil di {d}!', lbToProf: 'Solo {d} pt per battere la Prof Foil', lbToRec: 'Record di questo mare a {d} pt', lbRecBeat: '🏅 Record di questo mare!', lbNoRank: 'Gioca senza classifica', lbJoin: '🏆 Entra in classifica', lbOffNote: 'Classifica disattivata: puoi riattivarla da 🏆 Classifica.', lbBanner: '🏆 Sfida del giorno', lbBannerRec: 'record {s}', lbSentChk: '✅ Punteggio inviato · {r}° di oggi', lbAll: 'Di sempre', lbRecord: '🏅 Record di questo mare: {s} di @{p}', lbFirst: '🏆 Sii il primo oggi!', lbProf: 'Punteggio della Prof Foil', lbProfTip: 'Riferimento da battere, calcolato dalle condizioni del giorno (non è un giocatore)', lbInsta: 'Metti il tuo nome Instagram: condividiamo i migliori punteggi nelle storie 📸 Non serve un account, è solo un nickname.', lbCond: "🏆 Sfida del {d}: condizioni", lbSea: {"longue": ["onda lunga e dolce", "grande onda lunga"], "boost2": ["boost doppio su onda piccola", "boost doppio su onda grande"], "serie": ["arriva una serie a sorpresa", "grande serie al largo"], "huile": ["mare piatto, poi entra", "mare piatto, poi entra forte"], "dauphins": ["onda piccola con i delfini", "onda grande con i delfini"], "brume": ["onda piccola nella foschia", "onda grande nella foschia"], "aucun": ["onda piccola {t}", "onda grande {t}"]}, lbSeaT: {"matin": "del mattino", "midi": "di mezzogiorno", "coucher": "della sera"}, lbTods: {"matin": "🌅 mattina", "midi": "☀️ mezzogiorno", "coucher": "🌇 tramonto"}, lbSeries: "serie ogni {p} s", lbBuoy: "⚡ boa boost a {m} m", lbMods: {"longue": ["🌊 Onda lunga", "serie più distanziate: prenditi il tempo per uscire"], "boost2": ["⚡ Boost x2", "il boost Source dura il doppio"], "serie": ["🌊 Serie a sorpresa", "l'onda cresce dopo 1 min di volo"], "huile": ["🪞 Mare piatto, poi entra", "inizio calmo, l'onda cresce a 30 s"], "dauphins": ["🐬 Delfini vicinissimi", "oggi i delfini giocano vicino a riva"], "brume": ["🌫️ Foschia leggera", "si vede meno lontano: leggi bene l'onda"], "aucun": ["😎 Condizioni classiche", "niente di speciale: tocca a te"]}, lbWings: 'Le ali del giorno', lbWingBest: '🥇 miglior punteggio ({s})', lbWingN: '× {n} nella top', lbReplay: 'Questo punteggio è già stato inviato: rigioca la sfida.', lbBtn: '🏆 Classifica', lbTitle: '🏆 Sfida del giorno', lbRule: 'Stessa onda e stessa fortuna per tutti, 2 min di volo. Scegli la tua ala nel garage: è la tua strategia!', lbWing: 'La tua ala', lbWave: 'Onda', lbToday: 'Oggi', lbWeek: '7 giorni', lbPlay: '▶ Gioca la sfida', lbPseudo: '@il_tuo_insta', lbSend: '🏆 Invia il mio punteggio', lbSeeTop: '📋 Vedi la classifica', lbEmpty: 'Ancora nessuno: sii il primo!', lbOff: 'Classifica non disponibile: riprova più tardi.', lbBadPseudo: 'Questo nickname non è accettato: lettere, cifre, punto o trattino basso, niente insulti.', lbTaken: 'Questo nickname è già preso oggi: scegline un altro.', lbRate: 'Troppi invii: aspetta qualche minuto.', lbRefused: 'Punteggio rifiutato dalla classifica.', lbPrivacy: 'Pubblicati: nickname, punteggio e ala. Nient\'altro, cancellabili su richiesta.', shareBtn: '📲 Condividi la sessione', shareSaved: 'Immagine salvata: aggiungila alla tua storia Instagram', shareCta: '🎮 Gioca a Il Dock: link nella bio di @polofoil', shareBeat: 'Batti il mio punteggio!', shareText: '{v} a Il Dock con la {n}. Batti il mio punteggio!', shDist: 'DISTANZA',
    readLbl: 'Lettura dell\'onda', readShort: 'Onda', readW: ['l\'onda ti comanda: guardala arrivare', 'cominci a sentirla', 'leggi l\'onda come un libro'], setSoon: '🌊 Serie al largo', setNow: '🌊🌊 SERIE!', pSet: 'SERIE SURFATA',
    kRead: 'leggi l\'onda: mettiti davanti alla cresta', readTip: 'Leggi l\'onda: guardala arrivare e mettiti davanti alla cresta. Ogni 25 s arriva una serie più grossa.',
    readLines: ['Con la {n} conta la lettura: guarda l\'onda arrivare, mettiti davanti alla cresta e lasciati spingere.', 'Un consiglio per la {n}: tieni d\'occhio le serie al largo. Due o tre onde più grosse, ed è lì che si fanno i punti.']},
  de: {lbStreak: '🔥 {n} Tage in Folge', lbStreak1: '🔥 Tag 1: komm morgen wieder für deine Serie', lbStreakKeep: '🔥 {n} Tage: heute weiterspielen', lbStreakBroke: 'Deine Serie von {b} Tagen ist gerissen. Neustart: 🔥 Tag 1', lbYday: '👑 Gestern: @{p} {s} · {w}', lbNext: '⏳ Neue Challenge in {t}', lbHM: '{h} Std. {m} Min.', lbMin: '{m} Min.', shDefi: '🏆 TAGES-CHALLENGE', shRank: 'Platz {n} heute', shBeatMe: 'Schlag mich auf simulator.foil-house.com/dock.html', shDefiText: '{v} in der Tages-Challenge vom Dock. Schlag mich!', lbEShort: 'Zu früh gesendet: der Lauf muss volle 2 Minuten dauern.', lbEExpired: 'Ticket abgelaufen (Lauf zu lang, pausiert oder Seite seit gestern offen): starte einen neuen Lauf.', lbEImpl: 'Score außerhalb der Grenzen der Rangliste, nicht gespeichert. Wenn es ein echter Lauf war, schreib uns per Insta-DM an @foilhouse 🙏', lbEReserved: 'Dieser Name ist dem Team vorbehalten: gib den Hauscode ein.', lbECode: 'Falscher Hauscode.', lbETaken: 'Name heute schon von einem anderen Gerät oder Browser belegt: wähle einen anderen (morgen wieder frei).', lbEMany: 'Zu viele verschiedene Namen aus diesem Netz heute (höchstens 3): nimm einen schon benutzten.', lbEDay: 'Tageslimit für gewertete Läufe in diesem Netz erreicht: komm morgen wieder.', lbERate: 'Zu viele Sendungen in 10 Minuten: warte kurz.', lbEOff: 'Rangliste nicht erreichbar: dein Lauf zählt für dich, versuch es später.', lbEWing: 'Flügel der Rangliste unbekannt: lade die Seite neu.', lbENoTicket: 'Kein Ticket für diesen Lauf (Rangliste beim Start aus): der nächste zählt.', lbPriv: 'Nur dein Spitzname, Score und Flügel werden veröffentlicht. Zum Löschen: DM an @foilhouse auf Instagram.', lbPrivLink: 'Datenschutz', lbCode: 'Hauscode', lbAs: 'Du spielst als @{p}', lbChange: 'ändern', lbForget: 'Namen vergessen', lbForgot: 'Name vergessen: du wirst beim nächsten Spiel neu gefragt.', lbSee: 'Rangliste ansehen', lbSeeShort: 'ansehen', lbSideOne: '🏆 1. @{p} {s}', lbFirstShort: '🏆 Sei der Erste!', lbSideT: '🏆 Tages-Challenge · {d}', lbMine: 'Dein Bestes: {s} (Platz {r})', lbSideWing: 'Bester heute mit dem {w}: {s} von @{p}', lbWingNone: 'Heute noch niemand mit dem {w}: du bist dran!', lbRetry: '🔁 Challenge nochmal', lbSeeAll: '📋 Ganze Rangliste', lbOrd: '{n}', lbYou: 'du', lbFirstPlace: 'Heute 1. 👑', lbGap: 'Nur {d} Pkt bis Platz {p} 🔥', lbBeatProf: 'Du schlägst Prof Foil um {d}!', lbToProf: 'Nur {d} Pkt bis zur Prof Foil', lbToRec: 'Rekord für dieses Meer noch {d} Pkt entfernt', lbRecBeat: '🏅 Rekord für dieses Meer!', lbNoRank: 'Ohne Rangliste spielen', lbJoin: '🏆 An der Rangliste teilnehmen', lbOffNote: 'Rangliste aus: du kannst sie unter 🏆 Rangliste wieder einschalten.', lbBanner: '🏆 Tages-Challenge', lbBannerRec: 'Rekord {s}', lbSentChk: '✅ Score gesendet · Platz {r} heute', lbAll: 'Allzeit', lbRecord: '🏅 Rekord für dieses Meer: {s} von @{p}', lbFirst: '🏆 Sei heute der Erste!', lbProf: 'Score der Prof Foil', lbProfTip: 'Zu schlagender Richtwert, aus den heutigen Bedingungen berechnet (kein Spieler)', lbInsta: 'Nimm deinen Instagram-Namen: wir teilen die besten Scores in der Story 📸 Kein Konto nötig, es ist nur ein Spitzname.', lbCond: "🏆 Challenge vom {d}: Bedingungen", lbSea: {"longue": ["sanfte lange Dünung", "große lange Dünung"], "boost2": ["doppelter Boost bei kleiner Dünung", "doppelter Boost bei großer Dünung"], "serie": ["ein Überraschungsset kommt", "großes Set draußen"], "huile": ["spiegelglatt, dann läuft es an", "spiegelglatt, dann läuft es richtig an"], "dauphins": ["kleine Dünung mit Delfinen", "große Dünung mit Delfinen"], "brume": ["kleine Dünung im Dunst", "große Dünung im Dunst"], "aucun": ["kleine Dünung {t}", "große Dünung {t}"]}, lbSeaT: {"matin": "am Morgen", "midi": "am Mittag", "coucher": "am Abend"}, lbTods: {"matin": "🌅 Morgen", "midi": "☀️ Mittag", "coucher": "🌇 Sonnenuntergang"}, lbSeries: "Sets alle {p} s", lbBuoy: "⚡ Boost-Boje in {m} m", lbMods: {"longue": ["🌊 Lange Dünung", "Sets mit mehr Abstand: lass dir Zeit beim Rauspaddeln"], "boost2": ["⚡ Boost x2", "der Source-Boost hält doppelt so lange"], "serie": ["🌊 Überraschungs-Set", "die Dünung wird nach 1 Min. Flug größer"], "huile": ["🪞 Spiegelglatt, dann kommt sie", "ruhiger Start, die Dünung wächst ab 30 s"], "dauphins": ["🐬 Delfine ganz nah", "heute spielen die Delfine nah am Ufer"], "brume": ["🌫️ Leichter Dunst", "man sieht weniger weit: lies die Dünung gut"], "aucun": ["😎 Klassische Bedingungen", "nichts Besonderes: du bist dran"]}, lbWings: 'Flügel des Tages', lbWingBest: '🥇 bester Score ({s})', lbWingN: '× {n} in der Top', lbReplay: 'Dieser Score wurde schon gesendet: spiel die Challenge nochmal.', lbBtn: '🏆 Rangliste', lbTitle: '🏆 Tages-Challenge', lbRule: 'Gleiche Dünung und gleiches Glück für alle, 2 Min. Flug. Wähl deinen Flügel in der Garage: das ist deine Strategie!', lbWing: 'Dein Flügel', lbWave: 'Dünung', lbToday: 'Heute', lbWeek: '7 Tage', lbPlay: '▶ Challenge spielen', lbPseudo: '@dein_insta_name', lbSend: '🏆 Score senden', lbSeeTop: '📋 Rangliste ansehen', lbEmpty: 'Noch niemand: sei der Erste!', lbOff: 'Rangliste nicht verfügbar: versuch es später.', lbBadPseudo: 'Dieser Spitzname wird nicht akzeptiert: Buchstaben, Ziffern, Punkt oder Unterstrich, keine Beleidigungen.', lbTaken: 'Dieser Spitzname ist heute schon vergeben: wähle einen anderen.', lbRate: 'Zu viele Sendungen: warte ein paar Minuten.', lbRefused: 'Score von der Rangliste abgelehnt.', lbPrivacy: 'Veröffentlicht: Spitzname, Score und Flügel. Sonst nichts, auf Wunsch löschbar.', shareBtn: '📲 Session teilen', shareSaved: 'Bild gespeichert: füg es deiner Instagram-Story hinzu', shareCta: '🎮 Spiel den Dock: Link in der Bio von @polofoil', shareBeat: 'Schlag meinen Score!', shareText: '{v} im Dock mit dem {n}. Schlag meinen Score!', shDist: 'DISTANZ',
    readLbl: 'Dünung lesen', readShort: 'Dünung', readW: ['die Welle bestimmt: schau ihr entgegen', 'du fängst an, sie zu spüren', 'du liest die Dünung wie ein Buch'], setSoon: '🌊 Set draußen', setNow: '🌊🌊 SET!', pSet: 'SET GESURFT',
    kRead: 'lies die Dünung: bleib vor dem Kamm', readTip: 'Lies die Dünung: schau der Welle entgegen und bleib vor dem Kamm. Alle 25 s kommt ein größeres Set.',
    readLines: ['Mit dem {n} zählt das Lesen: schau der Welle entgegen, bleib vor dem Kamm und lass dich schieben.', 'Ein Tipp für den {n}: achte auf die Sets draußen. Zwei, drei größere Wellen, und genau da holst du Punkte.']}};
  const objN = {fr: {read70: 'Lecteur de houle : 70/100', set: 'Surfer une série'}, en: {read70: 'Swell reader: 70/100', set: 'Surf a set'}, es: {read70: 'Lector de swell: 70/100', set: 'Surfear una serie'}, it: {read70: 'Lettore d\'onda: 70/100', set: 'Surfare una serie'}, de: {read70: 'Dünungsleser: 70/100', set: 'Ein Set surfen'}};
  for(const l in add){ const E = window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); E.objN = Object.assign(E.objN || {}, objN[l]); } })();

// ⬇️ ressortir au large en descendant l'arrière d'une crête
(function(){ const add = {fr: {backDown: '⬇️ derrière la crête : la pente t\'aide'}, en: {backDown: '⬇️ behind the crest: the slope helps you'}, es: {backDown: '⬇️ detrás de la cresta: la pendiente te ayuda'}, it: {backDown: '⬇️ dietro la cresta: la pendenza ti aiuta'}, de: {backDown: '⬇️ hinter dem Kamm: das Gefälle hilft dir'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🌊 choix de la vague (Carve)
(function(){ const add = {
  fr: {waveTitle: '🌊 Choisis ta vague', waveCards: [{n: 'Mollo', d: 'Houle douce : la vague aide peu, il faut pumper.', l: 'TRANQUILLE'}, {n: 'Classique', d: 'La bonne houle pour apprendre à la lire.', l: 'NORMAL'}, {n: 'Ça pousse', d: 'Grosses faces, gros carves, ça va vite.', l: 'COSTAUD'}, {n: 'Grosse session', d: 'La vague file à 27 km/h : faut suivre !', l: 'EXPERT'}]},
  en: {waveTitle: '🌊 Pick your wave', waveCards: [{n: 'Mellow', d: 'Soft swell: the wave barely helps, you pump.', l: 'EASY'}, {n: 'Classic', d: 'The right swell to learn to read it.', l: 'NORMAL'}, {n: 'Pushing', d: 'Big faces, big carves, it gets fast.', l: 'HARD'}, {n: 'Big session', d: 'The wave runs at 27 km/h: keep up!', l: 'EXPERT'}]},
  es: {waveTitle: '🌊 Elige tu ola', waveCards: [{n: 'Suave', d: 'Mar de fondo suave: la ola ayuda poco, hay que pumpear.', l: 'FÁCIL'}, {n: 'Clásica', d: 'La ola ideal para aprender a leerla.', l: 'NORMAL'}, {n: 'Empuja', d: 'Caras grandes, carves grandes, va rápido.', l: 'DURO'}, {n: 'Sesión grande', d: 'La ola va a 27 km/h: ¡síguela!', l: 'EXPERTO'}]},
  it: {waveTitle: '🌊 Scegli la tua onda', waveCards: [{n: 'Tranquilla', d: 'Onda dolce: aiuta poco, devi pompare.', l: 'FACILE'}, {n: 'Classica', d: 'L\'onda giusta per imparare a leggerla.', l: 'NORMALE'}, {n: 'Spinge', d: 'Pareti grandi, carve grandi, si va veloci.', l: 'TOSTA'}, {n: 'Sessione grossa', d: 'L\'onda corre a 27 km/h: stalle dietro!', l: 'ESPERTO'}]},
  de: {waveTitle: '🌊 Wähle deine Welle', waveCards: [{n: 'Gemütlich', d: 'Sanfte Dünung: die Welle hilft kaum, du pumpst.', l: 'LEICHT'}, {n: 'Klassisch', d: 'Die richtige Dünung, um sie lesen zu lernen.', l: 'NORMAL'}, {n: 'Schiebt', d: 'Große Wände, große Carves, es wird schnell.', l: 'STARK'}, {n: 'Große Session', d: 'Die Welle läuft 27 km/h: dranbleiben!', l: 'EXPERTE'}]}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 💪 après le saut de la Piouz : consigne claire pour pumper jusqu'au décollage
(function(){ const add = {
  fr: {pumpUpTap: '👆 TAPE POUR PUMPER !', pumpUpKey: '␣ ESPACE POUR PUMPER !'},
  en: {pumpUpTap: '👆 TAP TO PUMP!', pumpUpKey: '␣ SPACE TO PUMP!'},
  es: {pumpUpTap: '👆 ¡TOCA PARA BOMBEAR!', pumpUpKey: '␣ ¡ESPACIO PARA BOMBEAR!'},
  it: {pumpUpTap: '👆 TOCCA PER POMPARE!', pumpUpKey: '␣ SPAZIO PER POMPARE!'},
  de: {pumpUpTap: '👆 TIPPEN ZUM PUMPEN!', pumpUpKey: '␣ LEERTASTE ZUM PUMPEN!'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🌊 la houle change pendant le run
(function(){ const add = {
  fr: {swellUp: '🌊 La houle forcit : {h}', swellDown: '🌊 La houle se calme : {h}'},
  en: {swellUp: '🌊 The swell is building: {h}', swellDown: '🌊 The swell is easing: {h}'},
  es: {swellUp: '🌊 Las olas crecen: {h}', swellDown: '🌊 Las olas se calman: {h}'},
  it: {swellUp: '🌊 L\'onda cresce: {h}', swellDown: '🌊 L\'onda si calma: {h}'},
  de: {swellUp: '🌊 Die Dünung legt zu: {h}', swellDown: '🌊 Die Dünung lässt nach: {h}'}};
  for(const l in add) window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); })();

// 🎮 missions façon THPS2 (Carve) : le surfeur à percuter, la porte de bouées, frôler la Piouz, le 360
(function(){ const add = {
  fr: {pFished: '🎣 PÊCHÉ !', fishSay: '🎣 Le pêcheur : « Belle prise ! Allez, je te ramène au bord. »', pBonus: '🎳 BONUS !', surfHey: '😤 HÉ ! ÇA VA PAS ?!', surfProf: '👵 Prof Foil : pas dans la vraie vie, hein ! 😅', surfScold: 'Non mais ÇA VA PAS\u00a0?! Pas dans la vraie vie, hein\u00a0! On contourne les surfeurs.', surfEnd: '🏄 En vrai, on contourne les surfeurs !'},
  en: {pFished: '🎣 CAUGHT!', fishSay: '🎣 The fisherman: "Nice catch! Let me reel you in."', pBonus: '🎳 BONUS!', surfHey: '😤 OI! WATCH IT!', surfProf: '👵 Prof Foil: not in real life, OK? 😅', surfScold: 'Are you CRAZY?! Never in real life! You steer around surfers.', surfEnd: '🏄 In real life, go around surfers!'},
  es: {pFished: '🎣 ¡PESCADO!', fishSay: '🎣 El pescador: «¡Buena pieza! Te llevo a la orilla.»', pBonus: '🎳 ¡BONUS!', surfHey: '😤 ¡EH! ¿¡PERO QUÉ HACES!?', surfProf: '👵 Prof Foil: ¡en la vida real, ni se te ocurra! 😅', surfScold: '¿¡ESTÁS LOCO?! ¡En la vida real, ni se te ocurra! A los surfistas se les esquiva.', surfEnd: '🏄 En la vida real, se esquiva a los surfistas.'},
  it: {pFished: '🎣 PESCATO!', fishSay: '🎣 Il pescatore: «Bella preda! Ti riporto a riva.»', pBonus: '🎳 BONUS!', surfHey: '😤 EHI! MA SEI MATTO?!', surfProf: '👵 Prof Foil: non nella vita vera, eh! 😅', surfScold: 'Ma SEI MATTO?! Non nella vita vera, eh! I surfisti si evitano.', surfEnd: '🏄 Nella vita vera, i surfisti si evitano!'},
  de: {pFished: '🎣 GEFANGEN!', fishSay: '🎣 Der Angler: „Schöner Fang! Ich hol dich an Land.“', pBonus: '🎳 BONUS!', surfHey: '😤 HEY! GEHT\'S NOCH?!', surfProf: '👵 Prof Foil: aber nicht im echten Leben! 😅', surfScold: 'Bist du VERRÜCKT?! Niemals im echten Leben! Surfern weicht man aus.', surfEnd: '🏄 Im echten Leben: Surfern ausweichen!'}};
  const objN = {
    fr: {surfer: 'Fais tomber le surfeur 🎳', gate: 'Passe entre les bouées', dolph: 'Va voir les dauphins au large 🐬', lowpump: 'Moins de 100 pumps en 2 min : laisse la vague te porter', fished: 'Fais-toi pêcher par le pêcheur 🎣', rase: 'Frôle l\'échelle Piouz', t360: 'Pit style\u00a0: un 360 complet sans tomber'},
    en: {surfer: 'Knock the surfer off 🎳', gate: 'Fly between the buoys', dolph: 'Visit the dolphins out at sea 🐬', lowpump: 'Under 100 pumps in 2 min: let the wave carry you', fished: 'Get caught by the fisherman 🎣', rase: 'Buzz the Piouz ladder', t360: 'Pit style: a full 360 without falling'},
    es: {surfer: 'Tumba al surfista 🎳', gate: 'Pasa entre las boyas', dolph: 'Ve a ver los delfines mar adentro 🐬', lowpump: 'Menos de 100 pumps en 2 min: deja que la ola te lleve', fished: 'Déjate pescar por el pescador 🎣', rase: 'Roza la escalera Piouz', t360: 'Pit style: un 360 completo sin caer'},
    it: {surfer: 'Fai cadere il surfista 🎳', gate: 'Passa tra le boe', dolph: 'Vai a trovare i delfini al largo 🐬', lowpump: 'Meno di 100 pump in 2 min: lascia che l\'onda ti porti', fished: 'Fatti pescare dal pescatore 🎣', rase: 'Sfiora la scala Piouz', t360: 'Pit style: un 360 completo senza cadere'},
    de: {surfer: 'Wirf den Surfer vom Brett 🎳', gate: 'Flieg zwischen den Bojen durch', dolph: 'Besuch die Delfine draußen auf See 🐬', lowpump: 'Unter 100 Pumps in 2 Min: lass dich von der Welle tragen', fished: 'Lass dich vom Angler fangen 🎣', rase: 'Streif die Piouz-Leiter', t360: 'Pit style: eine volle 360 ohne Sturz'}};
  for(const l in add){ const E = window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); E.objN = Object.assign(E.objN || {}, objN[l]); } })();

// 🚦 windsurfs qui tiennent leur ligne : collision et règle de priorité
(function(){ const add = {
  fr: {pJelly: '🪼 MÉDUSE !', jellySay: '🪼 Aïe ! Des méduses chou-fleur. Repère les goélands de loin et passe au large.', pCollide: '💥 COLLISION !', ruleWind: '🚦 Les windsurfs tiennent leur ligne : regarde loin et contourne tôt !'},
  en: {pJelly: '🪼 JELLYFISH!', jellySay: '🪼 Ouch! Barrel jellyfish. Spot the gulls from afar and steer clear.', pCollide: '💥 COLLISION!', ruleWind: '🚦 Windsurfers hold their line: look far ahead and go around early!'},
  es: {pJelly: '🪼 ¡MEDUSA!', jellySay: '🪼 ¡Ay! Medusas. Fíjate en las gaviotas desde lejos y pasa bien lejos.', pCollide: '💥 ¡CHOQUE!', ruleWind: '🚦 Los windsurfistas mantienen su rumbo: mira lejos y esquiva pronto.'},
  it: {pJelly: '🪼 MEDUSA!', jellySay: '🪼 Ahi! Meduse polmone di mare. Guarda i gabbiani da lontano e stai alla larga.', pCollide: '💥 COLLISIONE!', ruleWind: '🚦 I windsurf tengono la loro rotta: guarda lontano e gira presto!'},
  de: {pJelly: '🪼 QUALLE!', jellySay: '🪼 Autsch! Wurzelmundquallen. Achte von weitem auf die Möwen und halte Abstand.', pCollide: '💥 KOLLISION!', ruleWind: '🚦 Windsurfer halten ihren Kurs: weit vorausschauen und früh ausweichen!'}};
  const objN = {fr: {nocol: 'Zéro collision en 2 min'}, en: {nocol: 'Zero collisions in 2 min'}, es: {nocol: 'Cero choques en 2 min'}, it: {nocol: 'Zero collisioni in 2 min'}, de: {nocol: 'Null Kollisionen in 2 min'}};
  for(const l in add){ const E = window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); E.objN = Object.assign(E.objN || {}, objN[l]); } })();

// 🌊 pump de crête (l'eau qui monte devant la crête soulève le foil) et 🔁 pump de sortie de carve (rapport carve et houle, 2026-12-11)
(function(){ const add = {
  fr: {pCrest: '🌊 PUMP DE CRÊTE', pExit: '🔁 SORTIE DE CARVE', crestTip: '🌊 Devant la crête, l\'eau monte et soulève ton foil : pompe pile à ce moment-là, ça relance fort ! Et pompe juste à la sortie de chaque carve.'},
  en: {pCrest: '🌊 CREST PUMP', pExit: '🔁 CARVE EXIT', crestTip: '🌊 In front of the crest the water rises and lifts your foil: pump right then for a big boost! And pump right as you exit each carve.'},
  es: {pCrest: '🌊 PUMP DE CRESTA', pExit: '🔁 SALIDA DE CARVE', crestTip: '🌊 Delante de la cresta el agua sube y levanta tu foil: bombea justo en ese momento, ¡relanza fuerte! Y bombea justo al salir de cada carve.'},
  it: {pCrest: '🌊 PUMP DI CRESTA', pExit: '🔁 USCITA DAL CARVE', crestTip: '🌊 Davanti alla cresta l\'acqua sale e solleva il tuo foil: pompa proprio in quel momento, rilancia forte! E pompa appena esci da ogni carve.'},
  de: {pCrest: '🌊 KAMM-PUMP', pExit: '🔁 CARVE-AUSGANG', crestTip: '🌊 Vor dem Wellenkamm steigt das Wasser und hebt dein Foil: genau dann pumpen, das gibt richtig Schub! Und direkt am Ende jedes Carves pumpen.'}};
  const objN = {fr: {crest: 'Pump de crête : 5 dans une session', chain: '4 sorties de carve pompées de suite'}, en: {crest: 'Crest pump: 5 in one session', chain: '4 pumped carve exits in a row'}, es: {crest: 'Pump de cresta: 5 en una sesión', chain: '4 salidas de carve bombeadas seguidas'}, it: {crest: 'Pump di cresta: 5 in una sessione', chain: '4 uscite dal carve pompate di fila'}, de: {crest: 'Kamm-Pump: 5 in einer Session', chain: '4 gepumpte Carve-Ausgänge am Stück'}};
  for(const l in add){ const E = window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); E.objN = Object.assign(E.objN || {}, objN[l]); } })();

// 💧 Source Palavas (boutique partenaire) : boost à attraper, paddle de l'équipe Source à saluer, planche perdue d'un client à lui ramener (2026-12-12)
(function(){ const add = {
  fr: {pFlag: '🚩 DRAPEAU SOURCE HISSÉ !', pBoost: '⚡ BOOST SOURCE !', pBoostEnd: '⚡ Boost terminé', pPaddle: '🤙 SALUT LA TEAM SOURCE !', pLost: '📦 PLANCHE RÉCUPÉRÉE !', pDeliver: '📦 LIVRÉE ! MERCI DE LA PART DE SOURCE 💧', boostTip: '⚡ Boost Source : 15 s de turbo, file au large et enchaîne les carves !', lostTip: '📦 Ramène cette planche au paddle de l\'équipe Source, il patrouille au large.'},
  en: {pFlag: '🚩 SOURCE FLAG RAISED!', pBoost: '⚡ SOURCE BOOST!', pBoostEnd: '⚡ Boost over', pPaddle: '🤙 HI TEAM SOURCE!', pLost: '📦 BOARD RECOVERED!', pDeliver: '📦 DELIVERED! THANKS FROM SOURCE 💧', boostTip: '⚡ Source boost: 15 s of turbo, head out to sea and chain your carves!', lostTip: '📦 Bring this board back to the Source team paddler, out at sea.'},
  es: {pFlag: '🚩 ¡BANDERA SOURCE IZADA!', pBoost: '⚡ ¡BOOST SOURCE!', pBoostEnd: '⚡ Fin del boost', pPaddle: '🤙 ¡HOLA EQUIPO SOURCE!', pLost: '📦 ¡TABLA RECUPERADA!', pDeliver: '📦 ¡ENTREGADA! GRACIAS DE PARTE DE SOURCE 💧', boostTip: '⚡ Boost Source: 15 s de turbo, ¡vete mar adentro y encadena carves!', lostTip: '📦 Lleva esta tabla al padelista del equipo Source, patrulla mar adentro.'},
  it: {pFlag: '🚩 BANDIERA SOURCE ISSATA!', pBoost: '⚡ BOOST SOURCE!', pBoostEnd: '⚡ Boost finito', pPaddle: '🤙 CIAO TEAM SOURCE!', pLost: '📦 TAVOLA RECUPERATA!', pDeliver: '📦 CONSEGNATA! GRAZIE DA SOURCE 💧', boostTip: '⚡ Boost Source: 15 s di turbo, vai al largo e concatena i carve!', lostTip: '📦 Riporta questa tavola al paddler del team Source, pattuglia al largo.'},
  de: {pFlag: '🚩 SOURCE-FLAGGE GEHISST!', pBoost: '⚡ SOURCE-BOOST!', pBoostEnd: '⚡ Boost vorbei', pPaddle: '🤙 HALLO TEAM SOURCE!', pLost: '📦 BRETT GEBORGEN!', pDeliver: '📦 GELIEFERT! DANKE VON SOURCE 💧', boostTip: '⚡ Source-Boost: 15 s Turbo, ab aufs offene Meer und Carves aneinanderreihen!', lostTip: '📦 Bring dieses Brett zum Paddler vom Team Source, er ist draußen unterwegs.'}};
  const objN = {
    fr: {boost: 'Prends le boost Source ⚡ et file au large', paddle: 'Fais un check au paddle Source 🤙', lostb: 'Ramène la planche perdue au paddle Source 📦'},
    en: {boost: 'Grab the Source boost ⚡ and head out to sea', paddle: 'High-five the Source paddler 🤙', lostb: 'Bring the lost board back to the Source paddler 📦'},
    es: {boost: 'Coge el boost Source ⚡ y vete mar adentro', paddle: 'Saluda al padelista de Source 🤙', lostb: 'Devuelve la tabla perdida al padelista de Source 📦'},
    it: {boost: 'Prendi il boost Source ⚡ e vai al largo', paddle: 'Batti il cinque al paddler Source 🤙', lostb: 'Riporta la tavola persa al paddler Source 📦'},
    de: {boost: 'Schnapp dir den Source-Boost ⚡ und ab aufs Meer', paddle: 'Klatsch den Source-Paddler ab 🤙', lostb: 'Bring das verlorene Brett zum Source-Paddler 📦'}};
  for(const l in add){ const E = window.DOCK_I18N_EXTRA[l] = Object.assign(window.DOCK_I18N_EXTRA[l] || {}, add[l]); E.objN = Object.assign(E.objN || {}, objN[l]); } })();
