/** Grundwerte des Spiels. Kampfwerte, die Verbesserungen aendern, stehen in config/upgrades.ts. */
export const VIEW_W = 384;
export const VIEW_H = 216;
export const TILE = 16;

export const PLAYER = {
  energyMax: 100,
  arrowSpeed: 250,
  arrowLife: 0.8,
  autoAimRange: 150,
  rollCost: 25,
  rollSpeed: 250,
  rollTime: 0.22,
  volleyCost: 40,
  hurtInvuln: 1.0,
} as const;

export const SAVE_KEY = 'schattenpfeil-v2';

/** Spalten im Figuren-Spritesheet des Grafikpakets. */
export const DIR_COL = { down: 0, up: 1, left: 2, right: 3 } as const;
export type Dir = keyof typeof DIR_COL;

export function dirFromVec(x: number, y: number): Dir {
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
  return y < 0 ? 'up' : 'down';
}

/** Erfahrung: EP fuer Stufe L -> L+1 = 20 + 15*(L-1). Stufe 6 braucht insgesamt 250 EP. */
export const XP_STEP = (level: number) => 20 + 15 * (level - 1);
export function levelFromXp(xp: number) {
  let level = 1, need = XP_STEP(1), rest = xp;
  while (rest >= need) { rest -= need; level++; need = XP_STEP(level); }
  return { level, into: rest, need };
}

/** Ultimativer Pfeil: ab Stufe 6, einmal pro Minute. */
export const ULTIMATE = { level: 6, cooldown: 60, speed: 520, width: 14 };
