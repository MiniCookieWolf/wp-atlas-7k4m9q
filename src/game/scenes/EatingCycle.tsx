import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Group, MathUtils, type Scene } from 'three';
import { useSession } from '../../state';
import { sampleMeal, mealPosition, type MealFrame } from '../systems/lindaMeal';

const frames = new WeakMap<Scene, MealFrame>();
export const currentMeal = (scene: Scene) => frames.get(scene) ?? sampleMeal(0);
export function MealClock({ liquid }: { liquid: boolean }) {
  const time = useRef(0);
  useFrame(({ scene }, dt) => {
    const state = useSession.getState();
    if (state.paused || state.photoMode) return;
    time.current += Math.min(0.05, dt);
    const t = time.current;
    const meal = sampleMeal(t);
    if (!liquid && state.scenarioId !== 'cafeteria') {
      meal.jaw = 0;
      meal.lateral = 0;
    }
    if (liquid) {
      // Three swallows aligned to the pint's three gulps.
      const local = t % 10.5;
      const since = local - 4.08;
      const gulp = Math.min(2, Math.max(0, Math.floor(since / 0.645)));
      const age = since < 0 ? since + 10.5 - 1.29 : since - 0.645 * gulp;
      Object.assign(meal, {
        t: age,
        release: age - 0.36,
        transfer: age - 0.36,
        progress: 1,
        lateral: 0,
        jaw: 0,
        swallow: MathUtils.smoothstep(since, 0, 0.25) * (1 - MathUtils.smoothstep(age, 1.33, 1.58)),
        protect: MathUtils.smoothstep(since, 0, 0.25) * (1 - MathUtils.smoothstep(age, 1.33, 1.58)),
        tongue: MathUtils.smoothstep(age, 0, 0.2) * (1 - MathUtils.smoothstep(age, 0.34, 0.63)),
        esophagus: (age - 1.34) / 5.6,
        gastric: age - 6.94,
      });
    }
    frames.set(scene, meal);
  }, -4);
  return null;
}

export function FoodPassage({ zone, liquid }: { zone: string; liquid: boolean }) {
  const group = useRef<Group>(null);
  useFrame(({ scene }) => {
    const food = group.current;
    if (!food) return;
    const frame = currentMeal(scene);
    food.visible = mealPosition(zone, frame, food.position);
    if (!food.visible) return;
    const fine = zone === 'small_intestine';
    const size =
      (fine ? 0.06 : zone === 'mouth' ? 0.163 : zone === 'stomach' ? 0.19 : 0.123) * (liquid ? 0.7 : 1);
    const chewed = zone === 'mouth' ? frame.progress : 1;
    food.scale.set(size * (1.45 - 0.55 * chewed), size * 0.74, size);
    food.rotation.set(frame.seconds * 0.6, frame.lateral, 0.2 * Math.sin(frame.seconds * 3));
  });
  return (
    <group ref={group}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={i}
          name="_nocollide_food"
          position={[Math.cos(i * 2.4) * 0.58, Math.sin(i * 2.4) * 0.45, i / 8 - 0.7]}
        >
          <icosahedronGeometry args={[0.57 - i * 0.012, 1]} />
          <meshStandardMaterial
            color={
              liquid
                ? '#d48e31'
                : zone === 'small_intestine'
                  ? '#b69151'
                  : ['#cc985f', '#eecb8c', '#82984f', '#c17754'][i % 4]
            }
            roughness={0.42}
            transparent={liquid}
            opacity={liquid ? 0.72 : 1}
          />
        </mesh>
      ))}
    </group>
  );
}
