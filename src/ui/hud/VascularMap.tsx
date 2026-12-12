import { useEffect, useState, useRef } from 'react';
import type { AnatomyDatabase } from '../../data/types';
import { useProgress, useSession } from '../../state';
import { colors, ports, nodes, route, toVessel, vessels, type Leg } from './vascularRoutes';
import './vascular.css';

const ids = [...new Set(vessels.map((v) => v.id))];
const moveTime = (n: number) => Math.min(4500, 650 + n * 350);
function itinerary(start: string, id: string) {
  return ports[id] ? route(start, id) : toVessel(start, id);
}
function location(start: string, legs: Leg[], progress: number) {
  const point = nodes[start]!;
  if (!legs.length) return { x: point[0], y: point[1], angle: 0, id: '' };
  const t = progress * legs.length;
  const i = Math.min(legs.length - 1, Math.floor(t));
  const leg = legs[i]!;
  const pts = leg.vessel.points;
  const u = (t - i) * (pts.length - 1);
  const k = Math.min(pts.length - 2, Math.floor(u));
  const a = pts[leg.reverse ? pts.length - 1 - k : k]!;
  const b = pts[leg.reverse ? pts.length - 2 - k : k + 1]!;
  return {
    x: a[0] + (b[0] - a[0]) * (u - k),
    y: a[1] + (b[1] - a[1]) * (u - k),
    angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    id: leg.vessel.id,
  };
}

