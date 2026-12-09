// Korallengrotte: Rätselräume und Bossarena von Land 3. Erzeugt public/assets/maps/grotte.json
//
//  Raum 1 (4 Kristalle)  Raum 2 (Block + Feuer)  Schatzkammer   Raum 3 (dunkel, Kristalle)  Vorraum   Arena (Tintakor)
//  x 0-21                x 22-43                 x 44-55        x 56-77                     x 78-85   x 86-119
//  Durchgänge immer bei y 10-12.
import fs from 'node:fs';
import { Grid, autotile, tiledMap } from './lib.mjs';

const W = 120, H = 22;
const PATH = 1, WATER = 2;
const path = new Grid(W, H), water = new Grid(W, H);
path.disc(103, 11, 14, 7, PATH);
path.path([[0, 11], [86, 11]], 3, PATH);
path.disc(11, 11, 6, 5, PATH);
path.disc(67, 11, 7, 5, PATH);
path.clean(PATH);
// Gezeitenbecken in der Arena und in Raum 1
for (const [x, y] of [[93, 5], [113, 5], [93, 17], [113, 17]]) water.disc(x, y, 2.5, 2, WATER);
water.disc(4, 4, 2, 1.6, WATER); water.disc(18, 18, 2, 1.6, WATER);
water.clean(WATER);

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const WALLS = [21, 43, 55, 77, 85];
const isDoorRow = (y) => y >= 10 && y <= 12;
const solid = (x, y) => {
  if (x < 1 || y < 2 || x > W - 2 || y > H - 2) return !(x < 1 && isDoorRow(y));
  if (WALLS.includes(x)) return !isDoorRow(y);
  return false;
};
const ground = [], waterL = [], coll = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [11, 19];
  if (path.get(x, y)) t = autotile(path, PATH, x, y, 11, 14);
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 0, 0); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(11, 19)); }
  else { waterL.push(0); coll.push(solid(x, y) ? fgid(11, 19) : 0); }
}

const objects = [];
const deco = (kind, tx, ty) => objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } });
const rockAt = (x, y) => deco(((x * 7 + y * 3) % 5) < 3 ? 'rock_big' : 'koralle_gross', x, y);
for (let x = -1; x < W; x += 2) { rockAt(x, 0); rockAt(x, H - 2); }
for (let y = 2; y < H - 2; y += 2) { if (y < 9 || y > 12) rockAt(-1, y); rockAt(W - 1, y); }
for (const wx of WALLS) { for (let y = 2; y < H - 2; y += 2) if (y + 1 < 10 || y > 12) rockAt(wx, y); rockAt(wx, 13); }
rockAt(-1, 13);
[[97, 8], [109, 8], [97, 14], [109, 14]].forEach(([x, y]) => deco('koralle_gross', x, y));
[[90, 11], [116, 11], [103, 3], [103, 18]].forEach(([x, y]) => deco('koralle', x, y));

const px = (t) => t * 16 + 8;
const gate = (name, x, group) => objects.push({ type: 'gate', name, x: px(x), y: px(11), props: { group, h: 3 } });
objects.push({ type: 'spawn', name: 'eingang', x: px(2), y: px(11) });
objects.push({ type: 'exit', name: 'ausgang', x: px(0), y: px(11), props: { to: 'kueste', spawn: 'grotte', w: 16, h: 48 } });

// Raum 1: vier Kristalle in 5 Sekunden
objects.push({ type: 'sign', x: px(3), y: px(8), props: { text: 'Inschrift\nVier Perlen, ein Wellenschlag.\nZögere nicht.' } });
for (const [i, x, y] of [[1, 7, 3], [2, 17, 4], [3, 5, 18], [4, 15, 17]]) objects.push({ type: 'crystal', name: `koralle-${i}`, x: px(x), y: px(y), props: { group: 'grotte-kristall', time: 5 } });
gate('gitter-1', 21, 'grotte-kristall');
objects.push({ type: 'enemy', x: px(12), y: px(9), props: { kind: 'krabbe', count: 2, radius: 20 } });
objects.push({ type: 'enemy', x: px(12), y: px(15), props: { kind: 'oktopus', count: 1, radius: 10 } });

