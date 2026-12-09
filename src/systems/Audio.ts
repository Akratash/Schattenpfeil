import Phaser from 'phaser';

/** Musik mit Ueberblendung und kurze Soundeffekte. */
export const Audio = {
  current: null as Phaser.Sound.BaseSound | null,
  currentKey: '',

  /** Lautstaerken 0..1, getrennt fuer Musik und Effekte; werden gespeichert. */
  vol: loadVol(),
  currentBase: 0.45,

  /** Szene fuer Musik, die erst beim Hochdrehen der Lautstaerke starten muss. */
  scene: null as Phaser.Scene | null,

  music(scene: Phaser.Scene, key: string, volume = 0.45) {
    this.scene = scene;
    if (this.currentKey === key && (this.current?.isPlaying || this.vol.music <= 0)) return;
    this.stopCurrent(scene);
    this.currentKey = key; this.currentBase = volume;
    // Musik aus: gar nicht erst starten (sonst ist sie kurz zu hoeren, z. B. beim Kartenwechsel)
    if (this.vol.music <= 0) return;
    const m = scene.sound.add(key, { loop: true, volume: 0 });
    m.play();
    fade(scene, m, volume * this.vol.music, 800);
    this.current = m;
  },

  /** Laufende Musik ausblenden und entfernen. */
  stopCurrent(scene?: Phaser.Scene) {
    const old = this.current;
    this.current = null;
    if (!old) return;
    const kill = () => { try { old.stop(); old.destroy(); } catch { /* schon weg */ } };
    if (scene && this.vol.music > 0) fade(scene, old, 0, 600, kill); else kill();
  },

  /** Musik sofort anhalten (Niederlage, Boss besiegt). */
  silence() { this.stopCurrent(); this.currentKey = ''; },

  setVolume(kind: 'music' | 'sfx', v: number) {
    this.vol[kind] = Math.max(0, Math.min(1, v));
    try { localStorage.setItem(VOL_KEY, JSON.stringify(this.vol)); } catch { /* egal */ }
    if (kind !== 'music') return;
    if (this.vol.music <= 0) { this.stopCurrent(); return; }
    if (this.current) { try { (this.current as Phaser.Sound.WebAudioSound).setVolume(this.currentBase * this.vol.music); } catch { /* egal */ } }
    else if (this.currentKey && this.scene?.sys.isActive()) { const k = this.currentKey; this.currentKey = ''; this.music(this.scene, k, this.currentBase); }
  },

  /** Sicherheitsnetz: Lautstaerke der laufenden Musik immer an die Einstellung anpassen. */
  enforce() {
    const c = this.current as Phaser.Sound.WebAudioSound | null;
    if (!c || c.pendingRemove) return;
    try { if (c.volume > this.currentBase * this.vol.music + 0.01) c.setVolume(this.currentBase * this.vol.music); } catch { /* egal */ }
  },

  sfx(scene: Phaser.Scene, key: string, volume = 0.5, detune = 0) {
    if (this.vol.sfx <= 0) return;
    scene.sound.play(key, { volume: volume * this.vol.sfx, detune: detune + Phaser.Math.Between(-60, 60) });
  },
};

/**
 * Lautstaerke ueberblenden, ohne den Ton selbst zu tweenen: Ein zerstoerter Ton wirft beim Setzen
 * der Lautstaerke einen Fehler (das war ein Absturz beim schnellen Kartenwechsel).
 */
function fade(scene: Phaser.Scene, snd: Phaser.Sound.BaseSound, to: number, ms: number, then?: () => void) {
  const s = snd as Phaser.Sound.WebAudioSound;
  let from = 0;
  try { from = s.volume; } catch { then?.(); return; }
  scene.tweens.addCounter({ from: 0, to: 1, duration: ms,
    onUpdate: (tw) => { if (s.pendingRemove) return; try { s.setVolume(from + (to - from) * (tw.getValue() ?? 1)); } catch { /* schon weg */ } },
    onComplete: () => then?.() });
}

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
