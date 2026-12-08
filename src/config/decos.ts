/**
 * Deko-Objekte aus dem Natur-Tileset (Kachel-Koordinaten, 16 px).
 * body: Kollisionsrechteck in Pixeln relativ zur linken oberen Ecke des Bildes (leer = begehbar).
 */
export interface DecoDef { tx: number; ty: number; w: number; h: number; body?: [number, number, number, number]; tex?: 'nature' | 'element' | 'house'; cut?: boolean }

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
  // Kueste
  schilf: { tx: 11, ty: 8, w: 1, h: 3, body: [4, 38, 8, 8] },
  koralle: { tx: 4, ty: 14, w: 1, h: 1, body: [2, 5, 12, 10] },
  koralle_gross: { tx: 7, ty: 14, w: 2, h: 2, body: [3, 8, 26, 20] },
  klippe: { tx: 17, ty: 10, w: 3, h: 3, body: [3, 14, 42, 32] },
  // Haeuser und Schrein aus dem Haus-Tileset
  house_orange: { tx: 0, ty: 0, w: 4, h: 3, body: [2, 18, 60, 28], tex: 'house' },
  house_beige: { tx: 4, ty: 0, w: 4, h: 3, body: [2, 18, 60, 28], tex: 'house' },
  house_orange2: { tx: 8, ty: 0, w: 4, h: 3, body: [2, 18, 60, 28], tex: 'house' },
  house_red: { tx: 12, ty: 0, w: 4, h: 3, body: [2, 18, 60, 28], tex: 'house' },
  shop_blue: { tx: 16, ty: 0, w: 3, h: 3, body: [1, 18, 46, 28], tex: 'house' },
  shop_green: { tx: 19, ty: 0, w: 4, h: 3, body: [1, 18, 62, 28], tex: 'house' },
  house_stone: { tx: 23, ty: 0, w: 3, h: 3, body: [2, 18, 44, 28], tex: 'house' },
  house_wood: { tx: 26, ty: 0, w: 3, h: 3, body: [2, 18, 44, 28], tex: 'house' },
  shrine: { tx: 3, ty: 15, w: 2, h: 2, body: [4, 16, 24, 14], tex: 'house' },
};
