import { useEffect, useMemo, useState } from 'react';
import { assetUrl, loadClassmate } from '../../data/loader';
import type { AnatomyDatabase, ClassmateConfig } from '../../data/types';
import { useProgress, useSession, useSettings } from '../../state';
import { Button, getSystemColor, SYSTEM_META, useColorBlindSafe } from '../kit';

const EMPTY_IDS: readonly string[] = [];

export function TeleportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const zoneId = useSession((s) => s.zoneId);
  const busPosition = useSession((s) => s.busPosition);
  const teleport = useSession((s) => s.teleport);
  const startAutopilot = useSession((s) => s.startAutopilot);
  const scannedList = useProgress((p) => p.scanned[classmateId] ?? EMPTY_IDS);
  const discoveredList = useProgress((p) => p.discoveredZones[classmateId] ?? EMPTY_IDS);
  const debugUnlockAll = useSettings((s) => s.debugUnlockAll);

  const [config, setConfig] = useState<ClassmateConfig | null>(null);
  const [anatomy, setAnatomy] = useState<AnatomyDatabase | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | 'all'>('all');
  const [selectedZoneFilter, setSelectedZoneFilter] = useState<string | 'all'>('all');
  const [navMode, setNavMode] = useState<'teleport' | 'autopilot'>('autopilot');
  const [cbSafe] = useColorBlindSafe();

  const scannedSet = useMemo(() => new Set(scannedList), [scannedList]);
  const discoveredSet = useMemo(() => new Set(discoveredList), [discoveredList]);
  const isZoneUnlocked = (zId: string) => zId === 'exterior' || debugUnlockAll || (config?.zones.find(z=>z.id===zId)?.teleport!=='debug' && discoveredSet.has(zId));

  useEffect(() => {
    if (!open) return;
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (!active) return;
        setConfig(loaded.config);
        setAnatomy(loaded.anatomy);
      })
      .catch(() => {
        if (active) {
          setConfig(null);
          setAnatomy(null);
        }
      });
    return () => {
      active = false;
    };
  }, [open, classmateId]);

  const inClinic = useSession(s=>s.scenarioId==='clinic');
  const zones = useMemo(() => {
    const list = (config?.zones ?? []).filter(z=>classmateId!=='maris'||inClinic||!['mammary','reproductive_tract'].includes(z.id));
    if (selectedRegion === 'all') return list;
    return list.filter((z) => z.minimapRegion === selectedRegion);
  }, [config, selectedRegion, classmateId, inClinic]);

  const activeZoneFilter =
    selectedZoneFilter !== 'all' && zones.some((z) => z.id === selectedZoneFilter) ? selectedZoneFilter : 'all';

  const zoneCounts = useMemo(() => {
    const map: Record<string, { total: number; scanned: number }> = {};
    if (!anatomy) return map;
    for (const [id, e] of Object.entries(anatomy)) {
      const c = (map[e.zone] ??= { total: 0, scanned: 0 });
      c.total += 1;
      if (scannedSet.has(id)) c.scanned += 1;
    }
    return map;
  }, [anatomy, scannedSet]);

  const partsList = useMemo(() => {
    if (!anatomy) return [];
    const visibleZoneIds = new Set(zones.map((z) => z.id));
    return Object.entries(anatomy).filter(([, e]) => {
      if (activeZoneFilter !== 'all') return e.zone === activeZoneFilter;
      if (selectedRegion !== 'all') return visibleZoneIds.has(e.zone) || e.minimapRegion === selectedRegion;
      return true;
    });
  }, [anatomy, zones, activeZoneFilter, selectedRegion]);

  if (!open) return null;

  const mapImage = config?.minimap?.image ?? 'content/linda/minimap.svg';
  const regions = config?.minimap?.regions ?? [];
  const xPct = `${Math.min(95, Math.max(5, busPosition.mapX * 100))}%`;
  const yPct = `${Math.min(95, Math.max(5, busPosition.mapY * 100))}%`;
  const deg = (busPosition.heading * 180) / Math.PI;
  const anyUndiscovered = zones.some((z) => !isZoneUnlocked(z.id));
  const totalScannedInView = partsList.filter(([id]) => scannedSet.has(id)).length;

  const jumpTo = (targetId: string) => {
    if (navMode === 'autopilot') startAutopilot(targetId);
    else teleport(targetId);
    onClose();
  };

  return (
    <div className="wp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Body Map and Teleport" onClick={onClose}>
      <div className="wp-card wp-modal wp-modal--wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.25em' }}>
              Body Map &amp; Navigation
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.86em', color: 'var(--wp-card-muted)' }}>
              {navMode === 'autopilot'
                ? 'Choose any area or anatomical part — Autopilot flies there and aims your crosshair straight at it.'
                : 'Instant Teleport works for discovered areas (unlock more by flying manually or via Autopilot).'}
            </p>
          </div>
          <Button variant="onCard" ariaLabel="Close map" onClick={onClose}>
            ✕
          </Button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10, alignItems: 'center' }} role="group" aria-label="Navigation mode">
          <Button
            variant={navMode === 'autopilot' ? 'primary' : 'onCard'}
            onClick={() => setNavMode('autopilot')}
          >
            Autopilot Flight
          </Button>
          <Button
            variant={navMode === 'teleport' ? 'primary' : 'onCard'}
            onClick={() => setNavMode('teleport')}
          >
            Instant Teleport
          </Button>
          {debugUnlockAll && (
            <span className="wp-pill wp-pill--linda" title="Debug unlock enabled in Settings">
              Debug Unlocked
            </span>
          )}
        </div>

        {navMode === 'teleport' && anyUndiscovered && !debugUnlockAll && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              padding: '8px 10px',
              marginBottom: 10,
              borderRadius: 10,
              background: 'rgba(196, 131, 62, 0.14)',
              border: '1px solid rgba(196, 131, 62, 0.3)',
              fontSize: '0.82em',
            }}
          >
            <span>Locked areas require discovering them first via Manual flight or Autopilot (or Debug in Settings).</span>
            <Button variant="onCard" onClick={() => setNavMode('autopilot')}>
              Switch to Autopilot
            </Button>
          </div>
        )}

        <div className="wp-modal-scroll" style={{ flex: 1 }}>
          <div className="wp-teleport-layout">
            {/* Interactive Full-Size Body Map */}
            <div
              style={{
                position: 'relative',
                background: 'var(--wp-bg-deep)',
                borderRadius: 16,
                border: '1.5px solid var(--wp-hud-border)',
                padding: 10,
                aspectRatio: '200 / 320',
                width: '100%',
                maxWidth: 240,
                margin: '0 auto',
                boxSizing: 'border-box',
              }}
            >
              <img src={assetUrl(mapImage)} alt="Classmate body map" className="wp-minimap-svg" />

              {/* Current Bus Marker */}
              <div className="wp-bus-marker" style={{ left: xPct, top: yPct }}>
                <svg viewBox="0 0 24 24" width="18" height="18" style={{ transform: `rotate(${deg}deg)` }}>
                  <polygon points="12,2 21,21 12,16 3,21" fill="#56dfcf" stroke="#141c2c" strokeWidth="2" />
                </svg>
              </div>

              {/* Tappable Region Pins */}
              {regions.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`wp-region-pin${selectedRegion === r.id ? ' wp-region-pin--active' : ''}`}
                  style={{ left: `${r.center[0] * 100}%`, top: `${r.center[1] * 100}%` }}
                  onClick={() => setSelectedRegion((cur) => (cur === r.id ? 'all' : r.id))}
                >
                  {r.id}
                </button>
              ))}
            </div>

            {/* Zones + Anatomical Parts Checklist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {selectedRegion !== 'all' && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span className="wp-pill wp-pill--linda" style={{ textTransform: 'capitalize' }}>
                    Region: {selectedRegion}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button variant="primary" onClick={() => jumpTo(selectedRegion)}>
                      {navMode === 'autopilot' ? 'Fly Here' : 'Jump Here'}
                    </Button>
                    <Button variant="onCard" onClick={() => setSelectedRegion('all')}>
                      Show All Regions
                    </Button>
                  </div>
                </div>
              )}

              <div>
                <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--wp-font-display)', fontSize: '1.02em' }}>
                  Areas ({zones.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {zones.map((z) => {
                    const isHere = z.id === zoneId;
                    const unlocked = isZoneUnlocked(z.id);
                    const disabled = navMode === 'teleport' && !unlocked;
                    const counts = zoneCounts[z.id] ?? { total: 0, scanned: 0 };
                    const filtering = activeZoneFilter === z.id;
                    return (
                      <div
                        key={z.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '7px 10px',
                          borderRadius: 10,
                          background: filtering ? 'rgba(86, 223, 207, 0.14)' : 'var(--wp-card-surface-alt)',
                          border: filtering ? '1px solid #56dfcf' : '1px solid rgba(196, 131, 62, 0.25)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedZoneFilter((cur) => (cur === z.id ? 'all' : z.id))}
                          style={{
                            flex: 1,
                            textAlign: 'left',
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            color: 'inherit',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <span>
                            <strong style={{ fontSize: '0.94em' }}>
                              {z.title}
                              {isHere ? ' (Here)' : ''}
                            </strong>
                            <span style={{ display: 'block', fontSize: '0.76em', color: 'var(--wp-card-muted)' }}>
                              {unlocked ? 'Discovered' : 'Undiscovered'} · {counts.scanned}/{counts.total} scanned
                            </span>
                          </span>
                        </button>
                        <Button
                          variant={isHere ? 'onCard' : 'primary'}
                          disabled={disabled}
                          ariaLabel={z.title}
                          onClick={() => jumpTo(z.id)}
                        >
                          {disabled ? '🔒' : navMode === 'autopilot' ? 'Fly' : 'Jump'}
                        </Button>
                      </div>
                    );
                  })}
                  {zones.length === 0 && (
                    <span style={{ fontSize: '0.88em', color: 'var(--wp-card-muted)' }}>No areas in this region.</span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                  <h3 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.02em' }}>
                    Anatomical Parts ({totalScannedInView}/{partsList.length})
                  </h3>
                  {activeZoneFilter !== 'all' && (
                    <Button variant="onCard" onClick={() => setSelectedZoneFilter('all')}>
                      All Areas
                    </Button>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {partsList.map(([id, entry]) => {
                    const isScanned = scannedSet.has(id);
                    const unlocked = isZoneUnlocked(entry.zone);
                    const disabled = navMode === 'teleport' && !unlocked;
                    return (
                      <div
                        key={id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: isScanned ? 'rgba(47, 179, 128, 0.1)' : 'var(--wp-card-surface-alt)',
                          border: isScanned ? '1px solid rgba(47, 179, 128, 0.45)' : '1px solid rgba(196, 131, 62, 0.25)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span
                            aria-label={isScanned ? 'Scanned' : 'Not scanned'}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.78em',
                              fontWeight: 800,
                              flexShrink: 0,
                              background: isScanned ? '#2fb380' : 'rgba(130, 140, 160, 0.18)',
                              color: isScanned ? '#ffffff' : 'var(--wp-card-muted)',
                            }}
                          >
                            {isScanned ? '✓' : '○'}
                          </span>
                          <span
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: '50%',
                              background: getSystemColor(entry.system, cbSafe),
                              border: '1px solid rgba(0,0,0,0.2)',
                              flexShrink: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.68em',
                              color: '#182130',
                            }}
                          >
                            {SYSTEM_META[entry.system].symbol}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.91em', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {entry.name}
                            </div>
                            <div style={{ fontSize: '0.76em', color: 'var(--wp-card-muted)', textTransform: 'capitalize' }}>
                              {entry.zone.replace(/_/g, ' ')}
                              {entry.latin ? ` · ${entry.latin}` : ''}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="onCard"
                          disabled={disabled}
                          onClick={() => jumpTo(id)}
                        >
                          {disabled ? '🔒' : navMode === 'autopilot' ? 'Fly' : 'Jump'}
                        </Button>
                      </div>
                    );
                  })}
                  {partsList.length === 0 && (
                    <span style={{ fontSize: '0.88em', color: 'var(--wp-card-muted)' }}>
                      No catalogued parts in this area filter.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
