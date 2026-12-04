// Grimmzahns Höhle: Bossarena von Land 1. Erzeugt public/assets/maps/hoehle.json
// (Die Rätselräume davor kommen später dazu.)
import fs from 'node:fs';
import { Grid, autotile, hash, tiledMap } from './lib.mjs';

const W = 38, H = 22;
const DARK = 1;
const dark = new Grid(W, H);
// Dunkle Erdflecken auf dem Höhlenboden
dark.disc(19, 11, 10, 6, DARK);
dark.path([[0, 11], [8, 11]], 3, DARK);
dark.clean(DARK);

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const ground = [], waterL = [], coll = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [11, 19];
  if (dark.get(x, y)) t = autotile(dark, DARK, x, y, 11, 14);
  ground.push(fgid(t[0], t[1]));
  waterL.push(0);
  // Rand ist Fels (unsichtbare Kollision), ausser dem Eingang im Westen
  const edge = x < 1 || y < 2 || x > W - 2 || y > H - 2;
  const door = x < 1 && y >= 10 && y <= 12;
  coll.push(edge && !door ? fgid(11, 19) : 0);
}

const objects = [];
const deco = (kind, tx, ty) => objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } });
// Felswände rundherum (2x2-Felsen dicht an dicht)
for (let x = -1; x < W; x += 2) { deco(hash(x, 1, 3) < 0.5 ? 'rock_grey' : 'rock_big', x, 0); deco(hash(x, 2, 3) < 0.5 ? 'rock_grey' : 'rock_big', x, H - 2); }
for (let y = 2; y < H - 2; y += 2) {
  if (y < 9 || y > 12) deco(hash(0, y, 4) < 0.5 ? 'rock_grey' : 'rock_big', -1, y);
  deco(hash(W, y, 4) < 0.5 ? 'rock_grey' : 'rock_big', W - 1, y);
}
// Ein paar Felsen als Deckung in der Arena
[[11, 5], [27, 5], [11, 16], [27, 16]].forEach(([x, y]) => deco('rock_grey', x, y));
[[6, 7], [31, 14], [17, 4], [22, 18], [33, 6]].forEach(([x, y]) => deco('rock', x, y));

const px = (t) => t * 16 + 8;
objects.push({ type: 'spawn', name: 'eingang', x: px(2), y: px(11) });
objects.push({ type: 'exit', name: 'ausgang', x: px(0), y: px(11), props: { to: 'goldhain', spawn: 'hoehle', w: 16, h: 48 } });
objects.push({ type: 'boss', name: 'grimmzahn', x: px(26), y: px(11) });

const map = tiledMap({
  w: W, h: H,
  layers: [{ name: 'Boden', data: ground }, { name: 'Wasser', data: waterL }, { name: 'Kollision', data: coll, visible: false }],
  tilesets: [
    { firstgid: FLOOR, name: 'floor', image: '../pack/tiles/floor.png', imagewidth: 352, imageheight: 416, tilewidth: 16, tileheight: 16, tilecount: 572, columns: 22, margin: 0, spacing: 0 },
    { firstgid: WATERGID, name: 'water', image: '../pack/tiles/water.png', imagewidth: 448, imageheight: 272, tilewidth: 16, tileheight: 16, tilecount: 476, columns: 28, margin: 0, spacing: 0 },
  ],
  objects,
});
fs.mkdirSync('public/assets/maps', { recursive: true });
fs.writeFileSync('public/assets/maps/hoehle.json', JSON.stringify(map));
console.log('hoehle.json:', objects.length, 'Objekte');
