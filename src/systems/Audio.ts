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
    try { localStorage.setItem('schattenpfeil-mute', this.muted ? '1' : '0'); } catch { /* egal */ }
    this.apply(scene);
  },

  /** Lautsprecher-Knopf oben rechts (antippen oder Taste M). Als HTML-Knopf, damit er auf jedem Handy zuverlaessig reagiert. */
  addMuteButton(scene: Phaser.Scene) {
    this.apply(scene);
    let el = document.getElementById('mute') as HTMLButtonElement | null;
    if (!el) {
      el = document.createElement('button');
      el.id = 'mute';
      el.setAttribute('aria-label', 'Ton an/aus');
      const root = document.getElementById('ui') ?? document.body;
      root.appendChild(el);
    }
    const btn = el;
    const draw = () => { btn.innerHTML = this.muted ? SPEAKER_OFF : SPEAKER_ON; btn.classList.toggle('off', this.muted); };
    btn.onpointerdown = (ev) => { ev.preventDefault(); ev.stopPropagation(); this.toggleMute(scene); draw(); };
    btn.style.display = '';
    draw();
    scene.input.keyboard?.on('keydown-M', () => { this.toggleMute(scene); draw(); });
    scene.events.once('shutdown', () => { btn.onpointerdown = null; });
  },

  apply(scene: Phaser.Scene) {
    scene.sound.mute = this.muted;
    scene.sound.volume = this.muted ? 0 : 1;
  },

  sfx(scene: Phaser.Scene, key: string, volume = 0.5, detune = 0) {
    scene.sound.play(key, { volume, detune: detune + Phaser.Math.Between(-60, 60) });
  },
};

const SPEAKER = '<svg viewBox="0 0 16 16" width="100%" height="100%"><path d="M2 6h3l4-3v10l-4-3H2z" fill="#fff"/>';
const SPEAKER_ON = SPEAKER + '<path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6 6 0 0 1 0 9" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>';
const SPEAKER_OFF = SPEAKER + '<path d="M11 6l4 4M15 6l-4 4" stroke="#ff6060" stroke-width="1.6" stroke-linecap="round"/></svg>';
