import Phaser from 'phaser';
import { crispText } from '../systems/text';
import { Save } from '../systems/Save';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const w = this.scale.width, h = this.scale.height;
    const g = this.add.graphics();
    g.fillGradientStyle(0x0b1022, 0x0b1022, 0x1a2a3a, 0x1a2a3a, 1).fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) g.fillStyle(0xffffff, Math.random() * 0.6 + 0.2).fillRect(Math.random() * w, Math.random() * h * 0.6, 1, 1);
    g.fillStyle(0xdfe6f5, 1).fillCircle(w - 46, 30, 14);
    g.fillStyle(0x10241a, 1).fillPoints(this.hills(w, h, 150, 18, 0.03), true);
    g.fillStyle(0x0a1810, 1).fillPoints(this.hills(w, h, 172, 14, 0.05), true);

    crispText(this, w / 2, 52, 'SCHATTENPFEIL', { fontFamily: 'Georgia, serif', fontSize: '28px', color: '#d8d0f0', stroke: '#1a1030', strokeThickness: 4 }).setOrigin(0.5);
    crispText(this, w / 2, 76, 'Meilenstein 0 · Fundament', { fontFamily: 'monospace', fontSize: '8px', color: '#a8a0c8' }).setOrigin(0.5);
    this.add.sprite(w / 2, 140, 'nyra', 0).setScale(2).setOrigin(0.5, 1);

    const save = Save.load();
    const label = save ? 'Weiterspielen' : 'Neues Abenteuer';
    const btn = crispText(this, w / 2, 168, `  ${label}  `, { fontFamily: 'monospace', fontSize: '10px', color: '#f0e0b0', backgroundColor: '#3a2a1a' }).setOrigin(0.5).setPadding(4).setInteractive({ useHandCursor: true });
    const hint = crispText(this, w / 2, 196, 'Tippen, Enter oder A-Taste', { fontFamily: 'monospace', fontSize: '7px', color: '#7a7498' }).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, yoyo: true, repeat: -1, duration: 800 });

    let started = false;
    const start = () => {
      if (started) return; started = true;
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => { this.scene.start('World'); this.scene.launch('Hud'); });
    };
    btn.on('pointerup', start);
    this.input.on('pointerup', start);
    this.input.keyboard?.once('keydown-ENTER', start);
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.gamepad?.once('down', start);
  }

  private hills(w: number, h: number, base: number, amp: number, freq: number) {
    const pts: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(0, h)];
    for (let x = 0; x <= w; x += 8) pts.push(new Phaser.Math.Vector2(x, base + Math.sin(x * freq) * amp + Math.sin(x * freq * 2.7) * amp * 0.4));
    pts.push(new Phaser.Math.Vector2(w, h));
    return pts;
  }
}
