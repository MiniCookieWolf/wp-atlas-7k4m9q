import { describe, expect, it } from 'vitest';
import refsJson from '../public/gallery/refs.json';
import voiceIndex from '../public/voice/index.json';
import voiceManifest from '../public/voice/manifest.json';
import { GALLERY_MODELS, VOICE_CAST, type GalleryRef, type VoiceEntry } from '../src/ui/gallery/catalog';

// every shipped model / image, as public-relative paths
const shipped = new Set(
  Object.keys(import.meta.glob('../public/**/*.{glb,webp}')).map((p) => p.replace('../public/', '')),
);

describe('gallery catalogue (C5.4)', () => {
  it('lists only models that ship, once each', () => {
    for (const m of GALLERY_MODELS) expect(shipped.has(m.path), m.path).toBe(true);
    expect(new Set(GALLERY_MODELS.map((m) => m.id)).size).toBe(GALLERY_MODELS.length);
  });

  it('has reference art, thumbnails and cast art on disk', () => {
    const items = (refsJson as { items: GalleryRef[] }).items;
    expect(items.length).toBeGreaterThan(20);
    for (const r of items) {
      expect(shipped.has(r.src), r.src).toBe(true);
      expect(shipped.has(r.thumb), r.thumb).toBe(true);
    }
    for (const c of VOICE_CAST) {
      expect(shipped.has(c.portrait), c.portrait).toBe(true);
      expect(shipped.has(c.art), c.art).toBe(true);
    }
  });

  it('voice archive index covers every clip in the manifest', () => {
    const keys = new Set((voiceIndex as VoiceEntry[]).map((e) => e.k));
    for (const k of Object.keys((voiceManifest as { clips: Record<string, unknown> }).clips))
      expect(keys.has(k), k).toBe(true);
    expect((voiceIndex as VoiceEntry[]).every((e) => e.n && e.c)).toBe(true);
  });
});
