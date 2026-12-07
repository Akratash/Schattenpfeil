// Moortempel: Rätselräume und Bossarena von Land 2. Erzeugt public/assets/maps/tempel.json
//
//  Raum 1 (Kristalle)  Raum 2 (zwei Blöcke)  Schatzkammer   Raum 3 (dunkel)   Vorraum     Arena (Quakmor)
//  x 0-21              x 22-43               x 44-49        x 50-71           x 72-77     x 78-109
//  Durchgänge immer bei y 10-12: Gitter, Dornenranken oder die verschlossene Tür.
import fs from 'node:fs';
import { Grid, autotile, tiledMap } from './lib.mjs';

const W = 110, H = 22;
const DARK = 1, WATER = 2;
const dark = new Grid(W, H), water = new Grid(W, H);
dark.disc(94, 11, 13, 7, DARK);         // Arena
dark.path([[0, 11], [78, 11]], 3, DARK); // Gang durch alle Räume
dark.disc(11, 11, 5, 4, DARK);
dark.disc(61, 11, 6, 5, DARK);
dark.clean(DARK);
// Moorwasser in der Arena und in Raum 2 (Deko und Hindernis)
water.disc(86, 5, 2.5, 2, WATER); water.disc(102, 17, 2.5, 2, WATER); water.disc(86, 17, 2.5, 2, WATER); water.disc(102, 5, 2.5, 2, WATER);
water.disc(26, 4, 2, 1.6, WATER);
water.clean(WATER);

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const WALLS = [21, 43, 49, 71, 77];
const isDoorRow = (y) => y >= 10 && y <= 12;
const solid = (x, y) => {
  if (x < 1 || y < 2 || x > W - 2 || y > H - 2) return !(x < 1 && isDoorRow(y));
  if (WALLS.includes(x)) return !isDoorRow(y);
  return false;
};
const ground = [], waterL = [], coll = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [11, 19];
  if (dark.get(x, y)) t = autotile(dark, DARK, x, y, 11, 14);
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 13, 6); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(11, 19)); }
  else { waterL.push(0); coll.push(solid(x, y) ? fgid(11, 19) : 0); }
}

const objects = [];
const deco = (kind, tx, ty) => objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } });
const rockAt = (x, y) => deco(((x * 7 + y * 3) % 5) < 3 ? 'rock_grey' : 'rock_big', x, y);
for (let x = -1; x < W; x += 2) { rockAt(x, 0); rockAt(x, H - 2); }
for (let y = 2; y < H - 2; y += 2) { if (y < 9 || y > 12) rockAt(-1, y); rockAt(W - 1, y); }
for (const wx of WALLS) { for (let y = 2; y < H - 2; y += 2) if (y + 1 < 10 || y > 12) rockAt(wx, y); rockAt(wx, 13); }
rockAt(-1, 13);
// Deckung in der Arena und tote Bäume als Tempelschmuck
[[90, 8], [98, 8], [90, 14], [98, 14]].forEach(([x, y]) => deco('rock_grey', x, y));
[[83, 11], [105, 11], [94, 3], [94, 18]].forEach(([x, y]) => deco('rock', x, y));
[[2, 3], [2, 17], [19, 3], [19, 17]].forEach(([x, y]) => deco('fern', x, y));

const px = (t) => t * 16 + 8;
const gate = (name, x, group) => objects.push({ type: 'gate', name, x: px(x), y: px(11), props: { group, h: 3 } });
objects.push({ type: 'spawn', name: 'eingang', x: px(2), y: px(11) });
objects.push({ type: 'exit', name: 'ausgang', x: px(0), y: px(11), props: { to: 'nebel', spawn: 'tempel', w: 16, h: 48 } });

// Raum 1: drei Kristalle innerhalb von 6 Sekunden treffen
objects.push({ type: 'sign', x: px(4), y: px(7), props: { text: 'Inschrift\nDrei Lichter, ein Atemzug.\nNur wer alle zugleich weckt, darf weiter.' } });
for (const [i, x, y] of [[1, 6, 4], [2, 17, 5], [3, 12, 18]]) objects.push({ type: 'crystal', name: `kristall-${i}`, x: px(x), y: px(y), props: { group: 'tempel-kristall', time: 6 } });
gate('gitter-1', 21, 'tempel-kristall');
objects.push({ type: 'enemy', x: px(12), y: px(8), props: { kind: 'schleim', count: 2, radius: 20 } });

