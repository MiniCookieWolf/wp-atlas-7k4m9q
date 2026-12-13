import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { isHeldClip, stepClip } from '../src/game/systems/clipPlayback';

function rig(duration: number) {
  const bone = new THREE.Bone();
  bone.name = 'hips';
  const root = new THREE.Group();
  root.add(bone);
  const times = duration > 0 ? [0, duration] : [0];
  const values = duration > 0 ? [0, 0.8, 0, 0, 0.5, 0] : [0, 0.45, 0.2];
  const clip = new THREE.AnimationClip('c', duration, [new THREE.VectorKeyframeTrack('hips.position', times, values)]);
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.reset().play();
  mixer.update(0);
  return { bone, mixer, action };
}

describe('gallery clip playback', () => {
  it('holds single-frame scenario poses instead of turning them into NaN', () => {
    const { bone, mixer, action } = rig(0);
    expect(isHeldClip(action)).toBe(true);
    for (let i = 0; i < 5; i += 1) stepClip(mixer, action, 0.016);
    expect(Number.isFinite(action.time)).toBe(true);
    expect(bone.position.y).toBeCloseTo(0.45);
    expect(bone.position.z).toBeCloseTo(0.2);
  });

  it('plays and seeks clips that have a length', () => {
    const { bone, mixer, action } = rig(1);
    stepClip(mixer, action, 0.5);
    expect(action.time).toBeCloseTo(0.5);
    expect(bone.position.y).toBeCloseTo(0.65);
    stepClip(mixer, action, 0, 0.25);
    expect(action.time).toBeCloseTo(0.25);
  });
});