// Raum 2: Block auf die Platte UND zwei nasse Feuerschalen (alles eine Gruppe)
objects.push({ type: 'sign', x: px(23), y: px(8), props: { text: 'Inschrift\nStein und Flamme, beide zugleich.\nDie blaue Platte ruft den Stein zurück.' } });
objects.push({ type: 'blockreset', name: 'zurueck-3', x: px(24), y: px(17) });
objects.push({ type: 'plate', name: 'platte-g', x: px(37), y: px(5), props: { group: 'grotte-stein' } });
objects.push({ type: 'block', name: 'block-g', x: px(28), y: px(15), props: { group: 'grotte-stein' } });
objects.push({ type: 'brazier', name: 'schale-g1', x: px(26), y: px(4), props: { group: 'grotte-stein', fire: true } });
objects.push({ type: 'brazier', name: 'schale-g2', x: px(41), y: px(17), props: { group: 'grotte-stein', fire: true } });
[[33, 8], [31, 18]].forEach(([x, y]) => deco('koralle', x, y));
gate('gitter-2', 43, 'grotte-stein');
objects.push({ type: 'enemy', x: px(34), y: px(11), props: { kind: 'fisch', count: 2, radius: 24 } });

// Schatzkammer: Bombenpfeile. Weiter nur durch die rissige Wand
objects.push({ type: 'chest', name: 'truhe-bombe', x: px(49), y: px(5), props: { item: 'bombenpfeile' } });
objects.push({ type: 'sign', x: px(46), y: px(16), props: { text: 'Inschrift\nWas weder schneidet noch brennt, das sprengt.' } });
for (const y of [10, 11, 12]) objects.push({ type: 'crack', name: `grotte-riss-${y}`, x: px(55), y: px(y) });
objects.push({ type: 'enemy', x: px(50), y: px(14), props: { kind: 'schaedel', count: 1, radius: 8 } });

// Raum 3: dunkel, drei Kristalle (7 Sekunden)
objects.push({ type: 'dark', name: 'dunkel', x: 56 * 16, y: 0, props: { w: 21 * 16, h: H * 16, group: 'grotte-dunkel' } });
for (const [i, x, y] of [[1, 59, 4], [2, 74, 5], [3, 67, 18]]) objects.push({ type: 'crystal', name: `dunkel-${i}`, x: px(x), y: px(y), props: { group: 'grotte-dunkel', time: 7 } });
gate('gitter-3', 77, 'grotte-dunkel');
objects.push({ type: 'enemy', x: px(64), y: px(8), props: { kind: 'fisch', count: 2, radius: 20 } });
objects.push({ type: 'enemy', x: px(70), y: px(14), props: { kind: 'schaedel', count: 1, radius: 10 } });
objects.push({ type: 'enemy', x: px(66), y: px(11), props: { kind: 'oktopus', count: 2, radius: 20 } });

// Vorraum
objects.push({ type: 'chest', name: 'truhe-schluessel-3', x: px(81), y: px(5), props: { key: 'tintakor' } });
objects.push({ type: 'lock', name: 'tuer-tintakor', x: px(85), y: px(11), props: { key: 'tintakor', h: 3 } });
objects.push({ type: 'enemy', x: px(81), y: px(16), props: { kind: 'krabbe', count: 2, radius: 8 } });

// Arena
objects.push({ type: 'arenagate', name: 'arena-gitter-3', x: px(86), y: px(11), props: { h: 3 } });
objects.push({ type: 'boss', name: 'tintakor', x: px(105), y: px(11) });

const map = tiledMap({
  w: W, h: H,
  layers: [{ name: 'Boden', data: ground }, { name: 'Wasser', data: waterL }, { name: 'Kollision', data: coll, visible: false }],
  tilesets: [
    { firstgid: FLOOR, name: 'floor', image: '../pack/tiles/floor.png', imagewidth: 352, imageheight: 416, tilewidth: 16, tileheight: 16, tilecount: 572, columns: 22, margin: 0, spacing: 0 },
    { firstgid: WATERGID, name: 'water', image: '../pack/tiles/water.png', imagewidth: 448, imageheight: 272, tilewidth: 16, tileheight: 16, tilecount: 476, columns: 28, margin: 0, spacing: 0 },
  ],
  objects,
});
fs.writeFileSync('public/assets/maps/grotte.json', JSON.stringify(map));
console.log('grotte.json:', objects.length, 'Objekte');
