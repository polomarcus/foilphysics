# Calage du modèle : rapport de la nuit (25 oct. 2026)

**Rien n'est poussé.** Tout est en local, à valider. La version actuelle est sauvegardée dans `tools/model-fit/backup/`, et une copie de la page actuelle est servie à côté pour comparer : `long-distance-avant.html` (à supprimer avant de pousser).

## En une phrase

J'ai trouvé une **erreur de physique** dans le calcul du décrochage. Une fois corrigée, et avec ta réserve recalée sur tes 2 repères, le modèle explique ensemble **ta Pump Pro 1750 (25-30 min)** et, beaucoup mieux qu'avant, **ta RSX Carve 1100 (5 min réelles)** :

| | Avant | Après |
|---|---|---|
| Pump Pro 1750 | 25,8 min | ~30 min |
| RSX Carve 1100 | 1,3 à 1,6 min | ~3 à 3,5 min |

## Ce que j'ai fait

1. **Un banc d'essai** (`tools/model-fit/`) qui reproduit le modèle des pages, avec tous les nombres réglables.
   - `unified.mjs` : le modèle, les repères, le calage.
   - `impact*.mjs` : l'effet d'un changement sur chaque aile.
2. **Recherche de repères terrain**, faite par un agent :
   - **Aucune vraie mesure de puissance publiée en pump foil.**
     - Foilmotion *estime* les watts à partir du mouvement du poignet. Ses 240 W (Sirus XL) et 198 W (Ultra Trail 4XL) sont donc des estimations, pas des capteurs.
     - J'ai corrigé ce mot partout.
   - **Records publics sur les efforts longs** : tous convergent vers **12,7-13,6 km/h**.
     - Iten : 54,8 km en 4 h 02, Indiana Condor XL.
     - Pimbel : 60 kg, ~2 h, Ultra Trail 4XL, 13 km/h.
     - Baudoux : 44 km en 3 h 26.
     - Ça confirme le plancher de 12 km/h.
   - **Courses** : la seule vitesse publique trouvée est **21,5 km/h en moyenne sur 1 min** (Duotone Pumpfoil Challenge 2024).
     - Je n'ai trouvé **aucune source pour « 30-38 km/h »**, la base du calage de la page Vitesse. → question pour toi plus bas.
3. **Revue de littérature**, faite par un agent :
   - Rendement des foils oscillants : la CFD dit que l'effet de l'AR est plus faible que notre `AR/(AR+2)`.
   - Physiologie (seuil, réserve W′, transfert d'un sport à l'autre) : la réserve W′ va de 9 à 18 kJ chez les hommes entraînés. Un geste nouveau ne reçoit que 65-80 % de la forme.
   - Effets oubliés :
     - la portance oscille quand on pompe (≈ +10 % de traînée induite) ;
     - l'aile vole près de la surface (+8 à +30 % de traînée induite).

## Ce que disent les données

**Le bug.** La portance max était `pente × 13°`. Or un profil cambré porte déjà à 0° : sa portance ne s'annule que vers **−4°**. Le décrochage se compte donc sur **17°**.

**Ses conséquences.** Avec 13° :
- les ailes moyennes et épaisses étaient forcées de voler 1-2 km/h trop vite ;
- la RSX Carve 1100 volait à 16 km/h au lieu de ~14.

**Le calage conjoint** porte sur 6 repères : 2 Foilmotion, 2 « lame 600 sanglée », et tes 2 durées.
- Il donne toujours ta réserve vers **18 kJ**, en haut de la fourchette de la littérature.
- Il donne ton seuil de pompage à **~0,8 × ta forme de course**, en plein dans la fourchette.

**Les 4 structures de modèle testées** collent toutes aussi bien :
- AR+2 ;
- AR+0,7 ;
- + portance oscillante ;
- + effet de surface.

Sans vrai capteur de puissance, on ne peut pas les départager. Je garde donc la forme actuelle.

**Le niveau absolu des watts reste incertain à ±25 %.** Les écarts entre ailes sont, eux, bien mieux connus.

**Les records d'Iten et Pimbel** sont cohérents avec le modèle si ce sont des athlètes très en forme (~4 W/kg). Ce sont des recordmen, donc c'est plausible.

## Proposition phase 1 (déjà faite en local, à valider)

**Longue distance** et **Débuter** (même formule) :

