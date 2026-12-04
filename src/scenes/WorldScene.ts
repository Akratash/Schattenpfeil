import Phaser from 'phaser';
import { PLAYER, ULTIMATE } from '../config/game';
import { DECOS } from '../config/decos';
import { ENEMIES } from '../config/enemies';
import { rollChoices } from '../config/upgrades';
import { Controls } from '../systems/Controls';
import { State } from '../systems/State';
import { Audio } from '../systems/Audio';
import { Player } from '../objects/Player';
import { Enemy } from '../objects/Enemy';
import { crispText } from '../systems/text';
import type { HudScene } from './HudScene';

interface Arrow extends Phaser.Physics.Arcade.Image { pierce: number; hitSet: Set<Enemy> }

/** Spielwelt: laedt eine Tiled-Karte mit Deko, Gegnern, Truhen und Schildern. */
export class WorldScene extends Phaser.Scene {
  controls!: Controls;
  player!: Player;
  private enemies: Enemy[] = [];
  private arrows!: Phaser.Physics.Arcade.Group;
  private shots!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private cuttables!: Phaser.Physics.Arcade.StaticGroup;
  private softCut: Phaser.GameObjects.Image[] = [];
  private signs: { x: number; y: number; text: string; shown: boolean }[] = [];
  private chests: { sprite: Phaser.GameObjects.Sprite; id: string; open: boolean }[] = [];
  private collision!: Phaser.Tilemaps.TilemapLayer;
  private spawn = new Phaser.Math.Vector2();
  private saveTimer = 0;
  private dying = false;
  private paused = false;
  hud!: HudScene;

  constructor() { super('World'); }

