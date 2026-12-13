// Voice acting playback. Every Comms line has a pre-generated clip (Chatterbox Turbo, generated offline by
// assets-src/voice/scripts/generate.py) at public/voice/<voice>/<key>.mp3, listed in public/voice/manifest.json.
// Lines without a clip fall back to the Animalese chirps in DialogueChat.
// Inside an interior zone the classmate's voice reaches the cockpit through her own tissue, so it is a little
// muffled (gentle low-pass + slight low-mid warmth). OMNI speaks over the cockpit speakers and stays clear.
import { assetUrl } from '../data/loader';
import { useSession, useSettings } from '../state';
import type { VoiceId } from './animalese';
import { audioEngine } from './engine';

const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 1));
import { voiceKey } from './voiceKey';

export interface VoiceManifest {
  /** key -> [voice, durationSec] */
  clips: Record<string, [string, number]>;
}

/** Low-pass corner for the "heard through the body" muffle (Hz). Gentle: speech stays intelligible. */
export const MUFFLE_HZ = 2600;
const CLEAR_HZ = 20000;

/** Whether a voice should be muffled for the current zone. */
export function shouldMuffle(voice: VoiceId, zoneId: string | null | undefined): boolean {
  return voice !== 'omni' && !!zoneId && zoneId !== 'exterior';
}

interface Playing {
  src: AudioBufferSourceNode;
  gain: GainNode;
  lowpass: BiquadFilterNode;
  body: BiquadFilterNode;
  voice: VoiceId;
  clean: boolean; // gallery playback: never muffled
  startedAt: number;
  duration: number;
}

class VoicePlayer {
  private manifest: Promise<VoiceManifest | null> | null = null;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private playing: Playing | null = null;
  private token = 0;
  private unsub: (() => void) | null = null;

  private loadManifest(): Promise<VoiceManifest | null> {
    this.manifest ??= fetch(assetUrl('voice/manifest.json'))
      .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : null))
      .catch(() => null);
    return this.manifest;
  }

  /** Clip duration (s) if this line is voiced, else null. Resolves without decoding audio. */
  async clipFor(voice: VoiceId, text: string): Promise<{ key: string; duration: number } | null> {
    const m = await this.loadManifest();
    const key = voiceKey(voice, text);
    const clip = m?.clips[key];
    return clip && clip[0] === voice ? { key, duration: clip[1] } : null;
  }

  private buffer(ctx: AudioContext, voice: VoiceId, key: string): Promise<AudioBuffer | null> {
    const id = `${voice}/${key}`;
    let p = this.buffers.get(id);
    if (!p) {
      p = fetch(assetUrl(`voice/${id}.mp3`))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => ctx.decodeAudioData(b))
        .catch(() => null);
      this.buffers.set(id, p);
      if (this.buffers.size > 48) this.buffers.delete(this.buffers.keys().next().value!);
    }
    return p;
  }

  /**
   * Speak a line. Resolves to the clip duration in seconds once playback starts, or null when the line has no clip
   * or audio is unavailable (caller falls back to Animalese).
   */
  /** Gallery voice archive: play a clip clean (never muffled), unlocking audio from the click if needed. */
  async audition(voice: VoiceId, text: string): Promise<number | null> {
    audioEngine.unlock();
    for (let i = 0; i < 20 && !audioEngine.voiceContext(); i += 1)
      await new Promise((r) => setTimeout(r, 25));
    return this.speak(voice, text, { clean: true });
  }

  /** Seconds played and clip length of the current clip, or null when nothing is playing. */
  progress(): { elapsed: number; duration: number; voice: VoiceId } | null {
    const p = this.playing;
    if (!p) return null;
    return {
      elapsed: Math.min(p.duration, p.gain.context.currentTime - p.startedAt),
      duration: p.duration,
      voice: p.voice,
    };
  }

  async speak(voice: VoiceId, text: string, opts: { clean?: boolean } = {}): Promise<number | null> {
    this.stop();
    const my = ++this.token;
    const clip = await this.clipFor(voice, text);
    const ctx = audioEngine.voiceContext();
    if (!clip || !ctx) return null;
    const buf = await this.buffer(ctx, voice, clip.key);
    if (!buf || my !== this.token) return null;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const body = ctx.createBiquadFilter(); // tissue resonance: a touch of low-mid warmth when muffled
    body.type = 'peaking';
    body.frequency.value = 320;
    body.Q.value = 0.9;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.value = this.level();
    src.connect(body).connect(lowpass).connect(gain).connect(ctx.destination);
    const playing: Playing = {
      src,
      gain,
      lowpass,
      body,
      voice,
      clean: !!opts.clean,
      startedAt: ctx.currentTime,
      duration: buf.duration,
    };
    this.applyMuffle(playing, useSession.getState().zoneId, true);
    src.onended = () => {
      if (this.playing === playing) this.playing = null;
    };
    src.start();
    this.playing = playing;
    this.watch();
    return buf.duration;
  }

  stop(): void {
    this.token += 1;
    const p = this.playing;
    this.playing = null;
    if (!p) return;
    try {
      const t = p.gain.context.currentTime;
      p.gain.gain.setTargetAtTime(0, t, 0.03);
      p.src.stop(t + 0.12);
    } catch {
      /* already stopped */
    }
  }

  get speaking(): boolean {
    return this.playing !== null;
  }

  private level(): number {
    const s = useSession.getState();
    const { master, voice } = useSettings.getState().volume;
    return s.paused ? 0 : clamp01(master) * clamp01(voice ?? 1);
  }

  private applyMuffle(p: Playing, zoneId: string | null, instant = false): void {
    const muffled = !p.clean && shouldMuffle(p.voice, zoneId);
    const ctx = p.gain.context;
    const t = ctx.currentTime;
    const hz = muffled ? MUFFLE_HZ : CLEAR_HZ;
    const db = muffled ? 2.5 : 0;
    if (instant) {
      p.lowpass.frequency.value = hz;
      p.body.gain.value = db;
    } else {
      p.lowpass.frequency.setTargetAtTime(hz, t, 0.12);
      p.body.gain.setTargetAtTime(db, t, 0.12);
    }
  }

  /** Follow zone changes (muffle), pause and volume while a line plays. */
  private watch(): void {
    if (this.unsub) return;
    const onSession = useSession.subscribe((s, prev) => {
      const p = this.playing;
      if (!p) return;
      if (s.zoneId !== prev.zoneId) this.applyMuffle(p, s.zoneId);
      if (s.paused !== prev.paused)
        p.gain.gain.setTargetAtTime(this.level(), p.gain.context.currentTime, 0.05);
    });
    const onSettings = useSettings.subscribe(() => {
      const p = this.playing;
      if (p) p.gain.gain.setTargetAtTime(this.level(), p.gain.context.currentTime, 0.05);
    });
    this.unsub = () => {
      onSession();
      onSettings();
    };
  }
}

export const voicePlayer = new VoicePlayer();
