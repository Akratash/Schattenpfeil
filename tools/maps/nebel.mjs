// Nebelsümpfe: Oberwelt von Land 2. Erzeugt public/assets/maps/nebel.json
// Norden: zurück nach Mondhain. Südosten: Eingang zum Moortempel (Boss Quakmor).
// Westen: Hütte der Kräuterhexe Morla. Viele Teiche, Schlammwege, Dornenranken.
import fs from 'node:fs';
import { Grid, autotile, hash, tiledMap } from './lib.mjs';

const W = 96, H = 72;
const DIRT = 1, WATER = 2, CLEAR = 3;
const dirt = new Grid(W, H), water = new Grid(W, H), clear = new Grid(W, H);

// Schlammwege
const main = [[48, -2], [47, 6], [46, 12], [52, 22], [49, 30], [50, 36], [60, 44], [70, 50], [78, 58], [82, 64], [82, 70]];
dirt.path(main, 3, DIRT);
dirt.path([[46, 12], [36, 14], [26, 17], [16, 20]], 2.6, DIRT);       // zu Morla
dirt.path([[52, 22], [62, 19], [74, 16], [84, 12]], 2.6, DIRT);        // Osten
dirt.path([[49, 32], [38, 40], [28, 48], [22, 56]], 2.6, DIRT);        // Südwesten
dirt.path([[60, 44], [62, 34], [61, 30]], 2.4, DIRT);                  // zur Rankentruhe
dirt.disc(47, 3, 4, 3, DIRT);
dirt.disc(50, 35, 5, 3.5, DIRT);  // Lichtung mit Mondschrein
dirt.disc(16, 21, 5, 3, DIRT);    // vor Morlas Hütte
dirt.disc(82, 66, 5, 3, DIRT);    // vor dem Tempel
dirt.clean(DIRT);

// Teiche (nicht auf Wegen)
const PONDS = [[30, 8, 6, 3.5], [62, 8, 5, 3], [80, 26, 6, 4], [70, 36, 4.5, 3], [36, 28, 5, 3.5], [14, 32, 6, 4], [42, 56, 7, 4],
  [60, 60, 6, 3.5], [88, 44, 4, 5], [24, 66, 6, 3], [8, 50, 3.5, 3], [56, 26, 3, 2.5], [90, 60, 3, 3], [30, 38, 3, 2.5]];
for (const [x, y, rx, ry] of PONDS) water.disc(x, y, rx, ry, WATER);
// Kleine Insel im Teich im Suedwesten: dort schlaeft Mimi (ueber eine Furt erreichbar)
water.disc(24, 62, 7, 4.5, WATER);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - 24, (y - 62) * 1.4) < 2.6) water.set(x, y, 0);
dirt.path([[22, 56], [23, 60]], 2.4, DIRT);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dirt.get(x, y)) water.set(x, y, 0);
water.clean(WATER);
for (let i = 0; i < W * H; i++) if (water.d[i]) dirt.d[i] = 0;
dirt.clean(DIRT);

// Freie Flaechen ohne Baeume
clear.disc(47, 4, 7, 4, CLEAR);
clear.disc(50, 35, 8, 6, CLEAR);
clear.disc(14, 19, 7, 6, CLEAR);
clear.disc(82, 65, 8, 6, CLEAR);
clear.disc(61, 30, 4, 3, CLEAR);
clear.path([[16, 24], [10, 32], [6, 40]], 2.2, CLEAR);   // versteckter Pfad zur Irrlichtbluete im Westen
clear.disc(6, 41, 2.5, 2, CLEAR);
clear.path([[84, 12], [88, 9]], 2.2, CLEAR);
clear.path([[70, 50], [68, 58], [66, 63]], 2.2, CLEAR);
clear.disc(66, 64, 2.5, 2, CLEAR);
clear.path([[28, 48], [16, 56], [10, 61]], 2.2, CLEAR);
clear.disc(10, 62, 2.5, 2, CLEAR);
clear.disc(24, 62, 3, 2.5, CLEAR);

