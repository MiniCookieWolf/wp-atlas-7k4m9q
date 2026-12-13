// Gallery voice archive (C5.4): every voiced Comms line, browsable per character in an ornate codex-style
// voice-over menu. Clips play clean (never muffled) through voicePlayer.audition().
import { useEffect, useMemo, useRef, useState } from 'react';
import { voicePlayer, type VoiceManifest } from '../../audio/voice';
import { assetUrl } from '../../data/loader';
import { VOICE_CAST, VOICE_CATEGORY_ORDER, type VoiceEntry } from './catalog';

interface Row extends VoiceEntry {
  label: string; // title with a running number when a title repeats
  dur: number;
}

function useVoiceData() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([
      fetch(assetUrl('voice/index.json')).then((r) => (r.ok ? r.json() : Promise.reject(new Error('index')))),
      fetch(assetUrl('voice/manifest.json')).then((r) =>
        r.ok ? r.json() : Promise.reject(new Error('manifest')),
      ),
    ])
      .then(([index, manifest]: [VoiceEntry[], VoiceManifest]) => {
        const seen = new Map<string, number>();
        const totals = new Map<string, number>();
        const voiced = index.filter((e) => manifest.clips[e.k]);
        for (const e of voiced)
          totals.set(`${e.v}|${e.c}|${e.n}`, (totals.get(`${e.v}|${e.c}|${e.n}`) ?? 0) + 1);
        const out = voiced.map((e) => {
          const id = `${e.v}|${e.c}|${e.n}`;
          const n = (seen.get(id) ?? 0) + 1;
          seen.set(id, n);
          return {
            ...e,
            label: (totals.get(id) ?? 1) > 1 ? `${e.n} · ${n}` : e.n,
            dur: manifest.clips[e.k]?.[1] ?? 0,
          };
        });
        if (live) setRows(out);
      })
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, []);
  return { rows, error };
}

/** Strip stage directions for the title row; they stay in the expanded subtitle. */
const spokenPreview = (t: string) => t.replace(/\*[^*]+\*/g, '').trim() || t;

