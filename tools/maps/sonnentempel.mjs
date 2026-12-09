// Sonnentempel: Windpfeil-Rätsel und Arena von Karuun (Land 4). Erzeugt public/assets/maps/sonnentempel.json
//
//  Raum 1 (Insel-Block)  Raum 2 (zwei Blöcke)  Schatzkammer   Raum 3 (dunkel, 4 Schalen)  Vorraum   Arena (Karuun)
//  x 0-21                x 22-43               x 44-53        x 54-75                     x 76-83   x 84-119
//  Durchgänge immer bei y 10-12.
import fs from 'node:fs';
import { Grid, autotile, tiledMap } from './lib.mjs';

const W = 120, H = 22;
const PATH = 1, WATER = 2;
const path = new Grid(W, H), water = new Grid(W, H);
path.disc(102, 11, 15, 7, PATH);
path.path([[0, 11], [84, 11]], 3, PATH);
path.disc(65, 11, 7, 5, PATH);
path.clean(PATH);
// Raum 1: Becken mit Insel (Block x 9 -> Platte x 13, Reihe 8)
for (let y = 5; y <= 11; y++) for (let x = 6; x <= 16; x++) water.set(x, y, WATER);
for (let y = 7; y <= 9; y++) for (let x = 8; x <= 14; x++) water.set(x, y, 0);
// Raum 2: Becken mit Insel (Block x 29 -> Platte x 35, Reihe 16)
for (let y = 13; y <= 19; y++) for (let x = 26; x <= 38; x++) water.set(x, y, WATER);
for (let y = 15; y <= 17; y++) for (let x = 28; x <= 36; x++) water.set(x, y, 0);
// Arena: vier Becken als Deckung
for (const [x, y] of [[92, 5], [112, 5], [92, 17], [112, 17]]) water.disc(x, y, 2.5, 2, WATER);
water.clean(WATER);
for (let i = 0; i < W * H; i++) if (water.d[i]) path.d[i] = 0;

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const WALLS = [21, 43, 53, 75, 83];
const isDoorRow = (y) => y >= 10 && y <= 12;
const solid = (x, y) => {
  if (x < 1 || y < 2 || x > W - 2 || y > H - 2) return !(x < 1 && isDoorRow(y));
  if (WALLS.includes(x)) return !isDoorRow(y);
  return false;
};
const ground = [], waterL = [], coll = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [11, 4];
  if (path.get(x, y)) t = autotile(path, PATH, x, y, 11, 0);
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 0, 0); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(1, 1)); }
  else { waterL.push(0); coll.push(solid(x, y) ? fgid(1, 1) : 0); }
}

const objects = [];
const deco = (kind, tx, ty) => objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } });
const rockAt = (x, y) => deco(((x * 7 + y * 3) % 5) < 3 ? 'rock_big' : 'rock_grey', x, y);
for (let x = -1; x < W; x += 2) { rockAt(x, 0); rockAt(x, H - 2); }
for (let y = 2; y < H - 2; y += 2) { if (y < 9 || y > 12) rockAt(-1, y); rockAt(W - 1, y); }
for (const wx of WALLS) { for (let y = 2; y < H - 2; y += 2) if (y + 1 < 10 || y > 12) rockAt(wx, y); rockAt(wx, 13); }
rockAt(-1, 13);
[[96, 8], [107, 8], [96, 14], [107, 14]].forEach(([x, y]) => deco('topf', x, y));
deco('sphinx', 86, 3); deco('loewe', 117, 3);
[[46, 3], [50, 3]].forEach(([x, y]) => deco('topf_rot', x, y));

const px = (t) => t * 16 + 8;
const gate = (name, x, group) => objects.push({ type: 'gate', name, x: px(x), y: px(11), props: { group, h: 3 } });
objects.push({ type: 'spawn', name: 'eingang', x: px(2), y: px(11) });
objects.push({ type: 'exit', name: 'ausgang', x: px(0), y: px(11), props: { to: 'wueste', spawn: 'tempel', w: 16, h: 48 } });

// Raum 1: Block auf der Insel, nur mit Windpfeilen erreichbar
objects.push({ type: 'sign', x: px(3), y: px(15), props: { text: 'Inschrift\nDer Wind trägt, was kein Fuß erreicht.\nSchieß den Stein auf die Platte.' } });
objects.push({ type: 'block', name: 'sonne-block-1', x: px(9), y: px(8), props: { group: 'sonne-wind1' } });
objects.push({ type: 'plate', name: 'sonne-platte-1', x: px(13), y: px(8), props: { group: 'sonne-wind1' } });
objects.push({ type: 'blockreset', name: 'zurueck-s1', x: px(3), y: px(18) });
gate('gitter-1', 21, 'sonne-wind1');
objects.push({ type: 'enemy', x: px(11), y: px(15), props: { kind: 'skorpion', count: 2, radius: 24 } });

