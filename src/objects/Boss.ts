import Phaser from 'phaser';
import { Enemy } from './Enemy';
import { ENEMIES } from '../config/enemies';

type Mode = 'sleep' | 'intro' | 'stalk' | 'windup' | 'dash' | 'stunned' | 'jump' | 'swipe' | 'dead';

/**
 * Grimmzahn, Boss von Land 1. Angriffe:
 * - Ansturm: holt aus (rot blinkend), stürmt geradeaus; prallt er gegen Fels, ist er kurz benommen.
 * - Sprung: springt auf Nyras Position, Schockwelle beim Aufprall (ab halber Kraft auch Steinsplitter).
 * - Prankenhieb: wenn Nyra nah ist.
 */
export class Boss extends Enemy {
  phase: Mode = 'sleep';
  private t = 0;
  private dir = new Phaser.Math.Vector2();
  private dashes = 0;
  private jumpFrom = new Phaser.Math.Vector2();
  private jumpTo = new Phaser.Math.Vector2();
  private jumpT = 0;
  private hitDone = false;
  private marker?: Phaser.GameObjects.Ellipse;

  /** Werden von der Welt gesetzt. */
  onShockwave: (x: number, y: number, radius: number) => void = () => {};
  onShards: (x: number, y: number, n: number) => void = () => {};
  onSwipe: (x: number, y: number, dx: number, dy: number) => void = () => {};
  onWake: () => void = () => {};

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'grimmzahn', ENEMIES.grimmzahn);
    this.setOrigin(0.5, 0.92);
    (this.body as Phaser.Physics.Arcade.Body).setSize(30, 16).setOffset(15, 38).setImmovable(true);
    this.shadow.setSize(34, 10);
    this.setFrame(0);
  }

  get maxHp() { return this.def.hp; }
  get phase2() { return this.hp <= this.def.hp / 2; }
  override get charging() { return this.phase === 'dash'; }
  get airborne() { return this.phase === 'jump'; }

  wake() { if (this.phase === 'sleep') { this.phase = 'intro'; this.t = 1.4; this.play('boss-roar'); this.onWake(); } }

  override tick(dt: number, px: number, py: number) {
    if (this.dead) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.t -= dt;
    if (this.poisonT > 0) {
      this.poisonT -= dt; this.poisonTick -= dt;
      if (this.poisonTick <= 0) { this.poisonTick = 1; this.onPoison?.(this, this.poisonDps); }
    }
    this.slowT -= dt;
    const slow = this.slowT > 0 ? 0.7 : 1;
    const dist = Phaser.Math.Distance.Between(this.x, this.y, px, py);
    const fast = this.phase2 ? 0.7 : 1;
    body.setVelocity(0, 0);

    switch (this.phase) {
      case 'sleep':
        if (dist < 150) this.wake();
        break;
      case 'intro':
        if (this.t <= 0) this.next(dist);
        break;
      case 'stalk': {
        this.dir.set(px - this.x, py - this.y).normalize();
        body.setVelocity(this.dir.x * this.def.speed * slow, this.dir.y * this.def.speed * slow);
        this.setFlipX(this.dir.x < 0);
        if (dist < 36 && this.t < 0.6) { this.startSwipe(px, py); break; }
        if (this.t <= 0) this.next(dist);
        break;
      }
      case 'windup':
        this.setTint(Math.floor(this.t * 12) % 2 ? 0xff7070 : 0xffffff);
        if (this.t <= 0) {
          this.clearTint();
          this.phase = 'dash'; this.t = 0.75;
          this.dir.set(px - this.x, py - this.y).normalize();
          this.play('boss-roar');
        }
        break;
      case 'dash': {
        const sp = (this.phase2 ? 270 : 230) * slow;
        body.setVelocity(this.dir.x * sp, this.dir.y * sp);
        if (body.blocked.left || body.blocked.right || body.blocked.up || body.blocked.down || body.touching.left || body.touching.right || body.touching.up || body.touching.down) {
          this.phase = 'stunned'; this.t = 1.4;
          this.scene.cameras.main.shake(200, 0.008);
          this.onShockwave(this.x, this.y, 0);
          this.setTint(0xb0b0ff);
          break;
        }
        if (this.t <= 0) {
          if (this.phase2 && this.dashes < 1) { this.dashes++; this.phase = 'windup'; this.t = 0.35; this.play('boss-charge'); }
          else { this.dashes = 0; this.phase = 'stalk'; this.t = 0.8 * fast; this.play('boss-idle'); }
        }
        break;
      }
      case 'stunned':
        if (this.t <= 0) { this.clearTint(); this.phase = 'stalk'; this.t = 0.6; this.play('boss-idle'); }
        break;
      case 'jump': {
        this.jumpT += dt;
        const k = Math.min(1, this.jumpT / 0.8);
        const x = Phaser.Math.Linear(this.jumpFrom.x, this.jumpTo.x, k), y = Phaser.Math.Linear(this.jumpFrom.y, this.jumpTo.y, k);
        body.reset(x, y);
        this.setDisplayOrigin(30, 55 + Math.sin(k * Math.PI) * 40);
        if (k >= 1) {
          this.setOrigin(0.5, 0.92);
          body.checkCollision.none = false;
          this.marker?.destroy(); this.marker = undefined;
          this.scene.cameras.main.shake(250, 0.012);
          this.onShockwave(this.x, this.y, this.phase2 ? 54 : 44);
          if (this.phase2) this.onShards(this.x, this.y - 10, 10);
          this.phase = 'stalk'; this.t = 1.0 * fast; this.play('boss-idle');
        }
        break;
      }
      case 'swipe':
        if (!this.hitDone && this.t < 0.25) {
          this.hitDone = true;
          this.onSwipe(this.x, this.y, this.dir.x, this.dir.y);
        }
        if (this.t <= 0) { this.phase = 'stalk'; this.t = 0.7 * fast; this.play('boss-idle'); }
        break;
    }
    this.shadow.setPosition(this.x, this.y - 1).setDepth(this.y - 1).setScale(this.phase === 'jump' ? 0.7 : 1);
    this.setDepth(this.y + (this.phase === 'jump' ? 200 : 0));
    if (this.marker) this.marker.setAlpha(0.3 + 0.3 * Math.sin(this.jumpT * 20));
  }

  private next(dist: number) {
    const r = Math.random();
    if (dist < 40) { this.startSwipe(this.x + this.dir.x, this.y + this.dir.y); return; }
    if (r < 0.5) { this.phase = 'windup'; this.t = this.phase2 ? 0.5 : 0.75; this.play('boss-charge'); }
    else this.startJump();
  }

  private startSwipe(px: number, py: number) {
    this.dir.set(px - this.x, py - this.y).normalize();
    this.setFlipX(this.dir.x < 0);
    this.phase = 'swipe'; this.t = 0.5; this.hitDone = false;
    this.play('boss-attack');
  }

  private startJump() {
    const target = (this.scene as unknown as { player: Phaser.GameObjects.Sprite }).player;
    this.phase = 'jump'; this.jumpT = 0;
    this.jumpFrom.set(this.x, this.y); this.jumpTo.set(target.x, target.y);
    (this.body as Phaser.Physics.Arcade.Body).checkCollision.none = true;
    this.marker = this.scene.add.ellipse(target.x, target.y, 60, 22, 0xff3030, 0.35).setDepth(target.y - 2);
    this.play('boss-jump');
  }

  override hit(dmg: number) {
    if (this.dead || this.phase === 'sleep') { this.wake(); }
    if (this.dead) return false;
    // Im Sprung unverwundbar, benommen doppelter Schaden
    const d = this.phase === 'jump' ? 0 : this.phase === 'stunned' ? dmg * 2 : dmg;
    this.hp -= d;
    if (d > 0) {
      this.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
      this.scene.time.delayedCall(70, () => { if (this.active) this.setTintMode(Phaser.TintModes.MULTIPLY).clearTint(); });
    }
    return this.hp <= 0;
  }

  override destroy(fromScene?: boolean) { this.marker?.destroy(); super.destroy(fromScene); }
}
