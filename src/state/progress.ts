import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BodySystem } from '../data/types';
import { safeJSONStorage } from './storage';

export interface ProgressState {
  introSeen: boolean;
  scanned: Record<string /* classmateId */, string[] /* anatomyIds */>;
  /** Interior zones the player has entered/discovered per classmate. `'exterior'` is always discovered. */
  discoveredZones: Record<string /* classmateId */, string[] /* zoneIds */>;
  markScanned(classmateId: string, anatomyId: string): void;
  markZoneDiscovered(classmateId: string, zoneId: string): void;
  isZoneDiscovered(classmateId: string, zoneId: string): boolean;
  /** 0..1 share of a classmate's parts (optionally of one system) scanned. */
  completion(classmateId: string, system?: BodySystem): number;
  setIntroSeen(seen: boolean): void;
  reset(): void;

  // ---- game-side (set by content loader; UI may read but should not call) ----
  /** anatomyId → system for each loaded classmate, used for completion totals. Not persisted. */
  partIndex: Record<string, Record<string, BodySystem>>;
  registerParts(classmateId: string, parts: Record<string, BodySystem>): void;
}

function sanitizeIdMap(raw: unknown): Record<string, string[]> | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [classmate, ids] of Object.entries(raw)) {
    if (Array.isArray(ids)) out[classmate] = [...new Set(ids.filter((x): x is string => typeof x === 'string'))];
  }
  return out;
}

/** Well-formed parts of a saved progress blob; anything malformed is dropped. */
export function sanitizeSaved(
  saved: unknown,
): Partial<Pick<ProgressState, 'introSeen' | 'scanned' | 'discoveredZones'>> {
  if (typeof saved !== 'object' || saved === null) return {};
  const s = saved as Record<string, unknown>;
  const out: Partial<Pick<ProgressState, 'introSeen' | 'scanned' | 'discoveredZones'>> = {};
  if (typeof s.introSeen === 'boolean') out.introSeen = s.introSeen;
  const scanned = sanitizeIdMap(s.scanned);
  if (scanned) out.scanned = scanned;
  const discoveredZones = sanitizeIdMap(s.discoveredZones);
  if (discoveredZones) out.discoveredZones = discoveredZones;
  return out;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      introSeen: false,
      scanned: {},
      discoveredZones: {},
      partIndex: {},
      markScanned: (classmateId, anatomyId) =>
        set((s) => {
          const list = s.scanned[classmateId] ?? [];
          if (list.includes(anatomyId)) return s;
          return { scanned: { ...s.scanned, [classmateId]: [...list, anatomyId] } };
        }),
      markZoneDiscovered: (classmateId, zoneId) =>
        set((s) => {
          if (!zoneId || zoneId === 'exterior') return s;
          const list = s.discoveredZones[classmateId] ?? [];
          if (list.includes(zoneId)) return s;
          return { discoveredZones: { ...s.discoveredZones, [classmateId]: [...list, zoneId] } };
        }),
      isZoneDiscovered: (classmateId, zoneId) => {
        if (!zoneId || zoneId === 'exterior') return true;
        return (get().discoveredZones[classmateId] ?? []).includes(zoneId);
      },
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
      reset: () => set({ introSeen: false, scanned: {}, discoveredZones: {} }),
      registerParts: (classmateId, parts) =>
        set((s) => ({ partIndex: { ...s.partIndex, [classmateId]: parts } })),
    }),
    {
      name: 'wanderpaw.progress',
      version: 1,
      storage: safeJSONStorage,
      partialize: (s) => ({ introSeen: s.introSeen, scanned: s.scanned, discoveredZones: s.discoveredZones }),
      // Saved data is untrusted (old versions, hand edits, other tabs): keep only well-formed fields.
      merge: (persisted, current) => ({ ...current, ...sanitizeSaved(persisted) }),
    },
  ),
);