// Raum 2: ein Block mit der Hand, einer mit dem Wind
objects.push({ type: 'sign', x: px(23), y: px(4), props: { text: 'Inschrift\nZwei Steine, zwei Platten.\nHand und Wind.' } });
objects.push({ type: 'block', name: 'sonne-block-2a', x: px(26), y: px(6), props: { group: 'sonne-wind2' } });
objects.push({ type: 'plate', name: 'sonne-platte-2a', x: px(34), y: px(6), props: { group: 'sonne-wind2' } });
objects.push({ type: 'block', name: 'sonne-block-2b', x: px(29), y: px(16), props: { group: 'sonne-wind2' } });
objects.push({ type: 'plate', name: 'sonne-platte-2b', x: px(35), y: px(16), props: { group: 'sonne-wind2' } });
objects.push({ type: 'blockreset', name: 'zurueck-s2', x: px(41), y: px(4) });
gate('gitter-2', 43, 'sonne-wind2');
objects.push({ type: 'enemy', x: px(32), y: px(10), props: { kind: 'flammling', count: 2, radius: 20 } });

// Schatzkammer, weiter nur durch die rissige Wand
objects.push({ type: 'chest', name: 'sonne-schatz', x: px(48), y: px(5), props: { gold: true } });
objects.push({ type: 'sign', x: px(45), y: px(16), props: { text: 'Inschrift\nDie Sonne bricht durch Stein.' } });
for (const y of [10, 11, 12]) objects.push({ type: 'crack', name: `sonne-riss-${y}`, x: px(53), y: px(y) });
objects.push({ type: 'enemy', x: px(48), y: px(14), props: { kind: 'zyklop', count: 1, radius: 8 } });

// Raum 3: dunkel, vier verrusste Schalen
objects.push({ type: 'dark', name: 'dunkel', x: 54 * 16, y: 0, props: { w: 21 * 16, h: H * 16, group: 'sonne-dunkel' } });
for (const [i, x, y] of [[1, 57, 4], [2, 72, 4], [3, 57, 18], [4, 72, 18]]) objects.push({ type: 'brazier', name: `sonne-schale-${i}`, x: px(x), y: px(y), props: { group: 'sonne-dunkel', fire: true } });
gate('gitter-3', 75, 'sonne-dunkel');
objects.push({ type: 'enemy', x: px(62), y: px(8), props: { kind: 'viper', count: 2, radius: 20 } });
objects.push({ type: 'enemy', x: px(68), y: px(14), props: { kind: 'flammling', count: 2, radius: 16 } });

// Vorraum
objects.push({ type: 'chest', name: 'truhe-schluessel-4', x: px(79), y: px(5), props: { key: 'karuun' } });
objects.push({ type: 'lock', name: 'tuer-karuun', x: px(83), y: px(11), props: { key: 'karuun', h: 3 } });
objects.push({ type: 'enemy', x: px(79), y: px(16), props: { kind: 'zyklop', count: 1, radius: 6 } });

// Arena
objects.push({ type: 'arenagate', name: 'arena-gitter-4', x: px(84), y: px(11), props: { h: 3 } });
objects.push({ type: 'boss', name: 'karuun', x: px(104), y: px(11) });

const map = tiledMap({
  w: W, h: H,
  layers: [{ name: 'Boden', data: ground }, { name: 'Wasser', data: waterL }, { name: 'Kollision', data: coll, visible: false }],
  tilesets: [
    { firstgid: FLOOR, name: 'floor', image: '../pack/tiles/floor.png', imagewidth: 352, imageheight: 416, tilewidth: 16, tileheight: 16, tilecount: 572, columns: 22, margin: 0, spacing: 0 },
    { firstgid: WATERGID, name: 'water', image: '../pack/tiles/water.png', imagewidth: 448, imageheight: 272, tilewidth: 16, tileheight: 16, tilecount: 476, columns: 28, margin: 0, spacing: 0 },
  ],
  objects,
});
fs.writeFileSync('public/assets/maps/sonnentempel.json', JSON.stringify(map));
console.log('sonnentempel.json:', objects.length, 'Objekte');