function Equalizer() {
  return (
    <span className="wpv-eq" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function VoiceArchive() {
  const { rows, error } = useVoiceData();
  const [voice, setVoice] = useState<VoiceEntry['v']>('linda');
  const [cat, setCat] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const cast = VOICE_CAST.find((c) => c.id === voice)!;

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r.v, (m.get(r.v) ?? 0) + 1);
    return m;
  }, [rows]);
  const cats = useMemo(() => {
    const present = new Set((rows ?? []).filter((r) => r.v === voice).map((r) => r.c));
    return VOICE_CATEGORY_ORDER.filter((c) => present.has(c));
  }, [rows, voice]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? [])
      .filter((r) => r.v === voice && (cat === 'all' || r.c === cat))
      .filter((r) => !q || r.label.toLowerCase().includes(q) || r.t.toLowerCase().includes(q))
      .sort((a, b) => VOICE_CATEGORY_ORDER.indexOf(a.c) - VOICE_CATEGORY_ORDER.indexOf(b.c));
  }, [rows, voice, cat, query]);

  const play = async (r: Row) => {
    setSelected(r.k);
    setPlaying(r.k);
    setProgress(0);
    const d = await voicePlayer.audition(r.v, r.t);
    if (d === null) setPlaying(null);
  };
  const stop = () => {
    voicePlayer.stop();
    setPlaying(null);
    setAutoplay(false);
  };

  // progress + autoplay chain
  const shownRef = useRef(shown);
  const autoRef = useRef(autoplay);
  useEffect(() => {
    shownRef.current = shown;
    autoRef.current = autoplay;
  }, [shown, autoplay]);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let started = false;
    const tick = () => {
      const p = voicePlayer.progress();
      if (p) {
        started = true;
        setProgress(p.duration ? p.elapsed / p.duration : 0);
      } else if (started) {
        setProgress(0);
        const list = shownRef.current;
        const i = list.findIndex((r) => r.k === playing);
        const next = i >= 0 ? list[i + 1] : undefined;
        if (autoRef.current && next) {
          void play(next);
          document.getElementById(`wpv-${next.k}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
          setPlaying(null);
          setAutoplay(false);
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const pickVoice = (id: VoiceEntry['v']) => {
    if (id === voice) return;
    voicePlayer.stop();
    setVoice(id);
    setPlaying(null);
    setAutoplay(false);
    setCat('all');
    setSelected(null);
    listRef.current?.scrollTo({ top: 0 });
  };

  if (error)
    return <p className="wpg-empty">Voice clips could not be loaded. Check your connection and try again.</p>;

  return (
    <div className="wpv" style={{ ['--wpv-accent' as string]: cast.accent }}>
      <div className="wpv-cast" role="tablist" aria-label="Characters">
        {VOICE_CAST.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={voice === c.id}
            className={`wpv-medallion${voice === c.id ? ' is-active' : ''}`}
            style={{ ['--wpv-ring' as string]: c.accent }}
            onClick={() => pickVoice(c.id)}
          >
            <span className="wpv-medallion-img">
              <img src={assetUrl(c.portrait)} alt="" />
            </span>
            <span className="wpv-medallion-name">{c.name}</span>
          </button>
        ))}
      </div>

      <div className="wpv-hero" aria-hidden="true">
        <img key={cast.id} src={assetUrl(cast.art)} alt="" className="wpv-hero-art" />
        <div className="wpv-plate">
          <span className="wpv-plate-role">{cast.role}</span>
          <h2 className="wpv-plate-name">{cast.name}</h2>
          <span className="wpv-rule">
            <i />
          </span>
          <p className="wpv-plate-voice">{cast.voice}</p>
          <p className="wpv-plate-count">{counts.get(cast.id) ?? 0} voiced lines</p>
        </div>
      </div>

      <section className="wpv-panel" aria-label={`${cast.name} voice-over`}>
        <header className="wpv-panel-head">
          <h3>
            <span className="wpv-diamond" aria-hidden="true" /> Voice-Over
          </h3>
          <div className="wpv-actions">
            <input
              type="search"
              placeholder="Search lines"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search voice lines"
            />
            {autoplay ? (
              <button type="button" className="wpv-btn" onClick={stop}>
                ■ Stop
              </button>
            ) : (
              <button
                type="button"
                className="wpv-btn"
                disabled={!shown.length}
                onClick={() => {
                  setAutoplay(true);
                  const start = shown.find((r) => r.k === selected) ?? shown[0];
                  if (start) void play(start);
                }}
              >
                ▶ Play all
              </button>
            )}
          </div>
        </header>
        <div className="wpv-cats" role="tablist" aria-label="Line categories">
          <button
            type="button"
            className={`wpv-cat${cat === 'all' ? ' is-active' : ''}`}
            onClick={() => setCat('all')}
          >
            All
          </button>
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              className={`wpv-cat${cat === c ? ' is-active' : ''}`}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="wpv-list" ref={listRef}>
          {!rows && <p className="wpg-empty">Loading voice lines…</p>}
          {rows && shown.length === 0 && <p className="wpg-empty">No lines match.</p>}
          {shown.map((r) => {
            const open = selected === r.k;
            const live = playing === r.k;
            return (
              <div
                key={r.k}
                id={`wpv-${r.k}`}
                className={`wpv-row${open ? ' is-open' : ''}${live ? ' is-live' : ''}`}
              >
                <button
                  type="button"
                  className="wpv-row-head"
                  onClick={() => (live ? stop() : void play(r))}
                  aria-label={`${live ? 'Stop' : 'Play'}: ${r.label}`}
                >
                  <span className="wpv-row-title">
                    <span className="wpv-row-cat">{r.c}</span>
                    {r.label}
                  </span>
                  <span className="wpv-row-meta">
                    {live ? <Equalizer /> : <span className="wpv-row-dur">{r.dur.toFixed(1)}s</span>}
                    <span className="wpv-play" aria-hidden="true">
                      {live ? '■' : '▶'}
                    </span>
                  </span>
                </button>
                {live && (
                  <span className="wpv-progress" aria-hidden="true">
                    <i style={{ transform: `scaleX(${progress})` }} />
                  </span>
                )}
                {open ? (
                  <p className="wpv-row-text">
                    {r.t}
                    <span className="wpv-row-expr">{r.e}</span>
                  </p>
                ) : (
                  <p className="wpv-row-preview">{spokenPreview(r.t)}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
