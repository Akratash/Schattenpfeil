import { buildStats, type Stats } from '../config/upgrades';
import { Save } from './Save';
import { levelFromXp } from '../config/game';

/** Spielstand, den alle Szenen teilen. */
export const State = {
  map: 'goldhain',
  /** Name des Startpunkts auf der Karte (nach Kartenwechsel). */
  spawn: '',
  x: -1,
  y: -1,
  hp: 12,
  gold: 0,
  ups: [] as string[],
  chests: [] as string[],
  /** Besiegte Bosse. */
  bosses: [] as string[],
  /** Geloeste Raetsel, gefundene Schluessel, geoeffnete Tueren. */
  flags: [] as string[],
  xp: 0,
  /** Gewaehlte Talente (alle 2 Stufen eins). */
  talents: [] as string[],
  /** Zaehler fuer Aufgaben (z. B. besiegte Moorschleime). */
  counts: {} as Record<string, number>,
  /** Kaeufe beim Haendler: Herzstuecke (+1 Herz) und Schriftrollen (Preis steigt). */
  shop: { heart: 0, scroll: 0 },
  get level() { return levelFromXp(State.xp).level; },
  stats: buildStats([]) as Stats,

  reset() { Object.assign(State, { map: 'mondhain', spawn: '', x: -1, y: -1, gold: 0, ups: [], chests: [], bosses: [], flags: [], xp: 0, talents: [], counts: {}, shop: { heart: 0, scroll: 0 } }); State.recalc(); State.hp = State.stats.maxHp; },
  load() {
    const s = Save.load();
    if (!s) { State.reset(); return false; }
    Object.assign(State, { map: s.map, x: s.x, y: s.y, hp: s.hp, gold: s.gold, ups: s.ups, chests: s.chests, bosses: s.bosses ?? [], flags: s.flags ?? [], spawn: s.spawn ?? '', xp: s.xp ?? 0, talents: s.talents ?? [], counts: s.counts ?? {}, shop: s.shop ?? { heart: 0, scroll: 0 } });
    State.recalc();
    return true;
  },
  has(flag: string) { return State.flags.includes(flag); },
  flag(flag: string) { if (!State.flags.includes(flag)) State.flags.push(flag); },
  addUpgrade(id: string) {
    const oldMax = State.stats.maxHp;
    State.ups.push(id);
    State.recalc();
    State.hp = id === 'heart' ? State.stats.maxHp : Math.min(State.stats.maxHp, State.hp + State.stats.maxHp - oldMax);
  },
  save() { Save.write({ map: State.map, x: State.x, y: State.y, hp: State.hp, gold: State.gold, ups: State.ups, chests: State.chests, bosses: State.bosses, flags: State.flags, spawn: State.spawn, xp: State.xp, talents: State.talents, counts: State.counts, shop: State.shop }); },
  recalc() { State.stats = buildStats(State.ups, State.talents, State.level); State.stats.maxHp += 4 * State.shop.heart; if (State.has('feuerpfeile')) State.stats.fire = true; },
  addTalent(id: string) {
    const oldMax = State.stats.maxHp;
    State.talents.push(id);
    State.recalc();
    State.hp = Math.min(State.stats.maxHp, State.hp + State.stats.maxHp - oldMax);
  },
  count(key: string, n = 1) { State.counts[key] = (State.counts[key] ?? 0) + n; return State.counts[key]; },
  /** Wie viele Talente man bei der aktuellen Stufe haben darf (Stufe 2, 4, 6, ...). */
  get talentSlots() { return Math.floor(State.level / 2); },
  /** Erfahrung dazu; gibt die neue Stufe zurueck, wenn ein Stufenaufstieg passiert ist. */
  addXp(n: number) {
    const before = State.level;
    State.xp += n;
    if (State.level > before) { State.recalc(); return State.level; }
    return 0;
  },
};
