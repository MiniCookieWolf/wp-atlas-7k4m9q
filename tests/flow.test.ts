import { beforeEach, describe, expect, it } from 'vitest';
import { useProgress, useSession } from '../src/state';
import { BACK_TARGET, goBack } from '../src/game/scenes/flow';
import { BUS_LENGTH, busLength, flightSpeed } from '../src/game/systems/busScale';

describe('screen flow', () => {
  beforeEach(() => {
    useProgress.getState().reset();
    useSession.getState().goTo('menu');
  });

  it('runs the intro on first play, then goes straight to level select', () => {
    useSession.getState().goTo('levelSelect');
    expect(useSession.getState().screen).toBe('intro');
    useProgress.getState().setIntroSeen(true);
    useSession.getState().goTo('levelSelect'); // from intro → allowed
    expect(useSession.getState().screen).toBe('levelSelect');
    useSession.getState().goTo('menu');
    useSession.getState().goTo('levelSelect');
    expect(useSession.getState().screen).toBe('levelSelect');
  });

  it('goes back one screen at a time and stops at the menu', () => {
    useProgress.getState().setIntroSeen(true);
    const s = useSession.getState();
    s.goTo('levelSelect');
    s.goTo('scenarioSelect');
    s.goTo('exploration');
    expect(goBack()).toBe(true);
    expect(useSession.getState().screen).toBe('scenarioSelect');
    goBack();
    goBack();
    expect(useSession.getState().screen).toBe('menu');
    expect(goBack()).toBe(false);
  });

  it('has a back target for every screen except the menu', () => {
    for (const [screen, target] of Object.entries(BACK_TARGET)) {
      if (screen === 'menu') expect(target).toBeNull();
      else expect(target).not.toBeNull();
    }
  });
});

describe('bus size and speed', () => {
  it('is 25 cm at full size and scales speed with size', () => {
    expect(busLength(1)).toBeCloseTo(BUS_LENGTH);
    expect(flightSpeed(0, busLength(1), false)).toBeCloseTo(BUS_LENGTH);
    expect(flightSpeed(1, busLength(1), true)).toBeCloseTo(10 * BUS_LENGTH * 2.5);
    expect(flightSpeed(0.5, busLength(0), false)).toBeLessThan(flightSpeed(0.5, busLength(1), false) / 100);
  });
});
