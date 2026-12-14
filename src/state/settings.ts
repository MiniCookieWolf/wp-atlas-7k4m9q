import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { safeJSONStorage } from './storage';
import { useProgress } from './progress';

export type Quality = 'low' | 'medium' | 'high';
export type CameraMode = 'third' | 'first';

export interface SettingsValues {
  quality: Quality;
  volume: { master: number; music: number; sfx: number; voice: number }; // 0..1
  touchSensitivity: number; // 0.25..2, 1 = default
  invertY: boolean;
  defaultCamera: CameraMode;
  subtitles: boolean;
  textScale: number; // 1 = 100%
  uiScale: number; // 0.65..1.25 HUD control scaling
  showCrosshair: boolean;
  clinicPelvis: boolean;
  clinicMammary: boolean;
  hideBusInCleanView: boolean;
  /** Debug toggle: bypasses discovery lock on Instant Teleport, 10% Clinical Exam Table, and 25% classmate unlock. */
  debugUnlockAll: boolean;
}

export interface SettingsState extends SettingsValues {
  set(partial: Partial<SettingsValues>): void;
  resetProgress(): void;
}

export const defaultSettings: SettingsValues = {
  quality: 'medium',
  volume: { master: 0.8, music: 0.6, sfx: 0.8, voice: 1 },
  touchSensitivity: 1,
  invertY: false,
  defaultCamera: 'third',
  subtitles: true,
  textScale: 1,
  uiScale: 1,
  showCrosshair: true,
  clinicPelvis: false,
  clinicMammary: false,
  hideBusInCleanView: false,
  debugUnlockAll: false,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      set: (partial) => set(partial),
      resetProgress: () => useProgress.getState().reset(),
    }),
    {
      name: 'wanderpaw.settings',
      version: 2,
      storage: safeJSONStorage,
      // v2 added the voice dialogue slider; older saves keep their other volumes and get the default voice level
      migrate: (saved, version) => {
        const s = (saved ?? {}) as Partial<SettingsValues>;
        if (version < 2) s.volume = { ...defaultSettings.volume, ...s.volume };
        return s as SettingsValues;
      },
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<SettingsValues>;
        return { ...current, ...s, volume: { ...defaultSettings.volume, ...s.volume } };
      },
      partialize: ({ set: _set, resetProgress: _reset, ...values }) => values,
    },
  ),
);
