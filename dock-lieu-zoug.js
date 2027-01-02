/* 🕰️ Zoug (lac de Zoug, Suisse) : le petit ponton de bois coudé de la Schützenmatt, l'Alpenquai et ses parasols, la vieille ville et sa tour de l'horloge ; en face, le Rigi et le Pilate.
   Seulement des mesures, des objets et des textes : dock-lieux.js les construit, dock-lacs.js fait la mécanique (bateau, sillage, objectifs, chutes). Partie libre : jamais spot du jour, jamais au classement.
   Tracés (rive, pontons, bâtiments, allées) : © les contributeurs d'OpenStreetMap, licence ODbL. Altitudes des montagnes (lac-zoug.webp et lac-zoug.txt, calculés hors ligne) et image aérienne regardée pour les largeurs, les bateaux et les arbres : Office fédéral de topographie swisstopo. Aucune image n'est copiée.
   Mesures en mètres depuis le bout du ponton, axe du large au cap réel 208° : x à droite en regardant le lac, −z vers le large. D() décale tout de (−2 ; −1,5) : le passage libre du ponton tombe ainsi sous les pieds du rider.
   Enlevé pour le jeu : les jambes de force penchées du ponton et les deux grands bateaux à quai (ils ne bougeaient pas ; le seul grand bateau est celui qui fait la vague). Jet d'eau ramené à 9 m : plus haut, on croit être à Genève.
   Mesuré : rive, pontons, petit bateau à quai, rochers, parasols, allées, terrain de sport, emprise des bâtiments. Rapproché exprès : vieille ville (700 m ramenés à 260), château de Buonas (4,5 km ramenés à 300 m, et posé à 22° au lieu de 12° : sinon il cache le Pilate), jet d'eau (de x = −350 à x = −160).
   Inventé : hauteurs des bâtiments, des arbres et du jet d'eau, couleurs des façades, forme du château, gens, barques. */
const D = L => L.map(p => Array.isArray(p) ? [p[0] - 2, p[1] - 1.5, ...p.slice(2)] : p), RAD = Math.PI/180;
/* la vieille ville, vue depuis le ponton : à 64° à gauche de l'axe. t : le long de sa rive (m), e : en arrière */
const VA = -64*RAD, vieux = (t, e) => { const R = 250 + e; return [R*Math.sin(VA) + t*Math.cos(VA), -R*Math.cos(VA) + t*Math.sin(VA)]; };

const RIVE = [[-360, -185], [-230, -185], [-186, -160], [-190, -148], [-212, -104], [-234, -60], [-252, -48], [-288, -36], [-320, -12], [-332, 14.5], [-303, 32], [-295, 31], [-291, 20], [-284, 9], [-268, 7], [-246, 17], [-238, 13], [-232, 18], [-86, 37], [-80, 32], [-72, 36], [-29, 21.7], [46, 22.6], [78, 21.6], [95, 16], [140, -9], [129, -25], [111, -46], [108, -49], [144, -84], [168, -62], [191, -54], [176, -96], [223, -75], [250, -57], [280, -51], [339, -48]];

