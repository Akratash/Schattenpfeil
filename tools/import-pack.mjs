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
  'actors/face-merchant.png': 'Actor/Character/Inspector/Faceset.png',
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
  // Talente, Feuerpfeile, Land 2
  'icons/t-meister.png': 'Items/Resource/GemYellow.png',
  'icons/t-jagd.png': 'Items/Object/Skull.png',
  'icons/t-falke.png': 'Items/Resource/feather.png',
  'icons/t-leicht.png': 'Items/Equipment/Shoes/GetaWood.png',
  'icons/t-zaeh.png': 'Items/Potion/Heart.png',
  'icons/t-segen.png': 'Items/Symbol/Heal.png',
  'icons/t-spreng.png': 'Items/Projectile/Bomb.png',
  'icons/t-abprall.png': 'Items/Projectile/Shuriken.png',
  'icons/t-schatz.png': 'Items/Object/MoneyBag.png',
  'icons/t-sturm.png': 'Items/Symbol/Sun.png',
  'icons/feuer.png': 'Items/Object/ScrollFire.png',
  'items/bigchest.png': 'Items/Treasure/BigTreasureChest.png',
  'actors/schleim.png': 'Actor/Monster/Slime2/Slime2.png',
  'actors/natter.png': 'Actor/Monster/Snake2/Snake2.png',
  'actors/kappa.png': 'Actor/Monster/KappaGreen/SpriteSheet.png',
  'actors/panzer.png': 'Actor/Monster/Mollusc2/Mollusc2.png',
  'actors/frog-idle.png': 'Actor/Boss/GiantFrog/Idle40x40.png',
  'actors/frog-charge.png': 'Actor/Boss/GiantFrog/Charge.png',
  'actors/frog-jump.png': 'Actor/Boss/GiantFrog/Jump.png',
  'actors/frog-attack.png': 'Actor/Boss/GiantFrog/Attack.png',
  'actors/face-quakmor.png': 'Actor/Boss/GiantFrog/Faceset.png',
  'actors/cat.png': 'Actor/Animal/CatOrange/SpriteSheet.png',
  'music/nebel.ogg': 'Audio/Musics/37 - Dark Forest.ogg',
  'music/tempel.ogg': 'Audio/Musics/12 - Temple.ogg',
  'music/boss2.ogg': 'Audio/Musics/34  - Fight.ogg',
  'sfx/boom.wav': 'Audio/Sounds/Elemental/Explosion.wav',
  'sfx/splash.wav': 'Audio/Sounds/Elemental/Bubble.wav',
  'sfx/crystal.wav': 'Audio/Sounds/Bonus/Bonus.wav',
  'sfx/levelup.wav': 'Audio/Sounds/Bonus/PowerUp2.wav',
  // Land 3: Sonnenküste
  'actors/krabbe.png': 'Actor/Monster/Mollusc/Mollusc.png',
  'actors/oktopus.png': 'Actor/Monster/RedOctopus/SpriteSheet.png',
  'actors/fisch.png': 'Actor/Monster/Fish/SpriteSheet.png',
  'actors/schaedel.png': 'Actor/Monster/Skull/SpriteSheet.png',
  'actors/squid-idle.png': 'Actor/Boss/SquidRed/Idle.png',
  'actors/squid-walk.png': 'Actor/Boss/SquidRed/Walk.png',
  'actors/squid-shoot.png': 'Actor/Boss/SquidRed/Shoot.png',
  'actors/squid-attack.png': 'Actor/Boss/SquidRed/Attack.png',
  'actors/squid-dive.png': 'Actor/Boss/SquidRed/AttackLoop.png',
  'items/bottle.png': 'Items/Potion/EmptyPot.png',
  'icons/bombe.png': 'Items/Projectile/Bomb.png',
  'icons/ngplus.png': 'Items/Other/Moon.png',
  'music/kueste.ogg': 'Audio/Musics/31 - Sunny.ogg',
  'music/grotte.ogg': 'Audio/Musics/18 - Aquatic.ogg',
  'sfx/wave.wav': 'Audio/Sounds/Ambient/WaveFar.wav',

  // Mehr Talente, Land 4
  'icons/t-raub.png': 'Items/Resource/GemRed.png',
  'icons/t-fieber.png': 'Items/Equipment/Shoes/BootsLeather.png',
  'icons/t-panzer.png': 'Items/Equipment/Armor/ArmorGold.png',
  'icons/t-hand.png': 'Items/Symbol/Vision.png',
  'icons/t-dauer.png': 'Items/Object/Hourglass.png',
  'icons/t-gift.png': 'Items/Object/ScrollPlant.png',
  'icons/t-mond.png': 'Items/Other/Moon.png',
  'icons/t-atem.png': 'Items/Potion/WaterPot.png',
  'icons/t-lanze.png': 'Items/Equipment/Weapon/Kunai.png',
  'icons/t-glueck.png': 'Items/Other/Clover.png',
  'icons/wind.png': 'Items/Object/ScrollThunder.png',
  'actors/flam-idle.png': 'Actor/Boss/GiantFlam/Idle.png',
  'actors/flam-hit.png': 'Actor/Boss/GiantFlam/Hit.png',
  'actors/tengu-idle.png': 'Actor/Boss/TenguRed/Idle.png',
  'actors/tengu-walk.png': 'Actor/Boss/TenguRed/Walk.png',
  'actors/tengu-attack.png': 'Actor/Boss/TenguRed/Attack.png',
  'actors/tengu-trans.png': 'Actor/Boss/TenguRed/Trans.png',
  'music/wueste.ogg': 'Audio/Musics/30 - Ruins.ogg',
  'music/sonnentempel.ogg': 'Audio/Musics/21 - Dungeon.ogg',
  'actors/skorpion.png': 'Actor/Monster/SpiderYellow/SpriteSheet.png',
  'actors/viper.png': 'Actor/Monster/Snake3/Snake3.png',
  'actors/flammling.png': 'Actor/Monster/Flam/SpriteSheet.png',
  'actors/zyklop.png': 'Actor/Monster/Cyclope/SpriteSheet.png',
  'actors/face-karuun.png': 'Actor/Boss/TenguRed/Faceset.png',
  'actors/face-glutgeist.png': 'Actor/Boss/GiantFlam/Faceset.png',
  'tiles/desert.png': 'Backgrounds/Tilesets/TilesetDesert.png',
  'items/kelch.png': 'Items/Treasure/GoldCup.png',
  'music/boss3.ogg': 'Audio/Musics/28 - Tension.ogg',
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
