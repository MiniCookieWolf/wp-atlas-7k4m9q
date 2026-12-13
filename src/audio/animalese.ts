import type { DialogueExpression, DialogueSpeaker } from '../state';

export type VoiceId = 'omni' | 'linda' | 'vixen' | 'maris';

export interface VoiceProfile {
  baseHz: number;
  minHz: number;
  maxHz: number;
  wave: OscillatorType;
  overtoneWave: OscillatorType;
  overtoneRatio: number;
  overtoneGain: number;
  q: number;
  syllableMs: number;
  charMs: number;
  pitchVariance: number;
}

export const VOICE_PROFILES: Record<VoiceId, VoiceProfile> = {
  linda: {
    baseHz: 378,
    minHz: 305,
    maxHz: 510,
    wave: 'triangle',
    overtoneWave: 'sine',
    overtoneRatio: 2,
    overtoneGain: 0.22,
    q: 3.2,
    syllableMs: 56,
    charMs: 28,
    pitchVariance: 0.06,
  },
  vixen: {
    // dry, lower-pitched street wolf
    baseHz: 295,
    minHz: 240,
    maxHz: 380,
    wave: 'sawtooth',
    overtoneWave: 'triangle',
    overtoneRatio: 1.5,
    overtoneGain: 0.18,
    q: 2.6,
    syllableMs: 58,
    charMs: 31,
    pitchVariance: 0.04,
  },
  omni: {
    baseHz: 235,
    minHz: 192,
    maxHz: 300,
    wave: 'triangle',
    overtoneWave: 'sine',
    overtoneRatio: 1.5,
    overtoneGain: 0.26,
    q: 4.2,
    syllableMs: 42,
    charMs: 24,
    pitchVariance: 0.03,
  },
  maris: {
    // deep, calm sperm whale contralto; slow, unhurried phrasing
    baseHz: 250,
    minHz: 200,
    maxHz: 330,
    wave: 'sine',
    overtoneWave: 'triangle',
    overtoneRatio: 2,
    overtoneGain: 0.2,
    q: 2.8,
    syllableMs: 66,
    charMs: 34,
    pitchVariance: 0.035,
  },
};

export interface AnimaleseSyllable {
  freqStart: number;
  freqEnd: number;
  formantHz: number;
  q: number;
  durationSec: number;
  gain: number;
  wave: OscillatorType;
  overtoneWave: OscillatorType;
  overtoneRatio: number;
  overtoneGain: number;
}

export interface DialogueToken {
  char: string;
  inStage: boolean;
  visibleIndex: number;
}

const VOWEL_FORMANTS: Record<string, { formantHz: number; semitone: number }> = {
  a: { formantHz: 960, semitone: 0 },
  e: { formantHz: 1560, semitone: 2 },
  i: { formantHz: 2050, semitone: 4 },
  o: { formantHz: 730, semitone: -2 },
  u: { formantHz: 610, semitone: -3 },
};

const EXPRESSION_BIAS: Partial<Record<DialogueExpression, number>> = {
  teasing: 1.07,
  curious: 1.05,
  alert: 1.1,
  scanning: 1.04,
  warm: 1.0,
  deadpan: 1.0,
};

const CLAUSE_END_RE = /[.!?—–,;:]/;
const VOWEL_RE = /[aeiou]/i;
const ALNUM_RE = /[a-z0-9]/i;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function resolveVoiceId(speaker: DialogueSpeaker, speakerName: string): VoiceId {
  if (speaker === 'omni') return 'omni';
  if (/maris/i.test(speakerName)) return 'maris';
  return /vixen/i.test(speakerName) ? 'vixen' : 'linda';
}

/** Mask every character belonging to paired `*...*` stage-direction spans (including delimiters). */
export function buildStageMask(text: string): boolean[] {
  const mask = new Array<boolean>(text.length).fill(false);
  let openIdx = -1;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '*') {
      if (openIdx === -1) {
        openIdx = i;
      } else {
        for (let k = openIdx; k <= i; k += 1) {
          mask[k] = true;
        }
        openIdx = -1;
      }
    }
  }
  return mask;
}

export function parseDialogueTokens(text: string): DialogueToken[] {
  const mask = buildStageMask(text);
  const tokens: DialogueToken[] = [];
  for (let i = 0; i < text.length; i += 1) {
    tokens.push({
      char: text[i]!,
      inStage: mask[i] ?? false,
      visibleIndex: i,
    });
  }
  return tokens;
}

