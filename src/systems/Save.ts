import { SAVE_KEY } from '../config/game';

export interface SaveData {
  version: 2;
  map: string;
  x: number;
  y: number;
  hp: number;
  gold: number;
  ups: string[];
  chests: string[];
  xp?: number;
  bosses?: string[];
  flags?: string[];
  spawn?: string;
  shop?: { heart: number; scroll: number };
  talents?: string[];
  counts?: Record<string, number>;
  ngp?: number;
}

export const Save = {
  load(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as SaveData;
      return d.version === 2 ? d : null;
    } catch { return null; }
  },
  write(d: Omit<SaveData, 'version'>) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 2, ...d })); } catch { /* Speicher voll oder gesperrt */ }
  },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch { /* egal */ } },
};
