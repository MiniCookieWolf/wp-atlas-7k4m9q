// Idle chatter: while the classmate is awake and unaware (e.g. Vixen nursing a pint at the bar), she occasionally
// rambles about her day. Lines come from dialogue.json `ramble` / `ramble@<scenario>` through the normal dialogue
// engine, so aware (clinic) and silent (nap) rules still apply. Waits for a quiet moment so it never talks over Comms.
import { useEffect, type RefObject } from 'react';
import { voicePlayer } from '../../audio/voice';
import type { DialogueFile, ScenarioId } from '../../data/types';
import { eventLines, isAwareScenario, type LinePicker } from '../../game/systems/dialogue';
import { isMarisSleeping } from '../../game/systems/marisRoutine';
import { useSession } from '../../state';
import { buildDialogueMessage } from './dialogueFeed';

const FIRST_DELAY_S: [number, number] = [25, 45];
const GAP_S: [number, number] = [40, 80];
const QUIET_MS = 12000; // no ramble within this long after any other Comms line
const RETRY_MS = 6000;

const between = ([a, b]: [number, number]) => (a + Math.random() * (b - a)) * 1000;

export function useIdleChatter(opts: {
  dialogue: DialogueFile | null;
  pickerRef: RefObject<LinePicker>;
  classmateId: string;
  classmateName: string;
  scenarioId: string;
}): void {
  const { dialogue, pickerRef, classmateId, classmateName, scenarioId } = opts;
  useEffect(() => {
    const bag = isAwareScenario(scenarioId as ScenarioId) ? dialogue?.classmate : dialogue?.classmateUnaware;
    if (!dialogue || !bag || !(bag[`ramble@${scenarioId}`]?.length || bag.ramble?.length)) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const s = useSession.getState();
      const last = s.dialogueLog[s.dialogueLog.length - 1];
      const busy =
        s.paused ||
        s.screen !== 'exploration' ||
        voicePlayer.progress() !== null ||
        isMarisSleeping(s.classmateId, s.scenarioId);
      if (busy || (last && Date.now() - last.timestamp < QUIET_MS)) {
        timer = setTimeout(tick, RETRY_MS);
        return;
      }
      const { classmateLine } = eventLines(pickerRef.current, dialogue, 'ramble', { scenarioId: scenarioId as ScenarioId });
      if (classmateLine) {
        s.pushDialogue(
          buildDialogueMessage({
            speaker: 'classmate',
            classmateId,
            classmateName,
            eventKey: 'ramble',
            scenarioId: scenarioId as ScenarioId,
            text: classmateLine,
          }),
        );
      }
      timer = setTimeout(tick, between(GAP_S));
    };
    timer = setTimeout(tick, between(FIRST_DELAY_S));
    return () => clearTimeout(timer);
  }, [dialogue, pickerRef, classmateId, classmateName, scenarioId]);
}
