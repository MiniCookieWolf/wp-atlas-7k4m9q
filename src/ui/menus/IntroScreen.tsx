import { useState, type FormEvent } from 'react';
import { useProgress, useSession } from '../../state';
import { Button, Card, Panel, ScreenShell } from '../kit';

const STEPS = ['Callsign', 'Meet OMNI', 'Flight Controls'] as const;

export function IntroScreen() {
  const playerName = useSession((s) => s.playerName);
  const setPlayerName = useSession((s) => s.setPlayerName);
  const goTo = useSession((s) => s.goTo);
  const setIntroSeen = useProgress((p) => p.setIntroSeen);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(playerName);

  const finishIntro = (finalName: string) => {
    setPlayerName(finalName.trim() || 'Pilot');
    setIntroSeen(true);
    goTo('levelSelect');
  };

  const handleNameSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPlayerName(name.trim() || 'Pilot');
    setStep(1);
  };

  const displayName = name.trim() || 'Pilot';

  return (
    <ScreenShell
      title="Pre-Flight Briefing"
      subtitle={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`}
      rightAction={
        <Button variant="ghost" onClick={() => finishIntro(name)}>
          Skip
        </Button>
      }
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 4 }}>
        <div className="wp-step-dots" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((label, idx) => (
            <span key={label} className={`wp-step-dot${idx === step ? ' wp-step-dot--active' : ''}`} />
          ))}
        </div>
      </div>

      {step === 0 && (
        <>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <span className="wp-pill wp-pill--card">OMNI · Ship AI</span>
              <span style={{ fontSize: '0.82em', color: 'var(--wp-card-muted)' }}>Hull Ready · Scale 1:1</span>
            </div>
            <p style={{ margin: 0, lineHeight: 1.55 }}>
              “Good afternoon, pilot. Your navy flight jacket looks appropriately heroic, and our soft hover-bumpers
              are freshly calibrated so we will not bruise anyone&apos;s mucosa today. Please state your callsign for
              the Field Journal.”
            </p>
          </Card>

          <Panel>
            <form onSubmit={handleNameSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, textAlign: 'left' }}>
                <span style={{ fontWeight: 700 }}>Pilot Name (Wolf Student)</span>
                <input
                  className="wp-input"
                  value={name}
                  maxLength={24}
                  placeholder="Enter your name (e.g. Ash, Scout, Pilot)"
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <Button type="submit" variant="primary" size="lg" fullWidth>
                Register Callsign →
              </Button>
            </form>
          </Panel>
        </>
      )}

      {step === 1 && (
        <>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <span className="wp-pill wp-pill--card">OMNI · Vessel Overview</span>
              <span style={{ fontSize: '0.82em', color: 'var(--wp-card-muted)' }}>Pilot: {displayName}</span>
            </div>
            <p style={{ margin: 0, lineHeight: 1.55 }}>
              “Welcome aboard the Wanderpaw Omnibus, {displayName}. We shrink cleanly from 25 centimeters down to half a
              millimeter—small enough to cruise capillaries without upsetting a single erythrocyte. Our first volunteer
              today is Linda, a remarkably patient red fox.”
            </p>
          </Card>

          <Panel>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.06)' }}>
                <strong style={{ color: 'var(--wp-accent-primary)' }}>Submarine-Bus Hull</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.88em', color: 'var(--wp-hud-muted)', lineHeight: 1.45 }}>
                  Soft rubberized bumpers deflect gently off biological walls so you never clip through tissue.
                </p>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.06)' }}>
                <strong style={{ color: 'var(--wp-accent-scanner)' }}>Field Journal &amp; TA2/NAV</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.88em', color: 'var(--wp-hud-muted)', lineHeight: 1.45 }}>
                  Every scan logs clinical function, comparative fox vs. human notes, and system completion %.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setStep(0)}>
                ← Back
              </Button>
              <Button variant="primary" size="lg" onClick={() => setStep(2)}>
                Flight Tutorial →
              </Button>
            </div>
          </Panel>
        </>
      )}

      {step === 2 && (
        <>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <span className="wp-pill wp-pill--card">OMNI · Quick Controls</span>
              <span style={{ fontSize: '0.82em', color: 'var(--wp-card-muted)' }}>Ready for Launch</span>
            </div>
            <p style={{ margin: 0, lineHeight: 1.55 }}>
              “Three controls matter most: steer with your left thumb, look around by dragging the right side of the
              screen, and shrink before entering narrow anatomical portals. Tap Scan—or tap any landmark directly—when
              you want my clinical notes.”
            </p>
          </Card>

          <Panel>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.06)' }}>
                <strong style={{ color: 'var(--wp-hud-ink)' }}>1. Fly &amp; Look</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86em', color: 'var(--wp-hud-muted)' }}>
                  Touch: left joystick + drag right canvas + ▲/▼ altitude. Desktop: WASD, Q/E, Shift boost, mouse drag.
                </p>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.06)' }}>
                <strong style={{ color: 'var(--wp-accent-scanner)' }}>2. Shrink &amp; Enter</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86em', color: 'var(--wp-hud-muted)' }}>
                  Slide Size down from 25 cm to 0.5 mm (`[` / `]` on keyboard) to enter mouth, nostrils, and vessels.
                </p>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.06)' }}>
                <strong style={{ color: 'var(--wp-accent-primary)' }}>3. Scan &amp; Navigate</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.86em', color: 'var(--wp-hud-muted)' }}>
                  Press SCAN (or `F`) or tap a mesh. Open Map, X-Ray, or Journal anytime from the top bar.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setStep(1)}>
                ← Back
              </Button>
              <Button variant="primary" size="lg" onClick={() => finishIntro(name)}>
                Board the Omnibus →
              </Button>
            </div>
          </Panel>
        </>
      )}
    </ScreenShell>
  );
}
