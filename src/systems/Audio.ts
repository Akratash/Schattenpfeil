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

  sfx(scene: Phaser.Scene, key: string, volume = 0.5, detune = 0) {
    scene.sound.play(key, { volume, detune: detune + Phaser.Math.Between(-60, 60) });
  },
};