const near = (g, x, y, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (g.get(x + dx, y + dy)) return true; return false; };
const isNorthExit = (x, y) => y < 6 && x >= 44 && x <= 52;
const isTemple = (x, y) => y > H - 8 && x >= 78 && x <= 86;
function wall(x, y) {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (edge >= 3) return false;
  if (isNorthExit(x, y) || isTemple(x, y)) return false;
  return true;
}

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const ground = [], waterL = [], coll = [];
const grassVar = [[1, 12], [2, 12], [3, 12], [4, 12], [2, 11], [3, 11]];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [0, 12];
  if (dirt.get(x, y)) t = autotile(dirt, DIRT, x, y, 0, 7);
  else if (hash(x, y, 55) < 0.22) t = grassVar[Math.floor(hash(x, y, 56) * grassVar.length)];
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 0, 6); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(0, 12)); }
  else { waterL.push(0); coll.push(wall(x, y) ? fgid(0, 12) : 0); }
}

const objects = [];
const occ = new Grid(W, H);
const deco = (kind, tx, ty, w = 1, h = 1) => { objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) occ.set(tx + i, ty + j, 1); };

// Morlas Hütte
deco('house_wood', 11, 14, 3, 3);
// Tempeleingang: Felsen
[[76, 64], [76, 66], [86, 64], [86, 66], [77, 68], [85, 68]].forEach(([x, y]) => deco('rock_grey', x, y, 2, 2));

// Sumpfwald: Weiden, tote Baeume, dichter Rand
const forest = (x, y) => {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (isNorthExit(x, y) || isTemple(x, y)) return false;
  if (edge < 4) return true;
  return hash(Math.floor(x / 3), Math.floor(y / 3), 61) > 0.68;
};
const TREES = ['tree_willow', 'tree_dead', 'tree_willow', 'tree_round', 'tree_dead', 'tree_pine'];
for (let y = -1; y < H; y += 2) for (let x = -1; x < W; x += 2) {
  const jx = x + (hash(x, y, 63) < 0.5 ? 0 : 1) * (y % 4 === 1 ? 1 : 0);
  if (!forest(jx, y) || near(dirt, jx, y, 1) || near(water, jx, y, 0) || near(water, jx + 1, y + 1, 0) || near(clear, jx, y, 0) || near(clear, jx + 1, y + 1, 0) || occ.get(jx, y) || occ.get(jx + 1, y + 1)) continue;
  deco(TREES[Math.floor(hash(jx, y, 64) * TREES.length)], jx, y, 2, 2);
}

// Kleinkram: Farn, hohes Gras, Stumpf, Baumstamm
const SMALL = [['fern', 0.03], ['tallgrass', 0.035], ['tallgrass2', 0.03], ['bush3', 0.012], ['bush', 0.01], ['stump', 0.006], ['log', 0.005], ['rock', 0.004], ['clover', 0.008]];
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  if (occ.get(x, y) || dirt.get(x, y) || water.get(x, y) || near(dirt, x, y, 0) || isNorthExit(x, y) || isTemple(x, y)) continue;
  const roll = hash(x, y, 79); let acc = 0;
  for (const [kind, p] of SMALL) { acc += p; if (roll < acc) { if (clear.get(x, y) && !['fern', 'tallgrass', 'tallgrass2', 'clover'].includes(kind)) break; deco(kind, x, y); break; } }
}
deco('stump_big', 53, 38, 2, 2); deco('rock_big', 44, 46, 2, 2); deco('log', 18, 24); deco('stump', 9, 18);

const px = (t) => t * 16 + 8;
objects.push({ type: 'spawn', name: 'nord', x: px(47), y: px(4) });
objects.push({ type: 'spawn', name: 'tempel', x: px(82), y: px(64) });
objects.push({ type: 'spawn', name: 'schrein', x: px(51), y: px(36) });
objects.push({ type: 'exit', name: 'zum-dorf', x: px(48), y: px(0), props: { to: 'mondhain', spawn: 'sued', w: 128, h: 16 } });
objects.push({ type: 'exit', name: 'zum-tempel', x: px(82), y: px(H - 3) + 8, props: { to: 'tempel', spawn: 'eingang', w: 40, h: 40, look: 'cave' } });
objects.push({ type: 'shrine', name: 'schrein', x: px(50), y: px(33) });
deco('shrine', 49, 32, 2, 2);

