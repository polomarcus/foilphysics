#!/usr/bin/env python3
"""Images de partage (1200 x 630) : une par page ET par langue, une seule langue par image.

  og-vitesse.png (FR), og-vitesse-en.png, og-vitesse-es.png, og-vitesse-it.png, idem carve, debutant,
  og.png (long-distance FR) + og-en.png…, og-accueil-en.png (accueil anglais ; l'accueil FR garde og-dock.png).

tools/i18n-pages.py met og-<page>-<lang>.png dans chaque copie /en/, /es/, /it/.
Rendu : Chrome sans fenêtre (macOS). Textes : PAGES ci-dessous ; **mot** = en gras blanc dans la phrase.

Usage : python3 tools/og-images/make.py <dossier de sortie>   (ex. ../polomarcus/foilphysics)
"""
import html, os, re, subprocess, sys, tempfile

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# fichier FR : nom de l'image actuelle ; glow = couleur du halo en haut ; acc = couleur d'accent
# t1 / t2 = les deux lignes du titre ; [mot] dans t1/t2 = mot en couleur d'accent ; t2 entier en accent si acc2
PAGES = {
    'vitesse': {'file': 'og-vitesse', 'emoji': '🚀', 'acc': '#f59e0b', 'glow': 'rgba(245,158,11,.10)', 'acc2': True, 'L': {
        'fr': ('La Course', 'aux km/h', "Qu'est-ce qui fait aller un foil **vite** ? Lame fine, petit stab, straps — tes **watts de sprint**."),
        'en': ('The Race', 'for km/h', 'What makes a foil **fast**? Thin blade, small stab, straps — your **sprint watts**.'),
        'es': ('La carrera', 'por los km/h', '¿Qué hace **rápido** a un foil? Ala fina, estabilizador pequeño, straps — tus **vatios de sprint**.'),
        'it': ('La corsa', 'ai km/h', 'Cosa rende **veloce** un foil? Ala sottile, stabilizzatore piccolo, straps — i tuoi **watt di sprint**.')}},
    'long-distance': {'file': 'og', 'emoji': '⚡', 'acc': '#f59e0b', 'glow': 'rgba(245,158,11,.10)', 'acc2': True, 'L': {
        'fr': ('Le Choc', 'des Watts', 'Classique vs longue distance : **où partent tes watts ?** Wh/km, allongement, traînée — vulgarisé.'),
        'en': ('The Watts', 'Showdown', 'Classic vs long-distance: **where do your watts go?** Wh/km, aspect ratio, drag — made friendly.'),
        'es': ('El duelo', 'de los vatios', 'Clásica vs larga distancia: **¿adónde van tus vatios?** Wh/km, alargamiento, resistencia — explicado fácil.'),
        'it': ('La sfida', 'dei watt', 'Classica vs lunga distanza: **dove finiscono i tuoi watt?** Wh/km, allungamento, resistenza — spiegato semplice.')}},
    'carve': {'file': 'og-carve', 'emoji': '🏄', 'acc': '#c084fc', 'glow': 'rgba(129,140,248,.14)', 'acc2': True, 'L': {
        'fr': ('Le Carve', 'tourner serré', 'Envergure courte = **virages vifs**. La physique de la **maniabilité**, aile par aile.'),
        'en': ('The Carve', 'turn tight', 'Short span = **snappy turns**. The physics of **maneuverability**, wing by wing.'),
        'es': ('El carve', 'girar cerrado', 'Envergadura corta = **giros vivos**. La física de la **maniobrabilidad**, ala por ala.'),
        'it': ('Il carve', 'girare stretto', 'Apertura corta = **virate vivaci**. La fisica della **manovrabilità**, ala per ala.')}},
    'debutant': {'file': 'og-debutant', 'emoji': '🎓', 'acc': '#34d399', 'glow': 'rgba(45,212,191,.10)', 'acc2': False, 'L': {
        'fr': ('Bien [débuter]', 'en pump foil', "Le matos qui pardonne : **grande aile, gros stab, mât court** — et la **sécurité d'abord**."),
        'en': ('Learning it', '[right]', 'The forgiving setup: **big wing, big stab, short mast** — and **safety first**.'),
        'es': ('Empezar [bien]', 'en pump foil', 'El material que perdona: **ala grande, estabilizador grande, mástil corto** — y la **seguridad primero**.'),
        'it': ('Iniziare [bene]', 'il pump foil', "L'attrezzatura che perdona: **ala grande, stabilizzatore grande, albero corto** — e la **sicurezza prima di tutto**.")}},
    'accueil': {'file': 'og-accueil', 'emoji': '🌊', 'acc': '#38bdf8', 'glow': 'rgba(56,189,248,.10)', 'acc2': True, 'only': ['en'], 'L': {
        'en': ('The pump foil', 'simulator', 'Foil physics, **explained and playable**: a game, a wing comparator, carving, speed, getting started.')}},
}

