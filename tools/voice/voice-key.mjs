// Voice clip key, shared by tools/voice/extract-lines.mjs and (mirrored in TS) src/audio/voiceKey.ts.
export function normaliseText(text) {
  return text.replace(/\s+/g, ' ').trim();
}
export function voiceKey(voice, text) {
  const s = `${voice}|${normaliseText(text)}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
