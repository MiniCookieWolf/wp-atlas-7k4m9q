import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { assetUrl, loadClassmate } from '../../data/loader';
import type { AnatomyDatabase, AnatomyEntry, BodySystem, ClassmateConfig, ScenarioId } from '../../data/types';
import { BUILT_ZONES } from '../../game/scenes/useTeleport';
import { buildAutoTourStops, createAutoTourState } from '../../game/systems/autoTour';
import { useProgress, useSession, useSettings } from '../../state';
import { Button, Card, getSystemColor, SYSTEM_META, useColorBlindSafe } from '../kit';
import { askOmni, useAiHostConfig, type AskOmniReply } from './askOmni';
import { buildQuizQuestions, computeBadges, getGuidedTours } from './studyData';

type AtlasTab = 'map' | 'tours' | 'quiz' | 'badges' | 'ask';

const EMPTY_IDS: readonly string[] = [];

export function AtlasModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const scenarioId = (useSession((s) => s.scenarioId) ?? 'couch') as ScenarioId;
  const zoneId = useSession((s) => s.zoneId);
  const busPosition = useSession((s) => s.busPosition);
  const autoTour = useSession((s) => s.autoTour);
  const teleport = useSession((s) => s.teleport);
  const startAutopilot = useSession((s) => s.startAutopilot);
  const startAutoTour = useSession((s) => s.startAutoTour);
  const stopAutoTour = useSession((s) => s.stopAutoTour);

  const scannedList = useProgress((p) => p.scanned[classmateId] ?? EMPTY_IDS);
  const discoveredList = useProgress((p) => p.discoveredZones[classmateId] ?? EMPTY_IDS);
  const completion = useProgress((p) => p.completion);
  const partIndex = useProgress((p) => p.partIndex[classmateId]);
  const debugUnlockAll = useSettings((s) => s.debugUnlockAll);

  const [config, setConfig] = useState<ClassmateConfig | null>(null);
  const [anatomy, setAnatomy] = useState<AnatomyDatabase | null>(null);
  const [tab, setTab] = useState<AtlasTab>('map');
  const [selectedRegion, setSelectedRegion] = useState<string | 'all'>('all');
  const [selectedZoneFilter, setSelectedZoneFilter] = useState<string | 'all'>('all');
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [unscannedOnly, setUnscannedOnly] = useState(false);
  const [navMode, setNavMode] = useState<'teleport' | 'autopilot'>('autopilot');
  const [filterSystem, setFilterSystem] = useState<BodySystem | 'all'>('all');
  const [quizSeed, setQuizSeed] = useState(42);
  const [quizIdx, setQuizIdx] = useState(0);
  const [chosenOpt, setChosenOpt] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [aiHost] = useAiHostConfig();
  const [askInput, setAskInput] = useState('');
  const [askReply, setAskReply] = useState<AskOmniReply | null>(null);
  const [askBusy, setAskBusy] = useState(false);
  const [tourQueue, setTourQueue] = useState<BodySystem[]>([]);
  const [tourUnscannedOnly, setTourUnscannedOnly] = useState(true);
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
    const terms = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return Object.entries(anatomy).filter(([id, e]) => {
      if (unscannedOnly && scannedSet.has(id)) return false;
      const text = [id, e.name, e.latin, e.zone, e.system].join(' ').toLowerCase().replace(/_/g, ' ');
      if (!terms.every(term => text.includes(term))) return false;
      if (activeZoneFilter !== 'all') return e.zone === activeZoneFilter;
      if (selectedRegion !== 'all') return visibleZoneIds.has(e.zone) || e.minimapRegion === selectedRegion;
      return true;
    });
  }, [anatomy, zones, activeZoneFilter, selectedRegion, search, unscannedOnly, scannedSet]);

  const systems = useMemo(() => {
    if (!anatomy) return [];
    const seen = new Set<BodySystem>();
    for (const entry of Object.values(anatomy)) seen.add(entry.system);
    return Array.from(seen);
  }, [anatomy]);

  const activeTourQueue = useMemo(
    () => tourQueue.filter((sys) => systems.includes(sys)),
    [tourQueue, systems],
  );

  const tourPlan = useMemo(() => {
    if (!config || !anatomy) return null;
    return buildAutoTourStops({
      systemQueue: activeTourQueue,
      config,
      anatomy,
      scenarioId,
      builtZones: BUILT_ZONES,
      scannedIds: scannedSet,
      unscannedOnly: tourUnscannedOnly,
    });
  }, [config, anatomy, activeTourQueue, scenarioId, scannedSet, tourUnscannedOnly]);

  const toggleTourSystem = (sys: BodySystem) => {
    setTourQueue((cur) => (cur.includes(sys) ? cur.filter((s) => s !== sys) : [...cur, sys]));
  };

  const moveTourSystem = (idx: number, dir: -1 | 1) => {
    setTourQueue((cur) => {
      const next = [...cur];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return cur;
      [next[idx], next[swap]] = [next[swap]!, next[idx]!];
      return next;
    });
  };

  const launchAutoTour = (stops: string[], queue: BodySystem[], unscannedOnly: boolean) => {
    if (!anatomy || stops.length === 0) return;
    const tour = createAutoTourState({
      systemQueue: queue,
      stops,
      anatomy,
      unscannedOnly,
    });
    if (!tour) return;
    startAutoTour(tour);
    onClose();
  };

  const displayName = config?.displayName ?? classmateId.charAt(0).toUpperCase() + classmateId.slice(1);

  const quizQuestions = useMemo(
    () => (anatomy ? buildQuizQuestions(anatomy, filterSystem, 5, quizSeed) : []),
    [anatomy, filterSystem, quizSeed],
  );

  const badges = useMemo(
    () => (anatomy ? computeBadges(scannedList, anatomy, classmateId, displayName) : []),
    [scannedList, anatomy, classmateId, displayName],
  );

  const guidedTours = useMemo(
    () => (anatomy ? getGuidedTours(classmateId, displayName, anatomy, { inClinic }) : []),
    [classmateId, displayName, anatomy, inClinic],
  );

  if (!open) return null;

  const mapImage = config?.minimap?.image ?? 'content/linda/minimap.svg';
  const regions = config?.minimap?.regions ?? [];
  const xPct = `${Math.min(95, Math.max(5, busPosition.mapX * 100))}%`;
  const yPct = `${Math.min(95, Math.max(5, busPosition.mapY * 100))}%`;
  const deg = (busPosition.heading * 180) / Math.PI;
  const anyUndiscovered = zones.some((z) => !isZoneUnlocked(z.id));
  const totalCount = partIndex ? Object.keys(partIndex).length : (anatomy ? Object.keys(anatomy).length : 0);
  const totalPct = Math.round(completion(classmateId) * 100);
  const scannedInView = partsList.filter(([id]) => scannedSet.has(id)).length;
  const activePart: AnatomyEntry | null = selectedPartId && anatomy?.[selectedPartId] ? anatomy[selectedPartId]! : null;
  const activeQ = quizQuestions[quizIdx];
  const quizDone = quizQuestions.length > 0 && quizIdx >= quizQuestions.length;

  const navigateTo = (targetId: string, forceMode?: 'teleport' | 'autopilot') => {
    const mode = forceMode ?? navMode;
    if (mode === 'autopilot') startAutopilot(targetId);
    else teleport(targetId);
    onClose();
  };

  const restartQuiz = (nextSeed = quizSeed + 17) => {
    setQuizSeed(nextSeed);
    setQuizIdx(0);
    setChosenOpt(null);
    setQuizScore(0);
  };

  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!anatomy || askBusy) return;
    setAskBusy(true);
    const reply = await askOmni(askInput, anatomy, aiHost);
    setAskReply(reply);
    setAskBusy(false);
  };

  return (
    <div
      className="wp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Body Atlas and Navigation"
      onClick={onClose}
    >
      <div className="wp-card wp-modal wp-modal--wide wp-atlas-modal" onClick={(e) => e.stopPropagation()}>
        <div className="wp-atlas-head">
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.22em' }}>
              {displayName} · Field Atlas
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.84em', color: 'var(--wp-card-muted)' }}>
              <span className="wp-tabular">{scannedSet.size}/{totalCount}</span> scanned (
              <strong className="wp-tabular">{totalPct}%</strong>) · Select any area or part to inspect or fly directly
            </p>
          </div>
          <Button variant="onCard" ariaLabel="Close Body Atlas" onClick={onClose}>
            ✕
          </Button>
        </div>

        <div className="wp-chip-row" style={{ marginBottom: 10 }}>
          {(
            [
              ['map', 'Map & Parts'],
              ['tours', 'Guided Tours'],
              ['quiz', 'Clinical Quiz'],
              ['badges', `Badges (${badges.filter((b) => b.unlocked).length}/${badges.length})`],
              ...(aiHost.enabled ? ([['ask', 'Ask OMNI']] as const) : []),
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`wp-chip${tab === id ? ' wp-chip--active' : ''}`}
              onClick={() => {
                setTab(id);
                setSelectedPartId(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="wp-modal-scroll" style={{ flex: 1 }}>
          {tab === 'map' && (
            <>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10, alignItems: 'center' }}
                role="group"
                aria-label="Navigation mode"
              >
                <Button variant={navMode === 'autopilot' ? 'primary' : 'onCard'} onClick={() => setNavMode('autopilot')}>
                  Autopilot Flight
                </Button>
                <Button variant={navMode === 'teleport' ? 'primary' : 'onCard'} onClick={() => setNavMode('teleport')}>
                  Instant Teleport
                </Button>
                {debugUnlockAll && (
                  <span className="wp-pill wp-pill--linda" title="Debug unlock enabled in Settings">
                    Debug Unlocked
                  </span>
                )}
              </div>

              {navMode === 'teleport' && anyUndiscovered && !debugUnlockAll && (
                <div className="wp-atlas-notice">
                  <span>Instant Teleport unlocks after discovering an area by flying manually or via Autopilot.</span>
                  <Button variant="onCard" onClick={() => setNavMode('autopilot')}>
                    Switch to Autopilot
                  </Button>
                </div>
              )}

              <div className="wp-teleport-layout">
                {/* Left Column: Interactive Full-Size Body Map */}
                <div className="wp-atlas-map-card">
                  <img src={assetUrl(mapImage)} alt="Classmate body map" className="wp-minimap-svg" />
                  <div className="wp-bus-marker" style={{ left: xPct, top: yPct }}>
                    <svg viewBox="0 0 24 24" width="18" height="18" style={{ transform: `rotate(${deg}deg)` }}>
                      <polygon points="12,2 21,21 12,16 3,21" fill="#56dfcf" stroke="#141c2c" strokeWidth="2" />
                    </svg>
                  </div>
                  {regions.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className={`wp-region-pin${selectedRegion === r.id ? ' wp-region-pin--active' : ''}`}
                      style={{ left: `${r.center[0] * 100}%`, top: `${r.center[1] * 100}%` }}
                      onClick={() => {
                        setSelectedRegion((cur) => (cur === r.id ? 'all' : r.id));
                        setSelectedPartId(null);
                      }}
                    >
                      {r.id}
                    </button>
                  ))}
                </div>

                {/* Right Column: Areas + Anatomical Parts Checklist or Inline Field Note Card */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {selectedRegion !== 'all' && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                      }}
                    >
                      <span className="wp-pill wp-pill--linda" style={{ textTransform: 'capitalize' }}>
                        Region: {selectedRegion}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button variant="primary" onClick={() => navigateTo(selectedRegion)}>
                          {navMode === 'autopilot' ? 'Fly Region' : 'Jump Region'}
                        </Button>
                        <Button variant="onCard" onClick={() => setSelectedRegion('all')}>
                          All Regions
                        </Button>
                      </div>
                    </div>
                  )}

                  {activePart && selectedPartId ? (
                    <Card muted>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          marginBottom: 10,
                        }}
                      >
                        <Button variant="onCard" onClick={() => setSelectedPartId(null)}>
                          ← Back to Parts
                        </Button>
                        <Button variant="primary" onClick={() => navigateTo(selectedPartId, 'autopilot')}>
                          Fly &amp; Aim Crosshair
                        </Button>
                      </div>
                      <h3 style={{ margin: 0, fontFamily: 'var(--wp-font-display)' }}>{activePart.name}</h3>
                      {activePart.latin && (
                        <div style={{ fontStyle: 'italic', color: 'var(--wp-card-muted)', marginTop: 2 }}>
                          {activePart.latin}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                        <span
                          className="wp-pill"
                          style={{
                            background: getSystemColor(activePart.system, cbSafe),
                            color: '#182130',
                            borderColor: 'rgba(24,33,48,0.2)',
                          }}
                        >
                          {SYSTEM_META[activePart.system].symbol} {SYSTEM_META[activePart.system].label}
                        </span>
                        <span className="wp-pill wp-pill--card" style={{ textTransform: 'capitalize' }}>
                          {activePart.zone.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p style={{ margin: '10px 0 0', lineHeight: 1.5 }}>{activePart.function}</p>
                      {activePart.funFact && (
                        <p style={{ margin: '10px 0 0', fontSize: '0.9em', color: 'var(--wp-card-muted)', lineHeight: 1.45 }}>
                          <strong style={{ color: 'var(--wp-card-ink)' }}>Clinical Note:</strong> {activePart.funFact}
                        </p>
                      )}
                    </Card>
                  ) : (
                    <>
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
                                className={`wp-atlas-row${filtering ? ' wp-atlas-row--active' : ''}`}
                              >
                                <button
                                  type="button"
                                  className="wp-atlas-row__pick"
                                  onClick={() => setSelectedZoneFilter((cur) => (cur === z.id ? 'all' : z.id))}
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
                                  onClick={() => navigateTo(z.id)}
                                >
                                  {disabled ? '🔒' : navMode === 'autopilot' ? 'Fly' : 'Jump'}
                                </Button>
                              </div>
                            );
                          })}
                          {zones.length === 0 && (
                            <span style={{ fontSize: '0.88em', color: 'var(--wp-card-muted)' }}>
                              No areas in this region.
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 8,
                            gap: 8,
                          }}
                        >
                          <h3 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.02em' }}>
                            {unscannedOnly ? `${partsList.length} unscanned` : `Anatomical Parts (${scannedInView}/${partsList.length})`}
                          </h3>
                          {activeZoneFilter !== 'all' && (
                            <Button variant="onCard" onClick={() => setSelectedZoneFilter('all')}>
                              All Areas
                            </Button>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <input
                            type="search"
                            className="wp-atlas-search"
                            placeholder="Name, Latin term or system"
                            aria-label="Search anatomical parts"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                          />
                          <label className="wp-atlas-undiscovered">
                            <input type="checkbox" checked={unscannedOnly}
                              onChange={event => setUnscannedOnly(event.target.checked)} />
                            Unscanned only
                          </label>
                          {anatomy && !partsList.length && (
                            <div role="status">
                              <p>No parts match these filters.</p>
                              <Button variant="onCard" onClick={() => {
                                setSearch('');
                                setSelectedRegion('all');
                                setSelectedZoneFilter('all');
                                setUnscannedOnly(false);
                              }}>Clear filters</Button>
                            </div>
                          )}
                          {partsList.map(([id, entry]) => {
                            const isScanned = scannedSet.has(id);
                            const unlocked = isZoneUnlocked(entry.zone);
                            const disabled = navMode === 'teleport' && !unlocked;
                            return (
                              <div
                                key={id}
                                className={`wp-atlas-part${isScanned ? ' wp-atlas-part--scanned' : ''}`}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                                  <span
                                    aria-label={isScanned ? 'Scanned' : 'Not scanned'}
                                    className={`wp-atlas-check${isScanned ? ' wp-atlas-check--done' : ''}`}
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
                                    <div
                                      style={{
                                        fontWeight: 700,
                                        fontSize: '0.9em',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                      }}
                                    >
                                      {entry.name}
                                    </div>
                                    <div style={{ fontSize: '0.75em', color: 'var(--wp-card-muted)', textTransform: 'capitalize' }}>
                                      {entry.zone.replace(/_/g, ' ')}
                                      {entry.latin ? ` · ${entry.latin}` : ''}
                                    </div>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                                  {isScanned && (
                                    <Button variant="onCard" onClick={() => setSelectedPartId(id)}>
                                      Notes
                                    </Button>
                                  )}
                                  <Button variant="onCard" disabled={disabled} onClick={() => navigateTo(id)}>
                                    {disabled ? '🔒' : navMode === 'autopilot' ? 'Fly' : 'Jump'}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'tours' && anatomy && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Card muted>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <strong style={{ fontFamily: 'var(--wp-font-display)', fontSize: '1.06em' }}>
                      Automatic Tour Mode
                    </strong>
                    <p style={{ margin: '2px 0 0', fontSize: '0.84em', color: 'var(--wp-card-muted)' }}>
                      Pick and queue organ systems. Autopilot flies to each part, scans automatically, waits for dialogue to finish, then continues.
                    </p>
                  </div>
                  {autoTour?.active && (
                    <Button variant="danger" onClick={() => stopAutoTour()}>
                      Stop Active ({autoTour.currentIndex + 1}/{autoTour.stops.length})
                    </Button>
                  )}
                </div>

                <div className="wp-chip-row" style={{ marginTop: 10 }}>
                  {systems.map((sys) => {
                    const meta = SYSTEM_META[sys];
                    const counts = tourPlan?.countsBySystem[sys] ?? { total: 0, unscanned: 0 };
                    if (counts.total === 0) return null;
                    const qPos = activeTourQueue.indexOf(sys);
                    const queued = qPos >= 0;
                    return (
                      <button
                        key={sys}
                        type="button"
                        aria-pressed={queued}
                        className={`wp-chip${queued ? ' wp-chip--active' : ''}`}
                        onClick={() => toggleTourSystem(sys)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      >
                        <span
                          style={{
                            width: 11,
                            height: 11,
                            borderRadius: '50%',
                            background: getSystemColor(sys, cbSafe),
                            display: 'inline-block',
                          }}
                        />
                        <span>{meta.symbol} {meta.label}</span>
                        <span className="wp-tabular" style={{ opacity: 0.8, fontSize: '0.84em' }}>
                          ({tourUnscannedOnly ? `${counts.unscanned}/${counts.total}` : counts.total})
                        </span>
                        {queued && (
                          <span className="wp-pill wp-pill--linda wp-tabular" style={{ padding: '0 6px', fontSize: '0.78em' }}>
                            #{qPos + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeTourQueue.length > 0 && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: 8,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.55)',
                      border: '1px solid rgba(24,33,48,0.12)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: '0.8em', fontWeight: 700, color: 'var(--wp-card-muted)' }}>Queue:</span>
                    {activeTourQueue.map((sys, idx) => (
                      <span
                        key={sys}
                        className="wp-pill wp-pill--card"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 7px' }}
                      >
                        <strong className="wp-tabular">{idx + 1}.</strong>
                        <span>{SYSTEM_META[sys].label}</span>
                        {idx > 0 && (
                          <button
                            type="button"
                            aria-label={`Move ${SYSTEM_META[sys].label} earlier`}
                            onClick={() => moveTourSystem(idx, -1)}
                            style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: '0 2px', color: 'inherit' }}
                          >
                            ↑
                          </button>
                        )}
                        {idx < activeTourQueue.length - 1 && (
                          <button
                            type="button"
                            aria-label={`Move ${SYSTEM_META[sys].label} later`}
                            onClick={() => moveTourSystem(idx, 1)}
                            style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: '0 2px', color: 'inherit' }}
                          >
                            ↓
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${SYSTEM_META[sys].label} from queue`}
                          onClick={() => toggleTourSystem(sys)}
                          style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: '0 2px', color: 'inherit' }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginTop: 10,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <Button
                      variant="onCard"
                      onClick={() =>
                        setTourQueue(systems.filter((sys) => (tourPlan?.countsBySystem[sys]?.total ?? 0) > 0))
                      }
                    >
                      Queue All
                    </Button>
                    {activeTourQueue.length > 0 && (
                      <Button variant="onCard" onClick={() => setTourQueue([])}>
                        Clear
                      </Button>
                    )}
                    <label className="wp-atlas-undiscovered" style={{ margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={tourUnscannedOnly}
                        onChange={(e) => setTourUnscannedOnly(e.target.checked)}
                      />
                      Unscanned only
                    </label>
                  </div>
                  <Button
                    variant="primary"
                    disabled={!tourPlan || tourPlan.stops.length === 0}
                    onClick={() => tourPlan && launchAutoTour(tourPlan.stops, activeTourQueue, tourUnscannedOnly)}
                  >
                    {tourPlan && tourPlan.stops.length > 0
                      ? `▶ Start Auto-Tour (${tourPlan.stops.length} stops)`
                      : 'Select systems to queue'}
                  </Button>
                </div>
              </Card>

              {guidedTours.filter(
                (t) => t.id !== 'renal_route' || (config?.zones.some((z) => z.id === 'nephron') ?? classmateId === 'linda'),
              ).map((tour) => {
                const availableStops = tour.stops.filter((id) => Boolean(anatomy[id]));
                const done = availableStops.filter((id) => scannedSet.has(id)).length;
                const sysMeta = SYSTEM_META[tour.system];
                return (
                  <Card key={tour.id} muted>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontFamily: 'var(--wp-font-display)', fontSize: '1.05em' }}>
                          {tour.title}
                        </strong>
                        <p style={{ margin: '2px 0 0', fontSize: '0.84em', color: 'var(--wp-card-muted)' }}>
                          {tour.subtitle}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Button
                          variant="onCard"
                          disabled={availableStops.length === 0}
                          onClick={() => launchAutoTour(availableStops, [tour.system], false)}
                        >
                          ▶ Auto-Tour
                        </Button>
                        <span
                          className="wp-pill wp-tabular"
                          style={{
                            background: getSystemColor(tour.system, cbSafe),
                            color: '#182130',
                            borderColor: 'rgba(24,33,48,0.2)',
                          }}
                        >
                          {sysMeta.symbol} {done}/{availableStops.length}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                      {tour.stops.map((stopId, i) => {
                        const entry = anatomy[stopId];
                        if (!entry) return null;
                        const found = scannedSet.has(stopId);
                        return (
                          <div key={stopId} className={`wp-atlas-part${found ? ' wp-atlas-part--scanned' : ''}`}>
                            <span style={{ fontSize: '0.88em' }}>
                              <strong>{found ? '✓' : `${i + 1}.`}</strong> {entry.name}
                            </span>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <Button variant="onCard" onClick={() => navigateTo(stopId, 'autopilot')}>
                                Fly
                              </Button>
                              {debugUnlockAll && (
                                <Button variant={found ? 'onCard' : 'primary'} onClick={() => navigateTo(stopId, 'teleport')}>
                                  Jump
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {tab === 'quiz' && anatomy && (
            <>
              <div className="wp-chip-row" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className={`wp-chip${filterSystem === 'all' ? ' wp-chip--active' : ''}`}
                  onClick={() => {
                    setFilterSystem('all');
                    restartQuiz(quizSeed + 1);
                  }}
                >
                  All ({totalPct}%)
                </button>
                {systems.map((sys) => (
                  <button
                    key={sys}
                    type="button"
                    className={`wp-chip${filterSystem === sys ? ' wp-chip--active' : ''}`}
                    onClick={() => {
                      setFilterSystem(sys);
                      restartQuiz(quizSeed + 1);
                    }}
                  >
                    {SYSTEM_META[sys].symbol} {SYSTEM_META[sys].label}
                  </button>
                ))}
              </div>
              {quizQuestions.length === 0 ? (
                <Card muted>
                  <p style={{ margin: 0, color: 'var(--wp-card-muted)' }}>
                    Choose <strong>All</strong> above for a full 4-option clinical quiz.
                  </p>
                </Card>
              ) : quizDone ? (
                <Card muted>
                  <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--wp-font-display)' }}>Quiz Complete</h3>
                  <p style={{ margin: '0 0 12px', color: 'var(--wp-card-muted)' }}>
                    Score: <strong className="wp-tabular">{quizScore}/{quizQuestions.length}</strong>
                  </p>
                  <Button variant="primary" onClick={() => restartQuiz()}>
                    Start New Quiz
                  </Button>
                </Card>
              ) : activeQ ? (
                <Card muted>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="wp-pill wp-pill--card wp-tabular">
                      Question {quizIdx + 1} / {quizQuestions.length}
                    </span>
                    <span className="wp-tabular" style={{ fontSize: '0.86em', fontWeight: 700 }}>
                      Score: {quizScore}
                    </span>
                  </div>
                  <p style={{ margin: '0 0 12px', fontWeight: 700, lineHeight: 1.45 }}>{activeQ.prompt}</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {activeQ.options.map((opt, idx) => {
                      const picked = chosenOpt !== null;
                      const isCorrect = idx === activeQ.correctIndex;
                      const isPicked = idx === chosenOpt;
                      const variant = !picked
                        ? 'onCard'
                        : isCorrect
                          ? 'primary'
                          : isPicked
                            ? 'danger'
                            : 'onCard';
                      return (
                        <Button
                          key={opt}
                          variant={variant}
                          fullWidth
                          disabled={picked}
                          onClick={() => {
                            setChosenOpt(idx);
                            if (idx === activeQ.correctIndex) setQuizScore((s) => s + 1);
                          }}
                        >
                          {opt}
                        </Button>
                      );
                    })}
                  </div>
                  {chosenOpt !== null && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 10,
                        borderRadius: 10,
                        background: '#fffdf8',
                        border: '1px solid rgba(196, 131, 62, 0.35)',
                      }}
                    >
                      <p style={{ margin: '0 0 10px', fontSize: '0.88em', color: 'var(--wp-card-ink)', lineHeight: 1.45 }}>
                        <strong>{chosenOpt === activeQ.correctIndex ? 'Correct:' : 'Clinical note:'}</strong>{' '}
                        {activeQ.explanation}
                      </p>
                      <Button
                        variant="primary"
                        onClick={() => {
                          setQuizIdx((i) => i + 1);
                          setChosenOpt(null);
                        }}
                      >
                        {quizIdx + 1 >= quizQuestions.length ? 'Finish Quiz' : 'Next Question →'}
                      </Button>
                    </div>
                  )}
                </Card>
              ) : null}
            </>
          )}

          {tab === 'badges' && (
            <div className="wp-grid">
              {badges.map((b) => (
                <div
                  key={b.id}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: b.unlocked ? '2px solid var(--wp-accent-primary)' : '1.5px solid rgba(196, 131, 62, 0.3)',
                    background: b.unlocked ? '#fffdf8' : 'var(--wp-card-surface-alt)',
                    opacity: b.unlocked ? 1 : 0.72,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontFamily: 'var(--wp-font-display)' }}>{b.title}</strong>
                    <span className={`wp-pill ${b.unlocked ? 'wp-pill--linda' : 'wp-pill--card'} wp-tabular`}>
                      {b.unlocked ? 'Unlocked' : `${b.current}/${b.target}`}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.85em', color: 'var(--wp-card-muted)', lineHeight: 1.4 }}>
                    {b.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'ask' && aiHost.enabled && anatomy && (
            <Card muted>
              <form onSubmit={handleAskSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label htmlFor="wp-ask-omni-input" style={{ fontWeight: 700, fontFamily: 'var(--wp-font-display)' }}>
                  Ask OMNI anything about {displayName}&apos;s anatomy
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="wp-ask-omni-input"
                    className="wp-input"
                    placeholder="e.g. Uvula, sinoatrial node, hippocampus..."
                    value={askInput}
                    onChange={(e) => setAskInput(e.target.value)}
                  />
                  <Button type="submit" variant="primary" disabled={askBusy}>
                    {askBusy ? '…' : 'Ask'}
                  </Button>
                </div>
              </form>
              {askReply && (
                <div
                  style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 10,
                    background: '#fffdf8',
                    border: '1px solid rgba(196, 131, 62, 0.35)',
                  }}
                >
                  <p style={{ margin: 0, lineHeight: 1.5 }}>{askReply.answer}</p>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
