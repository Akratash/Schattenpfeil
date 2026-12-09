// Glutkrater: Rätselhöhle und Arena des Glutgeists (Land 4). Erzeugt public/assets/maps/krater.json
//
//  Raum 1 (3 nasse Schalen)  Raum 2 (dunkel, Kristalle)  Raum 3 (Steinblock)  Vorraum   Arena (Glutgeist, Windpfeile)
//  x 0-21                    x 22-43                     x 44-59              x 60-67   x 68-101
//  Eingang im Westen (von der Wüste); Durchgänge immer bei y 10-12.
import fs from 'node:fs';
import { Grid, autotile, tiledMap } from './lib.mjs';

const W = 102, H = 22;
const PATH = 1;
const path = new Grid(W, H);
path.disc(85, 11, 14, 7, PATH);
path.path([[0, 11], [68, 11]], 3, PATH);
path.disc(11, 11, 6, 5, PATH);
path.disc(33, 11, 6, 5, PATH);
path.clean(PATH);

const FLOOR = 1;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const WALLS = [21, 43, 59, 67];
const isDoorRow = (y) => y >= 10 && y <= 12;
const solid = (x, y) => {
  if (x < 1 || y < 2 || x > W - 2 || y > H - 2) return !(x < 1 && isDoorRow(y));
  if (WALLS.includes(x)) return !isDoorRow(y);
  return false;
};
const ground = [], none = [], coll = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [11, 19];
  if (path.get(x, y)) t = autotile(path, PATH, x, y, 11, 14);
  ground.push(fgid(t[0], t[1]));
  none.push(0);
  coll.push(solid(x, y) ? fgid(11, 19) : 0);
}

const objects = [];
const deco = (kind, tx, ty) => objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } });
const rockAt = (x, y) => deco(((x * 7 + y * 3) % 5) < 3 ? 'rock_big' : 'rock_grey', x, y);
for (let x = -1; x < W; x += 2) { rockAt(x, 0); rockAt(x, H - 2); }
for (let y = 2; y < H - 2; y += 2) { if (y < 9 || y > 12) rockAt(-1, y); rockAt(W - 1, y); }
for (const wx of WALLS) { for (let y = 2; y < H - 2; y += 2) if (y + 1 < 10 || y > 12) rockAt(wx, y); rockAt(wx, 13); }
rockAt(-1, 13);
[[76, 6], [92, 6], [76, 15], [92, 15]].forEach(([x, y]) => deco('rock_big', x, y));
[[3, 4], [18, 17], [47, 4], [56, 17]].forEach(([x, y]) => deco('knochen', x, y));
[[72, 11], [98, 11]].forEach(([x, y]) => deco('schaedel_kuh', x, y));

const px = (t) => t * 16 + 8;
const gate = (name, x, group) => objects.push({ type: 'gate', name, x: px(x), y: px(11), props: { group, h: 3 } });
objects.push({ type: 'spawn', name: 'eingang', x: px(2), y: px(11) });
objects.push({ type: 'exit', name: 'ausgang', x: px(0), y: px(11), props: { to: 'wueste', spawn: 'krater', w: 16, h: 48 } });

// Raum 1: drei verrusste Schalen, nur Feuerpfeile zünden sie
objects.push({ type: 'sign', x: px(4), y: px(7), props: { text: 'Inschrift\nDrei Schalen, kalt wie Asche.\nNur Feuer weckt das Feuer.' } });
for (const [i, x, y] of [[1, 6, 4], [2, 16, 4], [3, 11, 18]]) objects.push({ type: 'brazier', name: `glut-${i}`, x: px(x), y: px(y), props: { group: 'krater-feuer', fire: true } });
gate('gitter-1', 21, 'krater-feuer');
objects.push({ type: 'enemy', x: px(12), y: px(8), props: { kind: 'flammling', count: 2, radius: 24 } });
objects.push({ type: 'enemy', x: px(10), y: px(15), props: { kind: 'skorpion', count: 2, radius: 20 } });

// Raum 2: dunkel, drei Kristalle in 6 Sekunden
objects.push({ type: 'dark', name: 'dunkel', x: 22 * 16, y: 0, props: { w: 21 * 16, h: H * 16, group: 'krater-dunkel' } });
for (const [i, x, y] of [[1, 25, 4], [2, 40, 5], [3, 33, 18]]) objects.push({ type: 'crystal', name: `glutkristall-${i}`, x: px(x), y: px(y), props: { group: 'krater-dunkel', time: 6 } });
gate('gitter-2', 43, 'krater-dunkel');
objects.push({ type: 'enemy', x: px(30), y: px(8), props: { kind: 'viper', count: 2, radius: 20 } });
objects.push({ type: 'enemy', x: px(36), y: px(14), props: { kind: 'flammling', count: 1, radius: 10 } });

// Raum 3: Steinblock auf die Platte
objects.push({ type: 'sign', x: px(45), y: px(7), props: { text: 'Inschrift\nDer Stein will in die Ecke.\nDie blaue Platte ruft ihn zurück.' } });
objects.push({ type: 'blockreset', name: 'zurueck-k', x: px(46), y: px(17) });
objects.push({ type: 'block', name: 'block-k', x: px(50), y: px(14), props: { group: 'krater-stein' } });
objects.push({ type: 'plate', name: 'platte-k', x: px(56), y: px(4), props: { group: 'krater-stein' } });
[[53, 8], [49, 6]].forEach(([x, y]) => deco('rock', x, y));
gate('gitter-3', 59, 'krater-stein');
objects.push({ type: 'enemy', x: px(52), y: px(11), props: { kind: 'zyklop', count: 1, radius: 10 } });

// Vorraum
objects.push({ type: 'chest', name: 'truhe-schluessel-k', x: px(63), y: px(5), props: { key: 'glutgeist' } });
objects.push({ type: 'lock', name: 'tuer-glutgeist', x: px(67), y: px(11), props: { key: 'glutgeist', h: 3 } });
objects.push({ type: 'enemy', x: px(63), y: px(16), props: { kind: 'skorpion', count: 2, radius: 8 } });

// Arena
objects.push({ type: 'arenagate', name: 'arena-gitter-k', x: px(68), y: px(11), props: { h: 3 } });
objects.push({ type: 'boss', name: 'glutgeist', x: px(86), y: px(11) });

const map = tiledMap({
  w: W, h: H,
  layers: [{ name: 'Boden', data: ground }, { name: 'Wasser', data: none }, { name: 'Kollision', data: coll, visible: false }],
  tilesets: [
    { firstgid: FLOOR, name: 'floor', image: '../pack/tiles/floor.png', imagewidth: 352, imageheight: 416, tilewidth: 16, tileheight: 16, tilecount: 572, columns: 22, margin: 0, spacing: 0 },
    { firstgid: 1 + 22 * 26, name: 'water', image: '../pack/tiles/water.png', imagewidth: 448, imageheight: 272, tilewidth: 16, tileheight: 16, tilecount: 476, columns: 28, margin: 0, spacing: 0 },
  ],
  objects,
});
fs.writeFileSync('public/assets/maps/krater.json', JSON.stringify(map));
console.log('krater.json:', objects.length, 'Objekte');
