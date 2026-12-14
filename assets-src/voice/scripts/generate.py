# C5.3 Voice acting: voice every Comms line with Chatterbox Turbo (local GPU), one clip per (voice, line).
#   1. node tools/voice/extract-lines.mjs          -> assets-src/voice/lines.json
#   2. python make_refs.py                          -> assets-src/voice/refs/*.wav (character timbres)
#   3. python generate.py [--voice linda] [--limit N] [--force]   (resumable; skips clips already made)
# Output: public/voice/<voice>/<key>.mp3 + public/voice/manifest.json. Bookkeeping: assets-src/voice/generated.json.
# Run with the voicegen venv: H:/AIGame/_voicegen/venv/Scripts/python assets-src/voice/scripts/generate.py
import argparse, hashlib, json, os, random, subprocess, sys, time
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

sys.path.insert(0, os.path.dirname(__file__))
from spoken import spoken, expressive

R = 'H:/AIGame/FurryMagicSchoolBus/'
LINES = R + 'assets-src/voice/lines.json'
STATE = R + 'assets-src/voice/generated.json'
REFS = R + 'assets-src/voice/refs/'
OUT = R + 'public/voice/'
TMP = os.environ.get('TEMP', '/tmp') + '/wp_voice.wav'
FFMPEG = os.environ.get('FFMPEG', 'C:/ffmpeg/bin/ffmpeg.exe')
SR_OUT = 24000

# --- casting ----------------------------------------------------------------------------------------------------
# reference take per (voice, expression); sampling temperature per expression (calmer = steadier delivery)
CAST = {
    'omni': {'deadpan': 'omni_calm', 'scanning': 'omni_calm', 'alert': 'omni_alert'},
    'linda': {'warm': 'linda_warm', 'teasing': 'linda_teasing', 'curious': 'linda_curious', 'sleepy': 'linda_warm'},
    # refs/vixen.wav & refs/maris.wav are fixed masters; make_refs.py does not rebuild them
    'vixen': {'*': 'vixen'},
    'maris': {'*': 'maris'},
}
TEMP = {'deadpan': 0.62, 'scanning': 0.65, 'alert': 0.70, 'warm': 0.72, 'teasing': 0.78, 'curious': 0.76, 'sleepy': 0.60}
TOP_P = {'deadpan': 0.88, 'scanning': 0.89, 'alert': 0.90, 'warm': 0.91, 'teasing': 0.90, 'curious': 0.90, 'sleepy': 0.85}
LUFS = {'omni': -19.0, 'linda': -18.0, 'vixen': -18.5, 'maris': -18.5}
SLEEPY_LUFS = -27.0


_REF_SIG = {}


def ref_sig(path):
    """Content hash of a reference clip, so re-recording a reference re-voices every line that uses it."""
    if path not in _REF_SIG:
        _REF_SIG[path] = os.path.basename(path) + ':' + hashlib.sha1(open(path, 'rb').read()).hexdigest()[:10]
    return _REF_SIG[path]


def ref_for(voice, expression):
    c = CAST[voice]
    return REFS + c.get(expression, c.get('*', next(iter(c.values())))) + '.wav'


# --- post-processing --------------------------------------------------------------------------------------------
def trim(wav, sr, db=-42.0, pad=0.06):
    env = np.convolve(np.abs(wav), np.ones(int(sr * 0.01)) / (sr * 0.01), mode='same')
    thr = 10 ** (db / 20) * max(1e-6, float(np.max(np.abs(wav))))
    idx = np.where(env > thr)[0]
    if len(idx) == 0:
        return wav
    a = max(0, idx[0] - int(pad * sr))
    b = min(len(wav), idx[-1] + int(pad * sr * 2))
    out = wav[a:b].copy()
    f = int(0.012 * sr)
    out[:f] *= np.linspace(0, 1, f)
    out[-f:] *= np.linspace(1, 0, f)
    return out


def loudness(wav, sr, target):
    import pyloudnorm as pyln
    meter = pyln.Meter(sr)
    try:
        cur = meter.integrated_loudness(wav)
    except ValueError:
        return wav
    if not np.isfinite(cur):
        return wav
    out = pyln.normalize.loudness(wav, cur, target)
    peak = float(np.max(np.abs(out)))
    return out * (0.95 / peak) if peak > 0.95 else out


def colour(voice, wav, sr, sleepy=False):
    """Per-character signature. OMNI: heard over the cockpit speaker (band-limited, the faintest doubling)."""
    if voice == 'omni':
        wav = sosfilt(butter(2, 130, 'highpass', fs=sr, output='sos'), wav)
        wav = sosfilt(butter(4, 8200, 'lowpass', fs=sr, output='sos'), wav)
        d = int(0.011 * sr)
        dbl = np.concatenate([np.zeros(d), wav[:-d]])
        wav = wav + 0.07 * dbl
    if sleepy:
        wav = sosfilt(butter(2, 3800, 'lowpass', fs=sr, output='sos'), wav)
    return wav.astype(np.float32)


def max_internal_gap(wav, sr, db=-40.0):
    """Longest silent pause inside a trimmed clip (catches Turbo stalling mid-sentence)."""
    if len(wav) < int(sr * 0.2):
        return 0.0
    win = max(1, int(sr * 0.02))
    env = np.convolve(np.abs(wav), np.ones(win) / win, mode='same')
    thr = 10 ** (db / 20) * max(1e-6, float(np.max(np.abs(wav))))
    silent = env <= thr
    cur = best = 0
    for s in silent:
        cur = cur + 1 if s else 0
        if cur > best:
            best = cur
    return best / sr


