# Simplifie la section « La formule, en clair » (long-distance) dans les 4 langues : texte court + origine de chaque nombre,
# les formules complètes passent dans un <details> replié (transparence sans encombrer).
import re, json
NEW = {
'fr': dict(
 lede='<p class="lede">Tout tient en <b>3 étapes</b>. À côté de chaque nombre, d\'où il vient : <b>🔬 physique</b> · <b>📏 mesuré</b> · <b>🧪 estimé</b> (à améliorer).</p>',
 s1='<b>① Ce que l\'aile te coûte</b><code>watts = traînée × vitesse ÷ rendement</code><ul><li><b>Traînée</b> = <b>porter ton poids</b> (moins cher avec plus d\'envergure) + <b>frotter dans l\'eau</b> (aile, mât, fuselage, stab : plus c\'est gros, plus ça freine). 🔬</li><li><b>Rendement</b> = la part de ton effort qui pousse vraiment : <code>0,83 × AR ÷ (AR + 2)</code>. La forme 🔬 : une aile élancée perd moins d\'énergie en bout d\'aile. Le 0,83 📏 : le seul nombre ajusté, sur 2 mesures de capteur (GONG Sirus XL : 240 W mesurés, 227 W modèle · Ultra Trail 4XL : 198 W mesurés, 208 W modèle).</li><li><b>Vitesse</b> : celle qui coûte le moins, mais jamais sous <b>12 km/h</b> 📏 (en dessous, le pump ne glisse plus) ni trop près du décrochage.</li></ul>',
 s2='<b>② Ce que tu peux donner</b><ul><li><b>Ton moteur</b> (ce que tu tiens ~1 h) : tes W/kg selon ta forme 📏 (tables VO2max) × ton poids.</li><li><b>Ta technique</b> : seule une part du moteur devient du pompage. <b>79 %</b> pour un régulier 📏 (78 kg, Pump Pro 1750 + stab 75, lac sans vent : 25-30 min). 63 % débutant, 95 % expert 🧪.</li><li><b>Ta réserve</b> pour les efforts au-dessus de ton seuil : 12,3 kJ 🧪 (valeur typique des sports d\'endurance).</li></ul>',
 s3='<b>③ Combien de temps tu tiens</b><code>bien sous ton seuil → des heures · juste sous → ~1 h · au-dessus → réserve ÷ (watts − seuil)</code>',
 unk='<b>Ce que le modèle ne sait pas</b> : la houle, le vent, la flexion du mât, ta technique en détail. <b>±15 %</b> sur les watts, davantage sur les durées. Il pénalise trop les petites ailes rapides : RSX Carve 1100, 5 min en vrai, ~1,6 min dans le modèle.',
 more='Toutes les formules et coefficients (pour vérifier)'),
'en': dict(
 lede='<p class="lede">It all fits in <b>3 steps</b>. Next to each number, where it comes from: <b>🔬 physics</b> · <b>📏 measured</b> · <b>🧪 estimated</b> (to improve).</p>',
 s1='<b>① What the wing costs you</b><code>watts = drag × speed ÷ efficiency</code><ul><li><b>Drag</b> = <b>carrying your weight</b> (cheaper with more span) + <b>rubbing through the water</b> (wing, mast, fuselage, stab: bigger means more braking). 🔬</li><li><b>Efficiency</b> = the share of your effort that really pushes: <code>0.83 × AR ÷ (AR + 2)</code>. The shape 🔬: a slender wing loses less energy at its tips. The 0.83 📏: the only fitted number, from 2 sensor measurements (GONG Sirus XL: 240 W measured, 227 W model · Ultra Trail 4XL: 198 W measured, 208 W model).</li><li><b>Speed</b>: the one that costs least, but never below <b>12 km/h</b> 📏 (below that, the pump no longer glides) nor too close to stalling.</li></ul>',
 s2='<b>② What you can give</b><ul><li><b>Your engine</b> (what you hold ~1 h): your W/kg for your fitness 📏 (VO2max tables) × your weight.</li><li><b>Your technique</b>: only part of the engine turns into pumping. <b>79%</b> for a regular 📏 (78 kg, Pump Pro 1750 + stab 75, windless lake: 25-30 min). 63% beginner, 95% expert 🧪.</li><li><b>Your reserve</b> for efforts above your threshold: 12.3 kJ 🧪 (typical value in endurance sports).</li></ul>',
 s3='<b>③ How long you last</b><code>well below your threshold → hours · just below → ~1 h · above → reserve ÷ (watts − threshold)</code>',
 unk='<b>What the model does not know</b>: swell, wind, mast flex, your technique in detail. <b>±15%</b> on watts, more on durations. It is too hard on small fast wings: RSX Carve 1100, 5 min in reality, ~1.6 min in the model.',
 more='All formulas and coefficients (to check)'),
'es': dict(
 lede='<p class="lede">Todo cabe en <b>3 pasos</b>. Junto a cada número, de dónde viene: <b>🔬 física</b> · <b>📏 medido</b> · <b>🧪 estimado</b> (a mejorar).</p>',
 s1='<b>① Lo que te cuesta el ala</b><code>vatios = resistencia × velocidad ÷ rendimiento</code><ul><li><b>Resistencia</b> = <b>llevar tu peso</b> (más barato con más envergadura) + <b>rozar en el agua</b> (ala, mástil, fuselaje, estabilizador: cuanto más grande, más frena). 🔬</li><li><b>Rendimiento</b> = la parte de tu esfuerzo que empuja de verdad: <code>0,83 × AR ÷ (AR + 2)</code>. La forma 🔬: un ala esbelta pierde menos energía en las puntas. El 0,83 📏: el único número ajustado, con 2 medidas de sensor (GONG Sirus XL: 240 W medidos, 227 W modelo · Ultra Trail 4XL: 198 W medidos, 208 W modelo).</li><li><b>Velocidad</b>: la que menos cuesta, pero nunca por debajo de <b>12 km/h</b> 📏 (por debajo, el pump ya no planea) ni demasiado cerca de la pérdida.</li></ul>',
 s2='<b>② Lo que puedes dar</b><ul><li><b>Tu motor</b> (lo que aguantas ~1 h): tus W/kg según tu forma 📏 (tablas VO2max) × tu peso.</li><li><b>Tu técnica</b>: solo una parte del motor se convierte en bombeo. <b>79 %</b> para un regular 📏 (78 kg, Pump Pro 1750 + estabilizador 75, lago sin viento: 25-30 min). 63 % principiante, 95 % experto 🧪.</li><li><b>Tu reserva</b> para los esfuerzos por encima de tu umbral: 12,3 kJ 🧪 (valor típico en deportes de resistencia).</li></ul>',
 s3='<b>③ Cuánto tiempo aguantas</b><code>muy por debajo de tu umbral → horas · justo por debajo → ~1 h · por encima → reserva ÷ (vatios − umbral)</code>',
 unk='<b>Lo que el modelo no sabe</b>: el oleaje, el viento, la flexión del mástil, tu técnica en detalle. <b>±15 %</b> en los vatios, más en las duraciones. Penaliza demasiado las alas pequeñas y rápidas: RSX Carve 1100, 5 min en realidad, ~1,6 min en el modelo.',
 more='Todas las fórmulas y coeficientes (para comprobar)'),
'it': dict(
 lede='<p class="lede">Tutto sta in <b>3 passi</b>. Accanto a ogni numero, da dove viene: <b>🔬 fisica</b> · <b>📏 misurato</b> · <b>🧪 stimato</b> (da migliorare).</p>',
 s1='<b>① Quanto ti costa l\'ala</b><code>watt = resistenza × velocità ÷ rendimento</code><ul><li><b>Resistenza</b> = <b>portare il tuo peso</b> (costa meno con più apertura) + <b>attrito nell\'acqua</b> (ala, albero, fusoliera, stabilizzatore: più è grande, più frena). 🔬</li><li><b>Rendimento</b> = la parte del tuo sforzo che spinge davvero: <code>0,83 × AR ÷ (AR + 2)</code>. La forma 🔬: un\'ala slanciata perde meno energia alle estremità. Lo 0,83 📏: l\'unico numero tarato, su 2 misure di sensore (GONG Sirus XL: 240 W misurati, 227 W modello · Ultra Trail 4XL: 198 W misurati, 208 W modello).</li><li><b>Velocità</b>: quella che costa meno, ma mai sotto i <b>12 km/h</b> 📏 (sotto, il pump non scivola più) né troppo vicino allo stallo.</li></ul>',
 s2='<b>② Quello che puoi dare</b><ul><li><b>Il tuo motore</b> (quello che tieni ~1 h): i tuoi W/kg secondo la forma 📏 (tabelle VO2max) × il tuo peso.</li><li><b>La tua tecnica</b>: solo una parte del motore diventa pompaggio. <b>79 %</b> per un regolare 📏 (78 kg, Pump Pro 1750 + stabilizzatore 75, lago senza vento: 25-30 min). 63 % principiante, 95 % esperto 🧪.</li><li><b>La tua riserva</b> per gli sforzi sopra la tua soglia: 12,3 kJ 🧪 (valore tipico negli sport di resistenza).</li></ul>',
 s3='<b>③ Quanto resisti</b><code>ben sotto la soglia → ore · appena sotto → ~1 h · sopra → riserva ÷ (watt − soglia)</code>',
 unk='<b>Quello che il modello non sa</b>: il moto ondoso, il vento, la flessione dell\'albero, la tua tecnica nel dettaglio. <b>±15 %</b> sui watt, di più sulle durate. Penalizza troppo le ali piccole e veloci: RSX Carve 1100, 5 min nella realtà, ~1,6 min nel modello.',
 more='Tutte le formule e i coefficienti (per verificare)')}
