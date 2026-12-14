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
  const uiHidden = useSession((s) => s.uiHidden);
  const photoMode = useSession((s) => s.photoMode);
  const autoHudBusy = useSession((s) => s.autopilot?.phase === 'flying' || Boolean(s.autoTour?.active));
  const hour = useStore(marisRoutineStore, (s) => s.hour);
  const paused = useStore(marisRoutineStore, (s) => s.paused);
  const setPhase = useStore(marisRoutineStore, (s) => s.setPhase);
  const setHour = useStore(marisRoutineStore, (s) => s.setHour);
  const togglePaused = useStore(marisRoutineStore, (s) => s.togglePaused);

  if (uiHidden || photoMode || classmateId !== 'maris' || scenarioId !== 'whole_day' || zoneId !== 'exterior') return null;

  const sample = sampleMarisRoutine(hour);
  const tooltip = `${sample.label} · ${sample.heartRateBpm} BPM · ${sample.breathsPerMinute}/min`;

  return (
    <div
      className={`wp-hud-clean-hide wp-maris-routine${autoHudBusy ? ' wp-maris-routine--shifted' : ''}`}
      aria-label="Whole Day with Maris routine controls"
      title={tooltip}
    >
      <span className="wp-maris-routine__vitals wp-tabular">
        <span className="wp-maris-routine__time">{sample.clockLabel}</span>
        <span>♥{sample.heartRateBpm}</span>
      </span>
      <div className="wp-maris-routine__actions">
        {PHASE_BTNS.map((btn) => {
          const active = !sample.walking && sample.phase === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              className={`wp-maris-routine__btn${active ? ' wp-maris-routine__btn--active' : ''}`}
              aria-label={btn.label}
              aria-pressed={active}
              title={btn.label}
              onClick={() => setPhase(btn.id)}
            >
              {btn.icon}
            </button>
          );
        })}
        <button
          type="button"
          className={`wp-maris-routine__btn${sample.walking ? ' wp-maris-routine__btn--active' : ''}`}
          aria-label="Walk"
          aria-pressed={sample.walking}
          title="Walk"
          onClick={() => setHour(WALK_TO_SEA_HOUR)}
        >
          🚶
        </button>
        <button
          type="button"
          className="wp-maris-routine__btn"
          aria-label={paused ? 'Resume day cycle' : 'Pause day cycle'}
          title={paused ? 'Resume day cycle' : 'Pause day cycle'}
          onClick={togglePaused}
        >
          {paused ? '▶' : '⏸'}
        </button>
      </div>
    </div>
  );
}
