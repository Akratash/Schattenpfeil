import { buildStats, type Stats } from '../config/upgrades';
import { Save } from './Save';

/** Spielstand, den alle Szenen teilen. */
export const State = {
  map: 'goldhain',
  x: -1,
  y: -1,
  hp: 12,
  gold: 0,
  ups: [] as string[],
  chests: [] as string[],
  stats: buildStats([]) as Stats,

  reset() { Object.assign(State, { map: 'goldhain', x: -1, y: -1, gold: 0, ups: [], chests: [] }); State.stats = buildStats([]); State.hp = State.stats.maxHp; },
  load() {
    const s = Save.load();
    if (!s) { State.reset(); return false; }
    Object.assign(State, { map: s.map, x: s.x, y: s.y, hp: s.hp, gold: s.gold, ups: s.ups, chests: s.chests });
    State.stats = buildStats(State.ups);
    return true;
  },
  addUpgrade(id: string) {
    const oldMax = State.stats.maxHp;
    State.ups.push(id);
    State.stats = buildStats(State.ups);
    State.hp = id === 'heart' ? State.stats.maxHp : Math.min(State.stats.maxHp, State.hp + State.stats.maxHp - oldMax);
  },
  save() { Save.write({ map: State.map, x: State.x, y: State.y, hp: State.hp, gold: State.gold, ups: State.ups, chests: State.chests }); },
};
