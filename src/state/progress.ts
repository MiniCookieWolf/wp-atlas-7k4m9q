import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BodySystem } from '../data/types';
import { safeJSONStorage } from './storage';

export interface ProgressState {
  introSeen: boolean;
  scanned: Record<string /* classmateId */, string[] /* anatomyIds */>;
  markScanned(classmateId: string, anatomyId: string): void;
  /** 0..1 share of a classmate's parts (optionally of one system) scanned. */
  completion(classmateId: string, system?: BodySystem): number;
  setIntroSeen(seen: boolean): void;
  reset(): void;

  // ---- game-side (set by content loader; UI may read but should not call) ----
  /** anatomyId → system for each loaded classmate, used for completion totals. Not persisted. */
  partIndex: Record<string, Record<string, BodySystem>>;
  registerParts(classmateId: string, parts: Record<string, BodySystem>): void;
}

/** Well-formed parts of a saved progress blob; anything malformed is dropped. */
export function sanitizeSaved(saved: unknown): Partial<Pick<ProgressState, 'introSeen' | 'scanned'>> {
  if (typeof saved !== 'object' || saved === null) return {};
  const s = saved as Record<string, unknown>;
  const out: Partial<Pick<ProgressState, 'introSeen' | 'scanned'>> = {};
  if (typeof s.introSeen === 'boolean') out.introSeen = s.introSeen;
  if (typeof s.scanned === 'object' && s.scanned !== null && !Array.isArray(s.scanned)) {
    const scanned: Record<string, string[]> = {};
    for (const [classmate, ids] of Object.entries(s.scanned))
      if (Array.isArray(ids)) scanned[classmate] = [...new Set(ids.filter((x): x is string => typeof x === 'string'))];
    out.scanned = scanned;
  }
  return out;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      introSeen: false,
      scanned: {},
      partIndex: {},
      markScanned: (classmateId, anatomyId) =>
        set((s) => {
          const list = s.scanned[classmateId] ?? [];
          if (list.includes(anatomyId)) return s;
          return { scanned: { ...s.scanned, [classmateId]: [...list, anatomyId] } };
        }),
      completion: (classmateId, system) => {
        const { scanned, partIndex } = get();
        const parts = partIndex[classmateId];
        if (!parts) return 0;
        const ids = Object.keys(parts).filter((id) => !system || parts[id] === system);
        if (ids.length === 0) return 0;
        const done = new Set(scanned[classmateId] ?? []);
        return ids.filter((id) => done.has(id)).length / ids.length;
      },
      setIntroSeen: (introSeen) => set({ introSeen }),
      reset: () => set({ introSeen: false, scanned: {} }),
      registerParts: (classmateId, parts) =>
        set((s) => ({ partIndex: { ...s.partIndex, [classmateId]: parts } })),
    }),
    {
      name: 'wanderpaw.progress',
      version: 1,
      storage: safeJSONStorage,
      partialize: (s) => ({ introSeen: s.introSeen, scanned: s.scanned }),
      // Saved data is untrusted (old versions, hand edits, other tabs): keep only well-formed fields.
      merge: (persisted, current) => ({ ...current, ...sanitizeSaved(persisted) }),
    },
  ),
);
