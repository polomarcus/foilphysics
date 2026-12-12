---
name: deploy
description: Valide long-distance.html (JS, i18n, structure) puis le déploie sur polomarcus.github.io/foilphysics (copie → commit → push avec confirmation). Utiliser pour toute mise en ligne du comparateur.
---

# Déployer le comparateur « Le Choc des Watts »

Le fichier source est `long-distance.html` (ce repo). Le site en prod est le repo
`/Users/paulleclercq/projects/polomarcus/foilphysics` (fichier `long-distance.html` ; `index.html` = page d'accueil, source `accueil.html` ; branche `main`,
GitHub Pages → https://polomarcus.github.io/foilphysics/).

## 1. Validations obligatoires (toutes doivent passer avant de copier)

```bash
cd /Users/paulleclercq/projects/foilphysics

# 0) Tests de régression (moteur physique extrait du HTML réel + i18n + structure,
#    couvre vitesse.html ET long-distance.html — 16 tests, node natif, zéro dépendance)
node --test tests/site.test.mjs

# a) Syntaxe JS (extraire le script principal ; le <script type=...> JSON-LD est ignoré par le motif)
awk '/<script>$/{f=1;next} /<\/script>/{f=0} f' long-distance.html > "$TMPDIR/ld.js"
node --check "$TMPDIR/ld.js"

# b) Couverture i18n : toute clé data-i18n doit exister dans le dico EN (sortie vide = OK)
grep -oE 'data-i18n="[^"]+"' long-distance.html | sed 's/data-i18n="//;s/"//' | sort -u > /tmp/ku.txt
grep -oE "'[a-z0-9-]+':" long-distance.html | sed "s/[':]//g" | sort -u > /tmp/ke.txt
comm -23 /tmp/ku.txt /tmp/ke.txt

# c) Balance des <div> (doit afficher 0)
python3 - <<'EOF'
import re, html.parser
class P(html.parser.HTMLParser):
    depth=0
    def handle_starttag(self,t,a):
        if t=='div': self.depth+=1
    def handle_endtag(self,t):
        if t=='div': self.depth-=1
src=open('long-distance.html').read()
body=re.search(r'<body.*?</body>',src,re.S).group(0)
body=re.sub(r'<script.*?</script>','',body,flags=re.S)
p=P(); p.feed(body)
print("balance div:", p.depth)
EOF
```

Si l'une échoue : corriger d'abord, ne pas déployer.

## 2. Déploiement

```bash
cp /Users/paulleclercq/projects/foilphysics/long-distance.html \
   /Users/paulleclercq/projects/polomarcus/foilphysics/long-distance.html
# ⚠️ Depuis le 2026-11-27, index.html du site = la PAGE D'ACCUEIL (menu des parties),
#  source : accueil.html (le index.html du dépôt source est le simulateur originel du fork).
#  Le comparateur vit à long-distance.html (URL canonique). Ne JAMAIS recopier
#  long-distance.html sur index.html. Pour mettre à jour l'accueil :
#  cp accueil.html ../polomarcus/foilphysics/index.html
# 🔗 Adresses par langue (/en/…, /es/…, /it/… + sitemap.xml) : à refaire à CHAQUE déploiement
#  d'une page traduite (vitesse, long-distance, carve, debutant, accueil) ou de lang/xl.js.
#  Les copies ont leur <head> traduit (aperçu WhatsApp / réseaux dans la bonne langue).
#  Copier aussi lang/xl.js si modifié.
python3 tools/i18n-pages.py /Users/paulleclercq/projects/polomarcus/foilphysics
cd /Users/paulleclercq/projects/polomarcus/foilphysics
git add long-distance.html en es it sitemap.xml
git commit -F - <<'EOF'
<type>: <résumé en français>

<détails>

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
```

Puis **`git push origin main` en commande séparée** (la config du projet demande
confirmation sur les push — un push dans une commande composée la contournerait).

## 3. Après le push

Annoncer le commit SHA et rappeler : en ligne sous ~1-2 min sur
https://polomarcus.github.io/foilphysics/ (rechargement forcé `Cmd+Shift+R`).

## Règles

- Ne jamais déployer sans accord explicite de Paul (il revoit d'abord en local :
  `python3 -m http.server 8777` → http://localhost:8777/long-distance.html).
- `insta-slides.html` et `favicon.svg` ne se déploient pas (assets locaux / projet d'origine).
- Respecter les conventions du projet (voir la mémoire `foilphysics-projet`) : couleurs
  ambre=classique / bleu=longue distance, comparaisons multi-vitesses en Wh/km, tutoiement, FR+EN.