  create() {
    this.enemies = []; this.softCut = []; this.signs = []; this.chests = []; this.dying = false;
    this.hud = this.scene.get('Hud') as HudScene;
    const map = this.make.tilemap({ key: State.map });
    const floor = map.addTilesetImage('floor', 'tiles-floor')!;
    const water = map.addTilesetImage('water', 'tiles-water')!;
    map.createLayer('Boden', [floor, water], 0, 0)!.setDepth(-20);
    const wl = map.createLayer('Wasser', [floor, water], 0, 0)!.setDepth(-19);
    this.collision = map.createLayer('Kollision', [floor, water], 0, 0)!.setVisible(false) as Phaser.Tilemaps.TilemapLayer;
    this.collision.setCollisionByExclusion([-1]);
    this.animateWater(wl as Phaser.Tilemaps.TilemapLayer);
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    this.solids = this.physics.add.staticGroup();
    this.cuttables = this.physics.add.staticGroup();
    this.arrows = this.physics.add.group({ allowGravity: false });
    this.shots = this.physics.add.group({ allowGravity: false });
    this.pickups = this.physics.add.group({ allowGravity: false });

    const objects = map.getObjectLayer('Objekte')?.objects ?? [];
    const prop = (o: Phaser.Types.Tilemaps.TiledObject, n: string) => (o.properties as { name: string; value: unknown }[] | undefined)?.find((p) => p.name === n)?.value;
    for (const o of objects) {
      if (o.type === 'deco') this.addDeco(String(prop(o, 'kind')), o.x!, o.y!);
      else if (o.type === 'spawn') this.spawn.set(o.x!, o.y!);
      else if (o.type === 'sign') { this.addDeco('signpost', o.x! - 8, o.y! - 24); this.signs.push({ x: o.x!, y: o.y!, text: String(prop(o, 'text')), shown: false }); }
      else if (o.type === 'chest') this.addChest(o.name, o.x!, o.y!);
      else if (o.type === 'enemy') {
        const kind = String(prop(o, 'kind')), count = Number(prop(o, 'count') ?? 1), rad = Number(prop(o, 'radius') ?? 30);
        for (let i = 0; i < count; i++) this.addEnemy(kind, o.x! + Phaser.Math.Between(-rad, rad), o.y! + Phaser.Math.Between(-rad / 2, rad / 2));
      }
    }

    this.controls = new Controls(this);
    const sx = State.x > 0 ? State.x : this.spawn.x, sy = State.y > 0 ? State.y : this.spawn.y;
    this.player = new Player(this, sx, sy);
    (this.player.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);
    this.player.findTarget = (x, y, range) => this.nearestEnemy(x, y, range);
    this.player.spawnArrow = (x, y, a) => this.fireArrow(x, y, a);
    this.player.spawnUltimate = (x, y, a) => this.fireUltimate(x, y, a);

    this.physics.add.collider(this.player, [this.collision, this.solids, this.cuttables]);
    this.physics.add.collider(this.enemies, [this.collision, this.solids, this.cuttables]);
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.collider(this.arrows, [this.solids], (a, b) => this.stickArrow(((a as Arrow).hitSet ? a : b) as Arrow));
    this.physics.add.overlap(this.arrows, this.cuttables, (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow, c = (ar === a ? b : a) as Phaser.Physics.Arcade.Image; this.cut(c); this.stickArrow(ar); });
    this.physics.add.overlap(this.arrows, this.enemies, (a, e) => (a as Arrow).hitSet ? this.arrowHit(a as Arrow, e as Enemy) : this.arrowHit(e as Arrow, a as Enemy));
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => { const en = e as Enemy; if (!en.dead) this.hurtPlayer(en.def.damage * (en.charging ? 1.5 : 1), en.x, en.y); });
    this.physics.add.overlap(this.player, this.shots, (_p, s) => { const sh = s as Phaser.Physics.Arcade.Image; this.hurtPlayer(2, sh.x, sh.y); sh.destroy(); });
    this.physics.add.collider(this.shots, [this.solids], (s, t) => (((s as Phaser.GameObjects.GameObject).body instanceof Phaser.Physics.Arcade.StaticBody) ? t : s).destroy());
    this.physics.add.overlap(this.player, this.pickups, (_p, k) => this.collect(k as Phaser.Physics.Arcade.Sprite));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.startFollow(this.player, true, 0.12, 0.12, 0, 8);
    cam.setRoundPixels(true);
    cam.fadeIn(400);
    this.addAmbience(map.widthInPixels, map.heightInPixels);
    Audio.music(this, 'music-goldhain');
    this.events.on('shutdown', () => this.persist());
    this.hud.banner('Goldhainwald', 'Land 1 von 8');
  }

  update(_t: number, dms: number) {
    const dt = Math.min(dms / 1000, 0.05);
    this.controls.update();
    const press = this.controls.consumeConfirm();
    // Dialog, Truhenwahl oder Niederlage: die Welt steht still, damit niemand angreift.
    if (this.hud.blocking) {
      if (!this.paused) { this.paused = true; this.physics.world.pause(); this.tweens.pauseAll(); this.time.paused = true; this.anims.pauseAll(); }
      if (this.controls.consumeRoll() || this.controls.consumeVolley() || press) this.hud.advance();
      this.controls.consumeUlt();
      return;
    }
    if (this.paused) { this.paused = false; this.physics.world.resume(); this.tweens.resumeAll(); this.time.paused = false; this.anims.resumeAll(); }
    this.player.frozen = this.dying;
    this.player.tick(dt, this.controls);
    const p = this.player;
    for (const e of this.enemies) e.tick(dt, p.x, p.y);
    for (const s of this.softCut) {
      if (Math.abs(s.x + 8 - p.x) < 9 && Math.abs(s.y + 12 - p.y) < 8 && p.rolling && s.active) this.cutSoft(s);
    }
    for (const s of this.signs) {
      const near = Math.abs(s.x - p.x) < 16 && Math.abs(s.y + 8 - p.y) < 18;
      if (near && !s.shown) { s.shown = true; this.hud.dialog(s.text); }
      if (!near && Math.abs(s.x - p.x) + Math.abs(s.y - p.y) > 40) s.shown = false;
    }
    for (const c of this.chests) if (!c.open && Math.abs(c.sprite.x - p.x) < 13 && Math.abs(c.sprite.y - p.y) < 12) this.openChest(c);
    if (State.hp <= 0 && !this.dying) this.die();
    this.saveTimer += dt;
    if (this.saveTimer > 3) { this.saveTimer = 0; this.persist(); }
  }

  // ---------- Aufbau ----------
  private addDeco(kind: string, x: number, y: number) {
    const d = DECOS[kind]; if (!d) return;
    const key = `deco-${kind}`;
    const tex = d.tex ?? 'nature';
    if (!this.textures.get(`tiles-${tex}`).has(key)) this.textures.get(`tiles-${tex}`).add(key, 0, d.tx * 16, d.ty * 16, d.w * 16, d.h * 16);
    const img = this.add.image(x, y, `tiles-${tex}`, key).setOrigin(0, 0);
    img.setDepth(y + (d.body ? d.body[1] + d.body[3] : d.h * 16) - 2);
    if (d.cut && d.body) {
      const z = this.cuttables.create(x + d.body[0] + d.body[2] / 2, y + d.body[1] + d.body[3] / 2, undefined) as Phaser.Physics.Arcade.Image;
      z.setVisible(false).setDisplaySize(d.body[2], d.body[3]).refreshBody();
      z.setData('img', img);
    } else if (d.cut) this.softCut.push(img);
    else if (d.body) {
      const z = this.solids.create(x + d.body[0] + d.body[2] / 2, y + d.body[1] + d.body[3] / 2, undefined) as Phaser.Physics.Arcade.Image;
      z.setVisible(false).setDisplaySize(d.body[2], d.body[3]).refreshBody();
    }
  }

  private addEnemy(kind: string, x: number, y: number) {
    const def = ENEMIES[kind]; if (!def) return;
    const e = new Enemy(this, x, y, kind, def);
    (e.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);
    e.throwAt = (en, tx, ty) => this.enemyShot(en, tx, ty);
    e.onPoison = (en, dmg) => this.damageEnemy(en, dmg, en.x, en.y - 1, false, '#a0ff70');
    this.enemies.push(e);
  }

  private addChest(id: string, x: number, y: number) {
    const open = State.chests.includes(id);
    const s = this.add.sprite(x, y + 4, 'chest', open ? 1 : 0).setOrigin(0.5, 1).setDepth(y + 4);
    const z = this.solids.create(x, y - 2, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(14, 8).refreshBody();
    if (!open) this.tweens.add({ targets: s, y: y + 3, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
    this.chests.push({ sprite: s, id, open });
  }

  private animateWater(layer: Phaser.Tilemaps.TilemapLayer) {
    this.tweens.addCounter({ from: 0, to: 1, duration: 1800, yoyo: true, repeat: -1, onUpdate: (tw) => layer.setAlpha(0.9 + 0.1 * (tw.getValue() ?? 0)) });
  }

  private addAmbience(w: number, h: number) {
    // Lichtschimmer und fallende Blaetter
    this.add.particles(0, 0, 'leaf', {
      x: { min: 0, max: w }, y: { min: -10, max: h }, lifespan: 6000, speedX: { min: -12, max: 6 }, speedY: { min: 6, max: 18 },
      frame: [0, 1, 2, 3, 4, 5], rotate: { min: 0, max: 360 }, alpha: { start: 0.9, end: 0 }, frequency: 220, quantity: 1,
    }).setDepth(50000);
    const g = this.add.graphics().setScrollFactor(0).setDepth(49000);
    g.fillStyle(0xffe6a0, 0.06).fillRect(0, 0, this.scale.width, this.scale.height);
  }

  // ---------- Kampf ----------
  private nearestEnemy(x: number, y: number, range: number) {
    let best: Enemy | null = null, bd = range * range;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Phaser.Math.Distance.Squared(x, y, e.x, e.y - 7);
      if (d < bd) { bd = d; best = e; }
    }
    return best ? new Phaser.Math.Vector2(best.x, best.y - 7) : null;
  }

  private fireArrow(x: number, y: number, ang: number) {
    const a = this.arrows.create(x, y, 'arrow') as Arrow;
    a.pierce = State.stats.pierce; a.hitSet = new Set();
    a.setRotation(ang).setDepth(y + 20);
    (a.body as Phaser.Physics.Arcade.Body).setSize(5, 5).setVelocity(Math.cos(ang) * PLAYER.arrowSpeed, Math.sin(ang) * PLAYER.arrowSpeed);
    this.time.delayedCall(PLAYER.arrowLife * 1000, () => a.active && a.destroy());
  }

  private stickArrow(a: Arrow) {
    if (!a.active || !a.body?.enable) return;
    (a.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0).enable = false;
    this.tweens.add({ targets: a, alpha: 0, delay: 300, duration: 300, onComplete: () => a.destroy() });
  }

  private arrowHit(a: Arrow, e: Enemy) {
    if (!a.active || !a.body?.enable || e.dead || a.hitSet.has(e)) return;
    a.hitSet.add(e);
    const S = State.stats, crit = Math.random() < S.crit;
    if (S.frost) e.slowT = 2;
    if (S.poison) { e.poisonT = 3; e.poisonDps = S.poison; }
    this.damageEnemy(e, S.dmg * (crit ? 2 : 1), a.x - Math.cos(a.rotation) * 10, a.y - Math.sin(a.rotation) * 10, crit);
    if (a.pierce-- <= 0) a.destroy();
  }

  private damageEnemy(e: Enemy, dmg: number, fx: number, fy: number, crit = false, color?: string) {
    const killed = e.hit(dmg, fx, fy, color ? 0 : 140);
    this.floatText(e.x, e.y - 18, String(dmg), color ?? (crit ? '#ffe040' : '#ffffff'));
    Audio.sfx(this, 'sfx-hit', 0.35);
    if (killed) this.killEnemy(e);
  }

  private killEnemy(e: Enemy) {
    e.dead = true;
    Audio.sfx(this, 'sfx-kill', 0.45);
    this.add.sprite(e.x, e.y - 8, 'smoke').setDepth(e.y + 1).play('smoke').once('animationcomplete', (_a: unknown, _f: unknown, s: Phaser.GameObjects.Sprite) => s.destroy());
    const d = e.def, luck = 1 + State.stats.luck;
    const coins = Phaser.Math.Between(d.gold[0], d.gold[1]);
    for (let i = 0; i < coins; i++) this.drop('coin', e.x, e.y - 4);
    if (Math.random() < d.heartChance * luck) this.drop('heart', e.x, e.y - 4);
    if (Math.random() < State.stats.vamp) { State.hp = Math.min(State.stats.maxHp, State.hp + 2); Audio.sfx(this, 'sfx-heart', 0.4); }
    this.gainXp(d.xp, e.x, e.y - 20);
    e.destroy();
    this.enemies = this.enemies.filter((x) => x !== e);
  }

  private enemyShot(e: Enemy, tx: number, ty: number) {
    const ang = Phaser.Math.Angle.Between(e.x, e.y - 8, tx, ty);
    const s = this.shots.create(e.x, e.y - 8, 'arrow') as Phaser.Physics.Arcade.Image;
    s.setRotation(ang).setTint(0xd08040).setDepth(e.y + 20);
    (s.body as Phaser.Physics.Arcade.Body).setSize(5, 5).setVelocity(Math.cos(ang) * 120, Math.sin(ang) * 120);
    this.time.delayedCall(1600, () => s.active && s.destroy());
  }

  private hurtPlayer(dmg: number, fx: number, fy: number) {
    if (this.dying) return;
    this.player.hurt(Math.round(dmg), fx, fy);
  }

  private die() {
    this.dying = true;
    Audio.current?.stop(); Audio.currentKey = '';
    Audio.sfx(this, 'sfx-gameover', 0.6);
    this.hud.gameOver(() => {
      State.hp = State.stats.maxHp; State.x = -1; State.y = -1; State.gold = Math.floor(State.gold / 2);
      State.save();
      this.scene.restart();
    });
  }

  // ---------- Umgebung ----------
  private cut(z: Phaser.Physics.Arcade.Image) {
    const img = z.getData('img') as Phaser.GameObjects.Image | undefined;
    if (!z.active) return;
    this.leafBurst(z.x, z.y);
    img?.destroy(); z.destroy();
    if (Math.random() < 0.25) this.drop(Math.random() < 0.3 ? 'heart' : 'coin', z.x, z.y);
  }

  private cutSoft(img: Phaser.GameObjects.Image) {
    this.leafBurst(img.x + 8, img.y + 10);
    img.destroy();
    if (Math.random() < 0.1) this.drop('coin', img.x + 8, img.y + 10);
  }

  private leafBurst(x: number, y: number) {
    Audio.sfx(this, 'sfx-grass', 0.3);
    const p = this.add.particles(x, y, 'grassfx', { frame: [0, 1, 2, 3, 4, 5], lifespan: 450, speed: { min: 30, max: 70 }, angle: { min: 200, max: 340 }, gravityY: 180, quantity: 7, emitting: false }).setDepth(y + 10);
    p.explode(7);
    this.time.delayedCall(600, () => p.destroy());
  }

  private drop(kind: 'coin' | 'heart', x: number, y: number) {
    const s = this.pickups.create(x, y, kind === 'coin' ? 'coin' : 'heart-small', 0) as Phaser.Physics.Arcade.Sprite;
    // Immer ueber Gras, Bueschen und Baeumen, damit nichts versteckt liegt.
    s.setData('kind', kind).setData('born', this.time.now).setDepth(40000);
    if (kind === 'coin') s.play('coin-spin');
    const b = s.body as Phaser.Physics.Arcade.Body;
    b.setVelocity(Phaser.Math.Between(-50, 50), Phaser.Math.Between(-60, -20)).setDrag(160, 160);
    this.time.delayedCall(12000, () => s.active && this.tweens.add({ targets: s, alpha: 0, duration: 400, onComplete: () => s.destroy() }));
  }

  private collect(s: Phaser.Physics.Arcade.Sprite) {
    if (!s.active || this.time.now - (s.getData('born') as number) < 350) return;
    if (s.getData('kind') === 'coin') { State.gold += 1; Audio.sfx(this, 'sfx-coin', 0.3); }
    else { State.hp = Math.min(State.stats.maxHp, State.hp + 4); Audio.sfx(this, 'sfx-heart', 0.4); }
    s.destroy();
  }

  private openChest(c: { sprite: Phaser.GameObjects.Sprite; id: string; open: boolean }) {
    c.open = true;
    this.tweens.killTweensOf(c.sprite);
    c.sprite.setFrame(1);
    State.chests.push(c.id);
    Audio.sfx(this, 'sfx-chest', 0.5);
    const choices = rollChoices(State.ups);
    this.time.delayedCall(350, () => this.hud.choose('Truhe geöffnet!', choices, (id) => { State.addUpgrade(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); }));
  }

  private gainXp(n: number, x: number, y: number) {
    this.floatText(x, y, `+${n} EP`, '#8fd0ff');
    const lvl = State.addXp(n);
    if (!lvl) return;
    State.hp = State.stats.maxHp;
    Audio.sfx(this, 'sfx-pick', 0.6);
    this.hud.toast(lvl === ULTIMATE.level ? `Stufe ${lvl}! Ultimativer Pfeil freigeschaltet (U / Knopf „Ulti“)` : `Stufe ${lvl}! Herzen aufgefüllt`);
    this.persist();
  }

  /** Ultimativer Pfeil: fliegt quer ueber die ganze Karte, alles auf seiner Bahn stirbt. */
  private fireUltimate(x: number, y: number, ang: number) {
    const cam = this.cameras.main;
    cam.flash(150, 255, 230, 200); cam.shake(250, 0.01);
    Audio.sfx(this, 'sfx-volley', 0.7, -600);
    const a = this.add.image(x, y, 'arrow').setScale(3).setRotation(ang).setDepth(55000).setTint(0xffe0a0);
    const trail = this.add.graphics().setDepth(54999);
    const dx = Math.cos(ang), dy = Math.sin(ang), W = this.physics.world.bounds.width, H = this.physics.world.bounds.height;
    const hit = new Set<Enemy>();
    let px = x, py = y;
    const ev = this.time.addEvent({ delay: 16, loop: true, callback: () => {
      const step = ULTIMATE.speed * 0.016;
      px += dx * step; py += dy * step;
      a.setPosition(px, py);
      trail.clear().lineStyle(5, 0xffe0a0, 0.25).lineBetween(x, y, px, py).lineStyle(2, 0xffffff, 0.6).lineBetween(x, y, px, py);
      for (const e of [...this.enemies]) {
        if (e.dead || hit.has(e)) continue;
        if (Phaser.Math.Distance.Between(px, py, e.x, e.y - 7) < ULTIMATE.width) { hit.add(e); this.damageEnemy(e, 999, px, py, true); }
      }
      for (const c of this.cuttables.getChildren() as Phaser.Physics.Arcade.Image[]) if (c.active && Phaser.Math.Distance.Between(px, py, c.x, c.y) < ULTIMATE.width) this.cut(c);
      if (px < -40 || py < -40 || px > W + 40 || py > H + 40) {
        ev.remove(); a.destroy();
        this.tweens.add({ targets: trail, alpha: 0, duration: 500, onComplete: () => trail.destroy() });
      }
    } });
  }

  floatText(x: number, y: number, text: string, color: string) {
    const t = crispText(this, x, y, text, { fontFamily: 'Pixel', fontSize: '8px', color, stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5).setDepth(60000);
    this.tweens.add({ targets: t, y: y - 12, alpha: 0, duration: 650, onComplete: () => t.destroy() });
  }

  persist() {
    if (!this.player?.active || this.dying) return;
    State.x = Math.round(this.player.x); State.y = Math.round(this.player.y);
    State.save();
  }
}
