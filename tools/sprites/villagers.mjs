// Dorfbewohner im Stil von Nyra und Bartmann: eigene Pixelgrafik, 16x24, zwei Bilder (Atmen).
// Ausgabe: public/assets/hero/npc-<name>.png (32x24) und face-<name>.png (38x38, fuer Dialoge).
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 16, H = 24;
const BASE = {
  '.': null, o: '1c1410', s: 'f0c8a8', S: 'd4a888', e: '2a1c14',
  p: '4a3a2c', k: '3a2a20', g: 'a07838', G: 'd8b060',
};

// Gemeinsame Teile
const TORSO = [
  '...ottsssstto...',
  '..ottttttttttto.',
  '.ottTttttttTtto.',
  '.ottTttttttTtto.',
  '.ottottttttotto.',
  '.ostottttttotso.',
  '...ogggGgggggo..',
  '...ottttttttto..',
];
const LEGS = [
  '...oppppopppo...',
  '...oppppopppo...',
  '...oppppopppo...',
  '...oppo..oppo...',
  '...oppo..oppo...',
  '...okko..okko...',
  '..okkko..okkko..',
  '..ooooo..ooooo..',
];
const SKIRT = [
  '..oddddddddddo..',
  '..oddDddddDddo..',
  '..odddDddDdddo..',
  '.oddddddddddddo.',
  '.odDddddddddDdo.',
  '.oddddddddddddo.',
  '....okkookko....',
  '....oooooooo....',
];

