/** Grundwerte des Spiels. Inhalte (Gegner, Gegenstaende) kommen spaeter nach data/. */
export const VIEW_W = 384;
export const VIEW_H = 216;
export const TILE = 16;

export const PLAYER = {
  speed: 86,
  maxHp: 8,
  energyMax: 100,
  energyRegen: 16,
  shootCooldown: 0.42,
  arrowSpeed: 260,
  arrowDamage: 2,
  autoAimRange: 150,
  rollCost: 25,
  rollSpeed: 260,
  rollTime: 0.22,
  volleyCost: 40,
  volleyArrows: 5,
} as const;

export const SAVE_KEY = 'schattenpfeil-v2';
