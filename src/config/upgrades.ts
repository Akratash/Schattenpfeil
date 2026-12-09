/** Verbesserungen aus Truhen (aus Schattenpfeil v1 uebernommen). */
export interface Stats {
  dmg: number; cd: number; arrows: number; pierce: number; bounce: number; crit: number; frost: boolean; poison: number;
  vamp: number; maxHp: number; speed: number; regen: number; volley: number; shield: boolean; luck: number;
  /** Aus Stufen und Talenten */
  dmgMul: number; critMul: number; bossMul: number; range: number; rollCost: number; volleyCost: number; hpRegen: number; boom: number; fire: boolean; bomb: boolean;
  critHeal: boolean; killHaste: number; shieldCd: number; dotTime: number; ultCd: number; chestChoices: number;
}

export interface Upgrade { id: string; name: string; desc: string; max: number; apply: (s: Stats) => void }

export const UPGRADES: Upgrade[] = [
  { id: 'dmg', name: 'Gehärtete Spitzen', desc: '+1 Pfeilschaden', max: 6, apply: (s) => { s.dmg += 1; } },
  { id: 'rate', name: 'Schnellsehne', desc: 'Schießt 15 % schneller', max: 5, apply: (s) => { s.cd *= 0.85; } },
  { id: 'twin', name: 'Zwillingspfeil', desc: '+1 Pfeil pro Schuss', max: 3, apply: (s) => { s.arrows += 1; } },
  { id: 'pierce', name: 'Durchschlag', desc: 'Pfeile durchbohren +1 Gegner', max: 3, apply: (s) => { s.pierce += 1; } },
  { id: 'crit', name: 'Adlerauge', desc: '+15 % Chance auf doppelten Schaden', max: 4, apply: (s) => { s.crit += 0.15; } },
  { id: 'frost', name: 'Frostpfeile', desc: 'Treffer verlangsamen Gegner', max: 1, apply: (s) => { s.frost = true; } },
  { id: 'poison', name: 'Giftpfeile', desc: 'Treffer vergiften (1 Schaden pro Sek.)', max: 3, apply: (s) => { s.poison += 1; } },
  { id: 'vamp', name: 'Blutdurst', desc: '12 % Chance, bei Sieg zu heilen', max: 3, apply: (s) => { s.vamp += 0.12; } },
  { id: 'heart', name: 'Elfenherz', desc: '+1 Herz und volle Heilung', max: 6, apply: (s) => { s.maxHp += 4; } },
  { id: 'speed', name: 'Windschritt', desc: '+12 % Laufgeschwindigkeit', max: 3, apply: (s) => { s.speed *= 1.12; } },
  { id: 'energy', name: 'Mondquelle', desc: 'Energie lädt 35 % schneller', max: 3, apply: (s) => { s.regen *= 1.35; } },
  { id: 'volley', name: 'Pfeilsturm', desc: 'Pfeilhagel feuert +3 Pfeile', max: 3, apply: (s) => { s.volley += 3; } },
  { id: 'shield', name: 'Mondschild', desc: 'Blockt alle 10 Sek. einen Treffer', max: 1, apply: (s) => { s.shield = true; } },
  { id: 'gold', name: 'Glücksfund', desc: 'Mehr Gold und Herzen von Gegnern', max: 2, apply: (s) => { s.luck += 0.5; } },
];

export function baseStats(): Stats {
  return { dmg: 2, cd: 0.42, arrows: 1, pierce: 0, bounce: 0, crit: 0.05, frost: false, poison: 0, vamp: 0, maxHp: 12, speed: 86, regen: 16, volley: 5, shield: false, luck: 0,
    dmgMul: 1, critMul: 2, bossMul: 1, range: 1, rollCost: 1, volleyCost: 1, hpRegen: 0, boom: 0, fire: false, bomb: false,
    critHeal: false, killHaste: 0, shieldCd: 10, dotTime: 3, ultCd: 1, chestChoices: 3 };
}

/**
 * Talente: alle 2 Stufen eins waehlen. Sie veraendern die Spielweise staerker als Truhen-Verbesserungen.
 */
