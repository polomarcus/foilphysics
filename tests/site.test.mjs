// Tests de régression du site — zéro dépendance, moteur node:test natif.
// Lancer : node --test tests/
//
// Principe : le moteur physique est EXTRAIT du HTML déployé (pas recopié),
// donc toute dérive entre le code réel et les chiffres affichés fait échouer les tests.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vitesse = readFileSync(join(root, 'vitesse.html'), 'utf8');
const index = readFileSync(join(root, 'long-distance.html'), 'utf8');
const debutant = readFileSync(join(root, 'debutant.html'), 'utf8');
const carve = readFileSync(join(root, 'carve.html'), 'utf8');

/* ---------- extraction du moteur réel de vitesse.html ---------- */
function extractEngine(src) {
  const grab = (re, what) => {
    const m = src.match(re);
    assert.ok(m, `extraction impossible : ${what}`);
    return m[0];
  };
  const consts = [
    grab(/const RHO=1025[^\n]*/, 'constantes RHO'),
    grab(/const M_IMM=[^\n]*/, 'constante M_IMM'),
    grab(/const CDA=[^\n]*/, 'constantes CDA'),
  ].join('\n');
  const model = grab(/function model\(c\)\{[\s\S]*?\n {2}\}/, 'function model');
  const vmax = grab(/function vmax\(c\)\{[\s\S]*?\n {2}\}/, 'function vmax');
  return new Function(`${consts}\n${model}\n${vmax}\n return {model, vmax, G};`)();
}

const eng = extractEngine(vitesse);
const G = eng.G;
const kmh = (v) => v * 3.6;
const base = { Am: 0.050, As: 0.020, W: 75 * G }; // mât 13 mm, stab 50, 75 kg
const FIN = { cd0: 0.008, clMax: 0.62 };
const AFF = { cd0: 0.0095, clMax: 0.80 };
const MOY = { cd0: 0.013, clMax: 1.10 };
const between = (val, lo, hi, msg) =>
  assert.ok(val >= lo && val <= hi, `${msg} : ${val.toFixed(2)} hors de [${lo}, ${hi}]`);

/* ---------- garde-fous structurels du solveur ---------- */

test('vmax respecte le décrochage (bug du 04/08) : jamais de Vmax sous la vitesse mini de vol', () => {
  // cas concret qui ne vole pas : 700 cm² · 75 cm à 450 W (il faut ~534 W pour tenir 22,8 km/h)
  const r = eng.vmax({ ...base, ...FIN, S: 0.070, b: 0.75, straps: 1, P: 450 });
  assert.ok(Number.isNaN(r.v), 'devrait renvoyer NaN : décroche au-dessus du plafond watts');
  assert.ok(r.vlow > 0 && r.need > 450, 'doit fournir vlow et les watts nécessaires');
  // invariant balayé sur une grille de setups : v affichée ⇒ v ≥ vlow
  for (const S of [0.055, 0.070, 0.090, 0.120, 0.150])
    for (const b of [0.60, 0.75, 0.90, 1.05])
      for (const P of [300, 500, 700, 1000, 1400])
        for (const prof of [FIN, AFF, MOY]) {
          const g = eng.vmax({ ...base, ...prof, S, b, straps: 1, P });
          if (!Number.isNaN(g.v))
            assert.ok(g.v >= g.vlow - 1e-9, `Vmax ${kmh(g.v).toFixed(1)} < min vol ${kmh(g.vlow).toFixed(1)} (S=${S}, b=${b}, P=${P})`);
        }
});

test('plus de watts → plus vite ; plus de stab → plus lent ; straps → plus vite', () => {
  const c = { ...base, ...AFF, S: 0.090, b: 1.0, straps: 1, P: 700 };
  assert.ok(eng.vmax({ ...c, P: 900 }).v > eng.vmax(c).v, 'watts');
  assert.ok(eng.vmax({ ...c, As: 0.080 }).v < eng.vmax(c).v, 'stab');
  assert.ok(eng.vmax({ ...c, straps: 1.2 }).v > eng.vmax(c).v, 'straps');
});

/* ---------- chaque chiffre affiché sur la page (régression de calibrage) ---------- */

