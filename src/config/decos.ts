/**
 * Deko-Objekte aus dem Natur-Tileset (Kachel-Koordinaten, 16 px).
 * body: Kollisionsrechteck in Pixeln relativ zur linken oberen Ecke des Bildes (leer = begehbar).
 */
export interface DecoDef { tx: number; ty: number; w: number; h: number; body?: [number, number, number, number]; tex?: 'nature' | 'element'; cut?: boolean }

export const DECOS: Record<string, DecoDef> = {
  tree_round: { tx: 0, ty: 0, w: 2, h: 2, body: [9, 22, 14, 8] },
  tree_pine: { tx: 2, ty: 0, w: 2, h: 2, body: [9, 22, 14, 8] },
  tree_dead: { tx: 4, ty: 0, w: 2, h: 2, body: [9, 22, 14, 8] },
  tree_willow: { tx: 6, ty: 0, w: 2, h: 2, body: [9, 22, 14, 8] },
  tree_light: { tx: 16, ty: 0, w: 2, h: 2, body: [9, 22, 14, 8] },
  tree_light2: { tx: 18, ty: 0, w: 2, h: 2, body: [9, 22, 14, 8] },
  grove_pine: { tx: 0, ty: 2, w: 4, h: 3, body: [4, 30, 56, 16] },
  grove_round: { tx: 4, ty: 2, w: 4, h: 3, body: [4, 30, 56, 16] },
  grove_light: { tx: 16, ty: 2, w: 4, h: 3, body: [4, 30, 56, 16] },
  oak: { tx: 6, ty: 8, w: 2, h: 2, body: [10, 22, 12, 8] },
  stump_big: { tx: 2, ty: 8, w: 2, h: 2, body: [4, 10, 24, 18] },
  stump: { tx: 4, ty: 8, w: 1, h: 1, body: [2, 6, 12, 9] },
  log: { tx: 5, ty: 8, w: 1, h: 1, body: [1, 5, 14, 9] },
  rock_big: { tx: 13, ty: 8, w: 2, h: 2, body: [2, 8, 28, 22] },
  rock_grey: { tx: 16, ty: 8, w: 2, h: 2, body: [2, 8, 28, 22] },
  rock: { tx: 15, ty: 9, w: 1, h: 1, body: [1, 5, 14, 10] },
  stone: { tx: 4, ty: 13, w: 1, h: 1, body: [2, 6, 12, 9] },
  bush: { tx: 1, ty: 10, w: 1, h: 1, body: [2, 6, 12, 9], cut: true },
  bush2: { tx: 2, ty: 10, w: 1, h: 1, body: [2, 6, 12, 9], cut: true },
  bush3: { tx: 6, ty: 10, w: 1, h: 1, body: [2, 6, 12, 9], cut: true },
  fern: { tx: 0, ty: 10, w: 1, h: 1, cut: true },
  tallgrass: { tx: 3, ty: 10, w: 1, h: 1, cut: true },
  tallgrass2: { tx: 5, ty: 10, w: 1, h: 1, cut: true },
  signpost: { tx: 6, ty: 3, w: 1, h: 2, body: [5, 22, 6, 8], tex: 'element' },
  flower_sun: { tx: 0, ty: 11, w: 1, h: 1 },
  flower_sun2: { tx: 1, ty: 11, w: 1, h: 1 },
  flower_red: { tx: 3, ty: 11, w: 1, h: 1 },
  flower_white: { tx: 6, ty: 11, w: 1, h: 1 },
  clover: { tx: 2, ty: 11, w: 1, h: 1 },
};
