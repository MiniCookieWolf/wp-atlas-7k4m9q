import {downstream} from '../systems/transit';
import {currentMeal} from './EatingCycle';
import {consumePulmonaryArrival} from '../../ui/hud/vascularRoutes';
import {PULMONARY_RETURN,leftHeartTarget} from '../systems/cardiacRoute';
// C3.1 Seamless zone transitions (PLAN.md §4.2): preload neighbours, swept entrance triggers, auto-shrink/OOB guard,
// oversized exterior portal hints, anti-ping-pong Autopilot guard, whoosh, swap.
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../audio';
import { assetUrl } from '../../data/loader';
import type { ClassmateConfig, ScenarioId, Vec3 } from '../../data/types';
import { useSession, useProgress } from '../../state';
import type { AutopilotDrive } from '../systems/autopilot';
import { busLength, busRadius } from '../systems/busScale';
import type { FlightBounds, FlightEnv } from '../systems/flight';
import type { ZoneLibrary } from '../systems/zoneLibrary';
import {
  arrival,
  checkInteriorBounds,
  findEntrance,
  IDLE,
  keepLoaded,
  resolveZoneEntrances,
  stepTransition,
  zoneUnit,
  type BoneLookup,
  type TransitionState,
} from '../systems/zones';

/** Flight bounds while a zone's geometry isn't in yet (replaced by the zone's own box once it is). */
const fwdTmp = new THREE.Vector3();
const OPEN_BOUNDS: FlightBounds = { min: [-500, -500, -500], max: [500, 500, 500] };

function modelUrl(config: ClassmateConfig, zoneId: string): string | undefined {
  const model = config.zones.find((z) => z.id === zoneId)?.model;
  return model ? assetUrl(model) : undefined;
}

function formatLimitLength(slider: number): string {
  const meters = busLength(slider);
  if (meters >= 0.01) return `${(meters * 100).toFixed(1)} cm`;
  if (meters >= 0.001) return `${(meters * 1000).toFixed(1)} mm`;
  return `${Math.round(meters * 1_000_000)} µm`;
}