export const TALENTS: Upgrade[] = [
  { id: 't-meister', name: 'Meisterschuss', desc: 'Kritische Treffer machen dreifachen statt doppelten Schaden', max: 1, apply: (s) => { s.critMul = 3; } },
  { id: 't-jagd', name: 'Jagdinstinkt', desc: '+30 % Schaden gegen Bosse', max: 2, apply: (s) => { s.bossMul += 0.3; } },
  { id: 't-falke', name: 'Falkenblick', desc: 'Pfeile fliegen 25 % weiter und schneller', max: 2, apply: (s) => { s.range += 0.25; } },
  { id: 't-leicht', name: 'Leichtfuß', desc: 'Rolle kostet 40 % weniger Energie', max: 1, apply: (s) => { s.rollCost *= 0.6; } },
  { id: 't-zaeh', name: 'Zähigkeit', desc: '+1 Herz', max: 3, apply: (s) => { s.maxHp += 4; } },
  { id: 't-segen', name: 'Mondsegen', desc: 'Heilt alle 10 Sek. ein Viertelherz', max: 2, apply: (s) => { s.hpRegen += 1; } },
  { id: 't-spreng', name: 'Sprengspitzen', desc: '20 % Chance: Pfeil explodiert und trifft alle in der Nähe', max: 2, apply: (s) => { s.boom += 0.2; } },
  { id: 't-abprall', name: 'Abpraller', desc: 'Pfeile springen nach einem Treffer zum nächsten Gegner', max: 2, apply: (s) => { s.bounce += 1; } },
  { id: 't-schatz', name: 'Schatzsucher', desc: 'Gegner lassen viel mehr Gold fallen', max: 1, apply: (s) => { s.luck += 0.6; } },
  { id: 't-raub', name: 'Lebensraub', desc: 'Kritische Treffer heilen ein Viertelherz', max: 1, apply: (s) => { s.critHeal = true; } },
  { id: 't-fieber', name: 'Jagdfieber', desc: 'Nach jedem Sieg 3 Sek. lang 30 % schneller', max: 1, apply: (s) => { s.killHaste += 0.3; } },
  { id: 't-panzer', name: 'Mondpanzer', desc: 'Mondschild, der alle 6 Sek. einen Treffer blockt', max: 1, apply: (s) => { s.shield = true; s.shieldCd = 6; } },
  { id: 't-hand', name: 'Ruhige Hand', desc: '+10 % Chance auf kritische Treffer', max: 2, apply: (s) => { s.crit += 0.1; } },
  { id: 't-dauer', name: 'Dauerfeuer', desc: 'Schießt 12 % schneller', max: 2, apply: (s) => { s.cd *= 0.88; } },
  { id: 't-gift', name: 'Giftmischer', desc: 'Gift und Feuer brennen doppelt so lange und +1 Schaden', max: 1, apply: (s) => { s.dotTime = 6; s.poison += 1; } },
  { id: 't-mond', name: 'Mondfokus', desc: 'Ultimativer Pfeil lädt 40 % schneller', max: 1, apply: (s) => { s.ultCd *= 0.6; } },
  { id: 't-atem', name: 'Tiefer Atem', desc: 'Energie lädt 30 % schneller', max: 2, apply: (s) => { s.regen *= 1.3; } },
  { id: 't-lanze', name: 'Lanzenspitze', desc: 'Pfeile durchbohren +1 Gegner', max: 2, apply: (s) => { s.pierce += 1; } },
  { id: 't-glueck', name: 'Glückspilz', desc: 'Truhen bieten 4 statt 3 Verbesserungen zur Wahl', max: 1, apply: (s) => { s.chestChoices = 4; } },
  { id: 't-sturm', name: 'Sturmhagel', desc: 'Pfeilhagel kostet 35 % weniger Energie und feuert +2 Pfeile', max: 1, apply: (s) => { s.volleyCost *= 0.65; s.volley += 2; } },
];

/** Bonus pro Stufe: +6 % Schaden und ein Viertelherz. */
export const LEVEL_BONUS = { dmg: 0.06, hp: 1 };

export function buildStats(ups: string[], talents: string[] = [], level = 1): Stats {
  const s = baseStats();
  for (const id of ups) UPGRADES.find((u) => u.id === id)?.apply(s);
  for (const id of talents) TALENTS.find((u) => u.id === id)?.apply(s);
  s.dmgMul += LEVEL_BONUS.dmg * (level - 1);
  s.maxHp += LEVEL_BONUS.hp * (level - 1);
  return s;
}

export function rollTalents(have: string[], n = 3): Upgrade[] {
  const pool = TALENTS.filter((u) => have.filter((x) => x === u.id).length < u.max);
  const out: Upgrade[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

export function rollChoices(ups: string[], n = 3): Upgrade[] {
  const pool = UPGRADES.filter((u) => ups.filter((x) => x === u.id).length < u.max);
  const out: Upgrade[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}
