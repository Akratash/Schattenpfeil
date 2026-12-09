// Glutwüste: Oberwelt von Land 4. Erzeugt public/assets/maps/wueste.json
// Süden: zurück in den Goldhainwald. Osten: Glutkrater (Glutgeist). Norden: Sonnentempel (Karuun, braucht Windpfeile).
// Mitte: Oase mit Samira, Insel-Rätsel für Windpfeile. Südwesten: Karawane von Hamid.
import fs from 'node:fs';
import { Grid, autotile, hash, tiledMap } from './lib.mjs';

const W = 100, H = 64;
const DUNE = 1, WATER = 2;
const dune = new Grid(W, H), water = new Grid(W, H), wall = new Grid(W, H), clear = new Grid(W, H);

// Helle Dünen und ein Sandweg von Süden zur Oase und weiter zum Tempel
for (let i = 0; i < 26; i++) {
  const x = Math.floor(hash(i, 1, 401) * W), y = Math.floor(hash(i, 2, 401) * H);
  dune.disc(x, y, 3 + hash(i, 3, 401) * 5, 2 + hash(i, 4, 401) * 3, DUNE);
}
dune.path([[34, 66], [36, 52], [42, 42], [50, 40]], 3, DUNE);
dune.path([[50, 28], [50, 14], [50, -2]], 3, DUNE);
dune.path([[58, 34], [74, 28], [90, 22], [102, 22]], 3, DUNE);

// Oase: Teich mit Insel (Windpfeil-Rätsel)
water.disc(50, 34, 9, 5.5, WATER);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= 46 && x <= 54 && y >= 33 && y <= 35) water.set(x, y, 0);
water.disc(20, 20, 3, 2, WATER); // kleine Wasserstelle im Westen
water.clean(WATER);
for (let i = 0; i < W * H; i++) if (water.d[i]) dune.d[i] = 0;
dune.clean(DUNE);

// Felsnische im Nordosten (Goldtruhe hinter Gitter), Ruinenring im Südosten (rissige Wand)
const isNiche = (x, y) => (x >= 72 && x <= 80 && y >= 6 && y <= 12) && (x === 72 || x === 80 || y === 6 || y === 12);
const isRuin = (x, y) => (x >= 84 && x <= 94 && y >= 48 && y <= 57) && (x === 84 || x === 94 || y === 48 || y === 57);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (isNiche(x, y) && !(x === 72 && (y === 9 || y === 10))) wall.set(x, y, 1);
  if (isRuin(x, y) && !(x === 84 && y === 52)) wall.set(x, y, 1);
}

clear.disc(34, 58, 5, 4, 1);  // Eingang Süd
clear.disc(26, 48, 7, 5, 1);  // Karawane
clear.disc(50, 6, 6, 5, 1);   // Tempeltor
clear.disc(94, 22, 5, 5, 1);  // Krater
clear.disc(62, 26, 4, 3, 1);  // Schrein
clear.disc(76, 9, 4, 3, 1);
clear.disc(89, 52, 5, 4, 1);

const isSouth = (x, y) => y > H - 6 && x >= 31 && x <= 37;
const isEast = (x, y) => x > W - 6 && y >= 19 && y <= 25;
const isNorth = (x, y) => y < 5 && x >= 47 && x <= 53;
const edgeWall = (x, y) => { const e = Math.min(x, y, W - 1 - x, H - 1 - y); return e < 2 && !isSouth(x, y) && !isEast(x, y) && !isNorth(x, y); };

const FLOOR = 1, WATERGID = 1 + 22 * 26;
const fgid = (tx, ty) => FLOOR + ty * 22 + tx;
const wgid = (tx, ty) => WATERGID + ty * 28 + tx;
const ground = [], waterL = [], coll = [];
const sandVar = [[1, 5], [2, 5], [3, 5], [4, 5]];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let t = [0, 5];
  if (dune.get(x, y)) t = autotile(dune, DUNE, x, y, 0, 0);
  else if (hash(x, y, 402) < 0.06) t = sandVar[Math.floor(hash(x, y, 403) * sandVar.length)];
  ground.push(fgid(t[0], t[1]));
  if (water.get(x, y)) { const wt = autotile(water, WATER, x, y, 0, 0); waterL.push(wgid(wt[0], wt[1])); coll.push(fgid(0, 4)); }
  else { waterL.push(0); coll.push(wall.get(x, y) || edgeWall(x, y) ? fgid(0, 4) : 0); }
}