test('défauts (900 cm² · 100 cm · affûté) : ~25 km/h à 600 W, vol dès ~18', () => {
  const r = eng.vmax({ ...base, ...AFF, S: 0.090, b: 1.0, straps: 1, P: 600 });
  between(kmh(r.v), 24.5, 25.8, 'Vmax défaut');
  between(kmh(r.vlow), 17, 19, 'min vol défaut');
});

test('carte combo 600 W : 725·100 fin → ~27 km/h, fenêtre 22-27', () => {
  const r = eng.vmax({ ...base, ...FIN, S: 0.0725, b: 1.0, straps: 1, P: 600 });
  between(kmh(r.v), 26.3, 27.5, 'Vmax combo 600');
  between(kmh(r.vlow), 21.5, 23, 'vlow combo 600');
});

test('carte combo 800 W : 550·88 fin → ~30 km/h, fenêtre 26-30', () => {
  const r = eng.vmax({ ...base, ...FIN, S: 0.055, b: 0.88, straps: 1, P: 800 });
  between(kmh(r.v), 29.5, 31, 'Vmax combo 800');
  between(kmh(r.vlow), 25, 27, 'vlow combo 800');
});

test('carte ✅ : croisière 1500 → lame 725 fine ≈ +7 km/h à 800 W', () => {
  const cru = eng.vmax({ ...base, ...MOY, S: 0.15, b: 0.90, straps: 1, P: 800 });
  const lam = eng.vmax({ ...base, ...FIN, S: 0.0725, b: 1.0, straps: 1, P: 800 });
  between(kmh(lam.v - cru.v), 6.3, 8.2, 'delta croisière→lame');
});

test('carte ❌ stab : 200 coûte ~3,5 km/h, 100 en coûte ~1,3 (Flow 700 @1000 W strappé)', () => {
  const f7 = { ...base, ...AFF, S: 0.070, b: 0.865, straps: 1.2, P: 1000 };
  const s50 = eng.vmax(f7);
  between(kmh(s50.v - eng.vmax({ ...f7, As: 0.080 }).v), 3.0, 4.0, 'stab 200');
  between(kmh(s50.v - eng.vmax({ ...f7, As: 0.040 }).v), 1.0, 1.6, 'stab 100');
});

test('carte 🔄 : envergure +15 cm ≈ +1,4 km/h', () => {
  const f7 = { ...base, ...AFF, S: 0.070, b: 0.865, straps: 1.2, P: 1000 };
  between(kmh(eng.vmax({ ...f7, b: 1.015 }).v - eng.vmax(f7).v), 1.1, 1.7, 'envergure');
});

test('carte 🦶 : straps ≈ +2 km/h ; lame 600 strappée : 30≈750 W, 33≈1000 W, 37≈1300 W', () => {
  const f7 = { ...base, ...AFF, S: 0.070, b: 0.865, P: 1000 };
  between(kmh(eng.vmax({ ...f7, straps: 1.2 }).v - eng.vmax({ ...f7, straps: 1 }).v), 1.7, 2.4, 'straps');
  const m6 = eng.model({ ...base, ...AFF, S: 0.060, b: 0.80, straps: 1.2 });
  between(m6.P(30 / 3.6), 700, 800, '30 km/h');
  between(m6.P(33 / 3.6), 940, 1060, '33 km/h');
  between(m6.P(37 / 3.6), 1230, 1420, '37 km/h — champion de France');
});

test('tldr : à 25 km/h, l’air freine autant qu’un stab 100', () => {
  const v = 25 / 3.6;
  const air = 0.5 * 1.2 * 0.45 * v ** 3;
  const stab100 = 0.5 * 1025 * v * v * 0.040 * 0.012 * v;
  between(air, 80, 100, 'air');
  between(stab100, 70, 95, 'stab 100');
  between(air / stab100, 0.8, 1.35, 'ratio air/stab100');
});

test('carte 🫀 : loi du cube — watts ×2 ≈ +26 % de Vmax', () => {
  const c = { ...base, ...AFF, S: 0.090, b: 1.0, straps: 1 };
  const gain = eng.vmax({ ...c, P: 1200 }).v / eng.vmax({ ...c, P: 600 }).v - 1;
  between(gain * 100, 18, 33, 'gain ∛2');
});

