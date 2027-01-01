# Tests du Dock

Ces tests sont lancés par `.github/workflows/tests.yml` à chaque PR et à chaque push sur `main` qui touche le jeu. Le dossier commence par `_` : Jekyll ne le publie donc pas sur le site.

## En local

Il faut Node 22 ou plus. Toutes les commandes se lancent depuis `_tests`.

```bash
npm ci
```

Contrôles statiques et contrôle des lots, en quelques secondes :

```bash
npm test
```

Tests E2E (plus de 300 scénarios, c'est long : choisis-en quelques-uns avec `--only`). Il faut d'abord installer Chromium une fois (environ 170 Mo) :

```bash
npx playwright install chromium
```

```bash
npm run e2e
```

Pour lancer le faux classement seul, sur le port 8791 :

```bash
npm run mock
```

Options de l'E2E :
- `npm run e2e -- --headed` montre le navigateur ;
- `npm run e2e -- --only mobile` ne lance que les scénarios dont le nom contient « mobile » ;
- `npm run e2e -- --browser webkit` (moteur de Safari) ou `--browser firefox` change de navigateur, à installer d'abord avec `npx playwright install webkit firefox` ;
- `npm run e2e -- --browser webkit --lot 2/8` lance le 2e des 8 lots de Safari (`--list` affiche ses scénarios sans les lancer, `--plan` affiche tous les lots de GitHub).

À chaque PR, GitHub lance tous les scénarios sur les trois navigateurs. Le glissement réel du doigt n'est simulé que dans Chromium.

## Les lots sur GitHub

- GitHub prête 20 machines à la fois : 19 pour les scénarios, 1 pour le contrôle des copies.
- `lots.mjs` partage les scénarios entre ces machines d'après leur durée mesurée (`durees.json`, en secondes : Chrome, Safari, Firefox). Le navigateur le plus lent reçoit plus de machines.
- Un scénario nouveau ou renommé n'a rien à déclarer : il compte comme la moyenne de son navigateur.
- Les scénarios dont le nom commence par « défi » partagent une partie : ils restent ensemble.
- `lots_check.mjs` (dans `npm test`) échoue si un scénario manque ou passe deux fois.
- Pour remettre les durées à jour quand les lots se déséquilibrent, avec le numéro d'un ou plusieurs passages réussis : `node durees.mjs 53134784825`.
- Après une fusion, `plan_ci.mjs` ne relance pas les tests sur `main` si les fichiers sont exactement ceux que la PR vient de passer au vert, depuis moins de 24 h. Au moindre doute, tout est relancé. Pour forcer : bouton « Run workflow » sur GitHub.

Si un test échoue, les captures et la trace sont dans `_tests/out/`. Pour ouvrir une trace :

```bash
npx playwright show-trace out/trace-defi.zip
```

## Ce qui est testé

**`npm test`** lance `lots_check.mjs` (voir plus haut) et `static_checks.mjs` :
- syntaxe de `dock.html` et de `dock-i18n.js` ;
- traductions complètes dans les 5 langues ;
- aucun tiret cadratin ;
- cache-buster `?v=` présent ;
- `LB_PROD` pointe vers le vrai Worker, et `?lb=` n'accepte que localhost ;
- `?debug=1` n'a d'effet qu'en local ;
- aucun `// commentaire` en milieu de ligne qui désactiverait le code qui suit ;
- pas de `trail.visible = true` ;
- le toast (message éphémère) ne capte aucun clic.

**`npm run e2e`** : Chromium sans écran, avec WebGL logiciel.
- Le site est servi sur le port 8792. Le faux classement (`mock_lb.mjs`) tourne sur le port 8791 : il n'a aucun seuil réel et son code maison est factice, tiré à chaque passage.
- Aucune requête ne part vers la prod : le test échoue s'il en part une.
- On vérifie :
  - le chargement, sans erreur dans la console ;
  - l'encart du défi, vide puis rempli ;
  - le garage Carve et le classement ;
  - la carte de fin du défi (la fin de partie est injectée) : classement, comparaison, série 🔥, compte à rebours, confidentialité ;
  - le pseudo réservé et le code maison ;
  - la story en PNG 1080x1920 ;
  - le refus d'un score absurde, avec un message non accusateur ;
  - les clics : une grille de points sur chaque bouton de fin (avant envoi, envoi accepté, refus, « Jouer sans classement », confidentialité ouverte) et sur le panneau de réglages (houle, stab, poids) doit tomber sur le bouton lui-même, et aucun élément invisible ne doit capter de clic ;
  - le vrai site simulé : `?debug=1` et `?lb=` y sont sans effet ;
  - le mobile 812x375 dans les 5 langues ;
  - le tactile 750x342 et 568x320 : départ pleine largeur, textes en vol d'au moins 9,5 px, message sous le rider, carte de fin qui défile au doigt.

## Ce qui n'est pas testé ici

- Le vrai serveur du classement (ses tests sont privés).
- La physique.
- Le rendu fin des images.
- Le son.
- Le partage natif des téléphones.
- Le vrai Safari d'un iPhone ou d'un Mac (GitHub teste son moteur, WebKit, sous Linux).