export default {
  cle: 'zoug', clin: true, enseigne: '',
  rive: D(RIVE),
  /* le premier est celui du départ. l : largeur ; pente : il suit la hauteur où court le rider ; invisible : place prise par les jambes de force du garde-corps */
  pontons: [
    {p: D([[1.15, 0.3], [1.15, 12], [-3.1, 16], [-4.7, 22.1]]), l: 2.15, pente: true},
    {p: D([[-0.72, 0.3], [-0.72, 7.5]]), l: 1.6, invisible: true},
    {p: D([[42.8, -4.6], [45.6, 22.7]]), l: 2}, {p: D([[79.5, -21.9], [82.6, 20.5]]), l: 2}, {p: D([[-298.9, 10.4], [-290.6, 16.4]]), l: 2.2},
    {p: D([[262, -104], [339, -95]]), l: 2}, {p: D([[176, -96], [172, -128]]), l: 1.8}],
  /* ce qui ne se traverse pas, en plus des pontons et des bateaux à quai */
  fixes: [['digue', 181, -207, 46, [[-8, 15, 18, 1.6, 73*RAD, 1], [3, -9, 20, 1.6, 31*RAD, 1]]], ['hangar', 120.3, -31, 11.5, [[0, 0, 7.6, 7.6, -0.53]]]],
  voiles: [],   /* aucun voilier au mouillage devant : ceux du port sont derrière la digue */
  ovale: {z1: -42.6},   /* le petit bateau fait le tour commun à tous les lacs (x de −75 à 75, z de −42,6 à −82,6), 60 cm plus au large : il passe à plus de 6 m de l'étrave du grand bateau à quai */
  ob: ['amar'],   /* obstacles ajoutés par les objets : bateaux à quai */
  avirons: [{n: 2, L: 10.2, h: 42, R: 6, zc: -25.6, v: 3.3, k: 0.10}, {n: 1, L: 8.2, h: 42, R: 6, zc: -25.6, v: 3.3, k: 0.60}],
  jet: {R: 40, a: 50*RAD},   /* le jet ski arrive du large, entre la zone de baignade et la route du gros bateau */
  cygnes: [17, -7.5], lanceur: [-4.3, 13.6, '🍰 '], plongeur: [41.1, -6.1],
  parapentes: [[-66, 230, 64], [-54, 205, 52], [-45, 250, 76], [-76, 190, 47]],
  gros: {x: -55, z1: -138, h: 75, R: 22},   /* le tour du grand bateau, à 130 m au large : il ne coupe ni la route du château, ni sa bouée */
  trav: {az: 22, n: 'Buonas', mi: 0.545, cap: [44, 5, 0.42], murs: '#efe6d4', toit: '#8b4f3e',
    chateau: ({bloc, ronde, mur, cz, yc}) => { bloc(2, cz, 17, 10, 11, 7.5, 2.5, yc, 5, 3); ronde(-9, cz + 2, 3.1, 17, 8, yc); bloc(15, cz - 0.5, 9, 8, 7, 5, 2, yc, 3, 2); ronde(21, cz + 2.5, 1.9, 9.5, 4.5, yc); mur(38, 3, 0.9, 3, yc - 1.8, cz + 9); }},
  brume: '#c3dcec', air: [0.60, 0.73, 0.88],
  eau: {D: [0.02, 0.24, 0.32], M: [0.05, 0.42, 0.49], T: [0.20, 0.68, 0.64], bord: [0.15, 0.50, 0.40], k: 0.80, fond: 0.6},
  /* 🍰 la part de gâteau au kirsch qu'on te lance : biscuit, crème rose, sucre glace en losanges */
  gouter: (u, THREE) => { const A = 0.95, R = 0.46, part = (y, h, c, k = 1) => { u(new THREE.CylinderGeometry(R*k, R*k, h, 7, 1, false, -A/2, A).translate(0, y + h/2, -0.24), c); for(const s of [-1, 1]) u(new THREE.PlaneGeometry(R*k, h).translate(R*k/2, 0, 0).rotateY(-Math.PI/2 + s*A/2).translate(0, y + h/2, -0.24), c); }; part(-0.13, 0.07, '#f3dfb4'); part(-0.06, 0.05, '#f08bab'); part(-0.01, 0.07, '#f3d79a'); part(0.06, 0.05, '#f7a9c0'); part(0.11, 0.02, '#fffaf4', 1.01); for(const [x, z] of [[0, 0.10], [-0.09, 0.02], [0.09, 0.02], [0, -0.06]]) u(new THREE.SphereGeometry(0.022, 5, 3).translate(x, 0.14, z), '#e2506f'); u(new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.18, 0.12), '#c4162e'); },

  sol: {cadre: [-360, 360, -190, 130], loin: [[[-360, 129, 0], [360, 129, 0], [-360, 380, 8], [360, 380, 8]], [[-360, -190, 0], [-360, 130, 0], [-620, -190, 8], [-620, 130, 8]], [[360, -50, 0], [360, 130, 0], [620, -50, 8], [620, 130, 8]], [[-360, 129, 0], [-360, 380, 8], [-620, 129, 8], [-620, 380, 10]], [[360, 129, 0], [360, 380, 8], [620, 129, 8], [620, 380, 10]]], herbe: '#74a04a', plan: [
    ['trait', '#8f959a', 12, D([[-362, 2], [-330, 18], [-290, 62], [-184, 89], [0, 106], [180, 98], [362, 84]])],
    ['zone', '#7fae50', D([[32, 38], [152, 28], [150, 92], [34, 94]])],
    ['rive', '#cbc8c0', 9, 10, 19], ['rive', '#cfccc4', 4.3, 19, 26],
    ['zone', '#d6d2c8', D([[-88, 36], [-50, 31], [-48, 58], [-86, 60]])],
    ['trait', '#c9c6be', 5, D([[-236, 42], [-90, 58]])],
    ['trait', '#d2cfc7', 3.6, D([[-50, 44.5], [100, 29.5], [338, 0.5]])], ['dalles', '#b9b5ab', 3.6, 8.2, D([[-50, 44.5], [100, 29.5]])],
    ['trait', '#c6c3ba', 1.8, D([[18, 26], [24, 38], [32, 60], [30, 92]])],
    ['trait', '#cfccc4', 4, D(Array.from({length: 33}, (_, i) => [211 + 52*Math.cos(i*Math.PI/16), 23 + 52*Math.sin(i*Math.PI/16)]))],
    ['trait', '#c9c6be', 4, D([[140, -5], [165, -22], [200, -38], [250, -38], [338, -36]])],
    ['zone', '#c9c6be', D([[240, -38], [338, -34], [338, -8], [244, -10]])],
    ['zone', '#b4533a', D([[-29, 55], [14, 58.5], [12, 87], [-31, 84]])], ['trait', '#f1ece2', 0.35, D([[-27, 57], [12, 60.3], [10.2, 85], [-29, 82], [-27, 57]])], ['trait', '#f1ece2', 0.35, D([[-7.5, 58.6], [-9.5, 83.5]])],
    ['zone', '#c9c6be', D([[-13, 24], [1, 24], [1, 29], [-13, 29]])], ['zone', '#c9c6be', D([[43, 25], [56, 25], [56, 29], [43, 29]])]]},
  /* bord de l'eau, des points i à j de la rive : mur bas et margelle, ou talus d'herbe */
  quais: [[0, 9, 'mur', '#a9a498'], [9, 26, 'mur', '#a9a498'], [26, 32, 'herbe', '#87a257'], [32, 37, 'mur', '#a39e92']],

  objets: {
    gardes: [{p: D([[0.14, 0.35], [0.14, 7.5]]), h: 0.95, pente: true}, {p: D([[0.15, 12.3], [-4.05, 15.7], [-5.75, 21.6]]), h: 0.95}, {p: D([[2.15, 12.4], [-2.1, 16.5], [-3.75, 22]]), h: 0.95}],
    pieux: D([[2.7, 2, 0.45], [2.7, 6, 0.45], [2.7, 11, 0.45], [41.6, -5.2, 0.7], [44.2, -5, 0.7], [78, -22.5, 1], [81, -22.6, 1]]),
    navires: D([[39.2, -1.5, 17, 3.7, 90*RAD, 1]]),
    barques: D([[97.5, 4.5, 5.2, 2.05, '#3569b0'], [101.5, 2, 5.4, 2.1, '#2f62a8'], [105.5, 0, 5, 2.02, '#4a7fc4'], [109.5, -2.4, 5.4, 2.08, '#2f5f9f'], [113.5, -4.2, 5, 2.1, '#3b72b8'], [118, -6.5, 5.3, 2.06, '#8a9299']]),
    rochers: D([[24, 32, 1, 11], [35, 41, 1, 9], [49, 53, 1, 6], [58, 62, 1, 8], [65, 72, 1, 10], [76, 79, 1, 4]]).map(([a, b, , n]) => [a, b - 0.5, 20.4, n]),
    parasols: D([[-55.3, 37.4], [-51.8, 37.6], [-59.5, 39], [-56.2, 41.2], [-52.6, 41.6], [-49.6, 40.2], [-60.4, 43], [-57, 45], [-53.4, 45.4], [-64, 41.4], [-67.8, 43], [-64.4, 45.6], [-60.6, 47.4], [-68.4, 47], [-72, 45.4], [-56.4, 48.8]]),
    haies: D([[-6, 29.9, 13, 1.1, 0.9], [49.3, 29, 12.4, 1.6, 0.9]]), bancs: D([[-9.6, 27.4], [-4.6, 27.4], [48, 27.2], [52, 27.2], [-30, 29.5, 0.2], [20, 27.6]]),
    saules: D([[-78, 38.6, 1.2], [-241, 20, 1.15], [147, -27, 1.25]]), peupliers: D([[158, -50, 23], [163.5, -47, 20]]),
    /* deux rangées de platanes taillés sur l'Alpenquai ; tilleuls le long de la deuxième allée */
    tailles: [{ligne: D([[-231, 23.6], [-92, 41.7]]), pas: 8.2, k: 1.0, cols: ['#6f9d42', '#7ba94c', '#64923c']}, {ligne: D([[-233, 35], [-93, 53.2]]), pas: 9.5, k: 1.05, cols: ['#6a983f', '#75a348']}],
    rangs: [{ligne: D([[150, 27.4], [24, 42.4]]), pas: 14, k: 1.35, cols: ['#6d9844', '#5d8a3c', '#7ba351']}, {ligne: D([[151, 18.7], [73.5, 27.8], [32, 33]]), pas: 14, k: 1.3, cols: ['#6d9844', '#628f3e', '#83a957']}, {ligne: D([[330, -2.2], [166, 17]]), pas: 16, k: 1.35, cols: ['#64903f', '#78a04c']}, {ligne: D([[-170, 96], [150, 101]]), pas: 21, k: 1.5, cols: ['#55803a', '#64903f', '#729a48']}],
    arbres: D([[8, 47, 1.5, '#5f8b3d', 0, 0], [14, 50, 1.6, '#6c9645', 0, 0], [20, 57, 1.5, '#55803a', 0, 0], [24, 66, 1.6, '#648f40', 0, 0], [22, 78, 1.5, '#5b873c', 0, 0], [-38, 50, 1.15, '#7da44e', 0, 0], [-275, 15, 2.0, '#5f8b3d', 0, 0], [-268, 40, 1.9, '#6c9645', 0, 0], [-256, 48, 1.8, '#55803a', 0, 0], [-132, 68, 1.7, '#6c9645', 0, 0], [-120, 78, 1.8, '#5b873c', 0, 0], [-106, 84, 1.9, '#4f7a38', 0, 0],
      [132, -60, 1.8, '#5f8b3d', 0, 0], [140, -56, 1.9, '#6c9645', 0, 0], [147, -62, 1.7, '#55803a', 0, 0], [140, -48, 1.6, '#719a49', 0, 0], [180, -33, 1.4, '#648f40', 0, 0], [186, 30, 1.8, '#5b873c', 0, 0], [198, 46, 1.9, '#5f8b3d', 0, 0], [212, 56, 1.7, '#6c9645', 0, 0], [230, 50, 1.6, '#55803a', 0, 0], [182, 8, 1.6, '#719a49', 0, 0]]),
    maisons: D([[-59, 54, 9.5, 5.6, 2.9, -0.06, '#c23a30', '#a82b26', {n: 1, H: 1.1, vitre: '#f4e9cf'}], [122.3, -29.5, 15, 15, 5, -0.53, '#8b6747', '#6f4f38', {n: 1}], [176.2, -44.4, 17.7, 8.6, 3.2, 0.05, '#e4ddcc', '#8a5743', {n: 1}], [222, -52.5, 21.5, 18.4, 7, 0.02, '#e6e5e0', '#b9bcbd', {pan: 'plat', n: 2}],
      [-52, 90, 41, 20, 7.5, -0.04, '#cfc2ae', '#6f5340', {pan: 'plat', n: 2}], [-40.5, 80, 17, 31, 10.5, -0.06, '#c8b9a3', '#664b3a', {pan: 'plat', n: 2}], [-19, 93, 26, 14, 5, -0.04, '#cfc2ae', '#6f5340', {pan: 'plat', n: 1}],
      [-277.8, 33.5, 7.2, 24.8, 4, -0.58, '#d9b25c', '#9c5040', {n: 1}], [-205.6, 70.9, 14.4, 15.4, 12, -0.25, '#f2eee4', '#8d8f92', {pan: 'plat'}], [-171.2, 69.5, 22.2, 8.7, 8, -0.13, '#efe3cc', '#8d5a46', {}], [-169.7, 80.6, 11.8, 9.6, 9, -0.08, '#f1e9da', '#87503f', {croupe: 1}], [-95.7, 89.8, 7.1, 12.4, 9, -0.07, '#efe6d6', '#7f8488', {}], [-88.1, 90.4, 8.1, 12.5, 9, -0.07, '#e9dcc6', '#7f8488', {}],
      [-292.2, 91.5, 10.4, 12, 12, 0.09, '#f0e2c8', '#935645', {croupe: 1}], [-222.1, 110, 37.7, 14.4, 15, -0.21, '#ece7db', '#85888b', {pan: 'plat'}], [-171.8, 124, 35.9, 20, 13, -0.08, '#e8dcc8', '#8a6a55', {pan: 'plat'}], [-128.1, 121, 11.2, 13.8, 13, -0.09, '#f3ece0', '#9c5a45', {croupe: 1}], [-105.5, 123, 27, 15, 14, -0.1, '#efe0c6', '#87503f', {croupe: 1}], [-77, 124, 27, 14, 13, -0.1, '#f4efe4', '#8d5a46', {croupe: 1}], [-40.6, 123, 40.7, 11.9, 14, -0.11, '#e7e2d6', '#7f8488', {pan: 'plat'}],
      [18, 124, 19, 12, 12, 0.02, '#f0e6d2', '#8d5a46', {croupe: 1}], [56, 124, 17, 12, 11, 0.05, '#f3eee2', '#7b6a5e', {croupe: 1}], [96, 125, 16, 12, 12, 0.08, '#e9dcc4', '#9c5a45', {croupe: 1}], [136.9, 124, 32.2, 11.3, 13, 0.12, '#f1ece0', '#8d5a46', {croupe: 1}], [166.2, 125, 15.3, 12, 12, 0.12, '#ece0ca', '#87503f', {croupe: 1}], [258.4, 72, 19.2, 13.9, 8, 0.14, '#ddd3c0', '#6d5b50', {croupe: 1}], [263, 118, 13.1, 20, 14, 0.14, '#f0eadc', '#85888b', {pan: 'plat'}], [288.3, 115.4, 14.3, 14.1, 13, 0.09, '#ece3d2', '#85888b', {pan: 'plat'}], [314.3, 113.5, 14.2, 14.6, 13, 0.08, '#f2ede2', '#85888b', {pan: 'plat'}]]),
    hangars: D([[195.1, -80.2, 9.4, 13.6, 4.6, -0.3, '#a8693e', '#d9743a'], [203.5, -77.1, 7.6, 11.7, 4.2, -0.31, '#b0764a', '#e07f42'], [210.5, -74.2, 6.8, 9.5, 4, -0.33, '#a8693e', '#d9743a']]),
    /* le port, derrière sa digue : [x, z, hauteur du mât, angle] */
    mats: D(Array.from({length: 26}, (_, i) => { const k = Math.floor(i/2), x = 226 + 8.6*k, c = i % 2 ? 5 : -5; return [x, -108 + (x - 220)*0.11 + c, 8 + (i*7 % 5)*0.8, 1.45 + (i % 2)*Math.PI]; })),
    /* ⛲ le clin d'œil : « douche offerte » */
    jetEau: {x: -160, z: -13, H: 9, vent: [2.6, 0.9], R: 5}},

  /* 🏊 la zone de baignade du vieux bain : tracé relevé, entre les grands bateaux et la presqu'île. Inventés : les baigneurs, le poste et sa police */
  bain: {zone: D([[91, -72], [97, -47], [108, -49], [144, -84], [124, -104]]), ligne: [3, 4, 0, 1, 2], baigneurs: D([[112, -66], [118, -73.5], [110.5, -75], [122, -83], [116.5, -84.5], [126.5, -90], [106, -62.5]]),
    poste: [...D([[115.4, -44.6]])[0], 2.28], arrivee: D([[97, -41.5], [102.5, -44.6], [108, -44.6], [111.4, -41.3]])},

  gens: D([[13.4, 22.05, {pose: 'bord', y: 0.34, qui: 'ines'}], [14.3, 22.05, {pose: 'bord', y: 0.34, qui: 'maya', k: 2}], [42.4, -4.35, {pose: 'bord', qui: 'maya'}], [-31.5, 31.5, {qui: 'ines', ry: -2.4}], [-2.7, 14.9, {qui: 'gars', ry: 0.35, top: '#ef6a3a'}], [-3.9, 18.4, {qui: 'lou', ry: 0.15, k: 2, top: '#f0b93a'}], [-9.9, 27.5, {y: 0.72, pose: 'banc', qui: 'tonton'}], [-9.2, 27.5, {y: 0.72, pose: 'banc', qui: 'lou'}], [-4.4, 27.5, {y: 0.72, pose: 'banc', qui: 'lou'}], [10.5, 24.4, {qui: 'lou', ry: 1.5}], [9.6, 24.9, {qui: 'gars', ry: 1.4}], [44.9, 10, {qui: 'gars', ry: 0.2, top: '#24405f'}], [-16, 24.6, {qui: 'lou', ry: -1.5}], [30, 24.6, {qui: 'gars', ry: -0.1, k: 2}], [48.3, 27.3, {y: 0.72, pose: 'banc', qui: 'tonton'}], [52.2, 27.3, {y: 0.72, pose: 'banc', qui: 'lou'}], [-40, 28.6, {qui: 'gars', ry: 1.7}],
    [-54.25, 37.2, {y: 0.76, pose: 'banc', qui: 'tonton', ry: 1.57}], [-58.45, 38.8, {y: 0.76, pose: 'banc', qui: 'lou', ry: 1.57}], [-53.5, 41.8, {y: 0.76, pose: 'banc', qui: 'lou', ry: -1.57}], [-50.5, 40.4, {y: 0.76, pose: 'banc', qui: 'tonton', ry: -1.57}], [-63, 41.2, {y: 0.76, pose: 'banc', qui: 'lou', ry: 1.57}], [-66, 38, {qui: 'gars', ry: 0.3}], [-64.6, 50, {qui: 'lou', ry: 2.9}], [82, 8, {qui: 'lou', ry: 0.1}], [-110, 36.5, {qui: 'lou', ry: 1.5}], [-130, 34, {qui: 'gars', ry: -1.5}], [126, -52, {qui: 'gars', ry: 0.9}], [122, -50, {qui: 'lou', ry: 1.0, k: 2}]]).map(([x, z, o]) => ({x, y: 0.27, z, net: Math.hypot(x, z) < 20 ? 'moyen' : 'loin', ...o})),

  /* la vieille ville, à l'échelle 0,37, et la tour de l'horloge (Zytturm) : toit rayé bleu et blanc, cadrans, clocheton */
  extra: ({maison, pose, cyl, box, THREE, MOB, r, pick, SOL}) => {
    /* le hangar à bateaux, les pieds dans l'eau : deux grandes portes en planches de chaque côté, et ses pilotis */
    { const [[x, z]] = D([[122.3, -29.5]]), B = pose(x, SOL - 0.2, z, -0.53), CL = '#e6dcc6'; for(const c of [-1, 1]) for(const z of [-3.6, 3.6]){ B(box(0.12, 3.5, 5.2, c*7.55, 0, z), '#5b4636'); B(box(0.18, 0.24, 5.8, c*7.58, 3.5, z), CL); for(const q of [-2.75, 2.75]) B(box(0.18, 3.6, 0.24, c*7.58, 0, z + q), CL); for(const q of [-1.7, -0.85, 0.85, 1.7]) B(box(0.04, 3.4, 0.07, c*7.62, 0, z + q), '#46352a'); B(box(0.05, 3.5, 0.14, c*7.62, 0, z), '#33261e'); }
      for(const c of [-7.3, 0, 7.3]) for(const d of [-7.3, -2.4, 2.4, 7.3]) B(box(0.38, 1.9, 0.38, c, -1.9, d), '#4a3d33'); }
    const a = Math.PI - VA, MU = ['#f3e6c8', '#e9c9a0', '#f2efe6', '#dfae8c', '#e8d9a8', '#cfd8d2', '#eab9a0', '#f5f0e2'], TO = ['#9a5340', '#87493a', '#a5634c', '#7c5142'];
    for(const [e, n, h0, dh, t0, t1] of [[-9, 15, 4.4, 1.5, -44, 44], [1, 14, 6.2, 1.8, -47, 45], [12, 12, 8.4, 2.2, -50, 48]]) for(let i = 0; i < n; i++){ if(MOB && e > 5 && i % 2) continue; const t = t0 + (t1 - t0)*(i + 0.5)/n + 0.8*(r() - 0.5); if(e < 5 && Math.abs(t) < 2.6) continue; const [x, z] = vieux(t, e + 1.5*r()); maison([x, z, (t1 - t0)/n*0.92, 6, h0 + dh*r(), a, pick(MU), pick(TO), {pan: r() < 0.55 ? 'pignon' : '', H: 2.1 + 0.8*r(), n: e > 5 ? 3 : 2, pas: 1.9, vitre: '#5d5a58'}]); }
    const [X, Z] = vieux(0, -3), M = pose(X, SOL - 0.3, Z, a), w = 4.1, h = 11.6; M(box(w, h, w, 0, 0, 0), '#f1ead9'); M(box(w + 0.5, 0.35, w + 0.5, 0, h, 0), '#c9bda4'); M(box(1.3, 2.1, 0.1, 0, 0, -w/2 - 0.03), '#5a4638');
    for(const b of [0, 1, 2, 3]){ const q = g => g.rotateY(b*Math.PI/2); M(q(new THREE.CircleGeometry(1.25, 18).translate(0, h - 1.9, w/2 + 0.05)), '#274f9e'); M(q(new THREE.CircleGeometry(1.0, 18).translate(0, h - 1.9, w/2 + 0.08)), '#fbf7ea'); M(q(box(0.14, 0.85, 0.04, 0, h - 1.95, w/2 + 0.1)), '#c8962a'); M(q(box(0.62, 0.14, 0.04, 0.28, h - 1.97, w/2 + 0.1)), '#c8962a'); for(const y of [3.2, 5.6, 7.6]) M(q(box(0.55, 1.0, 0.05, 0, y, w/2 + 0.02)), '#55504b'); }
    /* le toit : sept bandes, bleu et blanc */
    const N = 7, H = 7.4, L = (y, k) => [(w/2 + 0.45)*(1 - k) + 0.9*k, (w/2 + 0.45)*(1 - k) + 0.10*k, h + 0.35 + y]; for(let i = 0; i < N; i++){ const p = L(H*i/N, i/N), q = L(H*(i + 1)/N, (i + 1)/N), V = []; for(const s of [1, -1]){ V.push(-p[0], p[2], s*p[1], p[0], p[2], s*p[1], -q[0], q[2], s*q[1], -q[0], q[2], s*q[1], p[0], p[2], s*p[1], q[0], q[2], s*q[1]); V.push(s*p[0], p[2], -p[1], s*p[0], p[2], p[1], s*q[0], q[2], -q[1], s*q[0], q[2], -q[1], s*p[0], p[2], p[1], s*q[0], q[2], q[1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); M(g, i % 2 ? '#f6f6f1' : '#2f66b8'); }
    M(box(0.8, 1.3, 0.8, 0, h + 0.3 + H, 0), '#f1ead9'); M(new THREE.ConeGeometry(0.75, 1.8, 4).rotateY(Math.PI/4).translate(0, h + 2.5 + H, 0), '#2f66b8'); M(cyl(0.05, 0.05, 1.2, 0, h + 3.3 + H, 0, 4), '#c8962a');
    /* la digue du port : enrochement clair */
    for(const [x, z, L1, b] of [[173, -192, 36, 73], [184, -216, 40, 31]]) pose(x, -0.9, z, b*RAD)(box(L1, 1.7, 3, 0, 0, 0), '#b9b4a7'); },

  textes: {
    fr: {hi: {zoug: '🕰️ Zoug, en Suisse, et sa tour de l\'horloge. Lac calme : la vague, c\'est le sillage du bateau.'}, salut_zoug: 'Reviens au ponton attraper la part de gâteau au kirsch', miam_zoug: '🍰 GÂTEAU AU KIRSCH ! Énergie +35', trav_zoug: 'Traverse le lac sans tomber jusqu\'au château de Buonas : +20 000', canard: 'Passe sous le jet d\'eau, à gauche : +10 000', canP: '🚿 DOUCHE OFFERTE !', amende: '📝 Amende : une fondue pour tout le poste !', ob: {amar: ['🛳️ LE BATEAU À QUAI !', '🛳️ Celui-là est amarré : passe plus au large.'], hangar: ['🛖 LE HANGAR À BATEAUX !', '🛖 Il a les pieds dans l\'eau : contourne-le.']}},
    en: {hi: {zoug: '🕰️ Zug, Switzerland, and its clock tower. Calm lake: the wave is the boat\'s wake.'}, salut_zoug: 'Come back to the jetty and catch the slice of kirsch cake', miam_zoug: '🍰 KIRSCH CAKE! Energy +35', trav_zoug: 'Cross the lake to Buonas castle without falling: +20,000', canard: 'Ride under the fountain, on the left: +10,000', canP: '🚿 FREE SHOWER!', amende: '📝 Fine: a fondue for the whole station!', ob: {amar: ['🛳️ THE MOORED BOAT!', '🛳️ That one is moored: pass further out.'], hangar: ['🛖 THE BOATHOUSE!', '🛖 It stands in the water: go around it.']}},
    es: {hi: {zoug: '🕰️ Zug, en Suiza, y su torre del reloj. Lago en calma: la ola es la estela del barco.'}, salut_zoug: 'Vuelve al embarcadero y atrapa la porción de tarta de kirsch', miam_zoug: '🍰 ¡TARTA DE KIRSCH! Energía +35', trav_zoug: 'Cruza el lago sin caerte hasta el castillo de Buonas: +20 000', canard: 'Pasa bajo el chorro de agua, a la izquierda: +10 000', canP: '🚿 ¡DUCHA GRATIS!', amende: '📝 Multa: ¡una fondue para toda la comisaría!', ob: {amar: ['🛳️ ¡EL BARCO AMARRADO!', '🛳️ Ese está amarrado: pasa más lejos.'], hangar: ['🛖 ¡EL COBERTIZO DE BARCAS!', '🛖 Tiene los pies en el agua: rodéalo.']}},
    it: {hi: {zoug: '🕰️ Zugo, in Svizzera, e la sua torre dell\'orologio. Lago calmo: l\'onda è la scia della barca.'}, salut_zoug: 'Torna al pontile a prendere la fetta di torta al kirsch', miam_zoug: '🍰 TORTA AL KIRSCH! Energia +35', trav_zoug: 'Attraversa il lago senza cadere fino al castello di Buonas: +20 000', canard: 'Passa sotto il getto d\'acqua, a sinistra: +10 000', canP: '🚿 DOCCIA GRATIS!', amende: '📝 Multa: una fonduta per tutto il commissariato!', ob: {amar: ['🛳️ IL BATTELLO ORMEGGIATO!', '🛳️ Quello è ormeggiato: passa più al largo.'], hangar: ['🛖 LA RIMESSA DELLE BARCHE!', '🛖 Ha i piedi nell\'acqua: giraci intorno.']}},
    de: {hi: {zoug: '🕰️ Zug in der Schweiz mit seinem Zytturm. Ruhiger See: Die Welle ist die Heckwelle des Boots.'}, salut_zoug: 'Komm zurück zum Steg und fang das Stück Kirschtorte', miam_zoug: '🍰 KIRSCHTORTE! Energie +35', trav_zoug: 'Überquere den See ohne Sturz bis zum Schloss Buonas: +20.000', canard: 'Fahr links unter der Fontäne durch: +10.000', canP: '🚿 GRATIS GEDUSCHT!', amende: '📝 Strafe: ein Fondue für die ganze Wache!', ob: {amar: ['🛳️ DAS SCHIFF AM STEG!', '🛳️ Das liegt fest am Steg: Fahr weiter draußen vorbei.'], hangar: ['🛖 DAS BOOTSHAUS!', '🛖 Es steht im Wasser: Fahr drum herum.']}}}
};
