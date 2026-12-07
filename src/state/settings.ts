import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { safeJSONStorage } from './storage';
import { useProgress } from './progress';

export type Quality = 'low' | 'medium' | 'high';
export type CameraMode = 'third' | 'first';

export interface SettingsValues {
  quality: Quality;
  volume: { master: number; music: number; sfx: number }; // 0..1
  touchSensitivity: number; // 0.25..2, 1 = default
  invertY: boolean;
  defaultCamera: CameraMode;
  subtitles: boolean;
  textScale: number; // 1 = 100%
  uiScale: number; // 0.65..1.25 HUD control scaling
  showCrosshair: boolean;
  hideBusInCleanView: boolean;
  /** Debug toggle: bypasses discovery lock on Instant Teleport, 10% Clinical Exam Table, and 50% classmate unlock. */
  debugUnlockAll: boolean;
}

export interface SettingsState extends SettingsValues {
  set(partial: Partial<SettingsValues>): void;
  resetProgress(): void;
}

export const defaultSettings: SettingsValues = {
  quality: 'medium',
  volume: { master: 0.8, music: 0.6, sfx: 0.8 },
  touchSensitivity: 1,
  invertY: false,
  defaultCamera: 'third',
  subtitles: true,
  textScale: 1,
  uiScale: 1,
  showCrosshair: true,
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
      version: 1,
      storage: safeJSONStorage,
      partialize: ({ set: _set, resetProgress: _reset, ...values }) => values,
    },
  ),
);
