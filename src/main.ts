import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config/game';
import { UI } from './ui/Overlay';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldScene } from './scenes/WorldScene';
import { HudScene } from './scenes/HudScene';

/**
 * Pixelgenaue Skalierung: Jedes Spielpixel wird zu genau z Bildschirmpixeln (ganze Zahl).
 * Dadurch bleibt alles scharf und nichts flimmert beim Laufen. Die Spielflaeche ist dafuer
 * nicht immer genau 384x216, sondern so gross, dass sie den Bildschirm fuellt (mindestens 384x216).
 */
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const pw = Math.floor(window.innerWidth * dpr), ph = Math.floor(window.innerHeight * dpr);
  const z = Math.max(1, Math.min(Math.floor(ph / VIEW_H), Math.floor(pw / VIEW_W)));
  return { w: Math.floor(pw / z), h: Math.floor(ph / z), zoom: z / dpr };
}

async function start() {
  // Pixel: Fliesstext (Tiny5, gut lesbar). PixelTitle: dicke Titelschrift aus dem Grafikpaket.
  const fonts: [string, string][] = [['Pixel', 'assets/fonts/tiny5.woff2'], ['PixelTitle', 'assets/pack/ui/font.ttf']];
  await Promise.all(fonts.map(async ([name, url]) => {
    try { (document.fonts as unknown as { add(f: FontFace): void }).add(await new FontFace(name, `url(${url})`).load()); }
    catch { /* Schrift fehlt: Phaser nutzt dann eine Ersatzschrift */ }
  }));

  (window as unknown as { game: Phaser.Game }).game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: fit().w,
    height: fit().h,
    backgroundColor: '#000000',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, zoom: fit().zoom, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { gamepad: true, activePointers: 3 },
    scene: [BootScene, TitleScene, WorldScene, HudScene],
  });
  const game = (window as unknown as { game: Phaser.Game }).game;
  UI.attach(game);
  guard(game);
  let t = 0;
  const relayout = () => {
    const f = fit();
    game.scale.setZoom(f.zoom);
    game.scale.resize(f.w, f.h);
    UI.layout();
  };
  window.addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(relayout, 150); });
}
start();

/**
 * Fehler abfangen statt einfrieren: Ein Fehler in einem Bild soll nicht das ganze Spiel anhalten.
 * Die Meldung erscheint kurz oben im Bild (für Screenshots) und wird gespeichert.
 */
const ERR_KEY = 'schattenpfeil-errors';
const seen = new Set<string>();
export function reportError(e: unknown) {
  const err = e instanceof Error ? e : new Error(String(e));
  const where = (err.stack ?? '').split('\n').slice(1, 3).map((l) => l.trim().replace(/https?:\/\/[^ )]*\//g, '')).join(' < ');
  const text = `${err.message} @ ${where}`.slice(0, 300);
  if (seen.has(text)) return;
  seen.add(text);
  try {
    const list = JSON.parse(localStorage.getItem(ERR_KEY) ?? '[]') as string[];
    list.unshift(`${new Date().toISOString().slice(0, 16)} ${text}`);
    localStorage.setItem(ERR_KEY, JSON.stringify(list.slice(0, 5)));
  } catch { /* egal */ }
  UI.error(`Fehler (bitte Screenshot an Akratash): ${text}`);
  console.error(err);
}

function guard(game: Phaser.Game) {
  window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message));
  window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason));
  // Phaser ruft game.step einmal pro Bild auf. Wirft ein Bild einen Fehler, läuft das nächste trotzdem.
  const step = game.step.bind(game);
  game.step = (time: number, delta: number) => { try { step(time, delta); } catch (e) { reportError(e); } };
  game.events.once('ready', () => {
    const canvas = game.canvas;
    canvas.addEventListener('webglcontextlost', () => reportError(new Error('Grafik (WebGL) verloren')));
  });
}
