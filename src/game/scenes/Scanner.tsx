// C2.1 Scanner wiring: Scan button / F key (session.requestScan) scans at the crosshair; a quick tap on the canvas
// scans at the tap point. A hit on a catalogued part logs it to the Field Journal and reports dialogue lines.
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, type RefObject } from 'react';
import type * as THREE from 'three';
import { audioEngine } from '../../audio';
import type { AnatomyDatabase, DialogueFile } from '../../data/types';
import { useProgress, useSession } from '../../state';
import { busLength } from '../systems/busScale';
import { LinePicker, scanLines } from '../systems/dialogue';
import type { FlightEnv } from '../systems/flight';
import { castScan, TAP_MAX_MS, TAP_MAX_PX } from '../systems/scanner';

/** Scanner reach, in bus lengths (scales with the size slider). */
const SCAN_RANGE_BUS_LENGTHS = 45;

export function Scanner({
  targets,
  anatomy,
  dialogue,
  classmateId,
  scenarioId,
  env,
}: {
  targets: RefObject<THREE.Object3D | null>;
  anatomy: AnatomyDatabase;
  dialogue?: DialogueFile;
  classmateId: string;
  scenarioId: string;
  env?: RefObject<FlightEnv>;
}) {
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  const picker = useMemo(() => new LinePicker(), []);

  useEffect(() => {
    const scan = (ndcX: number, ndcY: number) => {
      const session = useSession.getState();
      if (session.paused || !targets.current) return;
      const unit = env?.current?.unit ?? 1;
      const range = (busLength(session.busScale) / unit) * SCAN_RANGE_BUS_LENGTHS;
      const hit = castScan(camera, ndcX, ndcY, [targets.current], anatomy, range);
      const anatomyId = hit?.anatomyId;
      const entry = anatomyId ? anatomy[anatomyId] : undefined;
      if (!anatomyId || !entry) {
        audioEngine.playScan(false);
        return session.reportScan(null);
      }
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

    // Scan button / F key → crosshair.
    const unsub = useSession.subscribe((s, prev) => {
      if (s.scanRequest !== prev.scanRequest) scan(0, 0);
    });

    // Quick tap on the canvas → scan where tapped. Drags stay look-drags.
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
  }, [camera, canvas, targets, anatomy, dialogue, classmateId, scenarioId, picker, env]);

  return null;
}
