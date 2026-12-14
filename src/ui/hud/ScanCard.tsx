import { useEffect, useState } from 'react';
import { loadClassmate } from '../../data/loader';
import type { AnatomyDatabase } from '../../data/types';
import { useSession, useSettings } from '../../state';
import { Button, Card, getSystemColor, SYSTEM_META, useColorBlindSafe } from '../kit';

export function ScanCard() {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const zoneId = useSession((s) => s.zoneId);
  const lastScan = useSession((s) => s.lastScan);
  const autoTourActive = useSession((s) => Boolean(s.autoTour?.active));
  const clearScan = useSession((s) => s.clearScan);
  const subtitles = useSettings((s) => s.subtitles);
  const [cbSafe] = useColorBlindSafe();

  const [anatomy, setAnatomy] = useState<AnatomyDatabase | null>(null);
  const [loadedDisplayName, setLoadedDisplayName] = useState<{ id: string; name: string } | null>(null);
  const [showMiss, setShowMiss] = useState(false);

  const fallbackName = classmateId.charAt(0).toUpperCase() + classmateId.slice(1);
  const displayName = loadedDisplayName?.id === classmateId ? loadedDisplayName.name : fallbackName;

  useEffect(() => {
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (active) {
          setAnatomy(loaded.anatomy);
          setLoadedDisplayName({ id: classmateId, name: loaded.config.displayName || fallbackName });
        }
      })
      .catch(() => {
        if (active) {
          setAnatomy(null);
          setLoadedDisplayName({ id: classmateId, name: fallbackName });
        }
      });
    return () => {
      active = false;
    };
  }, [classmateId, fallbackName]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useSession.subscribe((state, prev) => {
      if (state.lastScan) {
        if (timer) clearTimeout(timer);
        setShowMiss(false);
      } else if (state.scanMisses > prev.scanMisses) {
        setShowMiss(true);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setShowMiss(false), 2400);
      }
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (autoTourActive) return null;

  if (!lastScan) {
    if (!showMiss) return null;
    return (
      <div className="wp-scan-miss-pill" role="status" aria-live="polite">
        {zoneId === 'exterior'
          ? 'Entrances highlighted — fly into a sparkling portal'
          : 'No catalogued structure in range'}
      </div>
    );
  }

  const entry = anatomy?.[lastScan.anatomyId];
  const sysMeta = entry ? SYSTEM_META[entry.system] : null;
  const title = entry?.name ?? lastScan.anatomyId.replace(/_/g, ' ');

  return (
    <div className="wp-scan-card-wrap wp-hud-interactive">
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--wp-font-display)',
                fontSize: '1.15em',
                textTransform: entry ? 'none' : 'capitalize',
              }}
            >
              {title}
            </h2>
            {entry?.latin && (
              <div style={{ fontStyle: 'italic', color: 'var(--wp-card-muted)', fontSize: '0.88em', marginTop: 2 }}>
                {entry.latin}
              </div>
            )}
          </div>
          <Button variant="onCard" ariaLabel="Dismiss scan card" onClick={() => clearScan()}>
            ✕
          </Button>
        </div>

        {entry && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {sysMeta && (
              <span
                className="wp-pill"
                style={{
                  background: getSystemColor(entry.system, cbSafe),
                  color: '#182130',
                  borderColor: 'rgba(24, 33, 48, 0.22)',
                }}
              >
                {sysMeta.symbol} {sysMeta.label}
              </span>
            )}
            <span className="wp-pill wp-pill--card" style={{ textTransform: 'capitalize' }}>
              {entry.zone.replace(/_/g, ' ')}
            </span>
          </div>
        )}

        {entry && (
          <p style={{ margin: '10px 0 0', fontSize: '0.91em', lineHeight: 1.48, color: 'var(--wp-card-ink)' }}>
            {entry.function}
          </p>
        )}

        {entry?.funFact && (
          <div
            style={{
              marginTop: 10,
              padding: '8px 10px',
              borderRadius: 10,
              background: 'var(--wp-card-surface-alt)',
              fontSize: '0.86em',
              lineHeight: 1.42,
              color: 'var(--wp-card-muted)',
            }}
          >
            <strong style={{ color: 'var(--wp-card-ink)' }}>Clinical Note:</strong> {entry.funFact}
          </div>
        )}

        {subtitles && (lastScan.omniLine || lastScan.lindaLine) && (
          <div
            style={{
              marginTop: 10,
              paddingTop: 10,
              borderTop: '1px solid rgba(31, 41, 55, 0.14)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: '0.88em',
              lineHeight: 1.4,
            }}
          >
            {lastScan.omniLine && (
              <p style={{ margin: 0 }}>
                <strong style={{ color: 'var(--wp-accent-omni)' }}>OMNI:</strong> {lastScan.omniLine}
              </p>
            )}
            {lastScan.lindaLine && (
              <p style={{ margin: 0, color: '#a94417' }}>
                <strong>{displayName}:</strong> {lastScan.lindaLine}
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
