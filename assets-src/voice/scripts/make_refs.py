# Build the reference clips that give each character a distinct, synthetic timbre for Chatterbox Turbo to clone.
# Source voices are Kokoro-82M's stock voices (Apache-2.0, already in the local Hugging Face cache): no real person's
# voice is cloned. Each character gets a few delivery takes (calm / playful / curious ...) that Turbo picks up as prosody.
# Run with the voicegen venv:  H:/AIGame/_voicegen/venv/Scripts/python assets-src/voice/scripts/make_refs.py [name-prefix | --retune]
import sys, os
import numpy as np
import soundfile as sf

R = 'H:/AIGame/FurryMagicSchoolBus/'
OUT = R + 'assets-src/voice/refs/'
os.makedirs(OUT, exist_ok=True)

# (ref name, kokoro voice, lang, speed, semitone shift, script)
REFS = [
    # OMNI: younger, laid-back guy with bone-dry humour (user note 2026-12-13), not an old lecturer.
    ('omni_calm', 'am_michael', 'a', 1.03, 0.7,
     "Okay. Entering the oral cavity. Forty-two teeth, two of them very sharp, so maybe don't park there. "
     "Logged to the Field Journal. Clean scan. Honestly? Your professors would be mildly impressed. "
     "Heart rate's down, breathing's slow. I'll keep it quiet. Mostly. I make no promises about the jokes."),
    ('omni_alert', 'am_michael', 'a', 1.08, 0.7,
     "Heads up. Stomach acid ahead, pH of about two, so let's not touch the walls. "
     "Autopilot's off, you're driving now. Airway's getting narrow here. Shrink down a bit before we keep going."),
    ('linda_warm', 'af_heart', 'a', 1.0, 0.0,
     "Finally off my feet for a bit. Fly wherever you want, I'm happy to play tour host. "
     "You're flying through these landmarks faster than I expected. Keep going, I want to see what you find next."),
    ('linda_teasing', 'af_heart', 'a', 1.05, 0.5,
     "Watch the fangs, pilot! They're polished, not padded. "
     "Okay, that definitely tickles the roof of my mouth. Every time someone scans my carnassials, they forget humans "
     "don't even have a shearing pair. Perks of being a fox."),
    ('linda_curious', 'af_heart', 'a', 0.98, 0.3,
     "Wait, really? Huh. That's a weird little tingle right behind my incisors. "
     "Ooh, how do the vocal folds look from inside? I always wondered what that would actually feel like."),
    # Vixen is not built here: refs/vixen.wav is a fixed master take (see HANDOFF C5.3).
]


def main(only=None):
    if only and only.startswith('--retune'):
        return retune(only.split('=', 1)[1] if '=' in only else None)
    from kokoro import KPipeline
    import librosa
    pipes = {}
    for name, voice, lang, speed, semis, script in REFS:
        if only and not name.startswith(only):
            continue
        pipe = pipes.setdefault(lang, KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M'))
        chunks = [a for _, _, a in pipe(script, voice=voice, speed=speed)]
        wav = np.concatenate([np.asarray(c, dtype=np.float32) for c in chunks])
        if semis:
            wav = librosa.effects.pitch_shift(wav, sr=24000, n_steps=semis, n_fft=4096, res_type='soxr_vhq')
        wav = wav / max(1e-6, float(np.max(np.abs(wav)))) * 0.89
        sf.write(OUT + name + '_raw.wav', wav, 24000)
        print('RAW', name, round(len(wav) / 24000, 1), 's')
    polish(only)
    retune(only)


def f0(path):
    import librosa
    y, sr = librosa.load(path, sr=24000)
    f, _, _ = librosa.pyin(y, fmin=70, fmax=400, sr=sr, frame_length=2048)
    return float(np.nanmedian(f))


def retune(only=None, tol=0.6):
    """Turbo's re-read can drift the pitch (non-linearly). Try a few counter-shifts of the raw take, polish each, and
    keep the clean reference closest to the pitch that was cast."""
    import librosa, shutil
    for name, *_ in REFS:
        if only and not name.startswith(only):
            continue
        raw = OUT + name + '_raw.wav'
        target = f0(raw)
        polish(name)
        drift = 12 * np.log2(f0(OUT + name + '.wav') / target)
        best = (abs(drift), drift, 0.0)
        shutil.copy(OUT + name + '.wav', OUT + name + '_best.wav')
        if abs(drift) >= tol:
            y, sr = sf.read(raw)
            for k in (0.5, 1.0):
                pre = librosa.effects.pitch_shift(y.astype(np.float32), sr=sr, n_steps=-drift * k, n_fft=4096,
                                                  res_type='soxr_vhq')
                sf.write(OUT + name + '_pre.wav', pre, sr)
                polish(name, src_override=OUT + name + '_pre.wav')
                d = 12 * np.log2(f0(OUT + name + '.wav') / target)
                if abs(d) < best[0]:
                    best = (abs(d), d, -drift * k)
                    shutil.copy(OUT + name + '.wav', OUT + name + '_best.wav')
            os.remove(OUT + name + '_pre.wav')
        shutil.move(OUT + name + '_best.wav', OUT + name + '.wav')
        print('RETUNE', name, f'drift {drift:+.1f} st -> kept {best[1]:+.1f} st (pre-shift {best[2]:+.1f})')


def polish(only=None, passes=2, src_override=None):
    """Kokoro (and any pitch shift) leaves a faint vocoder/phase texture that cloning copies. Re-read each script with
    Chatterbox Turbo cloning the raw take: same timbre and pitch, but rendered by Turbo's own cleaner decoder. A second
    pass from the first polished take removes what is left. Output <name>.wav is what generate.py clones from."""
    import torch, pyloudnorm as pyln
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    global _MODEL
    model = _MODEL = globals().get('_MODEL') or ChatterboxTurboTTS.from_pretrained(device='cuda')
    for name, voice, lang, speed, semis, script in REFS:
        if only and not name.startswith(only):
            continue
        src = src_override or OUT + name + '_raw.wav'
        sentences = [x.strip() for x in script.replace('. ', '.|').replace('? ', '?|').replace('! ', '!|').split('|')]
        for p in range(passes):
            model.prepare_conditionals(src)
            parts = []
            for i, sent in enumerate(sentences):
                torch.manual_seed(1234 + i)
                with torch.inference_mode():
                    w = model.generate(sent, temperature=0.6, top_p=0.9).squeeze().cpu().numpy()
                parts += [w, np.zeros(int(model.sr * 0.28), dtype=np.float32)]
            wav = np.concatenate(parts).astype(np.float32)
            meter = pyln.Meter(model.sr)
            wav = pyln.normalize.loudness(wav, meter.integrated_loudness(wav), -20.0)
            wav = wav / max(1.0, float(np.max(np.abs(wav))) / 0.95)
            src = OUT + name + '.wav'
            sf.write(src, wav, model.sr)
        print('REF', name, round(len(wav) / model.sr, 1), 's (polished)')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
