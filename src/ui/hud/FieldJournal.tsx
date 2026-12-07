import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { loadClassmate } from '../../data/loader';
import type { AnatomyDatabase, BodySystem } from '../../data/types';
import { useProgress, useSession } from '../../state';
import { Button, Card, getSystemColor, SYSTEM_META, useColorBlindSafe } from '../kit';
import { askOmni, useAiHostConfig, type AskOmniReply } from './askOmni';
import { buildQuizQuestions, computeBadges, GUIDED_TOURS } from './studyData';

type JournalTab = 'catalog' | 'tours' | 'quiz' | 'badges' | 'ask';

export function FieldJournal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const teleport = useSession((s) => s.teleport);
  const startAutopilot = useSession((s) => s.startAutopilot);
  const scannedList = useProgress((p) => p.scanned[classmateId]);
  const completion = useProgress((p) => p.completion);
  const partIndex = useProgress((p) => p.partIndex[classmateId]);

  const [anatomy, setAnatomy] = useState<AnatomyDatabase | null>(null);
  const [classmateName, setClassmateName] = useState<string>('Classmate');
  const [tab, setTab] = useState<JournalTab>('catalog');
  const [filterSystem, setFilterSystem] = useState<BodySystem | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizSeed, setQuizSeed] = useState(42);
  const [quizIdx, setQuizIdx] = useState(0);
  const [chosenOpt, setChosenOpt] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [aiHost] = useAiHostConfig();
  const [askInput, setAskInput] = useState('');
  const [askReply, setAskReply] = useState<AskOmniReply | null>(null);
  const [askBusy, setAskBusy] = useState(false);
  const [cbSafe] = useColorBlindSafe();

  useEffect(() => {
    if (!open) return;
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (!active) return;
        setAnatomy(loaded.anatomy);
        setClassmateName(loaded.config.displayName);
      })
      .catch(() => {
        if (active) setAnatomy(null);
      });
    return () => {
      active = false;
    };
  }, [open, classmateId]);

  const scannedSet = useMemo(() => new Set(scannedList ?? []), [scannedList]);

  const systems = useMemo(() => {
    if (!anatomy) return [];
    const seen = new Set<BodySystem>();
    for (const entry of Object.values(anatomy)) seen.add(entry.system);
    return Array.from(seen);
  }, [anatomy]);

  const entries = useMemo(() => {
    if (!anatomy) return [];
    return Object.entries(anatomy).filter(([, e]) => filterSystem === 'all' || e.system === filterSystem);
  }, [anatomy, filterSystem]);

  const quizQuestions = useMemo(
    () => (anatomy ? buildQuizQuestions(anatomy, filterSystem, 5, quizSeed) : []),
    [anatomy, filterSystem, quizSeed],
  );

  const badges = useMemo(
    () => (anatomy ? computeBadges(scannedList ?? [], anatomy) : []),
    [scannedList, anatomy],
  );

  if (!open) return null;

  const totalCount = partIndex ? Object.keys(partIndex).length : entries.length;
  const totalPct = Math.round(completion(classmateId) * 100);
  const activeEntry = selectedId && anatomy?.[selectedId] ? anatomy[selectedId] : null;
  const activeQ = quizQuestions[quizIdx];
  const quizDone = quizQuestions.length > 0 && quizIdx >= quizQuestions.length;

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
    <div className="wp-modal-backdrop" role="dialog" aria-modal="true" aria-label="Field Journal" onClick={onClose}>
      <div className="wp-card wp-modal wp-modal--wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--wp-font-display)', fontSize: '1.25em' }}>
              {classmateName} · Field Journal
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.88em', color: 'var(--wp-card-muted)' }}>
              <span className="wp-tabular">
                {scannedSet.size}/{totalCount}
              </span>{' '}
              structures catalogued (<strong className="wp-tabular">{totalPct}%</strong>)
            </p>
          </div>
          <Button variant="onCard" ariaLabel="Close Field Journal" onClick={onClose}>
            ✕
          </Button>
        </div>

        {/* Mode Tabs (G5.1) */}
        <div className="wp-chip-row" style={{ marginBottom: 8 }}>
          {(
            [
              ['catalog', 'Catalog'],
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
                setSelectedId(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {(tab === 'catalog' || tab === 'quiz') && (
          <div className="wp-chip-row">
            <button
              type="button"
              className={`wp-chip${filterSystem === 'all' ? ' wp-chip--active' : ''}`}
              onClick={() => {
                setFilterSystem('all');
                if (tab === 'quiz') restartQuiz(quizSeed + 1);
              }}
            >
              All ({totalPct}%)
            </button>
            {systems.map((sys) => {
              const pct = Math.round(completion(classmateId, sys) * 100);
              const meta = SYSTEM_META[sys];
              return (
                <button
                  key={sys}
                  type="button"
                  className={`wp-chip${filterSystem === sys ? ' wp-chip--active' : ''}`}
                  onClick={() => {
                    setFilterSystem(sys);
                    if (tab === 'quiz') restartQuiz(quizSeed + 1);
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: getSystemColor(sys, cbSafe),
                      border: '1px solid rgba(0,0,0,0.25)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.7em',
                      color: '#182130',
                    }}
                  >
                    {meta.symbol}
                  </span>
                  {meta.label} ({pct}%)
                </button>
              );
            })}
          </div>
        )}

        <div className="wp-modal-scroll" style={{ flex: 1 }}>
          {!anatomy ? (
            <p style={{ color: 'var(--wp-card-muted)' }}>Loading anatomical records…</p>
          ) : tab === 'ask' && aiHost.enabled ? (
            <Card muted>
              <form onSubmit={handleAskSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label htmlFor="wp-ask-omni-input" style={{ fontWeight: 700, fontFamily: 'var(--wp-font-display)' }}>
                  Ask OMNI anything about {classmateName}&apos;s anatomy
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="wp-ask-omni-input"
                    className="wp-input"
                    placeholder="e.g. Ventriculus sinister, carnassial tooth, ovarian bursa..."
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
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="wp-pill wp-pill--card">OMNI Clinical Desk</span>
                    <span className="wp-pill wp-pill--linda">
                      {askReply.mode === 'proxy' ? 'Proxy Grounded' : 'Offline Grounded'}
                    </span>
                  </div>
                  <p style={{ margin: 0, lineHeight: 1.5 }}>{askReply.answer}</p>
                  {askReply.citations.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {askReply.citations.map((cid) => (
                        <Button
                          key={cid}
                          variant="onCard"
                          onClick={() => {
                            setTab('catalog');
                            setFilterSystem('all');
                            setSelectedId(cid);
                          }}
                        >
                          {anatomy[cid]?.name ?? cid}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          ) : tab === 'tours' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {GUIDED_TOURS.map((tour) => {
                const done = tour.stops.filter((id) => scannedSet.has(id)).length;
                const sysMeta = SYSTEM_META[tour.system];
                return (
                  <Card key={tour.id} muted>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <strong style={{ fontFamily: 'var(--wp-font-display)', fontSize: '1.05em' }}>
                          {tour.title}
                        </strong>
                        <p style={{ margin: '2px 0 0', fontSize: '0.84em', color: 'var(--wp-card-muted)' }}>
                          {tour.subtitle}
                        </p>
                      </div>
                      <span
                        className="wp-pill wp-tabular"
                        style={{
                          background: getSystemColor(tour.system, cbSafe),
                          color: '#182130',
                          borderColor: 'rgba(24,33,48,0.2)',
                        }}
                      >
                        {sysMeta.symbol} {done}/{tour.stops.length}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                      {tour.stops.map((stopId, i) => {
                        const entry = anatomy[stopId];
                        if (!entry) return null;
                        const found = scannedSet.has(stopId);
                        return (
                          <div
                            key={stopId}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              padding: '6px 10px',
                              borderRadius: 10,
                              background: found ? '#fffdf8' : 'rgba(31,41,55,0.04)',
                              border: '1px solid rgba(196, 131, 62, 0.25)',
                            }}
                          >
                            <span style={{ fontSize: '0.88em' }}>
                              <strong>
                                {found ? '✓' : `${i + 1}.`}
                              </strong>{' '}
                              {entry.name}
                            </span>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <Button
                                variant="onCard"
                                onClick={() => {
                                  startAutopilot(entry.teleport ? stopId : entry.zone);
                                  onClose();
                                }}
                              >
                                Fly
                              </Button>
                              <Button
                                variant={found ? 'onCard' : 'primary'}
                                onClick={() => {
                                  teleport(entry.teleport ? stopId : entry.zone);
                                  onClose();
                                }}
                              >
                                Go
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : tab === 'quiz' ? (
            quizQuestions.length === 0 ? (
              <Card muted>
                <p style={{ margin: 0, color: 'var(--wp-card-muted)' }}>
                  Not enough entries in this filter to build a 4-option clinical quiz. Choose <strong>All</strong> above.
                </p>
              </Card>
            ) : quizDone ? (
              <Card muted>
                <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--wp-font-display)' }}>Quiz Complete</h3>
                <p style={{ margin: '0 0 12px', color: 'var(--wp-card-muted)' }}>
                  You answered <strong className="wp-tabular">{quizScore}/{quizQuestions.length}</strong> correctly.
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
            ) : null
          ) : tab === 'badges' ? (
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
          ) : entries.length === 0 ? (
            <Card muted>
              <p style={{ margin: 0, color: 'var(--wp-card-muted)', lineHeight: 1.5 }}>
                No structures catalogued in this body system yet. Toggle <strong>X-Ray</strong> or fly through related
                zones and tap <strong>SCAN</strong> on highlighted landmarks to log entries.
              </p>
            </Card>
          ) : activeEntry && selectedId ? (
            <Card muted>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Button variant="onCard" onClick={() => setSelectedId(null)}>
                  ← All Entries
                </Button>
                {activeEntry.teleport && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      teleport(selectedId);
                      onClose();
                    }}
                  >
                    Teleport Here
                  </Button>
                )}
              </div>
              <h3 style={{ margin: 0, fontFamily: 'var(--wp-font-display)' }}>{activeEntry.name}</h3>
              {activeEntry.latin && (
                <div style={{ fontStyle: 'italic', color: 'var(--wp-card-muted)', marginTop: 2 }}>{activeEntry.latin}</div>
              )}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                <span
                  className="wp-pill"
                  style={{
                    background: getSystemColor(activeEntry.system, cbSafe),
                    color: '#182130',
                    borderColor: 'rgba(24,33,48,0.2)',
                  }}
                >
                  {SYSTEM_META[activeEntry.system].symbol} {SYSTEM_META[activeEntry.system].label}
                </span>
                <span className="wp-pill wp-pill--card" style={{ textTransform: 'capitalize' }}>
                  {activeEntry.zone.replace(/_/g, ' ')}
                </span>
              </div>
              <p style={{ margin: '10px 0 0', lineHeight: 1.5 }}>{activeEntry.function}</p>
              {activeEntry.funFact && (
                <p style={{ margin: '10px 0 0', fontSize: '0.9em', color: 'var(--wp-card-muted)', lineHeight: 1.45 }}>
                  <strong style={{ color: 'var(--wp-card-ink)' }}>Clinical Note:</strong> {activeEntry.funFact}
                </p>
              )}
            </Card>
          ) : (
            <div className="wp-grid">
              {entries.map(([id, entry]) => {
                const found = scannedSet.has(id);
                const meta = SYSTEM_META[entry.system];
                return (
                  <div
                    key={id}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      border: '1.5px solid rgba(196, 131, 62, 0.35)',
                      background: found ? '#fffdf8' : 'var(--wp-card-surface-alt)',
                      opacity: found ? 1 : 0.72,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontFamily: 'var(--wp-font-display)', fontSize: '0.98em' }}>
                        {found ? entry.name : 'Undiscovered Structure'}
                      </strong>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          flexShrink: 0,
                          background: getSystemColor(entry.system, cbSafe),
                          border: '1px solid rgba(0,0,0,0.25)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.68em',
                          color: '#182130',
                        }}
                        title={meta.label}
                      >
                        {meta.symbol}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82em', color: 'var(--wp-card-muted)', textTransform: 'capitalize' }}>
                      {found && entry.latin ? <em>{entry.latin} · </em> : null}
                      {entry.zone.replace(/_/g, ' ')}
                    </div>
                    {found && (
                      <div style={{ marginTop: 4, display: 'flex', gap: 6 }}>
                        <Button variant="onCard" onClick={() => setSelectedId(id)}>
                          View Card
                        </Button>
                        {entry.teleport && (
                          <Button
                            variant="primary"
                            onClick={() => {
                              teleport(id);
                              onClose();
                            }}
                          >
                            Go
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
