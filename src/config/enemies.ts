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

import { State } from '../systems/State';

export const BOSS_IDS = ['grimmzahn', 'quakmor', 'tintakor'];

/** New Game+: normale Gegner +2 % pro Stufe, Bosse +3 % (Leben und Schaden); etwas mehr EP und Gold als Ausgleich. */
export function ngDef(kind: string, def: EnemyDef): EnemyDef {
  const n = State.ngp;
  if (!n) return def;
  const m = 1 + n * (BOSS_IDS.includes(kind) ? 0.03 : 0.02), r = 1 + n * 0.05;
  return { ...def, hp: Math.round(def.hp * m), damage: def.damage * m, xp: Math.round(def.xp * r), gold: [Math.round(def.gold[0] * r), Math.round(def.gold[1] * r)] };
}

export const ENEMIES: Record<string, EnemyDef> = {
  wolf: { name: 'Waldwolf', sprite: 'wolf', hp: 6, speed: 64, damage: 2, aggro: 120, behavior: 'chase', gold: [1, 2], heartChance: 0.12, xp: 5 },
  kobold: { name: 'Kobold', sprite: 'kobold', hp: 5, speed: 40, damage: 2, aggro: 140, behavior: 'ranged', gold: [1, 3], heartChance: 0.12, xp: 6 },
  gnoll: { name: 'Gnoll', sprite: 'gnoll', hp: 16, speed: 34, damage: 4, aggro: 130, behavior: 'charger', gold: [3, 6], heartChance: 0.3, xp: 15 },
  // Land 2: Nebelsümpfe (stärker, mehr EP)
  schleim: { name: 'Moorschleim', sprite: 'schleim', hp: 14, speed: 38, damage: 3, aggro: 110, behavior: 'chase', gold: [2, 3], heartChance: 0.15, xp: 11 },
  natter: { name: 'Sumpfnatter', sprite: 'natter', hp: 16, speed: 58, damage: 4, aggro: 130, behavior: 'charger', gold: [2, 4], heartChance: 0.15, xp: 14 },
  kappa: { name: 'Kappa', sprite: 'kappa', hp: 14, speed: 42, damage: 3, aggro: 150, behavior: 'ranged', gold: [2, 4], heartChance: 0.15, xp: 14 },
  panzer: { name: 'Panzerschnecke', sprite: 'panzer', hp: 34, speed: 26, damage: 5, aggro: 100, behavior: 'chase', gold: [4, 7], heartChance: 0.35, xp: 24 },
  quakmor: { name: 'Quakmor', sprite: 'frog-idle', hp: 420, speed: 46, damage: 5, aggro: 999, behavior: 'chase', gold: [50, 70], heartChance: 1, xp: 260 },
  // Land 3: Sonnenküste
  krabbe: { name: 'Panzerkrabbe', sprite: 'krabbe', hp: 26, speed: 42, damage: 4, aggro: 120, behavior: 'chase', gold: [3, 5], heartChance: 0.18, xp: 20 },
  oktopus: { name: 'Tintenfisch', sprite: 'oktopus', hp: 22, speed: 40, damage: 4, aggro: 160, behavior: 'ranged', gold: [3, 5], heartChance: 0.18, xp: 22 },
  fisch: { name: 'Springfisch', sprite: 'fisch', hp: 24, speed: 66, damage: 5, aggro: 130, behavior: 'charger', gold: [3, 6], heartChance: 0.18, xp: 24 },
  schaedel: { name: 'Piratenschädel', sprite: 'schaedel', hp: 42, speed: 50, damage: 6, aggro: 120, behavior: 'chase', gold: [6, 10], heartChance: 0.35, xp: 36 },
  tintakor: { name: 'Tintakor', sprite: 'squid-idle', hp: 700, speed: 48, damage: 6, aggro: 999, behavior: 'chase', gold: [80, 100], heartChance: 1, xp: 450 },
  grimmzahn: { name: 'Grimmzahn', sprite: 'boss-idle', hp: 220, speed: 50, damage: 3, aggro: 999, behavior: 'chase', gold: [30, 40], heartChance: 1, xp: 120 },
};
