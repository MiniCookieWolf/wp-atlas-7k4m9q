import { assetUrl } from '../../data/loader';
import { useProgress, useSession } from '../../state';
import { Button, Card, Panel, ScreenShell, usePwaInstall } from '../kit';

export function MainMenu() {
  const goTo = useSession((s) => s.goTo);
  const playerName = useSession((s) => s.playerName);
  const introSeen = useProgress((p) => p.introSeen);
  const { canInstall, promptInstall } = usePwaInstall();

  return (
    <ScreenShell showBack={false} center>
      <div style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <span className="wp-pill">3D Anatomical Field Explorer</span>
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--wp-font-display)',
              fontSize: 'clamp(2rem, 6vw, 2.9rem)',
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Wanderpaw <span style={{ color: 'var(--wp-accent-primary)' }}>Omnibus</span>
          </h1>
          <p className="wp-subtitle" style={{ maxWidth: 380 }}>
            Pilot the shrinking explorer submarine-bus and chart living anatomy from oral cavity to capillary bed.
          </p>
        </div>

        <div className="wp-hero-bus">
          <img
            src={assetUrl('ui/loading.webp')}
            alt="The Wanderpaw Omnibus hovering inside its scale ring"
            className="wp-hero-bus__img"
          />
        </div>

        <Panel>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {introSeen && playerName && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'rgba(86, 223, 207, 0.08)',
                  border: '1px solid rgba(86, 223, 207, 0.28)',
                  fontSize: '0.9em',
                }}
              >
                <span style={{ color: 'var(--wp-hud-muted)' }}>Active Pilot</span>
                <strong style={{ color: 'var(--wp-accent-scanner)' }}>{playerName}</strong>
              </div>
            )}

            <Button variant="primary" size="lg" fullWidth onClick={() => goTo('levelSelect')}>
              {introSeen ? 'Board Omnibus' : 'Play'}
            </Button>

            {canInstall && (
              <Button variant="secondary" fullWidth onClick={() => void promptInstall()}>
                Install App (PWA)
              </Button>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <Button variant="secondary" fullWidth onClick={() => goTo('gallery')}>
                Gallery
              </Button>
              <Button variant="secondary" fullWidth onClick={() => goTo('settings')}>
                Settings
              </Button>
              <Button variant="secondary" fullWidth onClick={() => goTo('credits')}>
                Credits
              </Button>
            </div>
          </div>
        </Panel>

        <Card muted>
          <p style={{ margin: 0, fontSize: '0.86em', lineHeight: 1.45, color: 'var(--wp-card-muted)' }}>
            <strong style={{ color: 'var(--wp-card-ink)' }}>OMNI:</strong> “Clinical accuracy, zero gore, and
            questionable vehicular physics. Ready when you are, pilot.”
          </p>
        </Card>
      </div>
    </ScreenShell>
  );
}