TPL = '''<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden}
body{background:radial-gradient(ellipse 900px 520px at 50% -10%, {glow}, transparent 70%), #0f172a;
  color:#fff;font-family:"Inter","SF Pro Display",-apple-system,"Helvetica Neue",sans-serif;position:relative}
.main{position:absolute;left:72px;right:72px;top:0;bottom:74px;display:flex;flex-direction:column;justify-content:center}
.e{font-size:72px;line-height:1;margin-bottom:22px;font-family:"Apple Color Emoji",sans-serif}
h1{font-size:{fs}px;line-height:1.02;font-weight:800;letter-spacing:-.035em}
h1 .a{color:{acc}}
p{margin-top:28px;font-size:36px;line-height:1.35;color:#94a3b8;max-width:1000px;letter-spacing:-.01em}
p b{color:#f1f5f9;font-weight:700}
footer{position:absolute;left:0;right:0;bottom:0;height:74px;border-top:1px solid #1e293b;display:flex;align-items:center;
  justify-content:space-between;padding:0 48px;font-size:24px;color:#64748b;font-weight:600}
footer span{color:#e2e8f0;font-weight:700}
</style></head><body><div class="main"><div class="e">{emoji}</div><h1>{t1}<br>{t2}</h1><p>{sub}</p></div>
<footer>simulator.foil-house.com<span>🌊 pump foil</span></footer></body></html>'''


def title(s, whole_acc):
    s = html.escape(s)
    if whole_acc:
        return '<span class="a">%s</span>' % s
    return re.sub(r'\[(.+?)\]', r'<span class="a">\1</span>', s)


def render(out_png, cfg, lang):
    t1, t2, sub = cfg['L'][lang]
    longest = max(len(re.sub(r'[\[\]]', '', t1)), len(re.sub(r'[\[\]]', '', t2)))
    fs = 112 if longest <= 14 else 96 if longest <= 18 else 84
    doc = (TPL.replace('{glow}', cfg['glow']).replace('{acc}', cfg['acc']).replace('{fs}', str(fs))
           .replace('{emoji}', cfg['emoji'])
           .replace('{t1}', title(t1, False))
           .replace('{t2}', title(t2, cfg['acc2'] and '[' not in t2))
           .replace('{sub}', re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', html.escape(sub))))
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
        f.write(doc)
    try:
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                        '--window-size=1200,630', '--screenshot=' + out_png, 'file://' + f.name],
                       check=True, capture_output=True, timeout=60)
    finally:
        os.remove(f.name)


def main():
    out = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
    only = set(sys.argv[2:])   # optionnel : noms de fichiers à refaire (ex. og-vitesse-es.png)
    for page, cfg in PAGES.items():
        for lang in cfg.get('only', ['fr', 'en', 'es', 'it']):
            name = cfg['file'] + ('' if lang == 'fr' else '-' + lang) + '.png'
            if only and name not in only:
                continue
            render(os.path.join(out, name), cfg, lang)
            print(name)


if __name__ == '__main__':
    main()