export function useZoneTransitions(opts: {
  classmateId: string;
  config: ClassmateConfig | null;
  scenarioId: ScenarioId;
  library: ZoneLibrary;
  env: RefObject<FlightEnv>;
  busRoot: RefObject<THREE.Group | null>;
  place: (position: Vec3, lookAt?: Vec3, carry?: boolean, travel?: Vec3) => void;
  exteriorSpawn: { position: Vec3; lookAt?: Vec3 };
  roomBounds: FlightBounds;
  /** Whoosh strength 0..1 for the overlay. */
  whoosh: RefObject<number>;
  /** Tight interior mesh bounding box (used as an OOB safety net when away from portals). */
  meshBox?: RefObject<{ zoneId: string; box: THREE.Box3 } | null>;
  /** Optional Autopilot drive ref to ignore wrong-way neighbors when steering out of a junction. */
  autopilotDrive?: RefObject<AutopilotDrive | null>;
  /** Live skeleton bones map for bone-attached exterior entrances. */
  characterBones?: RefObject<BoneLookup>;
}) {
  const { classmateId, config, scenarioId, library, env, busRoot, place, exteriorSpawn, roomBounds, whoosh, meshBox, autopilotDrive, characterBones } =
    opts;
  const state = useRef<TransitionState>(IDLE);
  const disarmed = useRef<string | null>(null);
  const last = useRef<THREE.Vector3 | null>(null);
  const lastSafePos = useRef<THREE.Vector3 | null>(null);
  const reversing = useRef(false);
  const pendingEntranceId = useRef<string | null>(null);

  // Zone changes (walk-in, teleport, scenario reset): set scale + bounds synchronously (before the caller places the
  // bus), keep the zone and its neighbours loaded, free the rest.
  useEffect(() => {
    const apply = (zoneId: string) => {
      useProgress.getState().markZoneDiscovered(classmateId, zoneId);
      lastSafePos.current = null;
      last.current = null;
      const e = env.current;
      if (e) {
        e.unit = zoneUnit(config, zoneId);
        e.bounds = zoneId === 'exterior' ? roomBounds : OPEN_BOUNDS;
        e.transitionDamp = 1;
      }
      if (!config) return;
      const keep = keepLoaded(config, scenarioId, zoneId);
      for (const id of keep) library.request(id, modelUrl(config, id));
      library.retain(keep);
    };
    apply(useSession.getState().zoneId);
    return useSession.subscribe((s, prev) => {
      if (s.zoneId !== prev.zoneId) apply(s.zoneId);
      if (prev.zoneId === 'bloodstream' && s.zoneId !== prev.zoneId) {
        const z = config?.zones.find(item => item.id === s.zoneId);
        state.current = IDLE;
        disarmed.current = z?.entrances?.find(en => en.to === 'bloodstream')?.id ?? null;
        whoosh.current = 0;
        audioEngine.setWhoosh(0);
        if (env.current) {
          env.current.hold = false;
          env.current.fovKick = 0;
        }
        const pulmonary=consumePulmonaryArrival();
        const left=s.autopilot?.phase==='flying' && s.autopilot.destinationZone==='heart' && s.autopilot.target!=='heart'
          ?leftHeartTarget(s.autopilot.target):pulmonary;
        const landing=left && z?.id==='heart'?PULMONARY_RETURN:z?.spawn;
        if(z?.id==='heart'&&s.busScale>.17)s.setBusScale(.17);
        if(landing) place(landing.position,landing.lookAt);
      }
    });
  }, [classmateId, config, scenarioId, library, env, roomBounds, place, whoosh]);

  useFrame(({scene}, rawDt) => {
    const b = busRoot.current;
    const e = env.current;
    if (!b || !e || !config) return;
    const session = useSession.getState();
    if (session.paused || session.photoMode) return;
    const dt = Math.min(rawDt, 0.05);

    const phaseStep=autopilotDrive?.current?.phaseStep;
    if(phaseStep && autopilotDrive.current){
      autopilotDrive.current.phaseStep=false;
      last.current=null;
      reversing.current=false;
    }
    const prevPos = last.current ? last.current.clone() : null;
    if (!last.current) last.current = b.position.clone();
    else {
      const moved = b.position.clone().sub(last.current);
      if (moved.lengthSq() > 1e-12 && (state.current.phase === 'idle' || state.current.phase === 'in')) {
        const nose = b.getWorldDirection(fwdTmp).negate(); // model nose is local -Z
        reversing.current = moved.dot(nose) < 0;
      }
      last.current.copy(b.position);
    }

    const isInterior = session.zoneId !== 'exterior';
    const currentZoneCfg = isInterior ? config.zones.find((z) => z.id === session.zoneId) : undefined;
    const zoneSpawn = currentZoneCfg?.spawn.position ?? null;
    const closed=classmateId!=='maris' && currentMeal(scene).protect>.02;
    const list = resolveZoneEntrances(config, scenarioId, session.zoneId, characterBones?.current).filter(
      (en) => !(closed && ((session.zoneId==='pharynx' && en.to==='trachea') || (session.zoneId==='trachea' && en.to==='pharynx'))) && (en.to === 'exterior' || config.zones.some((z) => z.id === en.to)),
    );

    const drive = autopilotDrive?.current ?? null;
    const passive=session.gravityOn&&session.naturalTransit?downstream(session.zoneId):undefined;
    const apNextZone = drive?.active ? (drive.targetNextZone ?? null) : passive??null;

    let hit = null;
    const phase = state.current.phase;
    let nextPortalHint: string | null = null;

    if (phase === 'idle' || phase === 'in') {
      // When Autopilot targets a specific next zone from a junction (e.g. pharynx -> esophagus), don't trigger a sibling portal!
      const filteredList = drive?.active || passive ? list.filter((en) => en.to === apNextZone) : list;
      const found = findEntrance(b.position, session.busScale, filteredList, apNextZone ? null : disarmed.current, {
        prevPos,
        isInterior,
        zoneSpawn,
        busRadius: !isInterior ? busRadius(session.busScale) : 0,
      });
      disarmed.current = found.disarmed;
      let candidate = found.hit;
      // Inside interiors, open sleeves lead straight out of geometry; auto-shrink to fit portal if oversized.
      if (!candidate && isInterior && found.tooBig && (found.tooBig.maxBusScale??1)<=.01) {
        nextPortalHint = found.tooBig.id==='phase_filtration'?'Filtration barrier · shrink fully to simulate filtration. Blood cells stay behind.':'Tympanic membrane · shrink to minimum size to phase through';
      } else if (!candidate && isInterior && found.tooBig) {
        session.setBusScale(Math.max(0.02, (found.tooBig.maxBusScale ?? 0.25) * 0.92));
        candidate = found.tooBig;
      } else if (!candidate && !isInterior && found.tooBig) {
        const maxScale = found.tooBig.maxBusScale ?? 0.5;
        // Assist manual entry cleanly when already shrank near threshold so the bus warps smoothly instead of hitting Linda.
        if (session.busScale <= maxScale + 0.16) {
          session.setBusScale(Math.max(0.02, maxScale * 0.92));
          candidate = found.tooBig;
        } else {
          const destTitle = config.zones.find((z) => z.id === found.tooBig!.to)?.title ?? found.tooBig.to;
          const limitText = formatLimitLength(maxScale);
          nextPortalHint = `Too large for ${destTitle} — shrink to ≤ ${limitText} to enter.`;
        }
      }
      if (candidate) {
        hit = candidate;
        pendingEntranceId.current = candidate.id;
        if (phase === 'in') state.current = IDLE;
      }
    }

    if (session.portalHint !== nextPortalHint) {
      session.setPortalHint(nextPortalHint);
    }

    // Tight interior OOB guard: catches sleeve wall grazing that slips past a portal OR wall clipping into void.
    if (
      !hit &&
      state.current.phase === 'idle' &&
      isInterior &&
      meshBox?.current &&
      meshBox.current.zoneId === session.zoneId &&
      !meshBox.current.box.isEmpty()
    ) {
      const portalCandidates = drive?.active || passive ? list.filter((en) => en.to === apNextZone) : list;
      const guard = checkInteriorBounds(b.position, meshBox.current.box, portalCandidates.filter(en => (en.maxBusScale??1)>.01 || session.busScale<=(en.maxBusScale??1)));
      if (guard.kind === 'inside') {
        if (!lastSafePos.current) lastSafePos.current = b.position.clone();
        else lastSafePos.current.copy(b.position);
      } else if (guard.kind === 'portal') {
        if (guard.entrance.maxBusScale !== undefined && session.busScale > guard.entrance.maxBusScale) {
          session.setBusScale(Math.max(0.02, guard.entrance.maxBusScale * 0.92));
        }
        hit = guard.entrance;
        pendingEntranceId.current = guard.entrance.id;
      } else {
        const safeV = lastSafePos.current ?? (zoneSpawn ? new THREE.Vector3(...zoneSpawn) : null);
        if (safeV) {
          place([safeV.x, safeV.y, safeV.z], currentZoneCfg?.spawn.lookAt, false);
          last.current = null;
        }
      }
    }

    const ready = (id: string) => {
      if (id === 'exterior') return true;
      library.request(id, modelUrl(config, id)); // no-op unless it was freed meanwhile
      return library.isReady(id);
    };
    const step = stepTransition(state.current, dt, hit, ready);
    state.current = step.state;
    whoosh.current = step.whoosh;
    audioEngine.setWhoosh(step.whoosh);
    e.fovKick = step.whoosh;
    e.hold = step.state.phase === 'hold';
    e.transitionDamp = step.state.phase === 'out' ? (isInterior ? 0.18 : 0.04) : 1;

    if (step.swap) {
      const from = session.zoneId;
      const spawnOf = (id: string) =>
        id === 'exterior' ? exteriorSpawn : (config.zones.find((z) => z.id === id)?.spawn ?? exteriorSpawn);
      const a = arrival(config, scenarioId, from, step.swap, spawnOf, pendingEntranceId.current, characterBones?.current);
      pendingEntranceId.current = null;
      // Entering an interior from exterior: smoothly cap busScale to fit the interior ceiling immediately on frame 1
      if (from === 'exterior' && step.swap !== 'exterior') {
        const cap = step.swap.startsWith('ear_canal') ? .18 : step.swap === 'nasal_cavity' ? 0.3 : 0.35;
        if (session.busScale > cap) session.setBusScale(cap);
      }
      const aortic=from==='heart'&&b.position.x>0;
      session.setZone(step.swap); // → scale, bounds, preloading (subscription above)
      if (step.swap === 'bloodstream') {
        if(aortic) useSession.setState({vascularOrigin:'leftHeart'});
        audioEngine.setWhoosh(0);
        whoosh.current = 0;
      }
      if (session.portalHint !== null) session.setPortalHint(null);
      if (reversing.current && !passive) {
        // Face back out of the zone, keep moving in.
        const p = a.position;
        const ahead = a.lookAt;
        const behind: Vec3 = [2 * p[0] - ahead[0], 2 * p[1] - ahead[1], 2 * p[2] - ahead[2]];
        place(p, behind, true, [ahead[0] - p[0], ahead[1] - p[1], ahead[2] - p[2]]);
      } else place(a.position, a.lookAt, !passive);
      last.current = null;
      lastSafePos.current = null;
      disarmed.current = a.entranceId;
      e.transitionDamp = 1;
    }
  });
}
