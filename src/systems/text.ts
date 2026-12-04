import Phaser from 'phaser';

/** Text in der Pixelschrift ("Pixel" = Tiny5), pixelgenau gerendert. Schriftgroessen in Vielfachen von 8 bleiben scharf. */
export function crispText(scene: Phaser.Scene, x: number, y: number, text: string, style: Phaser.Types.GameObjects.Text.TextStyle) {
  return scene.add.text(x, y, text, { fontFamily: 'Pixel, monospace', ...style }).setResolution(1);
}
