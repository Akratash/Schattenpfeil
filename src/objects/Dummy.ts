import Phaser from 'phaser';
import { crispText } from '../systems/text';

/** Uebungspuppe: nimmt Schaden, wackelt, steht nach kurzer Zeit wieder auf. */
export class Dummy extends Phaser.Physics.Arcade.Sprite {
  hp = 12;
  readonly maxHp = 12;
  private down = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'dummy');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setOrigin(0.5, 1);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(10, 8).setOffset(3, 16);
    body.updateFromGameObject();
  }

  get alive() { return !this.down; }

  hit(dmg: number, fromX: number) {
    if (this.down) return;
    this.hp -= dmg;
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(70, () => this.clearTint());
    this.scene.tweens.add({ targets: this, angle: { from: fromX < this.x ? 12 : -12, to: 0 }, duration: 260, ease: 'Back.Out' });
    floatText(this.scene, this.x, this.y - 26, String(dmg), '#ffe070');
    if (this.hp <= 0) {
      this.down = true;
      this.scene.tweens.add({ targets: this, alpha: 0.25, angle: fromX < this.x ? 80 : -80, duration: 250 });
      this.scene.time.delayedCall(2500, () => { this.hp = this.maxHp; this.down = false; this.setAlpha(1).setAngle(0); });
    }
  }
}

export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color: string) {
  const t = crispText(scene, x, y, text, { fontFamily: 'monospace', fontSize: '8px', color, stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setDepth(10000);
  scene.tweens.add({ targets: t, y: y - 14, alpha: 0, duration: 600, onComplete: () => t.destroy() });
}
