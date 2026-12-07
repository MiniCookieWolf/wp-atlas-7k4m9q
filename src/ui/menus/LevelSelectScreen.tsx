import { useEffect, useState } from 'react';
import { assetUrl, loadClassmateList } from '../../data/loader';
import type { ClassmateListEntry } from '../../data/types';
import { useProgress, useSession } from '../../state';
import { Button, Card, LoadingSplash, Panel, ScreenShell } from '../kit';

const FALLBACK_LIST: ClassmateListEntry[] = [
  { id: 'linda', displayName: 'Linda', species: 'Red Fox (Vulpes vulpes)', locked: false },
];

export function LevelSelectScreen() {
  const selectClassmate = useSession((s) => s.selectClassmate);
  const goTo = useSession((s) => s.goTo);
  const completion = useProgress((p) => p.completion);
  const scanned = useProgress((p) => p.scanned);

  const [classmates, setClassmates] = useState<ClassmateListEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadClassmateList()
      .then((data) => {
        if (active) setClassmates(data.classmates);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load classmate roster');
          setClassmates(FALLBACK_LIST);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ScreenShell title="Select Classmate" subtitle="Choose a volunteer for your anatomical field tour">
      {error && (
        <Panel>
          <span style={{ color: 'var(--wp-accent-primary)' }}>Using fallback roster ({error})</span>
        </Panel>
      )}

      {classmates === null ? (
        <LoadingSplash message="Loading classmate roster…" />
      ) : (
        <div className="wp-grid">
          {classmates.map((c) => {
            const pct = Math.round(completion(c.id) * 100);
            const count = (scanned[c.id] ?? []).length;

            if (c.locked) {
              return (
                <Panel key={c.id} className="wp-card--locked">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, opacity: 0.72 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontFamily: 'var(--wp-font-display)', fontSize: '1.1em' }}>
                        {c.displayName}
                      </strong>
                      <span className="wp-pill">Locked</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9em', color: 'var(--wp-hud-muted)' }}>{c.species}</p>
                    <Button variant="ghost" disabled fullWidth>
                      Coming Soon
                    </Button>
                  </div>
                </Panel>
              );
            }

            return (
              <Card key={c.id}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {c.cardImage && (
                    <img
                      src={assetUrl(c.cardImage)}
                      alt={`${c.displayName} portrait`}
                      style={{
                        width: '100%',
                        aspectRatio: '4 / 3',
                        objectFit: 'cover',
                        borderRadius: 12,
                        border: '1px solid rgba(196, 131, 62, 0.35)',
                        display: 'block',
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.35em' }}>
                        {c.displayName}
                      </h2>
                      <p style={{ margin: '2px 0 0', color: 'var(--wp-card-muted)', fontSize: '0.9em' }}>
                        {c.species}
                      </p>
                    </div>
                    <span className="wp-pill wp-pill--linda">Unlocked</span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.88em',
                      color: 'var(--wp-card-muted)',
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'var(--wp-card-surface-alt)',
                    }}
                  >
                    <span>Journal: {count} scanned</span>
                    <strong className="wp-tabular" style={{ color: 'var(--wp-card-ink)' }}>
                      {pct}% complete
                    </strong>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => {
                      selectClassmate(c.id);
                      goTo('scenarioSelect');
                    }}
                  >
                    Explore {c.displayName}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </ScreenShell>
  );
}
