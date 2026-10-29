# Corrections issues de la revue v3 (texte 4 langues + commentaires de code)
import re, json
def rep(s, pairs, where):
    for a, b in pairs:
        n = s.count(a); assert n == 1, (where, a[:70], n); s = s.replace(a, b)
    return s
# ---------- long-distance.html : FR (html) + EN (dict) + commentaires ----------
p = 'long-distance.html'; s = open(p).read()
s = rep(s, [
 ("Pour les expliquer avec un seuil réaliste, la traînée de profil du catalogue est réduite de 32 % (profil moyen 0,013 → 0,009).", "Pour les expliquer avec un seuil réaliste (en comptant +10 % pour la mer, supposé), le frottement de l'aile annoncé par les catalogues est réduit d'un tiers."),
 ("To explain them with a realistic threshold, the catalogue profile drag is reduced by 32% (average profile 0.013 → 0.009).", "To explain them with a realistic threshold (counting +10% for the sea, assumed), the wing friction given by the catalogues is cut by a third."),
 ("<b>81 %</b> pour un régulier 📏 (calé sur les traces GPS).", "<b>81 %</b> pour un régulier 📏 (calé sur 3 traces GPS d'un seul rider)."),
 ("<b>81%</b> for a regular 📏 (fitted on the GPS tracks).", "<b>81%</b> for a regular 📏 (fitted on 3 GPS tracks from a single rider)."),
 ("16 kJ 📏 (calée sur les traces ; milieu de la fourchette des sportifs entraînés)", "16 kJ 📏 (calée sur les mêmes traces ; haut de la fourchette des sportifs entraînés)"),
 ("16 kJ 📏 (fitted on the tracks; middle of the range for trained athletes)", "16 kJ 📏 (fitted on the same tracks; upper part of the range for trained athletes)"),
 ("C<sub>d0</sub> du catalogue 0,011-0,018", "C<sub>d0</sub> du catalogue 0,008-0,018"), ("catalogue C<sub>d0</sub> 0.011-0.018", "catalogue C<sub>d0</sub> 0.008-0.018"),
 ("mer (+10 %), 14,3-14,4 km/h, 29,7 et 30,2 min → 27 min", "mer (+10 %, supposé), 14,3-14,4 km/h, 29,7 et 30,2 min → 24-31 min (très sensible à 0,1 km/h près)"),
 ("sea (+10%), 14.3-14.4 km/h, 29.7 and 30.2 min → 27 min", "sea (+10%, assumed), 14.3-14.4 km/h, 29.7 and 30.2 min → 24-31 min (very sensitive to 0.1 km/h)"),
 ("= 83 % du seuil d\'un expert, Pimbel (2 h, Ultra Trail 4XL, 60 kg) = 74 %", "≈ 80 % du seuil d\'un expert, Pimbel (2 h, Ultra Trail 4XL, 60 kg) ≈ 73 %"),
 ("= 83% of an expert\\'s threshold, Pimbel (2 h, Ultra Trail 4XL, 60 kg) = 74%", "≈ 80% of an expert\\'s threshold, Pimbel (2 h, Ultra Trail 4XL, 60 kg) ≈ 73%"),
 ("Foilmotion (watts estimés au poignet) lit 25-38 % plus haut.", "Foilmotion (watts estimés au poignet) lit ~20 % plus haut."),
 ("Foilmotion (watts estimated at the wrist) reads 25-38% higher.", "Foilmotion (watts estimated at the wrist) reads ~20% higher."),
 ("Contrôles hors calage : Iten 4 h 02 = 83 % du seuil d'un expert · Pimbel 2 h = 74 %. Foilmotion (estimations poignet) lit 25-38 % au-dessus.",
  "Contrôles hors calage : Iten 4 h 02 ≈ 80 % du seuil d'un expert · Pimbel 2 h ≈ 73 %. Foilmotion (estimations poignet) lit ~20 % au-dessus."),
 ("25-30 min → 187 W − 18 kJ/27,5 min ≈ 176 W ≈ 0,81 × 218) ;", "v3 : calé avec W′ 16 kJ et C_D0 × 0,68 sur 3 traces GPS (Pump Pro stab 50 lac 15,7 km/h 22,1 min, Manta mer 2 × 30 min) → ≈ 177 W ≈ 0,81 × 218) ;"),
], 'long-distance')
s = re.sub(r"(\{n:'RSX Carve 1100', b:112, s:1100, cd0:0\.014, clMax:1\.5,[^\n]*?//) portance max comme la page carve", r"\1 portance max 1,5 comme ses sœurs RSX (oct. 2026 ; la page carve plafonne encore à 1,15)", s)
open(p, 'w').write(s)
# ---------- formules.html : FR + EN ----------
p = 'formules.html'; s = open(p).read()
s = rep(s, [
 ("Calée sur les mêmes traces, au milieu de la fourchette des sportifs entraînés.", "Calée sur les mêmes traces, dans le haut de la fourchette des sportifs entraînés."),
 ("Fitted on the same tracks, in the middle of the range for trained athletes.", "Fitted on the same tracks, in the upper part of the range for trained athletes."),
 ("<li>Rendement de pompage : <code>η = min(0,85 ;", "<li>Rendement de pompage (longue distance, débuter) : <code>η = min(0,85 ;"),
 ("<li>Pumping efficiency: <code>η = min(0.85;", "<li>Pumping efficiency (long distance, beginner): <code>η = min(0.85;"),
 ("<li>Portance max 🔬 : <code>C<sub>L,max</sub>", "<li>Portance max 🔬 (longue distance, débuter ; carve et vitesse : 13° sans α<sub>0</sub>) : <code>C<sub>L,max</sub>"),
 ("<li>Max lift 🔬: <code>C<sub>L,max</sub>", "<li>Max lift 🔬 (long distance, beginner; carve and speed: 13° without α<sub>0</sub>): <code>C<sub>L,max</sub>"),
 ("× 0,68 📏 (calage GPS : les valeurs du catalogue sont pessimistes) ;", "× 0,68 📏 en longue distance et débuter (calage GPS : les valeurs du catalogue sont pessimistes) ;"),
 ("× 0.68 📏 (GPS calibration: catalogue values are pessimistic);", "× 0.68 📏 in long distance and beginner (GPS calibration: catalogue values are pessimistic);"),
], 'formules')
FR7 = "<li>Portance max : 17° depuis la portance nulle (longue distance, débuter) vs 13° (carve, vitesse) ; profil × 0,68 seulement en longue distance et débuter.</li>"
EN7 = "<li>Max lift: 17° from zero lift (long distance, beginner) vs 13° (carve, speed); profile × 0.68 only in long distance and beginner.</li>"
i = s.index('data-i18n="s7-phy"'); j = s.index('</ul>', i); s = s[:j] + FR7 + s[j:]
i = s.index("    's7-phy':'"); j = s.index("</ul>", i); s = s[:j] + EN7 + s[j:]
open(p, 'w').write(s)
# ---------- lang/es.js, lang/it.js ----------
L = {
 'es': dict(fx=[("marca un 25-38 % más.", "marca un ~20 % más."),
   ("la resistencia de perfil del catálogo se reduce un 32 % (perfil medio 0,013 → 0,009).", "(contando +10 % por el mar, supuesto) el rozamiento del ala que dan los catálogos se reduce un tercio."),
   ("(ajustada con las trazas; en mitad del rango de los deportistas entrenados)", "(ajustada con las mismas trazas; en la parte alta del rango de los deportistas entrenados)"),
   ("29,7 y 30,2 min → 27 min", "29,7 y 30,2 min → 24-31 min (muy sensible a 0,1 km/h)"), ("= 83 % del umbral de un experto", "≈ 80 % del umbral de un experto"), ("60 kg) = 74 %", "60 kg) ≈ 73 %"),
   ("de catálogo 0,011-0,018", "de catálogo 0,008-0,018"), ("📏 (ajustado con las trazas GPS).", "📏 (ajustado con 3 trazas GPS de un solo rider).")],
   s2lay=[("Ajustada con las mismas trazas, en mitad del rango de los deportistas entrenados", "Ajustada con las mismas trazas, en la parte alta del rango de los deportistas entrenados")],
   tag_eta=" (larga distancia, principiante)", tag_cl=" (larga distancia, principiante; carve y velocidad: 13° sin α<sub>0</sub>)",
   s7="<li>Sustentación máxima: 17° desde la sustentación nula (larga distancia, principiante) frente a 13° (carve, velocidad); perfil × 0,68 solo en larga distancia y principiante.</li>"),
 'it': dict(fx=[("segna il 25-38 % in più.", "segna il ~20 % in più."),
   ("la resistenza di profilo del catalogo è ridotta del 32 % (profilo medio 0,013 → 0,009).", "(contando +10 % per il mare, supposto) l'attrito dell'ala dichiarato dai cataloghi è ridotto di un terzo."),
   ("(tarata sulle tracce; a metà della forbice degli sportivi allenati)", "(tarata sulle stesse tracce; nella parte alta della forbice degli sportivi allenati)"),
   ("29,7 e 30,2 min → 27 min", "29,7 e 30,2 min → 24-31 min (molto sensibile a 0,1 km/h)"), ("= 83 % della soglia di un esperto", "≈ 80 % della soglia di un esperto"), ("60 kg) = 74 %", "60 kg) ≈ 73 %"),
   ("da catalogo 0,011-0,018", "da catalogo 0,008-0,018"), ("📏 (tarato sulle tracce GPS).", "📏 (tarato su 3 tracce GPS di un solo rider).")],
   s2lay=[("Tarata sulle stesse tracce, a metà dell'intervallo degli sportivi allenati", "Tarata sulle stesse tracce, nella parte alta dell'intervallo degli sportivi allenati")],
   tag_eta=" (lunga distanza, principiante)", tag_cl=" (lunga distanza, principiante; carve e velocità: 13° senza α<sub>0</sub>)",
   s7="<li>Portanza massima: 17° dalla portanza nulla (lunga distanza, principiante) contro 13° (carve, velocità); profilo × 0,68 solo in lunga distanza e principiante.</li>"),
}
for lang, T in L.items():
    fn = 'lang/'+lang+'.js'; t = open(fn).read(); m = re.search(r"XL\.def\((['\"])"+lang+r"\1,\s*(\{.*\})\);\s*$", t, re.S); d = json.loads(m.group(2))
    ld = d['k']['long-distance']; F = d['k']['formules']
    ld['fx-body'] = rep(ld['fx-body'], T['fx'], lang+' fx')
    F['s2-lay'] = rep(F['s2-lay'], T['s2lay'], lang+' s2-lay')
    ph = F['s1-phy']
    ph, n1 = re.subn(r"(<li>[^<]*?)(\s*:\s*<code>η = min\(0,85)", lambda mm: mm.group(1) + T['tag_eta'] + mm.group(2), ph, count=1)
    ph, n2 = re.subn(r"(<li>[^<]*?🔬)(\s*:\s*<code>C<sub>L,max</sub>)", lambda mm: mm.group(1) + T['tag_cl'] + mm.group(2), ph, count=1)
    assert n1 == 1 and n2 == 1, (lang, n1, n2); F['s1-phy'] = ph
    j = F['s7-phy'].rindex('</ul>'); F['s7-phy'] = F['s7-phy'][:j] + T['s7'] + F['s7-phy'][j:]
    if lang == 'it':
        for k in list(F.keys()): F[k] = F[k].replace('strisciare', 'sfregare')
        ld['fx-body'] = ld['fx-body'].replace('strisciare', 'sfregare')
    open(fn, 'w').write(t[:m.start()] + 'XL.def(' + json.dumps(lang) + ', ' + json.dumps(d, ensure_ascii=False) + ');\n')
print('ok')
