// Dorf Mondhain: Startort von Land 1. Erzeugt public/assets/maps/mondhain.json
// Ausgang im Osten führt in den Goldhainwald, im Süden in die Nebelsümpfe (Land 2).
import fs from 'node:fs';
import { Grid, autotile, hash, tiledMap } from './lib.mjs';

const W = 46, H = 32;
const DIRT = 1;
const dirt = new Grid(W, H);
// Dorfplatz in der Mitte, Wege zu den Häusern und nach Osten
dirt.disc(23, 15, 6, 4, DIRT);
dirt.path([[23, 15], [W + 2, 16]], 3, DIRT);
dirt.path([[23, 12], [23, 7]], 2.6, DIRT);
dirt.path([[23, 18], [23, H + 2]], 2.6, DIRT);
dirt.path([[18, 15], [-2, 16]], 2.6, DIRT);
dirt.path([[18, 15], [10, 9]], 2.4, DIRT);
dirt.path([[18, 16], [10, 23]], 2.4, DIRT);
dirt.path([[28, 14], [35, 9]], 2.4, DIRT);
dirt.path([[28, 17], [35, 23]], 2.4, DIRT);
dirt.clean(DIRT);

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const isExit = (x, y) => (x > W - 8 && y >= 14 && y <= 18) || (x < 8 && y >= 14 && y <= 18) || (x >= 21 && x <= 25 && y > H - 8);
const wall = (x, y) => {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  return edge < 3 && !isExit(x, y);
};
const ground = [], waterL = [], coll = [];
const grassVar = [[1, 12], [2, 12], [3, 12], [4, 12], [2, 11], [3, 11]];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [0, 12];
  if (dirt.get(x, y)) t = autotile(dirt, DIRT, x, y, 0, 7);
  else if (hash(x, y, 15) < 0.14) t = grassVar[Math.floor(hash(x, y, 16) * grassVar.length)];
  ground.push(fgid(t[0], t[1]));
  waterL.push(0);
  coll.push(wall(x, y) ? fgid(0, 12) : 0);
}

const objects = [];
const occ = new Grid(W, H);
const deco = (kind, tx, ty, w = 1, h = 1) => { objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) occ.set(tx + i, ty + j, 1); };

// Häuser (Kachel links oben)
deco('house_red', 21, 3, 4, 3);      // Haus der Dorfältesten
deco('house_orange', 7, 5, 4, 3);    // Hildes Haus
deco('house_beige', 33, 5, 4, 3);
deco('shop_blue', 14, 9, 3, 3);      // Laden
deco('house_stone', 8, 20, 3, 3);
deco('house_wood', 34, 20, 3, 3);    // Jägerhütte
deco('house_orange2', 28, 23, 4, 3);
deco('shrine', 25, 12, 2, 2);        // Mondschrein am Dorfplatz

// Waldrand rundherum
const near = (g, x, y, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (g.get(x + dx, y + dy)) return true; return false; };
const TREES = ['tree_round', 'tree_light', 'tree_round', 'tree_light2', 'tree_pine'];
for (let y = -1; y < H; y += 2) for (let x = -1; x < W; x += 2) {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (edge >= 3 || isExit(x, y) || isExit(x, y + 1) || near(occ, x, y, 0) || near(occ, x + 1, y + 1, 0)) continue;
  deco(TREES[Math.floor(hash(x, y, 41) * TREES.length)], x, y, 2, 2);
}
// Zäune aus Büschen, Blumenbeete, Bäume im Dorf
[[5, 19], [6, 19], [40, 11], [40, 12], [12, 27], [13, 27], [19, 27], [27, 27]].forEach(([x, y]) => deco('bush', x, y));
[[11, 6], [12, 6], [11, 7], [6, 9], [37, 6], [38, 6], [17, 21], [18, 21], [26, 21], [27, 20], [20, 9], [26, 9]].forEach(([x, y]) => deco(['flower_sun', 'flower_red', 'flower_white'][(x + y) % 3], x, y));
deco('oak', 29, 3, 2, 2); deco('oak', 15, 3, 2, 2); deco('oak', 4, 24, 2, 2); deco('oak', 40, 25, 2, 2); deco('tree_light', 16, 26, 2, 2);
deco('log', 31, 12); deco('stump', 12, 13); deco('rock', 38, 18);

const px = (t) => t * 16 + 8;
objects.push({ type: 'spawn', name: 'start', x: px(23), y: px(8) });
objects.push({ type: 'spawn', name: 'ost', x: px(W - 4), y: px(16) });
objects.push({ type: 'spawn', name: 'schrein', x: px(26), y: px(15) });
objects.push({ type: 'spawn', name: 'west', x: px(3), y: px(16) });
objects.push({ type: 'exit', name: 'zur-kueste', x: px(0), y: px(16), props: { to: 'kueste', spawn: 'ost', w: 16, h: 80, need: 'land2-done',
  needtext: 'Salzige Luft\nIm Westen rauscht das Meer. Bertram sagt, erst muss der zweite Mondsplitter zurück ins Dorf.' } });
objects.push({ type: 'sign', x: px(5), y: px(12), props: { text: 'Mondhain\nWesten: Sonnenküste' } });
objects.push({ type: 'spawn', name: 'sued', x: px(23), y: px(H - 4) });
objects.push({ type: 'exit', name: 'zum-sumpf', x: px(23), y: px(H - 1), props: { to: 'nebel', spawn: 'nord', w: 80, h: 16, need: 'land1-done',
  needtext: 'Dichter Nebel\nDer Weg nach Süden verschwindet im Nebel. Bertram sagt, erst muss der erste Mondsplitter zurück ins Dorf.' } });
objects.push({ type: 'sign', x: px(20), y: px(H - 6), props: { text: 'Mondhain\nSüden: Nebelsümpfe\nVorsicht, dort verirrt man sich leicht!' } });
objects.push({ type: 'exit', name: 'zum-wald', x: px(W - 1), y: px(16), props: { to: 'goldhain', spawn: 'west', w: 16, h: 80 } });
objects.push({ type: 'shrine', name: 'schrein', x: px(26), y: px(13) });

// Bewohner
const npc = (who, x, y) => objects.push({ type: 'npc', name: who, x: px(x), y: px(y), props: { who } });
npc('aeltester', 23, 7);
npc('hilde', 9, 8);
npc('merchant', 15, 12);
npc('jaeger', 35, 23);
npc('kind', 19, 17);
npc('frau', 29, 15);
npc('bauer', 33, 9);

objects.push({ type: 'sign', x: px(41), y: px(13), props: { text: 'Mondhain\nOsten: Goldhainwald' } });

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
fs.writeFileSync('public/assets/maps/mondhain.json', JSON.stringify(map));
console.log('mondhain.json:', objects.length, 'Objekte');
