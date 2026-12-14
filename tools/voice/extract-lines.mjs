// Voice acting: collect every line the game can show in the Comms feed, per voice (omni / linda / vixen), with the
// expression the HUD will show for it. Output: assets-src/voice/lines.json (input to assets-src/voice/scripts/generate.py).
// Keys must match src/audio/voiceKey.ts (FNV-1a 32 of `${voice}|${normalised text}`).
// Run: node tools/voice/extract-lines.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

import { normaliseText, voiceKey } from './voice-key.mjs';

// --- expression rules: keep in step with src/ui/hud/dialogueFeed.ts resolveExpression -----------------------------
const TEASING_EVENTS = new Set(['bump', 'scenario:cafeteria', 'enterZone:mouth', 'enterZone:pharynx', 'enterZone:large_intestine']);
const CURIOUS_EVENTS = new Set(['enterZone:brain', 'enterZone:heart', 'enterZone:nasal_cavity', 'enterZone:lungs']);
const ALERT_EVENTS = new Set(['bump', 'portalHint', 'scan:miss', 'autopilot:cancelled', 'autopilot:unreachable', 'enterZone:stomach', 'enterZone:trachea']);
const TEASING_RE = /\b(tickl|bite|teas|careful|chew|coffee|smirk|grin|haha|heh|don't|dare|funny|sandwich)\b/i;
const CURIOUS_RE = /\b(whoa|wait|really|cool|wild|fascinat\w*|amazing|see|look|ooh|good eye|huh|weird|odd|tingl\w*|flutter\w*|swear|twitch\w*|deja vu)\b/i;
const ALERT_RE = /\b(acid|pH|caution|warning|narrow|shrink|too large|bump|disengaged|could not|unable|turbulence|empty space)\b/i;
function expressionFor(speaker, eventKey, scenarioId, text) {
  const t = text.trim();
  if (speaker === 'classmate') {
    if (
      scenarioId === 'sleeping' ||
      scenarioId === 'nap_bench' ||
      eventKey === 'phase:beach_sleep' ||
      eventKey === 'scan:sleep' ||
      eventKey.endsWith('@sleep') ||
      /^\*.*\*$/.test(t)
    )
      return 'sleepy';
    if (TEASING_EVENTS.has(eventKey) || TEASING_RE.test(t)) return 'teasing';
    if (eventKey.startsWith('scan:') || CURIOUS_EVENTS.has(eventKey) || t.includes('?') || CURIOUS_RE.test(t)) return 'curious';
    return 'warm';
  }
  if (eventKey.startsWith('scan:') && eventKey !== 'scan:miss') return 'scanning';
  if (ALERT_EVENTS.has(eventKey) || ALERT_RE.test(t)) return 'alert';
  return 'deadpan';
}

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const lines = new Map();
function add(voice, speaker, text, ctx) {
  if (typeof text !== 'string' || !normaliseText(text)) return;
  const key = voiceKey(voice, text);
  const entry = lines.get(key);
  if (entry) {
    if (entry.contexts.length < 6 && !entry.contexts.includes(ctx.label)) entry.contexts.push(ctx.label);
    return;
  }
  lines.set(key, {
    key,
    voice,
    text: normaliseText(text),
    expression: expressionFor(speaker, ctx.eventKey, ctx.scenarioId ?? null, text),
    mode: ctx.mode ?? (speaker === 'omni' ? 'host' : 'aware'),
    contexts: [ctx.label],
  });
}

// Maris is a preview voice for the Gallery: dialogue.json only, no level yet (docs/classmate-maris-plan.md §12).
const classmates = ['linda', 'vixen', 'maris'].filter((c) => existsSync(`public/content/${c}/dialogue.json`));
// Titles for classmates without a classmate.json yet (Gallery voice archive only).
const PREVIEW_TITLES = {
  maris: {
    surf: 'Coastal Shallows', lounge: 'Sunlit Beach', dive: 'Abyssal Blue', clinic: 'Empty Ocean Beach',
    exterior: 'Exterior', mouth: 'Mouth', nasal_complex: 'Blowhole & Nasal Passages', spermaceti_organ: 'Spermaceti Organ',
    ear_left: 'Left Ear', lungs: 'Lungs', heart: 'Heart', stomach: 'Stomachs', integumentary: 'Skin & Blubber',
  },
};
const names = new Set();
const zoneTitles = new Set();
const targets = new Set();
const regions = new Set();
const untitledZones = new Set();
const scenarioTitle = new Map();
const zoneTitleById = new Map();
const partName = new Map();
for (const id of classmates) {
  const voice = id; // each classmate has their own voice
  const cfg = existsSync(`public/content/${id}/classmate.json`) ? read(`public/content/${id}/classmate.json`) : {};
  for (const sc of cfg.scenarios ?? []) scenarioTitle.set(sc.id, sc.title ?? sc.name ?? sc.id);
  for (const z of cfg.zones ?? []) {
    if (z.title) zoneTitleById.set(z.id, z.title);
    if (z.title) zoneTitles.add(z.title);
    else untitledZones.add(z.id);
    targets.add(z.id);
  }
  for (const r of cfg.minimap?.regions ?? []) {
    targets.add(r.id);
    regions.add(r.id);
  }
  const anatomy = existsSync(`public/content/${id}/anatomy.json`) ? read(`public/content/${id}/anatomy.json`) : {};
  for (const [aid, e] of Object.entries(anatomy)) {
    if (e.name) names.add(e.name);
    if (e.name) partName.set(aid, e.name);
    targets.add(aid);
    for (const l of e.omniLines ?? []) add('omni', 'omni', l, { eventKey: 'scan:hit', label: `${id}:${aid}:omni` });
    for (const [sc, ls] of Object.entries(e.scenarioLines ?? {}))
      for (const l of ls) add('omni', 'omni', l, { eventKey: 'scan:hit', scenarioId: sc, label: `${id}:${aid}:omni@${sc}` });
    for (const l of e.lindaLines ?? []) add(voice, 'classmate', l, { eventKey: 'scan:hit', scenarioId: 'clinic', mode: 'aware', label: `${id}:${aid}:aware` });
    for (const l of e.sensationLines ?? []) add(voice, 'classmate', l, { eventKey: 'scan:hit', mode: 'unaware', label: `${id}:${aid}:sensation` });
  }
  const dlgPath = `public/content/${id}/dialogue.json`;
  if (existsSync(dlgPath)) {
    const d = read(dlgPath);
    for (const [k, ls] of Object.entries(d.omni ?? {})) for (const l of ls) add('omni', 'omni', l, { eventKey: k, label: `${id}:omni:${k}` });
    for (const [k, ls] of Object.entries(d.classmate ?? {}))
      for (const l of ls) add(voice, 'classmate', l, { eventKey: k, scenarioId: k.startsWith('scenario:') ? k.slice(9) : 'clinic', mode: 'aware', label: `${id}:aware:${k}` });
    for (const [k, ls] of Object.entries(d.classmateUnaware ?? {})) {
      const [ev, sc] = k.split('@');
      for (const l of ls)
        add(voice, 'classmate', l, { eventKey: sc === 'sleep' ? k : ev, scenarioId: sc && sc !== 'sleep' ? sc : (ev.startsWith('scenario:') ? ev.slice(9) : null), mode: 'unaware', label: `${id}:unaware:${k}` });
    }
  }
}

// --- OMNI notices built at runtime (src/ui/hud/Hud.tsx, src/game/scenes/Scanner.tsx) ---------------------------
const notice = (text, eventKey) => add('omni', 'omni', text, { eventKey, label: `notice:${eventKey}` });
// autopilot label = anatomy name ?? zone title ?? spaced target id (systems/autopilot.ts)
const labels = new Set([...names, ...zoneTitles, ...[...regions, ...untitledZones].map((t) => t.replace(/_/g, ' '))]);
for (const label of labels) {
  notice(`Near ${label}. Centre the target before scanning.`, 'autopilot:arrived');
  notice(`${label} in sight. Tap Scan.`, 'autopilot:arrived');
  notice(`Arrived at ${label}.`, 'autopilot:arrived');
}
for (const t of targets) {
  notice(`Arrived at ${t.replace(/_/g, ' ')}.`, 'teleport');
}
for (const r of [...regions, ...untitledZones]) notice(`Interior not mapped yet. Parked outside the ${r.replace(/_/g, ' ')}.`, 'teleport');
notice('Autopilot disengaged — manual control active.', 'autopilot:cancelled');
notice('Autopilot could not route to that target.', 'autopilot:unreachable');
notice('Discover that area via Manual flight or Autopilot first (or enable Debug Unlock in Settings).', 'portalHint');
notice('That landmark does not support direct teleport.', 'portalHint');
notice('No minimap region found for that target.', 'portalHint');
notice('Unable to teleport to that target.', 'portalHint');
for (let p = 10; p <= 14; p += 1) notice(`Milestone: ${p}% anatomy discovered! Clinical Exam Table scenario unlocked!`, 'milestone');
for (let p = 50; p <= 54; p += 1) notice(`Milestone: ${p}% anatomy discovered! Next Classmate slot unlocked on the Roster!`, 'milestone');

mkdirSync('assets-src/voice', { recursive: true });
const out = [...lines.values()].sort((a, b) => (a.voice + a.key).localeCompare(b.voice + b.key));
writeFileSync('assets-src/voice/lines.json', JSON.stringify(out, null, 1));
const per = out.reduce((m, l) => ((m[l.voice] = (m[l.voice] ?? 0) + 1), m), {});
console.log(`voice lines: ${out.length}`, per, `chars: ${out.reduce((n, l) => n + l.text.length, 0)}`);

// --- Gallery voice archive index (public/voice/index.json): a readable title and category for every line --------
const spaced = (id) => id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
let who = null; // classmate of the line being described, for PREVIEW_TITLES
const zoneName = (id) => PREVIEW_TITLES[who]?.[id] ?? zoneTitleById.get(id) ?? spaced(id);
const scen = (id) => (id ? PREVIEW_TITLES[who]?.[id] ?? scenarioTitle.get(id) ?? spaced(id) : null);
const EVENT = {
  'scan:first': 'First scan', 'scan:repeat': 'Scanning again', 'scan:miss': 'Missed scan', bump: 'Bump',
  idle: 'Idle', ramble: 'Rambling', 'scale:shrink': 'Shrinking', 'scale:grow': 'Growing',
};
function describe(label) {
  const parts = label.split(':');
  who = parts[0];
  if (parts[0] === 'notice') return { cat: 'System notices', title: EVENT[parts.slice(1).join(':')] ?? spaced(parts.slice(1).join(' ')) };
  const [, a, b, ...rest] = parts;
  const tail = [b, ...rest].join(':');
  if (a === 'omni' || a === 'aware' || a === 'unaware') {
    const [ev, sc] = tail.split('@');
    const [kind, arg] = [ev.split(':')[0], ev.split(':').slice(1).join(':')];
    const where = sc ? ` · ${scen(sc)}` : '';
    if (kind === 'scenario') return { cat: 'Scenarios', title: `${scen(arg)}` };
    if (kind === 'phase') return { cat: 'Routine', title: `${spaced(arg)}${where}` };
    if (kind === 'enterZone') return { cat: a === 'unaware' ? 'Sensations' : 'Arrivals', title: `${zoneName(arg)}${where}` };
    if (kind === 'scanZone') return { cat: 'Sensations', title: `Scanned: ${zoneName(arg)}${where}` };
    if (kind === 'scanSystem') return { cat: 'Sensations', title: `Scanned: ${spaced(arg)} system${where}` };
    return { cat: 'Chatter', title: `${EVENT[ev] ?? spaced(ev)}${where}` };
  }
  const name = partName.get(a) ?? spaced(a);
  const [kind, sc] = tail.split('@');
  if (kind === 'omni') return { cat: 'Field notes', title: sc ? `${name} · ${scen(sc)}` : name };
  if (kind === 'aware') return { cat: 'Clinic chat', title: name };
  return { cat: 'Sensations', title: name };
}
const index = out.map((l) => {
  const { cat, title } = describe(l.contexts[0]);
  return { k: l.key, v: l.voice, t: l.text, e: l.expression, c: cat, n: cat === 'System notices' ? l.text : title };
});
mkdirSync('public/voice', { recursive: true });
writeFileSync('public/voice/index.json', JSON.stringify(index));
console.log('voice index:', index.length, [...new Set(index.map((i) => i.c))].join(', '));