| Quoi | Avant | Après | Pourquoi |
|---|---|---|---|
| Portance max | pente × 13° | pente × (13° + 4°) | profil cambré : portance nulle vers −4° 🔬 |
| η∞ | 0,83 | **0,80** | recalé sur les 2 valeurs Foilmotion après la correction (écarts ±9 %) |
| Réserve W′ | 12,3 kJ | **18 kJ** | tes 2 repères ; haut de la fourchette littérature |
| Technique « régulier » | 0,79 | **0,81** | recalculé sur ta Pump Pro (187 W tenus 27,5 min) |
| Débutant / expert | 0,63 / 0,95 | 0,65 / 0,97 | même écart relatif (estimés) |
| RSX Carve 1100, portance max | 1,15 (copiée de la page Carve) | **1,5** | comme ses sœurs RSX 1400 G2 / 1540 (même marque, même famille de profil) |

**Effet sur les ailes :**
- **Catalogue** : 27 ailes sur 37 ne bougent pas. 10 baissent de 4 à 14 % (profils épais : Ultra Trail L/XL/XXL, RSX 1400 G2, Sirus L…).
- **Carte** (368 ailes) : la plupart baissent de 5 à 10 % en watts.
  - La zone rouge « tu exploses » rétrécit.
  - Les très longues ailes perdent un peu, à cause du rendement 0,80.
  - Captures : `rapport/carte-avant.jpg` et `rapport/carte-apres.jpg` (78 kg, sportif régulier, régulier).

**Textes** (FR/EN/ES/IT) mis à jour : « La formule, en clair » et la nouvelle **page `formules.html`** (deux niveaux, non initié / physicien), liée depuis le menu « Liens » des 4 pages.

## Proposition phase 2 (pas faite, à décider)

1. **Page Carve sur le même modèle.** Aujourd'hui elle a son propre η∞ (0,72), calé sur « RSX Carve 1100 ≈ 2 min à 85 kg, confirmé », et ses niveaux en watts absolus.
   - L'idée : un seul η, les niveaux exprimés comme sur la page longue distance (forme × technique), et ton 5 min sur la RSX comme repère.
   - À faire avec toi, car ça déplace la carte carve.
2. **Course de la page Vitesse.** Bonne nouvelle : son η fixe 0,70 est déjà quasi identique au modèle unifié (0,67-0,71 pour AR 10-15). L'unifier ne changerait presque rien.
   - Le simulateur « ta vitesse max » garde l'ancienne formule `0,44 + 0,015·AR`, à aligner.
3. **Portance oscillante et effet de surface.** C'est de la vraie physique, mais impossible à caler sans mesures. À ajouter le jour où on aura un vrai capteur.

## Questions pour toi (ce qui ferait le plus progresser le modèle)

1. **Ta vitesse GPS (montre)** quand tu pompes la **RSX Carve 1100** et la **Pump Pro 1750**. Avec quel **stab** as-tu fait tes 5 min sur la RSX ?
   - C'est LE chiffre qui départage « la petite aile vole plus lentement que prévu » de « ta réserve est plus grande ».
2. **D'où viennent « courses 30-38 km/h » et « 750 W à 30 km/h sur une 600 sanglée »** ? Je n'ai trouvé aucune source publique. La seule course publiée donne 21,5 km/h en moyenne sur 1 min.
3. Ta **fréquence cardiaque** pendant une session de pump (moyenne, max), si ta montre l'a.

## Pour valider

- Comparer les pages :
  - avant : `http://localhost:8777/long-distance-avant.html`
  - après : `http://localhost:8777/long-distance.html`
- Lire la nouvelle page : `http://localhost:8777/formules.html`.
- Si OK → je pousse :
  - `long-distance.html` (+ `index.html`), `debutant.html`, `formules.html` ;
  - les 4 pages pour le lien du menu ;
  - `lang/` ;
  - le sitemap.
- Je ne pousserai pas `long-distance-avant.html`.

## Réponses de Paul (25 oct., matin)

1. **RSX Carve 1100 : stab 130**, et les 5 min sont un **ressenti « max max »**, pas un chrono.
   - Modèle phase 1 avec stab 130 : 273 W à 14,1 km/h → **~3,1 min**.
   - C'est cohérent avec un réel de 3-5 min. Inutile de pousser la réserve au-delà de 18 kJ.
2. **37 km/h sanglé confirmé, mais c'est le pic GPS.** Pas de watts mesurés.
   - Un pic GPS attrape le haut du cycle de pompage, donc la moyenne est vers 35-36 km/h.
   - Estimation des watts : **~1 150 W (1 000-1 300 W)**, au lieu des 1 300 W écrits sur la page Vitesse.
   - Décomposition à 37 km/h (poussée avant rendement) : lame ~475 W, mât + fuselage + stab ~350 W, air sur le rider ~290 W, porter ~35 W.
   - → **Phase 2 (page Vitesse)** : recaler avec « 37 km/h = pic GPS (mesuré) » ; ~1 150 W est une estimation, pas une ancre.
