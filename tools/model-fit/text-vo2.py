# Textes FR/EN pour le champ VO2max + f_pump 0,73 (long-distance + formules)
import re
def rep(s, pairs, where):
    for a, b in pairs:
        n = s.count(a); assert n == 1, (where, a[:70], n); s = s.replace(a, b)
    return s
p = 'long-distance.html'; s = open(p).read()
s = rep(s, [
 ("Ton moteur</b> (ce que tu tiens ~1 h) : tes W/kg selon ta forme 📏 (tables VO2max) × ton poids.", "Ton moteur</b> (ce que tu tiens ~1 h) : tes W/kg selon ta forme 📏 (tables VO2max) — ou directement la VO2max de ta montre — × ton poids."),
 ("Your engine</b> (what you hold ~1 h): your W/kg for your fitness 📏 (VO2max tables) × your weight.", "Your engine</b> (what you hold ~1 h): your W/kg for your fitness 📏 (VO2max tables) — or straight from your watch\\'s VO2max — × your weight."),
 ("<b>81 %</b> pour un régulier 📏 (calé sur 3 traces GPS d'un seul rider). 65 % débutant, 97 % expert 🧪.", "<b>73 %</b> pour un régulier 📏 (3 traces GPS et un 5 km au seuil, d'un seul rider). 59 % débutant, 87 % expert 🧪."),
 ("<b>81%</b> for a regular 📏 (fitted on 3 GPS tracks from a single rider). 65% beginner, 97% expert 🧪.", "<b>73%</b> for a regular 📏 (3 GPS tracks and a 5 km at threshold, from a single rider). 59% beginner, 87% expert 🧪."),
 ("sportif régulier ~218 W", "moteur mesuré ~240 W"), ("regular athlete ~218 W", "measured engine ~240 W"),
 ("f<sub>pump</sub> = 0,81 régulier 📏 ; 0,65 débutant, 0,97 expert 🧪 (littérature : 0,65-0,8 pour un geste nouveau, 0,85-0,9 bien entraîné).",
  "f<sub>pump</sub> = 0,73 régulier 📏 (seuil de pompage des traces ~176 W ÷ moteur mesuré ~240 W) ; 0,59 débutant, 0,87 expert 🧪 (littérature : 0,65-0,8 pour un geste nouveau, 0,85-0,9 bien entraîné).</li><li>VO2max de montre : <code>W/kg = VO2max × 0,78 × 20,9 ÷ 60 × 0,21</code> (78 % au seuil, 20,9 J par mL d\'oxygène, 21 % de rendement musculaire) ; VO2max 56 → ~240 W à 78 kg, vérifié par un 5 km au seuil en 21:51."),
 ("f<sub>pump</sub> = 0.81 regular 📏; 0.65 beginner, 0.97 expert 🧪 (literature: 0.65-0.8 for a new movement, 0.85-0.9 well trained).",
  "f<sub>pump</sub> = 0.73 regular 📏 (pumping threshold from the tracks ~176 W ÷ measured engine ~240 W); 0.59 beginner, 0.87 expert 🧪 (literature: 0.65-0.8 for a new movement, 0.85-0.9 well trained).</li><li>Watch VO2max: <code>W/kg = VO2max × 0.78 × 20.9 ÷ 60 × 0.21</code> (78% at threshold, 20.9 J per mL of oxygen, 21% muscle efficiency); VO2max 56 → ~240 W at 78 kg, checked with a 5 km at threshold in 21:51."),
], 'ld')
open(p, 'w').write(s)
p = 'formules.html'; s = open(p).read()
s = rep(s, [
 ("<b>Ton moteur</b> 📏 : ce que tu tiens environ une heure, selon ta forme (tables de VO2max de la population).", "<b>Ton moteur</b> 📏 : ce que tu tiens environ une heure, selon ta forme (tables de VO2max de la population), ou calculé depuis la VO2max de ta montre."),
 ("<b>Your engine</b> 📏: what you hold for about an hour, for your fitness (population VO2max tables).", "<b>Your engine</b> 📏: what you hold for about an hour, for your fitness (population VO2max tables), or computed from your watch\\'s VO2max."),
 ("<b>81 % pour un régulier</b> 📏 (calé sur des traces GPS chronométrées jusqu'à épuisement : 78 kg, sportif régulier —", "<b>73 % pour un régulier</b> 📏 (calé sur des traces GPS chronométrées jusqu'à épuisement et un 5 km au seuil : 78 kg, moteur ~240 W —"),
 ("<b>81% for a regular</b> 📏 (fitted on GPS tracks timed to exhaustion: 78 kg, regular athlete —", "<b>73% for a regular</b> 📏 (fitted on GPS tracks timed to exhaustion and a 5 km at threshold: 78 kg, ~240 W engine —"),
 ("Débutant 65 %, expert 97 % 🧪.", "Débutant 59 %, expert 87 % 🧪."), ("Beginner 65%, expert 97% 🧪.", "Beginner 59%, expert 87% 🧪."),
 ("moteur ~213 W → seuil de pompage ~172 W. L'aile longue distance ci-dessus (~160 W) : juste sous ton seuil, tu tiens environ une heure. L'aile de carve (~205 W) : ta réserve fond en ~8 min.",
  "moteur ~213 W → seuil de pompage ~155 W. L'aile longue distance ci-dessus (~160 W) : juste au-dessus de ton seuil, tu tiens ~40 min. L'aile de carve (~205 W) : ta réserve fond en ~5 min."),
 ("engine ~213 W → pumping threshold ~172 W. The long-distance wing above (~160 W): just below your threshold, you last about an hour. The carve wing (~205 W): your reserve melts in ~8 min.",
  "engine ~213 W → pumping threshold ~155 W. The long-distance wing above (~160 W): just above your threshold, you last ~40 min. The carve wing (~205 W): your reserve melts in ~5 min."),
], 'formules')
fr = re.search(r"<li>f<sub>pump</sub> = 0,81 📏 : .*?</li>", s).group(0); en = re.search(r"<li>f<sub>pump</sub> = 0.81 📏: .*?</li>", s).group(0)
s = s.replace(fr, "<li>f<sub>pump</sub> = 0,73 📏 : seuil de pompage calé sur 3 traces GPS de Paul (~176 W ; Pump Pro 1750 stab 50, lac, 15,7 km/h, 22,1 min · Manta stab 65, mer, 14,3-14,4 km/h, 29,7 et 30,2 min) ÷ son moteur mesuré ~240 W (5 km au seuil en 21:51, VO2max 56). 0,59 et 0,87 🧪 (littérature : 0,65-0,8 pour un geste nouveau, 0,85-0,9 bien entraîné).</li><li>VO2max de montre 📏 : <code>W/kg = VO2max × 0,78 × 20,9 ÷ 60 × 0,21</code> (78 % de la VO2max au seuil, 20,9 J par mL d'oxygène, 21 % de rendement musculaire).</li>")
s = s.replace(en, "<li>f<sub>pump</sub> = 0.73 📏: pumping threshold fitted on 3 of Paul\\'s GPS tracks (~176 W; Pump Pro 1750 stab 50, lake, 15.7 km/h, 22.1 min · Manta stab 65, sea, 14.3-14.4 km/h, 29.7 and 30.2 min) ÷ his measured engine ~240 W (5 km at threshold in 21:51, VO2max 56). 0.59 and 0.87 🧪 (literature: 0.65-0.8 for a new movement, 0.85-0.9 well trained).</li><li>Watch VO2max 📏: <code>W/kg = VO2max × 0.78 × 20.9 ÷ 60 × 0.21</code> (78% of VO2max at threshold, 20.9 J per mL of oxygen, 21% muscle efficiency).</li>")
open(p, 'w').write(s); print('ok')
