// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AnatomyDatabase, ClassmateConfig } from '../src/data/types';
import { BUILT_ZONES } from '../src/game/scenes/useTeleport';
import { buildAutoTourStops, createAutoTourState } from '../src/game/systems/autoTour';
import { useProgress, useSession } from '../src/state';

const lindaConfig = JSON.parse(readFileSync('public/content/linda/classmate.json', 'utf8')) as ClassmateConfig;
const lindaAnatomy = JSON.parse(readFileSync('public/content/linda/anatomy.json', 'utf8')) as AnatomyDatabase;
const marisConfig = JSON.parse(readFileSync('public/content/maris/classmate.json', 'utf8')) as ClassmateConfig;
const marisAnatomy = JSON.parse(readFileSync('public/content/maris/anatomy.json', 'utf8')) as AnatomyDatabase;

describe('Auto-Tour planner & session state', () => {
  beforeEach(() => {
    useProgress.getState().reset();
    useSession.getState().goTo('menu');
  });

  it('orders queued systems verbatim and groups stops by anatomical zone order', () => {
    const plan = buildAutoTourStops({
      systemQueue: ['urinary', 'digestive'],
      config: lindaConfig,
      anatomy: lindaAnatomy,
      scenarioId: 'clinic',
      builtZones: BUILT_ZONES,
      unscannedOnly: false,
    });

    expect(plan.stops.length).toBeGreaterThan(20);
    const systemsInOrder = plan.stops.map((id) => lindaAnatomy[id]!.system);
    const firstDigestiveIdx = systemsInOrder.indexOf('digestive');
    expect(firstDigestiveIdx).toBeGreaterThan(0);
    // All urinary stops finish before digestive begins.
    expect(systemsInOrder.slice(0, firstDigestiveIdx).every((s) => s === 'urinary')).toBe(true);
    expect(systemsInOrder.slice(firstDigestiveIdx).every((s) => s === 'digestive')).toBe(true);
    // Mouth landmarks come before large_intestine inside digestive.
    const zonesInDigestive = plan.stops.slice(firstDigestiveIdx).map((id) => lindaAnatomy[id]!.zone);
    expect(zonesInDigestive.indexOf('mouth')).toBeLessThan(zonesInDigestive.indexOf('large_intestine'));
  });

  it('filters out already-scanned parts when unscannedOnly is enabled', () => {
    const all = buildAutoTourStops({
      systemQueue: ['respiratory'],
      config: lindaConfig,
      anatomy: lindaAnatomy,
      scenarioId: 'couch',
      builtZones: BUILT_ZONES,
      unscannedOnly: false,
    });
    const skipped = new Set(all.stops.slice(0, 3));
    const filtered = buildAutoTourStops({
      systemQueue: ['respiratory'],
      config: lindaConfig,
      anatomy: lindaAnatomy,
      scenarioId: 'couch',
      builtZones: BUILT_ZONES,
      scannedIds: skipped,
      unscannedOnly: true,
    });
    expect(filtered.stops.length).toBe(all.stops.length - 3);
    for (const id of skipped) expect(filtered.stops).not.toContain(id);
  });

  it('excludes clinical-only organs during Maris Whole Day but includes them in clinic', () => {
    const wholeDay = buildAutoTourStops({
      systemQueue: ['reproductive'],
      config: marisConfig,
      anatomy: marisAnatomy,
      scenarioId: 'whole_day',
      builtZones: BUILT_ZONES,
      unscannedOnly: false,
    });
    expect(wholeDay.stops).toEqual([]);

    const clinic = buildAutoTourStops({
      systemQueue: ['reproductive'],
      config: marisConfig,
      anatomy: marisAnatomy,
      scenarioId: 'clinic',
      builtZones: BUILT_ZONES,
      unscannedOnly: false,
    });
    expect(clinic.stops.length).toBeGreaterThan(0);
  });

  it('manages session autoTour start, dialogueBusy, skip, and cancel/stop cleanup', () => {
    const plan = buildAutoTourStops({
      systemQueue: ['circulatory'],
      config: lindaConfig,
      anatomy: lindaAnatomy,
      scenarioId: 'clinic',
      builtZones: BUILT_ZONES,
      unscannedOnly: false,
    });
    const tour = createAutoTourState({
      systemQueue: ['circulatory'],
      stops: plan.stops,
      anatomy: lindaAnatomy,
      unscannedOnly: false,
    })!;
    expect(tour).not.toBeNull();
    expect(tour.stage).toBe('flying');

    const s = useSession.getState();
    s.startAutoTour(tour);
    expect(useSession.getState().autoTour?.active).toBe(true);
    expect(useSession.getState().autopilotTarget).toBe(plan.stops[0]);

    s.setDialogueBusy(true);
    expect(useSession.getState().dialogueBusy).toBe(true);

    const prevSkip = useSession.getState().autoTourSkipNonce;
    s.skipAutoTourStop();
    expect(useSession.getState().autoTourSkipNonce).toBe(prevSkip + 1);

    // Manual override via cancelAutopilot cleanly aborts Auto-Tour too.
    s.cancelAutopilot();
    expect(useSession.getState().autoTour).toBeNull();
  });
});