export function VascularMap({ anatomy }: { anatomy: AnatomyDatabase }) {
  const origin = useSession((s) => s.vascularOrigin);
  const paused = useSession((s) => s.paused);
  const ap = useSession((s) => s.autopilot);
  const classmate = useSession((s) => s.classmateId) ?? 'linda';
  const start = ports[origin] ? origin : 'heart';
  const next = ap?.phase === 'flying' ? ap.zonePath[ap.zonePath.indexOf('bloodstream') + 1] : undefined;
  const autoId =
    ap?.phase === 'flying' && ids.includes(ap.target) ? ap.target : next && ports[next] ? next : '';
  const initial = autoId || start;
  const [trip, setTrip] = useState(() => ({ from: start, id: initial, legs: itinerary(start, initial) }));
  const [progress, setProgress] = useState(trip.legs.length ? 0 : 1);
  const [note, setNote] = useState(false);
  const elapsed = useRef(0);
  const { from, id, legs } = trip;
  const last = legs.at(-1);
  const at = last ? (last.reverse ? last.vessel.from : last.vessel.to) : from;
  const ready = progress >= 1;
  const bus = location(from, legs, progress);
  const part = anatomy[id];
  const port = ports[id];
  const select = (target: string) => {
    if (!ready || paused) return;
    useSession.getState().cancelAutopilot();
    setNote(false);
    const path = itinerary(at, target);
    elapsed.current = 0;
    setProgress(path.length ? 0 : 1);
    setTrip({ from: at, id: target, legs: path });
  };
  useEffect(() => {
    if (ready || paused) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      elapsed.current += Math.max(0, Math.min(now - previous, 100));
      previous = now;
      const p = Math.min(1, elapsed.current / moveTime(legs.length));
      setProgress(p);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, paused, legs]);
  useEffect(() => {
    if (!ready || paused || ap?.phase !== 'flying') return;
    const s = useSession.getState();
    if (next === id && ports[id]) s.setZone(id);
    else s.reportAutopilot({ ...ap, phase: 'arrived', reason: part ? 'scan-ready' : undefined });
  }, [ready, paused, ap, next, id, part]);

  return (
    <section className="vascular" aria-label="Bloodstream navigation">
      <header>
        <div>
          <small>OMNI / CIRCULATION</small>
          <h2>Vascular X-ray</h2>
        </div>
        <button onClick={() => useSession.getState().setPaused(!paused)}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button onClick={() => useSession.getState().goTo('menu')}>Menu</button>
      </header>
      <svg viewBox="0 0 380 482" aria-label="Schematic vascular network with Omnibus position">
        <defs>
          <pattern id="grid-v" width="19" height="19" patternUnits="userSpaceOnUse">
            <path d="M19 0H0V19" stroke="#82cdf2" opacity=".1" fill="none" />
          </pattern>
          <radialGradient id="glow-v">
            <stop stopColor="#135275" />
            <stop offset="1" stopColor="#061523" />
          </radialGradient>
        </defs>
        <rect width="380" height="482" fill="url(#glow-v)" />
        <rect width="380" height="482" fill="url(#grid-v)" />
        <g stroke="#80d5fa" strokeWidth="1.3" fill="#59bded" fillOpacity=".09" opacity=".68">
          <path d="M158 64 L147 13 176 27 Q190 19 204 27 L233 13 222 64 Q224 76 206 85 L211 98 Q288 86 307 147 L338 296 312 303 269 176 Q243 237 268 308 L284 466 231 468 190 349 149 468 96 466 112 308 Q137 237 111 176 L68 303 42 296 73 147 Q92 86 169 98 L174 85 Q156 75 158 64Z" />
          <path d="M184 104Q122 80 111 173Q113 212 178 180ZM207 104Q263 77 272 171Q273 211 211 182Z" />
          <path d="M96 217 Q157 191 199 220 Q184 261 100 259Z M135 268Q207 249 232 282L224 331Q142 338 135 310Z" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              transform={`translate(0 ${i * 11})`}
              d="M120 132 Q153 106 189 121Q225 106 260 132"
              fill="none"
              strokeWidth="3"
              opacity=".35"
            />
          ))}
          <path
            d="M190 86V340M127 319Q190 379 253 319M134 361L114 460M246 361L266 460"
            strokeWidth="8"
            strokeDasharray="6 2"
            opacity=".28"
            fill="none"
          />
        </g>
        {vessels.map((v, i) => {
          const points = v.points.join(' ');
          const active = legs.some((l) => l.vessel === v);
          return (
            <g
              key={i}
              onClick={() => select(v.id)}
              style={{ cursor: 'pointer' }}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <title>{anatomy[v.id]?.name}</title>
              <polyline
                points={points}
                stroke={active ? '#fff2ac' : colors[v.type]}
                opacity={active ? 0.75 : 0.18}
                strokeWidth="11"
              />
              <polyline points={points} stroke={colors[v.type]} strokeWidth={active ? 6 : 4} />
              <polyline points={points} stroke="white" strokeWidth="1" opacity=".52" />
              <polyline points={points} stroke="transparent" strokeWidth="13" />
            </g>
          );
        })}
        {Object.entries(ports).map(([key, [x, y, title]]) => {
          const tx = x > 190 ? 330 : 50;
          const ty = key === 'brain' ? 45 : key === 'heart' ? 80 : key === 'integumentary' ? 171 : y;
          return (
            <g key={key} onClick={() => select(key)} style={{ cursor: 'pointer' }}>
              <path d={`M${x} ${y}L${tx} ${ty}`} stroke="#bceeff" strokeDasharray="2 3" opacity=".6" />
              <circle cx={x} cy={y} r="5" fill="#f0ffff" stroke="#117c98" strokeWidth="2" />
              <rect
                x={tx - 46}
                y={ty - 16}
                width="92"
                height="32"
                rx="10"
                fill={id === key ? '#ffe299' : '#102f46'}
                stroke="#66aac5"
              />
              <text
                x={tx}
                y={ty + 5}
                fill={id === key ? '#142a3b' : 'white'}
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
              >
                {title}
              </text>
            </g>
          );
        })}
        <g pointerEvents="none" transform={`translate(${bus.x},${bus.y}) rotate(${bus.angle})`}>
          <circle r="17" fill="#ffce44" opacity=".23" />
          <path d="M-10 0L-16 -6V6Z" fill="#ffb132" stroke="#281703" />
          <rect
            x="-11"
            y="-7"
            width="24"
            height="14"
            rx="6"
            fill="#ffbd34"
            stroke="#fff6c8"
            strokeWidth="1.6"
          />
          {[-6, 0, 6].map((x) => (
            <circle key={x} cx={x} r="2.4" fill="#153647" />
          ))}
          <path d="M14 -3L19 0 14 3Z" fill="white" />
        </g>
      </svg>
      <aside>
        <div className="v-key">
          {Object.values(colors).map((c, i) => (
            <span key={c}>
              <b style={{ color: c }}>●</b> {['O₂ rich', 'O₂ poor', 'Portal', 'Plexus'][i]}
            </span>
          ))}
        </div>
        <small>SCHEMATIC · {paused ? 'PAUSED' : ready ? 'SELECT A VESSEL OR ORGAN' : 'IN TRANSIT'}</small>
        <select
          aria-label="Vessel or destination"
          disabled={!ready || paused}
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          <optgroup label="Organs">
            {Object.entries(ports).map(([key, p]) => (
              <option key={key} value={key}>
                {p[2]}
              </option>
            ))}
          </optgroup>
          <optgroup label="Vessels">
            {ids.map((key) => (
              <option key={key} value={key}>
                {anatomy[key]?.name ?? key}
              </option>
            ))}
          </optgroup>
        </select>
        {note && part && <div className="v-note">{part.function}</div>}
        <button
          className="v-action"
          disabled={paused}
          onClick={() => {
            if (!ready) {
              setProgress(1);
              return;
            }
            if (port) {
              useSession.getState().setZone(id);
              return;
            }
            useProgress.getState().markScanned(classmate, id);
            setNote(!note);
          }}
        >
          {!ready ? 'Finish ride' : port ? 'Enter ' + port[2] : note ? 'Close notes' : 'Scan vessel'}
        </button>
        {!ready && <div>{anatomy[bus.id]?.name}</div>}
      </aside>
    </section>
  );
}
