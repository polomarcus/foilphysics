p='formules.html'; s=open(p).read()
P=[
 ("<b>environ 60 à 72 % de ton effort devient de la poussée</b>, un peu plus avec une aile élancée 📏 (calé sur des estimations de l'app Foilmotion et sur tes repères).",
  "<b>environ 75 à 80 % de ton effort devient de la poussée</b>, un peu plus avec une aile élancée 🔬 (simulations de foils oscillants)."),
 ("<b>about 60 to 72% of your effort becomes thrust</b>, a bit more with a slender wing 📏 (tuned on Foilmotion app estimates and on your references).",
  "<b>about 75 to 80% of your effort becomes thrust</b>, a bit more with a slender wing 🔬 (simulations of oscillating foils)."),
 ("Exemple, 75 kg à 12 km/h.","Exemple, 75 kg à 13,5 km/h."),("Example, 75 kg at 12 km/h.","Example, 75 kg at 13.5 km/h."),
 ("<b>~165 W</b> (porter 50 W, frotter 113 W)","<b>~160 W</b> (porter 41 W, frotter 121 W)"),("<b>~165 W</b> (carrying 50 W, rubbing 113 W)","<b>~160 W</b> (carrying 41 W, rubbing 121 W)"),
 ("<b>~225 W</b> (porter 130 W, frotter 97 W) — la courte paie surtout pour porter.","<b>~205 W</b> (porter 102 W, frotter 105 W) — la courte paie bien plus pour porter."),
 ("<b>~225 W</b> (carrying 130 W, rubbing 97 W) — the short one mostly pays to carry you.","<b>~205 W</b> (carrying 102 W, rubbing 105 W) — the short one pays far more to carry you."),
 ("<code>D<sub>p</sub> = ½ρv² · (S·C<sub>D0</sub> + A<sub>mât</sub>","<code>D<sub>p</sub> = ½ρv² · (S·C<sub>D0</sub>·0,68 + A<sub>mât</sub>"),
 ("<code>D<sub>p</sub> = ½ρv² · (S·C<sub>D0</sub> + A<sub>mast</sub>","<code>D<sub>p</sub> = ½ρv² · (S·C<sub>D0</sub>·0.68 + A<sub>mast</sub>"),
 ("C<sub>D0</sub> du profil 0,008 à 0,018 (polaires XFOIL, 🔬) ;","C<sub>D0</sub> du profil 0,008 à 0,018 (polaires XFOIL, 🔬), × 0,68 📏 (calage GPS : les valeurs du catalogue sont pessimistes) ;"),
 ("Profile C<sub>D0</sub> 0.008 to 0.018 (XFOIL polars, 🔬);","Profile C<sub>D0</sub> 0.008 to 0.018 (XFOIL polars, 🔬), × 0.68 📏 (GPS calibration: catalogue values are pessimistic);"),
]
# rendement (s1-phy) : remplacer la phrase complète, FR et EN
import re
fr_eta = re.search(r"<li>Rendement de pompage : .*?</li>", s).group(0)
en_eta = re.search(r"<li>Pumping efficiency: .*?</li>", s).group(0)
P += [(fr_eta, "<li>Rendement de pompage : <code>η = min(0,85 ; η<sub>∞</sub> · AR / (AR + 0,7))</code>, AR = b²/S. La forme 🔬 : CFD de foils oscillants (Sani 2021 : η<sub>3D</sub>/η<sub>2D</sub> ≈ AR/(AR + 0,7)) ; η<sub>∞</sub> = 0,82 🔬 ≈ rendement 2D d'un foil pompé lentement (Garrick, fréquence réduite 0,12-0,15). Facteur rigidité de mât 0,90 / 1,00 / 1,06 🧪.</li>"),
      (en_eta, "<li>Pumping efficiency: <code>η = min(0.85; η<sub>∞</sub> · AR / (AR + 0.7))</code>, AR = b²/S. The shape 🔬: CFD of oscillating foils (Sani 2021: η<sub>3D</sub>/η<sub>2D</sub> ≈ AR/(AR + 0.7)); η<sub>∞</sub> = 0.82 🔬 ≈ 2D efficiency of a slowly pumped foil (Garrick, reduced frequency 0.12-0.15). Mast stiffness factor 0.90 / 1.00 / 1.06 🧪.</li>")]
