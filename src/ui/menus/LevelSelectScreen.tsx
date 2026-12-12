import { lazy, Suspense, useEffect, useState } from 'react';
import { assetUrl, loadClassmate, loadClassmateList } from '../../data/loader';
import type { BodySystem, ClassmateListEntry } from '../../data/types';
import { useProgress, useSession, useSettings } from '../../state';
import { Button, Card, LoadingSplash, Panel, ScreenShell } from '../kit';

const FALLBACK_LIST: ClassmateListEntry[] = [
  { id: 'linda', displayName: 'Linda', species: 'Red Fox (Vulpes vulpes)', locked: false },
];

const Preview = lazy(() => import('../../game/scenes/VixenPreview'));
const poses = { alley: 'Alley', bar: 'Beer', nap_bench: 'Nap', clinic: 'Clinic' };

export function LevelSelectScreen() {
  const selectClassmate = useSession((s) => s.selectClassmate);
  const goTo = useSession((s) => s.goTo);
  const completion = useProgress((p) => p.completion);
  const scanned = useProgress((p) => p.scanned);
  const registerParts = useProgress((p) => p.registerParts);
  const debugUnlockAll = useSettings((s) => s.debugUnlockAll);

  const [portrait,setPortrait] = useState(true);
  const [pose, setPose] = useState<keyof typeof poses | null>(null);
  const [classmates, setClassmates] = useState<ClassmateListEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadClassmateList()
      .then((data) => {
        if (!active) return;
        setClassmates(data.classmates);
        const currentIndex = useProgress.getState().partIndex;
        for (const entry of data.classmates) {
          if (!entry.locked && !currentIndex[entry.id]) {
            loadClassmate(entry.id)
              .then((loaded) => {
                if (!active) return;
                const parts: Record<string, BodySystem> = {};
                for (const [id, item] of Object.entries(loaded.anatomy)) parts[id] = item.system;
                registerParts(entry.id, parts);
              })
              .catch(() => {});
          }
        }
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
  }, [registerParts]);

  if (pose)
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: '#26354b',
          padding: 'var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 8 }}>
          <Button variant="secondary" onClick={() => setPortrait(!portrait)}>
            {portrait ? 'Full body' : 'Portrait'}
          </Button>
          <Button onClick={() => setPose(null)}>Back to roster</Button>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <Suspense fallback={<LoadingSplash message="Loading Vixen…" />}>
            <Preview pose={pose} portrait={portrait} />
          </Suspense>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 5, padding: 6 }}>
          {(Object.keys(poses) as (keyof typeof poses)[]).map((k) => (
            <Button key={k} variant={pose === k ? 'primary' : 'secondary'} onClick={() => setPose(k)}>
              {poses[k]}
            </Button>
          ))}
        </div>
      </div>
    );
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
              const req = c.unlockAfter;
              const reqPct = req ? Math.round(completion(req.classmateId) * 100) : 0;
              const unlockedSlot = req ? reqPct >= req.percent || debugUnlockAll : false;
              return (
                <Panel key={c.id} className="wp-card--locked">
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      opacity: unlockedSlot ? 0.95 : 0.78,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontFamily: 'var(--wp-font-display)', fontSize: '1.1em' }}>
                        {c.displayName}
                      </strong>
                      <span className={`wp-pill ${unlockedSlot ? 'wp-pill--linda' : ''}`}>
                        {unlockedSlot ? 'Unlocked ✓' : req ? `🔒 ${reqPct}% / ${req.percent}%` : 'Locked'}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9em', color: 'var(--wp-hud-muted)' }}>{c.species}</p>
                    {req && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div
                          style={{
                            height: 6,
                            borderRadius: 999,
                            background: 'rgba(255,255,255,0.12)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.min(100, (reqPct / req.percent) * 100)}%`,
                              height: '100%',
                              background: unlockedSlot ? '#2fb380' : 'var(--wp-accent-primary)',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: '0.8em', color: 'var(--wp-hud-muted)' }}>
                          {unlockedSlot
                            ? '50% discovery milestone reached — classmate slot unlocked!'
                            : `Scan ${req.percent}% of ${req.classmateId}'s anatomy (${reqPct}% / ${req.percent}%)`}
                        </span>
                      </div>
                    )}
                    {c.displayName === 'Vixen' ? (
                      <Button variant="secondary" fullWidth onClick={() => setPose('alley')}>
                        Preview Vixen in 3D
                      </Button>
                    ) : (
                      <Button variant="ghost" disabled fullWidth>
                        {unlockedSlot ? 'Unlocked (3D Model Pending Roster Pick)' : 'Locked'}
                      </Button>
                    )}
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
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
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
