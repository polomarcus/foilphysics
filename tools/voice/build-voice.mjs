// Voix off des vidéos Insta : un clip par scène + horodatage de chaque mot (pour les sous-titres karaoké).
// Moteur : ElevenLabs si une clé est présente dans ~/.config/elevenlabs/key (et ELEVEN_VOICE = id de voix), sinon voix Mac « say » (provisoire).
// Usage : node tools/voice/build-voice.mjs tools/voice/vwhy-en.json  → videos-insta/voice/<id>/scene-N.wav + manifest.json
import fs from 'fs'; import path from 'path'; import os from 'os'; import {execFileSync} from 'child_process';
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = path.join(path.dirname(new URL(import.meta.url).pathname), '../../videos-insta/voice', spec.id); fs.mkdirSync(out, {recursive: true});
const keyFile = path.join(os.homedir(), '.config/elevenlabs/key');
const KEY = fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : null, VOICE = process.env.ELEVEN_VOICE;
const words = t => t.split(/\s+/).filter(Boolean);
async function eleven(text, file, sc = {}){
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+VOICE+'/with-timestamps?output_format=mp3_44100_128', {method:'POST',
    headers:{'xi-api-key':KEY, 'Content-Type':'application/json'}, body: JSON.stringify({text, model_id:'eleven_multilingual_v2', voice_settings:{stability: sc.stability ?? 0.45, similarity_boost:0.8, style: sc.style ?? 0.35}})});
  if(!r.ok) throw new Error('ElevenLabs '+r.status+' '+(await r.text()).slice(0, 200));
  const j = await r.json(); fs.writeFileSync(file.replace(/\.wav$/, '.mp3'), Buffer.from(j.audio_base64, 'base64'));
  const A = j.alignment, W = []; let cur = null;   // caractères → mots
  A.characters.forEach((c, i) => { if(/\s/.test(c)){ cur = null; return; } if(!cur){ cur = {w:'', t0:A.character_start_times_seconds[i]}; W.push(cur); } cur.w += c; cur.t1 = A.character_end_times_seconds[i]; });
  return {file: path.basename(file).replace(/\.wav$/, '.mp3'), dur: W.length ? W[W.length-1].t1 + 0.15 : 0, words: W};
}
function mac(text, file){
  const aiff = file.replace(/\.wav$/, '.aiff');
  execFileSync('say', ['-v', 'Daniel', '-r', '175', '-o', aiff, text]);
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@44100', aiff, file]); fs.unlinkSync(aiff);
  const dur = +execFileSync('afinfo', [file]).toString().match(/estimated duration: ([\d.]+)/)[1];
  // pas d'horodatage avec « say » : répartition au prorata des lettres, + pause après la ponctuation (provisoire)
  const ws = words(text), weight = w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[.,?!]$/.test(w) ? 5 : 0), tot = ws.reduce((a, w) => a + weight(w), 0);
  let t = 0.05; const span = dur - 0.15; const W = ws.map(w => { const d = span*weight(w)/tot, o = {w, t0:t, t1:t + d*0.85}; t += d; return o; });
  return {file: path.basename(file), dur, words: W};
}
const man = {id: spec.id, engine: KEY && VOICE ? 'elevenlabs' : 'mac-say', voice: VOICE || 'Daniel', scenes: []};
const old = (() => { try{ return JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')); }catch(e){ return null; } })();
const normW = x => x.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
for(const [i, s] of spec.scenes.entries()){
  if(s.group){   // une phrase continue répartie sur plusieurs scènes : chaque scène commence sur son mot-repère (marks), l'aiguille bouge sur « at »
    const f = path.join(out, 'scene-'+i+'.wav'), prev = old && old.voice === man.voice && old.scenes.find(o => o.say === s.say && fs.existsSync(path.join(out, o.file)));
    let r = prev ? {file: prev.file, dur: prev.dur, words: prev.words} : (KEY && VOICE ? await eleven(s.say, f) : mac(s.say.replace(/<[^>]+>/g, ' '), f));
    r.words = r.words.filter(w => !/[<>]|^(break|time=)/.test(w.w));
    let from = 0; const offs = s.marks.map(m => { const j = r.words.findIndex((w, k) => k >= from && normW(w.w) === normW(m)); from = j + 1; return j >= 0 ? r.words[j].t0 : null; });
    s.kinds.forEach((k, j) => { const aw = r.words.find(w => w.t0 >= (offs[j] || 0) - 0.01 && normW(w.w) === normW(s.at[j]));
      man.scenes.push({kind: k, group: s.group, first: j === 0, say: s.say, key: s.key, file: r.file, dur: r.dur, off: offs[j], end: j < s.kinds.length - 1 ? offs[j + 1] : r.dur, at: aw ? aw.t0 : offs[j], words: r.words}); });
    console.log(i, 'groupe', s.group, r.dur.toFixed(2)+' s', offs.map(x => x && x.toFixed(2)).join(' / ')+(prev ? ' (réutilisé)' : ''));
    continue;
  }
  const f = path.join(out, 'scene-'+i+'.wav'), prev = old && old.voice === man.voice && old.scenes.find(o => o.say === s.say && (o.style ?? null) === (s.style ?? null) && fs.existsSync(path.join(out, o.file)));
  let r;
  if(prev){ const nf = 'scene-'+i+path.extname(prev.file); if(prev.file !== nf) fs.copyFileSync(path.join(out, prev.file), path.join(out, nf)); r = {file: nf, dur: prev.dur, words: prev.words}; console.log(i, s.kind, '(réutilisé)'); }
  else r = KEY && VOICE ? await eleven(s.say, f, s) : mac(s.say.replace(/<[^>]+>/g, ' '), f);
  r.words = r.words.filter(w => !/[<>]|^(break|time=)/.test(w.w));   // balises de pause : pas des mots
  if(s.beep){ const ia = r.words.findIndex(w => w.w.replace(/[^\p{L}]/gu, '') === s.beep[0]), a = r.words[ia], c = r.words[ia + 1];
    if(a && c){ const t0 = a.t1 + 0.08, t1 = Math.max(t0 + 0.35, c.t0 - 0.08); r.beep = {t0, t1}; r.words.splice(ia + 1, 0, {w: '#@%!', t0, t1}); } }
  const at = s.at ? r.words.find(w => w.w === s.at || w.w.replace(/[^\p{L}\p{N}]/gu, '') === s.at.replace(/[^\p{L}\p{N}]/gu, '')) : null;
  const norm = x => x.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase(), gw = s.gain ? r.words.find(w => norm(w.w) === norm(s.gain)) : null;
  man.scenes.push({kind: s.kind, say: s.say, style: s.style ?? null, key: s.key, nocap: !!s.nocap, at: at ? at.t0 : null, gain: gw ? gw.t0 : null, ...r}); console.log(i, s.kind, r.dur.toFixed(2)+' s', r.words.length+' mots');
}
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1)); console.log('moteur', man.engine, '→', out);
