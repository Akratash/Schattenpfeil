// Sonnenküste: Oberwelt von Land 3. Erzeugt public/assets/maps/kueste.json
// Osten: zurück nach Mondhain. Westen: Korallengrotte (Boss Tintakor) in den Klippen.
// Fischer Ole am Steg, Flaschenpost am Strand, Käpt'n Rotbarts Schatz hinter rissigen Wänden.
import fs from 'node:fs';
import { Grid, autotile, hash, tiledMap } from './lib.mjs';

const W = 100, H = 64;
const WATER = 2;
const water = new Grid(W, H), wall = new Grid(W, H), clear = new Grid(W, H);

// Meer im Süden mit welliger Küste, Buchten und einer Sandbank nach Osten
for (let x = 0; x < W; x++) {
  const shore = 46 + Math.round(Math.sin(x / 7) * 2 + Math.sin(x / 3.1) * 1);
  for (let y = shore; y < H; y++) water.set(x, y, WATER);
}
water.disc(22, 44, 5, 3, WATER);   // Bucht West
water.disc(74, 44, 6, 3, WATER);   // Bucht Ost
water.disc(38, 30, 4, 2.5, WATER); // Gezeitentümpel
water.disc(62, 18, 3, 2, WATER);
// Sandbank zur Perleninsel
for (let y = 44; y < 58; y++) for (let x = 81; x <= 84; x++) water.set(x, y, 0);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - 83, (y - 57) * 1.2) < 3.2) water.set(x, y, 0);
// Steg (begehbar, Holz)
const pier = (x, y) => x >= 50 && x <= 51 && y >= 44 && y <= 53;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pier(x, y)) water.set(x, y, 0);
water.clean(WATER);

// Käpt'n Rotbarts Versteck im Nordwesten: Felsring, Eingang durch rissige Wand bei (15, 7..8)
const isHideRing = (x, y) => (x >= 3 && x <= 15 && y >= 3 && y <= 12) && (x === 3 || x === 15 || y === 3 || y === 12);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isHideRing(x, y) && !(x === 15 && (y === 7 || y === 8))) wall.set(x, y, 1);
// Kleine Bucht im Osten, ebenfalls hinter einer rissigen Wand
const isCoveRing = (x, y) => (x >= 86 && x <= 95 && y >= 26 && y <= 34) && (x === 86 || x === 95 || y === 26 || y === 34);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isCoveRing(x, y) && !(x === 86 && y === 30)) wall.set(x, y, 1);

clear.disc(96, 16, 5, 4, 1);  // Eingang Ost
clear.disc(6, 24, 5, 5, 1);   // Grotte
clear.disc(50, 40, 6, 4, 1);  // Oles Hütte
clear.disc(70, 24, 5, 4, 1);  // Schrein

const isEast = (x, y) => x > W - 6 && y >= 13 && y <= 19;
const isGrotto = (x, y) => x < 5 && y >= 21 && y <= 27;
const edgeWall = (x, y) => { const e = Math.min(x, y, W - 1 - x, H - 1 - y); return e < 2 && !isEast(x, y) && !isGrotto(x, y); };

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const ground = [], waterL = [], coll = [];
const sandVar = [[0, 4], [1, 4]];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [1, 1];
  if (hash(x, y, 91) < 0.08) t = sandVar[Math.floor(hash(x, y, 92) * sandVar.length)];
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 0, 0); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(1, 1)); }
  else if (pier(x, y)) { waterL.push(wgid(x === 50 ? 4 : 5, 13)); coll.push(0); }
  else { waterL.push(0); coll.push(wall.get(x, y) || edgeWall(x, y) ? fgid(1, 1) : 0); }
}

const objects = [];
const occ = new Grid(W, H);
const deco = (kind, tx, ty, w = 1, h = 1) => { objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) occ.set(tx + i, ty + j, 1); };
const near = (g, x, y, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (g.get(x + dx, y + dy)) return true; return false; };

// Felsringe sichtbar machen
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wall.get(x, y)) deco('rock', x, y);
// Klippen am Nordrand und um die Grotte
for (let x = -1; x < W; x += 3) if (!isEast(x, 1) && !(x >= 2 && x <= 16)) deco('klippe', x, -1, 3, 3);
for (let y = 2; y < 44; y += 3) { if (!isGrotto(0, y) && !isGrotto(0, y + 1) && !isGrotto(0, y + 2) && y > 12) deco('klippe', -1, y, 3, 3); if (!isEast(W - 1, y) && !isEast(W - 1, y + 1) && !isEast(W - 1, y + 2)) deco('klippe', W - 2, y, 3, 3); }
deco('klippe', 1, 17, 3, 3); deco('klippe', 1, 28, 3, 3);

