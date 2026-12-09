import Phaser from 'phaser';
import { PLAYER, ULTIMATE } from '../config/game';
import { DECOS } from '../config/decos';
import { ENEMIES } from '../config/enemies';
import { rollChoices, rollTalents, LEVEL_BONUS } from '../config/upgrades';
import { Controls } from '../systems/Controls';
import { State } from '../systems/State';
import { Audio } from '../systems/Audio';
import { Player } from '../objects/Player';
import { Enemy } from '../objects/Enemy';
import { Boss } from '../objects/Boss';
import { UI } from '../ui/Overlay';
import { NPCS } from '../config/npcs';
import { crispText } from '../systems/text';
import type { HudScene } from './HudScene';

/** Einstellungen je Karte: Musik, Titel, Stimmung. */
type Mood = 'forest' | 'cave' | 'village' | 'swamp' | 'temple' | 'beach' | 'desert' | 'volcano' | 'sun';
const MAPS: Record<string, { music: string; title: string; sub: string; mood: Mood }> = {
  mondhain: { music: 'music-mondhain', title: 'Mondhain', sub: 'Dein Heimatdorf', mood: 'village' },
  goldhain: { music: 'music-goldhain', title: 'Goldhainwald', sub: 'Land 1 von 8', mood: 'forest' },
  hoehle: { music: 'music-cave', title: 'Grimmzahns Höhle', sub: 'Boss von Land 1', mood: 'cave' },
  nebel: { music: 'music-nebel', title: 'Nebelsümpfe', sub: 'Land 2 von 8', mood: 'swamp' },
  tempel: { music: 'music-tempel', title: 'Moortempel', sub: 'Boss von Land 2', mood: 'temple' },
  kueste: { music: 'music-kueste', title: 'Sonnenküste', sub: 'Land 3 von 8', mood: 'beach' },
  grotte: { music: 'music-grotte', title: 'Korallengrotte', sub: 'Boss von Land 3', mood: 'cave' },
  wueste: { music: 'music-wueste', title: 'Glutwüste', sub: 'Land 4 von 8', mood: 'desert' },
  krater: { music: 'music-cave', title: 'Glutkrater', sub: 'Hort des Glutgeists', mood: 'volcano' },
  sonnentempel: { music: 'music-sonnentempel', title: 'Sonnentempel', sub: 'Boss von Land 4', mood: 'sun' },
};

/** Letztes spielbares Land dieser Testversion: danach gibt es New Game+. */
const FINAL_LAND = 4;

/** Bosse: Name, Untertitel, Mondsplitter-Nummer. */
const BOSSES: Record<string, { name: string; sub: string; shard: number }> = {
  grimmzahn: { name: 'Grimmzahn', sub: 'Wächter des Waldes', shard: 1 },
  quakmor: { name: 'Quakmor', sub: 'König der Nebelsümpfe', shard: 2 },
  tintakor: { name: 'Tintakor', sub: 'Schrecken der Korallengrotte', shard: 3 },
  glutgeist: { name: 'Glutgeist', sub: 'Hüter des Glutkraters', shard: 0 },
  karuun: { name: 'Karuun', sub: 'Sturmtengu des Sonnentempels', shard: 4 },
};
/** Idle-Animation und Kampfmusik je Boss. */
const BOSS_ANIM: Record<string, string> = { grimmzahn: 'boss', quakmor: 'frog', tintakor: 'squid', glutgeist: 'flam', karuun: 'tengu' };
const BOSS_MUSIC: Record<string, string> = { grimmzahn: 'music-fight', quakmor: 'music-boss2', tintakor: 'music-boss2', glutgeist: 'music-boss3', karuun: 'music-boss3' };

/** Farben der Pfeile je nach Verbesserung. */
const ARROW_TINT = { wind: 0xc8f4ff, fire: 0xffa040, frost: 0x9fe0ff, poison: 0xa0ff70, crit: 0xffe060 };