const CHARS = {
  aeltester: {
    pal: { h: 'd8d8e0', w: 'f4f4f8', b: 'f0f0f4', c: 'c8c8d4', v: '5a4a8a', V: '443870', y: 'c8a040', Y: 'f0d070' },
    rows: [
      '................',
      '.....oooooo.....',
      '....oSssssSo....',
      '...ohssssssho...',
      '...ohwwsswwho...',
      '...ohsesseSho...',
      '...owsssssswo...',
      '...oobSssSboo...',
      '..ovobbcbbbbovo.',
      '.ovvobbbbcbbovvo',
      '.ovvobbbbbbbovvo',
      '.ovvvobbbbbovvvo',
      '.ovsvvobbcovvsvo',
      '.ovsvvvoccovvsvo',
      '..ovvyyyyYyyvvo.',
      '..ovvvvvvvvvvvo.',
      '..ovvvVvvvvVvvo.',
      '..ovvVVvvvvVVvo.',
      '..ovvvvvvvvvvvo.',
      '..ovvVvvvvvvVvo.',
      '..ovVvvvvvvvvVo.',
      '..ovvvvvvvvvvvo.',
      '..oVVVVVVVVVVVo.',
      '..ooookkookkooo.',
    ],
  },
  hilde: {
    pal: { a: 'b8b4c0', A: '908ca0', t: 'b84a48', T: '8e3434', d: '3e5a46', D: '2c4234', g: '6e4a30', G: '8e6a40' },
    rows: [
      '......oooo......',
      '.....oaaaAo.....',
      '....oaaaaaao....',
      '...oaaaaaaaao...',
      '...oaAssssAao...',
      '...oasesseSao...',
      '...oassssssao...',
      '....ooSssSoo....',
      ...TORSO, ...SKIRT,
    ],
  },
  frau: {
    pal: { a: 'b05a2c', A: '8a4020', t: '4a6ab0', T: '3a5290', d: '4a6ab0', D: '3a5290', g: 'e8e0d0', G: 'ffffff' },
    rows: [
      '................',
      '.....oooooo.....',
      '....oaaaaaao....',
      '...oaaaaaaaao...',
      '...oaAssssAao...',
      '...oasesseSao...',
      '...oassssssao...',
      '...oaaSssSaao...',
      '...oatssssta o..'.replace(' ', 'a').slice(0, 16),
      '..oatttttttaao..',
      '.ottTttttttTao..'.replace('ao..', 'tto.'),
      '.ottTttttttTtto.',
      '.ottottttttotto.',
      '.ostottttttotso.',
      '...ogggGgggggo..',
      '...ottttttttto..',
      ...SKIRT,
    ],
  },
  jaeger: {
    pal: { f: '4e6a34', F: '3a5026', h: '3a2a1c', t: '7a5434', T: '5c3e24', p: '4e4636', g: '4a3420', G: 'b09050', b: '8a6a3a' },
    rows: [
      '......oooo......',
      '.....offFFo.....',
      '....offfffFo....',
      '...offfffffFo...',
      '...ofFssssFfo...',
      '...ofsesseSfo...',
      '...ofshsshsfo...',
      '...offhhhhffo...',
      ...TORSO, ...LEGS,
    ],
  },
  bauer: {
    pal: { y: 'e0c070', Y: 'b89850', h: '7a5a34', t: 'e8e0d0', T: 'c8c0b0', u: '4a6aa0', U: '3a5280', p: '4a6aa0', g: '4a6aa0', G: 'c8c8c8' },
    rows: [
      '.....oooooo.....',
      '....oyyyyyyo....',
      '..ooyYyyyyYyoo..',
      '.oyyyyyyyyyyyyo.',
      '..oohssssssho...'.slice(0, 15) + '.',
      '...ohsesseSho...',
      '...ohssssssho...',
      '....ooSssSoo....',
      '...ottsssstto...',
      '..ouuttttttuuo..',
      '.otuuuuuuuuuuto.',
      '.otTuuuuuuuuTto.',
      '.ottouuuuuuotto.',
      '.ostouuuuuuotso.',
      '...ouuuGuuuuo...',
      '...ouuuuuuuuo...',
      ...LEGS,
    ],
  },
  kind: {
    pal: { h: '8a5a30', H: '6a4220', t: 'e8c040', T: 'c09a28', p: '5a6a8a' },
    rows: [
      '................', '................', '................', '................',
      '................', '................', '................', '................',
      '.....oo.oo......',
      '....ohhohhoo....',
      '...ohhhhhhhho...',
      '...ohHssssHho...',
      '...ohsesseSho...',
      '...ohssssssho...',
      '....ooSssSoo....',
      '....ottsstto....',
      '...otttttttto...',
      '..ottottttotto..',
      '..ostottttotso..',
      '....opppppppo...',
      '....oppo.oppo...',
      '....oppo.oppo...',
      '....okko.okko...',
      '....oooo.oooo...',
    ],
  },
  ole: {
    pal: { y: 'e8c030', Y: 'b89020', h: 'a8a8b0', b: 'c8c8d0', B: '9898a4', t: 'e8c030', T: 'b89020', p: '3a4a6a', g: '6a4a30', G: 'a08050' },
    rows: [
      '................',
      '.....oooooo.....',
      '....oyyyyyyo....',
      '...oyyyyyyyyo...',
      '.ooyyYyyyyYyyoo.',
      '.oyyyyyyyyyyyyo.',
      '...ohsesseSho...',
      '...obssssssbo...',
      '...obbbsbbbbo...',
      '..ottbbBbbbtto..',
      '.ottTobbbbotTto.',
      '.ottTtoootttTto.',
      '.ottottttttotto.',
      '.ostottttttotso.',
      '...ogggGgggggo..',
      '...ottttttttto..',
      ...LEGS,
    ],
  },
  morla: {
    pal: { m: '4a3462', M: '34244a', a: '2a2a34', A: '1e1e26', t: '5a4a3a', T: '463828', d: '4a3462', D: '34244a', g: '7aa050', G: 'b0e070', s: 'c8d4b0', S: 'a8b890' },
    rows: [
      '.......oo.......',
      '......omMo......',
      '.....ommmMo.....',
      '....ommmmmMo....',
      '.oooommGmmmoooo.',
      'ommmmmmmmmmmmmMo',
      '.oooaAssssAaooo.',
      '...oasesseSao...',
      '...oassssssao...',
      '...oaaSssSaao...',
      '..oaatssssttao..'.slice(0, 16),
      '.oattTttttTttao.',
      '.oatttttttttao..'.padEnd(16, '.'),
      '.ostottttttotso.',
      '...ogggGgggggo..',
      '...ottttttttto..',
      ...SKIRT,
    ],
  },
  samira: {
    pal: { a: 'e8d8b0', A: 'c0b088', t: '2a8a8a', T: '1e6a6a', d: '2a8a8a', D: '1e6a6a', g: 'd0a040', G: 'f0d070' },
    rows: [
      '......oooo......',
      '.....oaaaAo.....',
      '....oaaaaaao....',
      '...oaaaaaaaao...',
      '...oaAssssAao...',
      '...oasesseSao...',
      '...oaaaaaaaao...',
      '....ooaaaaoo....',
      ...TORSO, ...SKIRT,
    ],
  },
  hamid: {
    pal: { w: 'f0ece0', W: 'c8c0b0', r: 'c83030', h: '3a2a1c', t: 'd07030', T: 'a05020', p: '8a6a4a', g: '6a3a20', G: 'd8b060' },
    rows: [
      '.....oooooo.....',
      '....owwwwwwo....',
      '...owwWwrwWwo...',
      '...owwwwwwwwo...',
      '...ohsesseSho...',
      '...ohssssssho...',
      '...ohhsSshhho...',
      '....ohhhhhho....',
      ...TORSO, ...LEGS,
    ],
  },
};

