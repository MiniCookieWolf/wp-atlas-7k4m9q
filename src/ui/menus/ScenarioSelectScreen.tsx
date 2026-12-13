import { useEffect, useState } from 'react';
import { assetUrl, loadClassmate } from '../../data/loader';
import { discoveryPercent } from './vixenAccess';
import type { ClassmateConfig, ScenarioConfig } from '../../data/types';
import { useProgress, useSession, useSettings } from '../../state';
import { Button, Card, LoadingSplash, ScreenShell } from '../kit';

const FALLBACK_SCENARIOS: ScenarioConfig[] = [
  {
    id: 'cafeteria',
    title: 'Cafeteria',
    description: 'Active mastication and swallowing.',
    heartRateBpm: 76,
    breathsPerMinute: 15,
  },
  {
    id: 'couch',
    title: 'Couch',
    description: 'Resting baseline cardiac and respiratory rhythms.',
    heartRateBpm: 68,
    breathsPerMinute: 13,
  },
  {
    id: 'sleeping',
    title: 'Bedroom',
    description: 'Asleep with slowed parasympathetic rhythms.',
    heartRateBpm: 54,
    breathsPerMinute: 10,
  },
];

export function ScenarioSelectScreen() {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const selectScenario = useSession((s) => s.selectScenario);
  const goTo = useSession((s) => s.goTo);
  const discoveryPct = useProgress((p) => discoveryPercent(p.completion(classmateId)));
  const debugUnlockAll = useSettings((s) => s.debugUnlockAll);

  const [config, setConfig] = useState<ClassmateConfig | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioConfig[] | null>(null);

  useEffect(() => {
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (!active) return;
        setConfig(loaded.config);
        setScenarios(loaded.config.scenarios);
      })
      .catch(() => {
        if (!active) return;
        setScenarios(classmateId==='linda'?FALLBACK_SCENARIOS:[]);
      });
    return () => {
      active = false;
    };
  }, [classmateId]);

  const displayName = config?.displayName ?? classmateId.charAt(0).toUpperCase() + classmateId.slice(1);


  return (
    <ScreenShell
      title={`${displayName} · Scenarios`}
      subtitle={config?.personality ?? 'Select a physiological state to begin exploration'}
    >
      {scenarios === null ? (
        <LoadingSplash message="Loading physiological scenarios…" />
      ) : !scenarios.length ? (
        <p role="alert">Could not load {displayName}’s scenarios. Return to the roster and retry.</p>
      ) : (
        <div className="wp-grid">
          {scenarios.map((sc) => {
            const reqPct = sc.unlockAtPercent;
            const locked = reqPct !== undefined && discoveryPct < reqPct && !debugUnlockAll;
            return (
              <Card key={sc.id}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                  {sc.cardImage && (
                    <img
                      src={assetUrl(sc.cardImage)}
                      alt={`${sc.title} scene`}
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        objectFit: 'cover',
                        borderRadius: 10,
                        border: '1px solid rgba(196, 131, 62, 0.3)',
                        display: 'block',
                        filter: locked ? 'grayscale(0.55) brightness(0.75)' : undefined,
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.25em' }}>{sc.title}</h2>
                    <span className={`wp-pill ${locked ? '' : 'wp-pill--card'}`}>
                      {locked ? `🔒 ${discoveryPct}% / ${reqPct}%` : sc.id}
                    </span>
                  </div>

                  {sc.description && (
                    <p style={{ margin: 0, color: 'var(--wp-card-muted)', fontSize: '0.92em', lineHeight: 1.45, flex: 1 }}>
                      {sc.description}
                    </p>
                  )}

                  {reqPct !== undefined && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: 'var(--wp-card-surface-alt)',
                        fontSize: '0.84em',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ color: 'var(--wp-card-muted)' }}>
                          {locked
                            ? `Discover ${reqPct}% of ${displayName}'s anatomy to unlock`
                            : debugUnlockAll && discoveryPct < reqPct
                              ? 'Unlocked via Debug Override'
                              : `Clinical Table unlocked (${discoveryPct}%)`}
                        </span>
                        <strong className="wp-tabular">{Math.min(discoveryPct, reqPct)}% / {reqPct}%</strong>
                      </div>
                      <div style={{ height: 6, borderRadius: 999, background: 'rgba(196, 131, 62, 0.2)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.min(100, (discoveryPct / reqPct) * 100)}%`,
                            height: '100%',
                            background: locked ? 'var(--wp-accent-primary)' : '#2fb380',
                            transition: 'width 200ms ease',
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {sc.heartRateBpm !== undefined && (
                      <span className="wp-pill wp-pill--linda wp-tabular">{sc.heartRateBpm} BPM</span>
                    )}
                    {sc.breathsPerMinute !== undefined && (
                      <span className="wp-pill wp-pill--card wp-tabular">{sc.breathsPerMinute} breaths/min</span>
                    )}
                  </div>

                  <Button
                    variant={locked ? 'onCard' : 'primary'}
                    size="lg"
                    fullWidth
                    disabled={locked}
                    onClick={() => {
                      selectScenario(sc.id);
                      goTo('exploration');
                    }}
                  >
                    {locked ? `Unlock at ${reqPct}% Discovery` : 'Launch Tour'}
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
