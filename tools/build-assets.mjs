// Asset-Pipeline: erzeugt Spritesheets, Tilesets und die Testkarte aus Quelldaten.
// Aufruf: npm run assets   (laeuft auch automatisch vor jedem Build)
import fs from 'node:fs';
import { Canvas, hash, hexToRgba } from './lib/pixels.mjs';
import * as Nyra from './sprites/nyra.mjs';

const OUT = 'public/assets';

// ---------- Nyra: 6 Bilder a 16 x 24 (unten 0/1, oben 0/1, seitlich 0/1) ----------
{
  const c = new Canvas(16 * 6, 24);
  const frames = [['down', 'front', 0], ['down', 'front', 1], ['up', 'front', 0], ['up', 'front', 1], ['side', 'side', 0], ['side', 'side', 1]];
  frames.forEach(([upper, legs, f], i) => c.rows(i * 16, 0, Nyra.UPPER[upper].concat(Nyra.LEGS[legs][f]), Nyra.PAL));
  c.save(`${OUT}/sprites/nyra.png`);
}

// ---------- Pfeil 12 x 3 ----------
{
  const c = new Canvas(12, 3);
  c.rect(0, 1, 9, 1, '#d8c8a0');
  c.rect(0, 0, 2, 1, '#8a7aa8'); c.rect(0, 2, 2, 1, '#8a7aa8');
  c.rect(9, 0, 2, 3, '#e8f0f8'); c.rect(11, 1, 1, 1, '#ffffff');
  c.save(`${OUT}/sprites/arrow.png`);
}

// ---------- Uebungspuppe 16 x 24 ----------
{
  const pal = { K: '#1a120c', w: '#8a6a3e', W: '#b08a52', s: '#d8c070', S: '#a8904a', r: '#c03a3a', R: '#ffe0e0' };
  const rows = [
    '......KKKK......', '.....KssssK.....', '....KsSsSssK....', '....KsrRRrsK....', '....KsRrrRsK....', '....KsrRRrsK....', '.....KssssK.....', '......KwwK......',
    '..KKKKKWWKKKKK..', '.KssSsSWWsSsSsK.', '.KSsSSsWWsSSsSK.', '..KKKKsWWsKKKK..', '.....KsWWsK.....', '.....KsWWsK.....', '.....KSWWSK.....', '.....KsWWsK.....',
    '.....KsWWsK.....', '......KWWK......', '......KwwK......', '......KwwK......', '......KwwK......', '....KKwwwwKK....', '...KwwwwwwwwK...', '....KKKKKKKK....',
  ];
  const c = new Canvas(16, 24); c.rows(0, 0, rows, pal); c.save(`${OUT}/sprites/dummy.png`);
}

// ---------- Tileset der Testkarte: 8 Kacheln a 16 x 16 ----------
const TILE = { GRASS: 0, FLOWERS: 1, PATH: 2, WATER: 3, ROCK: 4, TREE: 5, TALLGRASS: 6, STONE: 7 };
const COLLIDES = new Set([TILE.WATER, TILE.ROCK, TILE.TREE]);
{
  const c = new Canvas(16 * 8, 16);
  const grass = (ox) => {
    for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) {
      const n = hash(x, y, 3); c.rect(ox + x, y, 2, 2, n < 0.3 ? '#447a26' : n > 0.75 ? '#5a9832' : '#4e8a2c');
    }
    for (let k = 0; k < 5; k++) { const gx = (hash(k, 1, 7) * 13) | 0, gy = 2 + ((hash(k, 2, 7) * 12) | 0); c.rect(ox + gx, gy, 1, 2, '#36621e'); c.rect(ox + gx + 1, gy - 1, 1, 2, '#36621e'); c.rect(ox + gx + 1, gy - 1, 1, 1, '#7ab84a'); }
  };
  grass(0);
  grass(16); [[3, 4, '#f0e0f8'], [10, 9, '#f8d040'], [6, 12, '#e8a0c0'], [12, 3, '#ffffff']].forEach(([x, y, col]) => { c.rect(16 + x, y, 2, 2, col); c.rect(16 + x, y + 2, 1, 1, '#2e5a1a'); });
  c.rect(32, 0, 16, 16, '#a07c4c'); for (let k = 0; k < 6; k++) c.rect(32 + ((hash(k, 3, 9) * 14) | 0), (hash(k, 4, 9) * 14) | 0, 2, 2, '#8c6a3e'); c.rect(33, 2, 1, 1, '#c09a64');
  c.rect(48, 0, 16, 16, '#2a62a0'); for (let k = 0; k < 4; k++) c.rect(48 + ((hash(k, 5, 1) * 11) | 0), 2 + ((hash(k, 6, 1) * 12) | 0), 4, 1, '#4c8cc8'); c.rect(48 + 3, 5, 3, 1, '#8cc0e8');
  c.rect(64, 0, 16, 16, '#5a5046'); c.rect(66, 3, 7, 5, '#7a6e5e'); c.rect(70, 9, 8, 4, '#7a6e5e'); c.rect(64, 0, 16, 2, '#3f6e28'); c.rect(64, 15, 16, 1, '#2e2620'); c.rect(66, 3, 3, 1, '#968a78');
  // Baum (Krone auf Gras)
  grass(80);
  const leaf = ['#2e5e1e', '#3e7a28', '#58983a', '#78b84c'];
  for (let y = 0; y < 13; y++) for (let x = 0; x < 16; x++) { const dx = x - 7.5, dy = y - 6.5; const d = dx * dx / 64 + dy * dy / 42; if (d < 1) { const l = d > 0.8 ? 0 : (dx + dy < -4 ? 3 : dx + dy < 2 ? 2 : 1); c.set(80 + x, y, hexToRgba(leaf[l])); } }
  c.rect(80 + 6, 12, 4, 4, '#5a3a22'); c.rect(80 + 6, 12, 1, 4, '#7a5232');
  grass(96); for (let k = 0; k < 7; k++) { const gx = (hash(k, 9, 2) * 14) | 0, gy = 4 + ((hash(k, 8, 2) * 9) | 0); c.rect(96 + gx, gy, 1, 4, '#3a7020'); c.rect(96 + gx + 1, gy + 1, 1, 3, '#62a038'); }
  c.rect(112, 0, 16, 16, '#8a8478'); c.rect(112, 7, 16, 1, '#6e685e'); c.rect(112, 15, 16, 1, '#6e685e'); c.rect(112 + 5, 0, 1, 7, '#6e685e'); c.rect(112 + 11, 8, 1, 7, '#6e685e'); c.rect(113, 1, 3, 1, '#a49e92');
  c.save(`${OUT}/tiles/testtiles.png`);
}