// Strandleben: Schilf, Korallen, Felsen, Treibholz
const SMALL = [['schilf', 0.012], ['koralle', 0.01], ['rock', 0.008], ['log', 0.006], ['bush', 0.006], ['koralle_gross', 0.004], ['rock_big', 0.004], ['tallgrass', 0.01]];
for (let y = 3; y < H - 2; y++) for (let x = 3; x < W - 3; x++) {
  if (occ.get(x, y) || water.get(x, y) || near(water, x, y, 1) || near(wall, x, y, 1) || clear.get(x, y) || pier(x, y)) continue;
  if (x >= 3 && x <= 15 && y >= 3 && y <= 12) continue;
  if (x >= 86 && x <= 95 && y >= 26 && y <= 34) continue;
  const roll = hash(x, y, 93); let acc = 0;
  for (const [kind, p] of SMALL) {
    acc += p;
    if (roll < acc) {
      const big = kind === 'schilf' ? [1, 3] : kind === 'koralle_gross' || kind === 'rock_big' ? [2, 2] : [1, 1];
      let ok = true;
      for (let j = 0; j < big[1]; j++) for (let i = 0; i < big[0]; i++) if (occ.get(x + i, y + j) || water.get(x + i, y + j) || near(water, x + i, y + j, 1)) ok = false;
      if (ok) deco(kind, x, y, big[0], big[1]);
      break;
    }
  }
}
deco('house_wood', 46, 36, 3, 3); // Oles Hütte
deco('shrine', 69, 21, 2, 2);

const px = (t) => t * 16 + 8;
objects.push({ type: 'spawn', name: 'ost', x: px(96), y: px(16) });
objects.push({ type: 'spawn', name: 'grotte', x: px(7), y: px(24) });
objects.push({ type: 'spawn', name: 'schrein', x: px(70), y: px(25) });
objects.push({ type: 'exit', name: 'zum-dorf', x: px(W - 1), y: px(16), props: { to: 'mondhain', spawn: 'west', w: 16, h: 96 } });
objects.push({ type: 'exit', name: 'zur-grotte', x: px(2), y: px(24), props: { to: 'grotte', spawn: 'eingang', w: 24, h: 48, look: 'cave' } });
objects.push({ type: 'shrine', name: 'schrein', x: px(70), y: px(22) });

objects.push({ type: 'npc', name: 'ole', x: px(51), y: px(41), props: { who: 'ole' } });
objects.push({ type: 'questitem', name: 'perle1', x: px(51), y: px(53) });
objects.push({ type: 'questitem', name: 'perle2', x: px(83), y: px(58) });
objects.push({ type: 'questitem', name: 'perle3', x: px(91), y: px(30) });
objects.push({ type: 'questitem', name: 'flaschenpost', x: px(30), y: px(43) });

// Truhen
objects.push({ type: 'chest', name: 'kueste-nord', x: px(60), y: px(8) });
objects.push({ type: 'chest', name: 'kueste-tuempel', x: px(42), y: px(27) });
objects.push({ type: 'chest', name: 'kueste-bucht', x: px(89), y: px(28) });
objects.push({ type: 'chest', name: 'rotbart', x: px(8), y: px(7), props: { gold: true } });
for (const [n, x, y] of [['rotbart-1', 15, 7], ['rotbart-2', 15, 8], ['bucht', 86, 30]]) objects.push({ type: 'crack', name: n, x: px(x), y: px(y) });

// Schilder
objects.push({ type: 'sign', x: px(92), y: px(13), props: { text: 'Sonnenküste\nOsten: Mondhain\nWesten: Korallengrotte\nSüden: Fischer Oles Steg' } });
objects.push({ type: 'sign', x: px(11), y: px(20), props: { text: 'Korallengrotte\nTintakor, der Riesenkrake, hütet hier den dritten Mondsplitter.\nNicht füttern!' } });
objects.push({ type: 'sign', x: px(74), y: px(25), props: { text: 'Mondschrein\nHier kannst du dich heilen und speichern.' } });

// Gegner
const ZONES = [[84, 18, 'krabbe', 3], [70, 34, 'oktopus', 2], [60, 14, 'krabbe', 2], [44, 20, 'fisch', 2], [30, 14, 'schaedel', 1], [28, 34, 'krabbe', 3],
  [16, 36, 'oktopus', 2], [38, 40, 'fisch', 2], [62, 40, 'krabbe', 2], [78, 40, 'fisch', 2], [20, 20, 'oktopus', 1], [52, 28, 'schaedel', 1], [8, 7, 'schaedel', 1]];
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
fs.writeFileSync('public/assets/maps/kueste.json', JSON.stringify(map));
console.log('kueste.json:', objects.length, 'Objekte');