def rebuild(body, lang):
    parts = body.split('<div class="fx-step">')
    assert len(parts) == 6, (lang, len(parts))
    N = NEW[lang]; step = lambda x: '<div class="fx-step">'+x+'</div>\n'
    old = ''.join('<div class="fx-step">'+p for p in parts[1:4]).strip()
    return (N['lede']+'\n'+step(N['s1'])+step(N['s2'])+step(N['s3'])+step(N['unk'])
            +'<details class="fx-more"><summary>'+N['more']+'</summary>\n'+old+'\n</details>\n'
            +'<div class="fx-step">'+parts[5])
p='long-distance.html'; s=open(p).read()
op='<div data-i18n="fx-body">'; i=s.index(op)+len(op); end='</div></div>\n  </div>\n  </details>'; j=s.index(end, i)+len('</div>')
s=s[:i]+rebuild(s[i:j],'fr')+s[j:]
k='    \'fx-body\':\''; i=s.index(k)+len(k); j=s.index("',\n", i); en=s[i:j].replace("\\'","'")
s=s[:i]+rebuild(en,'en').replace("'","\\'").replace('\n','')+s[j:]
open(p,'w').write(s)
for lang in ['es','it']:
    fn='lang/'+lang+'.js'; t=open(fn).read(); m=re.search(r"XL\.def\((['\"])"+lang+r"\1,\s*(\{.*\})\);\s*$", t, re.S); d=json.loads(m.group(2))
    d['k']['long-distance']['fx-body']=rebuild(d['k']['long-distance']['fx-body'],lang)
    open(fn,'w').write(t[:m.start()]+'XL.def('+json.dumps(lang)+', '+json.dumps(d, ensure_ascii=False)+');\n')
print('ok')
