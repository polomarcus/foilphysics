#!/usr/bin/env python3
"""Fabrique une adresse par langue : /en/vitesse.html, /es/…, /it/… (et /en/ pour l'accueil).

Pourquoi : WhatsApp, Instagram, Facebook… ne lisent que le HTML de départ (pas le JavaScript).
Avec ?lang=en, l'aperçu partagé restait en français. Ici chaque copie a son <head> déjà traduit :
<html lang>, <title>, description, canonique, og:title / og:description / og:url / og:locale, twitter:*, JSON-LD.
Le corps de page est identique : lang/xl.js lit la langue dans le dossier (/en/) et traduit comme avant.

Les traductions du titre et de la description viennent du bloc seoLang de chaque page (rien à maintenir ici).
Les chemins relatifs (lang/xl.js, ailes.js, assets/…) remontent d'un cran (../) ; les liens vers les pages
traduites restent dans le dossier de la langue, les autres pages reçoivent ?lang=….

Image de partage par langue : og-<image>-<lang>.png (faites par tools/og-images/make.py) si elle existe
dans le dossier du site, sinon l'image FR (avec un avertissement).

Écrit aussi sitemap.xml (toutes les adresses, avec leurs hreflang).

Noms de fichiers traduits (/en/speed.html, /es/velocidad.html…) : table X.SLUG de lang/xl.js (une seule source).

Usage : python3 tools/i18n-pages.py [dossier du site]   (défaut : la racine de ce dépôt ; en/ es/ it/ y sont ignorés par git)
        Lit les pages FR du dossier et y écrit les copies. Prod : python3 tools/i18n-pages.py ../polomarcus/foilphysics
        (l'accueil est lu dans accueil.html, ou index.html s'il n'existe pas)
"""
import datetime, html, json, os, re, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else REPO)
SITE = 'https://simulator.foil-house.com/'
SLUG = json.loads(re.search(r'X\.SLUG = (\{.*\});', open(os.path.join(SRC, 'lang', 'xl.js'), encoding='utf-8').read()).group(1))
PAGES = list(SLUG)   # vitesse.html, long-distance.html, carve.html, debutant.html
CANON = {f: p for p, d in SLUG.items() for f in d.values()}
CANON.update({p: p for p in SLUG})
LANGS = ['en', 'es', 'it']
LOCALE = {'fr': 'fr_FR', 'en': 'en_GB', 'es': 'es_ES', 'it': 'it_IT'}
HOME_EN = {'t': 'Pump foil simulator | Foil House',
           'd': 'The Foil House pump foil simulator: a game, a long-distance wing comparator, carving, speed, getting started and our formulas.'}

esc = lambda s: html.escape(s, quote=True)


def ref(h, lang):
    """Même règle que XL.ref (lang/xl.js), vue depuis un dossier /<lang>/. None = on n'y touche pas."""
    if not h or re.match(r'^(https?:|mailto:|tel:|//|data:|javascript:|blob:|#|/|\.\./)', h, re.I) or "'" in h or '+' in h:
        return None
    m = re.match(r'^(?:(?:en|es|it)/)?([\w.-]+\.html|\./?|)(\?[^#]*)?(#.*)?$', h)
    if not m:
        return '../' + h   # fichier commun : lang/xl.js, ailes.js, assets/…
    pg, q, frag = m.group(1), m.group(2) or '', m.group(3) or ''
    if pg in ('', '.', './'):
        pg = ''
    pg = CANON.get(pg, pg)
    home = pg in ('', 'index.html')
    params = [p for p in q.lstrip('?').split('&') if p and not p.startswith('lang=')]
    by_path = pg in PAGES or (home and lang == 'en')
    if by_path:
        path = '' if home else SLUG[pg][lang]
        path = path or './'
    else:
        params.append('lang=' + lang)
        path = '../' + ('' if home else pg)
    return path + ('?' + '&'.join(params) if params else '') + frag


def set_meta(doc, attr, key, value, after=None):
    """Remplace <meta attr="key" content="…">, ou l'ajoute après la balise `after` (sinon avant </title>)."""
    tag = '<meta %s="%s" content="%s">' % (attr, key, esc(value))
    pat = re.compile(r'<meta %s="%s" content="[^"]*">' % (attr, re.escape(key)))
    if pat.search(doc):
        return pat.sub(lambda _: tag, doc, count=1)
    anchor = re.search(re.escape(after) + r'[^>]*>', doc) if after else None
    i = anchor.end() if anchor else doc.index('</title>') + len('</title>')
    return doc[:i] + '\n' + tag + doc[i:]


