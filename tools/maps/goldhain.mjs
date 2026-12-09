// Goldhainwald: Oberwelt von Land 1. Erzeugt public/assets/maps/goldhain.json
import fs from 'node:fs';
import { Grid, autotile, hash, rng, tiledMap } from './lib.mjs';

const W = 100, H = 64;
const DIRT = 1, WATER = 2, CLEAR = 3;
const r = rng(1701);

const dirt = new Grid(W, H), water = new Grid(W, H), clear = new Grid(W, H);

// Wege
const road = [[-2, 32], [10, 31], [22, 34], [34, 30], [46, 33], [58, 29], [70, 31], [82, 30], [90, 30]];
dirt.path(road, 3.2, DIRT);
dirt.path([[34, 30], [33, 22], [30, 15], [30, 10]], 3, DIRT);
dirt.path([[58, 29], [60, 40], [62, 50], [62, 55]], 3, DIRT);
dirt.disc(4, 32, 4, 3, DIRT);
dirt.disc(30, 9, 4, 2.5, DIRT);
// Pfad nach Norden zur Glutwüste (Land 4)
dirt.path([[31, 8], [34, 5], [34, -2]], 3, DIRT);
dirt.disc(89, 30, 4, 3.5, DIRT);
dirt.clean(DIRT);

// Teiche
water.disc(48, 17, 7.5, 4.5, WATER);
water.disc(17, 46, 5, 3.5, WATER);
water.clean(WATER);
for (let i = 0; i < W * H; i++) if (water.d[i]) dirt.d[i] = 0;

// Freie Flaechen (keine Baeume): Lichtungen, Geheimweg zur versteckten Truhe
clear.disc(30, 10, 9, 6, CLEAR);
clear.disc(62, 55, 7, 5, CLEAR);
clear.disc(89, 30, 7, 6, CLEAR);
clear.disc(5, 32, 6, 5, CLEAR);
clear.path([[17, 51], [12, 54], [8, 55]], 2.4, CLEAR);
clear.disc(8, 55, 2.5, 2, CLEAR);

const near = (g, x, y, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (g.get(x + dx, y + dy)) return true; return false; };

// Unsichtbare Wand im Waldrand, damit niemand zwischen den Baeumen hindurch aus der Karte laeuft.
// Offen bleiben nur der Weg nach Westen und der Gang zum Hoehleneingang.
function wall(x, y) {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (edge >= 3) return false;
  if (x < 7 && y > 28 && y < 36) return false;
  if (x > 85 && x < 98 && y > 27 && y < 33) return false;
  if (x >= 32 && x <= 36 && y < 4) return false;
  return true;
}

// Bodenkacheln
const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const ground = [], waterL = [], coll = [];
const grassVar = [[1, 12], [2, 12], [3, 12], [4, 12], [2, 11], [3, 11]];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [0, 12];
  if (dirt.get(x, y)) t = autotile(dirt, DIRT, x, y, 0, 7);
  else if (hash(x, y, 5) < 0.16) t = grassVar[Math.floor(hash(x, y, 6) * grassVar.length)];
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 0, 6); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(0, 12)); }
  else { waterL.push(0); coll.push(wall(x, y) ? fgid(0, 12) : 0); }
}

// Objekte
const objects = [];
const occ = new Grid(W, H);
const deco = (kind, tx, ty, w = 1, h = 1) => { objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) occ.set(tx + i, ty + j, 1); };

// Wald: Rand und Gruppen im Inneren
const forest = (x, y) => {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (x < 7 && y > 28 && y < 36) return false; // Weg nach Westen (Dorf)
  if (x > 90 && y > 27 && y < 33) return false; // Höhleneingang im Osten
  if (x >= 31 && x <= 37 && y < 8) return false; // Pfad nach Norden
  if (edge < 4) return true;
  return hash(Math.floor(x / 3), Math.floor(y / 3), 21) > 0.72;
};
const TREES = ['tree_pine', 'tree_round', 'tree_light', 'tree_pine', 'tree_light2', 'tree_round'];
for (let y = -1; y < H; y += 2) for (let x = -1; x < W; x += 2) {
  const jx = x + (hash(x, y, 31) < 0.5 ? 0 : 1) * (y % 4 === 1 ? 1 : 0);
  if (!forest(jx, y) || near(dirt, jx, y, 1) || near(water, jx, y, 1) || near(clear, jx, y, 0) || near(clear, jx + 1, y + 1, 0)) continue;
  deco(TREES[Math.floor(hash(jx, y, 32) * TREES.length)], jx, y, 2, 2);
}
// Höhleneingang im Osten: Felsen rahmen die Öffnung ein
[[93, 25], [95, 26], [97, 26], [93, 33], [95, 32], [97, 32]].forEach(([x, y]) => deco('rock_grey', x, y, 2, 2));

