// @vitest-environment node
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  WALK_TO_SEA_HOUR,
  formatRoutineClock,
  isMarisSleeping,
  marisRoutineStore,
  marisTerrainY,
  routinePhaseAt,
  sampleMarisRoutine,
} from '../src/game/systems/marisRoutine';
import { LinePicker, eventLines, scanLines } from '../src/game/systems/dialogue';
import { resolveExpression } from '../src/ui/hud/dialogueFeed';
import { BUS_LENGTH, busLength, flightSpeed } from '../src/game/systems/busScale';
import { zoneUnit } from '../src/game/systems/zones';
import type { AnatomyDatabase, DialogueFile } from '../src/data/types';
import { UNAWARE_FORBIDDEN_RE, validateAnatomy, validateClassmateConfig, validateDialogue } from '../src/data/validate';
import { MAX_FLIGHT_SPEED, useSession } from '../src/state';

describe('Maris Whole Day routine & ocean bathymetry', () => {
  beforeEach(() => marisRoutineStore.getState().reset());

  it('cycles across beach_relax, ocean_hunt, and beach_sleep with physiological dive vitals', () => {
    const morning = sampleMarisRoutine(9.5);
    expect(morning.phase).toBe('beach_relax');
    expect(morning.clockLabel).toBe('09:30');
    expect(morning.submerged).toBe(false);
    expect(morning.eyesClosed).toBe(false);
    expect(morning.heartRateBpm).toBe(18);
    expect(morning.breathsPerMinute).toBe(3);
    expect(morning.starOpacity).toBe(0);

    const hunt = sampleMarisRoutine(16.5);
    expect(hunt.phase).toBe('ocean_hunt');
    expect(hunt.submerged).toBe(true);
    expect(hunt.eyesClosed).toBe(false);
    expect(hunt.heartRateBpm).toBe(8);
    expect(hunt.breathsPerMinute).toBe(0);
    expect(hunt.position[1]).toBeLessThan(-35);
    expect(hunt.position[2]).toBeLessThan(-90);

    const night = sampleMarisRoutine(23.0);
    expect(night.phase).toBe('beach_sleep');
    expect(night.submerged).toBe(false);
    expect(night.eyesClosed).toBe(true);
    expect(night.heartRateBpm).toBe(12);
    expect(night.breathsPerMinute).toBe(2);
    expect(night.starOpacity).toBeGreaterThan(0.5);
  });

  it('walks upright ashore and swims prone head-first along ocean velocity', () => {
    const walkSea = sampleMarisRoutine(WALK_TO_SEA_HOUR);
    expect(walkSea.activity).toBe('walk_to_sea');
    expect(walkSea.animClip).toBe('pose_walk');
    expect(walkSea.walking).toBe(true);
    expect(walkSea.rotation[0]).toBeCloseTo(0, 3);
    expect(Math.abs(walkSea.rotation[1] - Math.PI)).toBeLessThan(0.2);
    expect(walkSea.position[1]).toBeCloseTo(marisTerrainY(walkSea.position[0], walkSea.position[2]), 3);

    const a = sampleMarisRoutine(16.5);
    const b = sampleMarisRoutine(16.51);
    expect(a.activity).toBe('ocean_hunt');
    expect(a.animClip).toBe('pose_ocean_hunt');
    expect(a.rotation[0]).toBeGreaterThan(1.0);
    const vel = new THREE.Vector3(
      b.position[0] - a.position[0],
      b.position[1] - a.position[1],
      b.position[2] - a.position[2],
    ).normalize();
    const headForward = new THREE.Vector3(0, 1, 0)
      .applyEuler(new THREE.Euler(a.rotation[0], a.rotation[1], a.rotation[2], 'YXZ'))
      .normalize();
    expect(headForward.dot(vel)).toBeGreaterThan(0.95);

    const walkBeach = sampleMarisRoutine(20.42);
    expect(walkBeach.activity).toBe('walk_to_beach');
    expect(walkBeach.animClip).toBe('pose_walk');
    expect(walkBeach.walking).toBe(true);
    expect(walkBeach.rotation[0]).toBeCloseTo(0, 3);
    expect(Math.abs(walkBeach.rotation[1])).toBeLessThan(0.2);
    expect(walkBeach.position[1]).toBeCloseTo(marisTerrainY(walkBeach.position[0], walkBeach.position[2]), 3);
  });

  it('provides a flat sandy terrace for 50 m supine rest and a deep ocean trench', () => {
    expect(marisTerrainY(0, 88)).toBeCloseTo(2.0, 2);
    expect(marisTerrainY(0, 38)).toBeCloseTo(2.0, 2);
    expect(marisTerrainY(0, 0)).toBeCloseTo(0, 2);
    expect(marisTerrainY(0, -140)).toBeLessThan(-70);
  });

  it('advances routine clock and supports instant phase jumps', () => {
    expect(formatRoutineClock(16.5)).toBe('16:30');
    expect(routinePhaseAt(9.5)).toBe('beach_relax');
    marisRoutineStore.getState().setPhase('ocean_hunt');
    expect(marisRoutineStore.getState().hour).toBe(16.5);
    expect(marisRoutineStore.getState().jumpNonce).toBe(1);
    marisRoutineStore.getState().step(15);
    expect(marisRoutineStore.getState().hour).toBeGreaterThan(16.5);
  });
});

