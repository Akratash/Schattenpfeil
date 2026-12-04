// Kleine Hilfsbibliothek: Pixel-Leinwand im Speicher, Ausgabe als PNG.
import { PNG } from 'pngjs';
import fs from 'node:fs';
import path from 'node:path';

export function hexToRgba(hex, a = 255) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

export class Canvas {
  constructor(w, h) { this.w = w; this.h = h; this.png = new PNG({ width: w, height: h }); this.png.data.fill(0); }
  set(x, y, rgba) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.png.data;
    const a = rgba[3] / 255;
    if (a >= 1 || d[i + 3] === 0) { d[i] = rgba[0]; d[i + 1] = rgba[1]; d[i + 2] = rgba[2]; d[i + 3] = rgba[3]; return; }
    d[i] = Math.round(rgba[0] * a + d[i] * (1 - a));
    d[i + 1] = Math.round(rgba[1] * a + d[i + 1] * (1 - a));
    d[i + 2] = Math.round(rgba[2] * a + d[i + 2] * (1 - a));
    d[i + 3] = Math.max(d[i + 3], rgba[3]);
  }
  rect(x, y, w, h, color) { const c = typeof color === 'string' ? hexToRgba(color) : color; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  /** Zeichnet ein Sprite aus Textzeilen; jedes Zeichen ist ein Paletten-Schluessel, '.' ist transparent. */
  rows(ox, oy, rows, pal, flip = false) {
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch !== '.' && pal[ch]) this.set(ox + (flip ? row.length - 1 - x : x), oy + y, hexToRgba(pal[ch])); } });
  }
  save(file) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, PNG.sync.write(this.png)); }
}

export function hash(x, y, k) { let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
