import Phaser from 'phaser';
import { PLAYER } from '../config/game';
import type { Upgrade } from '../config/upgrades';
import { State } from '../systems/State';
import { Audio } from '../systems/Audio';
import { crispText } from '../systems/text';
import type { WorldScene } from './WorldScene';

const FONT = 'Pixel, monospace';

/** Anzeige (Herzen, Gold, Energie), Dialoge, Auswahlkarten und Touch-Steuerung ueber der Welt. */
export class HudScene extends Phaser.Scene {
  private world!: WorldScene;
  private hearts: Phaser.GameObjects.Image[] = [];
  private goldText!: Phaser.GameObjects.Text;
  private energy!: Phaser.GameObjects.Graphics;
  private touch!: Phaser.GameObjects.Graphics;
  private stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  private shootId = -1;
  private buttons = [
    { id: 'shoot', label: 'Schuss', r: 20, dx: -34, dy: -30 },
    { id: 'roll', label: 'Rolle', r: 13, dx: -74, dy: -22 },
    { id: 'volley', label: 'Hagel', r: 13, dx: -30, dy: -70 },
  ];
  private labels: Phaser.GameObjects.Text[] = [];
  private keyHint!: Phaser.GameObjects.Text;

  // Dialog
  private dlg?: Phaser.GameObjects.Container;
  private dlgText?: Phaser.GameObjects.Text;
  private dlgFull = '';
  private dlgShown = 0;
  private dlgOpenedAt = 0;
  private overlay?: Phaser.GameObjects.Container;
  private overlayAdvance?: () => void;

  constructor() { super('Hud'); }

  get blocking() { return !!this.dlg || !!this.overlay; }

