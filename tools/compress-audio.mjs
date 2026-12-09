// Verkleinert die Audiodateien des Pakets (APK soll unter 10 MB bleiben, z. B. fuer Discord).
// Musik: Ogg Vorbis ~96 kbit/s statt 320. Effekte: WAV -> Ogg, mono.
// Aufruf nach tools/import-pack.mjs:  node tools/compress-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BASE = 'public/assets/pack';
const enc = (src, dst, args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, ...args, dst]);

for (const f of fs.readdirSync(`${BASE}/music`).filter((f) => f.endsWith('.ogg'))) {
  const src = path.join(BASE, 'music', f), tmp = src + '.tmp.ogg';
  enc(src, tmp, ['-c:a', 'libvorbis', '-q:a', '2']);
  fs.renameSync(tmp, src);
}
for (const f of fs.readdirSync(`${BASE}/sfx`).filter((f) => f.endsWith('.wav'))) {
  const src = path.join(BASE, 'sfx', f);
  enc(src, src.replace(/\.wav$/, '.ogg'), ['-c:a', 'libvorbis', '-q:a', '4', '-ac', '1']);
  fs.rmSync(src);
}
console.log('Audio verkleinert');
