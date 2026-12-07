import { beforeEach, describe, expect, it } from 'vitest';
import { useProgress, useSession, useSettings } from '../src/state';
import { MIN_WORLD_SCALE, worldScale } from '../src/game/systems/busScale';

describe('progress store', () => {
  beforeEach(() => useProgress.getState().reset());

  it('tracks unique scans and completion per system', () => {
    const p = useProgress.getState();
    p.registerParts('linda', { tongue: 'digestive', molar: 'digestive', trachea: 'respiratory', lung: 'respiratory' });
    p.markScanned('linda', 'tongue');
    p.markScanned('linda', 'tongue');
    expect(useProgress.getState().scanned.linda).toEqual(['tongue']);
    expect(useProgress.getState().completion('linda')).toBeCloseTo(0.25);
    expect(useProgress.getState().completion('linda', 'digestive')).toBeCloseTo(0.5);
    expect(useProgress.getState().completion('linda', 'nervous')).toBe(0);
    expect(useProgress.getState().completion('nobody')).toBe(0);
  });
});

describe('session store', () => {
  it('clamps sliders and queues scan/teleport requests', () => {
    const s = useSession.getState();
    s.setSpeed(3);
    s.setBusScale(-1);
    expect(useSession.getState().speed).toBe(1);
    expect(useSession.getState().busScale).toBe(0);
    const before = useSession.getState().scanRequest;
    s.requestScan();
    expect(useSession.getState().scanRequest).toBe(before + 1);
    s.teleport('stomach');
    expect(useSession.getState().consumeTeleport()).toBe('stomach');
    expect(useSession.getState().consumeTeleport()).toBeNull();
  });

  it('resets exploration state when entering exploration', () => {
    const s = useSession.getState();
    s.setBusScale(0.2);
    s.setUiHidden(true);
    s.goTo('exploration');
    expect(useSession.getState().busScale).toBe(1);
    expect(useSession.getState().zoneId).toBe('exterior');
    expect(useSession.getState().uiHidden).toBe(false);
  });

  it('toggles Hide UI and Clean View Omnibus visibility setting', () => {
    const s = useSession.getState();
    expect(s.uiHidden).toBe(false);
    s.toggleUiHidden();
    expect(useSession.getState().uiHidden).toBe(true);
    s.toggleUiHidden();
    expect(useSession.getState().uiHidden).toBe(false);

    expect(useSettings.getState().uiScale).toBe(1);
    expect(useSettings.getState().showCrosshair).toBe(true);
    useSettings.getState().set({ uiScale: 0.8, showCrosshair: false });
    expect(useSettings.getState().uiScale).toBe(0.8);
    expect(useSettings.getState().showCrosshair).toBe(false);

    expect(useSettings.getState().hideBusInCleanView).toBe(false);
    useSettings.getState().set({ hideBusInCleanView: true });
    expect(useSettings.getState().hideBusInCleanView).toBe(true);
    useSettings.getState().set({ uiScale: 1, showCrosshair: true, hideBusInCleanView: false });
  });
});

describe('bus scale mapping', () => {
  it('maps the slider log-linearly', () => {
    expect(worldScale(1)).toBeCloseTo(1);
    expect(worldScale(0)).toBeCloseTo(MIN_WORLD_SCALE);
    expect(worldScale(0.5)).toBeCloseTo(Math.sqrt(MIN_WORLD_SCALE));
  });
});
