import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import type { AnatomyDatabase } from '../src/data/types';
import { computeLindaProceduralOffsets } from '../src/game/systems/lindaAnimation';
import { resolveAnatomyId } from '../src/game/systems/scanner';
import { createUvulaState, stepUvulaPhysics } from '../src/game/systems/uvulaPhysics';
import { useSession } from '../src/state';

describe('Uvula breathing pendulum and Omnibus collision physics', () => {
  const anchorWorld = new THREE.Vector3(0, 1, 0);
  const downAxisWorld = new THREE.Vector3(0, -1, 0);
  const forwardAxisWorld = new THREE.Vector3(0, 0, 1);
  const rightAxisWorld = new THREE.Vector3(1, 0, 0);

  it('swings slowly with breathing airflow even without Omnibus collision', () => {
    const st = createUvulaState();
    let maxAbsPitch = 0;
    for (let i = 0; i < 120; i++) {
      stepUvulaPhysics(st, {
        dt: 1 / 30,
        elapsedTime: i / 30,
        breathsPerMinute: 15,
        anchorWorld,
        downAxisWorld,
        forwardAxisWorld,
        rightAxisWorld,
        length: 0.45,
        tipRadius: 0.11,
        busPos: null,
        busRadius: 0,
      });
      maxAbsPitch = Math.max(maxAbsPitch, Math.abs(st.pitch));
    }
    expect(maxAbsPitch).toBeGreaterThan(0.05);
    expect(maxAbsPitch).toBeLessThan(0.95);
  });

  it('deflects away when the Omnibus collides with the uvula and recovers damped', () => {
    const st = createUvulaState();
    // Place bus just in front-left of hanging uvula tip (y=0.65, z=0.05) overlapping tipRadius+busRadius
    const busPos = new THREE.Vector3(-0.08, 0.65, -0.06);
    for (let i = 0; i < 6; i++) {
      stepUvulaPhysics(st, {
        dt: 1 / 60,
        elapsedTime: i / 60,
        breathsPerMinute: 14,
        anchorWorld,
        downAxisWorld,
        forwardAxisWorld,
        rightAxisWorld,
        length: 0.45,
        tipRadius: 0.11,
        busPos,
        busRadius: 0.15,
        busVel: new THREE.Vector3(0.4, 0, 0.9),
      });
    }
    expect(st.pitch).toBeGreaterThan(0.12);
    expect(st.roll).toBeGreaterThan(0.04);

    // Move bus away and verify damped pendulum swings smoothly back inside soft stops
    const peakAngle = Math.hypot(st.pitch, st.roll);
    for (let i = 0; i < 180; i++) {
      stepUvulaPhysics(st, {
        dt: 1 / 60,
        elapsedTime: 10 + i / 60,
        breathsPerMinute: 14,
        anchorWorld,
        downAxisWorld,
        forwardAxisWorld,
        rightAxisWorld,
        length: 0.45,
        tipRadius: 0.11,
        busPos: null,
        busRadius: 0,
      });
    }
    expect(Math.hypot(st.pitch, st.roll)).toBeLessThan(peakAngle);
  });
});

describe('Linda procedural animation offsets & blink cycle', () => {
  it('generates lively breathing, tail wave, and blink timing across scenarios', () => {
    const cafeOpen = computeLindaProceduralOffsets('cafeteria', 1.25, 15);
    const cafeBlink = computeLindaProceduralOffsets('cafeteria', 4.24, 15);
    expect(cafeOpen.blinkClosed).toBe(false);
    expect(cafeBlink.blinkClosed).toBe(true);
    expect(Math.abs(cafeOpen.bones['tail_04']!.rz)).toBeGreaterThan(0.001);
    expect(Math.abs(cafeOpen.bones['forearm.R']!.rx)).toBeGreaterThan(0.001);

    const sleepingA = computeLindaProceduralOffsets('sleeping', 0.5, 10);
    const sleepingB = computeLindaProceduralOffsets('sleeping', 3.5, 10);
    expect(sleepingA.blinkClosed).toBe(true);
    expect(sleepingB.blinkClosed).toBe(true);
    expect(Math.abs(sleepingB.breatheWeight - sleepingA.breatheWeight)).toBeGreaterThan(0.2);
  });
});

describe('Session store flight stick & level horizon actions', () => {
  beforeEach(() => {
    useSession.getState().goTo('exploration');
  });

  it('tracks continuous turn pitch/yaw and levelHorizon resets', () => {
    const s = useSession.getState();
    s.setInput({ turn: { pitch: 0.75, yaw: -0.5 } });
    expect(useSession.getState().input.turn).toEqual({ pitch: 0.75, yaw: -0.5 });

    const before = useSession.getState().levelHorizonCount;
    s.levelHorizon();
    expect(useSession.getState().levelHorizonCount).toBe(before + 1);
  });

  it('registers uvula in anatomy catalog and resolves mesh name "uvula"', () => {
    const db = lindaAnatomyJson as unknown as AnatomyDatabase;
    expect(db.uvula).toBeDefined();
    expect(db.uvula?.zone).toBe('mouth');
    const mesh = new THREE.Mesh();
    mesh.name = 'uvula';
    expect(resolveAnatomyId(mesh, db)).toBe('uvula');
  });
});