P += [
 ("<b>81 % pour un régulier</b> 📏 (mesuré : 78 kg, sportif régulier, Takoon Pump Pro 1750 + stab 75, lac sans vent → 25-30 min).",
  "<b>81 % pour un régulier</b> 📏 (calé sur des traces GPS chronométrées jusqu'à épuisement : 78 kg, sportif régulier — Pump Pro 1750 sur un lac à 15,7 km/h pendant 22 min, Manta 2000 en mer à 14,4 km/h pendant 30 min)."),
 ("<b>81% for a regular</b> 📏 (measured: 78 kg, regular athlete, Takoon Pump Pro 1750 + stab 75, windless lake → 25-30 min).",
  "<b>81% for a regular</b> 📏 (fitted on GPS tracks timed to exhaustion: 78 kg, regular athlete — Pump Pro 1750 on a lake at 15.7 km/h for 22 min, Manta 2000 at sea at 14.4 km/h for 30 min)."),
 ("Calée sur des repères terrain, dans le haut de la fourchette des sportifs entraînés.","Calée sur les mêmes traces, au milieu de la fourchette des sportifs entraînés."),
 ("Fitted on field references, at the top of the range for trained athletes.","Fitted on the same tracks, in the middle of the range for trained athletes."),
 ("L'aile longue distance ci-dessus (~165 W) : juste sous ton seuil, tu tiens environ une heure. L'aile de carve à 12 km/h (~225 W) : ta réserve fond en ~5 min.",
  "L'aile longue distance ci-dessus (~160 W) : juste sous ton seuil, tu tiens environ une heure. L'aile de carve (~205 W) : ta réserve fond en ~8 min."),
 ("The long-distance wing above (~165 W): just below your threshold, you last about an hour. The carve wing at 12 km/h (~225 W): your reserve melts in ~5 min.",
  "The long-distance wing above (~160 W): just below your threshold, you last about an hour. The carve wing (~205 W): your reserve melts in ~8 min."),
]
fr_f = re.search(r"<li>f<sub>pump</sub> = 0,81 📏 : .*?</li>", s).group(0); en_f = re.search(r"<li>f<sub>pump</sub> = 0.81 📏: .*?</li>", s).group(0)
fr_w = re.search(r"<li>W′ = 18 kJ 📏 .*?</li>", s).group(0); en_w = re.search(r"<li>W′ = 18 kJ 📏 .*?</li>", s[s.index("'s2-phy'"):]).group(0)
P += [(fr_f, "<li>f<sub>pump</sub> = 0,81 📏 : calé avec W′ et le C<sub>D0</sub> × 0,68 sur 3 traces GPS de Paul (78 kg) — Pump Pro 1750 stab 50, lac, 15,7 km/h, 22,1 min · Manta 2000 stab 65, mer (+10 %), 14,3-14,4 km/h, 29,7 et 30,2 min. 0,65 et 0,97 🧪 (littérature : 0,65-0,8 pour un geste nouveau, 0,85-0,9 bien entraîné).</li>"),
      (en_f, "<li>f<sub>pump</sub> = 0.81 📏: fitted together with W′ and the C<sub>D0</sub> × 0.68 on 3 of Paul\\'s GPS tracks (78 kg) — Pump Pro 1750 stab 50, lake, 15.7 km/h, 22.1 min · Manta 2000 stab 65, sea (+10%), 14.3-14.4 km/h, 29.7 and 30.2 min. 0.65 and 0.97 🧪 (literature: 0.65-0.8 for a new movement, 0.85-0.9 well trained).</li>"),
      (fr_w, "<li>W′ = 16 kJ 📏 (capacité au-dessus de la puissance critique), calée sur les mêmes traces ; littérature 9-18 kJ chez les hommes entraînés (Vanhatalo 2007, 2011).</li>"),
      (en_w, "<li>W′ = 16 kJ 📏 (capacity above critical power), fitted on the same tracks; literature 9-18 kJ for trained men (Vanhatalo 2007, 2011).</li>")]
