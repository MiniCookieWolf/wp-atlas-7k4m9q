import { BODY_SYSTEMS, type BodySystem } from '../../data/types';
import { useProgress, useSession } from '../../state';
import { Button, getSystemColor, SYSTEM_META, Toggle, useColorBlindSafe } from '../kit';

export function SystemLegendBadge() {
  const activeSystem = useSession((s) => s.activeSystem);
  const setActiveSystem = useSession((s) => s.setActiveSystem);
  const [cbSafe] = useColorBlindSafe();

  if (!activeSystem || !(activeSystem in SYSTEM_META)) return null;
  const sys = activeSystem as BodySystem;
  const meta = SYSTEM_META[sys];
  const color = getSystemColor(sys, cbSafe);

  return (
    <div className="wp-xray-legend wp-hud-interactive" role="status" aria-label={`X-Ray overlay: ${meta.label}`}>
      <span
        style={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: color,
          border: '1.5px solid #fff7e8',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.68em',
          color: '#182130',
        }}
      >
        {meta.symbol}
      </span>
      <span>X-Ray: {meta.label}</span>
      <button
        type="button"
        aria-label="Turn off X-Ray overlay"
        onClick={() => setActiveSystem(null)}
        style={{
          border: 'none',
          background: 'rgba(255,255,255,0.14)',
          color: 'var(--wp-hud-ink)',
          borderRadius: 999,
          minWidth: 28,
          minHeight: 28,
          cursor: 'pointer',
          fontWeight: 700,
        }}
      >
        ✕
      </button>
    </div>
  );
}

export function SystemOverlayPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const activeSystem = useSession((s) => s.activeSystem);
  const setActiveSystem = useSession((s) => s.setActiveSystem);
  const completion = useProgress((p) => p.completion);
  const [cbSafe, setCbSafe] = useColorBlindSafe();

  if (!open) return null;

  const choose = (sys: BodySystem | null) => {
    setActiveSystem(sys);
    onClose();
  };

  return (
    <div
      className="wp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="System X-Ray Overlay"
      onClick={onClose}
    >
      <div className="wp-card wp-modal wp-modal--wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.25em' }}>
              Body System X-Ray &amp; Legend
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.86em', color: 'var(--wp-card-muted)' }}>
              Isolate one anatomical system in the 3D view or switch to color-blind-safe badges.
            </p>
          </div>
          <Button variant="onCard" ariaLabel="Close X-Ray overlay" onClick={onClose}>
            ✕
          </Button>
        </div>

        <div className="wp-modal-scroll" style={{ flex: 1 }}>
          <div style={{ marginBottom: 12 }}>
            <Button
              variant={activeSystem === null ? 'primary' : 'onCard'}
              fullWidth
              onClick={() => choose(null)}
            >
              Normal View (X-Ray Off)
            </Button>
          </div>

          <div className="wp-grid">
            {BODY_SYSTEMS.map((sys) => {
              const meta = SYSTEM_META[sys];
              const color = getSystemColor(sys, cbSafe);
              const pct = Math.round(completion(classmateId, sys) * 100);
              const selected = activeSystem === sys;

              return (
                <button
                  key={sys}
                  type="button"
                  onClick={() => choose(selected ? null : sys)}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 12,
                    minHeight: 56,
                    cursor: 'pointer',
                    border: selected ? '2px solid var(--wp-accent-primary-ink)' : '1.5px solid rgba(196,131,62,0.35)',
                    background: selected ? color : '#fffdf8',
                    color: '#182130',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: color,
                        border: '1.5px solid rgba(24,33,48,0.35)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {meta.symbol}
                    </span>
                    <div>
                      <div style={{ fontFamily: 'var(--wp-font-display)', fontWeight: 700 }}>{meta.label}</div>
                      <div style={{ fontSize: '0.78em', opacity: 0.78 }} className="wp-tabular">
                        {pct}% catalogued
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.8em', fontWeight: 700 }}>{selected ? 'Active' : 'View'}</span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 14,
              padding: '4px 12px',
              borderRadius: 12,
              background: 'var(--wp-bg-deep)',
              color: 'var(--wp-hud-ink)',
            }}
          >
            <Toggle
              label="Color-Blind-Safe Palette"
              hint="High-contrast system hues paired with distinct symbols"
              checked={cbSafe}
              onChange={setCbSafe}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