3. **Paul peut fournir une sortie longue distance** : aile, stab, mât, fuselage, poids, durée, distance, vitesse, arrêt par épuisement ou non, eau et vent, fichier GPX/FIT ou captures vitesse + cardio dans le temps.

---

# v3 — calée sur tes traces GPS (25 oct., après-midi)

**La v3 remplace la phase 1 en local.** Sauvegardes de la phase 1 dans `backup/*.phase1.*`.

## Les traces (toutes à 78 kg)

| Date | Aile, stab | Lieu | Vol continu | Vitesse | FC | Fin |
|---|---|---|---|---|---|---|
| 31 mai | Pump Pro 1750, stab 50 | petit lac (187 × 83 m, ~20 tours) | **22,1 min** | **15,7 km/h** | → 186-194 | épuisé |
| 29 juil. | Manta 2000, stab 65 | mer, Carnon | **30,2 min** | **14,4 km/h** (finit à 13,9) | → 184-187 | épuisé |
| 16 août | Manta 2000, stab 65 | mer, Carnon | **29,7 min** | **14,3 km/h** | → 197-200 | épuisé |
| 27 juil. | Manta 2000 | Cannes | 11 départs de 1,5-10 min | 14,0-14,9 km/h | 165-185 | — |

Notes :
- Les virages du petit lac ne coûtent presque rien (même vitesse en virage qu'en ligne droite).
- « Entraînement le matin (2) » = le même fichier que (1).

## Ce que ça change

1. **Tu voles à 14-16 km/h, jamais à 12.** Les records de plusieurs heures sont à 12,7-13,6 km/h.
   - Avec le plancher de 12 km/h, le modèle sous-estimait les vitesses réelles.
   - → **Plancher 13,5 km/h** (ton choix).
2. **À vitesse réelle, l'ancien modèle demandait un seuil de 109 % de ta forme**, ce qui est impossible.
   - Les watts du modèle étaient trop hauts d'environ 24 %.
   - Origine physique retenue :
     - **rendement de la littérature** `0,82 × AR ÷ (AR + 0,7)` (~0,78) ;
     - **traînée de profil du catalogue × 0,68** (profil moyen 0,013 → 0,009).
3. **Calage conjoint** (traces + littérature) :
   - seuil **176 W = 0,81 × ta forme** ;
   - réserve **16 kJ** ;
   - mer **+10 %** ;
   - modèle : PP **23 min** (réel 22), Manta **27-31 min** (réel 30), RSX Carve 1100 stab 130 **4,3 min** (≤ 5).
4. **Contrôles hors calage** :
   - Iten 4 h 02 = 83 % du seuil d'un expert ; Pimbel 2 h = 74 %. Plausibles (avant : impossibles).
   - Foilmotion lit 25-38 % au-dessus du modèle : ses watts estimés semblent gonflés.

## Valeurs v3 (long-distance + Débuter)

| | Live | Phase 1 | **v3** |
|---|---|---|---|
| η | 0,83·AR/(AR+2) | 0,80·AR/(AR+2) | **min(0,85 ; 0,82·AR/(AR+0,7))** |
| Profil C_d0 | × 1 | × 1 | **× 0,68** |
| Portance max | pente × 13° | pente × 17° | pente × 17° |
| Plancher croisière | 12 km/h | 12 | **13,5 km/h** |
| Réserve W′ | 12,3 kJ | 18 kJ | **16 kJ** |
| Technique rég. / déb. / exp. | 0,79 / 0,63 / 0,95 | 0,81 / 0,65 / 0,97 | 0,81 / 0,65 / 0,97 |
| RSX Carve 1100 clMax | 1,15 | 1,5 | 1,5 |

**Débuter** : barres d'effort 269 / 235 / 214 W (live 328 / 287 / 261).

**Captures** : `rapport/carte-avant.jpg` (live), `carte-apres-phase1.jpg`, `carte-apres-v3.jpg` (78 kg, sportif régulier, régulier). La zone rouge « tu exploses » devient une fine bande sur les petites ailes ; le bleu « ~1 h » s'étend sur les ailes longues.

## Prochains tests utiles (réponse à ta question)

1. **Une sortie Manta sur un LAC, à fond jusqu'à épuisement** : c'est le plus utile.
   - Ça supprime l'inconnue « surcoût de la mer (+10 % supposé) » sur la même aile que tes 2 traces en mer.
   - Encore mieux : **deux efforts à vitesses différentes**, par exemple ~13 km/h « tranquille » le plus longtemps possible, puis ~15-16 km/h à fond. Ça donne la forme de la courbe watts / vitesse.
2. **Un 5 km à fond en course à pied** : très utile aussi.
   - Ça mesure ton moteur (VO2max et seuil, au lieu de « sportif régulier ≈ 218 W »).
   - La part « technique de pompage » (0,81) devient alors mesurée et non supposée.
   - Note le temps et le poids, et garde la FC.

## Revue de la v3 (agent relecteur, puis corrections)

**Pas de bug de code.** Les constantes v3 sont appliquées partout : `CD0_K`, `13 + A0_DEG`, `V_FLOOR`, `W_ANAER`, `etaOf`. JS vérifié, 22 tests OK, sitemap valide, HTML équilibré dans les 4 langues, lien 📐 qui garde la langue.

**Corrigé dans les 4 langues :**
- Foilmotion : « 25-38 % plus haut » → **~20 %** (recalculé avec les réglages de la page).
- Réserve 16 kJ : « milieu » → **haut** de la fourchette 9-18 kJ.
- Manta → **24-31 min** au lieu de 27, avec la mention « très sensible à 0,1 km/h près » (14,3 km/h → 31 min, 14,4 → 24).
- Iten / Pimbel → **≈ 80 % / ≈ 73 %** (recalculés avec la technique expert 0,97).
- C_d0 du catalogue → **0,008-0,018**.
- 📏 nuancé :
  - « calé sur 3 traces GPS d'un seul rider » ;
  - « +10 % en mer, supposé » ;
  - jargon simplifié (« le frottement de l'aile annoncé par les catalogues est réduit d'un tiers »).
- Page formules : les formules propres à longue distance + débuter (η, profil × 0,68, portance 17°) sont étiquetées comme telles. Ajout dans « pas encore cohérent » : portance 17° vs 13° (carve, vitesse) et × 0,68.
- Italien : « strisciare » → « sfregare ».
- Commentaires de code mis à jour (calage f_pump, RSX Carve 1100 clMax 1,5 vs 1,15 sur carve, croisière débutant).

**À décider (pas changé) :**
- **Règle « trop petite » de la carte** (1,3 × décrochage > 17,5 km/h). Avec la portance à 17°, le décrochage baisse d'environ 12 % pour les ailes non plafonnées, donc moins d'ailes sont marquées 🪶. Garder 17,5 ou baisser ?
- **Même RSX Carve 1100** : ~4,3 min (78 kg) en longue distance vs ~2 min (85 kg) sur carve. Documenté ; à aligner en phase 2 (carve).

## Correction en attente (26 oct.) : Pierra Manta = 1 760 cm², pas 2 000

- Alpine ne publie que l'envergure : **1 755 mm** (« seule spec communiquée »). Le « 1760 » du nom = la surface, comme RSX 1100 = 1 100 cm².
- Recalage (`physfit-1760.mjs`) :

| | v3 en ligne | Recalé (Manta 1 760) |
|---|---|---|
| Profil | × 0,68 | **× 0,78** |
| Seuil de Paul | 176 W (0,81) | **184 W (0,84 × forme)** |
| W′ | 16 kJ | **17 kJ** |
| Mer | +10 % | **+15 %** |
| PP | 23 min | 19,8 min (réel 22,1) |
| Manta | 24-31 min | 26-35 min (réel 30) |
| RSX | 4,3 min | 4,7 min |

- Perte 3,1 (vs 2,2).
- **Décision de Paul : attendre sa sortie Manta sur LAC avant de changer le site.** Les textes en ligne disent encore « Manta 2000 » : à corriger au prochain recalage.

## Moteur de Paul mesuré (28 oct.) : 5 km au seuil

**Profil** : homme, 35 ans, 1,83 m, 78 kg.

**Le test** : 5 km en 21:51 (4:22/km = 13,7 km/h), FC moyenne 174. Garmin : VO2max 56, puissance de course 345 W, Training Effect aérobie 4,0.

**Moteur « équivalent vélo » au seuil** :

| Méthode | Résultat |
|---|---|
| Coût de la course (~4 J/kg/m × 3,81 m/s ≈ 15 W/kg métabolique × ~21 %) | ~240 W |
| VO2max 56 × 82 % | ~250 W |
| Allure Daniels (VO2max effective 47-48) | ~215 W |
| Puissance Garmin course ÷ ~1,3 | ~260 W |

→ **~240 ± 15 W (3,2 W/kg)**, entre « sportif régulier » (218) et « entraîné » (256).

**Conséquences** :
- f_pump mesurée = seuil de pompage (176-184, traces GPS) ÷ 240 ≈ **0,75** (littérature 0,65-0,8 pour un geste nouveau).
- Au prochain recalage (après la sortie Manta sur lac) : f « régulier » 0,81 → ~0,75 (débutant ~0,60, expert ~0,90), avec la Manta à 1 760 cm².
- **Idée** : champ optionnel « ta VO2max (montre) » sur la page longue distance, pour remplacer la case de forme.