def sane(dur, text):
    """Reject truncated or run-on takes: speech runs ~2.2-4.5 words/s plus tag time."""
    words = max(1, len([w for w in text.replace('[', ' [').split() if not w.startswith('[')]))
    tags = text.count('[')
    lo = words / 5.2 + 0.25 * tags
    hi = words / 1.6 + 1.6 * tags + 1.2
    return lo <= dur <= hi


def encode(wav, sr, path):
    sf.write(TMP, wav, sr)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', TMP, '-ac', '1', '-ar', str(SR_OUT), '-c:a', 'libmp3lame',
                    '-b:a', '40k', path], check=True)


def _write_json(path, obj, **kwargs):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, **kwargs)
    for attempt in range(5):
        try:
            os.replace(tmp, path)
            return
        except OSError:
            if attempt == 4:
                raise
            time.sleep(0.15)


def write_manifest(state):
    clips = {k: [v['voice'], v['dur']] for k, v in sorted(state.items()) if v.get('dur')}
    os.makedirs(OUT, exist_ok=True)
    _write_json(OUT + 'manifest.json', {'clips': clips}, separators=(',', ':'))
    return len(clips)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice')
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--keys', help='comma-separated keys to (re)generate')
    a = ap.parse_args()

    lines = json.load(open(LINES, encoding='utf-8'))
    state = json.load(open(STATE)) if os.path.exists(STATE) else {}
    live = {l['key'] for l in lines}
    for k in [k for k in state if k not in live]:  # line was edited or removed: drop its old clip
        p = OUT + state[k]['voice'] + '/' + k + '.mp3'
        if os.path.exists(p):
            os.remove(p)
        del state[k]

    todo = []
    for l in lines:
        if a.voice and l['voice'] != a.voice:
            continue
        if a.keys and l['key'] not in a.keys.split(','):
            continue
        say, has_words = spoken(l['text'], l['expression'])
        if l['expression'] == 'sleepy' and not has_words:  # sleeping: a soft murmur, never words
            say = ('Mmm... ' + say).strip() if 'Mmm' not in say else say
            has_words = True
        silent = not has_words and '[' not in say
        if not silent:
            say = expressive(say, l['voice'], l['expression'], l.get('mode', 'aware'),
                             notice=all(c.startswith('notice') for c in l['contexts']),
                             contexts=l['contexts'])
        sig = hashlib.sha1(f"{say}|{ref_sig(ref_for(l['voice'], l['expression']))}".encode()).hexdigest()[:12]
        st = state.get(l['key'])
        if st and st.get('sig') == sig and not a.force and (st.get('dur') or st.get('silent')):
            continue
        if silent:
            state[l['key']] = {'voice': l['voice'], 'sig': sig, 'silent': True}  # purely visual stage direction
            continue
        todo.append((l, say, sig))
    if a.limit:
        todo = todo[:a.limit]
    todo.sort(key=lambda t: ref_for(t[0]['voice'], t[0]['expression']))  # fewer reference switches
    print(f'to voice: {len(todo)} lines', flush=True)
    if not todo:
        print('manifest clips:', write_manifest(state))
        _write_json(STATE, state, indent=0)
        return

    import torch
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    model = ChatterboxTurboTTS.from_pretrained(device='cuda' if torch.cuda.is_available() else 'cpu')
    sr = model.sr
    t0 = time.time()
    cur_ref = None
    for i, (l, say, sig) in enumerate(todo):
        sleepy = l['expression'] == 'sleepy'
        ref = ref_for(l['voice'], l['expression'])
        if ref != cur_ref:
            model.prepare_conditionals(ref)
            cur_ref = ref
        best = None
        best_score = (1, 99.0)
        for attempt in range(4):
            seed = int(sig[:6], 16) + attempt * 7919
            random.seed(seed); np.random.seed(seed % 2**32); torch.manual_seed(seed)
            expr = l['expression']
            with torch.inference_mode():
                wav = model.generate(
                    say,
                    temperature=TEMP.get(expr, 0.72),
                    top_p=TOP_P.get(expr, 0.90),
                    top_k=80,
                    repetition_penalty=1.18,
                )
            wav = wav.squeeze().detach().cpu().numpy().astype(np.float32)
            wav = trim(wav, sr)
            dur = len(wav) / sr
            gap = max_internal_gap(wav, sr)
            ok = sane(dur, say)
            score = (0 if ok else 1, gap)
            if best is None or score < best_score:
                best = (wav, dur, seed)
                best_score = score
            if ok and gap <= 0.95:
                break
        wav, dur, seed = best
        wav = colour(l['voice'], wav, sr, sleepy)
        wav = loudness(wav, sr, SLEEPY_LUFS if sleepy else LUFS[l['voice']])
        encode(wav, sr, OUT + l['voice'] + '/' + l['key'] + '.mp3')
        state[l['key']] = {'voice': l['voice'], 'sig': sig, 'dur': round(dur, 3), 'seed': seed,
                           'ok': sane(dur, say), 'say': say}
        if i % 10 == 0 or i == len(todo) - 1:
            _write_json(STATE, state, indent=0)
            write_manifest(state)
            el = time.time() - t0
            print(f'[{i + 1}/{len(todo)}] {l["voice"]} {l["expression"]} {dur:.1f}s  '
                  f'eta {el / (i + 1) * (len(todo) - i - 1) / 60:.0f} min  | {say[:60]}', flush=True)
    _write_json(STATE, state, indent=0)
    print('done; manifest clips:', write_manifest(state), 'flagged:', sum(1 for v in state.values() if v.get('ok') is False))


if __name__ == '__main__':
    main()