/* ---------- santé structurelle des deux pages ---------- */

for (const [name, src] of [['vitesse.html', vitesse], ['long-distance.html', index], ['debutant.html', debutant], ['carve.html', carve]]) {
  test(`${name} : couverture i18n complète (toute clé data-i18n existe dans le dico EN)`, () => {
    const used = new Set([...src.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]));
    const dict = src.match(/const EN\s*=\s*\{([\s\S]*?)\n\s*\};/);
    assert.ok(dict, 'dico EN introuvable');
    const defined = new Set([...dict[1].matchAll(/'([a-z0-9-]+)'\s*:/g)].map((m) => m[1]));
    const missing = [...used].filter((k) => !defined.has(k));
    assert.deepEqual(missing, [], `clés sans traduction : ${missing}`);
  });

  test(`${name} : balance des <div> et syntaxe de base`, () => {
    const opens = (src.match(/<div[\s>]/g) || []).length;
    const closes = (src.match(/<\/div>/g) || []).length;
    assert.equal(opens, closes, `<div> ouverts=${opens} fermés=${closes}`);
  });
}

test('debutant.html : la sécurité et le dock start sont présents (page débutant oblige)', () => {
  for (const marker of ['id="secu"', 'Casque', 'gilet', 'Jamais seul', 'id="dock"', 'dock start', '~10 sessions', 'piouz.org'])
    assert.ok(debutant.includes(marker), `marqueur absent : ${marker}`);
  const cards = (debutant.match(/data-i18n="vd\d"/g) || []).length;
  assert.equal(cards, 8, `8 cartes verdict attendues, trouvé ${cards}`);
});

test('debutant.html : le recommandeur colle aux chartes constructeurs (GONG Trail, Takoon)', () => {
  const grab = (re) => { const m = debutant.match(re); assert.ok(m, `extraction : ${re}`); return m[0]; };
  const reco = new Function([
    grab(/const RHO=1025[^\n]*/), 'const CDA=0.55, RHO_AIR=1.2;',
    grab(/const STAGES = \{[\s\S]*?\n {2}\};/),
    grab(/function model\(c\)\{[\s\S]*?\n {2}\}/),
    grab(/function reco\(wkg, stage\)\{[\s\S]*?\n {2}\}/),
    'return reco;'
  ].join('\n'))();
  // ancres constructeurs : GONG Trail dockstart 65-75→1660 · 75-85→1940 · 95+→2240 ; Takoon 75-85→1800
  const near = (val, target, tol, msg) => assert.ok(Math.abs(val - target) <= tol, `${msg} : ${val} ≉ ${target}`);
  near(reco(70, 'A').S, 1660, 150, '70 kg vs GONG L');
  near(reco(80, 'A').S, 1870, 150, '80 kg vs GONG XL/Takoon 1800');
  near(reco(98, 'A').S, 2240, 150, '98 kg vs GONG XXL');
  for (let w = 40; w <= 110; w += 5)
    for (const stage of ['A', 'B', 'C']) {
      const r = reco(w, stage);
      assert.ok(kmh(r.m.vStall) <= 13, `décrochage trop haut (${w} kg, ${stage}) : ${kmh(r.m.vStall).toFixed(1)} km/h`);
      assert.ok(r.S >= 1000 && r.S <= 2800, `surface hors marché (${w} kg, ${stage}) : ${r.S}`);
      assert.ok(r.b >= 100 && r.b <= 155, `envergure hors marché (${w} kg, ${stage}) : ${r.b}`);
    }
});

test('vitesse.html : les boutons combo restent dans les bornes des sliders', () => {
  const sl = {};
  for (const m of vitesse.matchAll(/id="(i-[sbpw])" min="(\d+)" max="(\d+)"/g))
    sl[m[1]] = [Number(m[2]), Number(m[3])];
  for (const m of vitesse.matchAll(/data-c="(\d+)\|(\d+)\|(\d+)"/g)) {
    const [s, b, p] = [Number(m[1]), Number(m[2]), Number(m[3])];
    between(s, ...sl['i-s'], `combo surface ${s}`);
    between(b, ...sl['i-b'], `combo envergure ${b}`);
    between(p, ...sl['i-p'], `combo watts ${p}`);
  }
});
