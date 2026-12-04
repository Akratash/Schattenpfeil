// Nyra: schlichte, dunkle Figur mit Kapuzenumhang, eigene Pixelgrafik, 16x24 pro Bild.
// Blatt-Aufbau wie die Figuren im Grafikpaket: Spalten = unten/oben/links/rechts,
// Zeilen 0-3 = Laufen, Zeile 4 = Schuss. Ausgabe: public/assets/hero/nyra.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 16, H = 24;
const PAL = {
  '.': null,
  o: '14101c', // Umriss
  h: '2e2a40', l: '46405e', d: '1e1a2c', // Kapuze und Umhang
  y: '241e30', Y: '3a3450', // Haar
  s: 'f0d0b8', S: 'd0a890', // Haut
  e: '2a2030', // Augen
  b: '3a3a52', B: '2a2a3e', g: '5a5a78', // Gewand, Gürtel
  p: '2a2436', // Beinkleid
  k: '4a3428', // Stiefel
};

// ---------- Oberkörper (Zeilen 0-19), als Textbilder in tools/sprites/nyra/ ----------
const load = (n) => fs.readFileSync(new URL(`./nyra/${n}.txt`, import.meta.url), 'utf8').split('\n').filter((l) => l.length);
const DOWN = load('down'), UP = load('up'), RIGHT = load('right');
const DOWN_SHOOT = load('down-shoot'), UP_SHOOT = load('up-shoot'), RIGHT_SHOOT = load('right-shoot');

// ---------- Beine (Zeilen 20-23) ----------
const LEG = ['oppo', 'oppo', 'okko', 'oooo'];
const LEG_UP = ['oppo', 'okko', 'oooo', '....'];
const legsFront = (l, r) => [0, 1, 2, 3].map((i) => '....' + l[i] + r[i] + '....');
const SIDE_STAND = ['........oppo....', '........oppo....', '........okkko...', '........ooooo...'];
const SIDE_STEP = ['.......opppo....', '......oppoppo...', '......okko.okko.', '......oooo.oooo.'];
const SIDE_STEP2 = ['.......opppo....', '.......oppppo...', '.......okkkko...', '.......oooooo...'];

/** Verschiebt Zeilen eines Bildes um dx (Saum schwingt beim Laufen). */
const shift = (rows, dx) => rows.map((r) => (dx > 0 ? '.'.repeat(dx) + r.slice(0, W - dx) : dx < 0 ? r.slice(-dx) + '.'.repeat(-dx) : r));
const mirror = (rows) => rows.map((r) => [...r].reverse().join(''));

function frame(top, legs, hemShift = 0, bob = 0) {
  const t = top.map((r) => r);
  t[18] = shift([t[18]], hemShift)[0];
  t[19] = shift([t[19]], hemShift)[0];
  let rows = [...t, ...legs];
  if (bob) rows = ['.'.repeat(W), ...rows.slice(0, H - 1)]; // 1 Pixel nach unten
  return rows;
}

const walkFront = (top) => [
  frame(top, legsFront(LEG, LEG)),
  frame(top, legsFront(LEG, LEG_UP), 1, 1),
  frame(top, legsFront(LEG, LEG)),
  frame(top, legsFront(LEG_UP, LEG), -1, 1),
];
const walkSide = (top) => [
  frame(top, SIDE_STAND),
  frame(top, SIDE_STEP, -1, 1),
  frame(top, SIDE_STEP2),
  frame(top, SIDE_STEP, -1, 1),
];

const cols = {
  down: walkFront(DOWN),
  up: walkFront(UP),
  right: walkSide(RIGHT),
};
cols.left = cols.right.map(mirror);
const shoot = {
  down: frame(DOWN_SHOOT, legsFront(LEG, LEG)),
  up: frame(UP_SHOOT, legsFront(LEG, LEG)),
  right: frame(RIGHT_SHOOT, SIDE_STAND),
};
shoot.left = mirror(shoot.right);

const ORDER = ['down', 'up', 'left', 'right'];
const png = new PNG({ width: W * 4, height: H * 5 });
const put = (rows, fx, fy, name) => {
  if (rows.length !== H) throw new Error(`${name}: ${rows.length} Zeilen`);
  rows.forEach((r, y) => {
    if (r.length !== W) throw new Error(`${name} Zeile ${y}: ${r.length} Zeichen: ${r}`);
    [...r].forEach((ch, x) => {
      if (!(ch in PAL)) throw new Error(`${name}: unbekannte Farbe ${ch}`);
      const c = PAL[ch]; if (!c) return;
      const i = ((fy * H + y) * png.width + fx * W + x) * 4;
      png.data[i] = parseInt(c.slice(0, 2), 16); png.data[i + 1] = parseInt(c.slice(2, 4), 16); png.data[i + 2] = parseInt(c.slice(4, 6), 16); png.data[i + 3] = 255;
    });
  });
};
ORDER.forEach((dir, c) => {
  cols[dir].forEach((f, r) => put(f, c, r, `${dir}${r}`));
  put(shoot[dir], c, 4, `${dir}-shoot`);
});
fs.mkdirSync('public/assets/hero', { recursive: true });
fs.writeFileSync('public/assets/hero/nyra.png', PNG.sync.write(png));
console.log('nyra.png geschrieben');
