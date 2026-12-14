import {GravityControl} from './GravityControl';
import { useEffect, useRef, useState } from 'react';
import { loadClassmate } from '../../data/loader';
import type { DialogueFile, ScenarioId } from '../../data/types';
import { eventLines, LinePicker } from '../../game/systems/dialogue';
import {
  isMarisSleeping,
  marisRoutineStore,
  sampleMarisRoutine,
  type MarisRoutineActivity,
} from '../../game/systems/marisRoutine';
import { useSession, useSettings, useProgress, type TeleportResult } from '../../state';
import { Button, Modal, Toggle } from '../kit';
import { SettingsControls } from '../menus/SettingsControls';
import { AtlasModal } from './AtlasModal';
import { DialogueChat } from './DialogueChat';
import { buildDialogueMessage } from './dialogueFeed';
import { Minimap } from './Minimap';
import { useIdleChatter } from './useIdleChatter';
import { PitchYawPad } from './PitchYawPad';
import { ScanCard } from './ScanCard';
import { VirtualJoystick } from './VirtualJoystick';
import { getZoneDefaultSpeed, getZoneScaleRange, formatBusLength } from './zoneSize';

function formatTeleportMessage(res: TeleportResult): string {
  if (res.unbuiltZone && res.ok) {
    const place = res.region ?? res.unbuiltZone.replace(/_/g, ' ');
    return `Interior not mapped yet. Parked outside the ${place}.`;
  }
  if (!res.ok) {
    if (res.reason === 'undiscovered') {
      return 'Discover that area via Manual flight or Autopilot first (or enable Debug Unlock in Settings).';
    }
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
  const autopilot = useSession((s) => s.autopilot);
  const nextZone = autopilot?.zonePath[(autopilot?.zonePath.indexOf(zoneId) ?? -1) + 1];
  const busAttitude = useSession((s) => s.busAttitude);
  const portalHint = useSession((s) => s.portalHint);
  const autoLevel = useSession((s) => s.autoLevel);
  const holdingLevel = useSession((s) => s.holdingLevel);
  const uiHidden = useSession((s) => s.uiHidden);
  const headlampOn = useSession((s) => s.headlampOn);
  const lastScan = useSession((s) => s.lastScan);
  const entranceHint = useSession((s) => s.entranceHint);
  const photoMode = useSession((s) => s.photoMode);
  const photoFov = useSession((s) => s.photoFov);
  const photoHideBus = useSession((s) => s.photoHideBus);
  const photoUiHidden = useSession((s) => s.photoUiHidden);
  const completion = useProgress((p) => p.completion);

  const setCameraMode = useSession((s) => s.setCameraMode);
  const setSpeed = useSession((s) => s.setSpeed);
  const setBusScale = useSession((s) => s.setBusScale);
  const setInput = useSession((s) => s.setInput);
  const requestScan = useSession((s) => s.requestScan);
  const triggerEntrancePulse = useSession((s) => s.triggerEntrancePulse);
  const setEntranceHint = useSession((s) => s.setEntranceHint);
  const setPaused = useSession((s) => s.setPaused);
  const autoTour = useSession((s) => s.autoTour);
  const cancelAutopilot = useSession((s) => s.cancelAutopilot);
  const stopAutoTour = useSession((s) => s.stopAutoTour);
  const skipAutoTourStop = useSession((s) => s.skipAutoTourStop);
  const resetFreeLook = useSession((s) => s.resetFreeLook);
  const toggleAutoLevel = useSession((s) => s.toggleAutoLevel);
  const setHoldingLevel = useSession((s) => s.setHoldingLevel);
  const setUiHidden = useSession((s) => s.setUiHidden);
  const toggleUiHidden = useSession((s) => s.toggleUiHidden);
  const toggleHeadlamp = useSession((s) => s.toggleHeadlamp);
  const setPhotoMode = useSession((s) => s.setPhotoMode);
  const setPhotoFov = useSession((s) => s.setPhotoFov);
  const setPhotoHideBus = useSession((s) => s.setPhotoHideBus);
  const setPhotoUiHidden = useSession((s) => s.setPhotoUiHidden);
  const pushDialogue = useSession((s) => s.pushDialogue);
  const goTo = useSession((s) => s.goTo);

  const textScale = useSettings((s) => s.textScale);
  const uiScale = useSettings((s) => s.uiScale) ?? 1;
  const showCrosshair = useSettings((s) => s.showCrosshair) ?? true;
  const hideBusInCleanView = useSettings((s) => s.hideBusInCleanView);
  const setSettings = useSettings((s) => s.set);

  const [showAtlas, setShowAtlas] = useState(false);
  const [showCleanViewSettings, setShowCleanViewSettings] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [teleportNotice, setTeleportNotice] = useState<string | null>(null);
  const [dialogue, setDialogue] = useState<DialogueFile | null>(null);
  const [classmateName, setClassmateName] = useState('Linda');
  const [sizeScale, setSizeScale] = useState(1);
  const prevZoneRef = useRef(zoneId);
  const prevContextRef = useRef<{ zoneId: string; scenarioId: string } | null>(null);
  const pickerRef = useRef(new LinePicker());
  useIdleChatter({ dialogue, pickerRef, classmateId, classmateName, scenarioId });
  const lvlPressRef = useRef(0);
  const hideHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideLongPressRef = useRef(false);
  const scanHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanLongPressRef = useRef(false);
  const [photoFlash, setPhotoFlash] = useState(false);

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
    if (!entranceHint) return;
    const t = setTimeout(() => setEntranceHint(null), 3200);
    return () => clearTimeout(t);
  }, [entranceHint, setEntranceHint]);

  useEffect(() => {
    return () => {
      setInput({ altitude: 0, boost: false });
      setHoldingLevel(false);
      if (hideHoldTimerRef.current) clearTimeout(hideHoldTimerRef.current);
      if (scanHoldTimerRef.current) clearTimeout(scanHoldTimerRef.current);
    };
  }, [setInput, setHoldingLevel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const editing =
        target !== null &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        if (showAtlas || showCleanViewSettings || showSettings) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setShowAtlas(false);
          setShowCleanViewSettings(false);
          setShowSettings(false);
          return;
        }
        if (photoMode) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setPhotoMode(false);
          return;
        }
        if (uiHidden) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setUiHidden(false);
        }
        return;
      }

      if (!editing && !e.metaKey && !e.ctrlKey && !e.altKey && e.code === 'KeyH') {
        e.preventDefault();
        toggleUiHidden();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showAtlas, showCleanViewSettings, showSettings, photoMode, uiHidden, setPhotoMode, setUiHidden, toggleUiHidden]);

  useEffect(() => {
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (!active) return;
        setDialogue(loaded.dialogue);
        setClassmateName(loaded.config.displayName || 'Linda');
        setSizeScale(loaded.config.sizeScale ?? 1);
      })
      .catch(() => {
        if (active) setDialogue(null);
      });
    return () => {
      active = false;
    };
  }, [classmateId]);

  useEffect(() => {
    if (!dialogue) return;
    const typedScenario = scenarioId as ScenarioId;
    const prevCtx = prevContextRef.current;
    const returningToExterior = Boolean(prevCtx && prevCtx.scenarioId === scenarioId && prevCtx.zoneId !== 'exterior');
    prevContextRef.current = { zoneId, scenarioId };
    const primaryKey =
      zoneId === 'exterior' ? (returningToExterior ? 'enterZone:exterior' : `scenario:${scenarioId}`) : `enterZone:${zoneId}`;
    const hasPrimary = Boolean(
      dialogue.omni?.[primaryKey] ||
        dialogue.classmate?.[primaryKey] ||
        dialogue.classmateUnaware?.[primaryKey] ||
        dialogue.classmateUnaware?.[`${primaryKey}@${scenarioId}`],
    );
    const key = hasPrimary ? primaryKey : `enterZone:${zoneId}`;
    const sleeping = isMarisSleeping(classmateId, typedScenario);
    const { omniLine, classmateLine } = eventLines(pickerRef.current, dialogue, key, {
      scenarioId: typedScenario,
      sleeping,
    });

    if (omniLine) {
      pushDialogue(
        buildDialogueMessage({
          speaker: 'omni',
          classmateId,
          classmateName,
          eventKey: key,
          scenarioId: typedScenario,
          text: omniLine,
        }),
      );
    }

    if (!classmateLine) return;
    const replyTimer = setTimeout(() => {
      pushDialogue(
        buildDialogueMessage({
          speaker: 'classmate',
          classmateId,
          classmateName,
          eventKey: key,
          scenarioId: typedScenario,
          text: classmateLine,
          sleeping,
        }),
      );
    }, 1050);
    return () => clearTimeout(replyTimer);
  }, [dialogue, zoneId, scenarioId, classmateId, classmateName, pushDialogue]);

  const lastMarisActivityRef = useRef<MarisRoutineActivity | null>(null);
  useEffect(() => {
    if (classmateId !== 'maris' || scenarioId !== 'whole_day' || zoneId !== 'exterior' || !dialogue) {
      lastMarisActivityRef.current = null;
      return;
    }
    lastMarisActivityRef.current = sampleMarisRoutine(marisRoutineStore.getState().hour).activity;
    let replyTimer: ReturnType<typeof setTimeout> | undefined;
    const unsub = marisRoutineStore.subscribe((state) => {
      const sample = sampleMarisRoutine(state.hour);
      if (sample.activity === lastMarisActivityRef.current) return;
      lastMarisActivityRef.current = sample.activity;
      const activityKey = `phase:${sample.activity}`;
      const phaseKey = `phase:${sample.phase}`;
      const hasActivity = Boolean(
        dialogue.omni?.[activityKey] ||
          dialogue.classmateUnaware?.[activityKey] ||
          dialogue.classmateUnaware?.[`${activityKey}@whole_day`],
      );
      const key = hasActivity ? activityKey : phaseKey;
      const sleeping = sample.eyesClosed;
      const { omniLine, classmateLine } = eventLines(pickerRef.current, dialogue, key, {
        scenarioId: 'whole_day',
        sleeping,
      });
      if (omniLine) {
        pushDialogue(
          buildDialogueMessage({
            speaker: 'omni',
            classmateId,
            classmateName,
            eventKey: key,
            scenarioId: 'whole_day',
            text: omniLine,
          }),
        );
      }
      if (classmateLine) {
        if (replyTimer) clearTimeout(replyTimer);
        replyTimer = setTimeout(() => {
          pushDialogue(
            buildDialogueMessage({
              speaker: 'classmate',
              classmateId,
              classmateName,
              eventKey: key,
              scenarioId: 'whole_day',
              text: classmateLine,
              sleeping,
            }),
          );
        }, 950);
      }
    });
    return () => {
      unsub();
      if (replyTimer) clearTimeout(replyTimer);
    };
  }, [dialogue, zoneId, scenarioId, classmateId, classmateName, pushDialogue]);

  useEffect(() => {
    let noticeTimer: ReturnType<typeof setTimeout> | undefined;
    let scanReplyTimer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useSession.subscribe((state, prev) => {
      const curClassmateId = state.classmateId ?? 'linda';
      const curScenario = state.scenarioId ?? 'cafeteria';

      if (state.lastScan && state.lastScan !== prev.lastScan) {
        const scan = state.lastScan;
        pushDialogue(
          buildDialogueMessage({
            speaker: 'omni',
            classmateId: curClassmateId,
            classmateName,
            eventKey: 'scan:hit',
            scenarioId: curScenario,
            text: scan.omniLine,
          }),
        );
        if (scan.lindaLine) {
          if (scanReplyTimer) clearTimeout(scanReplyTimer);
          const lindaText = scan.lindaLine;
          const sleeping = isMarisSleeping(curClassmateId, curScenario);
          scanReplyTimer = setTimeout(() => {
            pushDialogue(
              buildDialogueMessage({
                speaker: 'classmate',
                classmateId: curClassmateId,
                classmateName,
                eventKey: sleeping ? 'scan:sleep' : 'scan:hit',
                scenarioId: curScenario,
                text: lindaText,
                sleeping,
              }),
            );
          }, 850);
        }
      }

      if (state.lastTeleport && state.lastTeleport !== prev.lastTeleport) {
        const msg = formatTeleportMessage(state.lastTeleport);
        setTeleportNotice(msg);
        pushDialogue(
          buildDialogueMessage({
            speaker: 'omni',
            classmateId: curClassmateId,
            classmateName,
            eventKey: state.lastTeleport.ok ? 'teleport' : 'portalHint',
            scenarioId: curScenario,
            text: msg,
          }),
        );
        if (noticeTimer) clearTimeout(noticeTimer);
        noticeTimer = setTimeout(() => setTeleportNotice(null), 3200);
      } else if (state.autopilot && state.autopilot !== prev.autopilot && state.autopilot.phase !== 'flying') {
        const ap = state.autopilot;
        const msg =
          ap.phase === 'arrived'
            ? ap.reason === 'manual-aim'
              ? `Near ${ap.label}. Centre the target before scanning.`
              : ap.reason === 'scan-ready'
                ? `${ap.label} in sight. Tap Scan.`
                : `Arrived at ${ap.label}.`
            : ap.phase === 'cancelled'
              ? 'Autopilot disengaged — manual control active.'
              : 'Autopilot could not route to that target.';
        setTeleportNotice(msg);
        pushDialogue(
          buildDialogueMessage({
            speaker: 'omni',
            classmateId: curClassmateId,
            classmateName,
            eventKey: `autopilot:${ap.phase}`,
            scenarioId: curScenario,
            text: msg,
          }),
        );
        if (noticeTimer) clearTimeout(noticeTimer);
        noticeTimer = setTimeout(() => setTeleportNotice(null), 3200);
      }
    });
    return () => {
      unsub();
      if (noticeTimer) clearTimeout(noticeTimer);
      if (scanReplyTimer) clearTimeout(scanReplyTimer);
    };
  }, [classmateName, pushDialogue]);

  const cancelHideHold = () => {
    if (hideHoldTimerRef.current) {
      clearTimeout(hideHoldTimerRef.current);
      hideHoldTimerRef.current = null;
    }
  };

  const cancelScanHold = () => {
    if (scanHoldTimerRef.current) {
      clearTimeout(scanHoldTimerRef.current);
      scanHoldTimerRef.current = null;
    }
  };

  const capturePhoto = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `wanderpaw-${zoneId}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } catch {
        /* ignore screenshot restriction errors */
      }
    }
    setPhotoFlash(true);
    setTimeout(() => setPhotoFlash(false), 260);
  };

  if (photoMode) {
    return (
      <div
        className="wp-hud"
        style={{
          ['--wp-text-scale' as string]: String(textScale),
          ['--wp-ui-scale' as string]: String(uiScale),
        }}
      >
        {photoFlash && <div className="wp-photo-flash" aria-hidden="true" />}
        {photoUiHidden ? (
          <div className="wp-hud-top">
            <div className="wp-hud-top-left wp-hud-interactive">
              <Button variant="secondary" ariaLabel="Show Photo Mode controls" onClick={() => setPhotoUiHidden(false)}>
                📷 UI
              </Button>
            </div>
          </div>
        ) : (
          <div className="wp-photo-bar wp-hud-interactive" role="region" aria-label="Photo Mode controls">
            <label className="wp-photo-fov">
              <span>FOV {photoFov}°</span>
              <input
                type="range"
                className="wp-slider"
                aria-label="Photo FOV"
                min={28}
                max={95}
                step={1}
                value={photoFov}
                onChange={(e) => setPhotoFov(Number(e.target.value))}
              />
            </label>
            <Button
              variant="secondary"
              ariaLabel="Toggle bus visibility in photo"
              onClick={() => setPhotoHideBus(!photoHideBus)}
            >
              {photoHideBus ? 'Show Bus' : 'Hide Bus'}
            </Button>
            <Button variant="secondary" ariaLabel="Hide Photo Mode controls" onClick={() => setPhotoUiHidden(true)}>
              Hide
            </Button>
            <Button variant="primary" ariaLabel="Capture screenshot" onClick={capturePhoto}>
              Snap
            </Button>
            <Button variant="secondary" ariaLabel="Exit Photo Mode" onClick={() => setPhotoMode(false)}>
              Exit
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`wp-hud${uiHidden ? ' wp-hud--clean' : ''}`}
      style={{
        ['--wp-text-scale' as string]: String(textScale),
        ['--wp-ui-scale' as string]: String(uiScale),
      }}
    >
      {/* Non-interactive center reticle */}
      {showCrosshair && <div className="wp-hud-crosshair wp-hud-clean-hide" aria-hidden="true" />}

      {/* Top Bar */}
      <div className="wp-hud-top">
        <div className="wp-hud-top-left wp-hud-interactive">
          <span className="wp-hud-clean-hide">
            <Button variant="secondary" ariaLabel="Pause menu" onClick={() => setPaused(true)}>
              ☰
            </Button>
          </span>
          <button
            type="button"
            className={`wp-btn wp-btn--secondary wp-hide-ui-btn${uiHidden ? ' wp-hide-ui-btn--ghost' : ''}`}
            aria-label={uiHidden ? 'Show UI (hold for options)' : 'Hide UI (hold for options)'}
            aria-pressed={uiHidden}
            title="Tap to hide/show UI · Hold for Clean View options (H)"
            onPointerDown={() => {
              hideLongPressRef.current = false;
              cancelHideHold();
              hideHoldTimerRef.current = setTimeout(() => {
                hideLongPressRef.current = true;
                setShowCleanViewSettings(true);
              }, 420);
            }}
            onPointerUp={cancelHideHold}
            onPointerCancel={cancelHideHold}
            onPointerLeave={cancelHideHold}
            onContextMenu={(e) => {
              e.preventDefault();
              cancelHideHold();
              setShowCleanViewSettings(true);
            }}
            onClick={() => {
              cancelHideHold();
              if (hideLongPressRef.current) {
                hideLongPressRef.current = false;
                return;
              }
              toggleUiHidden();
            }}
          >
            {uiHidden ? 'UI' : 'Hide'}
          </button>
          <span
            className="wp-pill wp-hud-zone-pill wp-hud-clean-hide"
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

        <div className="wp-hud-top-actions wp-hud-interactive wp-hud-clean-hide">
          <button
            type="button"
            className={`wp-btn wp-btn--secondary${headlampOn ? ' wp-btn--active' : ''}`}
            aria-label="Toggle bus headlamp"
            aria-pressed={headlampOn}
            title="Toggle Omnibus headlamp (G)"
            onClick={() => toggleHeadlamp()}
          >
            {headlampOn ? '☀ Lamp' : '☾ Lamp'}
          </button>
          <Button variant="secondary" ariaLabel="Open Body Atlas" onClick={() => setShowAtlas(true)}>
            Atlas · {Math.round(completion(classmateId) * 100)}%
          </Button>
          <Button variant="secondary" ariaLabel="Open Photo Mode" onClick={() => setPhotoMode(true)}>
            📷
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
      <div className="wp-hud-minimap-wrap wp-hud-clean-hide">
        <Minimap onExpand={() => setShowAtlas(true)} />
      </div>

      {/* Left Compact Sliders (Size + Speed) */}
      <div className="wp-hud-left-rail wp-hud-interactive wp-hud-clean-hide">
        <label className="wp-hud-slider-card">
          <span className="wp-hud-slider-head">
            <span>Size</span>
            <span className="wp-tabular" style={{ color: 'var(--wp-accent-scanner)' }}>
              {formatBusLength(clampedBusScale, zoneId, sizeScale)}
            </span>
          </span>
          <input
            type="range"
            className="wp-slider"
            aria-label="Omnibus size"
            aria-valuetext={formatBusLength(clampedBusScale, zoneId, sizeScale)}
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
            max={2}
            step={0.02}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
        <GravityControl/>
      </div>

      {/* Bottom-left Virtual Joystick */}
      <div className="wp-hud-clean-hide">
        <VirtualJoystick />
      </div>

      {/* Bottom-right compact flight action cluster (keeps center canvas clear for look-drag) */}
      <div className="wp-hud-right-controls wp-hud-clean-hide">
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
          <button
            type="button"
            className="wp-hud-scan-btn"
            aria-label="Scan target"
            title="Tap to scan anatomy or entrance destination · Hold to highlight all nearby entrances (F)"
            onPointerDown={() => {
              scanLongPressRef.current = false;
              cancelScanHold();
              scanHoldTimerRef.current = setTimeout(() => {
                scanLongPressRef.current = true;
                triggerEntrancePulse();
              }, 320);
            }}
            onPointerUp={cancelScanHold}
            onPointerCancel={cancelScanHold}
            onPointerLeave={cancelScanHold}
            onClick={() => {
              cancelScanHold();
              if (scanLongPressRef.current) {
                scanLongPressRef.current = false;
                return;
              }
              requestScan();
            }}
          >
            SCAN
          </button>
        </div>
      </div>

      {/* Active Autopilot / Automatic Tour Bar + Unlocked Free-Look Controls */}
      {!uiHidden && (autopilot?.phase === 'flying' || autoTour?.active) && !showAtlas && (
        <div className="wp-autopilot-bar wp-hud-interactive" role="status" aria-live="polite">
          <span className="wp-pill">
            {autoTour?.active
              ? `Auto-Tour ${autoTour.currentIndex + 1}/${autoTour.stops.length}`
              : 'Autopilot'}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {autoTour?.active && autoTour.stage === 'scanning'
                ? `Scanning ${autoTour.currentLabel}`
                : autoTour?.active && autoTour.stage === 'waiting_dialogue'
                  ? `Listening · ${autoTour.currentLabel}`
                  : `To ${autoTour?.active ? autoTour.currentLabel : autopilot?.label}`}
            </div>
            <div className="wp-flight-progress">
              {autoTour?.active && autoTour.stage === 'scanning'
                ? 'Activating scanner...'
                : autoTour?.active && autoTour.stage === 'waiting_dialogue'
                  ? 'Waiting for dialogue to finish...'
                  : autopilot?.guidance === 'aiming'
                    ? 'Aligning scanner'
                    : autopilot?.guidance === 'phasing'
                      ? 'OMNI · Phase assistance active'
                      : autopilot?.guidance === 'rerouting'
                        ? 'Finding a clear passage'
                        : autopilot?.guidance === 'waiting'
                          ? 'Waiting for valve'
                          : autopilot?.guidance === 'avoiding'
                            ? 'Avoiding obstacle'
                            : nextZone
                              ? `Next · ${nextZone.replace(/_/g, ' ')}`
                              : autopilot?.distanceLengths !== undefined
                                ? autopilot.distanceLengths <= 1
                                  ? 'Final approach'
                                  : `~${autopilot.distanceLengths} bus lengths`
                                : 'Plotting approach'}
            </div>
          </div>
          {autoTour?.active && (
            <Button variant="secondary" ariaLabel="Skip to next tour stop" onClick={() => skipAutoTourStop()}>
              Skip
            </Button>
          )}
          {autopilot?.phase === 'flying' && (
            <Button variant="secondary" ariaLabel="Re-center camera" onClick={() => resetFreeLook()}>
              Center
            </Button>
          )}
          <Button
            variant="primary"
            ariaLabel={autoTour?.active ? 'Stop auto-tour' : 'Cancel autopilot'}
            onClick={() => (autoTour?.active ? stopAutoTour() : cancelAutopilot())}
          >
            Stop
          </Button>
        </div>
      )}

      {/* Side-Chat Comms Feed with Speaker Portraits & Expressions (hidden while manual ScanCard or modals are open) */}
      <DialogueChat
        hidden={
          uiHidden ||
          Boolean(lastScan && !autoTour?.active) ||
          showAtlas ||
          paused ||
          showCleanViewSettings ||
          showSettings
        }
      />

      {/* Upper-HUD Entrance Destination Banner (tap SCAN on a portal) */}
      {!uiHidden && entranceHint && (
        <div className="wp-entrance-hint-pill" role="status" aria-live="polite">
          {entranceHint}
        </div>
      )}

      {/* Teleport Outcome / Portal Size Hint Toast */}
      {!uiHidden && (teleportNotice ?? portalHint) && (
        <div className="wp-teleport-toast" role="status" aria-live="polite">
          {teleportNotice ?? portalHint}
        </div>
      )}

      {/* G2.1 Full Scan Card + Miss Feedback */}
      {!uiHidden && <ScanCard />}

      {/* Clean View Settings Modal (Hold Hide UI button) */}
      <Modal
        open={showCleanViewSettings}
        title="Clean View Options"
        onClose={() => setShowCleanViewSettings(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Toggle
            label="Hide Omnibus in Hide UI mode"
            hint="Also hide the Omnibus exterior and cockpit while UI is hidden for a clear unobstructed picture."
            checked={hideBusInCleanView}
            onChange={(v) => setSettings({ hideBusInCleanView: v })}
          />
          <Button
            variant="onCard"
            fullWidth
            onClick={() => {
              setShowCleanViewSettings(false);
              setShowSettings(true);
            }}
          >
            All Game Settings
          </Button>
          <div style={{ display: 'flex', gap: 10 }}>
            <Button
              variant="onCard"
              fullWidth
              onClick={() => {
                toggleUiHidden();
                setShowCleanViewSettings(false);
              }}
            >
              {uiHidden ? 'Show UI' : 'Hide UI Now'}
            </Button>
            <Button variant="primary" fullWidth onClick={() => setShowCleanViewSettings(false)}>
              Done
            </Button>
          </div>
        </div>
      </Modal>

      {/* In-Game Full Settings Modal */}
      <Modal open={showSettings} title="Game Settings" wide onClose={() => setShowSettings(false)}>
        <div className="wp-modal-scroll" style={{ maxHeight: 'calc(100vh - 150px)' }}>
          <SettingsControls compact />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <Button variant="primary" onClick={() => setShowSettings(false)}>
            Done
          </Button>
        </div>
      </Modal>

      {/* Unified Field Atlas (Body Map, Area/Part Navigation, Field Journal, Tours, Quiz, Badges) */}
      <AtlasModal open={showAtlas} onClose={() => setShowAtlas(false)} />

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
              setPhotoMode(true);
            }}
          >
            Photo Mode (P)
          </Button>
          <Button
            variant="onCard"
            fullWidth
            onClick={() => {
              setPaused(false);
              setShowSettings(true);
            }}
          >
            Settings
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
