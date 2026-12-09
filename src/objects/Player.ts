import Phaser from 'phaser';
import { DIR_COL, PLAYER, ULTIMATE, dirFromVec, type Dir } from '../config/game';
import type { Controls } from '../systems/Controls';
import { State } from '../systems/State';
import { Audio } from '../systems/Audio';

/** Nyra: Laufen in vier Richtungen, Bogen mit Zielhilfe, Rolle, Pfeilhagel. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  energy: number = PLAYER.energyMax;
  facing = new Phaser.Math.Vector2(0, 1);
  dir: Dir = 'down';
  invuln = 0;
  shieldReady = true;
  /** Sekunden bis der ultimative Pfeil wieder bereit ist. */
  ultCooldown = 0;
  /** Jagdfieber: Sekunden mit mehr Tempo nach einem Sieg. */
  hasteT = 0;
  private shieldT = 0;
  private cooldown = 0;
  private rollT = 0;
  private shootAnim = 0;
  private rollVec = new Phaser.Math.Vector2();
  private shadow: Phaser.GameObjects.Ellipse;
  private bow: Phaser.GameObjects.Image;
  private knock = new Phaser.Math.Vector2();
  frozen = false;

  findTarget: (x: number, y: number, range: number) => Phaser.Math.Vector2 | null = () => null;
  spawnArrow: (x: number, y: number, angle: number) => void = () => {};
  spawnUltimate: (x: number, y: number, angle: number) => void = () => {};

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'nyra', 0);
    this.shadow = scene.add.ellipse(x, y, 11, 4, 0x000000, 0.3);
    this.bow = scene.add.image(x, y, 'bow').setVisible(false);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    (this.body as Phaser.Physics.Arcade.Body).setSize(10, 6).setOffset(3, 18);
  }

  get rolling() { return this.rollT > 0; }

  tick(dt: number, c: Controls) {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const S = State.stats;
    this.energy = Math.min(PLAYER.energyMax, this.energy + S.regen * dt);
    this.cooldown -= dt; this.hasteT -= dt; this.shootAnim -= dt; this.invuln -= dt; this.ultCooldown = Math.max(0, this.ultCooldown - dt);
    if (S.shield && !this.shieldReady) { this.shieldT -= dt; if (this.shieldT <= 0) this.shieldReady = true; }

    if (this.frozen) { body.setVelocity(0, 0); this.animate(false); this.syncParts(); c.consumeRoll(); c.consumeVolley(); c.consumeUlt(); return; }

    if (c.consumeRoll() && !this.rolling && this.energy >= PLAYER.rollCost * S.rollCost) {
      this.energy -= PLAYER.rollCost * S.rollCost;
      this.rollVec.copy(c.move.lengthSq() > 0.01 ? c.move : this.facing).normalize();
      this.rollT = PLAYER.rollTime;
      Audio.sfx(this.scene, 'sfx-roll', 0.35);
    }

    if (this.knock.lengthSq() > 1) {
      body.setVelocity(this.knock.x, this.knock.y);
      this.knock.scale(Math.pow(0.0005, dt));
    } else if (this.rolling) {
      this.rollT -= dt;
      body.setVelocity(this.rollVec.x * PLAYER.rollSpeed, this.rollVec.y * PLAYER.rollSpeed);
    } else {
      const sp = S.speed * (this.hasteT > 0 ? 1 + S.killHaste : 1);
      body.setVelocity(c.move.x * sp, c.move.y * sp);
      if (c.move.lengthSq() > 0.01) this.facing.copy(c.move).normalize();
    }

    const aimAt = this.findTarget(this.x, this.y - 8, PLAYER.autoAimRange * (0.75 + S.range * 0.25));
    const aimAngle = aimAt ? Phaser.Math.Angle.Between(this.x, this.y - 8, aimAt.x, aimAt.y) : this.facing.angle();

    if (c.shoot && !this.rolling && this.cooldown <= 0) {
      this.cooldown = S.cd;
      this.shootAnim = 0.2;
      const n = S.arrows, spread = 0.16;
      for (let i = 0; i < n; i++) this.spawnArrow(this.x, this.y - 8, aimAngle + (n > 1 ? (i / (n - 1) - 0.5) * spread * (n - 1) : 0));
      Audio.sfx(this.scene, 'sfx-shoot', 0.25);
      if (aimAt) this.facing.setToPolar(aimAngle, 1);
    }

    const ult = c.consumeUlt();
    if (ult && State.level >= ULTIMATE.level && this.ultCooldown <= 0 && !this.rolling) {
      const a = ult.angle ?? aimAngle;
      this.ultCooldown = ULTIMATE.cooldown * S.ultCd;
      this.shootAnim = 0.4;
      this.facing.setToPolar(a, 1);
      this.spawnUltimate(this.x, this.y - 8, a);
    }

    if (c.consumeVolley() && this.energy >= PLAYER.volleyCost * S.volleyCost) {
      this.energy -= PLAYER.volleyCost * S.volleyCost;
      const n = S.volley, spread = 1.1;
      for (let i = 0; i < n; i++) this.spawnArrow(this.x, this.y - 8, aimAngle + (i / (n - 1) - 0.5) * spread);
      this.shootAnim = 0.3;
      Audio.sfx(this.scene, 'sfx-volley', 0.4);
      this.scene.cameras.main.shake(80, 0.004);
    }

    this.bow.setVisible(this.shootAnim > 0).setRotation(aimAngle).setPosition(this.x + Math.cos(aimAngle) * 6, this.y - 7 + Math.sin(aimAngle) * 5);
    this.animate(body.velocity.lengthSq() > 4);
    this.syncParts();
    this.setAlpha(this.rolling ? 0.6 : this.invuln > 0 ? (Math.floor(this.invuln * 16) % 2 ? 0.35 : 1) : 1);
  }

  /** Treffer: gibt true zurueck, wenn Schaden genommen wurde. */
  hurt(dmg: number, fromX: number, fromY: number) {
    if (this.invuln > 0 || this.rolling) return false;
    const away = new Phaser.Math.Vector2(this.x - fromX, this.y - fromY).normalize();
    if (State.stats.shield && this.shieldReady) {
      this.shieldReady = false; this.shieldT = State.stats.shieldCd; this.invuln = 0.5;
      this.knock.copy(away).scale(120);
      Audio.sfx(this.scene, 'sfx-accept', 0.5);
      return false;
    }
    State.hp = Math.max(0, State.hp - dmg);
    this.invuln = PLAYER.hurtInvuln;
    this.knock.copy(away).scale(190);
    this.setTint(0xff6060);
    this.scene.time.delayedCall(120, () => this.clearTint());
    this.scene.cameras.main.shake(120, 0.006);
    Audio.sfx(this.scene, 'sfx-hurt', 0.55);
    return true;
  }

  private syncParts() {
    this.shadow.setPosition(this.x, this.y - 1).setDepth(this.y - 1);
    this.setDepth(this.y);
    this.bow.setDepth(this.dir === 'up' ? this.y - 0.5 : this.y + 0.5);
  }

  private animate(moving: boolean) {
    this.dir = dirFromVec(this.facing.x, this.facing.y);
    const col = DIR_COL[this.dir];
    if (this.shootAnim > 0) { this.anims.stop(); this.setFrame(16 + col); return; }
    if (moving) this.anims.play(`nyra-walk-${this.dir}`, true);
    else { this.anims.stop(); this.setFrame(col); }
  }

  destroy(fromScene?: boolean) { this.shadow.destroy(); this.bow.destroy(); super.destroy(fromScene); }
}