// Bewohner und Aufgaben
objects.push({ type: 'npc', name: 'morla', x: px(15), y: px(19), props: { who: 'morla' } });
objects.push({ type: 'questitem', name: 'katze', x: px(24), y: px(62) });
objects.push({ type: 'questitem', name: 'bluete1', x: px(6), y: px(41) });
objects.push({ type: 'questitem', name: 'bluete2', x: px(88), y: px(9) });
objects.push({ type: 'questitem', name: 'bluete3', x: px(66), y: px(64) });

// Truhen (die goldene liegt hinter Dornenranken: erst mit Feuerpfeilen erreichbar)
objects.push({ type: 'chest', name: 'sumpf-weg', x: px(40), y: px(14) });
objects.push({ type: 'chest', name: 'sumpf-ost', x: px(86), y: px(14) });
objects.push({ type: 'chest', name: 'sumpf-versteck', x: px(10), y: px(62) });
objects.push({ type: 'chest', name: 'sumpf-insel', x: px(26), y: px(61) });
objects.push({ type: 'chest', name: 'sumpf-gold', x: px(61), y: px(29), props: { gold: true } });
for (const [x, y] of [[59, 27], [60, 27], [61, 27], [62, 27], [63, 27], [59, 28], [63, 28], [59, 29], [63, 29], [59, 30], [63, 30], [59, 31], [60, 31], [62, 31], [63, 31], [61, 32]]) objects.push({ type: 'vine', x: px(x), y: px(y) });

// Schilder
objects.push({ type: 'sign', x: px(44), y: px(7), props: { text: 'Nebelsümpfe\nNorden: Mondhain\nWesten: Morlas Hütte\nSüdosten: Der alte Moortempel' } });
objects.push({ type: 'sign', x: px(55), y: px(37), props: { text: 'Mondschrein\nHier kannst du dich heilen und speichern.' } });
objects.push({ type: 'sign', x: px(78), y: px(61), props: { text: 'Moortempel\nQuakmor, der König der Sümpfe, hütet hier den zweiten Mondsplitter.' } });
objects.push({ type: 'sign', x: px(57), y: px(33), props: { text: 'Warnung\nDornenranken! Nur Feuer bringt sie zum Weichen.' } });

// Gegnergruppen (stärker als im Goldhainwald)
const ZONES = [[46, 18, 'schleim', 3], [30, 16, 'natter', 2], [68, 17, 'kappa', 2], [80, 14, 'schleim', 2], [44, 40, 'schleim', 3],
  [30, 46, 'natter', 2], [20, 52, 'kappa', 2], [64, 47, 'panzer', 1], [72, 52, 'natter', 2], [56, 52, 'schleim', 3],
  [80, 40, 'kappa', 2], [86, 54, 'panzer', 1], [12, 44, 'schleim', 2], [76, 60, 'schleim', 2], [36, 60, 'panzer', 1], [22, 26, 'kappa', 1]];
for (const [x, y, kind, count] of ZONES) objects.push({ type: 'enemy', x: px(x), y: px(y), props: { kind, count, radius: 36 } });

const map = tiledMap({
  w: W, h: H,
  layers: [{ name: 'Boden', data: ground }, { name: 'Wasser', data: waterL }, { name: 'Kollision', data: coll, visible: false }],
  tilesets: [
    { firstgid: FLOOR, name: 'floor', image: '../pack/tiles/floor.png', imagewidth: 352, imageheight: 416, tilewidth: 16, tileheight: 16, tilecount: 572, columns: 22, margin: 0, spacing: 0 },
    { firstgid: WATERGID, name: 'water', image: '../pack/tiles/water.png', imagewidth: 448, imageheight: 272, tilewidth: 16, tileheight: 16, tilecount: 476, columns: 28, margin: 0, spacing: 0 },
  ],
  objects,
});
fs.writeFileSync('public/assets/maps/nebel.json', JSON.stringify(map));
console.log('nebel.json:', objects.length, 'Objekte');
