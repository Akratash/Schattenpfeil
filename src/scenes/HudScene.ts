import Phaser from 'phaser';
import { PLAYER, ULTIMATE, levelFromXp } from '../config/game';
import { UPGRADES, TALENTS, type Upgrade } from '../config/upgrades';
import { State } from '../systems/State';
import { Audio } from '../systems/Audio';
import { crispText } from '../systems/text';
import { currentGoal } from '../config/quests';
import { UI } from '../ui/Overlay';
import type { WorldScene } from './WorldScene';

const FONT = 'Pixel, monospace';

/**
 * Anzeige ueber der Welt: Herzen, Gold, Energie, Erfahrung (Pixelgrafik im Spielbild)
 * und Touch-Steuerung. Texte (Dialoge, Truhen, Banner, Buffs) liegen als HTML darueber (ui/Overlay).
 */
export class HudScene extends Phaser.Scene {
  private world!: WorldScene;
  private hearts: Phaser.GameObjects.Image[] = [];
  private goldText!: Phaser.GameObjects.Text;
  private bars!: Phaser.GameObjects.Graphics;
  private touch!: Phaser.GameObjects.Graphics;
  private stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  private shootId = -1;
  private ultId = -1;
  private ultAim = { x: 0, y: 0, ox: 0, oy: 0 };
  private buttons = [
    { id: 'shoot', label: 'Schuss', r: 20, dx: -34, dy: -30 },
    { id: 'roll', label: 'Rolle', r: 13, dx: -74, dy: -22 },
    { id: 'volley', label: 'Hagel', r: 13, dx: -30, dy: -70 },
    { id: 'ult', label: 'Ulti', r: 13, dx: -70, dy: -62 },
  ];
  private keyHintUntil = 0;
  private buffKey = '';

  constructor() { super('Hud'); }

  get blocking() { return UI.blocking; }

