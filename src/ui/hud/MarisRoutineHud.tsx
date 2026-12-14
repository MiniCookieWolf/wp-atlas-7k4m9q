import { useStore } from 'zustand';
import {
  WALK_TO_SEA_HOUR,
  marisRoutineStore,
  sampleMarisRoutine,
  type MarisRoutinePhase,
} from '../../game/systems/marisRoutine';
import { useSession } from '../../state';

const PHASE_BTNS: { id: MarisRoutinePhase; icon: string; label: string }[] = [
  { id: 'beach_relax', icon: '☀', label: 'Beach' },
  { id: 'ocean_hunt', icon: '🌊', label: 'Hunt' },
  { id: 'beach_sleep', icon: '🌙', label: 'Sleep' },
];

export function MarisRoutineHud() {
  const classmateId = useSession((s) => s.classmateId);
  const scenarioId = useSession((s) => s.scenarioId);
  const zoneId = useSession((s) => s.zoneId);
  const autoHudBusy = useSession((s) => s.autopilot?.phase === 'flying' || Boolean(s.autoTour?.active));
  const hour = useStore(marisRoutineStore, (s) => s.hour);
  const paused = useStore(marisRoutineStore, (s) => s.paused);
  const setPhase = useStore(marisRoutineStore, (s) => s.setPhase);
  const setHour = useStore(marisRoutineStore, (s) => s.setHour);
  const togglePaused = useStore(marisRoutineStore, (s) => s.togglePaused);

  if (classmateId !== 'maris' || scenarioId !== 'whole_day' || zoneId !== 'exterior') return null;

  const sample = sampleMarisRoutine(hour);
  const phaseBadge = sample.walking
    ? '🚶'
    : sample.phase === 'beach_relax'
      ? '☀'
      : sample.phase === 'ocean_hunt'
        ? '🌊'
        : '🌙';

  return (
    <div
      className="wp-hud-clean-hide"
      aria-label="Whole Day with Maris routine controls"
      style={{
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        top: autoHudBusy ? 'calc(env(safe-area-inset-top, 0px) + 136px)' : 'calc(env(safe-area-inset-top, 0px) + 3.4rem)',
        zIndex: 12,
        pointerEvents: 'auto',
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 6,
        padding: '6px 10px',
        borderRadius: 16,
        background: 'rgba(13, 30, 48, 0.88)',
        border: '1px solid rgba(108, 224, 234, 0.42)',
        color: '#f2fafd',
        fontSize: 'clamp(11px, 1.35vw, 13px)',
        backdropFilter: 'blur(8px)',
        maxWidth: '94vw',
      }}
    >
      <span className="wp-tabular" style={{ fontWeight: 700, color: '#7ce8f0' }}>
        {phaseBadge} {sample.clockLabel}
      </span>
      <span style={{ opacity: 0.9, whiteSpace: 'nowrap' }}>{sample.label}</span>
      <span className="wp-tabular" style={{ opacity: 0.78, whiteSpace: 'nowrap' }}>
        · ♥ {sample.heartRateBpm} BPM · {sample.breathsPerMinute}/min
      </span>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {PHASE_BTNS.map((btn) => {
          const active = !sample.walking && sample.phase === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              aria-pressed={active}
              onClick={() => setPhase(btn.id)}
              style={{
                borderRadius: 10,
                padding: '3px 8px',
                border: active ? '1px solid #6ce0ea' : '1px solid rgba(255,255,255,0.2)',
                background: active ? 'rgba(56, 184, 204, 0.35)' : 'rgba(255,255,255,0.08)',
                color: '#fff',
                fontSize: 'inherit',
                cursor: 'pointer',
              }}
            >
              {btn.icon} {btn.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={sample.walking}
          onClick={() => setHour(WALK_TO_SEA_HOUR)}
          style={{
            borderRadius: 10,
            padding: '3px 8px',
            border: sample.walking ? '1px solid #6ce0ea' : '1px solid rgba(255,255,255,0.2)',
            background: sample.walking ? 'rgba(56, 184, 204, 0.35)' : 'rgba(255,255,255,0.08)',
            color: '#fff',
            fontSize: 'inherit',
            cursor: 'pointer',
          }}
        >
          🚶 Walk
        </button>
        <button
          type="button"
          aria-label={paused ? 'Resume day cycle' : 'Pause day cycle'}
          onClick={togglePaused}
          style={{
            borderRadius: 10,
            padding: '3px 7px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.08)',
            color: '#fff',
            fontSize: 'inherit',
            cursor: 'pointer',
          }}
        >
          {paused ? '▶' : '⏸'}
        </button>
      </div>
    </div>
  );
}
