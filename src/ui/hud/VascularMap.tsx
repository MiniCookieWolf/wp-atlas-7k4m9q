import { leftHeartTarget } from '../../game/systems/cardiacRoute';
import { useCallback, useEffect, useState, useRef } from 'react';
import type { AnatomyDatabase } from '../../data/types';
import { useProgress, useSession } from '../../state';
import {
  colors,
  ports,
  nodes,
  route,
  itinerary,
  exitVascularMap,
  network as vessels,
  type Vessel,
  type Leg,
} from './vascularRoutes';
import { autopilotSpeedMultiplier } from '../../game/systems/busScale';
import { getVascularSilhouette } from './vascularSilhouettes';
import './vascular.css';

const ids = [...new Set(vessels.map((v) => v.id))];
const moveTime = (n: number) => Math.min(4500, 650 + n * 350);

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
  const target = useSession((s) => (s.autopilot?.phase === 'flying' ? s.autopilot.target : ''));
  return <VascularTrip key={target} anatomy={anatomy} />;
}
function VascularTrip({ anatomy }: { anatomy: AnatomyDatabase }) {
  const origin = useSession((s) => s.vascularOrigin);
  const paused = useSession((s) => s.paused);
  const ap = useSession((s) => s.autopilot);
  const autoTour = useSession((s) => s.autoTour);
  const classmate = useSession((s) => s.classmateId) ?? 'linda';
  const portEntries=Object.entries(ports).filter(([key])=>classmate!=='maris'||key!=='reproductive_tract');
  const start = origin === 'urinary' ? 'renal_vessels' : nodes[origin] ? origin : 'heart';
  const destination = useCallback((port: string) => port, []);
  const hop = ap?.phase === 'flying' ? ap.zonePath[ap.zonePath.indexOf('bloodstream') + 1] : undefined;
  const next = hop === 'urinary' ? 'renal_vessels' : hop;
  const autoId =
    ap?.phase === 'flying' && ap.destinationZone === 'bloodstream' && ids.includes(ap.target)
      ? ap.target
      : next && ports[next]
        ? next
        : '';
  const initial = autoId || (start === 'leftHeart' ? 'heart' : start);
  const [trip, setTrip] = useState(() => {
    const initialRoute =
      initial === 'heart' && ap?.phase === 'flying' && ap.target !== 'heart'
        ? route(start, leftHeartTarget(ap.target) ? 'leftHeart' : 'heart')
        : itinerary(start, initial);
    return { from: start, id: initial, legs: initialRoute };
  });
  const [progress, setProgress] = useState(trip.legs.length ? 0 : 1);
  const [note, setNote] = useState(false);
  const elapsed = useRef(0);
  const { from, id, legs } = trip;
  const last = legs.at(-1);
  const at = last ? (last.reverse ? last.vessel.from : last.vessel.to) : from;
  const ready = progress >= 1;
  const bus = location(from, legs, progress);
  const detail = vessels.find((v) => v.id === id)?.note;
  const part = detail ? undefined : anatomy[id];
  const [zoom, setZoom] = useState(1);
  const [centre, setCentre] = useState([190, 241]);
  const [overlay, setOverlay] = useState(true);
  const body = getVascularSilhouette(classmate);
  const touch = useRef(new Map<number, [number, number]>());
  const moved = useRef(false);
  const focus = zoom > 1 && !ready ? [bus.x, bus.y] : centre;
  const cx = Math.min(380 - 190 / zoom, Math.max(190 / zoom, focus[0]!));
  const cy = Math.min(482 - 241 / zoom, Math.max(241 / zoom, focus[1]!));
  const changeZoom = (v: number) => setZoom(Math.max(1, Math.min(6, v)));
  const label = (key: string) => anatomy[key]?.name ?? key.replaceAll('_', ' ');
  const port = classmate==='maris' && id==='reproductive_tract'?undefined:ports[id];
  const select = (target: string, exact?: Vessel) => {
    if (!ready || paused) return;
    useSession.getState().cancelAutopilot();
    setNote(false);
    const path = itinerary(at, target, exact);
    elapsed.current = 0;
    setProgress(path.length ? 0 : 1);
    setTrip({ from: at, id: target, legs: path });
  };
  useEffect(() => {
    if (ready || paused) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      const s = useSession.getState();
      const mult = s.autopilot?.phase === 'flying' ? autopilotSpeedMultiplier(s.speed, s.input.boost) : 1;
      elapsed.current += Math.max(0, Math.min(now - previous, 100)) * mult;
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
    if (next === id && ports[id]) exitVascularMap(destination(id), at, s.setZone);
    else s.reportAutopilot({ ...ap, phase: 'arrived', reason: part ? 'scan-ready' : undefined });
  }, [ready, paused, ap, next, id, part, at, destination]);

  return (
    <section className="vascular" aria-label="Bloodstream navigation">
      <header>
        <div>
          <small>OMNI / CIRCULATION</small>
          <h2>Vascular X-ray</h2>
        </div>
        {autoTour?.active && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.82em', opacity: 0.9 }}>
              Auto-Tour {autoTour.currentIndex + 1}/{autoTour.stops.length} · {autoTour.currentLabel}
            </span>
            <button type="button" onClick={() => useSession.getState().skipAutoTourStop()}>
              Skip
            </button>
            <button type="button" onClick={() => useSession.getState().stopAutoTour()}>
              Stop Tour
            </button>
          </div>
        )}
        <button onClick={() => useSession.getState().setPaused(!paused)}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button onClick={() => useSession.getState().goTo('menu')}>Menu</button>
      </header>
      <svg
        viewBox={[cx - 190 / zoom, cy - 241 / zoom, 380 / zoom, 482 / zoom].join(' ')}
        style={{ touchAction: 'none' }}
        onWheel={(e) => changeZoom(zoom * Math.exp(-e.deltaY * 0.002))}
        onPointerDown={(e) => {
          if (!touch.current.size) moved.current = false;
          touch.current.set(e.pointerId, [e.clientX, e.clientY]);
        }}
        onPointerMove={(e) => {
          const pts = touch.current,
            prev = pts.get(e.pointerId);
          if (!prev) return;
          const dx = e.clientX - prev[0],
            dy = e.clientY - prev[1];
          if (!moved.current && Math.hypot(dx, dy) < 4) return;
          moved.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const other = [...pts].find(([key]) => key !== e.pointerId)?.[1];
          if (other) {
            const dist = (x: number, y: number) => Math.max(1, Math.hypot(x - other[0], y - other[1]));
            changeZoom((zoom * dist(e.clientX, e.clientY)) / dist(...prev));
          } else {
            const scale = 1 / (e.currentTarget.getScreenCTM()?.a ?? 1);
            setCentre([cx - dx * scale, cy - dy * scale]);
          }
          pts.set(e.pointerId, [e.clientX, e.clientY]);
        }}
        onPointerUp={(e) => touch.current.delete(e.pointerId)}
        onPointerCancel={(e) => touch.current.delete(e.pointerId)}
        onClickCapture={(e) => {
          if (moved.current) {
            e.stopPropagation();
            moved.current = false;
          }
        }}
        aria-label="Schematic vascular network with Omnibus position"
      >
        <defs>
          <marker
            id="flowArrow"
            markerUnits="userSpaceOnUse"
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <path fill="#d9f8ff" d="M0 0L4 2L0 4Z" />
          </marker>
          <pattern id="grid-v" width="19" height="19" patternUnits="userSpaceOnUse">
            <path d="M19 0H0V19" stroke={body.theme.gridStroke} opacity=".1" fill="none" />
          </pattern>
          <radialGradient id="glow-v">
            <stop stopColor={body.theme.glowStart} />
            <stop offset="1" stopColor={body.theme.glowEnd} />
          </radialGradient>
        </defs>
        <rect width="380" height="482" fill="url(#glow-v)" />
        <rect width="380" height="482" fill="url(#grid-v)" />
        <g stroke={body.theme.stroke} strokeWidth="1.3" fill={body.theme.fill} fillOpacity=".09" opacity=".7">
          <path d={body.outline} data-silhouette={body.id} />
          {body.accents && <path d={body.accents} fill="none" strokeWidth="1.15" opacity=".55" />}
          {overlay && (
            <g fillOpacity=".22">
              {body.xray.organs.map((d, i) => (
                <path key={i} d={d} />
              ))}
              {body.xray.skull && (
                <path d={body.xray.skull} fillOpacity=".14" strokeWidth="1.25" opacity=".62" />
              )}
              <path d={body.xray.bones} strokeWidth="5" opacity=".36" fill="none" strokeLinecap="round" />
              {body.xray.tailBones && (
                <path
                  d={body.xray.tailBones}
                  strokeWidth="3.2"
                  strokeDasharray="4 4"
                  opacity=".44"
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              {body.xray.ribs.map((d, i) => (
                <path key={i} d={d} fill="none" opacity=".5" />
              ))}
            </g>
          )}
        </g>
        {vessels.map((v, i) => {
          const points = v.points.join(' ');
          const active = legs.some((l) => l.vessel === v);
          return (
            <g
              key={i}
              onClick={() => select(v.id, v)}
              style={{ cursor: 'pointer' }}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <title>{label(v.id)}</title>
              <polyline
                points={points}
                stroke={active ? '#fff2ac' : colors[v.type]}
                opacity={active ? 0.75 : 0.18}
                strokeWidth={active ? 4 : 2.6}
              />
              <polyline
                points={points}
                stroke={active ? '#ffd34a' : colors[v.type]}
                strokeWidth={active ? 2.2 : 1.6}
              />
              <polyline points={points} stroke="none" markerEnd="url(#flowArrow)" opacity=".75" />
              <polyline points={points} stroke="transparent" strokeWidth="4" />
            </g>
          );
        })}
        {portEntries.map(([key, [x, y, title]]) => {
          const tx = x > 190 ? 330 : 50;
          const ty = [42, 116, 112, 162, 206, 252, 218, 300, 333][Object.keys(ports).indexOf(key)]!;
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
        <g
          pointerEvents="none"
          transform={`translate(${bus.x},${bus.y}) rotate(${bus.angle}) scale(${0.85 / Math.sqrt(zoom)})`}
        >
          <circle r="17" fill="#ffce44" opacity=".23" />
          <path d="M-10 0L-16 -6V6Z" fill="#ffb132" stroke="#281703" />
          <rect
            x="-11"
            y="-7"
            width="24"
            height="14"
            rx="6"
            fill="#5ce8f7"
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
        <div style={{ display: 'flex', gap: 5, justifyContent: 'center' }}>
          <button aria-label="Zoom out" onClick={() => changeZoom(zoom / 1.5)}>
            −
          </button>
          <button
            onClick={() => {
              changeZoom(1);
              setCentre([190, 241]);
            }}
          >
            Fit
          </button>
          <button aria-label="Zoom in" onClick={() => changeZoom(zoom * 1.5)}>
            +
          </button>
          <button onClick={() => setCentre([bus.x, bus.y])}>Bus</button>
          <button aria-pressed={overlay} onClick={() => setOverlay(!overlay)}>
            X-ray
          </button>
        </div>
        <div className="v-key">
          {Object.values(colors).map((c, i) => (
            <span key={c}>
              <b style={{ color: c }}>●</b> {['O₂ rich', 'O₂ poor', 'Portal', 'Plexus'][i]}
            </span>
          ))}
        </div>
        <small>
          ARROWS SHOW FLOW · {paused ? 'PAUSED' : ready ? 'SELECT A VESSEL OR ORGAN' : 'IN TRANSIT'}
        </small>
        <select
          aria-label="Vessel or destination"
          disabled={!ready || paused}
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          <optgroup label="Organs">
            {portEntries.map(([key, p]) => (
              <option key={key} value={key}>
                {p[2]}
              </option>
            ))}
          </optgroup>
          <optgroup label="Vessels">
            {ids.map((key) => (
              <option key={key} value={key}>
                {label(key)}
              </option>
            ))}
          </optgroup>
        </select>
        {note && (part || detail) && <div className="v-note">{detail ?? part?.function}</div>}
        <button
          className="v-action"
          disabled={paused}
          onClick={() => {
            if (!ready) {
              setProgress(1);
              return;
            }
            if (port) {
              exitVascularMap(destination(id), at, useSession.getState().setZone);
              return;
            }
            if (part) useProgress.getState().markScanned(classmate, id);
            setNote(!note);
          }}
        >
          {!ready ? 'Finish ride' : port ? 'Enter ' + port[2] : note ? 'Close notes' : 'Scan vessel'}
        </button>
        {!ready && <div>{label(bus.id)}</div>}
      </aside>
    </section>
  );
}