  create() {
    this.world = this.scene.get('World') as WorldScene;
    this.input.addPointer(2);
    this.hearts = [];
    this.bars = this.add.graphics();
    const coin = this.add.sprite(7, 26, 'coin', 0).setOrigin(0, 0.5);
    coin.play('coin-spin');
    this.goldText = crispText(this, 20, 26, '0', { fontFamily: FONT, fontSize: '8px', color: '#ffe9a0', stroke: '#2a1a10', strokeThickness: 2 }).setOrigin(0, 0.5);
    this.touch = this.add.graphics();
    this.keyHintUntil = this.time.now + 12000;
    this.buffKey = '';
    UI.reset(); UI.setHud(true);
    UI.onType = () => Audio.sfx(this, 'sfx-text', 0.12);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => { if (!over.length) this.onDown(p); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.keyboard?.on('keydown-ENTER', () => this.advance());
    this.input.keyboard?.on('keydown-E', () => this.advance());
    this.events.once('shutdown', () => { UI.setHud(false); UI.setTouch(null); });
  }

  // ---------- Anzeige ----------
  update() {
    const pl = this.world.player; if (!pl?.active) return;
    const n = Math.ceil(State.stats.maxHp / 4);
    while (this.hearts.length < n) this.hearts.push(this.add.image(4 + this.hearts.length * 15, 3, 'heart', 4).setOrigin(0, 0));
    this.hearts.forEach((h, i) => { h.setVisible(i < n); h.setFrame(Phaser.Math.Clamp(State.hp - i * 4, 0, 4)); });
    this.goldText.setText(String(State.gold));

    // Energie (violett) und Erfahrung (blau)
    const g = this.bars.clear(), w = 52, x = 6, y = 34, e = pl.energy / PLAYER.energyMax;
    g.fillStyle(0x1a1228, 0.9).fillRect(x - 1, y - 1, w + 2, 5);
    g.fillStyle(0x7a5cc0, 1).fillRect(x, y, Math.round(w * e), 3);
    g.fillStyle(0xffffff, 0.35).fillRect(x, y, Math.round(w * e), 1);
    const lv = levelFromXp(State.xp);
    g.fillStyle(0x1a1228, 0.9).fillRect(x - 1, y + 5, w + 2, 3);
    g.fillStyle(0x5ab0e8, 1).fillRect(x, y + 6, Math.round(w * lv.into / lv.need), 1);
    if (State.stats.shield) g.fillStyle(pl.shieldReady ? 0x9ad8ff : 0x34506a, 1).fillCircle(x + w + 6, y + 1, 2.5);

    // Stufe, Ulti-Bereitschaft, Buffs (HTML)
    const ultTxt = lv.level >= ULTIMATE.level ? (pl.ultCooldown > 0 ? ` · Ulti ${Math.ceil(pl.ultCooldown)} s` : ' · Ulti bereit') : '';
    UI.setLevel(lv.level, (State.ngp ? ` · NG+${State.ngp}` : '') + ultTxt);
    UI.setGoal(currentGoal());
    const key = State.ups.join(',') + '|' + State.talents.join(',') + (State.stats.fire ? 'f' : '') + (State.stats.bomb ? 'b' : '') + (State.has('windpfeile') ? 'w' : '');
    if (key !== this.buffKey) {
      this.buffKey = key;
      const all = [...UPGRADES, ...TALENTS], have = [...State.ups, ...State.talents];
      const list = all.filter((u) => have.includes(u.id)).map((u) => ({ id: u.id, name: u.name, level: have.filter((x2) => x2 === u.id).length }));
      if (State.stats.bomb) list.unshift({ id: 'bombe', name: 'Bombenpfeile', level: 1 });
      if (State.has('windpfeile')) list.unshift({ id: 'wind', name: 'Windpfeile', level: 1 });
      if (State.stats.fire) list.unshift({ id: 'feuer', name: 'Feuerpfeile', level: 1 });
      UI.setBuffs(list);
    }

    const touch = this.world.controls.usingTouch;
    UI.setKeys('WASD laufen · Leertaste schießen · K Hagel · L Rolle · U Ulti', !touch && !this.blocking && this.time.now < this.keyHintUntil);
    const t = this.touch.clear();
    if (!touch || this.blocking) { UI.setTouch(null); return; }
    const c = this.world.controls;
    const ICON: Record<string, [string, number, number?]> = {
      shoot: ['assets/pack/items/bow.png', 8, -45], roll: ['assets/pack/ui/btn-roll.png', 12], volley: ['assets/pack/icons/volley.png', 11], ult: ['assets/pack/ui/btn-ult.png', 13],
    };
    const view = this.buttons.filter((b) => b.id !== 'ult' || lv.level >= ULTIMATE.level).map((b) => {
      const pos = this.btnPos(b), [icon, iconH, rotate] = ICON[b.id];
      const usable = b.id === 'roll' ? pl.energy >= PLAYER.rollCost * State.stats.rollCost : b.id === 'volley' ? pl.energy >= PLAYER.volleyCost * State.stats.volleyCost : b.id === 'ult' ? pl.ultCooldown <= 0 : true;
      const down = (b.id === 'shoot' && c.touchShoot) || (b.id === 'ult' && this.ultId >= 0);
      return { id: b.id, label: b.label, icon, iconH, rotate, x: Math.round(pos.x), y: Math.round(pos.y), r: b.r, usable, down, cooldown: b.id === 'ult' && pl.ultCooldown > 0 ? Math.ceil(pl.ultCooldown) : 0 };
    });
    let stick = null;
    if (this.stick.id >= 0) {
      const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, len = Math.hypot(dx, dy), k = len > 22 ? 22 / len : 1;
      stick = { ox: Math.round(this.stick.ox), oy: Math.round(this.stick.oy), kx: Math.round(this.stick.ox + dx * k), ky: Math.round(this.stick.oy + dy * k) };
    }
    UI.setTouch({ buttons: view, stick });
    // Ulti zielen: Linie vom Knopf in Zugrichtung
    if (this.ultId >= 0) {
      const dx = this.ultAim.x - this.ultAim.ox, dy = this.ultAim.y - this.ultAim.oy;
      if (Math.hypot(dx, dy) > 6) {
        const a = Math.atan2(dy, dx), cx = this.world.player.x - this.world.cameras.main.scrollX, cy = this.world.player.y - 10 - this.world.cameras.main.scrollY;
        t.lineStyle(3, 0xff6050, 0.5).lineBetween(cx, cy, cx + Math.cos(a) * 400, cy + Math.sin(a) * 400);
      }
    }
  }

  // ---------- Texte (HTML) ----------
  dialog(text: string, onClose?: () => void, face?: string) { this.releaseTouch(); UI.setTouch(null); UI.dialog(text, onClose, face); }
  advance() { UI.advance(); }
  banner(title: string, sub: string) { UI.banner(title, sub); }
  toast(text: string) { UI.toast(text); }
  choose(title: string, choices: Upgrade[], onPick: (id: string) => void, talent = false) {
    if (!choices.length) return;
    this.releaseTouch();
    UI.setTouch(null);
    const have = talent ? State.talents : State.ups;
    UI.choose(title, talent ? 'Wähle ein Talent (bleibt für immer)' : 'Wähle eine Verbesserung', choices.map((u) => ({ id: u.id, name: u.name, desc: u.desc, level: have.filter((x) => x === u.id).length, max: u.max })), onPick);
  }
  shop(...args: Parameters<typeof UI.shop>) { this.releaseTouch(); UI.setTouch(null); UI.shop(...args); }
  gameOver(then: () => void) { this.releaseTouch(); UI.gameOver(then); }

  private releaseTouch() {
    const c = this.world.controls;
    c.touchMove.set(0, 0); c.touchShoot = false; this.stick.id = -1; this.shootId = -1; this.ultId = -1;
  }

  // ---------- Touch ----------
  private btnPos(b: { dx: number; dy: number }) { return { x: this.scale.width + b.dx, y: this.scale.height + b.dy }; }

  private onDown(p: Phaser.Input.Pointer) {
    const c = this.world.controls;
    if (p.wasTouch) c.usingTouch = true;
    if (this.blocking) { UI.advance(); return; }
    if (!p.wasTouch) return;
    for (const b of this.buttons) {
      if (b.id === 'ult' && State.level < ULTIMATE.level) continue;
      const pos = this.btnPos(b);
      if (Phaser.Math.Distance.Between(p.x, p.y, pos.x, pos.y) < b.r + 6) {
        if (b.id === 'shoot') { this.shootId = p.id; c.touchShoot = true; }
        if (b.id === 'roll') c.roll = true;
        if (b.id === 'volley') c.volley = true;
        if (b.id === 'ult') { this.ultId = p.id; this.ultAim = { x: p.x, y: p.y, ox: p.x, oy: p.y }; }
        return;
      }
    }
    if (p.x < this.scale.width * 0.5 && this.stick.id < 0) this.stick = { id: p.id, ox: p.x, oy: p.y, x: p.x, y: p.y };
  }
  private onMove(p: Phaser.Input.Pointer) {
    if (p.id === this.ultId) { this.ultAim.x = p.x; this.ultAim.y = p.y; return; }
    if (p.id !== this.stick.id) return;
    this.stick.x = p.x; this.stick.y = p.y;
    const dx = p.x - this.stick.ox, dy = p.y - this.stick.oy, len = Math.hypot(dx, dy), max = 22;
    this.world.controls.touchMove.set(dx / Math.max(len, max), dy / Math.max(len, max));
    if (len < 4) this.world.controls.touchMove.set(0, 0);
  }
  private onUp(p: Phaser.Input.Pointer) {
    if (p.id === this.stick.id) { this.stick.id = -1; this.world.controls.touchMove.set(0, 0); }
    if (p.id === this.shootId) { this.shootId = -1; this.world.controls.touchShoot = false; }
    if (p.id === this.ultId) {
      this.ultId = -1;
      const dx = this.ultAim.x - this.ultAim.ox, dy = this.ultAim.y - this.ultAim.oy;
      // Gezogen: in Zugrichtung. Nur angetippt: automatisch auf das naechste Ziel.
      this.world.controls.ultAngle = Math.hypot(dx, dy) > 6 ? Math.atan2(dy, dx) : null;
      this.world.controls.ult = true;
    }
  }
}
