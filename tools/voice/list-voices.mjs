// Liste les voix ElevenLabs accessibles (clé lue dans ~/.config/elevenlabs/key, jamais affichée)
import fs from 'fs'; import os from 'os';
const KEY = fs.readFileSync(os.homedir()+'/.config/elevenlabs/key', 'utf8').trim();
const r = await fetch('https://api.elevenlabs.io/v1/voices', {headers:{'xi-api-key': KEY}});
if(!r.ok){ console.log('erreur', r.status, (await r.text()).slice(0, 200)); process.exit(1); }
const j = await r.json();
for(const v of j.voices) console.log(v.voice_id, '|', v.name, '|', v.category, '|', Object.entries(v.labels || {}).map(([k, x]) => k+':'+x).join(', '));
