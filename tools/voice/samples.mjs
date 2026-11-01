// Échantillons de voix ElevenLabs (voix par défaut) sur la phrase d'ouverture de la vidéo vitesse
import fs from 'fs'; import os from 'os';
const KEY = fs.readFileSync(os.homedir()+'/.config/elevenlabs/key', 'utf8').trim();
const TEXT = 'What makes a foil wing fast? Same rider, same power. We change one thing at a time.';
const V = JSON.parse(process.argv[2] || '{}');
for(const [n, id] of Object.entries(V)){
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+id+'?output_format=mp3_44100_128', {method:'POST', headers:{'xi-api-key':KEY, 'Content-Type':'application/json'},
    body: JSON.stringify({text: TEXT, model_id:'eleven_multilingual_v2', voice_settings:{stability:0.45, similarity_boost:0.8, style:0.35}})});
  if(!r.ok){ console.log(n, 'erreur', r.status, (await r.text()).slice(0, 160)); continue; }
  fs.writeFileSync('videos-insta/voice/samples/'+n+'.mp3', Buffer.from(await r.arrayBuffer())); console.log(n, 'ok');
}
