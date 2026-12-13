// Gallery model browser (C5.4): model list, inspector and animation controls. The 3D view itself lives in
// src/game/scenes/GalleryViewer.tsx (UI never imports three/R3F directly, PLAN.md §6.4).
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { DRY_HALF_LIFE_S, stepWetness } from '../../game/systems/wetness';
import {
  GALLERY_MODELS,
  REST_POSE,
  type GalleryEyes,
  type GalleryLighting,
  type GalleryModel,
  type GalleryPlayback,
  type ModelGroup,
  type ModelStats,
} from './catalog';

const GalleryViewer = lazy(() => import('../../game/scenes/GalleryViewer'));
const GROUPS: ModelGroup[] = ['Characters', 'The Omnibus', 'Rooms', 'Interior zones'];
const FIRST: GalleryModel = GALLERY_MODELS[0]!;
const EYE_OPTIONS: [GalleryEyes, string][] = [
  ['open', 'Open'],
  ['blink', 'Blinking'],
  ['closed', 'Closed'],
];

function prettyClip(name: string) {
  return name
    .replace(/^pose_/, 'Pose: ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ModelGallery() {
  const [modelId, setModelId] = useState(FIRST.id);
  const model = GALLERY_MODELS.find((m) => m.id === modelId) ?? FIRST;
  const [stats, setStats] = useState<ModelStats | null>(null);
  const [playback, setPlayback] = useState<GalleryPlayback>({
    clip: null,
    playing: true,
    speed: 1,
    seek: null,
  });
  const [time, setTime] = useState(0);
  const [idleLife, setIdleLife] = useState(true);
  const [eyes, setEyes] = useState<GalleryEyes>('blink');
  const [wetness, setWetness] = useState(1);
  const [drying, setDrying] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [xray, setXray] = useState(FIRST.group === 'Interior zones');
  const [spin, setSpin] = useState(false);
  const [lighting, setLighting] = useState<GalleryLighting>('studio');
  const [frameToken, setFrameToken] = useState(0);
  const [listOpen, setListOpen] = useState(false);

  // out of the water her skin dries on the shared curve (src/game/systems/wetness.ts)
  useEffect(() => {
    if (!model.wetSkin || !drying) return;
    const step = 0.1;
    const id = window.setInterval(() => setWetness((w) => (w < 0.005 ? 0 : stepWetness(w, step, false))), step * 1000);
    return () => window.clearInterval(id);
  }, [model.wetSkin, drying]);

  const pick = (id: string) => {
    setModelId(id);
    setXray(GALLERY_MODELS.find((m) => m.id === id)?.group === 'Interior zones');
    setStats(null);
    setTime(0);
    setPlayback((p) => ({ ...p, clip: null, seek: null }));
    setListOpen(false);
  };
  // once a model's clips are known, start on its first scenario pose
  const onStats = useCallback((s: ModelStats) => {
    setStats(s);
    // rigged characters open in their default A-pose; other animated models on their first clip
    const first = s.skinned ? REST_POSE : s.clips[0]?.name;
    setPlayback((p) => (p.clip === null && first ? { ...p, clip: first, playing: true } : p));
    setFrameToken((n) => n + 1); // refit once the default pose is applied
  }, []);
  const clipDur = stats?.clips.find((c) => c.name === playback.clip)?.duration ?? 0;

  return (
    <div className="wpg-models">
      <aside className={`wpg-list${listOpen ? ' is-open' : ''}`}>
        <button type="button" className="wpg-list-toggle" onClick={() => setListOpen((o) => !o)}>
          {model.title} <span aria-hidden="true">{listOpen ? '▴' : '▾'}</span>
        </button>
        <div className="wpg-list-items">
          {GROUPS.map((g) => (
            <div key={g} className="wpg-list-group">
              <h3>{g}</h3>
              {GALLERY_MODELS.filter((m) => m.group === g).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`wpg-list-item${m.id === model.id ? ' is-active' : ''}`}
                  onClick={() => pick(m.id)}
                >
                  {m.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      <div className="wpg-stage">
        <Suspense fallback={null}>
          <GalleryViewer
            model={model}
            playback={playback}
            idleLife={idleLife}
            eyes={eyes}
            wetness={wetness}
            wireframe={wireframe}
            xray={xray}
            spin={spin}
            lighting={lighting}
            frameToken={frameToken}
            onStats={onStats}
            onTime={setTime}
          />
        </Suspense>
        {!stats && <div className="wpg-stage-loading">Loading {model.title}…</div>}
        <div className="wpg-stage-tools">
          <button type="button" className={spin ? 'is-on' : ''} onClick={() => setSpin((s) => !s)}>
            ⟳ Spin
          </button>
          <button type="button" onClick={() => setFrameToken((n) => n + 1)} title="Fit the model in view">
            ⌖ Frame
          </button>
          <button type="button" className={wireframe ? 'is-on' : ''} onClick={() => setWireframe((w) => !w)}>
            ▦ Wire
          </button>
          <button type="button" className={xray ? 'is-on' : ''} onClick={() => setXray((x) => !x)}>
            ◌ X-ray
          </button>
          <select
            value={lighting}
            onChange={(e) => setLighting(e.target.value as GalleryLighting)}
            aria-label="Lighting"
          >
            <option value="studio">Studio light</option>
            <option value="warm">Warm light</option>
            <option value="night">Night light</option>
          </select>
        </div>
        <p className="wpg-stage-hint">
          Drag to orbit · right-drag or two fingers to pan · scroll or pinch to zoom
        </p>
      </div>

      <aside className="wpg-inspector">
        <h2>{model.title}</h2>
        <p className="wpg-muted">{model.blurb}</p>
        {stats && (
          <dl className="wpg-stats">
            <div>
              <dt>Meshes</dt>
              <dd>{stats.meshes}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{stats.triangles.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{stats.size.map((v) => v.toFixed(2)).join(' × ')} m</dd>
            </div>
          </dl>
        )}

        <h3>Animations</h3>
        {stats && stats.clips.length === 0 && <p className="wpg-muted">Static model: no animation clips.</p>}
        {stats && stats.clips.length > 0 && (
          <>
            <div className="wpg-clips">
              {stats.skinned && (
                <button
                  type="button"
                  className={`wpg-chip${playback.clip === REST_POSE ? ' is-active' : ''}`}
                  onClick={() => setPlayback((p) => ({ ...p, clip: REST_POSE, playing: true, seek: null }))}
                >
                  Default A-pose
                </button>
              )}
              {stats.clips.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`wpg-chip${playback.clip === c.name ? ' is-active' : ''}`}
                  onClick={() => setPlayback((p) => ({ ...p, clip: c.name, playing: true, seek: null }))}
                >
                  {prettyClip(c.name)}
                </button>
              ))}
            </div>
            {playback.clip === REST_POSE ? (
              <p className="wpg-muted">
                Rest pose of the rig: the A-pose the character was modelled and rigged in.
              </p>
            ) : clipDur < 0.05 ? (
              <p className="wpg-muted">Held pose (single frame). Orbit around it to inspect.</p>
            ) : (
              <>
                <div className="wpg-transport">
                  <button
                    type="button"
                    onClick={() => setPlayback((p) => ({ ...p, playing: !p.playing, seek: null }))}
                    aria-label={playback.playing ? 'Pause' : 'Play'}
                  >
                    {playback.playing ? '❚❚' : '▶'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={clipDur || 1}
                    step={0.01}
                    value={Math.min(time, clipDur || 1)}
                    aria-label="Animation time"
                    onChange={(e) => {
                      const t = Number(e.target.value);
                      setTime(t);
                      setPlayback((p) => ({ ...p, playing: false, seek: t }));
                    }}
                    onPointerUp={() => setPlayback((p) => ({ ...p, seek: null }))}
                    onKeyUp={() => setPlayback((p) => ({ ...p, seek: null }))}
                  />
                  <span className="wpg-time">
                    {time.toFixed(1)} / {clipDur.toFixed(1)} s
                  </span>
                </div>
              </>
            )}
            <label className="wpg-row">
              Speed
              <select
                value={playback.speed}
                onChange={(e) => setPlayback((p) => ({ ...p, speed: Number(e.target.value) }))}
              >
                {[0.25, 0.5, 1, 1.5, 2].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {stats?.eyes && (
          <>
            <h3>Eyes</h3>
            <div className="wpg-clips" role="radiogroup" aria-label="Eyes">
              {EYE_OPTIONS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={eyes === value}
                  className={`wpg-chip${eyes === value ? ' is-active' : ''}`}
                  onClick={() => setEyes(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
        {stats && model.wetSkin && (
          <>
            <h3>Skin</h3>
            <div className="wpg-transport">
              <button type="button" onClick={() => setWetness(1)} aria-label="Splash: fully wet" title="Splash">
                💧
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={wetness}
                aria-label="Wetness"
                onChange={(e) => setWetness(Number(e.target.value))}
                onPointerDown={() => setDrying(false)}
              />
              <span className="wpg-time">{wetness < 0.03 ? 'Dry' : `Wet ${Math.round(wetness * 100)}%`}</span>
            </div>
            <label className="wpg-row">
              <input type="checkbox" checked={drying} onChange={(e) => setDrying(e.target.checked)} />
              Dries in the air (half as wet every {DRY_HALF_LIFE_S} s)
            </label>
          </>
        )}
        {stats && stats.morphs.some((m) => m !== 'blink') && (
          <label className="wpg-row">
            <input type="checkbox" checked={idleLife} onChange={(e) => setIdleLife(e.target.checked)} />
            Idle life ({stats.morphs.filter((m) => m !== 'blink').join(', ')})
          </label>
        )}
      </aside>
    </div>
  );
}