// ---------- Testkarte im Tiled-JSON-Format ----------
{
  const W = 48, H = 30;
  const ground = new Array(W * H).fill(0), walls = new Array(W * H).fill(0);
  const set = (layer, x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) layer[y * W + x] = t + 1; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = hash(x, y, 11);
    set(ground, x, y, n < 0.08 ? TILE.FLOWERS : n < 0.14 ? TILE.TALLGRASS : TILE.GRASS);
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) set(walls, x, y, TILE.ROCK);
  }
  // Weg von West nach Ost
  for (let x = 1; x < W - 1; x++) { const py = Math.round(15 + Math.sin(x * 0.22) * 3); for (let d = -1; d <= 0; d++) set(ground, x, py + d, TILE.PATH); }
  // Teich
  for (let y = 4; y < 11; y++) for (let x = 8; x < 17; x++) { const dx = (x - 12) / 4.5, dy = (y - 7) / 3.4; if (dx * dx + dy * dy < 1) set(walls, x, y, TILE.WATER); }
  // Baumgruppen
  [[24, 5], [26, 6], [25, 7], [23, 6], [5, 22], [6, 23], [7, 22], [38, 24], [39, 23], [40, 24], [33, 5], [34, 4]].forEach(([x, y]) => set(walls, x, y, TILE.TREE));
  for (let x = 18; x < 22; x++) set(walls, x, 22, TILE.ROCK);
  // Steinplatz mit Uebungspuppen
  for (let y = 18; y < 26; y++) for (let x = 28; x < 36; x++) set(ground, x, y, TILE.STONE);
  const objects = [
    { id: 1, name: 'start', type: 'spawn', x: 4 * 16, y: 15 * 16, width: 0, height: 0, point: true, rotation: 0, visible: true },
    ...[[30, 20], [33, 20], [30, 23], [33, 23], [42, 10]].map(([x, y], i) => ({ id: 2 + i, name: `puppe${i + 1}`, type: 'dummy', x: x * 16 + 8, y: y * 16 + 16, width: 0, height: 0, point: true, rotation: 0, visible: true })),
    { id: 10, name: 'hinweis', type: 'sign', x: 12 * 16, y: 13 * 16, width: 0, height: 0, point: true, rotation: 0, visible: true, properties: [{ name: 'text', type: 'string', value: 'Testkarte: Schiesse auf die Puppen im Osten.' }] },
  ];
  const tiles = Object.values(TILE).map((id) => ({ id, properties: [{ name: 'collides', type: 'bool', value: COLLIDES.has(id) }] }));
  const map = {
    type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
    width: W, height: H, tilewidth: 16, tileheight: 16, nextlayerid: 4, nextobjectid: 11,
    layers: [
      { id: 1, name: 'Boden', type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data: ground },
      { id: 2, name: 'Hindernisse', type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data: walls },
      { id: 3, name: 'Objekte', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects },
    ],
    tilesets: [{ firstgid: 1, name: 'testtiles', image: '../tiles/testtiles.png', imagewidth: 128, imageheight: 16, tilewidth: 16, tileheight: 16, tilecount: 8, columns: 8, margin: 0, spacing: 0, tiles }],
  };
  fs.mkdirSync(`${OUT}/maps`, { recursive: true });
  fs.writeFileSync(`${OUT}/maps/testkarte.json`, JSON.stringify(map));
}
console.log('Assets erzeugt in', OUT);
