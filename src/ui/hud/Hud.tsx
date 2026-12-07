import { useEffect, useRef, useState } from 'react';
import { loadClassmate } from '../../data/loader';
import type { DialogueFile } from '../../data/types';
import { useSession, useSettings, type TeleportResult } from '../../state';
import { Button, Modal, useColorBlindSafe } from '../kit';
import { FieldJournal } from './FieldJournal';
import { Minimap } from './Minimap';
import { PitchYawPad } from './PitchYawPad';
import { ScanCard } from './ScanCard';
import { SystemLegendBadge, SystemOverlayPanel } from './SystemOverlayPanel';
import { TeleportModal } from './TeleportModal';
import { VirtualJoystick } from './VirtualJoystick';
import { formatBusLength, getZoneDefaultSpeed, getZoneScaleRange } from './zoneSize';

function formatTeleportMessage(res: TeleportResult): string {
  if (res.unbuiltZone) {
    const place = res.region ?? res.unbuiltZone.replace(/_/g, ' ');
    return `Interior not mapped yet. Parked outside the ${place}.`;
  }
  if (!res.ok) {
    if (res.reason === 'not-teleportable') return 'That landmark does not support direct teleport.';
    if (res.reason === 'no-region') return 'No minimap region found for that target.';
    return 'Unable to teleport to that target.';
  }
  return `Arrived at ${res.target.replace(/_/g, ' ')}.`;
}

