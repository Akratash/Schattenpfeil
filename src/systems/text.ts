import Phaser from 'phaser';

/**
 * Text, der trotz Pixel-Art-Modus scharf bleibt: hoehere Aufloesung und weiche Filterung.
 * In Meilenstein 1 wird das durch eine echte Pixelschrift (Bitmap-Font) ersetzt.
 */
export function crispText(scene: Phaser.Scene, x: number, y: number, text: string, style: Phaser.Types.GameObjects.Text.TextStyle) {
  const t = scene.add.text(x, y, text, style).setResolution(4);
  t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return t;
}
