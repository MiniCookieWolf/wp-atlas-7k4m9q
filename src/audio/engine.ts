// H5 (= C4.2) Procedural Web Audio engine (zero external audio dependencies, offline-first).
// Provides scenario/zone-paced heartbeat & breathing ambience, scan chimes, and zone-transition whoosh.
import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useSession, useSettings, type SettingsValues } from '../state';
import type { AnimaleseSyllable } from './animalese';
import { cardiacStore } from '../game/systems/cardiacClock';

export interface AudioParams {
  bpm: number;
  breathsPerMin: number;
  heartGain: number;
  breathGain: number;
}

const SCENARIO_DEFAULT_BPM: Record<string, number> = {
  sleeping: 54,
  clinic: 64,
  couch: 68,
  cafeteria: 76,
  exercise: 120,
};

const SCENARIO_DEFAULT_BREATHS: Record<string, number> = {
  sleeping: 10,
  clinic: 12,
  couch: 13,
  cafeteria: 15,
  exercise: 28,
};

const RESPIRATORY_ZONES = new Set(['lungs', 'trachea', 'nasal_cavity', 'pharynx']);
const THORAX_ZONES = new Set(['heart', 'esophagus', 'trachea', 'lungs']);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Derive physiological heart/breathing rates and relative zone volumes. */
export function computeAudioParams(opts: {
  scenarioId?: string | null;
  zoneId?: string | null;
  heartRateBpm?: number;
  breathsPerMinute?: number;
}): AudioParams {
  const scenario = opts.scenarioId ?? 'couch';
  const zone = opts.zoneId ?? 'exterior';
  const bpm = opts.heartRateBpm ?? SCENARIO_DEFAULT_BPM[scenario] ?? 68;
  const breathsPerMin = opts.breathsPerMinute ?? SCENARIO_DEFAULT_BREATHS[scenario] ?? 14;

  let heartGain = 0.08;
  if (zone === 'heart') heartGain = 0.55;
  else if (THORAX_ZONES.has(zone)) heartGain = 0.24;
  else if (zone !== 'exterior') heartGain = 0.14;

  let breathGain = 0.05;
  if (zone === 'lungs' || zone === 'trachea' || zone === 'nasal_cavity') breathGain = 0.42;
  else if (RESPIRATORY_ZONES.has(zone) || zone === 'mouth' || zone === 'esophagus' || zone === 'heart')
    breathGain = 0.2;
  else if (zone !== 'exterior') breathGain = 0.1;

  return { bpm, breathsPerMin, heartGain, breathGain };
}

/** Combine Settings master/music/sfx sliders and pause state into active gain multipliers. */
export function effectiveGains(
  volume: SettingsValues['volume'],
  paused: boolean,
): { ambience: number; sfx: number } {
  const master = clamp01(volume.master);
  return {
    ambience: paused ? 0 : master * clamp01(volume.music),
    sfx: master * clamp01(volume.sfx),
  };
}

type AudioCtor = typeof AudioContext;