/** Per-character typewriter delay in ms with natural punctuation & stage-beat pauses. */
export function computeCharDelayMs(text: string, index: number, voiceId: VoiceId, inStage: boolean): number {
  const ch = text[index] ?? '';
  if (ch === '*' && inStage && text[index - 1] !== '*') {
    // Check whether this asterisk closes a paired span (next char is not inStage).
    const mask = buildStageMask(text);
    const closesSpan = index > 0 && (mask[index - 1] ?? false) && !(mask[index + 1] ?? false);
    if (closesSpan) return 190;
  }
  if (ch === '.' || ch === '!' || ch === '?') {
    if (ch === '.' && text[index + 1] === '.') return 145;
    return 290;
  }
  if (ch === '—' || ch === '–') return 185;
  if (ch === ',' || ch === ';' || ch === ':') return 165;
  if (ch === ' ') return 16;
  return inStage ? 20 : VOICE_PROFILES[voiceId].charMs;
}

/** Decide whether typing `ch` should emit an Animalese syllable pop. */
export function shouldTriggerSyllable(ch: string, charIdx: number, msSinceLastChirp: number): boolean {
  if (!ALNUM_RE.test(ch)) return false;
  if (VOWEL_RE.test(ch)) return msSinceLastChirp >= 36;
  return (charIdx === 0 || msSinceLastChirp >= 52) && msSinceLastChirp >= 52;
}

function findClauseInfo(text: string, index: number): { progress: number; terminator: string } {
  let start = index;
  while (start > 0 && !CLAUSE_END_RE.test(text[start - 1] ?? '')) {
    start -= 1;
  }
  let end = index;
  while (end < text.length && !CLAUSE_END_RE.test(text[end] ?? '')) {
    end += 1;
  }
  const terminator = end < text.length ? (text[end] ?? '.') : '.';
  const span = Math.max(1, end - start);
  const progress = clamp((index - start) / span, 0, 1);
  return { progress, terminator };
}

/** Compute pitch, formant filter, and duration for one typed character (null when silent). */
export function computeSyllablePlan(opts: {
  text: string;
  index: number;
  voiceId: VoiceId;
  expression: DialogueExpression;
  inStage: boolean;
}): AnimaleseSyllable | null {
  const { text, index, voiceId, expression, inStage } = opts;
  if (inStage || expression === 'sleepy') return null;
  const ch = text[index] ?? '';
  if (!ALNUM_RE.test(ch)) return null;

  const profile = VOICE_PROFILES[voiceId];
  const lower = ch.toLowerCase();
  const vowel = VOWEL_FORMANTS[lower];
  const code = lower.charCodeAt(0);
  const semitone = vowel ? vowel.semitone : ((code % 6) - 2);
  const formantHz = vowel ? vowel.formantHz : 1100 + ((code * 97) % 651);

  const { progress, terminator } = findClauseInfo(text, index);
  let intonation = 1;
  let endSlope: number;
  if (terminator === '?') {
    if (progress >= 0.55) {
      const k = (progress - 0.55) / 0.45;
      intonation = 1 + 0.2 * k;
    }
    endSlope = progress >= 0.5 ? 1.12 : 1.03;
  } else if (terminator === '!') {
    intonation = 1.07 + 0.08 * Math.sin(progress * Math.PI);
    endSlope = 1.04;
  } else if (terminator === ',' || terminator === '—' || terminator === '–' || terminator === ';' || terminator === ':') {
    intonation = 1.03;
    endSlope = 1.015;
  } else {
    // Declarative arch: slight onset lift, soft downward settle at clause end
    intonation = 1.04 - 0.12 * progress;
    endSlope = progress > 0.7 ? 0.94 : 0.985;
  }

  const exprBias = EXPRESSION_BIAS[expression] ?? 1;
  const microJitter = 1 + ((((index * 17 + code) % 7) - 3) / 3) * profile.pitchVariance;
  const semitoneFactor = Math.pow(2, semitone / 12);

  const rawStart = profile.baseHz * semitoneFactor * intonation * exprBias * microJitter;
  const freqStart = clamp(rawStart, profile.minHz, profile.maxHz);
  const freqEnd = clamp(freqStart * endSlope, profile.minHz, profile.maxHz);

  return {
    freqStart,
    freqEnd,
    formantHz,
    q: profile.q,
    durationSec: profile.syllableMs / 1000,
    gain: voiceId === 'omni' ? 0.065 : 0.085,
    wave: profile.wave,
    overtoneWave: profile.overtoneWave,
    overtoneRatio: profile.overtoneRatio,
    overtoneGain: profile.overtoneGain,
  };
}
