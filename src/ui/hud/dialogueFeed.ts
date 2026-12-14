import type {
  DialogueExpression,
  DialogueMessage,
  DialogueSpeaker,
  LindaExpression,
  OmniExpression,
} from '../../state';

export const LINDA_EXPRESSIONS: readonly LindaExpression[] = ['warm', 'teasing', 'curious', 'sleepy'];
export const VIXEN_EXPRESSIONS: readonly LindaExpression[] = ['warm', 'teasing', 'curious', 'sleepy'];
export const MARIS_EXPRESSIONS: readonly LindaExpression[] = ['warm', 'teasing', 'curious', 'sleepy'];
export const OMNI_EXPRESSIONS: readonly OmniExpression[] = ['deadpan', 'alert', 'scanning'];

export const EXPRESSION_LABELS: Record<DialogueExpression, string> = {
  warm: 'Warm',
  teasing: 'Teasing',
  curious: 'Curious',
  sleepy: 'Asleep',
  deadpan: 'Clinical',
  alert: 'Advisory',
  scanning: 'Scanning',
};

export const ALL_PORTRAIT_FILES: readonly string[] = [
  ...LINDA_EXPRESSIONS.map((e) => `ui/portraits/linda-${e}.webp`),
  ...VIXEN_EXPRESSIONS.map((e) => `ui/portraits/vixen-${e}.webp`),
  ...MARIS_EXPRESSIONS.map((e) => `ui/portraits/maris-${e}.webp`),
  ...OMNI_EXPRESSIONS.map((e) => `ui/portraits/omni-${e}.webp`),
];

const TEASING_EVENTS = new Set([
  'bump',
  'scenario:cafeteria',
  'enterZone:mouth',
  'enterZone:pharynx',
  'enterZone:large_intestine',
]);

const CURIOUS_EVENTS = new Set([
  'enterZone:brain',
  'enterZone:heart',
  'enterZone:nasal_cavity',
  'enterZone:lungs',
]);

const ALERT_EVENTS = new Set([
  'bump',
  'portalHint',
  'scan:miss',
  'autopilot:cancelled',
  'autopilot:unreachable',
  'enterZone:stomach',
  'enterZone:trachea',
]);

const TEASING_RE =
  /\b(tickl|bite|teas|careful|chew|coffee|smirk|grin|haha|heh|don't|dare|funny|sandwich|tin can|glamorous|carnassial\w*|pint|deadpan)\b/i;
const CURIOUS_RE =
  /\b(whoa|wait|really|cool|wild|fascinat\w*|amazing|see|look|ooh|good eye|huh|weird|odd|tingl\w*|flutter\w*|swear|twitch\w*|deja vu|rumbler|growl\w*|gurgl\w*)\b/i;
const ALERT_RE =
  /\b(acid|pH|caution|warning|narrow|shrink|too large|bump|disengaged|could not|unable|turbulence|empty space)\b/i;

/** Return the relative `public/` asset path for a dialogue portrait. */
export function getPortraitPath(
  speaker: DialogueSpeaker,
  expression: DialogueExpression,
  classmateId = 'linda',
): string {
  if (speaker === 'omni') {
    const safeExp = (OMNI_EXPRESSIONS as readonly string[]).includes(expression) ? expression : 'deadpan';
    return `ui/portraits/omni-${safeExp}.webp`;
  }
  if (classmateId === 'vixen') {
    const safeExp = (VIXEN_EXPRESSIONS as readonly string[]).includes(expression) ? expression : 'warm';
    return `ui/portraits/vixen-${safeExp}.webp`;
  }
  if (classmateId === 'maris') {
    const safeExp = (MARIS_EXPRESSIONS as readonly string[]).includes(expression) ? expression : 'warm';
    return `ui/portraits/maris-${safeExp}.webp`;
  }
  const safeExp = (LINDA_EXPRESSIONS as readonly string[]).includes(expression) ? expression : 'warm';
  return `ui/portraits/linda-${safeExp}.webp`;
}

/** Pick the context-appropriate facial/optic expression for a dialogue line. */
export function resolveExpression(opts: {
  speaker: DialogueSpeaker;
  eventKey: string;
  scenarioId: string | null;
  text?: string;
  sleeping?: boolean;
}): DialogueExpression {
  const { speaker, eventKey, scenarioId, text = '', sleeping = false } = opts;
  const trimmed = text.trim();

  if (speaker === 'classmate') {
    if (
      sleeping ||
      scenarioId === 'sleeping' ||
      scenarioId === 'nap_bench' ||
      eventKey === 'phase:beach_sleep' ||
      eventKey === 'scan:sleep' ||
      eventKey.endsWith('@sleep') ||
      /^\*.*\*$/.test(trimmed)
    ) {
      return 'sleepy';
    }
    if (TEASING_EVENTS.has(eventKey) || TEASING_RE.test(trimmed)) {
      return 'teasing';
    }
    if (eventKey.startsWith('scan:') || CURIOUS_EVENTS.has(eventKey) || trimmed.includes('?') || CURIOUS_RE.test(trimmed)) {
      return 'curious';
    }
    return 'warm';
  }

  if (eventKey.startsWith('scan:') && eventKey !== 'scan:miss') {
    return 'scanning';
  }
  if (ALERT_EVENTS.has(eventKey) || ALERT_RE.test(trimmed)) {
    return 'alert';
  }
  return 'deadpan';
}

/** Construct a ready-to-push dialogue message with resolved speaker label, expression, and portrait path. */
export function buildDialogueMessage(opts: {
  speaker: DialogueSpeaker;
  classmateId?: string;
  classmateName?: string;
  eventKey: string;
  scenarioId: string | null;
  text: string;
  sleeping?: boolean;
}): Omit<DialogueMessage, 'id' | 'timestamp'> {
  const { speaker, classmateId = 'linda', classmateName = 'Linda', eventKey, scenarioId, text, sleeping } = opts;
  const expression = resolveExpression({ speaker, eventKey, scenarioId, text, sleeping });
  return {
    speaker,
    speakerName: speaker === 'omni' ? 'OMNI' : classmateName,
    expression,
    portrait: getPortraitPath(speaker, expression, classmateId),
    text,
  };
}
