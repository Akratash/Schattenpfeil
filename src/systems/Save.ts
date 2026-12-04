import { SAVE_KEY } from '../config/game';

export interface SaveData {
  version: 1;
  map: string;
  x: number;
  y: number;
  hp: number;
}

export const Save = {
  load(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw) as SaveData;
      return d.version === 1 ? d : null;
    } catch { return null; }
  },
  write(d: Omit<SaveData, 'version'>) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, ...d })); } catch { /* Speicher voll oder gesperrt */ }
  },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch { /* egal */ } },
};