  create() {
    this.world = this.scene.get('World') as WorldScene;
    this.input.addPointer(2);
    // Herzen
    this.energy = this.add.graphics();
    const coin = this.add.sprite(8, 26, 'coin', 0).setOrigin(0, 0.5);
    coin.play('coin-spin');
    this.goldText = crispText(this, 20, 26, '0', { fontFamily: FONT, fontSize: '8px', color: '#ffe9a0', stroke: '#2a1a10', strokeThickness: 2 }).setOrigin(0, 0.5);
    this.touch = this.add.graphics();
    this.labels = this.buttons.map((b) => crispText(this, 0, 0, b.label, { fontFamily: FONT, fontSize: '8px', color: '#ffffffdd' }).setOrigin(0.5).setVisible(false));
    this.keyHint = crispText(this, 6, this.scale.height - 4, 'WASD laufen  Leertaste schießen  K Hagel  L Rolle  M Ton', { fontFamily: FONT, fontSize: '8px', color: '#ffffffcc', stroke: '#000000', strokeThickness: 2 }).setOrigin(0, 1);
    this.time.delayedCall(12000, () => this.tweens.add({ targets: this.keyHint, alpha: 0, duration: 800 }));

    const mute = Audio.addMuteButton(this);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => { if (!over.includes(mute)) this.onDown(p); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.input.keyboard?.on('keydown-E', () => this.advance());
  }

  // ---------- Anzeige ----------
  update() {
    const pl = this.world.player; if (!pl?.active) return;
    const n = Math.ceil(State.stats.maxHp / 4);
    while (this.hearts.length < n) this.hearts.push(this.add.image(6 + this.hearts.length * 13, 6, 'heart', 4).setOrigin(0, 0).setScale(0.75));
    this.hearts.forEach((h, i) => { h.setVisible(i < n); h.setFrame(Phaser.Math.Clamp(State.hp - i * 4, 0, 4)); });
    this.goldText.setText(String(State.gold));
    const g = this.energy.clear(), w = 52, x = 6, y = 34, e = pl.energy / PLAYER.energyMax;
    g.fillStyle(0x1a1228, 0.9).fillRect(x - 1, y - 1, w + 2, 5);
    g.fillStyle(0x7a5cc0, 1).fillRect(x, y, w * e, 3);
    g.fillStyle(0xffffff, 0.35).fillRect(x, y, w * e, 1);
    if (State.stats.shield) g.fillStyle(pl.shieldReady ? 0x9ad8ff : 0x34506a, 1).fillCircle(x + w + 6, y + 1, 2.5);

    const touch = this.world.controls.usingTouch;
    this.keyHint.setVisible(!touch && !this.blocking);
    const t = this.touch.clear();
    this.labels.forEach((l) => l.setVisible(touch && !this.blocking));
    if (!touch || this.blocking) return;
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

  // ---------- Dialog ----------
  dialog(text: string) {
    this.closeDialog();
    const W = this.scale.width, H = this.scale.height;
    const box = this.add.image(0, 0, 'ui-dialog').setOrigin(0.5, 1);
    const t = crispText(this, -140, -44, '', { fontFamily: FONT, fontSize: '8px', color: '#3a2a22', lineSpacing: 3, wordWrap: { width: 280 } }).setOrigin(0, 0);
    const more = crispText(this, 138, -8, 'v', { fontFamily: FONT, fontSize: '8px', color: '#a0603a' }).setOrigin(1, 1);
    this.tweens.add({ targets: more, y: -6, yoyo: true, repeat: -1, duration: 400 });
    this.dlg = this.add.container(W / 2, H - 6, [box, t, more]).setDepth(1000).setAlpha(0);
    this.tweens.add({ targets: this.dlg, alpha: 1, duration: 120 });
    this.dlgText = t; this.dlgFull = text; this.dlgShown = 0; this.dlgOpenedAt = this.time.now;
    this.time.addEvent({ delay: 22, repeat: text.length, callback: () => {
      if (!this.dlgText || this.dlgShown >= this.dlgFull.length) return;
      this.dlgShown++; this.dlgText.setText(this.dlgFull.slice(0, this.dlgShown));
      if (this.dlgShown % 3 === 0) Audio.sfx(this, 'sfx-text', 0.12);
    } });
  }

  private closeDialog() { this.dlg?.destroy(); this.dlg = undefined; this.dlgText = undefined; }

  /** Weiter-Taste: Text sofort ganz zeigen bzw. schliessen. */
  advance() {
    if (this.overlayAdvance) { this.overlayAdvance(); return; }
    if (!this.dlg || this.time.now - this.dlgOpenedAt < 250) return;
    if (this.dlgShown < this.dlgFull.length) { this.dlgShown = this.dlgFull.length; this.dlgText?.setText(this.dlgFull); return; }
    this.closeDialog();
  }

  banner(title: string, sub: string) {
    const W = this.scale.width;
    const a = crispText(this, W / 2, 62, title, { fontFamily: FONT, fontSize: '16px', color: '#ffe9a0', stroke: '#2a1a10', strokeThickness: 4 }).setOrigin(0.5).setAlpha(0);
    const b = crispText(this, W / 2, 80, sub, { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#2a1a10', strokeThickness: 2 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: [a, b], alpha: 1, duration: 500, delay: 300, hold: 2200, yoyo: true, onComplete: () => { a.destroy(); b.destroy(); } });
  }

  // ---------- Auswahlkarten ----------
  choose(title: string, choices: Upgrade[], onPick: (id: string) => void) {
    if (!choices.length) return;
    const W = this.scale.width, H = this.scale.height;
    const items: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, W, H, 0x0a0614, 0.72).setOrigin(0)];
    items.push(crispText(this, W / 2, 30, title, { fontFamily: FONT, fontSize: '8px', color: '#ffe9a0', stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5));
    const cw = 104, ch = 112, gap = 12, x0 = W / 2 - (choices.length * cw + (choices.length - 1) * gap) / 2;
    let sel = 0;
    const cards: Phaser.GameObjects.Rectangle[] = [];
    const pick = (i: number) => { this.overlay?.destroy(); this.overlay = undefined; this.overlayAdvance = undefined; onPick(choices[i].id); this.input.keyboard?.off('keydown', keyHandler); };
    choices.forEach((u, i) => {
      const x = x0 + i * (cw + gap);
      const card = this.add.rectangle(x, 50, cw, ch, 0x2a1e3a).setOrigin(0).setStrokeStyle(2, 0xc8a24a).setInteractive({ useHandCursor: true });
      card.on('pointerup', () => pick(i));
      card.on('pointerover', () => { sel = i; hl(); });
      cards.push(card);
      items.push(card,
        crispText(this, x + cw / 2, 66, `${i + 1}`, { fontFamily: FONT, fontSize: '8px', color: '#8a7aa8' }).setOrigin(0.5),
        crispText(this, x + cw / 2, 86, u.name, { fontFamily: FONT, fontSize: '8px', color: '#ffffff', align: 'center', wordWrap: { width: cw - 12 } }).setOrigin(0.5),
        crispText(this, x + cw / 2, 124, u.desc, { fontFamily: FONT, fontSize: '8px', color: '#c8c0e0', align: 'center', lineSpacing: 2, wordWrap: { width: cw - 14 } }).setOrigin(0.5),
        crispText(this, x + cw / 2, 152, `${State.ups.filter((x2) => x2 === u.id).length}/${u.max}`, { fontFamily: FONT, fontSize: '8px', color: '#8a7aa8' }).setOrigin(0.5));
    });
    const hl = () => cards.forEach((c, i) => c.setStrokeStyle(2, i === sel ? 0xffe070 : 0x6a5a3a).setFillStyle(i === sel ? 0x3a2a52 : 0x2a1e3a));
    hl();
    items.push(crispText(this, W / 2, H - 22, 'Antippen oder 1 / 2 / 3', { fontFamily: FONT, fontSize: '8px', color: '#8a7aa8' }).setOrigin(0.5));
    const keyHandler = (e: KeyboardEvent) => {
      if (['1', '2', '3'].includes(e.key)) pick(+e.key - 1);
      if (e.key === 'ArrowLeft' || e.key === 'a') { sel = (sel + choices.length - 1) % choices.length; hl(); }
      if (e.key === 'ArrowRight' || e.key === 'd') { sel = (sel + 1) % choices.length; hl(); }
    };
    this.input.keyboard?.on('keydown', keyHandler);
    this.overlay = this.add.container(0, 0, items).setDepth(2000);
    const opened = this.time.now;
    this.overlayAdvance = () => { if (this.time.now - opened > 400) pick(sel); };
    this.world.controls.touchMove.set(0, 0); this.world.controls.touchShoot = false; this.stick.id = -1;
  }

  // ---------- Niederlage ----------
  gameOver(then: () => void) {
    const W = this.scale.width, H = this.scale.height;
    const bg = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0);
    const t = crispText(this, W / 2, H / 2 - 8, 'Nyra ist gefallen', { fontFamily: FONT, fontSize: '16px', color: '#e0606a', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5).setAlpha(0);
    const s = crispText(this, W / 2, H / 2 + 12, 'Die Hälfte des Goldes ist verloren.', { fontFamily: FONT, fontSize: '8px', color: '#c8c0e0' }).setOrigin(0.5).setAlpha(0);
    this.overlay = this.add.container(0, 0, [bg, t, s]).setDepth(3000);
    this.tweens.add({ targets: bg, fillAlpha: 0.85, duration: 900 });
    this.tweens.add({ targets: [t, s], alpha: 1, duration: 600, delay: 600 });
    this.time.delayedCall(2600, () => { this.overlay?.destroy(); this.overlay = undefined; then(); });
  }

  // ---------- Touch ----------
  private btnPos(b: { dx: number; dy: number }) { return { x: this.scale.width + b.dx, y: this.scale.height + b.dy }; }

  private onDown(p: Phaser.Input.Pointer) {
    const c = this.world.controls;
    if (p.wasTouch) c.usingTouch = true;
    if (this.dlg) { this.advance(); return; }
    if (this.overlay || !p.wasTouch) return;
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
}
