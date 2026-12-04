/** Gegnertypen. Werte hier aendern, um Schwierigkeit anzupassen (Schaden in Viertelherzen). */
export interface EnemyDef {
  name: string;
  sprite: string;
  hp: number;
  speed: number;
  damage: number;
  aggro: number;
  behavior: 'chase' | 'ranged' | 'charger';
  gold: [number, number];
  heartChance: number;
  /** Erfahrungspunkte beim Besiegen */
  xp: number;
}

export const ENEMIES: Record<string, EnemyDef> = {
  wolf: { name: 'Waldwolf', sprite: 'wolf', hp: 6, speed: 64, damage: 2, aggro: 120, behavior: 'chase', gold: [1, 2], heartChance: 0.12, xp: 5 },
  kobold: { name: 'Kobold', sprite: 'kobold', hp: 5, speed: 40, damage: 2, aggro: 140, behavior: 'ranged', gold: [1, 3], heartChance: 0.12, xp: 6 },
  gnoll: { name: 'Gnoll', sprite: 'gnoll', hp: 16, speed: 34, damage: 4, aggro: 130, behavior: 'charger', gold: [3, 6], heartChance: 0.3, xp: 15 },
  grimmzahn: { name: 'Grimmzahn', sprite: 'boss-idle', hp: 220, speed: 50, damage: 3, aggro: 999, behavior: 'chase', gold: [30, 40], heartChance: 1, xp: 120 },
};