const objects = [];
const occ = new Grid(W, H);
const deco = (kind, tx, ty, w = 1, h = 1) => { objects.push({ type: 'deco', x: tx * 16, y: ty * 16, props: { kind } }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) occ.set(tx + i, ty + j, 1); };
const near = (g, x, y, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (g.get(x + dx, y + dy)) return true; return false; };

// Felsringe sichtbar machen
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wall.get(x, y)) deco('rock', x, y);
// Klippen am Rand
for (let x = -1; x < W; x += 3) {
  if (![x, x + 1, x + 2].some((xx) => isNorth(xx, 1))) deco('klippe', x, -1, 3, 3);
  if (![x, x + 1, x + 2].some((xx) => isSouth(xx, H - 1))) deco('klippe', x, H - 2, 3, 3);
}
for (let y = 2; y < H - 2; y += 3) {
  deco('klippe', -1, y, 3, 3);
  if (![y, y + 1, y + 2].some((yy) => isEast(W - 1, yy))) deco('klippe', W - 2, y, 3, 3);
}

// Oase: Palmen rundherum
for (const [x, y] of [[39, 30], [41, 37], [58, 30], [60, 37], [46, 26], [54, 25], [44, 40], [55, 41]]) deco(hash(x, y, 7) < 0.5 ? 'palme' : 'palme2', x, y, 2, 2);
deco('palmen', 63, 33, 4, 3);
deco('palmen', 34, 33, 4, 3);
// Karawane
deco('lehmhaus', 20, 44, 3, 3); deco('lehmhaus2', 29, 43, 3, 3);
deco('topf', 24, 47); deco('topf_rot', 25, 47); deco('topf', 33, 47);
// Tempeltor im Norden: zwei Sphinxe
deco('sphinx', 45, 3, 2, 3); deco('loewe', 54, 3, 2, 3);
// Krater-Eingang: Felsen
[[92, 16], [94, 17], [92, 26], [94, 26]].forEach(([x, y]) => deco('rock_big', x, y, 2, 2));
// Ruinen im Südosten
deco('sphinx', 88, 49, 2, 3);

// Kleinkram
const SMALL = [['steppe', 0.016], ['spross', 0.006], ['rock', 0.008], ['rock_big', 0.004], ['knochen', 0.004], ['knochen2', 0.003], ['schaedel_kuh', 0.003], ['palme', 0.003]];
for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
  if (occ.get(x, y) || water.get(x, y) || near(water, x, y, 1) || near(wall, x, y, 1) || clear.get(x, y) || dune.get(x, y) && hash(x, y, 404) < 0.5) continue;
  if (x >= 72 && x <= 80 && y >= 6 && y <= 12) continue;
  if (x >= 84 && x <= 94 && y >= 48 && y <= 57) continue;
  const roll = hash(x, y, 405); let acc = 0;
  for (const [kind, p] of SMALL) {
    acc += p;
    if (roll < acc) {
      const big = kind === 'rock_big' || kind === 'palme' ? [2, 2] : [1, 1];
      let ok = true;
      for (let j = 0; j < big[1]; j++) for (let i = 0; i < big[0]; i++) if (occ.get(x + i, y + j) || water.get(x + i, y + j) || near(water, x + i, y + j, 1) || clear.get(x + i, y + j)) ok = false;
      if (ok) deco(kind, x, y, big[0], big[1]);
      break;
    }
  }
}
deco('shrine', 61, 23, 2, 2);

