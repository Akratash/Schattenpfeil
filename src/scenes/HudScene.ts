import Phaser from 'phaser';
import { crispText } from '../systems/text';
import { PLAYER } from '../config/game';
import type { WorldScene } from './WorldScene';

/** Anzeige (Herzen, Energie) und Touch-Steuerung ueber der Welt. */
export class HudScene extends Phaser.Scene {
  private world!: WorldScene;
  private gfx!: Phaser.GameObjects.Graphics;
  private touch!: Phaser.GameObjects.Graphics;
  private stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  private shootId = -1;
  private buttons = [
    { id: 'shoot', label: 'Schuss', r: 20, dx: -34, dy: -30 },
    { id: 'roll', label: 'Rolle', r: 13, dx: -74, dy: -22 },
    { id: 'volley', label: 'Hagel', r: 13, dx: -30, dy: -70 },
  ];
  private labels: Phaser.GameObjects.Text[] = [];

  constructor() { super('Hud'); }

  create() {
    this.world = this.scene.get('World') as WorldScene;
    this.gfx = this.add.graphics();
    this.touch = this.add.graphics();
    this.input.addPointer(2);
    this.labels = this.buttons.map((b) => crispText(this, 0, 0, b.label, { fontFamily: 'monospace', fontSize: '6px', color: '#ffffffcc' }).setOrigin(0.5).setVisible(false));

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onUp(p));
    crispText(this, 6, this.scale.height - 4, 'WASD/Pfeile laufen · Leertaste schiessen · K Hagel · L Rolle', { fontFamily: 'monospace', fontSize: '7px', color: '#ffffffaa', stroke: '#000000', strokeThickness: 2 }).setOrigin(0, 1).setName('keyhint');
  }

  private btnPos(b: { dx: number; dy: number }) { return { x: this.scale.width + b.dx, y: this.scale.height + b.dy }; }

  private onDown(p: Phaser.Input.Pointer) {
    if (!p.wasTouch) return;
    const c = this.world.controls; c.usingTouch = true;
    for (const b of this.buttons) {
      const pos = this.btnPos(b);
      if (Phaser.Math.Distance.Between(p.x, p.y, pos.x, pos.y) < b.r + 6) {
        if (b.id === 'shoot') { this.shootId = p.id; c.touchShoot = true; }
        if (b.id === 'roll') c.roll = true;
        if (b.id === 'volley') c.volley = true;
        return;
      }
    }
    if (p.x < this.scale.width * 0.5 && this.stick.id < 0) this.stick = { id: p.id, ox: p.x, oy: p.y, x: p.x, y: p.y };
  }
  private onMove(p: Phaser.Input.Pointer) {
    if (p.id !== this.stick.id) return;
    this.stick.x = p.x; this.stick.y = p.y;
    const dx = p.x - this.stick.ox, dy = p.y - this.stick.oy, len = Math.hypot(dx, dy), max = 22;
    this.world.controls.touchMove.set(dx / Math.max(len, max), dy / Math.max(len, max));
    if (len < 4) this.world.controls.touchMove.set(0, 0);
  }
  private onUp(p: Phaser.Input.Pointer) {
    if (p.id === this.stick.id) { this.stick.id = -1; this.world.controls.touchMove.set(0, 0); }
    if (p.id === this.shootId) { this.shootId = -1; this.world.controls.touchShoot = false; }
  }

  update() {
    const pl = this.world.player; if (!pl) return;
    const g = this.gfx.clear();
    // Rahmen
    g.fillStyle(0x140e1e, 0.85).fillRoundedRect(4, 4, 92, 22, 3).lineStyle(1, 0xc8a24a, 1).strokeRoundedRect(4, 4, 92, 22, 3);
    // Herzen
    for (let i = 0; i < PLAYER.maxHp / 2; i++) {
      const v = Phaser.Math.Clamp(pl.hp - i * 2, 0, 2), x = 9 + i * 10, y = 8;
      this.heart(g, x, y, 0x3a1a22);
      if (v === 2) this.heart(g, x, y, 0xe0404a);
      else if (v === 1) { g.fillStyle(0xe0404a, 1).fillRect(x, y + 1, 4, 5); }
    }
    // Energie
    g.fillStyle(0x2a2040, 1).fillRect(9, 18, 82, 4);
    g.fillStyle(0x8a6ad8, 1).fillRect(9, 18, 82 * (pl.energy / PLAYER.energyMax), 4);
    g.fillStyle(0xffffff, 0.25).fillRect(9, 18, 82 * (pl.energy / PLAYER.energyMax), 1);

    // Touch-Steuerung
    const touch = this.world.controls.usingTouch;
    (this.children.getByName('keyhint') as Phaser.GameObjects.Text).setVisible(!touch);
    const t = this.touch.clear();
    this.labels.forEach((l) => l.setVisible(touch));
    if (!touch) return;
    if (this.stick.id >= 0) {
      t.fillStyle(0xffffff, 0.1).fillCircle(this.stick.ox, this.stick.oy, 22).lineStyle(1, 0xffffff, 0.3).strokeCircle(this.stick.ox, this.stick.oy, 22);
      const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, len = Math.hypot(dx, dy), k = len > 22 ? 22 / len : 1;
      t.fillStyle(0xffffff, 0.35).fillCircle(this.stick.ox + dx * k, this.stick.oy + dy * k, 9);
    }
    const colors: Record<string, number> = { shoot: 0x3a8a5a, roll: 0xb8822a, volley: 0x6a3ab8 };
    this.buttons.forEach((b, i) => {
      const pos = this.btnPos(b);
      const usable = b.id === 'roll' ? pl.energy >= PLAYER.rollCost : b.id === 'volley' ? pl.energy >= PLAYER.volleyCost : true;
      t.fillStyle(colors[b.id], usable ? 0.55 : 0.2).fillCircle(pos.x, pos.y, b.r).lineStyle(1, 0xffffff, usable ? 0.6 : 0.2).strokeCircle(pos.x, pos.y, b.r);
      this.labels[i].setPosition(pos.x, pos.y);
    });
  }

  private heart(g: Phaser.GameObjects.Graphics, x: number, y: number, c: number) {
    g.fillStyle(c, 1).fillRect(x + 1, y, 2, 1).fillRect(x + 5, y, 2, 1).fillRect(x, y + 1, 8, 2).fillRect(x + 1, y + 3, 6, 1).fillRect(x + 2, y + 4, 4, 1).fillRect(x + 3, y + 5, 2, 1);
  }
}