for (const [name, c] of Object.entries(CHARS)) {
  const pal = { ...BASE, ...c.pal };
  const rows = c.rows;
  if (rows.length !== H) throw new Error(`${name}: ${rows.length} Zeilen`);
  rows.forEach((r, y) => { if (r.length !== W) throw new Error(`${name} Zeile ${y} hat ${r.length} Zeichen: ${r}`); });
  // Bild 2: Oberkoerper einen Pixel tiefer (Atmen); Kinder huepfen nicht, sie atmen nur etwas
  const split = name === 'kind' ? 19 : 17;
  const rows2 = ['................', ...rows.slice(0, split), ...rows.slice(split + 1)];
  const frames = [rows, rows2];
  const png = new PNG({ width: W * 2, height: H });
  const put = (img, w, x, y, col) => { const i = (y * w + x) * 4; img.data[i] = parseInt(col.slice(0, 2), 16); img.data[i + 1] = parseInt(col.slice(2, 4), 16); img.data[i + 2] = parseInt(col.slice(4, 6), 16); img.data[i + 3] = 255; };
  frames.forEach((f, fi) => f.forEach((row, y) => [...row].forEach((ch, x) => {
    const col = pal[ch]; if (col === undefined) throw new Error(`${name}: unbekannte Farbe ${ch}`);
    if (col) put(png, png.width, fi * W + x, y, col);
  })));
  fs.writeFileSync(`public/assets/hero/npc-${name}.png`, PNG.sync.write(png));
  // Gesicht: Kopf (obere 15 Zeilen ab Kopfanfang) doppelt so gross auf dunklem Grund
  const top = rows.findIndex((r) => r.trim().replace(/\./g, '') !== '');
  const face = new PNG({ width: 38, height: 38 });
  for (let i = 0; i < 38 * 38; i++) { face.data[i * 4] = 0x2a; face.data[i * 4 + 1] = 0x22; face.data[i * 4 + 2] = 0x38; face.data[i * 4 + 3] = 255; }
  for (let y = 0; y < 17; y++) for (let x = 0; x < 16; x++) {
    const ch = rows[top + y]?.[x]; const col = ch && pal[ch];
    if (!col) continue;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const fx = 3 + x * 2 + dx, fy = 3 + y * 2 + dy; if (fy < 38) put(face, 38, fx, fy, col); }
  }
  fs.writeFileSync(`public/assets/hero/face-${name}.png`, PNG.sync.write(face));
}
console.log('Dorfbewohner geschrieben:', Object.keys(CHARS).join(', '));
