import { useEffect, useMemo, useState } from 'react';
import { assetUrl, loadClassmate } from '../../data/loader';
import type { AnatomyDatabase, ClassmateConfig } from '../../data/types';
import { useSession } from '../../state';
import { Button, getSystemColor, SYSTEM_META, useColorBlindSafe } from '../kit';

export function TeleportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const zoneId = useSession((s) => s.zoneId);
  const busPosition = useSession((s) => s.busPosition);
  const teleport = useSession((s) => s.teleport);
  const startAutopilot = useSession((s) => s.startAutopilot);

  const [config, setConfig] = useState<ClassmateConfig | null>(null);
  const [anatomy, setAnatomy] = useState<AnatomyDatabase | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | 'all'>('all');
  const [navMode, setNavMode] = useState<'teleport' | 'autopilot'>('teleport');
  const [cbSafe] = useColorBlindSafe();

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

  const zones = useMemo(() => {
    const list = config?.zones ?? [];
    if (selectedRegion === 'all') return list;
    return list.filter((z) => z.minimapRegion === selectedRegion);
  }, [config, selectedRegion]);

  const landmarks = useMemo(() => {
    if (!anatomy) return [];
    return Object.entries(anatomy).filter(
      ([, e]) => e.teleport && (selectedRegion === 'all' || e.minimapRegion === selectedRegion),
    );
  }, [anatomy, selectedRegion]);

  if (!open) return null;

  const mapImage = config?.minimap?.image ?? 'content/linda/minimap.svg';
  const regions = config?.minimap?.regions ?? [];
  const xPct = `${Math.min(95, Math.max(5, busPosition.mapX * 100))}%`;
  const yPct = `${Math.min(95, Math.max(5, busPosition.mapY * 100))}%`;
  const deg = (busPosition.heading * 180) / Math.PI;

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
                ? 'Choose a destination — the Omnibus steers there while camera stays unlocked for 360° free-look.'
                : 'Tap a body region on the map or choose a zone/landmark to jump directly.'}
            </p>
          </div>
          <Button variant="onCard" ariaLabel="Close map" onClick={onClose}>
            ✕
          </Button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }} role="group" aria-label="Navigation mode">
          <Button
            variant={navMode === 'teleport' ? 'primary' : 'onCard'}
            onClick={() => setNavMode('teleport')}
          >
            Instant Teleport
          </Button>
          <Button
            variant={navMode === 'autopilot' ? 'primary' : 'onCard'}
            onClick={() => setNavMode('autopilot')}
          >
            Autopilot Flight
          </Button>
        </div>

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

            {/* Zones + Landmarks List */}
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
                <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--wp-font-display)', fontSize: '1.02em' }}>Zones</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {zones.map((z) => {
                    const isHere = z.id === zoneId;
                    return (
                      <Button
                        key={z.id}
                        variant={isHere ? 'onCard' : 'primary'}
                        onClick={() => jumpTo(z.id)}
                      >
                        {z.title}
                        {isHere ? ' (Here)' : ''}
                      </Button>
                    );
                  })}
                  {zones.length === 0 && (
                    <span style={{ fontSize: '0.88em', color: 'var(--wp-card-muted)' }}>No zones in this region.</span>
                  )}
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--wp-font-display)', fontSize: '1.02em' }}>
                  Key Landmarks ({landmarks.length})
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {landmarks.map(([id, entry]) => (
                    <div
                      key={id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: 'var(--wp-card-surface-alt)',
                        border: '1px solid rgba(196, 131, 62, 0.25)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.92em' }}>{entry.name}</div>
                          <div style={{ fontSize: '0.78em', color: 'var(--wp-card-muted)', textTransform: 'capitalize' }}>
                            {entry.zone.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </div>
                      <Button variant="onCard" onClick={() => jumpTo(id)}>
                        {navMode === 'autopilot' ? 'Fly' : 'Jump'}
                      </Button>
                    </div>
                  ))}
                  {landmarks.length === 0 && (
                    <span style={{ fontSize: '0.88em', color: 'var(--wp-card-muted)' }}>
                      No quick-jump landmarks in this region.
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
