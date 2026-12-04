import Phaser from 'phaser';
import { PLAYER } from '../config/game';
import type { Controls } from '../systems/Controls';

type Dir = 'down' | 'up' | 'side';

/** Nyra: Laufen in vier Richtungen, Bogen mit Zielhilfe, Rolle, Pfeilhagel. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  hp: number = PLAYER.maxHp;
  energy: number = PLAYER.energyMax;
  facing = new Phaser.Math.Vector2(0, 1);
  private dir: Dir = 'down';
  private cooldown = 0;
  private rollT = 0;
  private rollVec = new Phaser.Math.Vector2();
  private shadow: Phaser.GameObjects.Ellipse;

  /** Wird von der Welt gesetzt: liefert das naechste Ziel oder null. */
  findTarget: (x: number, y: number, range: number) => Phaser.Math.Vector2 | null = () => null;
  /** Wird von der Welt gesetzt: erzeugt einen Pfeil. */
  spawnArrow: (x: number, y: number, angle: number) => void = () => {};

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'nyra', 0);
    this.shadow = scene.add.ellipse(x, y, 12, 5, 0x000000, 0.32);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(10, 6).setOffset(3, 18);
  }

  get rolling() { return this.rollT > 0; }

  tick(dt: number, c: Controls) {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.energy = Math.min(PLAYER.energyMax, this.energy + PLAYER.energyRegen * dt);
    this.cooldown -= dt;

    if (c.consumeRoll() && !this.rolling && this.energy >= PLAYER.rollCost) {
      this.energy -= PLAYER.rollCost;
      this.rollVec.copy(c.move.lengthSq() > 0.01 ? c.move : this.facing).normalize();
      this.rollT = PLAYER.rollTime;
      this.scene.sound.get('roll')?.play();
    }

    if (this.rolling) {
      this.rollT -= dt;
      body.setVelocity(this.rollVec.x * PLAYER.rollSpeed, this.rollVec.y * PLAYER.rollSpeed);
      this.setAlpha(0.6);
    } else {
      this.setAlpha(1);
      body.setVelocity(c.move.x * PLAYER.speed, c.move.y * PLAYER.speed);
      if (c.move.lengthSq() > 0.01) this.facing.copy(c.move).normalize();
    }

    const aimAt = this.findTarget(this.x, this.y - 10, PLAYER.autoAimRange);
    const aimAngle = aimAt ? Phaser.Math.Angle.Between(this.x, this.y - 10, aimAt.x, aimAt.y) : this.facing.angle();

    if (c.shoot && !this.rolling && this.cooldown <= 0) {
      this.cooldown = PLAYER.shootCooldown;
      this.spawnArrow(this.x, this.y - 10, aimAngle);
      if (aimAt) this.facing.setToPolar(aimAngle, 1);
    }

    if (c.consumeVolley() && this.energy >= PLAYER.volleyCost) {
      this.energy -= PLAYER.volleyCost;
      const n = PLAYER.volleyArrows, spread = 1.1;
      for (let i = 0; i < n; i++) this.spawnArrow(this.x, this.y - 10, aimAngle + (i / (n - 1) - 0.5) * spread);
      this.scene.cameras.main.shake(80, 0.004);
    }

    this.animate(c.move.lengthSq() > 0.01 || this.rolling);
    this.shadow.setPosition(this.x, this.y - 1);
    this.setDepth(this.y);
    this.shadow.setDepth(this.y - 1);
  }

  private animate(moving: boolean) {
    const f = this.facing;
    this.dir = Math.abs(f.x) > Math.abs(f.y) ? 'side' : f.y < 0 ? 'up' : 'down';
    this.setFlipX(this.dir === 'side' && f.x < 0);
    const key = `nyra-${this.dir}`;
    if (moving) this.anims.play(key, true);
    else { this.anims.stop(); this.setFrame(this.dir === 'down' ? 0 : this.dir === 'up' ? 2 : 4); }
  }
}
