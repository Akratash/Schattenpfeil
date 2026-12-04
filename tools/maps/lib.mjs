// Hilfen zum Erzeugen von Tiled-Karten aus Code.
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hash(x, y, k) { let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

export class Grid {
  constructor(w, h, fill = 0) { this.w = w; this.h = h; this.d = new Array(w * h).fill(fill); }
  get(x, y, out = 0) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? out : this.d[y * this.w + x]; }
  set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = v; }
  disc(cx, cy, rx, ry, v) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, v); } }
  /** Zeichnet einen Weg entlang von Punkten mit gegebener Breite. */
  path(points, width, v) {
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
      for (let k = 0; k <= n; k++) { const t = k / n; this.disc(ax + (bx - ax) * t, ay + (by - ay) * t, width / 2, width / 2, v); }
    }
  }
  /** Entfernt Zellen, die fuer die Autotile-Kacheln zu duenn sind (oben+unten oder links+rechts fehlen). */
  clean(v) {
    for (let pass = 0; pass < 8; pass++) {
      let changed = false;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== v) continue;
        const n = this.get(x, y - 1, v) === v, s = this.get(x, y + 1, v) === v, w = this.get(x - 1, y, v) === v, e = this.get(x + 1, y, v) === v;
        if ((!n && !s) || (!w && !e)) { this.set(x, y, 0); changed = true; }
      }
      if (!changed) break;
    }
  }
}

/**
 * Autotile fuer die 3x3-Bloecke des Pakets (Ecken, Kanten, Mitte, Innenecken).
 * ox/oy = linke obere Kachel des 3x3-Blocks; Innenecken liegen bei (ox+5..6, oy+1..2).
 */
export function autotile(grid, v, x, y, ox, oy) {
  const is = (dx, dy) => grid.get(x + dx, y + dy, v) === v;
  const n = is(0, -1), s = is(0, 1), w = is(-1, 0), e = is(1, 0);
  if (!n && !w) return [ox, oy];
  if (!n && !e) return [ox + 2, oy];
  if (!s && !w) return [ox, oy + 2];
  if (!s && !e) return [ox + 2, oy + 2];
  if (!n) return [ox + 1, oy];
  if (!s) return [ox + 1, oy + 2];
  if (!w) return [ox, oy + 1];
  if (!e) return [ox + 2, oy + 1];
  if (!is(1, 1)) return [ox + 5, oy + 1];
  if (!is(-1, 1)) return [ox + 6, oy + 1];
  if (!is(1, -1)) return [ox + 5, oy + 2];
  if (!is(-1, -1)) return [ox + 6, oy + 2];
  return [ox + 1, oy + 1];
}

export function tiledMap({ w, h, layers, tilesets, objects }) {
  let id = 1;
  const L = layers.map((l) => ({ id: id++, name: l.name, type: 'tilelayer', width: w, height: h, x: 0, y: 0, opacity: 1, visible: l.visible !== false, data: l.data }));
  let oid = 1;
  const objs = objects.map((o) => ({ id: oid++, name: o.name ?? '', type: o.type, x: o.x, y: o.y, width: 0, height: 0, point: true, rotation: 0, visible: true,
    properties: Object.entries(o.props ?? {}).map(([name, value]) => ({ name, type: typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : typeof value === 'boolean' ? 'bool' : 'string', value })) }));
  L.push({ id: id++, name: 'Objekte', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: objs });
  return { type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
    width: w, height: h, tilewidth: 16, tileheight: 16, nextlayerid: id, nextobjectid: oid, layers: L, tilesets };
}
