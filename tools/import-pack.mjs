// Uebernimmt ausgewaehlte Dateien aus dem "Ninja Adventure"-Paket (CC0, Pixel-boy & AAA)
// nach public/assets/pack/ und erzeugt Nyra als umgefaerbte Figur.
// Aufruf: node tools/import-pack.mjs "<Pfad zum entpackten Paket>"
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const SRC = process.argv[2];
if (!SRC || !fs.existsSync(SRC)) { console.error('Bitte Pfad zum entpackten Paket angeben.'); process.exit(1); }
const OUT = 'public/assets/pack';

const FILES = {
  // Kacheln
  'tiles/floor.png': 'Backgrounds/Tilesets/TilesetFloor.png',
  'tiles/nature.png': 'Backgrounds/Tilesets/TilesetNature.png',
  'tiles/water.png': 'Backgrounds/Tilesets/TilesetWater.png',
  'tiles/relief.png': 'Backgrounds/Tilesets/TilesetRelief.png',
  'tiles/house.png': 'Backgrounds/Tilesets/TilesetHouse.png',
  'tiles/dungeon.png': 'Backgrounds/Tilesets/TilesetDungeon.png',
  'tiles/element.png': 'Backgrounds/Tilesets/TilesetElement.png',
  // Gegner (Spalten: unten, oben, links, rechts; Zeilen: Bilder)
  'actors/wolf.png': 'Actor/Monster/Beast2/Beast2.png',
  'actors/kobold.png': 'Actor/Monster/Lizard/Lizard.png',
  'actors/gnoll.png': 'Actor/Character/CaveLion/SpriteSheet.png',
  'actors/gnoll-face.png': 'Actor/Character/CaveLion/Faceset.png',
  // Gegenstaende, Effekte
  'items/arrow.png': 'FX/Projectile/Arrow.png',
  'items/bow.png': 'Items/WeaponCharacter/Bow/Sprite.png',
  'items/chest.png': 'Items/Treasure/LittleTreasureChest.png',
  'items/coin.png': 'Items/Treasure/Coin2.png',
  'items/heart.png': 'Ui/Receptacle/Heart.png',
  'fx/smoke.png': 'FX/Smoke/Smoke/SpriteSheet.png',
  'fx/leaf.png': 'FX/Particle/Leaf.png',
  'fx/grass.png': 'FX/Particle/Grass.png',
  // Oberflaeche
  'ui/dialog.png': 'Ui/Dialog/DialogBox.png',
  'ui/faceset-box.png': 'Ui/Dialog/FacesetBox.png',
  'ui/font.ttf': 'Ui/Font/NormalFont.ttf',
  // Musik
  'music/title.ogg': 'Audio/Musics/38 - Intro.ogg',
  'music/goldhain.ogg': 'Audio/Musics/35 - Adventure.ogg',
  'music/fight.ogg': 'Audio/Musics/17 - Fight.ogg',
  // Soundeffekte
  'sfx/shoot.wav': 'Audio/Sounds/Whoosh & Slash/Whoosh.wav',
  'sfx/volley.wav': 'Audio/Sounds/Whoosh & Slash/Launch.wav',
  'sfx/roll.wav': 'Audio/Sounds/Whoosh & Slash/Whoosh2.wav',
  'sfx/hit.wav': 'Audio/Sounds/Hit & Impact/Hit1.wav',
  'sfx/hurt.wav': 'Audio/Sounds/Hit & Impact/Impact.wav',
  'sfx/kill.wav': 'Audio/Sounds/Hit & Impact/Hit5.wav',
  'sfx/coin.wav': 'Audio/Sounds/Bonus/Coin.wav',
  'sfx/heart.wav': 'Audio/Sounds/Magic & Skill/Heal.wav',
  'sfx/chest.wav': 'Audio/Jingles/Secret1.wav',
  'sfx/pick.wav': 'Audio/Sounds/Bonus/PowerUp1.wav',
  'sfx/accept.wav': 'Audio/Sounds/Menu/Accept.wav',
  'sfx/text.wav': 'Audio/Sounds/Menu/Menu5.wav',
  'sfx/gameover.wav': 'Audio/Jingles/GameOver.wav',
  'sfx/grass.wav': 'Audio/Sounds/Elemental/Grass.wav',
};

for (const [dst, src] of Object.entries(FILES)) {
  const from = path.join(SRC, src), to = path.join(OUT, dst);
  if (!fs.existsSync(from)) { console.error('Fehlt im Paket:', src); process.exit(1); }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

// Nyra: Figur "SorcererBlack" in Schattenpfeil-Farben (Kapuze violett, Tuch tuerkis)
const MAP = { e0394c: [0x7a, 0x5c, 0xc0], '8f3e56': [0x45, 0x32, 0x78], '4e484a': [0x2c, 0x2a, 0x44], '5f7160': [0x2a, 0xb0, 0xa4] };
function recolor(src, dst) {
  const png = PNG.sync.read(fs.readFileSync(path.join(SRC, src)));
  const d = png.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const key = [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    const m = MAP[key]; if (m) { d[i] = m[0]; d[i + 1] = m[1]; d[i + 2] = m[2]; }
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, PNG.sync.write(png));
}
recolor('Actor/Character/SorcererBlack/SpriteSheet.png', `${OUT}/actors/nyra.png`);
recolor('Actor/Character/SorcererBlack/Faceset.png', `${OUT}/actors/nyra-face.png`);
fs.copyFileSync(path.join(SRC, 'LICENSE.txt'), `${OUT}/LICENSE.txt`);
console.log('Paket importiert nach', OUT);
