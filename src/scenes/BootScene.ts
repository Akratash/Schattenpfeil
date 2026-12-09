import Phaser from 'phaser';
import { DIR_COL } from '../config/game';

const NPC_SPRITES = ['aeltester', 'hilde', 'kind', 'jaeger', 'frau', 'bauer', 'morla', 'ole', 'samira', 'hamid'];

/** Laedt alle Dateien und legt Animationen an. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const w = this.scale.width, h = this.scale.height;
    const bar = this.add.rectangle(w / 2 - 60, h / 2, 0, 4, 0x7a5cc0).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, h / 2, 122, 8).setStrokeStyle(1, 0x453278);
    this.load.on('progress', (p: number) => (bar.width = 120 * p));

    this.load.setPath('assets/');
    const P = 'pack/';
    const sheet = (key: string, file: string, fw = 16, fh = 16) => this.load.spritesheet(key, P + file, { frameWidth: fw, frameHeight: fh });
    this.load.spritesheet('nyra', 'hero/nyra.png', { frameWidth: 16, frameHeight: 24 });
    this.load.spritesheet('bartmann', 'hero/bartmann.png', { frameWidth: 16, frameHeight: 24 });
    sheet('wolf', 'actors/wolf.png');
    sheet('kobold', 'actors/kobold.png');
    sheet('gnoll', 'actors/gnoll.png');

    for (const k of ['idle', 'attack', 'charge', 'jump']) sheet(`boss-${k}`, `actors/boss-${k}.png`, 60, 60);
    this.load.image('arrow', P + 'items/arrow.png');
    this.load.image('bow', P + 'items/bow.png');
    sheet('chest', 'items/chest.png');
    sheet('dungeon', 'tiles/dungeon.png');
    sheet('element', 'tiles/element.png');
    sheet('fire', 'fx/fire.png', 12, 12);
    this.load.image('key', P + 'items/key.png');
    sheet('coin', 'items/coin.png', 10, 10);
    sheet('heart', 'items/heart.png');
    sheet('smoke', 'fx/smoke.png', 32, 32);
    sheet('leaf', 'fx/leaf.png', 12, 7);
    sheet('grassfx', 'fx/grass.png', 12, 13);
    this.load.image('ui-dialog', P + 'ui/dialog.png');
    this.load.image('tiles-floor', P + 'tiles/floor.png');
    this.load.image('tiles-water', P + 'tiles/water.png');
    this.load.image('tiles-nature', P + 'tiles/nature.png');
    this.load.image('tiles-element', P + 'tiles/element.png');
    this.load.image('tiles-house', P + 'tiles/house.png');
    this.load.image('ring', P + 'items/ring.png');
    for (const n of NPC_SPRITES) this.load.spritesheet(`npc-${n}`, `hero/npc-${n}.png`, { frameWidth: 16, frameHeight: 24 });
    for (const k of ['schleim', 'natter', 'kappa', 'panzer']) sheet(k, `actors/${k}.png`);
    sheet('frog-idle', 'actors/frog-idle.png', 40, 40);
    sheet('frog-charge', 'actors/frog-charge.png', 40, 40);
    sheet('frog-jump', 'actors/frog-jump.png', 40, 40);
    sheet('frog-attack', 'actors/frog-attack.png', 40, 40);
    sheet('cat', 'actors/cat.png', 22, 17);
    for (const k of ['krabbe', 'oktopus', 'fisch', 'schaedel']) sheet(k, `actors/${k}.png`);
    for (const k of ['idle', 'walk', 'shoot', 'attack', 'dive']) sheet(`squid-${k}`, `actors/squid-${k}.png`, 76, 79);
    this.load.image('bottle', P + 'items/bottle.png');
    // Land 4
    this.load.image('tiles-desert', P + 'tiles/desert.png');
    this.load.image('kelch', P + 'items/kelch.png');
    for (const k of ['skorpion', 'viper', 'flammling', 'zyklop']) sheet(k, `actors/${k}.png`);
    for (const k of ['idle', 'hit']) sheet(`flam-${k}`, `actors/flam-${k}.png`, 50, 50);
    for (const k of ['idle', 'walk', 'attack', 'trans']) sheet(`tengu-${k}`, `actors/tengu-${k}.png`, 82, 82);
    sheet('bigchest', 'items/bigchest.png', 16, 14);
    sheet('nature16', 'tiles/nature.png');
    this.load.tilemapTiledJSON('goldhain', 'maps/goldhain.json');
    this.load.tilemapTiledJSON('hoehle', 'maps/hoehle.json');
    for (const m of ['mondhain', 'nebel', 'tempel', 'kueste', 'grotte', 'wueste', 'krater', 'sonnentempel']) this.load.tilemapTiledJSON(m, `maps/${m}.json`);
    this.load.audio('music-title', P + 'music/title.ogg');
    this.load.audio('music-goldhain', P + 'music/goldhain.ogg');
    for (const m of ['cave', 'fight', 'victory', 'mondhain', 'nebel', 'tempel', 'boss2', 'kueste', 'grotte', 'wueste', 'sonnentempel', 'boss3']) this.load.audio(`music-${m}`, `${P}music/${m}.ogg`);
    for (const s of ['shoot', 'volley', 'roll', 'hit', 'hurt', 'kill', 'coin', 'heart', 'chest', 'pick', 'accept', 'text', 'gameover', 'grass', 'impact', 'impact2', 'powerup', 'fire', 'solve', 'unlock', 'boom', 'splash', 'crystal', 'levelup', 'wave']) this.load.audio(`sfx-${s}`, `${P}sfx/${s}.ogg`);
  }

  create() {
    const a = this.anims;
    for (const key of ['nyra', 'wolf', 'kobold', 'gnoll', 'schleim', 'natter', 'kappa', 'panzer', 'krabbe', 'oktopus', 'fisch', 'schaedel', 'skorpion', 'viper', 'flammling', 'zyklop']) {
      for (const [dir, col] of Object.entries(DIR_COL)) {
        a.create({ key: `${key}-walk-${dir}`, frames: a.generateFrameNumbers(key, { frames: [col, col + 4, col + 8, col + 12] }), frameRate: key === 'wolf' ? 10 : 8, repeat: -1 });
      }
    }
    a.create({ key: 'boss-idle', frames: a.generateFrameNumbers('boss-idle', { start: 0, end: 5 }), frameRate: 8, repeat: -1 });
    a.create({ key: 'boss-charge', frames: a.generateFrameNumbers('boss-charge', { start: 0, end: 1 }), frameRate: 10, repeat: -1 });
    a.create({ key: 'boss-roar', frames: a.generateFrameNumbers('boss-charge', { frames: [0, 1, 0, 1, 0, 1] }), frameRate: 12, repeat: -1 });
    a.create({ key: 'boss-attack', frames: a.generateFrameNumbers('boss-attack', { start: 0, end: 3 }), frameRate: 10 });
    a.create({ key: 'boss-jump', frames: a.generateFrameNumbers('boss-jump', { start: 0, end: 4 }), frameRate: 7 });
    a.create({ key: 'fire', frames: a.generateFrameNumbers('fire', { start: 0, end: 7 }), frameRate: 12, repeat: -1 });
    a.create({ key: 'frog-idle', frames: a.generateFrameNumbers('frog-idle', { start: 0, end: 4 }), frameRate: 7, repeat: -1 });
    a.create({ key: 'frog-charge', frames: a.generateFrameNumbers('frog-charge', { start: 0, end: 6 }), frameRate: 12, repeat: -1 });
    a.create({ key: 'frog-roar', frames: a.generateFrameNumbers('frog-attack', { frames: [0, 1, 2, 1, 2, 1] }), frameRate: 10, repeat: -1 });
    a.create({ key: 'frog-attack', frames: a.generateFrameNumbers('frog-attack', { start: 0, end: 2 }), frameRate: 10 });
    a.create({ key: 'frog-jump', frames: a.generateFrameNumbers('frog-jump', { start: 0, end: 5 }), frameRate: 8 });
    a.create({ key: 'flam-idle', frames: a.generateFrameNumbers('flam-idle', { start: 0, end: 4 }), frameRate: 8, repeat: -1 });
    a.create({ key: 'flam-charge', frames: a.generateFrameNumbers('flam-hit', { start: 0, end: 2 }), frameRate: 12, repeat: -1 });
    a.create({ key: 'flam-roar', frames: a.generateFrameNumbers('flam-hit', { frames: [0, 1, 2, 1] }), frameRate: 10, repeat: -1 });
    a.create({ key: 'flam-attack', frames: a.generateFrameNumbers('flam-hit', { start: 0, end: 2 }), frameRate: 10 });
    a.create({ key: 'flam-jump', frames: a.generateFrameNumbers('flam-idle', { start: 0, end: 4 }), frameRate: 14, repeat: -1 });
    a.create({ key: 'tengu-idle', frames: a.generateFrameNumbers('tengu-idle', { start: 0, end: 5 }), frameRate: 8, repeat: -1 });
    a.create({ key: 'tengu-charge', frames: a.generateFrameNumbers('tengu-walk', { start: 0, end: 9 }), frameRate: 16, repeat: -1 });
    a.create({ key: 'tengu-roar', frames: a.generateFrameNumbers('tengu-attack', { frames: [0, 1, 2, 3, 2, 1] }), frameRate: 10, repeat: -1 });
    a.create({ key: 'tengu-attack', frames: a.generateFrameNumbers('tengu-attack', { frames: [1, 2, 3, 12, 13, 14] }), frameRate: 14 });
    a.create({ key: 'tengu-jump', frames: a.generateFrameNumbers('tengu-attack', { start: 4, end: 11 }), frameRate: 10 });
    a.create({ key: 'tengu-trans', frames: a.generateFrameNumbers('tengu-trans', { start: 0, end: 10 }), frameRate: 10 });
    a.create({ key: 'squid-idle', frames: a.generateFrameNumbers('squid-idle', { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    a.create({ key: 'squid-charge', frames: a.generateFrameNumbers('squid-walk', { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    a.create({ key: 'squid-roar', frames: a.generateFrameNumbers('squid-shoot', { start: 0, end: 4 }), frameRate: 10, repeat: -1 });
    a.create({ key: 'squid-attack', frames: a.generateFrameNumbers('squid-attack', { start: 0, end: 5 }), frameRate: 14 });
    a.create({ key: 'squid-jump', frames: a.generateFrameNumbers('squid-dive', { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    a.create({ key: 'cat-sleep', frames: a.generateFrameNumbers('cat', { frames: [0, 1] }), frameRate: 1.2, repeat: -1 });
    for (const n of NPC_SPRITES) a.create({ key: `npc-${n}-idle`, frames: a.generateFrameNumbers(`npc-${n}`, { frames: [0, 1] }), frameRate: 1.2 + (n.length % 3) * 0.2, repeat: -1 });
    a.create({ key: 'bartmann-idle', frames: a.generateFrameNumbers('bartmann', { frames: [0, 1] }), frameRate: 1.5, repeat: -1 });
    a.create({ key: 'coin-spin', frames: a.generateFrameNumbers('coin', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    a.create({ key: 'smoke', frames: a.generateFrameNumbers('smoke', { start: 0, end: 5 }), frameRate: 16 });
    // Kleines Herz zum Aufsammeln (9x8, pixelgenau statt verkleinertem HUD-Herz)
    const HEART = ['.oo...oo.', 'orro.orro', 'orwrrrrro', 'orrrrrrro', '.orrrrro.', '..orrro..', '...oro...', '....o....'];
    const cv = this.textures.createCanvas('heart-small', 9, 8)!, ctx = cv.getContext();
    const col: Record<string, string> = { o: '#3a1020', r: '#e04050', w: '#ffd0d0' };
    HEART.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) { ctx.fillStyle = col[ch]; ctx.fillRect(x, y, 1, 1); } }));
    cv.refresh();
    // Weicher Lichtpunkt fuer Pfeilspuren, Nebel und Explosionen
    const dot = this.textures.createCanvas('glow', 16, 16)!, dc = dot.getContext();
    const grad = dc.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,255,255,0.6)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    dc.fillStyle = grad; dc.fillRect(0, 0, 16, 16); dot.refresh();
    const px = this.textures.createCanvas('px', 2, 2)!; px.getContext().fillStyle = '#fff'; px.getContext().fillRect(0, 0, 2, 2); px.refresh();
    this.scene.start('Title');
  }
}
