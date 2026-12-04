import Phaser from 'phaser';

/** Musik mit Ueberblendung und kurze Soundeffekte. */
export const Audio = {
  current: null as Phaser.Sound.BaseSound | null,
  currentKey: '',

  /** Lautstaerken 0..1, getrennt fuer Musik und Effekte; werden gespeichert. */
  vol: loadVol(),
  currentBase: 0.45,

  music(scene: Phaser.Scene, key: string, volume = 0.45) {
    if (this.currentKey === key && this.current?.isPlaying) return;
    const old = this.current;
    if (old) scene.tweens.add({ targets: old, volume: 0, duration: 600, onComplete: () => old.destroy() });
    const m = scene.sound.add(key, { loop: true, volume: 0 });
    m.play();
    scene.tweens.add({ targets: m, volume: volume * this.vol.music, duration: 800 });
    this.current = m; this.currentKey = key; this.currentBase = volume;
  },

  setVolume(kind: 'music' | 'sfx', v: number) {
    this.vol[kind] = Math.max(0, Math.min(1, v));
    try { localStorage.setItem(VOL_KEY, JSON.stringify(this.vol)); } catch { /* egal */ }
    if (kind === 'music' && this.current) (this.current as Phaser.Sound.WebAudioSound).setVolume(this.currentBase * this.vol.music);
  },

  sfx(scene: Phaser.Scene, key: string, volume = 0.5, detune = 0) {
    if (this.vol.sfx <= 0) return;
    scene.sound.play(key, { volume: volume * this.vol.sfx, detune: detune + Phaser.Math.Between(-60, 60) });
  },
};

const VOL_KEY = 'schattenpfeil-volume';
function loadVol(): { music: number; sfx: number } {
  try {
    const v = JSON.parse(localStorage.getItem(VOL_KEY) ?? 'null');
    if (v && typeof v.music === 'number' && typeof v.sfx === 'number') return v;
    // Alter Ton-aus-Schalter wird uebernommen
    if (localStorage.getItem('schattenpfeil-mute') === '1') return { music: 0, sfx: 0 };
  } catch { /* egal */ }
  return { music: 1, sfx: 1 };
}
