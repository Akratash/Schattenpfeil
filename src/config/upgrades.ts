/** Verbesserungen aus Truhen (aus Schattenpfeil v1 uebernommen). */
export interface Stats {
  dmg: number; cd: number; arrows: number; pierce: number; bounce: number; crit: number; frost: boolean; poison: number;
  vamp: number; maxHp: number; speed: number; regen: number; volley: number; shield: boolean; luck: number;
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
  return { dmg: 2, cd: 0.42, arrows: 1, pierce: 0, bounce: 0, crit: 0.05, frost: false, poison: 0, vamp: 0, maxHp: 12, speed: 86, regen: 16, volley: 5, shield: false, luck: 0 };
}

export function buildStats(ups: string[]): Stats {
  const s = baseStats();
  for (const id of ups) UPGRADES.find((u) => u.id === id)?.apply(s);
  return s;
}

export function rollChoices(ups: string[], n = 3): Upgrade[] {
  const pool = UPGRADES.filter((u) => ups.filter((x) => x === u.id).length < u.max);
  const out: Upgrade[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}
