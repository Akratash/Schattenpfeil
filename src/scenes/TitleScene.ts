import Phaser from 'phaser';
import { State } from '../systems/State';
import { Save } from '../systems/Save';
import { Audio } from '../systems/Audio';
import { crispText } from '../systems/text';
import { UI } from '../ui/Overlay';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const w = this.scale.width, h = this.scale.height;
    const g = this.add.graphics();
    g.fillGradientStyle(0x0b1022, 0x0b1022, 0x24203a, 0x24203a, 1).fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) g.fillStyle(0xffffff, Math.random() * 0.6 + 0.2).fillRect(Math.floor(Math.random() * w), Math.floor(Math.random() * h * 0.6), 1, 1);
    g.fillStyle(0xdfe6f5, 0.15).fillCircle(w - 52, 40, 22);
    g.fillStyle(0xdfe6f5, 1).fillCircle(w - 52, 40, 14);
    // Waldsilhouette aus echten Baeumen
    const nature = this.textures.get('tiles-nature');
    if (!nature.has('title-tree')) nature.add('title-tree', 0, 32, 0, 32, 32);
    g.fillStyle(0x0c1a14, 1).fillRect(0, h - 40, w, 40);
    for (let x = -8; x < w; x += 18) this.add.image(x, h - 30 - (x * 7 % 13), 'tiles-nature', 'title-tree').setOrigin(0, 1).setTint(0x1a2e2a);
    for (let x = 0; x < w; x += 22) this.add.image(x, h - 6 - (x * 5 % 9), 'tiles-nature', 'title-tree').setOrigin(0, 1).setTint(0x0e1a16);

    crispText(this, w / 2, 46, 'SCHATTENPFEIL', { fontFamily: 'PixelTitle', fontSize: '32px', color: '#d8ccff', stroke: '#1a1030', strokeThickness: 6 }).setOrigin(0.5);
    crispText(this, w / 2, 72, 'Die Splitter des Mondsteins', { fontSize: '8px', color: '#a8a0c8' }).setOrigin(0.5);
    const nyra = this.add.sprite(w / 2, 130, 'nyra', 0).setScale(2).setOrigin(0.5, 1);
    nyra.play('nyra-walk-down');
    this.add.ellipse(w / 2, 127, 30, 8, 0x000000, 0.35).setDepth(-1);

    const hasSave = !!Save.load();
    const opts = hasSave ? ['Weiterspielen', 'Neues Abenteuer', 'Optionen'] : ['Neues Abenteuer', 'Optionen'];
    let sel = 0;
    const texts = opts.map((o, i) => crispText(this, w / 2, 148 + i * 16, o, { fontSize: '8px', color: '#ffe9a0', stroke: '#2a1a10', strokeThickness: 2 }).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    const cursor = crispText(this, 0, 0, '>', { fontSize: '8px', color: '#ffe070' }).setOrigin(1, 0.5);
    const hl = () => { texts.forEach((t, i) => t.setColor(i === sel ? '#ffe070' : '#a89878')); cursor.setPosition(texts[sel].x - texts[sel].width / 2 - 6, texts[sel].y); };
    hl();
    crispText(this, w / 2, h - 8, 'Meilenstein 1 · Teil 1   Grafik und Musik: Pixel-boy & AAA (CC0)', { fontSize: '8px', color: '#6a6488' }).setOrigin(0.5, 1).setDepth(5);

    let started = false;
    // Letzter gespeicherter Fehler (fuer Tester: bitte fotografieren)
    try {
      const last = (JSON.parse(localStorage.getItem('schattenpfeil-errors') ?? '[]') as string[])[0];
      if (last) crispText(this, 4, 4, `Letzter Fehler: ${last.slice(0, 140)}`, { fontSize: '8px', color: '#ff9090', wordWrap: { width: w - 8 } }).setDepth(10);
    } catch { /* egal */ }
    let inOptions = false;
    const start = (i: number) => {
      if (started || inOptions) return;
      if (opts[i] === 'Optionen') {
        inOptions = true;
        Audio.sfx(this, 'sfx-accept', 0.5);
        UI.options(Audio.vol, (k, v) => { Audio.setVolume(k, v); if (k === 'sfx') Audio.sfx(this, 'sfx-coin', 0.4); }, () => this.time.delayedCall(150, () => (inOptions = false)));
        return;
      }
      started = true;
      Audio.sfx(this, 'sfx-accept', 0.5);
      if (opts[i] === 'Neues Abenteuer') { Save.clear(); State.reset(); } else State.load();
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => { this.scene.start('Hud'); this.scene.start('World'); this.scene.bringToTop('Hud'); });
    };
    texts.forEach((t, i) => { t.on('pointerover', () => { sel = i; hl(); }); t.on('pointerup', () => start(i)); });
    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => { if (inOptions) return; sel = (sel + opts.length - 1) % opts.length; hl(); });
    kb.on('keydown-DOWN', () => { if (inOptions) return; sel = (sel + 1) % opts.length; hl(); });
    kb.on('keydown-W', () => { if (inOptions) return; sel = (sel + opts.length - 1) % opts.length; hl(); });
    kb.on('keydown-S', () => { if (inOptions) return; sel = (sel + 1) % opts.length; hl(); });
    kb.on('keydown-ENTER', () => start(sel));
    kb.on('keydown-SPACE', () => start(sel));
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index === 0) start(sel); if (b.index === 12) { sel = 0; hl(); } if (b.index === 13) { sel = opts.length - 1; hl(); } });

    // Musik startet erst nach der ersten Eingabe (Browser-Regel)
    const music = () => Audio.music(this, 'music-title', 0.4);
    if (!this.sound.locked) music(); else this.sound.once(Phaser.Sound.Events.UNLOCKED, music);
  }
}
