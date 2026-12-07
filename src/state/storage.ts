import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/**
 * localStorage that never throws (private mode, blocked storage, quota).
 * The game keeps working in memory if storage is unavailable (PLAN.md §4.5).
 */
const memory = new Map<string, string>();

const safeLocalStorage: StateStorage = {
  getItem(name) {
    try {
      return window.localStorage.getItem(name) ?? memory.get(name) ?? null;
    } catch {
      return memory.get(name) ?? null;
    }
  },
  setItem(name, value) {
    memory.set(name, value);
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* storage unavailable: keep in memory only */
    }
  },
  removeItem(name) {
    memory.delete(name);
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

export const safeJSONStorage = createJSONStorage(() => safeLocalStorage);