describe('Maris playable content & 50 m scale + 200% Omnibus speed', () => {
  it('validates classmates.json and Maris classmate/anatomy/dialogue configs cleanly', () => {
    const list = JSON.parse(readFileSync('public/content/classmates.json', 'utf8'));
    const marisSlot = list.classmates.find((c: { id: string }) => c.id === 'maris');
    expect(marisSlot).toBeTruthy();
    expect(marisSlot.locked).toBe(false);
    expect(marisSlot.unlockAfter).toEqual({ classmateId: 'vixen', percent: 25 });

    const cfg = JSON.parse(readFileSync('public/content/maris/classmate.json', 'utf8'));
    const ana = JSON.parse(readFileSync('public/content/maris/anatomy.json', 'utf8'));
    const dlg = JSON.parse(readFileSync('public/content/maris/dialogue.json', 'utf8'));

    expect(cfg.sizeScale).toBeCloseTo(30.3);
    expect(cfg.scenarios.map((s: { id: string }) => s.id)).toEqual(['whole_day', 'clinic']);
    expect(validateClassmateConfig(cfg)).toEqual([]);
    const zoneIds = new Set<string>(['exterior', ...cfg.zones.map((z: { id: string }) => z.id)]);
    const regionIds = new Set<string>(cfg.minimap.regions.map((r: { id: string }) => r.id));
    expect(validateAnatomy(ana, { zoneIds, regionIds }).filter((i) => i.level === 'error')).toEqual([]);
    expect(validateDialogue(dlg)).toEqual([]);

    for (const lines of Object.values(dlg.classmateUnaware ?? {}) as string[][]) {
      for (const line of lines) {
        expect(UNAWARE_FORBIDDEN_RE.test(line)).toBe(false);
        expect(/\bsniff/i.test(line)).toBe(false);
      }
    }
    expect(zoneUnit(cfg, 'exterior')).toBeCloseTo(1 / 30.3);
  });

  it('supports up to 200% flight speed slider and scales smoothly', () => {
    expect(MAX_FLIGHT_SPEED).toBe(2);
    useSession.getState().setSpeed(2);
    expect(useSession.getState().speed).toBe(2);
    expect(flightSpeed(2, busLength(1), false)).toBeCloseTo(20 * BUS_LENGTH);
    expect(flightSpeed(2, busLength(1), true)).toBeCloseTo(50 * BUS_LENGTH);
    useSession.getState().setSpeed(0.5);
  });

  it('uses soft hums/whispers and sleepy expression when Maris is sleeping', () => {
    marisRoutineStore.getState().setPhase('beach_sleep');
    expect(isMarisSleeping('maris', 'whole_day')).toBe(true);
    expect(isMarisSleeping('maris', 'clinic')).toBe(false);
    expect(isMarisSleeping('linda', 'whole_day')).toBe(false);

    marisRoutineStore.getState().setPhase('beach_relax');
    expect(isMarisSleeping('maris', 'whole_day')).toBe(false);
    marisRoutineStore.getState().setPhase('ocean_hunt');
    expect(isMarisSleeping('maris', 'whole_day')).toBe(false);

    marisRoutineStore.getState().setPhase('beach_sleep');
    const ana = JSON.parse(readFileSync('public/content/maris/anatomy.json', 'utf8')) as AnatomyDatabase;
    const dlg = JSON.parse(readFileSync('public/content/maris/dialogue.json', 'utf8')) as DialogueFile;
    const picker = new LinePicker(() => 0.1);

    const blowholeScan = scanLines(picker, 'blowhole_valve', ana.blowhole_valve!, {
      scenarioId: 'whole_day',
      firstScan: true,
      dialogue: dlg,
      sleeping: true,
    });
    expect(blowholeScan.lindaLine).toBeTruthy();
    expect(dlg.classmateUnaware?.['scan:sleep']).toContain(blowholeScan.lindaLine);
    expect(resolveExpression({
      speaker: 'classmate',
      eventKey: 'scan:sleep',
      scenarioId: 'whole_day',
      text: blowholeScan.lindaLine,
      sleeping: true,
    })).toBe('sleepy');

    const enterExt = eventLines(picker, dlg, 'enterZone:exterior', { scenarioId: 'whole_day', sleeping: true });
    expect(enterExt.classmateLine).toBeTruthy();
    expect(dlg.classmateUnaware?.['enterZone:exterior@sleep']).toContain(enterExt.classmateLine);
    expect(resolveExpression({
      speaker: 'classmate',
      eventKey: 'enterZone:exterior',
      scenarioId: 'whole_day',
      text: enterExt.classmateLine,
      sleeping: true,
    })).toBe('sleepy');
  });

  it('provides unique scan dialogue for all 200 Maris parts (multi-line Respiratory) and all 247 Vixen parts cleanly', () => {
    const marisAna = JSON.parse(readFileSync('public/content/maris/anatomy.json', 'utf8')) as AnatomyDatabase;
    const marisEntries = Object.entries(marisAna);
    expect(marisEntries).toHaveLength(200);
    for (const [id, entry] of marisEntries) {
      expect(entry.lindaLines?.length ?? 0, `maris lindaLines ${id}`).toBeGreaterThanOrEqual(1);
      if (entry.system === 'respiratory') {
        expect(entry.lindaLines?.length ?? 0, `maris resp linda ${id}`).toBeGreaterThanOrEqual(2);
        expect(entry.sensationLines?.length ?? 0, `maris resp sens ${id}`).toBeGreaterThanOrEqual(2);
      } else if (!['reproductive_tract', 'mammary'].includes(entry.zone)) {
        expect(entry.sensationLines?.length ?? 0, `maris sens ${id}`).toBeGreaterThanOrEqual(1);
      }
      for (const l of entry.lindaLines ?? []) expect(/\bsniff/i.test(l), id).toBe(false);
      for (const l of entry.sensationLines ?? []) {
        expect(UNAWARE_FORBIDDEN_RE.test(l), `maris forbidden ${id}: ${l}`).toBe(false);
        expect(/\bsniff/i.test(l), `maris sniff ${id}: ${l}`).toBe(false);
      }
    }

    const vixenAna = JSON.parse(readFileSync('public/content/vixen/anatomy.json', 'utf8')) as AnatomyDatabase;
    const vixenDlg = JSON.parse(readFileSync('public/content/vixen/dialogue.json', 'utf8')) as DialogueFile;
    for (const [id, entry] of Object.entries(vixenAna)) {
      expect(entry.lindaLines?.length ?? 0, `vixen lindaLines ${id}`).toBeGreaterThanOrEqual(1);
      for (const l of entry.sensationLines ?? []) {
        expect(UNAWARE_FORBIDDEN_RE.test(l), `vixen forbidden ${id}: ${l}`).toBe(false);
      }
    }
    expect(vixenDlg.classmate?.ramble?.length ?? 0).toBeGreaterThanOrEqual(10);
    expect(vixenDlg.classmateUnaware?.['ramble@alley']?.length ?? 0).toBeGreaterThanOrEqual(12);
    const marisDlg = JSON.parse(readFileSync('public/content/maris/dialogue.json', 'utf8')) as DialogueFile;
    expect(marisDlg.classmate?.ramble?.length ?? 0).toBeGreaterThanOrEqual(10);
    expect(marisDlg.classmateUnaware?.['ramble@whole_day']?.length ?? 0).toBeGreaterThanOrEqual(18);
  });
});
