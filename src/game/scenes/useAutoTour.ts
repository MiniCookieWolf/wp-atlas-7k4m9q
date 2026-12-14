// Hands-free Automatic Tour runner: flies to each queued landmark, triggers scan, waits for dialogue/voice to finish,
// and advances through every queued organ system until finished or cancelled.
import { useEffect, useRef } from 'react';
import { audioEngine } from '../../audio';
import { voicePlayer } from '../../audio/voice';
import type { AnatomyDatabase, ClassmateConfig, DialogueFile, ScenarioId } from '../../data/types';
import { LinePicker, scanLines } from '../systems/dialogue';
import { isMarisSleeping } from '../systems/marisRoutine';
import { buildDialogueMessage } from '../../ui/hud/dialogueFeed';
import { useProgress, useSession } from '../../state';

const ARRIVE_SETTLE_MS = 420;
const SCAN_CONFIRM_MS = 380;
const DIALOGUE_MIN_WAIT_MS = 1850;
const DIALOGUE_MAX_WAIT_MS = 30000;
const NEXT_STOP_PAUSE_MS = 550;
const UNREACHABLE_SKIP_MS = 950;
const COMPLETE_BANNER_MS = 4200;

export function useAutoTour(opts: {
  classmateId: string;
  scenarioId: ScenarioId;
  config: ClassmateConfig | null;
  anatomy: AnatomyDatabase;
  dialogue?: DialogueFile;
}) {
  const { classmateId, scenarioId, config, anatomy, dialogue } = opts;
  const pickerRef = useRef(new LinePicker());

  useEffect(() => {
    const classmateName = config?.displayName ?? classmateId.charAt(0).toUpperCase() + classmateId.slice(1);
    let stageEnteredAt = Date.now();
    let lastStageKey = '';
    let pauseAccMs = 0;
    let pausedSince: number | null = null;
    let lastSkipNonce = useSession.getState().autoTourSkipNonce;
    let scanSent = false;
    let scanConfirmed = false;
    let advancing = false;

    const performDirectScan = (anatomyId: string) => {
      const s = useSession.getState();
      const entry = anatomy[anatomyId];
      if (!entry) return false;
      audioEngine.playScan(true);
      const progress = useProgress.getState();
      const prevPct = Math.round(progress.completion(classmateId) * 100);
      const firstScan = !(progress.scanned[classmateId] ?? []).includes(anatomyId);
      progress.markScanned(classmateId, anatomyId);
      const nextPct = Math.round(useProgress.getState().completion(classmateId) * 100);
      if (prevPct < 10 && nextPct >= 10) {
        s.pushDialogue({
          speaker: 'omni',
          speakerName: 'OMNI',
          expression: 'alert',
          portrait: 'ui/portraits/omni-alert.webp',
          text: `Milestone: ${nextPct}% anatomy discovered! Clinical Exam Table scenario unlocked!`,
        });
      }
      if (prevPct < 50 && nextPct >= 50) {
        s.pushDialogue({
          speaker: 'omni',
          speakerName: 'OMNI',
          expression: 'alert',
          portrait: 'ui/portraits/omni-alert.webp',
          text: `Milestone: ${nextPct}% anatomy discovered! Next Classmate slot unlocked on the Roster!`,
        });
      }
      const sleeping = isMarisSleeping(classmateId, scenarioId);
      const lines = scanLines(pickerRef.current, anatomyId, entry, {
        scenarioId,
        firstScan,
        dialogue,
        sleeping,
      });
      s.flashAnatomyPart(anatomyId);
      s.reportScan({ anatomyId, ...lines });

      // While in 2D bloodstream mode, Hud.tsx is unmounted so forward scan dialogue explicitly.
      if (s.zoneId === 'bloodstream') {
        s.pushDialogue(
          buildDialogueMessage({
            speaker: 'omni',
            classmateId,
            classmateName,
            eventKey: 'scan:hit',
            scenarioId,
            text: lines.omniLine,
          }),
        );
        if (lines.lindaLine) {
          const replyText = lines.lindaLine;
          setTimeout(() => {
            const cur = useSession.getState();
            if (!cur.autoTour?.active) return;
            cur.pushDialogue(
              buildDialogueMessage({
                speaker: 'classmate',
                classmateId,
                classmateName,
                eventKey: 'scan:hit',
                scenarioId,
                text: replyText,
                sleeping,
              }),
            );
          }, 850);
        }
      }
      return true;
    };

    const advanceTour = (skipped = false) => {
      if (advancing) return;
      advancing = true;
      const s = useSession.getState();
      const tour = s.autoTour;
      if (!tour || !tour.active) {
        advancing = false;
        return;
      }
      const nextIndex = tour.currentIndex + 1;
      const nextSkipped = skipped ? tour.skippedCount + 1 : tour.skippedCount;
      s.clearScan();
      if (nextIndex < tour.stops.length) {
        const nextId = tour.stops[nextIndex]!;
        const nextEntry = anatomy[nextId];
        s.updateAutoTour({
          currentIndex: nextIndex,
          stage: 'flying',
          currentLabel: nextEntry?.name ?? nextId.replace(/_/g, ' '),
          currentSystem: nextEntry?.system ?? tour.currentSystem,
          skippedCount: nextSkipped,
        });
        stageEnteredAt = Date.now();
        pauseAccMs = 0;
        pausedSince = null;
        scanSent = false;
        scanConfirmed = false;
        s.startAutopilot(nextId);
        advancing = false;
        return;
      }

      const summary = `Automatic tour complete — ${tour.scannedCount} scanned${nextSkipped > 0 ? `, ${nextSkipped} skipped` : ''}.`;
      s.updateAutoTour({
        active: false,
        stage: 'completed',
        skippedCount: nextSkipped,
      });
      s.pushDialogue({
        speaker: 'omni',
        speakerName: 'OMNI',
        expression: 'deadpan',
        portrait: 'ui/portraits/omni-deadpan.webp',
        text: summary,
      });
      advancing = false;
      setTimeout(() => {
        const cur = useSession.getState();
        if (cur.autoTour && !cur.autoTour.active && cur.autoTour.stage === 'completed') {
          cur.stopAutoTour();
        }
      }, COMPLETE_BANNER_MS);
    };

    const tick = setInterval(() => {
      const s = useSession.getState();
      const tour = s.autoTour;
      if (!tour || !tour.active) {
        lastStageKey = '';
        return;
      }

      if (s.autoTourSkipNonce !== lastSkipNonce) {
        lastSkipNonce = s.autoTourSkipNonce;
        voicePlayer.stop();
        advanceTour(true);
        return;
      }

      const now = Date.now();
      if (s.paused || s.photoMode) {
        pausedSince ??= now;
        return;
      }
      if (pausedSince !== null) {
        pauseAccMs += now - pausedSince;
        pausedSince = null;
      }

      const stageKey = `${tour.currentIndex}:${tour.stage}`;
      if (stageKey !== lastStageKey) {
        lastStageKey = stageKey;
        stageEnteredAt = now;
        pauseAccMs = 0;
        scanSent = false;
        scanConfirmed = false;
      }
      const elapsed = now - stageEnteredAt - pauseAccMs;
      const currentStopId = tour.stops[tour.currentIndex];
      if (!currentStopId) {
        advanceTour(false);
        return;
      }

      if (tour.stage === 'flying') {
        const ap = s.autopilot;
        if (!ap || ap.target !== currentStopId) return;
        if (ap.phase === 'arrived') {
          s.updateAutoTour({ stage: 'scanning' });
        } else if (ap.phase === 'unreachable' && elapsed >= UNREACHABLE_SKIP_MS) {
          advanceTour(true);
        }
        return;
      }

      if (tour.stage === 'scanning') {
        if (!scanSent && elapsed >= ARRIVE_SETTLE_MS) {
          scanSent = true;
          if (s.zoneId !== 'bloodstream') {
            s.requestScan();
          } else {
            performDirectScan(currentStopId);
            scanConfirmed = true;
          }
          return;
        }
        if (scanSent && !scanConfirmed && elapsed >= ARRIVE_SETTLE_MS + SCAN_CONFIRM_MS) {
          scanConfirmed = true;
          if (useSession.getState().lastScan?.anatomyId !== currentStopId) {
            performDirectScan(currentStopId);
          }
          const latest = useSession.getState().autoTour;
          if (latest?.active) {
            s.updateAutoTour({
              stage: 'waiting_dialogue',
              scannedCount: latest.scannedCount + 1,
            });
          }
        } else if (scanConfirmed && elapsed >= ARRIVE_SETTLE_MS + 100) {
          const latest = useSession.getState().autoTour;
          if (latest?.active) {
            s.updateAutoTour({
              stage: 'waiting_dialogue',
              scannedCount: latest.scannedCount + 1,
            });
          }
        }
        return;
      }

      if (tour.stage === 'waiting_dialogue') {
        if (elapsed < DIALOGUE_MIN_WAIT_MS) return;
        const doneSpeaking = !s.dialogueBusy && !voicePlayer.speaking;
        if (doneSpeaking || elapsed >= DIALOGUE_MAX_WAIT_MS) {
          if (doneSpeaking && elapsed < DIALOGUE_MIN_WAIT_MS + NEXT_STOP_PAUSE_MS) return;
          advanceTour(false);
        }
      }
    }, 200);

    return () => clearInterval(tick);
  }, [classmateId, scenarioId, config, anatomy, dialogue]);
}
