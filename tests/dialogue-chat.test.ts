import { describe, expect, it } from 'vitest';
import { useSession } from '../src/state';
import {
  ALL_PORTRAIT_FILES,
  buildDialogueMessage,
  EXPRESSION_LABELS,
  getPortraitPath,
  LINDA_EXPRESSIONS,
  MARIS_EXPRESSIONS,
  OMNI_EXPRESSIONS,
  VIXEN_EXPRESSIONS,
  resolveExpression,
} from '../src/ui/hud/dialogueFeed';

describe('Side-chat dialogue expression & portrait resolver', () => {
  it('resolves all Linda expressions and respects sleeping overrides', () => {
    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'scenario:couch',
        scenarioId: 'couch',
        text: 'Happy to play tour host.',
      }),
    ).toBe('warm');

    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'enterZone:mouth',
        scenarioId: 'cafeteria',
        text: 'Watch the carnassials on your way past.',
      }),
    ).toBe('teasing');

    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'bump',
        scenarioId: 'couch',
        text: 'Heh, felt a tiny tickle!',
      }),
    ).toBe('teasing');

    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'scan:hit',
        scenarioId: 'cafeteria',
        text: 'Ooh, good eye!',
      }),
    ).toBe('curious');

    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'enterZone:stomach',
        scenarioId: 'couch',
        text: 'Huh, weird little tingle under my ribs...',
      }),
    ).toBe('curious');

    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'scan:hit',
        scenarioId: 'couch',
        text: '*twitches nose* Wait, why did my nose flutter?',
      }),
    ).toBe('curious');

    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'enterZone:brain',
        scenarioId: 'sleeping',
        text: '*breathes slowly and evenly, fast asleep*',
      }),
    ).toBe('sleepy');

    // Stage directions trigger sleepy even outside the sleeping scenario
    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'enterZone:esophagus',
        scenarioId: 'couch',
        text: '*dozes off softly*',
      }),
    ).toBe('sleepy');

    // Vixen nap_bench scenario also triggers sleepy
    expect(
      resolveExpression({
        speaker: 'classmate',
        eventKey: 'scenario:nap_bench',
        scenarioId: 'nap_bench',
        text: 'Quiet night bench.',
      }),
    ).toBe('sleepy');
  });

  it('resolves all OMNI expressions cleanly', () => {
    expect(
      resolveExpression({
        speaker: 'omni',
        eventKey: 'scenario:couch',
        scenarioId: 'couch',
        text: 'Resting physiology online.',
      }),
    ).toBe('deadpan');

    expect(
      resolveExpression({
        speaker: 'omni',
        eventKey: 'scan:hit',
        scenarioId: 'cafeteria',
        text: 'Logged to the Field Journal.',
      }),
    ).toBe('scanning');

    expect(
      resolveExpression({
        speaker: 'omni',
        eventKey: 'enterZone:stomach',
        scenarioId: 'cafeteria',
        text: 'Luminal pH is dropping toward 1.5.',
      }),
    ).toBe('alert');

    expect(
      resolveExpression({
        speaker: 'omni',
        eventKey: 'autopilot:cancelled',
        scenarioId: 'couch',
        text: 'Autopilot disengaged — manual control active.',
      }),
    ).toBe('alert');
  });

  it('builds consistent portrait asset paths and labels for every expression', () => {
    for (const exp of LINDA_EXPRESSIONS) {
      expect(EXPRESSION_LABELS[exp]).toBeTruthy();
      expect(getPortraitPath('classmate', exp, 'linda')).toBe(`ui/portraits/linda-${exp}.webp`);
    }
    for (const exp of VIXEN_EXPRESSIONS) {
      expect(EXPRESSION_LABELS[exp]).toBeTruthy();
      expect(getPortraitPath('classmate', exp, 'vixen')).toBe(`ui/portraits/vixen-${exp}.webp`);
    }
    for (const exp of MARIS_EXPRESSIONS) {
      expect(EXPRESSION_LABELS[exp]).toBeTruthy();
      expect(getPortraitPath('classmate', exp, 'maris')).toBe(`ui/portraits/maris-${exp}.webp`);
    }
    for (const exp of OMNI_EXPRESSIONS) {
      expect(EXPRESSION_LABELS[exp]).toBeTruthy();
      expect(getPortraitPath('omni', exp)).toBe(`ui/portraits/omni-${exp}.webp`);
    }
    expect(ALL_PORTRAIT_FILES).toHaveLength(15);
    expect(new Set(ALL_PORTRAIT_FILES).size).toBe(15);

    const vixenMsg = buildDialogueMessage({
      speaker: 'classmate',
      classmateId: 'vixen',
      classmateName: 'Vixen',
      eventKey: 'enterZone:mouth',
      scenarioId: 'bar',
      text: 'Mind the carnassials, tin can.',
    });
    expect(vixenMsg.speakerName).toBe('Vixen');
    expect(vixenMsg.expression).toBe('teasing');
    expect(vixenMsg.portrait).toBe('ui/portraits/vixen-teasing.webp');

    const msg = buildDialogueMessage({
      speaker: 'classmate',
      classmateName: 'Linda',
      eventKey: 'enterZone:mouth',
      scenarioId: 'cafeteria',
      text: 'Keep the headlights out of my eyes!',
    });
    expect(msg.speakerName).toBe('Linda');
    expect(msg.expression).toBe('teasing');
    expect(msg.portrait).toBe('ui/portraits/linda-teasing.webp');
  });
});

describe('Session dialogueLog ring buffer', () => {
  it('appends messages, deduplicates rapid repeats, caps at 24 entries, and clears', () => {
    const store = useSession.getState();
    store.clearDialogue();
    expect(useSession.getState().dialogueLog).toEqual([]);

    const sample = buildDialogueMessage({
      speaker: 'omni',
      eventKey: 'scenario:couch',
      scenarioId: 'couch',
      text: 'Lounge scenario active.',
    });
    store.pushDialogue(sample);
    store.pushDialogue(sample); // immediate duplicate ignored
    expect(useSession.getState().dialogueLog).toHaveLength(1);

    for (let i = 0; i < 30; i += 1) {
      store.pushDialogue(
        buildDialogueMessage({
          speaker: i % 2 === 0 ? 'omni' : 'classmate',
          eventKey: 'idle',
          scenarioId: 'couch',
          text: `Log line ${i}`,
        }),
      );
    }
    const log = useSession.getState().dialogueLog;
    expect(log).toHaveLength(24);
    expect(log[log.length - 1]?.text).toBe('Log line 29');

    store.clearDialogue();
    expect(useSession.getState().dialogueLog).toEqual([]);
  });
});