export function Hud() {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const scenarioId = useSession((s) => s.scenarioId) ?? 'cafeteria';
  const zoneId = useSession((s) => s.zoneId);
  const cameraMode = useSession((s) => s.cameraMode);
  const speed = useSession((s) => s.speed);
  const busScale = useSession((s) => s.busScale);
  const paused = useSession((s) => s.paused);
  const lastScan = useSession((s) => s.lastScan);
  const autopilot = useSession((s) => s.autopilot);
  const busAttitude = useSession((s) => s.busAttitude);
  const portalHint = useSession((s) => s.portalHint);
  const autoLevel = useSession((s) => s.autoLevel);
  const holdingLevel = useSession((s) => s.holdingLevel);

  const setCameraMode = useSession((s) => s.setCameraMode);
  const setSpeed = useSession((s) => s.setSpeed);
  const setBusScale = useSession((s) => s.setBusScale);
  const setInput = useSession((s) => s.setInput);
  const requestScan = useSession((s) => s.requestScan);
  const setPaused = useSession((s) => s.setPaused);
  const cancelAutopilot = useSession((s) => s.cancelAutopilot);
  const resetFreeLook = useSession((s) => s.resetFreeLook);
  const toggleAutoLevel = useSession((s) => s.toggleAutoLevel);
  const setHoldingLevel = useSession((s) => s.setHoldingLevel);
  const goTo = useSession((s) => s.goTo);

  const textScale = useSettings((s) => s.textScale);
  const subtitles = useSettings((s) => s.subtitles);
  const [cbSafe] = useColorBlindSafe();

  const [showJournal, setShowJournal] = useState(false);
  const [showTeleport, setShowTeleport] = useState(false);
  const [showXray, setShowXray] = useState(false);
  const [teleportNotice, setTeleportNotice] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<DialogueFile | null>(null);
  const [commentary, setCommentary] = useState<string | null>(null);
  const prevZoneRef = useRef(zoneId);
  const lastLineRef = useRef<string | null>(null);
  const lvlPressRef = useRef(0);

  const sizeRange = getZoneScaleRange(zoneId);
  const clampedBusScale = Math.min(sizeRange.max, Math.max(sizeRange.min, busScale));

  const setAlt = (altitude: -1 | 0 | 1) => setInput({ altitude });
  const setBoost = (boost: boolean) => setInput({ boost });

  useEffect(() => {
    if (busScale < sizeRange.min || busScale > sizeRange.max) {
      setBusScale(clampedBusScale);
    }
  }, [zoneId, busScale, sizeRange.min, sizeRange.max, clampedBusScale, setBusScale]);

  useEffect(() => {
    if (zoneId === prevZoneRef.current) return;
    prevZoneRef.current = zoneId;
    const minSpeed = getZoneDefaultSpeed(zoneId);
    if (minSpeed !== null && useSession.getState().speed < minSpeed) {
      setSpeed(minSpeed);
    }
  }, [zoneId, setSpeed]);

  useEffect(() => {
    return () => {
      setInput({ altitude: 0, boost: false });
      setHoldingLevel(false);
    };
  }, [setInput, setHoldingLevel]);

  useEffect(() => {
    if (!showJournal && !showTeleport && !showXray) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setShowJournal(false);
      setShowTeleport(false);
      setShowXray(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showJournal, showTeleport, showXray]);

  useEffect(() => {
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (active) setDialogue(loaded.dialogue);
      })
      .catch(() => {
        if (active) setDialogue(null);
      });
    return () => {
      active = false;
    };
  }, [classmateId]);

  useEffect(() => {
    if (!dialogue?.omni || !subtitles) return;
    const key = zoneId === 'exterior' ? `scenario:${scenarioId}` : `enterZone:${zoneId}`;
    const pool = dialogue.omni[key] ?? dialogue.omni[`enterZone:${zoneId}`];
    if (!pool || pool.length === 0) return;
    const filtered = pool.length > 1 ? pool.filter((l) => l !== lastLineRef.current) : pool;
    const line = filtered[Math.floor(Math.random() * filtered.length)] ?? pool[0]!;
    lastLineRef.current = line;
    const timerShow = setTimeout(() => setCommentary(line), 0);
    const timerHide = setTimeout(() => setCommentary(null), 5500);
    return () => {
      clearTimeout(timerShow);
      clearTimeout(timerHide);
    };
  }, [dialogue, zoneId, scenarioId, subtitles]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useSession.subscribe((state, prev) => {
      if (state.lastTeleport && state.lastTeleport !== prev.lastTeleport) {
        setTeleportNotice(formatTeleportMessage(state.lastTeleport));
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setTeleportNotice(null), 3200);
      } else if (state.autopilot && state.autopilot !== prev.autopilot && state.autopilot.phase !== 'flying') {
        const ap = state.autopilot;
        const msg =
          ap.phase === 'arrived'
            ? `Autopilot arrived at ${ap.label}.`
            : ap.phase === 'cancelled'
              ? 'Autopilot disengaged — manual control active.'
              : 'Autopilot could not route to that target.';
        setTeleportNotice(msg);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setTeleportNotice(null), 3200);
      }
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <div
      className="wp-hud"
      data-cb={cbSafe ? 'true' : undefined}
      style={{ ['--wp-text-scale' as string]: String(textScale) }}
    >
      {/* Non-interactive center reticle */}
      <div className="wp-hud-crosshair" aria-hidden="true" />

      {/* Top Bar */}
      <div className="wp-hud-top">
        <div className="wp-hud-top-left wp-hud-interactive">
          <Button variant="secondary" ariaLabel="Pause menu" onClick={() => setPaused(true)}>
            ☰
          </Button>
          <span
            className="wp-pill wp-hud-zone-pill"
            style={{
              background: 'var(--wp-hud-surface)',
              borderColor: 'var(--wp-hud-border)',
              color: 'var(--wp-hud-ink)',
              textTransform: 'capitalize',
            }}
          >
            {zoneId.replace(/_/g, ' ')} · {scenarioId}
          </span>
        </div>

        <div className="wp-hud-top-actions wp-hud-interactive">
          <Button variant="secondary" ariaLabel="Open X-Ray overlay" onClick={() => setShowXray(true)}>
            X-Ray
          </Button>
          <Button variant="secondary" ariaLabel="Open Field Journal" onClick={() => setShowJournal(true)}>
            Journal
          </Button>
          <Button variant="secondary" ariaLabel="Open Teleport Map" onClick={() => setShowTeleport(true)}>
            Map
          </Button>
          <Button
            variant="secondary"
            ariaLabel="Toggle camera view"
            onClick={() => setCameraMode(cameraMode === 'third' ? 'first' : 'third')}
          >
            {cameraMode === 'third' ? '3rd' : '1st'}
          </Button>
        </div>
      </div>

      {/* Top-right compact 2D body minimap */}
      <div className="wp-hud-minimap-wrap">
        <Minimap onExpand={() => setShowTeleport(true)} />
      </div>

      {/* Left Compact Sliders (Size + Speed) */}
      <div className="wp-hud-left-rail wp-hud-interactive">
        <label className="wp-hud-slider-card">
          <span className="wp-hud-slider-head">
            <span>Size</span>
            <span className="wp-tabular" style={{ color: 'var(--wp-accent-scanner)' }}>
              {formatBusLength(clampedBusScale)}
            </span>
          </span>
          <input
            type="range"
            className="wp-slider"
            aria-label="Omnibus size"
            aria-valuetext={formatBusLength(clampedBusScale)}
            min={sizeRange.min}
            max={sizeRange.max}
            step={0.005}
            value={clampedBusScale}
            onChange={(e) => setBusScale(Number(e.target.value))}
          />
        </label>

        <label className="wp-hud-slider-card">
          <span className="wp-hud-slider-head">
            <span>Speed</span>
            <span className="wp-tabular" style={{ color: 'var(--wp-accent-primary)' }}>
              {Math.round(speed * 100)}%
            </span>
          </span>
          <input
            type="range"
            className="wp-slider"
            aria-label="Flight speed"
            min={0}
            max={1}
            step={0.02}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
      </div>

      {/* Bottom-left Virtual Joystick */}
      <VirtualJoystick />

      {/* Bottom-right compact flight action cluster (keeps center canvas clear for look-drag) */}
      <div className="wp-hud-right-controls">
        <div className="wp-hud-attitude-pill wp-tabular" aria-label="Omnibus pitch and yaw attitude">
          <span>P {busAttitude.pitchDeg >= 0 ? `+${busAttitude.pitchDeg}` : busAttitude.pitchDeg}°</span>
          <span>·</span>
          <span>Y {busAttitude.yawDeg}°</span>
        </div>

        <div className="wp-hud-alt-group wp-hud-interactive">
          <button
            type="button"
            className={`wp-btn wp-btn--secondary${autoLevel || holdingLevel ? ' wp-btn--active' : ''}`}
            aria-label="Level horizon"
            aria-pressed={autoLevel}
            title="Hold to level ship rotation, or tap to toggle auto-level (R)"
            onPointerDown={() => {
              lvlPressRef.current = performance.now();
              setHoldingLevel(true);
            }}
            onPointerUp={() => {
              setHoldingLevel(false);
              if (lvlPressRef.current > 0 && performance.now() - lvlPressRef.current < 260) {
                toggleAutoLevel();
              }
              lvlPressRef.current = 0;
            }}
            onPointerCancel={() => {
              setHoldingLevel(false);
              lvlPressRef.current = 0;
            }}
            onPointerLeave={() => {
              setHoldingLevel(false);
            }}
          >
            {autoLevel || holdingLevel ? 'Lvl ●' : 'Lvl'}
          </button>
          <button
            type="button"
            className="wp-btn wp-btn--secondary"
            aria-label="Ascend"
            onPointerDown={() => setAlt(1)}
            onPointerUp={() => setAlt(0)}
            onPointerCancel={() => setAlt(0)}
            onPointerLeave={() => setAlt(0)}
          >
            ▲ Up
          </button>
          <button
            type="button"
            className="wp-btn wp-btn--secondary"
            aria-label="Descend"
            onPointerDown={() => setAlt(-1)}
            onPointerUp={() => setAlt(0)}
            onPointerCancel={() => setAlt(0)}
            onPointerLeave={() => setAlt(0)}
          >
            ▼ Dn
          </button>
        </div>

        <div className="wp-hud-bottom-row wp-hud-interactive">
          <PitchYawPad />
          <button
            type="button"
            className="wp-btn wp-btn--secondary"
            aria-label="Boost speed"
            onPointerDown={() => setBoost(true)}
            onPointerUp={() => setBoost(false)}
            onPointerCancel={() => setBoost(false)}
            onPointerLeave={() => setBoost(false)}
          >
            Boost
          </button>
          <button type="button" className="wp-hud-scan-btn" aria-label="Scan target" onClick={() => requestScan()}>
            SCAN
          </button>
        </div>
      </div>

      {/* Active X-Ray Legend Pill */}
      <SystemLegendBadge />

      {/* Active Autopilot Bar + Unlocked Free-Look Controls */}
      {autopilot?.phase === 'flying' && !showJournal && !showTeleport && !showXray && (
        <div className="wp-autopilot-bar wp-hud-interactive" role="status" aria-live="polite">
          <span className="wp-pill">Autopilot</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              To {autopilot.label}
            </div>
            <div style={{ fontSize: '0.84em', color: 'var(--wp-hud-muted)' }}>
              360° Free-Look unlocked · Speed adjustable
            </div>
          </div>
          <Button variant="secondary" ariaLabel="Re-center camera" onClick={() => resetFreeLook()}>
            Center
          </Button>
          <Button variant="primary" ariaLabel="Cancel autopilot" onClick={() => cancelAutopilot()}>
            Stop
          </Button>
        </div>
      )}

      {/* Live OMNI Scenario / Zone Commentary Banner (gated by Settings.subtitles) */}
      {subtitles && commentary && !lastScan && autopilot?.phase !== 'flying' && !showJournal && !showTeleport && !showXray && (
        <div className="wp-commentary-banner wp-hud-interactive" role="status" aria-live="polite">
          <span className="wp-pill">OMNI</span>
          <span style={{ flex: 1, lineHeight: 1.38 }}>{commentary}</span>
          <button
            type="button"
            aria-label="Dismiss OMNI commentary"
            onClick={() => setCommentary(null)}
            style={{
              border: 'none',
              background: 'rgba(255,255,255,0.12)',
              color: 'var(--wp-hud-ink)',
              borderRadius: 999,
              minWidth: 26,
              minHeight: 26,
              cursor: 'pointer',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Teleport Outcome / Portal Size Hint Toast */}
      {(teleportNotice ?? portalHint) && (
        <div className="wp-teleport-toast" role="status" aria-live="polite">
          {teleportNotice ?? portalHint}
        </div>
      )}

      {/* G2.1 Full Scan Card + Miss Feedback */}
      <ScanCard />

      {/* G3.4 X-Ray System Overlay Modal */}
      <SystemOverlayPanel open={showXray} onClose={() => setShowXray(false)} />

      {/* G2.2 Field Journal Modal */}
      <FieldJournal open={showJournal} onClose={() => setShowJournal(false)} />

      {/* G2.4 Full-Screen Body Map & Teleport Modal */}
      <TeleportModal open={showTeleport} onClose={() => setShowTeleport(false)} />

      {/* Pause Modal */}
      <Modal open={paused} title="Flight Paused" onClose={() => setPaused(false)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Button variant="primary" fullWidth onClick={() => setPaused(false)}>
            Resume Exploration
          </Button>
          <Button
            variant="onCard"
            fullWidth
            onClick={() => {
              setPaused(false);
              goTo('scenarioSelect');
            }}
          >
            Change Scenario
          </Button>
          <Button
            variant="onCard"
            fullWidth
            onClick={() => {
              setPaused(false);
              goTo('menu');
            }}
          >
            Main Menu
          </Button>
        </div>
      </Modal>
    </div>
  );
}