P += [
 ("<li>jamais sous <b>12 km/h</b> 📏 : c'est la vitesse réelle mesurée sur les grandes ailes ; en dessous, le pump ne glisse plus.</li>",
  "<li>jamais sous <b>13,5 km/h</b> 📏 : entre les records de plusieurs heures (12,7-13,6 km/h) et les efforts de 20-30 min chronométrés au GPS (14-16 km/h).</li>"),
 ("<li>never below <b>12 km/h</b> 📏: the real speed measured on big wings; below it, the pump no longer glides.</li>",
  "<li>never below <b>13.5 km/h</b> 📏: between multi-hour records (12.7-13.6 km/h) and 20-30 min efforts timed by GPS (14-16 km/h).</li>"),
 ("1,3 · v<sub>décroch</sub>, 12 km/h )","1,3 · v<sub>décroch</sub>, 13,5 km/h )"),("1.3 · v<sub>stall</sub>, 12 km/h )","1.3 · v<sub>stall</sub>, 13.5 km/h )"),
 ("12 km/h 📏 (Ultra Trail 5XL tenue 2 h 38 à 12 km/h, Ultra Trail 4XL à 12,9 km/h).","13,5 km/h 📏 (records : Iten 54,8 km en 4 h 02 à 13,6 km/h, Pimbel ~2 h à 13 km/h, Baudoux 44 km en 3 h 26 ; traces GPS de Paul : 14,3-15,7 km/h sur 20-30 min)."),
 ("12 km/h 📏 (Ultra Trail 5XL held 2 h 38 at 12 km/h, Ultra Trail 4XL at 12.9 km/h).","13.5 km/h 📏 (records: Iten 54.8 km in 4 h 02 at 13.6 km/h, Pimbel ~2 h at 13 km/h, Baudoux 44 km in 3 h 26; Paul\\'s GPS tracks: 14.3-15.7 km/h over 20-30 min)."),
 ("η = 0,80·AR/(AR+2) (comme ③)","η et C<sub>D0</sub> × 0,68 comme ③"),("η = 0.80·AR/(AR+2) (as in ③)","η and C<sub>D0</sub> × 0.68 as in ③"),
 ("4 variantes coexistent — 0,80·AR/(AR+2) (longue distance, débuter)","4 variantes coexistent — 0,82·AR/(AR+0,7) (longue distance, débuter)"),
 ("4 variants coexist — 0.80·AR/(AR+2) (long distance, beginner)","4 variants coexist — 0.82·AR/(AR+0.7) (long distance, beginner)"),
 ("RSX Carve 1100 : longue distance donne ~3 min (Paul, 78 kg, 5 min réelles)","RSX Carve 1100 (stab 130) : longue distance donne ~4 min (Paul, 78 kg, ≤ 5 min ressenties)"),
 ("RSX Carve 1100: long distance gives ~3 min (Paul, 78 kg, 5 min real)","RSX Carve 1100 (stab 130): long distance gives ~4 min (Paul, 78 kg, ≤ 5 min felt)"),
 ("Plancher 12 km/h (longue distance) vs 11 km/h (carve, débuter).","Plancher 13,5 km/h (longue distance) vs 11 km/h (carve, débuter)."),
 ("12 km/h floor (long distance) vs 11 km/h (carve, beginner).","13.5 km/h floor (long distance) vs 11 km/h (carve, beginner)."),
 ("Par exemple, la page longue distance est trop dure avec les petites ailes rapides, la page Carve est calée exactement dessus.","Par exemple, la page Carve a encore son propre calage, sur une petite aile rapide."),
 ("For example, the long-distance page is too hard on small fast wings, while the Carve page is tuned exactly on them.","For example, the Carve page still has its own calibration, on a small fast wing."),
]
for a,b in P:
    n=s.count(a); assert n==1,(a[:80],n); s=s.replace(a,b)
open(p,'w').write(s); print('ok', len(P))
