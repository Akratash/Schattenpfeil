import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config/game';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldScene } from './scenes/WorldScene';
import { HudScene } from './scenes/HudScene';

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
    width: VIEW_W,
    height: VIEW_H,
    backgroundColor: '#000000',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { gamepad: true, activePointers: 3 },
    scene: [BootScene, TitleScene, WorldScene, HudScene],
  });
}
start();