// Kleinkram auf freiem Gras
const SMALL = [['bush', 0.018], ['bush2', 0.01], ['bush3', 0.008], ['tallgrass', 0.03], ['tallgrass2', 0.02], ['flower_sun', 0.006], ['flower_red', 0.006], ['flower_white', 0.008], ['clover', 0.01], ['rock', 0.004], ['stone', 0.004], ['stump', 0.004], ['log', 0.002]];
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  if (occ.get(x, y) || dirt.get(x, y) || water.get(x, y) || near(dirt, x, y, 0) || Math.hypot(x - 5, y - 32) < 5 || (x > 94 && y > 26 && y < 34)) continue;
  const roll = hash(x, y, 77); let acc = 0;
  for (const [kind, p] of SMALL) { acc += p; if (roll < acc) { if (clear.get(x, y) && !kind.startsWith('flower') && !kind.startsWith('tall')) break; deco(kind, x, y); break; } }
}
deco('oak', 26, 12, 2, 2); deco('oak', 22, 8, 2, 2); deco('stump_big', 66, 53, 2, 2); deco('rock_big', 57, 57, 2, 2);

// Spieler, Truhen, Schilder, Ausgaenge
const px = (t) => t * 16 + 8;
objects.push({ type: 'spawn', name: 'west', x: px(3), y: px(32) });
objects.push({ type: 'spawn', name: 'hoehle', x: px(93), y: px(30) });
objects.push({ type: 'exit', name: 'zur-hoehle', x: px(97), y: px(30), props: { to: 'hoehle', spawn: 'eingang', w: 24, h: 80, look: 'cave' } });
objects.push({ type: 'exit', name: 'zum-dorf', x: px(0), y: px(32), props: { to: 'mondhain', spawn: 'ost', w: 16, h: 112 } });
objects.push({ type: 'spawn', name: 'nord', x: px(34), y: px(3) });
objects.push({ type: 'exit', name: 'zur-wueste', x: px(34), y: px(0), props: { to: 'wueste', spawn: 'sued', w: 80, h: 16, need: 'land3-done',
  needtext: 'Heißer Wind\nVon Norden weht glühend heiße Luft. Bertram sagt, erst muss der dritte Mondsplitter zurück ins Dorf.' } });
objects.push({ type: 'sign', x: px(37), y: px(5), props: { text: 'Norden: Glutwüste\nNimm genug Wasser mit!' } });
objects.push({ type: 'questitem', name: 'ring', x: px(14), y: px(52) });
objects.push({ type: 'chest', name: 'truhe-lichtung', x: px(30), y: px(7) });
objects.push({ type: 'chest', name: 'truhe-senke', x: px(63), y: px(57) });
objects.push({ type: 'chest', name: 'truhe-versteck', x: px(8), y: px(55) });
objects.push({ type: 'sign', x: px(7), y: px(29), props: { text: 'Goldhainwald\nWesten: Dorf Mondhain\nOsten: Grimmzahns Höhle\nNorden: Glutwüste' } });
objects.push({ type: 'sign', x: px(36), y: px(28), props: { text: 'Norden: Alte Lichtung\nSüden: Hainwald-Senke\nOsten: Grimmzahns Höhle' } });
objects.push({ type: 'sign', x: px(87), y: px(27), props: { text: 'Grimmzahns Höhle\nHier haust Grimmzahn, der Wächter des Waldes.\nNur wer stark genug ist, kehrt zurück.' } });

// Gegnergruppen
const ZONES = [[24, 37, 'wolf', 3], [44, 26, 'kobold', 3], [40, 44, 'wolf', 2], [66, 21, 'gnoll', 1], [68, 23, 'kobold', 2], [64, 46, 'gnoll', 2],
  [78, 37, 'wolf', 3], [80, 25, 'gnoll', 1], [30, 12, 'kobold', 2], [52, 38, 'kobold', 2], [14, 40, 'wolf', 2], [74, 52, 'wolf', 2]];
for (const [x, y, kind, count] of ZONES) objects.push({ type: 'enemy', x: px(x), y: px(y), props: { kind, count, radius: 40 } });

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
fs.writeFileSync('public/assets/maps/goldhain.json', JSON.stringify(map));
console.log('goldhain.json:', objects.length, 'Objekte');
void r;
