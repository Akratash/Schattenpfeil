// Grimmzahns Höhle: drei Rätselräume und die Bossarena von Land 1. Erzeugt public/assets/maps/hoehle.json
//
//  Raum 1 (Fackeln)   Raum 2 (Steinblock)   Vorraum (Schlüssel)   Arena (Grimmzahn)
//  x 0-19             x 20-39               x 40-49               x 50-87
//  Durchgänge immer bei y 10-12, dort sitzen Gitter bzw. die verschlossene Tür.
import fs from 'node:fs';
import { Grid, autotile, tiledMap } from './lib.mjs';

const W = 88, H = 22;
const DARK = 1;
const dark = new Grid(W, H);
dark.disc(69, 11, 10, 6, DARK);        // Arena
dark.path([[0, 11], [50, 11]], 3, DARK); // Gang durch alle Räume
dark.disc(10, 11, 4, 3, DARK);
dark.disc(45, 11, 3, 3, DARK);
dark.clean(DARK);

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const WALLS = [19, 39, 49];
const isDoorRow = (y) => y >= 10 && y <= 12;
const solid = (x, y) => {
  if (x < 1 || y < 2 || x > W - 2 || y > H - 2) return !(x < 1 && isDoorRow(y));
  if (WALLS.includes(x)) return !isDoorRow(y);
  // Raum 2: Felsnasen, damit der Block nicht beliebig wandert
  if (x === 24 && y >= 2 && y <= 6) return true;
  if (x === 24 && y >= 15) return true;
  return false;
};
const ground = [], waterL = [], coll = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [11, 19];
  if (dark.get(x, y)) t = autotile(dark, DARK, x, y, 11, 14);
  ground.push(fgid(t[0], t[1]));
  waterL.push(0);
  coll.push(solid(x, y) ? fgid(11, 19) : 0);
}

const objects = [];
const deco = (kind, tx, ty) => objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } });
const rockAt = (x, y) => deco(((x * 7 + y * 3) % 5) < 3 ? 'rock_grey' : 'rock_big', x, y);
// Felswände rundherum (2x2-Felsen dicht an dicht)
for (let x = -1; x < W; x += 2) { rockAt(x, 0); rockAt(x, H - 2); }
for (let y = 2; y < H - 2; y += 2) {
  if (y < 9 || y > 12) rockAt(-1, y);
  rockAt(W - 1, y);
}
// Trennwände zwischen den Räumen
for (const wx of WALLS) { for (let y = 2; y < H - 2; y += 2) if (y + 1 < 10 || y > 12) rockAt(wx, y); rockAt(wx, 13); }
rockAt(-1, 13);
// Felsnasen in Raum 2
for (const y of [2, 4]) rockAt(24, y);
for (const y of [15, 17]) rockAt(24, y);
deco('rock_grey', 24, 6); deco('rock_grey', 24, 15);
// Deckung in der Arena
[[59, 5], [75, 5], [59, 16], [75, 16]].forEach(([x, y]) => deco('rock_grey', x, y));
[[54, 7], [79, 14], [65, 4], [70, 18], [81, 6]].forEach(([x, y]) => deco('rock', x, y));

const px = (t) => t * 16 + 8;
const gate = (name, x, group) => objects.push({ type: 'gate', name, x: px(x), y: px(11), props: { group, h: 3 } });
objects.push({ type: 'spawn', name: 'eingang', x: px(2), y: px(11) });
objects.push({ type: 'exit', name: 'ausgang', x: px(0), y: px(11), props: { to: 'goldhain', spawn: 'hoehle', w: 16, h: 48 } });

// Raum 1: zwei Feuerschalen mit Pfeilen entzünden
objects.push({ type: 'sign', x: px(4), y: px(7), props: { text: 'Inschrift\nWo das Feuer erwacht, weicht das Eisen.' } });
objects.push({ type: 'brazier', name: 'schale-1', x: px(10), y: px(4), props: { group: 'hoehle-feuer' } });
objects.push({ type: 'brazier', name: 'schale-2', x: px(15), y: px(17), props: { group: 'hoehle-feuer' } });
gate('gitter-1', 19, 'hoehle-feuer');
objects.push({ type: 'enemy', x: px(12), y: px(14), props: { kind: 'kobold', count: 2, radius: 20 } });

// Raum 2: Steinblock auf die Druckplatte schieben
objects.push({ type: 'sign', x: px(21), y: px(7), props: { text: 'Inschrift\nNur ein schwerer Stein hält die Platte.\nSteckt der Block fest, tritt auf die blaue Platte.' } });
objects.push({ type: 'blockreset', name: 'zurueck-1', x: px(22), y: px(16) });
objects.push({ type: 'plate', name: 'platte-1', x: px(34), y: px(6), props: { group: 'hoehle-stein' } });
objects.push({ type: 'block', name: 'block-1', x: px(29), y: px(14), props: { group: 'hoehle-stein' } });
gate('gitter-2', 39, 'hoehle-stein');
objects.push({ type: 'enemy', x: px(31), y: px(10), props: { kind: 'wolf', count: 2, radius: 30 } });

// Vorraum: Schlüssel in der Truhe, verschlossene Tür zur Arena
objects.push({ type: 'chest', name: 'truhe-schluessel', x: px(44), y: px(5), props: { key: 'grimmzahn' } });
objects.push({ type: 'lock', name: 'tuer-grimmzahn', x: px(49), y: px(11), props: { key: 'grimmzahn', h: 3 } });
objects.push({ type: 'enemy', x: px(44), y: px(15), props: { kind: 'gnoll', count: 1, radius: 10 } });

// Arena: hinter Nyra fällt ein Gitter, solange Grimmzahn lebt
objects.push({ type: 'arenagate', name: 'arena-gitter', x: px(50), y: px(11), props: { h: 3 } });
objects.push({ type: 'boss', name: 'grimmzahn', x: px(74), y: px(11) });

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
