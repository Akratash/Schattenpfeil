// Ältester Bartmann: Mann mittleren Alters mit langem braunem Bart. Eigene Pixelgrafik, 16x24,
// gleicher Stil wie Nyra. Zwei Bilder (stehen, Bart wippt leicht). Ausgabe: public/assets/hero/bartmann.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 16, H = 24;
const PAL = {
  '.': null,
  o: '1c1410', // Umriss
  h: '6a4428', H: '4e3220', // Haar
  r: '7a4e2c', R: '5c3a20', q: '94643a', // Bart (hell, dunkel, Glanz)
  s: 'f0c8a8', S: 'd4a888', // Haut
  e: '2a1c14', // Augen
  w: 'e8e0d0', // Augenweiss
  t: '3e6a4a', T: '2c4e36', // Tunika (grün)
  g: 'a07838', G: 'd8b060', // Gürtel, Schnalle
  p: '4a3a2c', // Hose
  k: '3a2a20', // Stiefel
};

const IDLE = [
  '................',
  '.....oooooo.....',
  '....ohhhhhho....',
  '...ohhhhhhhho...',
  '...ohHssssHho...',
  '...ohsesseSho...',
  '...ohssssssho...',
  '...oorSssSroo...',
  '..otorrqrrrroto.',
  '.ottorrrrqrrotto',
  '.ottorrrrrrrotto',
  '.otttorrrrrottto',
  '.otsttorrRotttso',
  '.otstttoRRottsto',
  '..ostggggGgggso.',
  '..ottttttttttto.',
  '..otttTttttTtto.',
  '..ottTTttttTTto.',
  '...oppppopppo...',
  '...oppppopppo...',
  '...oppo..oppo...',
  '...okko..okko...',
  '..okkko..okkko..',
  '..ooooo..ooooo..',
];
// Zweites Bild: Oberkörper einen Pixel tiefer (leichtes Atmen), Beine bleiben
const IDLE2 = ['................', ...IDLE.slice(0, 17), ...IDLE.slice(18)];

const frames = [IDLE, IDLE2];
for (const f of frames) for (const [y, r] of f.entries()) if (r.length !== W) throw new Error(`Zeile ${y} hat ${r.length} Zeichen: ${r}`);
const png = new PNG({ width: W * frames.length, height: H });
frames.forEach((f, i) => f.forEach((row, y) => [...row].forEach((ch, x) => {
  const c = PAL[ch]; if (c === undefined) throw new Error(`Unbekannte Farbe ${ch}`);
  if (!c) return;
  const idx = ((y * png.width) + i * W + x) * 4;
  png.data[idx] = parseInt(c.slice(0, 2), 16); png.data[idx + 1] = parseInt(c.slice(2, 4), 16); png.data[idx + 2] = parseInt(c.slice(4, 6), 16); png.data[idx + 3] = 255;
})));
fs.mkdirSync('public/assets/hero', { recursive: true });
fs.writeFileSync('public/assets/hero/bartmann.png', PNG.sync.write(png));
console.log('bartmann.png geschrieben');
