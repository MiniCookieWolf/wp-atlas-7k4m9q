import { afterEach, describe, expect, it, vi } from 'vitest';
import { sanitizeSaved, useProgress } from '../src/state/progress';

const KEY = 'wanderpaw.progress';

describe('progress persistence (C2.3)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    useProgress.getState().reset();
  });

  it('saves scans to localStorage and restores them on rehydrate', async () => {
    useProgress.getState().markScanned('linda', 'lips');
    useProgress.getState().setIntroSeen(true);
    const raw = localStorage.getItem(KEY)!;
    expect(JSON.parse(raw).state).toEqual({ introSeen: true, scanned: { linda: ['lips'] }, discoveredZones: {} });
    useProgress.setState({ introSeen: false, scanned: {}, discoveredZones: {} }); // simulate a fresh page (this also writes storage)…
    localStorage.setItem(KEY, raw); // …so put the earlier save back before reloading it
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().scanned.linda).toEqual(['lips']);
    expect(useProgress.getState().introSeen).toBe(true);
  });

  it('drops malformed saved data instead of crashing', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: { introSeen: 'yes', scanned: { linda: ['lips', 3, 'lips'], bad: 'x' } }, version: 1 }));
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().introSeen).toBe(false);
    expect(useProgress.getState().scanned).toEqual({ linda: ['lips'] });
    useProgress.getState().markScanned('linda', 'gingiva');
    expect(useProgress.getState().scanned.linda).toEqual(['lips', 'gingiva']);
    expect(sanitizeSaved(null)).toEqual({});
    expect(sanitizeSaved({ scanned: [] })).toEqual({});
  });

  it('survives corrupt JSON and storage that throws', async () => {
    localStorage.setItem(KEY, '{not json');
    await expect(useProgress.persist.rehydrate()).resolves.not.toThrow();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(() => useProgress.getState().markScanned('linda', 'uvula')).not.toThrow();
    expect(useProgress.getState().scanned.linda).toContain('uvula');
  });
});