def head_for(doc, lang, title, desc, url, og_title):
    head_end = doc.index('</head>')
    head, rest = doc[:head_end], doc[head_end:]
    head = re.sub(r'<html lang="[^"]*"', '<html lang="%s"' % lang, head, count=1)
    head = re.sub(r'<title>.*?</title>', lambda _: '<title>%s</title>' % esc(title), head, count=1, flags=re.S)
    head = set_meta(head, 'name', 'description', desc)
    # canonique en dur (la page FR la pose par script ; ici elle doit être lisible sans JavaScript)
    head = re.sub(r'<link rel="canonical" href="[^"]*">\n?', '', head)
    i = re.search(r'<meta name="description" content="[^"]*">', head).end()
    head = head[:i] + '\n<link rel="canonical" href="%s">' % url + head[i:]
    head = set_meta(head, 'property', 'og:title', og_title)
    head = set_meta(head, 'property', 'og:description', desc, after='<meta property="og:title"')
    head = set_meta(head, 'property', 'og:url', url, after='<meta property="og:description"')
    if '<meta property="og:image:alt"' in head:
        head = set_meta(head, 'property', 'og:image:alt', og_title)
    head = re.sub(r'<meta property="og:locale(?::alternate)?" content="[^"]*">\n?', '', head)
    loc = '<meta property="og:locale" content="%s">' % LOCALE[lang] + ''.join(
        '\n<meta property="og:locale:alternate" content="%s">' % LOCALE[o] for o in LOCALE if o != lang)
    i = re.search(r'<meta property="og:url" content="[^"]*">', head).end()
    head = head[:i] + '\n' + loc + head[i:]
    for k, v in (('twitter:title', og_title), ('twitter:description', desc)):
        if '<meta name="%s"' % k in head:
            head = set_meta(head, 'name', k, v)

    def ld(m):   # JSON-LD : titre, description, adresse et langue de la copie
        try:
            j = json.loads(m.group(2))
        except ValueError:
            return m.group(0)
        if isinstance(j, dict):
            for k, v in (('headline', og_title), ('description', desc), ('url', url), ('inLanguage', lang)):
                if k in j or k == 'inLanguage':
                    j[k] = v
        return m.group(1) + json.dumps(j, ensure_ascii=False) + m.group(3)
    head = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', ld, head, flags=re.S)
    return head + rest


def og_image(doc, lang, new=None):
    """og:image / twitter:image → version de la langue (og-vitesse.png → og-vitesse-en.png), si le fichier existe."""
    def sub(m):
        name = new or m.group(2) + '-' + lang + '.png'
        if not os.path.exists(os.path.join(OUT, name)):
            print('  ⚠️  %s absente : image FR gardée' % name)
            return m.group(0)
        return m.group(1) + name + '"'
    return re.sub(r'(<meta (?:property="og:image"|name="twitter:image") content="https://simulator\.foil-house\.com/)([\w-]+)\.png"', sub, doc)


def links(doc, lang):
    return re.sub(r'\b(src|href)="([^"]*)"', lambda m: '%s="%s"' % (m.group(1), ref(m.group(2), lang) or m.group(2)), doc)


def write(path, doc):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(doc)


def sitemap():
    """Toutes les adresses, groupées par page, chacune avec ses variantes de langue (hreflang)."""
    day = datetime.date.today().isoformat()
    groups = [{'fr': SITE, 'en': SITE + 'en/'}]
    groups += [dict([('fr', SITE + p)] + [(l, SITE + l + '/' + SLUG[p][l]) for l in LANGS]) for p in PAGES]
    groups += [dict([('fr', SITE + 'formules.html')] + [(l, SITE + 'formules.html?lang=' + l) for l in LANGS])]
    groups += [{'fr': SITE + 'dock.html', 'en': SITE + 'dock.html?lang=en'}]
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for g in groups:
        alts = ''.join('\n    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (l, esc(u)) for l, u in g.items())
        alts += '\n    <xhtml:link rel="alternate" hreflang="x-default" href="%s"/>' % esc(g['fr'])
        for u in g.values():
            out.append('  <url><loc>%s</loc><lastmod>%s</lastmod>%s</url>' % (esc(u), day, alts))
    out.append('</urlset>\n')
    write(os.path.join(OUT, 'sitemap.xml'), '\n'.join(out))


def main():
    n = 0
    for page in PAGES:
        src = open(os.path.join(SRC, page), encoding='utf-8').read()
        m = re.search(r'var M = (\{.*?\})\[M_L\(l\)\]', src)
        if not m:
            sys.exit('%s : bloc seoLang introuvable' % page)
        M = json.loads(m.group(1))
        for lang in LANGS:
            t, d = M[lang]['t'], M[lang]['d']
            url = SITE + lang + '/' + SLUG[page][lang]
            if M[lang].get('u') != url:
                sys.exit('%s : seoLang[%s].u = %s, attendu %s' % (page, lang, M[lang].get('u'), url))
            og = re.sub(r'\s*\|\s*Foil House$', '', t)
            doc = og_image(links(head_for(src, lang, t, d, url, og), lang), lang)
            write(os.path.join(OUT, lang, SLUG[page][lang]), doc)
            n += 1
    # accueil : FR à la racine (index.html en prod = accueil.html), EN dans /en/
    home = os.path.join(SRC, 'accueil.html')
    src = open(home if os.path.exists(home) else os.path.join(SRC, 'index.html'), encoding='utf-8').read()
    doc = head_for(src, 'en', HOME_EN['t'], HOME_EN['d'], SITE + 'en/', 'Pump foil simulator · Foil House')
    doc = og_image(doc, 'en', 'og-accueil-en.png')
    doc = doc.replace('<a href="./" data-l="fr">', '<a href="../" data-l="fr">').replace('<a href="en/" data-l="en">', '<a href="./" data-l="en">')
    write(os.path.join(OUT, 'en', 'index.html'), doc)
    sitemap()
    print('%d pages + sitemap.xml écrits dans %s/{%s}/' % (n + 1, OUT, ','.join(LANGS)))


if __name__ == '__main__':
    main()