const px = (t) => t * 16 + 8;
objects.push({ type: 'spawn', name: 'sued', x: px(34), y: px(59) });
objects.push({ type: 'spawn', name: 'krater', x: px(94), y: px(22) });
objects.push({ type: 'spawn', name: 'tempel', x: px(50), y: px(6) });
objects.push({ type: 'spawn', name: 'schrein', x: px(62), y: px(27) });
objects.push({ type: 'exit', name: 'zum-wald', x: px(34), y: px(H - 1), props: { to: 'goldhain', spawn: 'nord', w: 96, h: 16 } });
objects.push({ type: 'exit', name: 'zum-krater', x: px(W - 1), y: px(22), props: { to: 'krater', spawn: 'eingang', w: 24, h: 96, look: 'cave' } });
objects.push({ type: 'exit', name: 'zum-tempel', x: px(50), y: px(1), props: { to: 'sonnentempel', spawn: 'eingang', w: 96, h: 24, look: 'cave', need: 'windpfeile',
  needtext: 'Sonnentempel\nEin heißer Sturm tobt vor dem Tor und weht jeden Schritt zurück. Vielleicht hilft der Wind selbst? Im Glutkrater im Osten soll etwas liegen.' } });
objects.push({ type: 'shrine', name: 'schrein', x: px(62), y: px(24) });

objects.push({ type: 'npc', name: 'samira', x: px(44), y: px(29), props: { who: 'samira' } });
objects.push({ type: 'npc', name: 'hamid', x: px(27), y: px(49), props: { who: 'hamid' } });
objects.push({ type: 'questitem', name: 'kelch1', x: px(8), y: px(8) });
objects.push({ type: 'questitem', name: 'kelch2', x: px(89), y: px(54) });
objects.push({ type: 'questitem', name: 'kelch3', x: px(6), y: px(40) });

// Windpfeil-Rätsel auf der Oaseninsel: Block von Westen auf die Platte schießen
objects.push({ type: 'block', name: 'oase-block', x: px(47), y: px(34), props: { group: 'oase-stein' } });
objects.push({ type: 'plate', name: 'oase-platte', x: px(53), y: px(34), props: { group: 'oase-stein' } });
objects.push({ type: 'sign', x: px(38), y: px(35), props: { text: 'Inschrift\nWas keine Hand erreicht, bewegt der Wind.\nDer Stein gehört auf die Platte.' } });
objects.push({ type: 'gate', name: 'nische-gitter', x: px(72), y: px(9) + 8, props: { group: 'oase-stein', h: 2 } });
objects.push({ type: 'chest', name: 'wueste-nische', x: px(77), y: px(9), props: { gold: true } });
for (const [n, y] of [['ruine-riss', 52]]) objects.push({ type: 'crack', name: n, x: px(84), y: px(y) });

// Truhen
objects.push({ type: 'chest', name: 'wueste-west', x: px(20), y: px(17) });
objects.push({ type: 'chest', name: 'wueste-nord', x: px(30), y: px(6) });
objects.push({ type: 'chest', name: 'wueste-ost', x: px(80), y: px(40) });
objects.push({ type: 'chest', name: 'wueste-ruine', x: px(91), y: px(51) });

// Schilder
objects.push({ type: 'sign', x: px(37), y: px(57), props: { text: 'Glutwüste\nSüden: Goldhainwald\nNorden: Sonnentempel\nOsten: Glutkrater' } });
objects.push({ type: 'sign', x: px(89), y: px(19), props: { text: 'Glutkrater\nHier glüht der Boden. Ein Geist aus Feuer bewacht die Tiefe.' } });
objects.push({ type: 'sign', x: px(57), y: px(6), props: { text: 'Sonnentempel\nKaruun, der Sturmtengu, hütet hier den vierten Mondsplitter.' } });

// Gegner
const ZONES = [[34, 50, 'skorpion', 3], [16, 34, 'viper', 2], [24, 22, 'skorpion', 3], [12, 10, 'flammling', 2], [36, 12, 'zyklop', 1], [64, 14, 'flammling', 2],
  [70, 46, 'skorpion', 3], [80, 30, 'viper', 2], [86, 12, 'zyklop', 1], [60, 52, 'flammling', 2], [48, 50, 'viper', 2], [12, 54, 'skorpion', 2], [90, 53, 'zyklop', 1], [74, 20, 'skorpion', 2]];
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
fs.writeFileSync('public/assets/maps/wueste.json', JSON.stringify(map));
console.log('wueste.json:', objects.length, 'Objekte');
