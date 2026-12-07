import Phaser from 'phaser';
import { DIR_COL } from '../config/game';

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
    sheet('merchant', 'actors/merchant.png');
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
    for (const n of ['aeltester', 'hilde', 'kind', 'jaeger', 'frau', 'bauer']) sheet(`npc-${n}`, `actors/npc-${n}.png`);
    this.load.tilemapTiledJSON('goldhain', 'maps/goldhain.json');
    this.load.tilemapTiledJSON('hoehle', 'maps/hoehle.json');
    this.load.tilemapTiledJSON('mondhain', 'maps/mondhain.json');
    this.load.audio('music-title', P + 'music/title.ogg');
    this.load.audio('music-goldhain', P + 'music/goldhain.ogg');
    for (const m of ['cave', 'fight', 'victory', 'mondhain']) this.load.audio(`music-${m}`, `${P}music/${m}.ogg`);
    for (const s of ['shoot', 'volley', 'roll', 'hit', 'hurt', 'kill', 'coin', 'heart', 'chest', 'pick', 'accept', 'text', 'gameover', 'grass', 'impact', 'impact2', 'powerup', 'fire', 'solve', 'unlock']) this.load.audio(`sfx-${s}`, `${P}sfx/${s}.ogg`);
  }

  create() {
    const a = this.anims;
    for (const key of ['nyra', 'wolf', 'kobold', 'gnoll']) {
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
    a.create({ key: 'bartmann-idle', frames: a.generateFrameNumbers('bartmann', { frames: [0, 1] }), frameRate: 1.5, repeat: -1 });
    a.create({ key: 'coin-spin', frames: a.generateFrameNumbers('coin', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    a.create({ key: 'smoke', frames: a.generateFrameNumbers('smoke', { start: 0, end: 5 }), frameRate: 16 });
    // Kleines Herz zum Aufsammeln (9x8, pixelgenau statt verkleinertem HUD-Herz)
    const HEART = ['.oo...oo.', 'orro.orro', 'orwrrrrro', 'orrrrrrro', '.orrrrro.', '..orrro..', '...oro...', '....o....'];
    const cv = this.textures.createCanvas('heart-small', 9, 8)!, ctx = cv.getContext();
    const col: Record<string, string> = { o: '#3a1020', r: '#e04050', w: '#ffd0d0' };
    HEART.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) { ctx.fillStyle = col[ch]; ctx.fillRect(x, y, 1, 1); } }));
    cv.refresh();
    this.scene.start('Title');
  }
}
