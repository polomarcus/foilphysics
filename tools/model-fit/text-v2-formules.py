# Page formules : chiffres et mots du modèle v2 (FR html + EN dict)
p='formules.html'; s=open(p).read()
P=[
 # s1 lay
 ("<b>environ 60 à 75 % de ton effort devient de la poussée</b>, un peu plus avec une aile élancée 📏 (calé sur des capteurs de puissance).",
  "<b>environ 60 à 72 % de ton effort devient de la poussée</b>, un peu plus avec une aile élancée 📏 (calé sur des estimations de l'app Foilmotion et sur tes repères)."),
 ("<b>about 60 to 75% of your effort becomes thrust</b>, a bit more with a slender wing 📏 (tuned on power meters).",
  "<b>about 60 to 72% of your effort becomes thrust</b>, a bit more with a slender wing 📏 (tuned on Foilmotion app estimates and on your references)."),
 ("<b>~160 W</b> (porter 50 W, frotter 107 W)","<b>~165 W</b> (porter 50 W, frotter 113 W)"),
 ("<b>~160 W</b> (carrying 50 W, rubbing 107 W)","<b>~165 W</b> (carrying 50 W, rubbing 113 W)"),
 ("<b>~220 W</b> (porter 125 W, frotter 90 W)","<b>~225 W</b> (porter 130 W, frotter 97 W)"),
 ("<b>~220 W</b> (carrying 125 W, rubbing 90 W)","<b>~225 W</b> (carrying 130 W, rubbing 97 W)"),
 # s1 phy
 ("η<sub>∞</sub> = 0,83 📏 : moindres carrés (log) sur 2 mesures Foilmotion — GONG Sirus XL 240 W à 79 kg (modèle 227 W, −5 %), Ultra Trail 4XL 198 W à 12,9 km/h (modèle 208 W, +5 %).",
  "η<sub>∞</sub> = 0,80 📏 : moindres carrés (log) sur 2 valeurs de l'app Foilmotion (watts estimés à partir du poignet, méthode non publiée) — GONG Sirus XL 240 W à 79 kg (modèle 219 W, −9 %), Ultra Trail 4XL 198 W à 12,9 km/h (modèle 217 W, +9 %). La littérature (CFD de foils oscillants) suggère un effet de l'AR plus faible : à revoir avec de vraies mesures."),
 ("η<sub>∞</sub> = 0.83 📏: least squares (log) on 2 Foilmotion measurements — GONG Sirus XL 240 W at 79 kg (model 227 W, −5%), Ultra Trail 4XL 198 W at 12.9 km/h (model 208 W, +5%).",
  "η<sub>∞</sub> = 0.80 📏: least squares (log) on 2 values from the Foilmotion app (watts estimated from the wrist, unpublished method) — GONG Sirus XL 240 W at 79 kg (model 219 W, −9%), Ultra Trail 4XL 198 W at 12.9 km/h (model 217 W, +9%). The literature (CFD of oscillating foils) suggests a weaker AR effect: to revisit with real measurements."),
 ("<code>C<sub>L,max</sub> = min( 2π/(1 + 2/AR) · 13°, plafond du profil )</code>, <code>v<sub>décroch</sub> = √(W / (½ρ S C<sub>L,max</sub>))</code>. 13° et plafonds par profil 🧪 (ventilation réelle).",
  "<code>C<sub>L,max</sub> = min( 2π/(1 + 2/AR) · (13° − α<sub>0</sub>), plafond du profil )</code>, <code>v<sub>décroch</sub> = √(W / (½ρ S C<sub>L,max</sub>))</code>. α<sub>0</sub> ≈ −4° 🔬 : un profil cambré porte déjà à 0°, le décrochage se compte depuis la portance nulle. 13° et plafonds par profil 🧪 (ventilation réelle)."),
 ("<code>C<sub>L,max</sub> = min( 2π/(1 + 2/AR) · 13°, profile cap )</code>, <code>v<sub>stall</sub> = √(W / (½ρ S C<sub>L,max</sub>))</code>. 13° and per-profile caps 🧪 (real ventilation).",
  "<code>C<sub>L,max</sub> = min( 2π/(1 + 2/AR) · (13° − α<sub>0</sub>), profile cap )</code>, <code>v<sub>stall</sub> = √(W / (½ρ S C<sub>L,max</sub>))</code>. α<sub>0</sub> ≈ −4° 🔬: a cambered profile already lifts at 0°, so stall is counted from zero lift. 13° and per-profile caps 🧪 (real ventilation)."),
 # s2 lay
 ("<b>79 % pour un régulier</b>","<b>81 % pour un régulier</b>"),("<b>79% for a regular</b>","<b>81% for a regular</b>"),
 ("Débutant 63 %, expert 95 % 🧪.","Débutant 65 %, expert 97 % 🧪."),("Beginner 63%, expert 95% 🧪.","Beginner 65%, expert 97% 🧪."),
 ("<li><b>Ta réserve</b> 🧪 : l'effort que tu peux fournir au-dessus de ton seuil avant d'être vidé, comme un sprint. Valeur typique des sports d'endurance.</li>",
  "<li><b>Ta réserve</b> 📏 : l'effort que tu peux fournir au-dessus de ton seuil avant d'être vidé, comme un sprint. Calée sur des repères terrain, dans le haut de la fourchette des sportifs entraînés.</li>"),
 ("<li><b>Your reserve</b> 🧪: the effort you can give above your threshold before you are empty, like a sprint. Typical value in endurance sports.</li>",
  "<li><b>Your reserve</b> 📏: the effort you can give above your threshold before you are empty, like a sprint. Fitted on field references, at the top of the range for trained athletes.</li>"),
 ("moteur ~213 W → seuil de pompage ~168 W. L'aile longue distance ci-dessus (~160 W) : tu tiens longtemps. L'aile de carve à 12 km/h (~220 W) : ta réserve fond en ~4 min.",
  "moteur ~213 W → seuil de pompage ~172 W. L'aile longue distance ci-dessus (~165 W) : juste sous ton seuil, tu tiens environ une heure. L'aile de carve à 12 km/h (~225 W) : ta réserve fond en ~5 min."),
 ("engine ~213 W → pumping threshold ~168 W. The long-distance wing above (~160 W): you last a long time. The carve wing at 12 km/h (~220 W): your reserve melts in ~4 min.",
  "engine ~213 W → pumping threshold ~172 W. The long-distance wing above (~165 W): just below your threshold, you last about an hour. The carve wing at 12 km/h (~225 W): your reserve melts in ~5 min."),
 # s2 phy
 ("f<sub>pump</sub> = 0,79 📏 : P(Pump Pro 1750) = 181 W tenue 27,5 min ⇒ CP = 181 − W′/1 650 s ≈ 173 W ≈ 0,79 × 220 W. 0,63 et 0,95 🧪.",
  "f<sub>pump</sub> = 0,81 📏 : P(Pump Pro 1750) = 187 W tenue 27,5 min ⇒ CP = 187 − W′/1 650 s ≈ 176 W ≈ 0,81 × 218 W. 0,65 et 0,97 🧪 (littérature : 0,65-0,8 pour un geste nouveau, 0,85-0,9 bien entraîné)."),
 ("f<sub>pump</sub> = 0.79 📏: P(Pump Pro 1750) = 181 W held 27.5 min ⇒ CP = 181 − W′/1,650 s ≈ 173 W ≈ 0.79 × 220 W. 0.63 and 0.95 🧪.",
  "f<sub>pump</sub> = 0.81 📏: P(Pump Pro 1750) = 187 W held 27.5 min ⇒ CP = 187 − W′/1,650 s ≈ 176 W ≈ 0.81 × 218 W. 0.65 and 0.97 🧪 (literature: 0.65-0.8 for a new movement, 0.85-0.9 well trained)."),
 ("<li>W′ = 12,3 kJ 🧪 (capacité au-dessus de la puissance critique, ordre de grandeur cyclisme).</li>",
  "<li>W′ = 18 kJ 📏 (capacité au-dessus de la puissance critique) : calée sur 2 repères de Paul (Pump Pro 1750 : 27,5 min · RSX Carve 1100 : 5 min) ; littérature 9-18 kJ chez les hommes entraînés (Vanhatalo 2007, 2011).</li>"),
 ("<li>W′ = 12.3 kJ 🧪 (capacity above critical power, cycling order of magnitude).</li>",
  "<li>W′ = 18 kJ 📏 (capacity above critical power): fitted on 2 of Paul\\'s references (Pump Pro 1750: 27.5 min · RSX Carve 1100: 5 min); literature 9-18 kJ for trained men (Vanhatalo 2007, 2011).</li>"),
 # s6 phy
 ("η = 0,83·AR/(AR+2) (comme ③)","η = 0,80·AR/(AR+2) (comme ③)"),("η = 0.83·AR/(AR+2) (as in ③)","η = 0.80·AR/(AR+2) (as in ③)"),
 # s7 phy
 ("4 variantes coexistent — 0,83·AR/(AR+2) (longue distance, débuter)","4 variantes coexistent — 0,80·AR/(AR+2) (longue distance, débuter)"),
 ("4 variants coexist — 0.83·AR/(AR+2) (long distance, beginner)","4 variants coexist — 0.80·AR/(AR+2) (long distance, beginner)"),
 ("RSX Carve 1100 : longue distance donne ~1,6 min (Paul, 78 kg, 5 min réelles)","RSX Carve 1100 : longue distance donne ~3 min (Paul, 78 kg, 5 min réelles)"),
 ("RSX Carve 1100: long distance gives ~1.6 min (Paul, 78 kg, 5 min real)","RSX Carve 1100: long distance gives ~3 min (Paul, 78 kg, 5 min real)"),
]
for a,b in P:
    n=s.count(a); assert n==1,(a[:70],n); s=s.replace(a,b)
open(p,'w').write(s); print('ok',len(P))
