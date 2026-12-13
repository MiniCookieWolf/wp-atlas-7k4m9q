// Voice-acting clip keys: FNV-1a 32 of `${voice}|${normalised text}`. Must match tools/voice/extract-lines.mjs,
// which builds the line list that assets-src/voice/scripts/generate.py voices.

export function normaliseVoiceText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function voiceKey(voice: string, text: string): string {
  const s = `${voice}|${normaliseVoiceText(text)}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
