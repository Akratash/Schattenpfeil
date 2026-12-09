import Phaser from 'phaser';
import { DIR_COL, dirFromVec } from '../config/game';
import { ngDef, type EnemyDef } from '../config/enemies';

type Mode = 'idle' | 'wander' | 'chase' | 'windup' | 'charge' | 'recover';

/** Gegner mit einfacher KI: herumlaufen, verfolgen, Fernkampf oder Ansturm. */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  hp: number;
  dead = false;
  slowT = 0;
  poisonT = 0;
  poisonDps = 0;
  private mode: Mode = 'idle';
  private modeT = 0;
  private home: Phaser.Math.Vector2;
  private wanderTo = new Phaser.Math.Vector2();
  private knock = new Phaser.Math.Vector2();
  private chargeDir = new Phaser.Math.Vector2();
  private shotT = 1 + Math.random() * 2;
  protected poisonTick = 0;
  protected shadow: Phaser.GameObjects.Ellipse;

  /** Wird von der Welt gesetzt. */
  throwAt: (e: Enemy, tx: number, ty: number) => void = () => {};

  constructor(scene: Phaser.Scene, x: number, y: number, public kind: string, public def: EnemyDef) {
    super(scene, x, y, def.sprite, 0);
    this.def = def = ngDef(kind, def);
    this.hp = def.hp;
    this.home = new Phaser.Math.Vector2(x, y);
    this.shadow = scene.add.ellipse(x, y, 11, 4, 0x000000, 0.28);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    (this.body as Phaser.Physics.Arcade.Body).setSize(10, 7).setOffset(3, 9);
    this.modeT = Math.random() * 2;
  }

  tick(dt: number, px: number, py: number) {
    if (this.dead || !this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const d = this.def;
    this.slowT -= dt; this.modeT -= dt; this.shotT -= dt;
    if (this.poisonT > 0) {
      this.poisonT -= dt; this.poisonTick -= dt;
      if (this.poisonTick <= 0) { this.poisonTick = 1; this.onPoison?.(this, this.poisonDps); }
      // Gift oder Feuer kann den Gegner hier toeten (und zerstoeren): dann nichts mehr tun
      if (this.dead || !this.active) return;
    }
    const slow = this.slowT > 0 ? 0.5 : 1;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, px, py);
    const toP = new Phaser.Math.Vector2(px - this.x, py - this.y).normalize();
    let vx = 0, vy = 0;

    if (this.knock.lengthSq() > 4) {
      body.setVelocity(this.knock.x, this.knock.y);
      this.knock.scale(Math.pow(0.002, dt));
      this.face(-this.knock.x, -this.knock.y, false);
      this.syncParts();
      return;
    }

    switch (this.mode) {
      case 'idle':
      case 'wander':
        if (dist < d.aggro) { this.mode = 'chase'; break; }
        if (this.modeT <= 0) {
          if (this.mode === 'idle') { this.mode = 'wander'; this.modeT = 1 + Math.random() * 1.5; this.wanderTo.set(this.home.x + Phaser.Math.Between(-40, 40), this.home.y + Phaser.Math.Between(-30, 30)); }
          else { this.mode = 'idle'; this.modeT = 1 + Math.random() * 2; }
        }
        if (this.mode === 'wander') {
          const w = new Phaser.Math.Vector2(this.wanderTo.x - this.x, this.wanderTo.y - this.y);
          if (w.length() > 3) { w.normalize().scale(d.speed * 0.45); vx = w.x; vy = w.y; }
        }
        break;
      case 'chase':
        if (dist > d.aggro * 1.8) { this.mode = 'idle'; this.home.set(this.x, this.y); break; }
        if (d.behavior === 'ranged') {
          const want = dist < 60 ? -1 : dist > 100 ? 1 : 0;
          vx = toP.x * d.speed * want; vy = toP.y * d.speed * want;
          if (this.shotT <= 0 && dist < 170) { this.shotT = 2.2 + Math.random(); this.throwAt(this, px, py - 6); }
        } else if (d.behavior === 'charger' && dist < 90 && this.modeT <= 0) {
          this.mode = 'windup'; this.modeT = 0.55; this.chargeDir.copy(toP);
          this.setTint(0xffa0a0);
        } else { vx = toP.x * d.speed; vy = toP.y * d.speed; }
        this.face(toP.x, toP.y, true);
        break;
      case 'windup':
        this.x += Math.sin(this.modeT * 60) * 0.4;
        if (this.modeT <= 0) { this.mode = 'charge'; this.modeT = 0.45; this.clearTint(); }
        break;
      case 'charge':
        vx = this.chargeDir.x * 170; vy = this.chargeDir.y * 170;
        this.face(vx, vy, true);
        if (this.modeT <= 0) { this.mode = 'recover'; this.modeT = 0.8; }
        break;
      case 'recover':
        if (this.modeT <= 0) { this.mode = 'chase'; this.modeT = 1.2; }
        break;
    }
    body.setVelocity(vx * slow, vy * slow);
    if (this.mode === 'idle' || this.mode === 'recover' || this.mode === 'windup') this.anims.stop();
    else if (vx || vy) this.face(vx, vy, true);
    this.setTint(this.slowT > 0 && this.mode !== 'windup' ? 0xa8d8ff : this.poisonT > 0 && this.mode !== 'windup' ? 0xb8ff90 : this.mode === 'windup' ? 0xffa0a0 : 0xffffff);
    this.syncParts();
  }

  onPoison?: (e: Enemy, dmg: number) => void;

  get charging() { return this.mode === 'charge'; }

  private face(x: number, y: number, walk: boolean) {
    if (!this.active || !this.anims) return;
    const dir = dirFromVec(x, y);
    if (walk) this.anims.play(`${this.def.sprite}-walk-${dir}`, true);
    else { this.anims.stop(); this.setFrame(DIR_COL[dir]); }
  }

  /** Zusaetzlicher Rueckstoss (Windpfeile). */
  shove(fromX: number, fromY: number, power: number) {
    if (this.dead) return;
    this.knock.set(this.x - fromX, this.y - fromY).normalize().scale(this.def.behavior === 'charger' ? power * 0.6 : power);
  }

  hit(dmg: number, fromX: number, fromY: number, power = 140) {
    if (this.dead) return false;
    this.hp -= dmg;
    this.knock.set(this.x - fromX, this.y - fromY).normalize().scale(this.def.behavior === 'charger' ? power * 0.5 : power);
    if (this.mode === 'windup' || this.mode === 'idle' || this.mode === 'wander') this.mode = 'chase';
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(80, () => { if (this.active) this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint(); });
    return this.hp <= 0;
  }

  private syncParts() { this.shadow.setPosition(this.x, this.y - 1).setDepth(this.y - 1); this.setDepth(this.y); }

  destroy(fromScene?: boolean) { this.shadow.destroy(); super.destroy(fromScene); }
}
