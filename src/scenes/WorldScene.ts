import Phaser from 'phaser';
import { crispText } from '../systems/text';
import { PLAYER } from '../config/game';
import { Controls } from '../systems/Controls';
import { Save } from '../systems/Save';
import { Player } from '../objects/Player';
import { Dummy } from '../objects/Dummy';

/** Spielwelt: laedt eine Tiled-Karte, Nyra, Ziele und Pfeile. */
export class WorldScene extends Phaser.Scene {
  controls!: Controls;
  player!: Player;
  private dummies: Dummy[] = [];
  private arrows!: Phaser.Physics.Arcade.Group;
  private walls!: Phaser.Tilemaps.TilemapLayer;
  private saveTimer = 0;
  private mapKey = 'testkarte';

  constructor() { super('World'); }

  create() {
    this.dummies = [];
    const map = this.make.tilemap({ key: this.mapKey });
    const tiles = map.addTilesetImage('testtiles', 'testtiles')!;
    map.createLayer('Boden', tiles, 0, 0)!.setDepth(-10);
    this.walls = map.createLayer('Hindernisse', tiles, 0, 0)!.setDepth(-5) as Phaser.Tilemaps.TilemapLayer;
    this.walls.setCollisionByProperty({ collides: true });
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    const objects = map.getObjectLayer('Objekte')?.objects ?? [];
    const spawn = objects.find((o) => o.type === 'spawn');
    const save = Save.load();
    const sx = save?.map === this.mapKey ? save.x : spawn?.x ?? 64;
    const sy = save?.map === this.mapKey ? save.y : spawn?.y ?? 64;

    this.controls = new Controls(this);
    this.player = new Player(this, sx, sy);
    if (save) this.player.hp = save.hp;
    this.physics.add.collider(this.player, this.walls);

    for (const o of objects) {
      if (o.type === 'dummy') this.dummies.push(new Dummy(this, o.x!, o.y!));
      if (o.type === 'sign') this.addSign(o);
    }
    this.physics.add.collider(this.player, this.dummies);

    this.arrows = this.physics.add.group({ allowGravity: false });
    this.physics.add.collider(this.arrows, this.walls, (a) => this.arrowStuck(a as Phaser.Physics.Arcade.Image));
    this.physics.add.overlap(this.arrows, this.dummies, (a, d) => {
      const dummy = d as Dummy, arrow = a as Phaser.Physics.Arcade.Image;
      if (!dummy.alive || !arrow.active) return;
      dummy.hit(PLAYER.arrowDamage, arrow.x);
      arrow.destroy();
    });

    this.player.findTarget = (x, y, range) => {
      let best: Dummy | null = null, bd = range * range;
      for (const d of this.dummies) {
        if (!d.alive) continue;
        const dd = Phaser.Math.Distance.Squared(x, y, d.x, d.y - 10);
        if (dd < bd) { bd = dd; best = d; }
      }
      return best ? new Phaser.Math.Vector2(best.x, best.y - 10) : null;
    };
    this.player.spawnArrow = (x, y, ang) => {
      const a = this.arrows.create(x, y, 'arrow') as Phaser.Physics.Arcade.Image;
      a.setRotation(ang).setDepth(9999);
      (a.body as Phaser.Physics.Arcade.Body).setSize(4, 4).setVelocity(Math.cos(ang) * PLAYER.arrowSpeed, Math.sin(ang) * PLAYER.arrowSpeed);
      this.time.delayedCall(900, () => a.active && a.destroy());
    };

    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.startFollow(this.player, true, 0.15, 0.15, 0, 10);
    cam.setRoundPixels(true);
    cam.fadeIn(300);

    this.events.on('shutdown', () => this.persist());
  }

  update(_t: number, dms: number) {
    const dt = Math.min(dms / 1000, 0.05);
    this.controls.update();
    this.player.tick(dt, this.controls);
    for (const d of this.dummies) d.setDepth(d.y);
    this.saveTimer += dt;
    if (this.saveTimer > 3) { this.saveTimer = 0; this.persist(); }
  }

  private arrowStuck(a: Phaser.Physics.Arcade.Image) {
    if (!a.active) return;
    (a.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0).enable = false;
    this.tweens.add({ targets: a, alpha: 0, delay: 400, duration: 300, onComplete: () => a.destroy() });
  }

  private addSign(o: Phaser.Types.Tilemaps.TiledObject) {
    const text = (o.properties as { name: string; value: string }[] | undefined)?.find((p) => p.name === 'text')?.value ?? '';
    const t = crispText(this, o.x!, o.y!, text, { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', backgroundColor: '#00000088' })
      .setPadding(3).setOrigin(0.5, 1).setDepth(20000);
    this.time.delayedCall(6000, () => this.tweens.add({ targets: t, alpha: 0, duration: 600 }));
  }

  persist() {
    if (!this.player) return;
    Save.write({ map: this.mapKey, x: Math.round(this.player.x), y: Math.round(this.player.y), hp: this.player.hp });
  }
}
