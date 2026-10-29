#!/usr/bin/env python3
"""Ajoute / remplace des traductions dans lang/es.js et lang/it.js.
Usage : python3 tools/i18n-add.py patch.json
patch.json = {"es": {"s": {"<texte anglais>": "<traduction>"}, "k": {"<page>": {"<clé data-i18n>": "<html>"}}}, "it": {...}}
(clé « s » = texte anglais passé à t(fr, en) ; « k » = blocs data-i18n, rangés par page : long-distance, carve, vitesse, debutant)"""
import json, re, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
patch = json.load(open(sys.argv[1]))
for lang, P in patch.items():
    fn = os.path.join(ROOT, 'lang', lang + '.js'); src = open(fn).read()
    m = re.search(r"XL\.def\((['\"])" + lang + r"\1,\s*(\{.*\})\);\s*$", src, re.S)
    d = json.loads(m.group(2)); head = src[:m.start()]
    d['s'].update(P.get('s', {}))
    for page, kv in P.get('k', {}).items(): d['k'].setdefault(page, {}).update(kv)
    open(fn, 'w').write(head + 'XL.def(' + json.dumps(lang) + ', ' + json.dumps(d, ensure_ascii=False) + ');\n')
    print(lang, 's', len(d['s']), 'k', sum(len(v) for v in d['k'].values()))
