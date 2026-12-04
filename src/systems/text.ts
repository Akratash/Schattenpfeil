import Phaser from 'phaser';

const SP = ' ';
/** Die Pixelschrift hat ein sehr schmales Leerzeichen und kein ß: beides hier ausgleichen. */
export const pixelize = (s: string | string[]) =>
  (Array.isArray(s) ? s.join('\n') : String(s)).replace(/ß/g, 'ss').replace(/ /g, SP);

/** Text in der Pixelschrift des Grafikpakets ("Pixel"), pixelgenau gerendert. */
export function crispText(scene: Phaser.Scene, x: number, y: number, text: string, style: Phaser.Types.GameObjects.Text.TextStyle) {
  const width = style.wordWrap?.width;
  const s: Phaser.Types.GameObjects.Text.TextStyle = { fontFamily: 'Pixel, monospace', ...style };
  if (width) s.wordWrap = { callback: (txt: string, obj: Phaser.GameObjects.Text) => wrap(txt, obj, width) };
  const t = scene.add.text(x, y, pixelize(text), s).setResolution(1);
  const set = t.setText.bind(t);
  t.setText = (v: string | string[]) => set(pixelize(v));
  return t;
}

function wrap(txt: string, obj: Phaser.GameObjects.Text, width: number) {
  const ctx = obj.context;
  obj.style.syncFont(obj.canvas, ctx);
  const out: string[] = [];
  for (const para of txt.split('\n')) {
    let line = '';
    for (const word of para.split(SP)) {
      const test = line ? line + SP + word : word;
      if (line && ctx.measureText(test).width > width) { out.push(line); line = word; } else line = test;
    }
    out.push(line);
  }
  return out;
}
