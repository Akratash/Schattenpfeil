import Phaser from 'phaser';

/** Musik mit Ueberblendung und kurze Soundeffekte. */
export const Audio = {
  current: null as Phaser.Sound.BaseSound | null,
  currentKey: '',

  music(scene: Phaser.Scene, key: string, volume = 0.45) {
    if (this.currentKey === key && this.current?.isPlaying) return;
    const old = this.current;
    if (old) scene.tweens.add({ targets: old, volume: 0, duration: 600, onComplete: () => old.destroy() });
    const m = scene.sound.add(key, { loop: true, volume: 0 });
    m.play();
    scene.tweens.add({ targets: m, volume, duration: 800 });
    this.current = m; this.currentKey = key;
  },

  muted: localStorage.getItem('schattenpfeil-mute') === '1',

  /** Ton an/aus, wird gespeichert. */
  toggleMute(scene: Phaser.Scene) {
    this.muted = !this.muted;
    localStorage.setItem('schattenpfeil-mute', this.muted ? '1' : '0');
    scene.sound.mute = this.muted;
  },

  /** Lautsprecher-Knopf oben rechts (antippen oder Taste M). */
  addMuteButton(scene: Phaser.Scene) {
    scene.sound.mute = this.muted;
    const x = scene.scale.width - 14, y = 10;
    const g = scene.add.graphics().setDepth(100000).setScrollFactor(0);
    const draw = () => {
      g.clear().fillStyle(0x000000, 0.35).fillCircle(x, y, 8);
      g.fillStyle(0xffffff, 0.9).fillRect(x - 5, y - 2, 3, 4).fillTriangle(x - 3, y, x + 1, y - 4, x + 1, y + 4);
      if (this.muted) g.lineStyle(1.5, 0xff6060, 1).lineBetween(x + 2, y - 3, x + 6, y + 3).lineBetween(x + 2, y + 3, x + 6, y - 3);
      else g.lineStyle(1, 0xffffff, 0.9).beginPath().arc(x + 1, y, 3, -0.9, 0.9).strokePath().beginPath().arc(x + 1, y, 5.5, -0.9, 0.9).strokePath();
    };
    draw();
    const zone = scene.add.zone(x, y, 22, 22).setInteractive().setScrollFactor(0);
    zone.on('pointerdown', (_p: unknown, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => { ev.stopPropagation(); this.toggleMute(scene); draw(); });
    scene.input.keyboard?.on('keydown-M', () => { this.toggleMute(scene); draw(); });
    return zone;
  },

  sfx(scene: Phaser.Scene, key: string, volume = 0.5, detune = 0) {
    scene.sound.play(key, { volume, detune: detune + Phaser.Math.Between(-60, 60) });
  },
};