function resolveAudioContext(): AudioCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export class WanderpawAudioEngine {
  private ctx: AudioContext | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private breathGainNode: GainNode | null = null;
  private whooshGainNode: GainNode | null = null;
  private whooshFilter: BiquadFilterNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private heartPhase = 0;
  private lastCardiac: {s1:number;s2:number}|null=null;
  private breathPhase = 0;
  private unlocked = false;

  /** Unlock/resume the Web Audio context after a user gesture (no-op in headless/non-WebAudio envs). */
  unlock(): boolean {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return true;
  }

  /** The unlocked, running context for voice-acting playback (src/audio/voice.ts), or null before a user gesture. */
  voiceContext(): AudioContext | null {
    const ctx = this.ensureContext();
    return ctx && ctx.state === 'running' ? ctx : null;
  }

  private ensureContext(): AudioContext | null {
    if (!this.unlocked) return null;
    if (this.ctx) return this.ctx;
    const Ctor = resolveAudioContext();
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      this.ctx = ctx;

      const ambienceGain = ctx.createGain();
      ambienceGain.gain.value = 0;
      ambienceGain.connect(ctx.destination);
      this.ambienceGain = ambienceGain;

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.6;
      sfxGain.connect(ctx.destination);
      this.sfxGain = sfxGain;

      // Shared looping soft-noise buffer for breathing & zone transition whoosh.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.5;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.value = 340;
      breathFilter.Q.value = 1.1;

      const breathGain = ctx.createGain();
      breathGain.gain.value = 0;
      noise.connect(breathFilter).connect(breathGain).connect(ambienceGain);
      this.breathGainNode = breathGain;

      const whooshFilter = ctx.createBiquadFilter();
      whooshFilter.type = 'bandpass';
      whooshFilter.frequency.value = 260;
      whooshFilter.Q.value = 0.8;

      const whooshGain = ctx.createGain();
      whooshGain.gain.value = 0;
      noise.connect(whooshFilter).connect(whooshGain).connect(sfxGain);
      this.whooshFilter = whooshFilter;
      this.whooshGainNode = whooshGain;

      noise.start();
      this.noiseSource = noise;
      return ctx;
    } catch {
      this.ctx = null;
      return null;
    }
  }

  private triggerHeartbeat(level: number, sound?:'S1'|'S2'): void {
    const ctx = this.ctx;
    const dest = this.ambienceGain;
    if (!ctx || !dest || ctx.state !== 'running' || level <= 0.005) return;

    const now = ctx.currentTime;
    const pulse = (at: number, f0: number, f1: number, dur: number, amp: number) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f0, at);
      osc.frequency.exponentialRampToValueAtTime(f1, at + dur);
      filter.type = 'lowpass';
      filter.frequency.value = 150;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(amp, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(filter).connect(gain).connect(dest);
      osc.start(at);
      osc.stop(at + dur + 0.02);
    };

    // Lub + dub systolic/diastolic signature.
    if(sound!=='S2') pulse(now, 64, 36, 0.085, level);
    if(sound!=='S1') pulse(now + (sound ? 0 : 0.21), 78, 44, 0.065, level * 0.72);
  }

  /** Advance heartbeat & breathing ambience cleanly per frame. */
  step(dt: number, params: AudioParams, volume: SettingsValues['volume'], paused: boolean): void {
    const gains = effectiveGains(volume, paused);
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    this.ambienceGain?.gain.setTargetAtTime(gains.ambience, now, 0.06);
    this.sfxGain?.gain.setTargetAtTime(gains.sfx, now, 0.04);

    if (paused || gains.ambience <= 0.001 || ctx.state !== 'running') {
      this.breathGainNode?.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    const cardiac = cardiacStore.getState();
    if (cardiac.bpm) {
      // Frame crossings keep both sounds aligned when slowing or pausing a beat.
      if (this.lastCardiac && cardiac.s1 > this.lastCardiac.s1) this.triggerHeartbeat(params.heartGain, 'S1');
      if (this.lastCardiac && cardiac.s2 > this.lastCardiac.s2) this.triggerHeartbeat(params.heartGain, 'S2');
      this.lastCardiac = cardiac;
      this.heartPhase = cardiac.phase;
    } else {
      this.lastCardiac = null;
      this.heartPhase += (safeDt * params.bpm) / 60;
      if (this.heartPhase >= 1) {
        this.heartPhase %= 1;
        this.triggerHeartbeat(params.heartGain);
      }
    }

    this.breathPhase = (this.breathPhase + (safeDt * params.breathsPerMin) / 60) % 1;
    const env = 0.5 - 0.5 * Math.cos(this.breathPhase * Math.PI * 2);
    const breathLevel = params.breathGain * (0.15 + 0.85 * env);
    this.breathGainNode?.gain.setTargetAtTime(breathLevel, now, 0.08);
  }

  /** Modulate continuous zone-transition whoosh sound (`0..1`). */
  setWhoosh(strength: number): void {
    const s = clamp01(strength);
    const ctx = this.ctx;
    if (!ctx || !this.whooshGainNode || !this.whooshFilter) return;
    const now = ctx.currentTime;
    const gains = effectiveGains(useSettings.getState().volume, false);
    this.sfxGain?.gain.setTargetAtTime(gains.sfx, now, 0.03);
    this.whooshFilter.frequency.setTargetAtTime(240 + 680 * s, now, 0.04);
    this.whooshGainNode.gain.setTargetAtTime(s * 0.35, now, 0.03);
  }

  /** Play scanner feedback chime (ascending telemetry tone on hit; low muted blip on miss). */
  playScan(hit: boolean): void {
    this.unlock();
    const ctx = this.ctx;
    const dest = this.sfxGain;
    if (!ctx || !dest) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

    const gains = effectiveGains(useSettings.getState().volume, false);
    if (gains.sfx <= 0.001) return;
    const now = ctx.currentTime;
    dest.gain.setValueAtTime(gains.sfx, now);

    const tone = (start: number, freq: number, dur: number, peak: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g).connect(dest);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (hit) {
      tone(now, 587.33, 0.09, 0.16, 'triangle');
      tone(now + 0.075, 880, 0.14, 0.18, 'sine');
    } else {
      tone(now, 240, 0.09, 0.12, 'sine');
    }
  }

  /** Synthesize one short formant-filtered Animalese speech syllable without throwing if AudioContext is unready. */
  playSpeechSyllable(syllable: AnimaleseSyllable): void {
    const ctx = this.ctx;
    const dest = this.sfxGain;
    if (!ctx || !dest || ctx.state !== 'running') return;

    const session = useSession.getState();
    const gains = effectiveGains(useSettings.getState().volume, session.paused);
    if (session.paused || gains.sfx <= 0.001) return;

    const now = ctx.currentTime;
    dest.gain.setTargetAtTime(gains.sfx, now, 0.02);

    const dur = Math.max(0.02, syllable.durationSec);
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = syllable.wave;
    osc.frequency.setValueAtTime(syllable.freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, syllable.freqEnd), now + dur);

    overtone.type = syllable.overtoneWave;
    overtone.frequency.setValueAtTime(syllable.freqStart * syllable.overtoneRatio, now);
    overtone.frequency.exponentialRampToValueAtTime(Math.max(60, syllable.freqEnd * syllable.overtoneRatio), now + dur);
    overtoneGain.gain.value = syllable.overtoneGain;

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(syllable.formantHz, now);
    filter.Q.value = syllable.q;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(syllable.gain, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    overtone.connect(overtoneGain).connect(filter);
    filter.connect(env).connect(dest);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.012);
    overtone.stop(now + dur + 0.012);
  }

  dispose(): void {
    this.noiseSource?.stop();
    this.noiseSource = null;
    if (this.ctx) void this.ctx.close().catch(() => {});
    this.ctx = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.breathGainNode = null;
    this.whooshGainNode = null;
    this.whooshFilter = null;
  }
}

export const audioEngine = new WanderpawAudioEngine();

/** R3F hook inside Exploration that unlocks audio on first gesture and ticks physiological ambience. */
export function useAudioAmbience(opts: {
  scenarioId?: string | null;
  zoneId?: string | null;
  heartRateBpm?: number;
  breathsPerMinute?: number;
}): void {
  const { scenarioId, zoneId, heartRateBpm, breathsPerMinute } = opts;

  useEffect(() => {
    const unlock = () => {
      audioEngine.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      audioEngine.setWhoosh(0);
    };
  }, []);

  useFrame((_, dt) => {
    const session = useSession.getState();
    const settings = useSettings.getState();
    const params = computeAudioParams({
      scenarioId: scenarioId ?? session.scenarioId,
      zoneId: zoneId ?? session.zoneId,
      heartRateBpm,
      breathsPerMinute,
    });
    audioEngine.step(dt, params, settings.volume, session.paused);
  });
}
