import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config/game';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldScene } from './scenes/WorldScene';
import { HudScene } from './scenes/HudScene';

async function start() {
  try {
    const font = new FontFace('Pixel', 'url(assets/pack/ui/font.ttf)');
    (document.fonts as unknown as { add(f: FontFace): void }).add(await font.load());
  } catch { /* Schrift fehlt: Phaser nutzt dann eine Ersatzschrift */ }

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
