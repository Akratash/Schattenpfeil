import Phaser from 'phaser';

/** Laedt alle Dateien und legt Animationen an. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const w = this.scale.width, h = this.scale.height;
    const bar = this.add.rectangle(w / 2 - 60, h / 2, 0, 4, 0x8a7aa8).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, h / 2, 122, 8).setStrokeStyle(1, 0x4c3e6a);
    this.load.on('progress', (p: number) => (bar.width = 120 * p));

    this.load.setPath('assets/');
    this.load.spritesheet('nyra', 'sprites/nyra.png', { frameWidth: 16, frameHeight: 24 });
    this.load.image('arrow', 'sprites/arrow.png');
    this.load.image('dummy', 'sprites/dummy.png');
    this.load.image('testtiles', 'tiles/testtiles.png');
    this.load.tilemapTiledJSON('testkarte', 'maps/testkarte.json');
  }

  create() {
    const a = this.anims;
    a.create({ key: 'nyra-down', frames: a.generateFrameNumbers('nyra', { frames: [0, 1] }), frameRate: 8, repeat: -1 });
    a.create({ key: 'nyra-up', frames: a.generateFrameNumbers('nyra', { frames: [2, 3] }), frameRate: 8, repeat: -1 });
    a.create({ key: 'nyra-side', frames: a.generateFrameNumbers('nyra', { frames: [4, 5] }), frameRate: 8, repeat: -1 });
    this.scene.start('Title');
  }
}