interface Chest { sprite: Phaser.GameObjects.Sprite; id: string; open: boolean; key?: string; gold?: boolean; item?: string }
interface Arrow extends Phaser.Physics.Arcade.Image { pierce: number; bounce: number; hitSet: Set<Enemy>; crit: boolean; trail: number }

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
  private npcs: { who: string; x: number; y: number; shown: boolean }[] = [];
  private shrine?: { x: number; y: number; shown: boolean };
  private pendingScrolls = 0;
  private chests: Chest[] = [];
  private collision!: Phaser.Tilemaps.TilemapLayer;
  private spawn = new Phaser.Math.Vector2();
  private saveTimer = 0;
  private dying = false;
  private paused = false;
  private boss?: Boss;
  private exits: { zone: Phaser.Geom.Rectangle; to: string; spawn: string }[] = [];
  private bornAt = 0;
  private leaving = false;
  private door?: Phaser.GameObjects.GameObject[];
  // Raetsel
  private braziers!: Phaser.Physics.Arcade.StaticGroup;
  private gates: { group: string; parts: Phaser.GameObjects.GameObject[] }[] = [];
  private groupNeed = new Map<string, Set<string>>();
  private blocks: { img: Phaser.GameObjects.Image; body: Phaser.Physics.Arcade.Image; tx: number; ty: number; sx: number; sy: number; group: string; moving: boolean }[] = [];
  private resets: { x: number; y: number; on: boolean }[] = [];
  private plates: { img: Phaser.GameObjects.Image; tx: number; ty: number; group: string }[] = [];
  private locks: { key: string; flag: string; parts: Phaser.GameObjects.GameObject[]; x: number; y: number; h: number; told: boolean }[] = [];
  private arenaGate?: { x: number; y: number; h: number };
  private pushT = 0;
  private crystals!: Phaser.Physics.Arcade.StaticGroup;
  private vines!: Phaser.Physics.Arcade.StaticGroup;
  private cracks!: Phaser.Physics.Arcade.StaticGroup;
  private darkZones: { zone: Phaser.Geom.Rectangle; group: string }[] = [];
  private darkness?: Phaser.GameObjects.Image;
  private questItems: Phaser.GameObjects.Image[] = [];
  private exitNeeds = new Map<string, { flag: string; text: string; told: boolean }>();
  private regenT = 0;
  private trailT = 0;
  private toldVine = false;
  hud!: HudScene;

  constructor() { super('World'); }

  create() {
    this.enemies = []; this.softCut = []; this.signs = []; this.chests = []; this.dying = false; this.npcs = []; this.shrine = undefined; this.pendingScrolls = 0;
    this.boss = undefined; this.exits = []; this.leaving = false; this.door = undefined;
    this.gates = []; this.groupNeed = new Map(); this.blocks = []; this.plates = []; this.locks = []; this.resets = []; this.arenaGate = undefined; this.pushT = 0;
    this.darkZones = []; this.darkness = undefined; this.questItems = []; this.exitNeeds = new Map(); this.regenT = 0; this.toldVine = false; this.trailFx = undefined;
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
    this.braziers = this.physics.add.staticGroup();
    this.crystals = this.physics.add.staticGroup();
    this.vines = this.physics.add.staticGroup();
    this.cracks = this.physics.add.staticGroup();

    const objects = map.getObjectLayer('Objekte')?.objects ?? [];
    const prop = (o: Phaser.Types.Tilemaps.TiledObject, n: string) => (o.properties as { name: string; value: unknown }[] | undefined)?.find((p) => p.name === n)?.value;
    let spawnSet: false | 'first' | 'named' = false;
    for (const o of objects) {
      if (o.type === 'deco') this.addDeco(String(prop(o, 'kind')), o.x!, o.y!);
      else if (o.type === 'spawn') { if (!spawnSet || (State.spawn && o.name === State.spawn && spawnSet !== 'named')) { this.spawn.set(o.x!, o.y!); spawnSet = State.spawn && o.name === State.spawn ? 'named' : 'first'; } }
      else if (o.type === 'exit') {
        this.addExit(o.x!, o.y!, Number(prop(o, 'w') ?? 16), Number(prop(o, 'h') ?? 16), String(prop(o, 'to')), String(prop(o, 'spawn') ?? ''), prop(o, 'look') === 'cave');
        if (prop(o, 'need')) this.exitNeeds.set(String(prop(o, 'to')), { flag: String(prop(o, 'need')), text: String(prop(o, 'needtext') ?? 'Hier geht es noch nicht weiter.'), told: false });
      }
      else if (o.type === 'crystal') this.addCrystal(o.name, o.x!, o.y!, String(prop(o, 'group')), Number(prop(o, 'time') ?? 5));
      else if (o.type === 'vine') this.addVine(o.x!, o.y!);
      else if (o.type === 'crack') this.addCrack(o.name, o.x!, o.y!);
      else if (o.type === 'dark') this.darkZones.push({ zone: new Phaser.Geom.Rectangle(o.x!, o.y!, Number(prop(o, 'w')), Number(prop(o, 'h'))), group: String(prop(o, 'group')) });
      else if (o.type === 'boss') this.addBoss(o.name || 'grimmzahn', o.x!, o.y!);
      else if (o.type === 'sign') { this.addDeco('signpost', o.x! - 8, o.y! - 24); this.signs.push({ x: o.x!, y: o.y!, text: String(prop(o, 'text')), shown: false }); }
      else if (o.type === 'chest') this.addChest(o.name, o.x!, o.y!, prop(o, 'key') as string | undefined, prop(o, 'gold') === true, prop(o, 'item') as string | undefined);
      else if (o.type === 'brazier') this.addBrazier(o.name, o.x!, o.y!, String(prop(o, 'group')), prop(o, 'fire') === true);
      else if (o.type === 'gate') this.addGate(o.x!, o.y!, Number(prop(o, 'h') ?? 3), String(prop(o, 'group')));
      else if (o.type === 'block') this.addBlock(o.x!, o.y!, String(prop(o, 'group')));
      else if (o.type === 'blockreset') { this.add.image(o.x!, o.y!, 'dungeon', 12).setTint(0x80b0ff).setDepth(-5); this.resets.push({ x: o.x!, y: o.y!, on: false }); }
      else if (o.type === 'plate') this.addPlate(o.name, o.x!, o.y!, String(prop(o, 'group')));
      else if (o.type === 'lock') this.addLock(o.name, o.x!, o.y!, Number(prop(o, 'h') ?? 3), String(prop(o, 'key')));
      else if (o.type === 'arenagate') this.arenaGate = { x: o.x!, y: o.y!, h: Number(prop(o, 'h') ?? 3) };
      else if (o.type === 'npc') this.addNpc(String(prop(o, 'who') ?? 'merchant'), o.x!, o.y!);
      else if (o.type === 'shrine') this.shrine = { x: o.x!, y: o.y!, shown: false };
      else if (o.type === 'questitem') this.addQuestItem(o.name, o.x!, o.y!);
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
    this.physics.add.collider(this.arrows, [this.solids], (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow; this.windPush(ar, (ar === a ? b : a) as Phaser.Physics.Arcade.Image); this.stickArrow(ar); });
    this.physics.add.collider(this.player, [this.braziers, this.crystals, this.vines, this.cracks]);
    this.physics.add.collider(this.enemies, [this.crystals, this.vines, this.cracks]);
    this.physics.add.collider(this.arrows, this.cracks, (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow, z = (ar === a ? b : a) as Phaser.Physics.Arcade.Image; this.hitCrack(z, ar); this.stickArrow(ar); });
    this.physics.add.collider(this.arrows, this.crystals, (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow, z = (ar === a ? b : a) as Phaser.Physics.Arcade.Image; this.hitCrystal(z); this.stickArrow(ar); });
    this.physics.add.collider(this.arrows, this.vines, (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow, z = (ar === a ? b : a) as Phaser.Physics.Arcade.Image; this.hitVine(z); this.stickArrow(ar); });
    this.physics.add.collider(this.enemies, this.braziers);
    this.physics.add.collider(this.arrows, this.braziers, (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow, z = (ar === a ? b : a) as Phaser.Physics.Arcade.Image; this.lightBrazier(z); this.stickArrow(ar); });
    this.physics.add.overlap(this.arrows, this.cuttables, (a, b) => { const ar = ((a as Arrow).hitSet ? a : b) as Arrow, c = (ar === a ? b : a) as Phaser.Physics.Arcade.Image; this.cut(c); this.stickArrow(ar); });
    this.physics.add.overlap(this.arrows, this.enemies, (a, e) => (a as Arrow).hitSet ? this.arrowHit(a as Arrow, e as Enemy) : this.arrowHit(e as Arrow, a as Enemy));
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => { const en = e as Enemy; if (!en.dead && !(en instanceof Boss && en.airborne)) this.hurtPlayer(en.def.damage * (en.charging ? 1.5 : 1), en.x, en.y); });
    this.physics.add.overlap(this.player, this.shots, (_p, s) => { const sh = s as Phaser.Physics.Arcade.Image; this.hurtPlayer(2, sh.x, sh.y); sh.destroy(); });
    this.physics.add.collider(this.shots, [this.solids], (s, t) => (((s as Phaser.GameObjects.GameObject).body instanceof Phaser.Physics.Arcade.StaticBody) ? t : s).destroy());
    this.physics.add.overlap(this.player, this.pickups, (_p, k) => this.collect(k as Phaser.Physics.Arcade.Sprite));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.startFollow(this.player, true, 0.12, 0.12, 0, 8);
    cam.setRoundPixels(true);
    cam.fadeIn(400);
    const cfg = MAPS[State.map] ?? MAPS.goldhain;
    this.addAmbience(map.widthInPixels, map.heightInPixels, cfg.mood);
    Audio.music(this, cfg.music);
    this.events.on('shutdown', () => { this.persist(); UI.setBoss(null); });
    this.hud.banner(cfg.title, cfg.sub);
    this.bornAt = this.time.now;
    if (this.darkZones.length) {
      this.darkness = this.add.image(0, 0, this.darknessTexture()).setScrollFactor(0).setDepth(48000).setVisible(false);
    }
    // Alte Spielstaende: fehlende Talente nachholen
    this.whenFree(1500, () => this.offerTalents());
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
    this.player.frozen = this.dying || this.leaving;
    this.player.tick(dt, this.controls);
    const p = this.player;
    for (const e of [...this.enemies]) if (e.active && !e.dead) e.tick(dt, p.x, p.y);
    for (const s of this.softCut) {
      if (Math.abs(s.x + 8 - p.x) < 9 && Math.abs(s.y + 12 - p.y) < 8 && p.rolling && s.active) this.cutSoft(s);
    }
    for (const s of this.signs) {
      const near = Math.abs(s.x - p.x) < 16 && Math.abs(s.y + 8 - p.y) < 18;
      if (near && !s.shown) { s.shown = true; this.hud.dialog(s.text); }
      if (!near && Math.abs(s.x - p.x) + Math.abs(s.y - p.y) > 40) s.shown = false;
    }
    for (const m of this.npcs) {
      const near = Math.abs(m.x - p.x) < 15 && Math.abs(m.y + 6 - p.y) < 15;
      if (near && !m.shown) { m.shown = true; this.talkTo(m.who); }
      if (!near && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) > 40) m.shown = false;
    }
    const sh = this.shrine;
    if (sh) {
      const near = Math.abs(sh.x - p.x) < 18 && p.y > sh.y && p.y - sh.y < 26;
      if (near && !sh.shown) { sh.shown = true; this.useShrine(); }
      if (!near && Math.abs(sh.x - p.x) + Math.abs(sh.y - p.y) > 50) sh.shown = false;
    }
    for (const q of this.questItems) if (q.active && Math.abs(q.x - p.x) < 11 && Math.abs(q.y - p.y + 4) < 11) this.pickQuestItem(q);
    if (!this.leaving && this.time.now - this.bornAt > 600) {
      for (const x of this.exits) {
        const need = this.exitNeeds.get(x.to);
        const inside = x.zone.contains(p.x, p.y);
        if (inside && need && !State.has(need.flag)) {
          if (!need.told) { need.told = true; this.hud.dialog(need.text); }
          // Zurueck ins KartenInnere schieben
          const body = p.body as Phaser.Physics.Arcade.Body, wb = this.physics.world.bounds, z = x.zone;
          if (z.width > z.height) body.reset(p.x, z.centerY < wb.centerY ? z.bottom + 4 : z.top - 4);
          else body.reset(z.centerX < wb.centerX ? z.right + 4 : z.left - 4, p.y);
          continue;
        }
        if (need && !inside && Phaser.Math.Distance.Between(p.x, p.y, x.zone.centerX, x.zone.centerY) > 90) need.told = false;
        if (inside) { this.leaveTo(x.to, x.spawn); break; }
      }
    }
    if (this.boss && !this.boss.dead && this.boss.phase !== 'sleep') UI.setBoss(BOSSES[this.boss.id]?.name ?? 'Boss', this.boss.hp / this.boss.maxHp);
    this.updatePuzzles(dt);
    this.updateDark();
    Audio.enforce();
    this.updateTrails(dt);
    if (State.stats.hpRegen > 0 && State.hp < State.stats.maxHp && !this.dying) {
      this.regenT += dt;
      if (this.regenT >= 10) { this.regenT = 0; State.hp = Math.min(State.stats.maxHp, State.hp + State.stats.hpRegen); this.floatText(p.x, p.y - 26, '+♥', '#ff9aa8'); }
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

  private addChest(id: string, x: number, y: number, key?: string, gold = false, item?: string) {
    const open = State.chests.includes(id);
    const s = this.add.sprite(x, y + 4, gold ? 'bigchest' : 'chest', open ? 1 : 0).setOrigin(0.5, 1).setDepth(y + 4);
    if (gold && !open) {
      const glow = this.add.ellipse(x, y + 2, 26, 9, 0xffd060, 0.3).setDepth(y - 1);
      this.tweens.add({ targets: glow, alpha: 0.05, duration: 800, yoyo: true, repeat: -1 });
      s.setData('glow', glow);
    }
    const z = this.solids.create(x, y - 2, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(14, 8).refreshBody();
    if (!open) this.tweens.add({ targets: s, y: y + 3, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
    this.chests.push({ sprite: s, id, open, key, gold, item });
  }

  private animateWater(layer: Phaser.Tilemaps.TilemapLayer) {
    this.tweens.addCounter({ from: 0, to: 1, duration: 1800, yoyo: true, repeat: -1, onUpdate: (tw) => layer.setAlpha(0.9 + 0.1 * (tw.getValue() ?? 0)) });
  }

  private addAmbience(w: number, h: number, mood: Mood) {
    if (mood === 'swamp') {
      // Gruenlicher Nebel, langsam ziehende Schwaden, Gluehwuermchen
      // Gedaempfte, gruenblaue Farben, dazu Nebel
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x0c2a22, 0.4).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
      this.add.particles(0, 0, 'glow', {
        x: { min: -40, max: w }, y: { min: 0, max: h }, lifespan: 9000, speedX: { min: 4, max: 12 }, speedY: { min: -2, max: 2 },
        scale: { start: 4, end: 7 }, tint: 0xd8e8d8, alpha: { start: 0.3, end: 0 }, frequency: 60, quantity: 1,
      }).setDepth(49500);
      this.add.particles(0, 0, 'glow', {
        x: { min: 0, max: w }, y: { min: 0, max: h }, lifespan: 3000, speedX: { min: -8, max: 8 }, speedY: { min: -8, max: 8 },
        scale: { start: 0.25, end: 0.1 }, tint: 0xd0ff80, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', frequency: 140, quantity: 1,
      }).setDepth(50000);
      return;
    }
    if (mood === 'beach') {
      // Warmes Sonnenlicht, glitzernde Funken ueber dem Wasser, Wellenrauschen
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0xffd890, 0.08).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
      this.add.particles(0, 0, 'glow', {
        x: { min: 0, max: w }, y: { min: h * 0.55, max: h }, lifespan: 900, scale: { start: 0.25, end: 0 }, tint: 0xffffff,
        alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', frequency: 60, quantity: 1,
      }).setDepth(50000);
      const wave = () => { if (this.scene.isActive()) { Audio.sfx(this, 'sfx-wave', 0.18); this.time.delayedCall(Phaser.Math.Between(5000, 9000), wave); } };
      this.time.delayedCall(1500, wave);
      return;
    }
    if (mood === 'desert') {
      // Gleissende Hitze und treibender Sand
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0xffb060, 0.1).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
      this.add.particles(0, 0, 'glow', {
        x: { min: -60, max: w }, y: { min: 0, max: h }, lifespan: 2600, speedX: { min: 40, max: 80 }, speedY: { min: -4, max: 6 },
        scale: { start: 0.18, end: 0.05 }, tint: 0xffe0a0, alpha: { start: 0.8, end: 0 }, frequency: 50, quantity: 1,
      }).setDepth(50000);
      return;
    }
    if (mood === 'volcano' || mood === 'sun') {
      // Glutkrater: rotes Glimmen und aufsteigende Funken. Sonnentempel: goldenes Licht
      const lava = mood === 'volcano';
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, lava ? 0x3a0800 : 0x2a1800, lava ? 0.35 : 0.25).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
      this.add.particles(0, 0, 'glow', {
        x: { min: 0, max: w }, y: { min: 0, max: h }, lifespan: 3000, speedY: { min: -24, max: -8 }, speedX: { min: -6, max: 6 },
        scale: { start: 0.22, end: 0 }, tint: lava ? 0xff7030 : 0xffe080, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', frequency: lava ? 90 : 160, quantity: 1,
      }).setDepth(50000);
      return;
    }
    if (mood === 'temple') {
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x0a2418, 0.4).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
      this.add.particles(0, 0, 'glow', {
        x: { min: 0, max: w }, y: { min: 0, max: h }, lifespan: 4000, speedY: { min: -10, max: -3 }, speedX: { min: -3, max: 3 },
        scale: { start: 0.2, end: 0 }, tint: 0x80ffb0, alpha: { start: 0.7, end: 0 }, blendMode: 'ADD', frequency: 200, quantity: 1,
      }).setDepth(50000);
      return;
    }
    if (mood === 'cave') {
      // Dunkel, mit Staub in der Luft
      this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x100818, 0.35).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
      this.add.particles(0, 0, 'leaf', {
        x: { min: 0, max: w }, y: { min: 0, max: h }, lifespan: 5000, speedX: { min: -4, max: 4 }, speedY: { min: -3, max: 3 },
        frame: [0], scale: 0.25, tint: 0xa090b0, alpha: { start: 0.5, end: 0 }, frequency: 180, quantity: 1,
      }).setDepth(50000);
      return;
    }
    // Lichtschimmer und fallende Blaetter
    this.add.particles(0, 0, 'leaf', {
      x: { min: 0, max: w }, y: { min: -10, max: h }, lifespan: 6000, speedX: { min: -12, max: 6 }, speedY: { min: 6, max: 18 },
      frame: [0, 1, 2, 3, 4, 5], rotate: { min: 0, max: 360 }, alpha: { start: 0.9, end: 0 }, frequency: 220, quantity: 1,
    }).setDepth(50000);
    this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0xffe6a0, 0.06).setOrigin(0, 0).setScrollFactor(0).setDepth(49000);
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
    const S = State.stats;
    const a = this.arrows.create(x, y, 'arrow') as Arrow;
    a.pierce = S.pierce; a.bounce = S.bounce; a.hitSet = new Set();
    a.crit = Math.random() < S.crit;
    // Je staerker, desto groesser und farbiger der Pfeil
    const power = S.dmg * S.dmgMul;
    a.setScale(Math.min(1.7, 1 + (power - 2) * 0.09) * (a.crit ? 1.15 : 1));
    a.trail = a.crit ? ARROW_TINT.crit : S.bomb ? 0xff7050 : S.fire ? ARROW_TINT.fire : S.frost ? ARROW_TINT.frost : S.poison ? ARROW_TINT.poison : State.has('windpfeile') ? ARROW_TINT.wind : power >= 4 ? 0xffffff : 0;
    if (a.trail) a.setTint(a.trail === 0xffffff ? 0xfff4e0 : a.trail);
    a.setRotation(ang).setDepth(y + 20);
    const sp = PLAYER.arrowSpeed * (0.8 + S.range * 0.2);
    (a.body as Phaser.Physics.Arcade.Body).setSize(5, 5).setVelocity(Math.cos(ang) * sp, Math.sin(ang) * sp);
    this.time.delayedCall(PLAYER.arrowLife * 1000 * S.range, () => a.active && a.destroy());
  }

  /** Leuchtspur hinter staerkeren Pfeilen (ein gemeinsamer Partikel-Emitter, schont das Handy). */
  private trailFx?: Phaser.GameObjects.Particles.ParticleEmitter;
  private updateTrails(dt: number) {
    this.trailT += dt;
    if (this.trailT < 0.03) return;
    this.trailT = 0;
    if (!this.trailFx) this.trailFx = this.add.particles(0, 0, 'glow', { lifespan: 260, scale: { start: 0.45, end: 0 }, alpha: { start: 0.8, end: 0 }, blendMode: 'ADD', emitting: false }).setDepth(54000);
    for (const o of this.arrows.getChildren() as Arrow[]) {
      if (!o.active || !o.trail || !o.body?.enable) continue;
      this.trailFx.particleTint = o.trail;
      this.trailFx.emitParticleAt(o.x - Math.cos(o.rotation) * 4, o.y - Math.sin(o.rotation) * 4, o.crit ? 2 : 1);
    }
  }

  /** Windpfeile: ein getroffener Steinblock rutscht ein Feld in Flugrichtung. */
  private windPush(a: Arrow, target: Phaser.Physics.Arcade.Image) {
    if (!State.has('windpfeile') || !a.active || !a.body?.enable) return;
    const b = this.blocks.find((q) => q.body === target);
    if (!b || b.moving) return;
    // Flugrichtung aus der Drehung (die Physik hat die Geschwindigkeit beim Aufprall schon genullt)
    const cx = Math.cos(a.rotation), cy = Math.sin(a.rotation);
    const dx = Math.abs(cx) >= Math.abs(cy) ? Math.sign(cx) : 0, dy = dx ? 0 : Math.sign(cy);
    const p = this.add.particles(a.x, a.y, 'glow', { tint: ARROW_TINT.wind, lifespan: 300, speed: { min: 20, max: 50 }, scale: { start: 0.3, end: 0 }, blendMode: 'ADD', emitting: false }).setDepth(55000);
    p.explode(6);
    this.time.delayedCall(400, () => p.destroy());
    this.moveBlock(b, dx, dy);
  }

  private stickArrow(a: Arrow) {
    if (!a.active || !a.body?.enable) return;
    (a.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0).enable = false;
    this.tweens.add({ targets: a, alpha: 0, delay: 300, duration: 300, onComplete: () => a.destroy() });
  }

  private arrowHit(a: Arrow, e: Enemy) {
    if (!a.active || !a.body?.enable || e.dead || a.hitSet.has(e)) return;
    a.hitSet.add(e);
    const S = State.stats, crit = a.crit;
    if (S.frost) e.slowT = 2;
    if (S.poison || S.fire) { e.poisonT = S.dotTime; e.poisonDps = S.poison + (S.fire ? 1 : 0); }
    const boss = e instanceof Boss;
    const weak = boss && e.id === 'quakmor' && S.fire ? 1.4 : 1;
    const dmg = Math.max(1, Math.round((S.dmg + (S.fire ? 1 : 0)) * S.dmgMul * (crit ? S.critMul : 1) * (boss ? S.bossMul * weak : 1)));
    const fx = a.x - Math.cos(a.rotation) * 10, fy = a.y - Math.sin(a.rotation) * 10;
    this.damageEnemy(e, dmg, fx, fy, crit);
    if (!boss && State.has('windpfeile')) e.shove(fx, fy, 260);
    if (crit) { this.sparkle(e.x, e.y - 10, ARROW_TINT.crit); if (S.critHeal && State.hp < S.maxHp) State.hp += 1; }
    if (S.boom > 0 && Math.random() < S.boom) this.explode(a.x, a.y, Math.max(1, Math.round(S.dmg * S.dmgMul)));
    else if (S.bomb) this.explode(a.x, a.y, Math.max(1, Math.round(dmg * 0.5)), e);
    if (a.bounce > 0) {
      // Abpraller: zum naechsten Gegner, den der Pfeil noch nicht getroffen hat
      let best: Enemy | null = null, bd = 90 * 90;
      for (const o of this.enemies) { if (o.dead || a.hitSet.has(o)) continue; const d = Phaser.Math.Distance.Squared(a.x, a.y, o.x, o.y - 7); if (d < bd) { bd = d; best = o; } }
      if (best) {
        a.bounce--;
        const ang = Phaser.Math.Angle.Between(a.x, a.y, best.x, best.y - 7), sp = PLAYER.arrowSpeed * (0.8 + S.range * 0.2);
        a.setRotation(ang); (a.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(ang) * sp, Math.sin(ang) * sp);
        return;
      }
    }
    if (a.pierce-- <= 0) a.destroy();
  }

  private sparkle(x: number, y: number, tint: number) {
    const p = this.add.particles(x, y, 'glow', { tint, lifespan: 350, speed: { min: 20, max: 60 }, scale: { start: 0.4, end: 0 }, blendMode: 'ADD', emitting: false }).setDepth(55000);
    p.explode(6);
    this.time.delayedCall(450, () => p.destroy());
  }

  /** Sprengspitze: Flaechenschaden um den Treffer. */
  private explode(x: number, y: number, dmg: number, skip?: Enemy) {
    Audio.sfx(this, 'sfx-boom', 0.4);
    const ring = this.add.circle(x, y, 6, 0xffb040, 0.6).setDepth(55000).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, radius: 30, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
    for (const e of [...this.enemies]) if (!e.dead && e !== skip && Phaser.Math.Distance.Between(x, y, e.x, e.y - 7) < 32) this.damageEnemy(e, dmg, x, y, false, '#ffb040');
    for (const c of [...this.cracks.getChildren()] as Phaser.Physics.Arcade.Image[]) if (c.active && State.stats.bomb && Phaser.Math.Distance.Between(x, y, c.x, c.y) < 30) this.breakCrack(c);
  }

  private damageEnemy(e: Enemy, dmg: number, fx: number, fy: number, crit = false, color?: string) {
    const killed = e.hit(dmg, fx, fy, color ? 0 : 140);
    this.floatText(e.x, e.y - 18, String(dmg), color ?? (crit ? '#ffe040' : '#ffffff'));
    Audio.sfx(this, 'sfx-hit', 0.35);
    if (killed) this.killEnemy(e);
  }

  private killEnemy(e: Enemy) {
    if (e instanceof Boss) { this.killBoss(e); return; }
    e.dead = true;
    Audio.sfx(this, 'sfx-kill', 0.45);
    this.add.sprite(e.x, e.y - 8, 'smoke').setDepth(e.y + 1).play('smoke').once('animationcomplete', (_a: unknown, _f: unknown, s: Phaser.GameObjects.Sprite) => s.destroy());
    const d = e.def, luck = 1 + State.stats.luck;
    const coins = Phaser.Math.Between(d.gold[0], d.gold[1]);
    for (let i = 0; i < coins; i++) this.drop('coin', e.x, e.y - 4);
    if (Math.random() < d.heartChance * luck) this.drop('heart', e.x, e.y - 4);
    if (State.stats.killHaste) this.player.hasteT = 3;
    if (Math.random() < State.stats.vamp) { State.hp = Math.min(State.stats.maxHp, State.hp + 2); Audio.sfx(this, 'sfx-heart', 0.4); }
    this.gainXp(d.xp, e.x, e.y - 20);
    if (e.kind === 'schleim' && State.has('quest-schleim') && !State.has('schleim-done')) {
      const n = Math.min(8, State.count('schleim'));
      this.hud.toast(n >= 8 ? 'Konrads Auftrag erfüllt! Zurück nach Mondhain.' : `Moorschleime: ${n} / 8`);
      if (n >= 8) State.flag('schleim-erledigt');
    }
    if (e.kind === 'skorpion' && State.has('quest-spinnen') && !State.has('spinnen-done')) {
      const n = Math.min(10, State.count('spinnen'));
      this.hud.toast(n >= 10 ? 'Hamids Auftrag erfüllt! Zurück zur Karawane.' : `Sandspinnen: ${n} / 10`);
      if (n >= 10) State.flag('spinnen-erledigt');
    }
    e.destroy();
    this.removeEnemy(e);
  }

  /** Gegner aus der Liste nehmen (dieselbe Liste bleibt, die Kollisionen kennen sie). */
  private removeEnemy(e: Enemy) { const i = this.enemies.indexOf(e); if (i >= 0) this.enemies.splice(i, 1); }

  private enemyShot(e: Enemy, tx: number, ty: number) {
    const ang = Phaser.Math.Angle.Between(e.x, e.y - 8, tx, ty);
    const s = this.shots.create(e.x, e.y - 8, 'arrow') as Phaser.Physics.Arcade.Image;
    s.setRotation(ang).setTint(e.kind === 'kappa' ? 0x60c0ff : e.kind === 'oktopus' ? 0x402850 : e.kind === 'flammling' ? 0xff6020 : 0xd08040).setDepth(e.y + 20);
    (s.body as Phaser.Physics.Arcade.Body).setSize(5, 5).setVelocity(Math.cos(ang) * 120, Math.sin(ang) * 120);
    this.time.delayedCall(1600, () => s.active && s.destroy());
  }

  private hurtPlayer(dmg: number, fx: number, fy: number) {
    if (this.dying) return;
    this.player.hurt(Math.round(dmg), fx, fy);
  }

  private die() {
    this.dying = true;
    Audio.silence();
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
    // Nach 12 s: 4 s lang blinken (8-mal), dann verschwinden.
    this.time.delayedCall(12000, () => s.active && this.tweens.add({ targets: s, alpha: 0.15, duration: 250, yoyo: true, repeat: 7, onComplete: () => s.destroy() }));
  }

  private collect(s: Phaser.Physics.Arcade.Sprite) {
    if (!s.active || this.time.now - (s.getData('born') as number) < 350) return;
    if (s.getData('kind') === 'coin') { State.gold += 1; Audio.sfx(this, 'sfx-coin', 0.3); }
    else { State.hp = Math.min(State.stats.maxHp, State.hp + 4); Audio.sfx(this, 'sfx-heart', 0.4); }
    s.destroy();
  }

  private addNpc(who: string, x: number, y: number) {
    this.add.ellipse(x, y + 7, 11, 4, 0x000000, 0.3).setDepth(y);
    const spr = this.add.sprite(x, y + 8, who === 'merchant' ? 'bartmann' : `npc-${who}`, 0).setOrigin(0.5, 1).setDepth(y + 8);
    spr.play(who === 'merchant' ? 'bartmann-idle' : `npc-${who}-idle`);
    spr.anims.setProgress(Math.random());
    const z = this.solids.create(x, y + 4, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(10, 6).refreshBody();
    this.npcs.push({ who, x, y, shown: false });
  }

  /** Mehrere Dialogseiten nacheinander, mit Gesicht. */
  private talk(pages: string[], face?: string, then?: () => void) {
    const [first, ...rest] = pages;
    if (!first) { then?.(); return; }
    this.hud.dialog(first, () => this.time.delayedCall(60, () => this.talk(rest, face, then)), face);
  }

  private talkTo(who: string) {
    if (who === 'merchant') { this.openShop(); return; }
    const def = NPCS[who]; if (!def) return;
    const t = def.talk();
    this.talk(t.pages, `assets/hero/face-${who}.png`, () => {
      if (t.then === 'land1') {
        State.flag('land1-done'); State.flag('quest-sumpf');
        Audio.music(this, 'music-victory');
        this.time.delayedCall(300, () => UI.ending('Land 1 geschafft!', 'Der erste Mondsplitter ist zurück in Mondhain.\n\nWeiter geht es in Land 2: Die Nebelsümpfe liegen südlich vom Dorf. Bertram hat dir den Weg freigegeben.', () => { Audio.music(this, 'music-mondhain'); this.hud.toast('Ziel: Die Nebelsümpfe im Süden'); }));
      }
      if (t.then === 'land2') {
        State.flag('land2-done'); State.flag('quest-kueste');
        Audio.music(this, 'music-victory');
        this.time.delayedCall(300, () => UI.ending('Land 2 geschafft!', 'Zwei Mondsplitter leuchten wieder in Mondhain.\n\nWeiter geht es in Land 3: Die Sonnenküste liegt westlich vom Dorf. Dort soll der dritte Splitter in einer Korallengrotte liegen.', () => { Audio.music(this, 'music-mondhain'); this.hud.toast('Ziel: Die Sonnenküste im Westen'); }));
      }
      if (t.then === 'land3') {
        State.flag('land3-done');
        Audio.music(this, 'music-victory');
        this.time.delayedCall(300, () => UI.ending('Land 3 geschafft!', 'Drei Mondsplitter leuchten wieder in Mondhain.\n\nWeiter geht es in Land 4: Die Glutwüste liegt nördlich vom Goldhainwald. Dort soll ein Sturmtengu den vierten Splitter hüten.', () => { Audio.music(this, 'music-mondhain'); this.hud.toast('Ziel: Die Glutwüste nördlich vom Wald'); }));
      }
      if (t.then === 'land4') {
        State.flag('land4-done');
        Audio.music(this, 'music-victory');
        this.time.delayedCall(300, () => this.finalEnding());
      }
      if (t.then === 'quest-kelche') { State.flag('quest-kelche'); this.hud.toast('Neue Aufgabe: 3 Goldkelche für Samira'); }
      if (t.then === 'kelche-reward') {
        State.flag('kelche-done'); State.gold += 100;
        Audio.sfx(this, 'sfx-powerup', 0.6);
        this.hud.toast('+100 Gold und ein Talent von Samira');
        this.time.delayedCall(400, () => this.hud.choose('Samiras Segen: ein Extra-Talent', rollTalents(State.talents), (id) => { State.counts.bonusTalent = (State.counts.bonusTalent ?? 0) + 1; State.addTalent(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); }, true));
      }
      if (t.then === 'quest-spinnen') { State.flag('quest-spinnen'); State.counts.spinnen = 0; this.hud.toast('Neue Aufgabe: 10 Sandspinnen besiegen'); }
      if (t.then === 'spinnen-reward') { State.flag('spinnen-done'); this.reward(120, 'Hamids Dank'); }
      if (t.then === 'ngplus') this.time.delayedCall(200, () => this.offerNewGamePlus());
      if (t.then === 'quest-perlen') { State.flag('quest-perlen'); this.hud.toast('Neue Aufgabe: 3 Perlen für Fischer Ole'); }
      if (t.then === 'perlen-reward') { State.flag('perlen-done'); this.reward(80, 'Oles Dank'); }
      if (t.then === 'quest-katze') { State.flag('quest-katze'); this.hud.toast('Neue Aufgabe: Lios Katze Mimi finden'); }
      if (t.then === 'katze-reward') { State.flag('katze-done'); this.reward(30, 'Lios Dank'); }
      if (t.then === 'quest-schleim') { State.flag('quest-schleim'); State.counts.schleim = 0; this.hud.toast('Neue Aufgabe: 8 Moorschleime besiegen'); }
      if (t.then === 'schleim-reward') { State.flag('schleim-done'); this.reward(60, 'Konrads Dank'); }
      if (t.then === 'quest-blueten') { State.flag('quest-blueten'); this.hud.toast('Neue Aufgabe: 3 Irrlichtblüten für Morla'); }
      if (t.then === 'blueten-reward') {
        State.flag('blueten-done'); State.gold += 50;
        Audio.sfx(this, 'sfx-powerup', 0.6);
        this.hud.toast('+50 Gold und ein Talent von Morla');
        this.time.delayedCall(400, () => this.hud.choose('Morlas Zauber: ein Extra-Talent', rollTalents(State.talents), (id) => { State.counts.bonusTalent = (State.counts.bonusTalent ?? 0) + 1; State.addTalent(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); }, true));
      }
      if (t.then === 'sumpf') { State.flag('quest-sumpf'); this.hud.toast('Ziel: Die Nebelsümpfe im Süden'); }
      if (t.then === 'intro') { State.flag('intro'); this.hud.toast('Ziel: Grimmzahns Höhle im Osten'); }
      if (t.then === 'quest-ring') { State.flag('quest-ring'); this.hud.toast('Neue Aufgabe: Hildes Mondring finden'); }
      if (t.then === 'ring-reward') { State.flag('ring-done'); this.reward(40, 'Hildes Dank'); }
      this.persist();
    });
  }

  /** Ende der Testversion: Dank und New Game+. */
  private finalEnding() {
    const ng = State.ngp < 10;
    UI.ending(`Land ${FINAL_LAND} geschafft!`, `Vier Mondsplitter leuchten wieder in Mondhain. Der Mondstein ist zur Hälfte heil!\nDanke fürs Testen! Land 5 kommt bald.${ng ? `\n\nNew Game+ ${State.ngp + 1}: Alles beginnt von vorn, aber Stufe, Talente, Verbesserungen und Gold bleiben. Gegner werden pro Stufe 2 %, Bosse 10 % stärker.` : '\n\nDu hast New Game+ 10 gemeistert. Respekt!'}`,
      () => Audio.music(this, 'music-mondhain'), ng ? { label: `New Game+ ${State.ngp + 1} starten`, onClick: () => this.startNewGamePlus() } : undefined);
  }

  private offerNewGamePlus() {
    if (State.ngp >= 10) { this.hud.toast('New Game+ 10 geschafft. Mehr geht nicht!'); return; }
    UI.ending(`New Game+ ${State.ngp + 1}?`, 'Die Welt, alle Truhen, Bosse und Aufgaben beginnen von vorn.\nStufe, Talente, Verbesserungen und Gold nimmst du mit.\nGegner werden 2 %, Bosse 10 % stärker als jetzt.',
      () => {}, { label: `New Game+ ${State.ngp + 1} starten`, onClick: () => this.startNewGamePlus() });
  }

  private startNewGamePlus() {
    this.leaving = true;
    this.player.frozen = true;
    Audio.sfx(this, 'sfx-powerup', 0.7);
    this.cameras.main.flash(300, 255, 255, 255);
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => { State.startNewGamePlus(); this.scene.restart(); });
  }

  /** Belohnung fuer eine Nebenaufgabe: Gold und eine Verbesserung. */
  private reward(gold: number, title: string) {
    State.gold += gold;
    Audio.sfx(this, 'sfx-powerup', 0.6);
    this.hud.toast(`+${gold} Gold`);
    this.time.delayedCall(400, () => this.hud.choose(title, rollChoices(State.ups, State.stats.chestChoices), (id) => { State.addUpgrade(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); }));
  }

  private useShrine() {
    State.hp = State.stats.maxHp;
    this.player.energy = PLAYER.energyMax;
    Audio.sfx(this, 'sfx-powerup', 0.6);
    const sh = this.shrine!;
    const p = this.add.particles(sh.x, sh.y - 6, 'fire', { frame: [0, 1, 2], tint: 0x9fd8ff, lifespan: 700, speed: { min: 10, max: 35 }, angle: { min: 240, max: 300 }, scale: { start: 0.7, end: 0 }, quantity: 14, emitting: false }).setDepth(sh.y + 40);
    p.explode(14);
    this.time.delayedCall(900, () => p.destroy());
    this.persist();
    this.hud.toast('Mondschrein: Herzen aufgefüllt, Spiel gespeichert');
  }

  private addQuestItem(id: string, x: number, y: number) {
    if (State.has(id)) return;
    // Die Katze taucht erst auf, wenn Lio nach ihr fragt
    if (id === 'katze' && !State.has('quest-katze')) return;
    let img: Phaser.GameObjects.Image;
    let glowCol = 0xc0a0ff;
    if (id === 'katze') {
      const c = this.add.sprite(x, y, 'cat', 0).setDepth(y + 4); c.play('cat-sleep'); img = c;
      const zz = crispText(this, x + 8, y - 12, 'z', { fontFamily: 'Pixel', fontSize: '8px', color: '#ffffff', stroke: '#000000', strokeThickness: 2 }).setDepth(y + 5);
      this.tweens.add({ targets: zz, y: y - 18, alpha: 0, duration: 1400, repeat: -1 });
      c.setData('extra', zz);
      glowCol = 0xffe0a0;
    } else if (id.startsWith('bluete')) {
      const tex = this.textures.get('tiles-nature');
      if (!tex.has('deco-flower_white')) tex.add('deco-flower_white', 0, 6 * 16, 11 * 16, 16, 16);
      img = this.add.image(x, y, 'tiles-nature', 'deco-flower_white').setTint(0x9ff0ff).setDepth(y + 4);
      glowCol = 0x80f0ff;
    } else if (id.startsWith('perle')) {
      img = this.add.image(x, y, 'glow').setScale(0.55).setTint(0xfff0f8).setDepth(y + 4);
      glowCol = 0xffc0e0;
    } else if (id.startsWith('kelch')) {
      img = this.add.image(x, y, 'kelch').setScale(0.8).setDepth(y + 4);
      this.tweens.add({ targets: img, y: y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      glowCol = 0xffd060;
    } else if (id === 'flaschenpost') {
      img = this.add.image(x, y, 'bottle').setDepth(y + 4).setRotation(0.6);
      this.tweens.add({ targets: img, rotation: 0.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      glowCol = 0x80e0ff;
    } else {
      img = this.add.image(x, y, 'ring').setScale(0.6).setDepth(y + 4);
      this.tweens.add({ targets: img, y: y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    img.setData('id', id);
    const glow = this.add.ellipse(x, y + 5, 14, 6, glowCol, 0.35).setDepth(y);
    this.tweens.add({ targets: glow, alpha: 0.1, duration: 700, yoyo: true, repeat: -1 });
    img.setData('glow', glow);
    this.questItems.push(img);
  }

  private pickQuestItem(img: Phaser.GameObjects.Image) {
    const id = img.getData('id') as string;
    State.flag(id);
    (img.getData('glow') as Phaser.GameObjects.Ellipse).destroy();
    (img.getData('extra') as Phaser.GameObjects.GameObject | undefined)?.destroy();
    img.destroy();
    Audio.sfx(this, 'sfx-unlock', 0.6);
    this.persist();
    if (id === 'ring') this.hud.dialog(State.has('quest-ring') ? 'Hildes Mondring\nDa ist er! Hilde in Mondhain wird sich freuen.' : 'Ein Ring mit Mondstein\nEr sieht wertvoll aus. Vielleicht vermisst ihn jemand in Mondhain.');
    else if (id === 'katze') this.hud.dialog('Mimi\nDie Katze schnurrt und klettert in deine Tasche. Ab nach Hause zu Lio!');
    else if (id.startsWith('perle')) {
      const n = ['perle1', 'perle2', 'perle3'].filter((b) => State.has(b)).length;
      this.hud.dialog(`Perle (${n} / 3)\n${n >= 3 ? 'Alle drei! Fischer Ole wartet an seinem Steg.' : 'Eine schimmernde Perle. Fischer Ole sucht davon drei.'}`);
    }
    else if (id === 'flaschenpost') this.hud.dialog('Flaschenpost\nEine alte Karte: „Mein Schatz liegt hinter der rissigen Wand im Nordwesten der Küste. Nur Feuer und Donner öffnen sie.“ Gezeichnet: Käpt\'n Rotbart');
    else if (id.startsWith('kelch')) {
      const n = ['kelch1', 'kelch2', 'kelch3'].filter((b) => State.has(b)).length;
      this.hud.dialog(`Goldkelch (${n} / 3)\n${n >= 3 ? 'Alle drei! Samira wartet an der Oase.' : 'Ein schwerer, goldener Kelch voller Sand. Samira an der Oase sucht davon drei.'}`);
    }
    else if (id.startsWith('bluete')) {
      const n = ['bluete1', 'bluete2', 'bluete3'].filter((b) => State.has(b)).length;
      this.hud.dialog(`Irrlichtblüte (${n} / 3)\n${n >= 3 ? 'Alle drei! Morla wartet in ihrer Hütte im Sumpf.' : 'Sie leuchtet kalt und blau. Morla sucht davon drei.'}`);
    }
  }

  /** Fahrender Haendler: Gold gegen Traenke, Herzstuecke und Schriftrollen. */
  private openShop() {
    const icon = (n: string) => `assets/pack/icons/${n}.png`;
    const scrollPrice = () => 40 + 20 * State.shop.scroll;
    const items = () => [
      { id: 'potion', name: 'Heiltrank', desc: 'Füllt alle Herzen auf.', price: 15, icon: icon('potion'), soldOut: State.hp >= State.stats.maxHp ? 'Herzen voll' : undefined },
      { id: 'energy', name: 'Energietrank', desc: 'Füllt die Energie für Rolle und Hagel.', price: 10, icon: icon('energypot'), soldOut: this.player.energy >= PLAYER.energyMax ? 'Energie voll' : undefined },
      { id: 'heart', name: 'Herzstück', desc: '+1 Herz für immer (höchstens 3).', price: 60, icon: icon('heartpiece'), soldOut: State.shop.heart >= 3 ? 'Ausverkauft' : undefined },
      { id: 'scroll', name: 'Schriftrolle der Kunst', desc: 'Eine Verbesserung wählen, wie bei einer Truhe.', price: scrollPrice(), icon: icon('scroll') },
    ];
    this.hud.shop('Ältester Bartmann', '„Ah, Nyra! Gold gegen gute Ware, wie immer.“', () => ({ gold: State.gold, items: items() }), (id) => {
      const it = items().find((i) => i.id === id)!;
      if (State.gold < it.price || it.soldOut) return;
      State.gold -= it.price;
      if (id === 'potion') State.hp = State.stats.maxHp;
      if (id === 'energy') this.player.energy = PLAYER.energyMax;
      if (id === 'heart') { State.shop.heart++; State.recalc(); State.hp = Math.min(State.stats.maxHp, State.hp + 4); }
      if (id === 'scroll') { State.shop.scroll++; this.pendingScrolls++; }
      Audio.sfx(this, 'sfx-coin', 0.5);
      this.persist();
    }, () => this.nextScroll());
  }

  private nextScroll() {
    if (this.pendingScrolls <= 0) return;
    this.pendingScrolls--;
    this.hud.choose('Schriftrolle der Kunst', rollChoices(State.ups), (id) => { State.addUpgrade(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); this.nextScroll(); });
  }

  private openChest(c: Chest) {
    c.open = true;
    this.tweens.killTweensOf(c.sprite);
    c.sprite.setFrame(1);
    (c.sprite.getData('glow') as Phaser.GameObjects.Ellipse | undefined)?.destroy();
    State.chests.push(c.id);
    Audio.sfx(this, 'sfx-chest', 0.5);
    if (c.item === 'bombenpfeile') {
      State.flag('bombenpfeile'); State.recalc();
      this.persist();
      const k = this.add.image(c.sprite.x, c.sprite.y - 16, 'arrow').setScale(2).setRotation(-Math.PI / 2).setTint(0xff7050).setDepth(60000);
      this.tweens.add({ targets: k, y: k.y - 12, duration: 600, ease: 'Sine.Out', onComplete: () => this.tweens.add({ targets: k, alpha: 0, delay: 800, duration: 300, onComplete: () => k.destroy() }) });
      Audio.sfx(this, 'sfx-powerup', 0.7);
      this.time.delayedCall(500, () => this.hud.dialog('Bombenpfeile!\nJeder Treffer explodiert und erwischt Gegner in der Nähe. Rissige Wände fliegen damit in die Luft!'));
      return;
    }
    if (c.item === 'windpfeile') {
      State.flag('windpfeile'); State.recalc();
      this.persist();
      const k = this.add.image(c.sprite.x, c.sprite.y - 16, 'arrow').setScale(2).setRotation(-Math.PI / 2).setTint(ARROW_TINT.wind).setDepth(60000);
      this.tweens.add({ targets: k, y: k.y - 12, duration: 600, ease: 'Sine.Out', onComplete: () => this.tweens.add({ targets: k, alpha: 0, delay: 800, duration: 300, onComplete: () => k.destroy() }) });
      Audio.sfx(this, 'sfx-powerup', 0.7);
      this.time.delayedCall(500, () => this.hud.dialog('Windpfeile!\nDeine Pfeile tragen jetzt einen Sturmstoß: Gegner werden zurückgeworfen, und Steinblöcke rutschen ein Feld weiter, wenn du sie triffst. Auch über Wasser!'));
      return;
    }
    if (c.item === 'feuerpfeile') {
      State.flag('feuerpfeile'); State.recalc();
      this.persist();
      const k = this.add.image(c.sprite.x, c.sprite.y - 16, 'arrow').setScale(2).setRotation(-Math.PI / 2).setTint(ARROW_TINT.fire).setDepth(60000);
      this.tweens.add({ targets: k, y: k.y - 12, duration: 600, ease: 'Sine.Out', onComplete: () => this.tweens.add({ targets: k, alpha: 0, delay: 800, duration: 300, onComplete: () => k.destroy() }) });
      Audio.sfx(this, 'sfx-powerup', 0.7);
      this.time.delayedCall(500, () => this.hud.dialog('Feuerpfeile!\nDeine Pfeile brennen jetzt: +1 Schaden, Gegner fangen Feuer, und sie entzünden Dornenranken und alte Feuerschalen.'));
      return;
    }
    if (c.gold) {
      // Goldene Truhe: zwei Verbesserungen nacheinander, Auswahl aus vier
      Audio.sfx(this, 'sfx-powerup', 0.6);
      this.time.delayedCall(350, () => this.hud.choose('Goldene Truhe! (1/2)', rollChoices(State.ups, 4), (id) => {
        State.addUpgrade(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist();
        this.time.delayedCall(250, () => this.hud.choose('Goldene Truhe! (2/2)', rollChoices(State.ups, 4), (id2) => { State.addUpgrade(id2); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); }));
      }));
      return;
    }
    if (c.key) {
      State.flag(`key-${c.key}`);
      const k = this.add.image(c.sprite.x, c.sprite.y - 14, 'key').setDepth(60000);
      this.tweens.add({ targets: k, y: k.y - 10, duration: 500, ease: 'Sine.Out', onComplete: () => this.tweens.add({ targets: k, alpha: 0, delay: 600, duration: 300, onComplete: () => k.destroy() }) });
      Audio.sfx(this, 'sfx-unlock', 0.6);
      this.persist();
      this.time.delayedCall(450, () => this.hud.dialog(c.key === 'karuun' ? 'Großer Schlüssel\nEr ist aus Sonnenstein und öffnet Karuuns Halle.' : c.key === 'glutgeist' ? 'Großer Schlüssel\nEr ist noch warm. Er öffnet die Tür zum Herz des Kraters.' : c.key === 'tintakor' ? 'Großer Schlüssel\nEr ist mit Muscheln verkrustet und öffnet Tintakors Höhle.' : c.key === 'quakmor' ? 'Großer Schlüssel\nEr öffnet das Tor zu Quakmors Thronsaal.' : 'Großer Schlüssel\nEr öffnet die Tür zu Grimmzahns Halle.'));
      return;
    }
    const choices = rollChoices(State.ups, State.stats.chestChoices);
    this.time.delayedCall(350, () => this.hud.choose('Truhe geöffnet!', choices, (id) => { State.addUpgrade(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist(); }));
  }

  private gainXp(n: number, x: number, y: number) {
    this.floatText(x, y, `+${n} EP`, '#8fd0ff');
    const lvl = State.addXp(n);
    if (!lvl) return;
    State.hp = State.stats.maxHp;
    Audio.sfx(this, 'sfx-levelup', 0.6);
    const p = this.player;
    const ring = this.add.circle(p.x, p.y - 10, 4, 0xfff0a0, 0.7).setDepth(55000).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, radius: 40, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
    this.sparkle(p.x, p.y - 12, 0xfff0a0);
    const bonus = `+${Math.round(LEVEL_BONUS.dmg * 100)} % Schaden, +¼ Herz`;
    this.hud.toast(lvl === ULTIMATE.level ? `Stufe ${lvl}! Ultimativer Pfeil freigeschaltet (U / Knopf „Ulti“)` : `Stufe ${lvl}! ${bonus}`);
    this.persist();
    this.whenFree(900, () => this.offerTalents());
  }

  /** Alle 2 Stufen ein Talent; fehlende werden nacheinander angeboten. */
  private offerTalents() {
    const owed = State.talentSlots + (State.counts.bonusTalent ?? 0) - State.talents.length;
    if (owed <= 0 || this.dying || this.leaving) return;
    if (this.hud.blocking) { this.whenFree(500, () => this.offerTalents()); return; }
    const choices = rollTalents(State.talents);
    if (!choices.length) return;
    Audio.sfx(this, 'sfx-powerup', 0.5);
    this.hud.choose(`Neues Talent! (Stufe ${State.level})`, choices, (id) => {
      State.addTalent(id); Audio.sfx(this, 'sfx-pick', 0.5); this.persist();
      this.time.delayedCall(300, () => this.offerTalents());
    }, true);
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
        if (Phaser.Math.Distance.Between(px, py, e.x, e.y - 7) < ULTIMATE.width) { hit.add(e); this.damageEnemy(e, e instanceof Boss ? Math.ceil(e.maxHp * 0.25) : 999, px, py, true); }
      }
      for (const c of this.cuttables.getChildren() as Phaser.Physics.Arcade.Image[]) if (c.active && Phaser.Math.Distance.Between(px, py, c.x, c.y) < ULTIMATE.width) this.cut(c);
      if (px < -40 || py < -40 || px > W + 40 || py > H + 40) {
        ev.remove(); a.destroy();
        this.tweens.add({ targets: trail, alpha: 0, duration: 500, onComplete: () => trail.destroy() });
      }
    } });
  }

  /** Etwas zeigen, sobald kein Dialog und keine Auswahl mehr offen ist. */
  private whenFree(delay: number, fn: () => void) {
    this.time.delayedCall(delay, () => { if (this.hud.blocking || this.dying) this.whenFree(500, fn); else fn(); });
  }

  // ---------- Kartenwechsel ----------
  private addExit(x: number, y: number, w: number, h: number, to: string, spawn: string, cave: boolean) {
    this.exits.push({ zone: new Phaser.Geom.Rectangle(x - w / 2, y - h / 2, w, h), to, spawn });
    if (cave) {
      // Dunkler Hoehlenmund mit Steinbogen
      h = Math.min(h, 48);
      const g = this.add.graphics().setDepth(y - 30);
      g.fillStyle(0x3a3040).fillEllipse(x, y - 4, w + 16, h + 6);
      g.fillStyle(0x0c0812).fillEllipse(x, y - 2, w + 6, h - 4);
      g.fillStyle(0x000000).fillEllipse(x + 2, y, w - 4, h - 14);
    }
  }

  private leaveTo(to: string, spawn: string) {
    if (this.boss && !this.boss.dead && this.boss.phase !== 'sleep') return;
    this.leaving = true;
    this.player.frozen = true;
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      State.map = to; State.spawn = spawn; State.x = -1; State.y = -1;
      State.save();
      this.scene.restart();
    });
  }

  // ---------- Raetsel ----------
  /** Senkrechte Reihe aus Kacheln mit Kollision (Gitter, Tuer). */
  private barParts(x: number, y: number, h: number, tex: string, frame: number) {
    const parts: Phaser.GameObjects.GameObject[] = [];
    for (let i = 0; i < h; i++) {
      const cy = y + (i - (h - 1) / 2) * 16;
      parts.push(this.add.image(x, cy, tex, frame).setDepth(cy + 8));
      const z = this.solids.create(x, cy, undefined) as Phaser.Physics.Arcade.Image;
      z.setVisible(false).setDisplaySize(16, 16).refreshBody();
      parts.push(z);
    }
    return parts;
  }

  private need(group: string, id: string) {
    if (!this.groupNeed.has(group)) this.groupNeed.set(group, new Set());
    this.groupNeed.get(group)!.add(id);
  }

  private progress(group: string, id: string) {
    const set = this.groupNeed.get(group);
    if (!set || State.has(group)) return;
    set.delete(id);
    if (set.size === 0) this.solve(group);
  }

  private solve(group: string) {
    State.flag(group);
    this.persist();
    this.time.delayedCall(300, () => {
      Audio.sfx(this, 'sfx-solve', 0.6);
      this.hud.toast('Ein Gitter hebt sich!');
      this.cameras.main.shake(150, 0.004);
      for (const g of this.gates.filter((x) => x.group === group)) this.openParts(g.parts);
    });
  }

  private openParts(parts: Phaser.GameObjects.GameObject[]) {
    for (const o of parts) {
      if (o instanceof Phaser.Physics.Arcade.Image && o.body instanceof Phaser.Physics.Arcade.StaticBody) o.destroy();
      else this.tweens.add({ targets: o, alpha: 0, y: (o as Phaser.GameObjects.Image).y - 6, duration: 400, onComplete: () => o.destroy() });
    }
  }

  private addGate(x: number, y: number, h: number, group: string) {
    if (State.has(group)) return;
    this.gates.push({ group, parts: this.barParts(x, y, h, 'element', 177) });
  }

  private addBrazier(id: string, x: number, y: number, group: string, needFire = false) {
    const lit = State.has(group);
    const img = this.add.image(x, y, 'dungeon', lit ? 26 : 38).setDepth(y + 8);
    if (needFire && !lit) img.setTint(0xb0c8b0);
    const z = this.braziers.create(x, y + 2, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(14, 12).refreshBody();
    z.setData({ id, group, img, lit, needFire });
    if (lit) this.flame(x, y);
    else this.need(group, id);
  }

  private flame(x: number, y: number) {
    this.add.sprite(x, y - 9, 'fire').play('fire').setDepth(y + 9);
    const glow = this.add.ellipse(x, y, 40, 26, 0xffa040, 0.12).setDepth(y - 1);
    this.tweens.add({ targets: glow, alpha: 0.5, duration: 400, yoyo: true, repeat: -1 });
  }

  private lightBrazier(z: Phaser.Physics.Arcade.Image) {
    if (z.getData('lit')) return;
    if (z.getData('needFire') && !State.stats.fire) {
      if (!this.toldVine) { this.toldVine = true; this.hud.toast('Die Schale ist nass vom Moor. Ein normaler Pfeil reicht nicht.'); }
      return;
    }
    z.setData('lit', true);
    (z.getData('img') as Phaser.GameObjects.Image).setFrame(26).clearTint();
    this.flame(z.x, z.y - 2);
    Audio.sfx(this, 'sfx-fire', 0.6);
    this.progress(z.getData('group'), z.getData('id'));
  }

  // Kristalle: mit Pfeilen treffen, sie leuchten kurz. Alle einer Gruppe gleichzeitig = geloest.
  private addCrystal(id: string, x: number, y: number, group: string, time: number) {
    const done = State.has(group);
    const img = this.add.image(x, y, 'nature16', 14 * 24 + 1).setDepth(y + 8).setTint(done ? 0xffe060 : 0xffffff);
    const glow = this.add.ellipse(x, y + 6, 16, 6, 0x80c0ff, done ? 0.45 : 0.15).setDepth(y);
    const z = this.crystals.create(x, y + 2, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(12, 12).refreshBody();
    z.setData({ id, group, img, glow, time, lit: done, timer: null });
    if (!done) this.need(group, id);
  }

  private hitCrystal(z: Phaser.Physics.Arcade.Image) {
    const group = z.getData('group') as string;
    if (State.has(group) || z.getData('lit')) return;
    z.setData('lit', true);
    const img = z.getData('img') as Phaser.GameObjects.Image, glow = z.getData('glow') as Phaser.GameObjects.Ellipse;
    img.setTint(0xffe060); glow.setFillStyle(0xffe060, 0.5);
    Audio.sfx(this, 'sfx-crystal', 0.5);
    this.sparkle(z.x, z.y - 6, 0xffe060);
    this.progress(group, z.getData('id'));
    if (State.has(group)) return;
    // Laeuft die Zeit ab, erlischt der Kristall wieder
    const total = z.getData('time') as number;
    const blink = this.time.delayedCall(Math.max(0, total - 1.5) * 1000, () => this.tweens.add({ targets: img, alpha: 0.4, duration: 150, yoyo: true, repeat: 4 }));
    this.time.delayedCall(total * 1000, () => {
      blink.remove(); this.tweens.killTweensOf(img); img.setAlpha(1);
      if (State.has(group)) return;
      z.setData('lit', false); img.clearTint(); glow.setFillStyle(0x80c0ff, 0.15);
      this.need(group, z.getData('id'));
      Audio.sfx(this, 'sfx-text', 0.4, -400);
    });
  }

  // Dornenranken: nur Feuerpfeile brennen sie weg
  private addVine(x: number, y: number) {
    const tex = this.textures.get('tiles-nature');
    if (!tex.has('deco-vine')) tex.add('deco-vine', 0, 7 * 16, 10 * 16, 16, 16);
    const img = this.add.image(x, y, 'tiles-nature', 'deco-vine').setTint(0x9a5ab0).setDepth(y + 8);
    const img2 = this.add.image(x, y - 6, 'tiles-nature', 'deco-vine').setTint(0x7a3a90).setDepth(y + 7).setFlipX(true);
    const z = this.vines.create(x, y, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(16, 16).refreshBody();
    z.setData({ imgs: [img, img2] });
  }

  private hitVine(z: Phaser.Physics.Arcade.Image) {
    if (!z.active) return;
    if (!State.stats.fire) {
      if (!this.toldVine) { this.toldVine = true; this.hud.toast('Dornenranken! Zu zäh für normale Pfeile. Vielleicht brennen sie?'); }
      return;
    }
    const imgs = z.getData('imgs') as Phaser.GameObjects.Image[];
    const f = this.add.sprite(z.x, z.y - 6, 'fire').play('fire').setDepth(z.y + 20);
    Audio.sfx(this, 'sfx-fire', 0.5);
    z.destroy();
    this.tweens.add({ targets: imgs, alpha: 0, tint: 0x301010, duration: 500, onComplete: () => { imgs.forEach((i) => i.destroy()); f.destroy(); } });
  }

  // Rissige Waende: nur Bombenpfeile sprengen sie
  private addCrack(id: string, x: number, y: number) {
    if (id && State.has(`crack-${id}`)) return;
    const img = this.add.image(x, y, 'dungeon', 17).setTint(0xd8c0a8).setDepth(y + 8);
    const g = this.add.graphics().setDepth(y + 9);
    g.lineStyle(1, 0x2a1a10, 0.9).beginPath().moveTo(x - 5, y - 7).lineTo(x - 1, y - 2).lineTo(x - 4, y + 2).lineTo(x + 1, y + 7).strokePath();
    g.beginPath().moveTo(x - 1, y - 2).lineTo(x + 5, y - 4).strokePath();
    const z = this.cracks.create(x, y, undefined) as Phaser.Physics.Arcade.Image;
    z.setVisible(false).setDisplaySize(16, 16).refreshBody();
    z.setData({ id, parts: [img, g] });
  }

  private hitCrack(z: Phaser.Physics.Arcade.Image, a: Arrow) {
    if (!z.active) return;
    if (!State.stats.bomb) {
      if (!this.toldVine) { this.toldVine = true; this.hud.toast('Eine rissige Wand. Ein Pfeil prallt ab, hier bräuchte es eine Explosion.'); }
      return;
    }
    this.explode(a.x, a.y, Math.max(1, Math.round(State.stats.dmg * State.stats.dmgMul * 0.5)));
  }

  private breakCrack(z: Phaser.Physics.Arcade.Image) {
    const id = z.getData('id') as string;
    if (id) { State.flag(`crack-${id}`); this.persist(); }
    for (const p of z.getData('parts') as Phaser.GameObjects.GameObject[]) p.destroy();
    this.add.sprite(z.x, z.y, 'smoke').setDepth(z.y + 20).play('smoke').once('animationcomplete', (_a: unknown, _f: unknown, s: Phaser.GameObjects.Sprite) => s.destroy());
    this.cameras.main.shake(120, 0.005);
    z.destroy();
  }

  // Dunkle Raeume: nur ein Lichtkreis um Nyra, bis die Feuerschalen der Gruppe brennen
  private darknessTexture() {
    const key = 'darkness';
    if (this.textures.exists(key)) return key;
    const w = this.scale.width * 2, h = this.scale.height * 2;
    const cv = this.textures.createCanvas(key, w, h)!, ctx = cv.getContext();
    ctx.fillStyle = 'rgba(4,6,10,0.94)'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(w / 2, h / 2, 14, w / 2, h / 2, 62);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, h / 2, 62, 0, Math.PI * 2); ctx.fill();
    cv.refresh();
    return key;
  }

  private updateDark() {
    const d = this.darkness; if (!d) return;
    const p = this.player;
    const zone = this.darkZones.find((z) => !State.has(z.group) && z.zone.contains(p.x, p.y));
    const want = zone ? 1 : 0;
    if (want && !d.visible) d.setVisible(true).setAlpha(0);
    d.setAlpha(Phaser.Math.Linear(d.alpha, want, 0.08));
    if (!want && d.alpha < 0.02) d.setVisible(false);
    const cam = this.cameras.main;
    d.setPosition(p.x - cam.scrollX, p.y - 10 - cam.scrollY);
  }

  private addPlate(id: string, x: number, y: number, group: string) {
    const done = State.has(group);
    const img = this.add.image(x, y, 'dungeon', done ? 13 : 12).setDepth(-5);
    this.plates.push({ img, tx: Math.floor(x / 16), ty: Math.floor(y / 16), group });
    if (!done) this.need(group, id);
    img.setData('id', id);
  }

  private addBlock(x: number, y: number, group: string) {
    let tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    // Raetsel schon geloest: Block steht auf der Platte
    if (State.has(group)) { const pl = this.plates.filter((p) => p.group === group)[this.blocks.filter((b) => b.group === group).length]; if (pl) { tx = pl.tx; ty = pl.ty; } }
    const img = this.add.image(tx * 16 + 8, ty * 16 + 8, 'dungeon', 44).setDepth(ty * 16 + 16);
    const body = this.solids.create(tx * 16 + 8, ty * 16 + 8, undefined) as Phaser.Physics.Arcade.Image;
    body.setVisible(false).setDisplaySize(16, 16).refreshBody();
    this.blocks.push({ img, body, tx, ty, sx: Math.floor(x / 16), sy: Math.floor(y / 16), group, moving: false });
  }

  private addLock(id: string, x: number, y: number, h: number, key: string) {
    const flag = `open-${id}`;
    if (State.has(flag)) return;
    this.locks.push({ key, flag, parts: this.barParts(x, y, h, 'dungeon', 0), x, y, h, told: false });
  }

  private tileFree(tx: number, ty: number, self: Phaser.Physics.Arcade.Image) {
    if (this.collision.getTileAt(tx, ty)) return false;
    const bodies = this.physics.overlapRect(tx * 16 + 2, ty * 16 + 2, 12, 12, true, true) as (Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody)[];
    return bodies.every((b) => !b.enable || b.gameObject === self || b.gameObject === this.player || this.pickups.contains(b.gameObject) || this.arrows.contains(b.gameObject));
  }

  private moveBlock(b: WorldScene['blocks'][number], dx: number, dy: number) {
    // Ein Block auf seiner Platte bleibt dort, sobald das Raetsel geloest ist
    if (State.has(b.group) && this.plates.some((pl) => pl.group === b.group && pl.tx === b.tx && pl.ty === b.ty)) return;
    if (this.plates.some((pl) => pl.group === b.group && pl.tx === b.tx && pl.ty === b.ty && Number(pl.img.frame.name) === 13)) return;
    if (!this.tileFree(b.tx + dx, b.ty + dy, b.body)) return;
    b.tx += dx; b.ty += dy; b.moving = true;
    Audio.sfx(this, 'sfx-impact2', 0.35);
    this.tweens.add({ targets: b.img, x: b.tx * 16 + 8, y: b.ty * 16 + 8, duration: 220, onComplete: () => {
      b.moving = false;
      b.img.setDepth(b.ty * 16 + 16);
      b.body.setPosition(b.tx * 16 + 8, b.ty * 16 + 8).refreshBody();
      const pl = this.plates.find((q) => q.group === b.group && q.tx === b.tx && q.ty === b.ty);
      if (pl && !State.has(b.group)) { pl.img.setFrame(13); Audio.sfx(this, 'sfx-impact', 0.5); this.progress(b.group, pl.img.getData('id')); }
    } });
  }

  private updatePuzzles(dt: number) {
    const p = this.player, mv = this.controls.move;
    // Steinblock schieben: gegen den Block laufen, kurz druecken
    let pushing = false;
    for (const b of this.blocks) {
      if (b.moving) continue;
      // Grosszuegig, damit es auch mit dem Touch-Stick klappt: Hauptrichtung zaehlt, Stick muss nicht ganz durchgedrueckt sein.
      const bx = b.tx * 16, by = b.ty * 16, cy = p.y - 3;
      const horiz = Math.abs(mv.x) >= Math.abs(mv.y);
      const strong = Math.max(Math.abs(mv.x), Math.abs(mv.y)) > 0.3;
      const rowOk = cy > by - 5 && cy < by + 21, colOk = p.x > bx - 5 && p.x < bx + 21;
      // Wer auf den Block zulaeuft, wird sanft auf seine Reihe/Spalte gezogen (Touch-Stick ist nie ganz gerade).
      const pb0 = p.body as Phaser.Physics.Arcade.Body;
      if (strong && horiz && rowOk && ((mv.x > 0 && bx - (p.x + 5) < 20 && bx - (p.x + 5) > -4) || (mv.x < 0 && (p.x - 5) - (bx + 16) < 20 && (p.x - 5) - (bx + 16) > -4))) pb0.setVelocityY((by + 11 - p.y) * 10);
      if (strong && !horiz && colOk && ((mv.y > 0 && by - p.y < 20 && by - p.y > -4) || (mv.y < 0 && (p.y - 6) - (by + 16) < 20 && (p.y - 6) - (by + 16) > -4))) pb0.setVelocityX((bx + 8 - p.x) * 10);
      let dx = 0, dy = 0;
      if (strong && horiz && mv.x > 0 && Math.abs(p.x + 5 - bx) < 5 && rowOk) dx = 1;
      else if (strong && horiz && mv.x < 0 && Math.abs(p.x - 5 - (bx + 16)) < 5 && rowOk) dx = -1;
      else if (strong && !horiz && mv.y > 0 && Math.abs(p.y - by) < 5 && colOk) dy = 1;
      else if (strong && !horiz && mv.y < 0 && Math.abs(p.y - 6 - (by + 16)) < 5 && colOk) dy = -1;
      if (!dx && !dy) continue;
      pushing = true;
      // Beim Schieben nicht seitlich am Block abrutschen
      if (dx) pb0.setVelocityY((by + 11 - p.y) * 10); else pb0.setVelocityX((bx + 8 - p.x) * 10);
      this.pushT += dt;
      if (this.pushT < 0.25) continue;
      this.pushT = 0;
      this.moveBlock(b, dx, dy);
    }
    if (!pushing) this.pushT = 0;
    // Blaue Platte: Steinblock zurueck an den Anfang
    for (const r of this.resets) {
      const on = Math.abs(p.x - r.x) < 8 && Math.abs(p.y - 3 - r.y) < 8;
      if (on && !r.on) {
        for (const b of this.blocks) {
          if (b.moving || State.has(b.group) || (b.tx === b.sx && b.ty === b.sy)) continue;
          if (!this.tileFree(b.sx, b.sy, b.body)) continue;
          b.tx = b.sx; b.ty = b.sy; b.moving = true;
          Audio.sfx(this, 'sfx-roll', 0.5, -300);
          this.tweens.add({ targets: b.img, alpha: 0, duration: 200, yoyo: true, onYoyo: () => b.img.setPosition(b.tx * 16 + 8, b.ty * 16 + 8), onComplete: () => {
            b.moving = false; b.img.setDepth(b.ty * 16 + 16); b.body.setPosition(b.tx * 16 + 8, b.ty * 16 + 8).refreshBody();
          } });
        }
      }
      r.on = on;
    }
    // Verschlossene Tuer: mit Schluessel oeffnen
    for (const l of this.locks) {
      if (!l.parts.length) continue;
      const near = Math.abs(p.x - l.x) < 22 && Math.abs(p.y - 3 - l.y) < l.h * 8 + 4;
      if (!near) { if (Math.abs(p.x - l.x) > 50) l.told = false; continue; }
      if (State.has(`key-${l.key}`)) {
        State.flag(l.flag); this.persist();
        Audio.sfx(this, 'sfx-unlock', 0.7);
        this.hud.toast('Die Tür ist offen!');
        this.openParts(l.parts); l.parts = [];
      } else if (!l.told) { l.told = true; this.hud.dialog(`Verschlossen\nEin großes Schloss. Irgendwo ${State.map === 'tempel' || State.map === 'sonnentempel' ? 'im Tempel' : State.map === 'grotte' ? 'in der Grotte' : State.map === 'krater' ? 'im Krater' : 'in der Höhle'} muss der Schlüssel sein.`); }
    }
  }

  // ---------- Boss ----------
  private addBoss(id: string, x: number, y: number) {
    if (State.bosses.includes(id)) { this.addChest(`truhe-${id}`, x, y, undefined, id !== 'glutgeist', id === 'glutgeist' ? 'windpfeile' : undefined); return; }
    const info = BOSSES[id] ?? BOSSES.grimmzahn;
    const b = new Boss(this, x, y, id);
    b.play(`${BOSS_ANIM[id] ?? 'boss'}-idle`);
    b.onSummon = (kind, sx, sy) => {
      if (this.enemies.filter((e) => !e.dead && e.kind === kind).length >= 4) return;
      for (const dx of [-30, 30]) { this.addEnemy(kind, sx + dx, sy + 10); this.add.sprite(sx + dx, sy + 4, 'smoke').setDepth(sy + 20).play('smoke').once('animationcomplete', (_a: unknown, _f: unknown, s: Phaser.GameObjects.Sprite) => s.destroy()); }
      Audio.sfx(this, id === 'glutgeist' ? 'sfx-fire' : 'sfx-splash', 0.6);
    };
    (b.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);
    b.onPoison = (en, dmg) => this.damageEnemy(en, dmg, en.x, en.y - 1, false, '#a0ff70');
    b.onWake = () => {
      Audio.music(this, BOSS_MUSIC[id] ?? 'music-boss2');
      this.hud.banner(info.name, info.sub);
      UI.setBoss(info.name, 1);
      this.closeDoor();
    };
    b.onShockwave = (sx, sy, r) => {
      Audio.sfx(this, r ? 'sfx-impact' : 'sfx-impact2', 0.7);
      const ring = this.add.ellipse(sx, sy, 8, 4).setStrokeStyle(2, 0xe0c090, 0.9).setDepth(sy + 1);
      this.tweens.add({ targets: ring, width: Math.max(30, r * 2.4), height: Math.max(12, r * 1.1), alpha: 0, duration: 350, onComplete: () => ring.destroy() });
      this.add.sprite(sx, sy - 6, 'smoke').setDepth(sy + 2).play('smoke').once('animationcomplete', (_a: unknown, _f: unknown, s: Phaser.GameObjects.Sprite) => s.destroy());
      if (r && Math.hypot((this.player.x - sx) / 1.2, (this.player.y - sy) * 1.6 / 1.2) < r) this.hurtPlayer(b.def.damage, sx, sy);
    };
    b.onShards = (sx, sy, n) => {
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const s = this.shots.create(sx, sy, 'arrow') as Phaser.Physics.Arcade.Image;
        s.setRotation(ang).setTint(id === 'quakmor' ? 0x90ff60 : id === 'tintakor' ? 0x402850 : id === 'glutgeist' ? 0xff6020 : id === 'karuun' ? 0xd0f0ff : 0x9a8a7a).setDepth(sy + 20);
        (s.body as Phaser.Physics.Arcade.Body).setSize(5, 5).setVelocity(Math.cos(ang) * 100, Math.sin(ang) * 100);
        this.time.delayedCall(1800, () => s.active && s.destroy());
      }
    };
    b.onSwipe = (sx, sy, dx, dy) => {
      Audio.sfx(this, 'sfx-roll', 0.6, -400);
      const hx = sx + dx * 20, hy = sy - 6 + dy * 14;
      const arc = this.add.ellipse(hx, hy, 34, 20, 0xffffff, 0.35).setDepth(sy + 30);
      this.tweens.add({ targets: arc, alpha: 0, scale: 1.3, duration: 180, onComplete: () => arc.destroy() });
      if (Math.abs(this.player.x - hx) < 22 && Math.abs(this.player.y - (hy + 6)) < 18) this.hurtPlayer(b.def.damage, sx, sy);
    };
    this.boss = b;
    this.enemies.push(b);
  }

  /** Steine versperren den Rueckweg, solange der Boss lebt. */
  private closeDoor() {
    if (this.door) return;
    this.door = [];
    if (this.arenaGate) {
      const g = this.arenaGate;
      this.door = this.barParts(g.x, g.y, g.h, 'element', 177);
      // Nyra soll nicht im Gitter stecken: notfalls in die Arena schieben
      const p = this.player;
      if (Math.abs(p.x - g.x) < 14 && Math.abs(p.y - g.y) < g.h * 8 + 8) p.body && (p.body as Phaser.Physics.Arcade.Body).reset(g.x + 18, p.y);
    } else for (const x of this.exits) {
      for (let yy = x.zone.top; yy < x.zone.bottom; yy += 16) {
        const img = this.add.rectangle(x.zone.centerX + 8, yy + 8, 16, 16, 0x2a2232).setStrokeStyle(1, 0x4a3e58).setDepth(yy + 16);
        const z = this.solids.create(x.zone.centerX + 8, yy + 8, undefined) as Phaser.Physics.Arcade.Image;
        z.setVisible(false).setDisplaySize(16, 16).refreshBody();
        this.door.push(img, z);
      }
    }
    this.cameras.main.shake(200, 0.006);
    Audio.sfx(this, 'sfx-impact2', 0.6);
  }

  private killBoss(b: Boss) {
    b.dead = true;
    UI.setBoss(null);
    Audio.silence();
    const cam = this.cameras.main;
    cam.flash(400, 255, 255, 255); cam.shake(600, 0.01);
    Audio.sfx(this, 'sfx-kill', 0.8);
    for (let i = 0; i < 6; i++) {
      this.time.delayedCall(i * 120, () => this.add.sprite(b.x + Phaser.Math.Between(-18, 18), b.y - Phaser.Math.Between(4, 30), 'smoke').setScale(1.5).setDepth(b.y + 5).play('smoke').once('animationcomplete', (_a: unknown, _f: unknown, s: Phaser.GameObjects.Sprite) => s.destroy()));
    }
    const d = b.def;
    const coins = Phaser.Math.Between(d.gold[0], d.gold[1]);
    for (let i = 0; i < coins; i++) this.drop('coin', b.x, b.y - 8);
    this.drop('heart', b.x - 6, b.y - 8); this.drop('heart', b.x + 6, b.y - 8);
    this.gainXp(d.xp, b.x, b.y - 40);
    State.bosses.push(b.id);
    const info = BOSSES[b.id] ?? BOSSES.grimmzahn;
    const bx = b.x, by = b.y;
    this.tweens.add({ targets: b, alpha: 0, duration: 700, onComplete: () => b.destroy() });
    this.removeEnemy(b);
    this.time.delayedCall(900, () => {
      Audio.music(this, 'music-victory');
      Audio.sfx(this, 'sfx-powerup', 0.7);
      this.hud.banner(`${info.name} besiegt!`, info.shard === 0 ? 'Die Glut erlischt. In der Truhe liegt etwas.' : info.shard === 1 ? 'Du hast den ersten Mondsplitter!' : `Mondsplitter ${info.shard} gehört dir!`);
      if (info.shard) State.flag(`splitter-${info.shard}`);
      this.addChest(`truhe-${b.id}`, bx, by, undefined, info.shard !== 0, info.shard === 0 ? 'windpfeile' : undefined);
      this.whenFree(2600, () => this.hud.dialog(info.shard === 0
        ? 'Glutgeist\nDer Geist zerfällt zu Asche. Ein kühler Wind weht aus der Truhe, die er bewacht hat.'
        : info.shard === 4 ? 'Mondsplitter\nDer vierte Splitter! Er ist warm wie Sonnenstein. Öffne die goldene Truhe und bring ihn zu Bertram nach Mondhain.'
        : info.shard === 1
        ? 'Mondsplitter\nDer erste Splitter des Mondsteins! Hol dir noch die Belohnung aus der goldenen Truhe und bring den Splitter dann zu Ältestem Bertram nach Mondhain, ganz im Westen.'
        : info.shard === 2 ? 'Mondsplitter\nDer zweite Splitter! Der Nebel lichtet sich schon. Öffne die goldene Truhe und bring den Splitter zu Bertram nach Mondhain.'
        : 'Mondsplitter\nDer dritte Splitter glänzt wie Perlmutt. Öffne die goldene Truhe und bring ihn zu Bertram nach Mondhain.'));
      for (const o of this.door ?? []) o.destroy();
      this.door = undefined;
      this.persist();
    });
  }

  floatText(x: number, y: number, text: string, color: string) {
    const t = crispText(this, x, y, text, { fontFamily: 'Pixel', fontSize: '8px', color, stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5).setDepth(60000);
    this.tweens.add({ targets: t, y: y - 12, alpha: 0, duration: 650, onComplete: () => t.destroy() });
  }

  persist() {
    if (!this.player?.active || this.dying || this.leaving) return;
    State.x = Math.round(this.player.x); State.y = Math.round(this.player.y);
    State.save();
  }
}
