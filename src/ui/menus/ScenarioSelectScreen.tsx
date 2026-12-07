import { useEffect, useState } from 'react';
import { loadClassmate } from '../../data/loader';
import type { ClassmateConfig, ScenarioConfig } from '../../data/types';
import { useSession } from '../../state';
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
        setScenarios(FALLBACK_SCENARIOS);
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
      ) : (
        <div className="wp-grid">
          {scenarios.map((sc) => (
            <Card key={sc.id}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.25em' }}>{sc.title}</h2>
                  <span className="wp-pill wp-pill--card">{sc.id}</span>
                </div>

                {sc.description && (
                  <p style={{ margin: 0, color: 'var(--wp-card-muted)', fontSize: '0.92em', lineHeight: 1.45, flex: 1 }}>
                    {sc.description}
                  </p>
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
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    selectScenario(sc.id);
                    goTo('exploration');
                  }}
                >
                  Launch Tour
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </ScreenShell>
  );
}
