// C2.1 Scanner wiring: Scan tap / F tap scans at the crosshair (from bus forward vector in 3rd-person, or
// camera ray in 1st-person / canvas tap). Scanning an aimed entrance displays its destination in the upper HUD.
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, type RefObject } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../audio';
import type { AnatomyDatabase, ClassmateConfig, DialogueFile } from '../../data/types';
import { useProgress, useSession } from '../../state';
import { busLength } from '../systems/busScale';
import { LinePicker, scanLines } from '../systems/dialogue';
import type { FlightEnv } from '../systems/flight';
import {
  castEntranceScan,
  castScan,
  castScanFromRay,
  formatEntranceDestination,
  TAP_MAX_MS,
  TAP_MAX_PX,
} from '../systems/scanner';
import { resolveZoneEntrances, type BoneLookup } from '../systems/zones';

/** Scanner reach, in bus lengths (scales with the size slider). */
const SCAN_RANGE_BUS_LENGTHS = 45;
const ndcTmp = new THREE.Vector2();
const rayHelper = new THREE.Raycaster();
const busFwdTmp = new THREE.Vector3();
const camFwdTmp = new THREE.Vector3();
const aimTmp = new THREE.Vector3();

export function Scanner({
  targets,
  anatomy,
  dialogue,
  classmateId,
  scenarioId,
  config = null,
  busRoot,
  characterBones,
  env,
}: {
  targets: RefObject<THREE.Object3D | null>;
  anatomy: AnatomyDatabase;
  dialogue?: DialogueFile;
  classmateId: string;
  scenarioId: string;
  config?: ClassmateConfig | null;
  busRoot?: RefObject<THREE.Group | null>;
  characterBones?: RefObject<BoneLookup>;
  env?: RefObject<FlightEnv>;
}) {
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  const picker = useMemo(() => new LinePicker(), []);

  useEffect(() => {
    const scan = (ndcX: number, ndcY: number) => {
      const session = useSession.getState();
      if (session.paused || session.photoMode || !targets.current) return;
      const unit = env?.current?.unit ?? 1;
      const len = busLength(session.busScale) / unit;
      const range = len * SCAN_RANGE_BUS_LENGTHS;

      const isCrosshair = ndcX === 0 && ndcY === 0;
      const useBusOrigin = Boolean(isCrosshair && session.cameraMode === 'third' && busRoot?.current);

      let rayOrigin: THREE.Vector3;
      let rayDir: THREE.Vector3;
      if (useBusOrigin) {
        const busObj = busRoot!.current!;
        busFwdTmp.set(0, 0, -1).applyQuaternion(busObj.quaternion).normalize();
        rayOrigin = busObj.position.clone().addScaledVector(busFwdTmp, 0.48 * len);
        camFwdTmp.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        aimTmp.copy(camera.position).addScaledVector(camFwdTmp, Math.max(range * 0.6, 6 * len));
        const toAim = aimTmp.sub(rayOrigin);
        rayDir = toAim.dot(busFwdTmp) > 0.25 * len ? toAim.normalize() : busFwdTmp.clone();
      } else {
        ndcTmp.set(ndcX, ndcY);
        rayHelper.setFromCamera(ndcTmp, camera);
        rayOrigin = rayHelper.ray.origin.clone();
        rayDir = rayHelper.ray.direction.clone();
      }

      const hit = useBusOrigin
        ? castScanFromRay(rayOrigin, rayDir, [targets.current], anatomy, range)
        : castScan(camera, ndcX, ndcY, [targets.current], anatomy, range);

      const activeEntrances = config
        ? resolveZoneEntrances(config, scenarioId, session.zoneId, characterBones?.current).filter(
            (en) => en.to === 'exterior' || config.zones.some((z) => z.id === en.to),
          )
        : [];
      const entranceHit = castEntranceScan(rayOrigin, rayDir, activeEntrances, range);

      // If pointing at an entrance closer than any scannable mesh (or no catalogued landmark there), reveal where it leads!
      if (entranceHit && (!hit || !hit.anatomyId || entranceHit.distance <= hit.distance + 0.25 * len)) {
        audioEngine.playScan(true);
        session.setEntranceHint(formatEntranceDestination(entranceHit.entrance, config));
        return;
      }

      const anatomyId = hit?.anatomyId;
      const entry = anatomyId ? anatomy[anatomyId] : undefined;
      if (!anatomyId || !entry) {
        audioEngine.playScan(false);
        return session.reportScan(null);
      }

      session.setEntranceHint(null);
      audioEngine.playScan(true);
      const progress = useProgress.getState();
      const prevPct = Math.round(progress.completion(classmateId) * 100);
      const firstScan = !(progress.scanned[classmateId] ?? []).includes(anatomyId);
      progress.markScanned(classmateId, anatomyId);
      const nextPct = Math.round(useProgress.getState().completion(classmateId) * 100);
      if (prevPct < 10 && nextPct >= 10) {
        session.pushDialogue({
          speaker: 'omni',
          speakerName: 'OMNI',
          expression: 'alert',
          portrait: 'ui/portraits/omni-alert.webp',
          text: `Milestone: ${nextPct}% anatomy discovered! Clinical Exam Table scenario unlocked!`,
        });
      }
      if (prevPct < 50 && nextPct >= 50) {
        session.pushDialogue({
          speaker: 'omni',
          speakerName: 'OMNI',
          expression: 'alert',
          portrait: 'ui/portraits/omni-alert.webp',
          text: `Milestone: ${nextPct}% anatomy discovered! Next Classmate slot unlocked on the Roster!`,
        });
      }
      session.reportScan({ anatomyId, ...scanLines(picker, anatomyId, entry, { scenarioId, firstScan, dialogue }) });
    };

    // Scan button / F tap -> crosshair.
    const unsub = useSession.subscribe((s, prev) => {
      if (s.scanRequest !== prev.scanRequest) scan(0, 0);
    });

    // Quick tap on the canvas -> scan where tapped. Drags stay look-drags.
    const downs = new Map<number, { x: number; y: number; t: number }>();
    const down = (e: PointerEvent) => downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
    const up = (e: PointerEvent) => {
      const d = downs.get(e.pointerId);
      downs.delete(e.pointerId);
      if (!d || performance.now() - d.t > TAP_MAX_MS || Math.hypot(e.clientX - d.x, e.clientY - d.y) > TAP_MAX_PX) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const r = canvas.getBoundingClientRect();
      scan(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const cancel = (e: PointerEvent) => downs.delete(e.pointerId);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    return () => {
      unsub();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
    };
  }, [camera, canvas, targets, anatomy, dialogue, classmateId, scenarioId, picker, env, busRoot, characterBones, config]);

  return null;
}