// Raum 2: zwei Blöcke auf zwei Platten
objects.push({ type: 'sign', x: px(23), y: px(8), props: { text: 'Inschrift\nZwei Steine, zwei Siegel.\nDie blaue Platte ruft beide Steine zurück.' } });
objects.push({ type: 'blockreset', name: 'zurueck-2', x: px(24), y: px(17) });
objects.push({ type: 'plate', name: 'platte-a', x: px(34), y: px(4), props: { group: 'tempel-stein' } });
objects.push({ type: 'plate', name: 'platte-b', x: px(40), y: px(17), props: { group: 'tempel-stein' } });
objects.push({ type: 'block', name: 'block-a', x: px(29), y: px(7), props: { group: 'tempel-stein' } });
objects.push({ type: 'block', name: 'block-b', x: px(31), y: px(15), props: { group: 'tempel-stein' } });
[[36, 6], [37, 14]].forEach(([x, y]) => deco('rock', x, y));
gate('gitter-2', 43, 'tempel-stein');
objects.push({ type: 'enemy', x: px(33), y: px(11), props: { kind: 'natter', count: 2, radius: 30 } });

// Schatzkammer: Feuerpfeile. Weiter nur durch die Dornenranken
objects.push({ type: 'chest', name: 'truhe-feuer', x: px(46), y: px(6), props: { item: 'feuerpfeile' } });
objects.push({ type: 'sign', x: px(45), y: px(16), props: { text: 'Inschrift\nWas sich nicht schneiden lässt, das brennt.' } });
for (const y of [10, 11, 12]) objects.push({ type: 'vine', x: px(49), y: px(y) });

// Raum 3: dunkel, vier nasse Feuerschalen (nur Feuerpfeile)
objects.push({ type: 'dark', name: 'dunkel', x: 50 * 16, y: 0, props: { w: 21 * 16, h: H * 16, group: 'tempel-dunkel' } });
for (const [i, x, y] of [[1, 53, 4], [2, 68, 4], [3, 53, 17], [4, 68, 17]]) objects.push({ type: 'brazier', name: `schale-${i}`, x: px(x), y: px(y), props: { group: 'tempel-dunkel', fire: true } });
gate('gitter-3', 71, 'tempel-dunkel');
objects.push({ type: 'enemy', x: px(60), y: px(8), props: { kind: 'natter', count: 1, radius: 20 } });
objects.push({ type: 'enemy', x: px(62), y: px(15), props: { kind: 'kappa', count: 2, radius: 20 } });
objects.push({ type: 'enemy', x: px(66), y: px(11), props: { kind: 'schleim', count: 2, radius: 20 } });

// Vorraum: Schlüssel, verschlossene Tür
objects.push({ type: 'chest', name: 'truhe-schluessel-2', x: px(74), y: px(5), props: { key: 'quakmor' } });
objects.push({ type: 'lock', name: 'tuer-quakmor', x: px(77), y: px(11), props: { key: 'quakmor', h: 3 } });
objects.push({ type: 'enemy', x: px(74), y: px(16), props: { kind: 'panzer', count: 1, radius: 8 } });

// Arena
objects.push({ type: 'arenagate', name: 'arena-gitter-2', x: px(78), y: px(11), props: { h: 3 } });
objects.push({ type: 'boss', name: 'quakmor', x: px(96), y: px(11) });

const map = tiledMap({
  w: W, h: H,
  layers: [{ name: 'Boden', data: ground }, { name: 'Wasser', data: waterL }, { name: 'Kollision', data: coll, visible: false }],
  tilesets: [
    { firstgid: FLOOR, name: 'floor', image: '../pack/tiles/floor.png', imagewidth: 352, imageheight: 416, tilewidth: 16, tileheight: 16, tilecount: 572, columns: 22, margin: 0, spacing: 0 },
    { firstgid: WATERGID, name: 'water', image: '../pack/tiles/water.png', imagewidth: 448, imageheight: 272, tilewidth: 16, tileheight: 16, tilecount: 476, columns: 28, margin: 0, spacing: 0 },
  ],
  objects,
});
fs.writeFileSync('public/assets/maps/tempel.json', JSON.stringify(map));
console.log('tempel.json:', objects.length, 'Objekte');
