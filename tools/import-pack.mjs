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
  'fx/fire.png': 'FX/Particle/Fire.png',
  'items/key.png': 'Items/Treasure/GoldKey.png',
  'sfx/fire.wav': 'Audio/Sounds/Elemental/Fire.wav',
  'sfx/solve.wav': 'Audio/Sounds/Bonus/Bonus2.wav',
  'sfx/unlock.wav': 'Audio/Sounds/Bonus/Gold1.wav',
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
  'actors/merchant.png': 'Actor/Character/Inspector/SpriteSheet.png',
  'actors/face-merchant.png': 'Actor/Character/Inspector/Faceset.png',
  'actors/merchant-face.png': 'Actor/Character/Inspector/Faceset.png',
  'icons/potion.png': 'Items/Potion/LifePot.png',
  'icons/heartpiece.png': 'Items/Potion/Heart.png',
  'icons/scroll.png': 'Items/Object/Scroll.png',
  'icons/energypot.png': 'Items/Potion/WaterPot.png',
  // Symbole fuer die Touch-Knoepfe
  'ui/btn-roll.png': 'Items/Equipment/Shoes/ShoesNinja.png',
  'ui/btn-ult.png': 'Items/Equipment/Weapon/Arrow2.png',
  // Symbole fuer Verbesserungen (Truhenwahl und Buff-Leiste)
  'icons/dmg.png': 'Items/Equipment/Weapon/Sword.png',
  'icons/rate.png': 'Items/Object/Hourglass.png',
  'icons/twin.png': 'Items/Projectile/Arrow.png',
  'icons/pierce.png': 'Items/Projectile/Kunai.png',
  'icons/crit.png': 'Items/Symbol/Vision.png',
  'icons/frost.png': 'Items/Object/ScrollIce.png',
  'icons/poison.png': 'Items/Object/ScrollPlant.png',
  'icons/vamp.png': 'Items/Resource/GemRed.png',
  'icons/speed.png': 'Items/Equipment/Shoes/BootsWinged.png',
  'icons/energy.png': 'Items/Other/Moon.png',
  'icons/volley.png': 'Items/Object/ScrollThunder.png',
  'icons/shield.png': 'Items/Equipment/Weapon/Shield.png',
  'icons/gold.png': 'Items/Other/Clover.png',
  // Musik
  'items/ring.png': 'Items/Equipment/Ring/RingPearlPurple.png',
  'music/mondhain.ogg': 'Audio/Musics/33 - Calm Village.ogg',
  'actors/npc-aeltester.png': 'Actor/Character/OldMan/SpriteSheet.png',
  'actors/face-aeltester.png': 'Actor/Character/OldMan/Faceset.png',
  'actors/npc-hilde.png': 'Actor/Character/OldWoman/SpriteSheet.png',
  'actors/face-hilde.png': 'Actor/Character/OldWoman/Faceset.png',
  'actors/npc-kind.png': 'Actor/Character/Child/SpriteSheet.png',
  'actors/face-kind.png': 'Actor/Character/Child/Faceset.png',
  'actors/npc-jaeger.png': 'Actor/Character/Hunter/SpriteSheet.png',
  'actors/face-jaeger.png': 'Actor/Character/Hunter/Faceset.png',
  'actors/npc-frau.png': 'Actor/Character/Woman/SpriteSheet.png',
  'actors/face-frau.png': 'Actor/Character/Woman/Faceset.png',
  'actors/npc-bauer.png': 'Actor/Character/Villager/SpriteSheet.png',
  'actors/face-bauer.png': 'Actor/Character/Villager/Faceset.png',
  'music/title.ogg': 'Audio/Musics/38 - Intro.ogg',
  'music/goldhain.ogg': 'Audio/Musics/35 - Adventure.ogg',
  'music/fight.ogg': 'Audio/Musics/17 - Fight.ogg',
  'music/cave.ogg': 'Audio/Musics/2 - The Cave.ogg',
  'music/victory.ogg': 'Audio/Musics/19 - Ascension.ogg',
  'actors/boss-idle.png': 'Actor/Boss/GiantRacoon/Idle.png',
  'actors/boss-attack.png': 'Actor/Boss/GiantRacoon/Attack.png',
  'actors/boss-charge.png': 'Actor/Boss/GiantRacoon/Charge.png',
  'actors/boss-jump.png': 'Actor/Boss/GiantRacoon/Jump.png',
  'sfx/impact.wav': 'Audio/Sounds/Hit & Impact/Impact.wav',
  'sfx/impact2.wav': 'Audio/Sounds/Hit & Impact/Impact3.wav',
  'sfx/powerup.wav': 'Audio/Sounds/Bonus/PowerUp1.wav',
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

// Herz-Symbol: volles Herz aus der HUD-Grafik (5. Bild, 16x16)
{
  const src = PNG.sync.read(fs.readFileSync(`${OUT}/items/heart.png`)), out = new PNG({ width: 16, height: 16 });
  PNG.bitblt(src, out, 64, 0, 16, 16, 0, 0);
  fs.writeFileSync(`${OUT}/icons/heart.png`, PNG.sync.write(out));
}
fs.copyFileSync(path.join(SRC, 'LICENSE.txt'), `${OUT}/LICENSE.txt`);
console.log('Paket importiert nach', OUT);
