import { Action, Engine } from './engine';
import type { Language } from './i18n';

const LANGUAGE_KEY = 'spurgux2.language';
const SAVE_KEY = 'spurgux2.save.v1';
export const MAX_ACTIONS = 20000;

export interface Save { version: 1; seed: number; actions: Action[] }

export function readLanguage(): Language | null {
  try {
    const value = localStorage.getItem(LANGUAGE_KEY);
    return value === 'fi' || value === 'en' ? value : null;
  } catch { return null; }
}

export function writeLanguage(language: Language): boolean {
  try { localStorage.setItem(LANGUAGE_KEY, language); return true; } catch { return false; }
}

export function seed(): number {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] & 0x7fffffff;
}

export function readSave(): { save: Save | null; error: 'invalidSave' | 'storageUnavailable' | null } {
  let raw: string | null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch { return { save: null, error: 'storageUnavailable' }; }
  if (!raw) return { save: null, error: null };
  try {
    if (raw.length > 100000) throw new Error('Oversized save');
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) throw new Error('Invalid save');
    const saved = value as Save;
    if (saved.version !== 1 || !Number.isInteger(saved.seed) || saved.seed < 0 || saved.seed > 0x7fffffff ||
      !Array.isArray(saved.actions) || saved.actions.length > MAX_ACTIONS ||
      saved.actions.some(a => !Number.isInteger(a) || a < Action.Up || a > Action.Wait)) throw new Error('Invalid save');
    return { save: { version: 1, seed: saved.seed, actions: [...saved.actions] }, error: null };
  } catch { return { save: null, error: 'invalidSave' }; }
}

export function restore(engine: Engine, saved: Save): void {
  engine.init(saved.seed);
  for (const action of saved.actions) {
    if (!engine.action(action)) throw new Error('Save cannot be replayed by this core');
  }
}

export function writeSave(saved: Save): boolean {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); return true; } catch { return false; }
}
