import { ClinicAnatomy } from './ClinicAnatomy';
import { MealClock } from './EatingCycle';
import { CardiacHud } from '../../ui/hud/CardiacHud';
import { MarisRoutineHud } from '../../ui/hud/MarisRoutineHud';
import { VixenWorld } from './VixenPreview';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { VascularMap } from '../../ui/hud/VascularMap';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useAudioAmbience } from '../../audio';
import { loadClassmate, type LoadedClassmate } from '../../data/loader';
import type { AnatomyDatabase, ClassmateConfig, DialogueFile, ScenarioConfig, Vec3 } from '../../data/types';
import { useSession, useSettings, type Quality } from '../../state';
import { CollisionWorld } from '../systems/collision';
import type { AutopilotDrive } from '../systems/autopilot';
import { useFlight, type FlightBounds, type FlightEnv } from '../systems/flight';
import { marisRoutineStore, sampleMarisRoutine, vantageForMarisSample } from '../systems/marisRoutine';
import { evaluatePerfBudget, getQualityPreset } from '../systems/quality';
import { anchorsFromSkeleton, mapPosition, type RegionAnchor } from '../systems/regions';
import { useKeyboardAndMouseInput } from '../systems/keyboardInput';
import { PartHighlighter } from '../systems/partHighlight';
import { resolveTissueTone } from '../systems/tissuePalette';
import { ZoneLibrary } from '../systems/zoneLibrary';
import { buildBoneLookup, type BoneLookup } from '../systems/zones';
import { EntranceBeacons } from './EntranceBeacons';
import { FALLBACK_SCENARIOS } from './fallbackContent';
import { Linda } from './Linda';
import { MarisWorld } from './MarisWorld';
import { Scanner } from './Scanner';
import { useAutopilot } from './useAutopilot';
import { useTeleport } from './useTeleport';
import { Omnibus } from './Omnibus';
import { RoomScene } from './RoomModel';
import { DialogueChat } from '../../ui/hud/DialogueChat';
import { ExplorationHud } from './screenRegistry';
import { useAutoTour } from './useAutoTour';
import { Whoosh } from './Whoosh';
import { loadZoneGltf, zoneBounds, zoneFog, zoneMeshBox, ZoneScene } from './ZoneScene';
import { useZoneTransitions } from './useZoneTransitions';

const ROOM_BOUNDS: FlightBounds = { min: [-5, 0, -5], max: [5, 4, 5] };
const MARIS_BOUNDS: FlightBounds = { min: [-260, -135, -270], max: [260, 140, 250] };
const EMPTY_ANATOMY: AnatomyDatabase = {};
/** Half-size (m) of the sun's shadow frustum: Linda and the furniture around her. Smaller = sharper shadows. */
const SHADOW_HALF = 2;
const DEFAULT_SPAWN: { position: Vec3; lookAt: Vec3 } = { position: [0, 1.3, 2.2], lookAt: [0, 1.1, 0] };

function PerfTelemetry({ quality }: { quality: Quality }) {
  const gl = useThree((s) => s.gl);
  const acc = useRef({ frames: 0, elapsed: 0 });
  const preset = getQualityPreset(quality);

  useEffect(() => {
    gl.toneMappingExposure = preset.toneMappingExposure;
  }, [gl, preset.toneMappingExposure]);

  useFrame((_, dt) => {
    if (!import.meta.env.DEV) return;
    const state = acc.current;
    state.frames += 1;
    state.elapsed += dt;
    if (state.elapsed < 1) return;
    const fps = Math.round((state.frames / state.elapsed) * 10) / 10;
    const drawCalls = gl.info.render.calls;
    const triangles = gl.info.render.triangles;
    const budget = evaluatePerfBudget({ fps, drawCalls, triangles });
    const w = window as unknown as { __wanderpaw?: Record<string, unknown> };
    if (w.__wanderpaw) {
      w.__wanderpaw.perf = {
        fps,
        drawCalls,
        triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        quality,
        ...budget,
      };
    }
    state.frames = 0;
    state.elapsed = 0;
  });

  return null;
}

function PartHighlightController({
  root,
  anatomy,
}: {
  root: React.RefObject<THREE.Group | null>;
  anatomy: AnatomyDatabase;
}) {
  const highlightPart = useSession((s) => s.highlightPart);
  const clearHighlightPart = useSession((s) => s.clearHighlightPart);
  const highlighter = useMemo(() => new PartHighlighter(), []);

  useEffect(() => {
    if (!highlightPart) {
      highlighter.restore();
      return;
    }
    const ok = highlighter.start(root.current, anatomy, highlightPart.anatomyId);
    if (!ok) clearHighlightPart();
    return () => highlighter.restore();
  }, [highlightPart, root, anatomy, highlighter, clearHighlightPart]);

  useFrame((_, dt) => {
    if (!useSession.getState().highlightPart) return;
    if (highlighter.update(dt)) {
      clearHighlightPart();
    }
  });

  return null;
}

function World({
  scenario,
  classmateId,
  config,
  anatomy,
  dialogue,
}: {
  scenario: ScenarioConfig;
  config: ClassmateConfig | null;
  classmateId: string;
  anatomy: AnatomyDatabase;
  dialogue?: DialogueFile;
}) {
  const root = useRef<THREE.Group>(null);
  const exterior = useRef<THREE.Group>(null);
  const cockpit = useRef<THREE.Group>(null);
  const colliders = useRef<THREE.Group>(null);
  const collision = useMemo(() => new CollisionWorld(), []);
  const rig = useMemo(() => ({ root, exterior, cockpit }), []);
  const setBusPosition = useSession((s) => s.setBusPosition);
  const spawn = useMemo(() => scenario.busSpawn ?? DEFAULT_SPAWN, [scenario]);
  const zoneId = useSession((s) => s.zoneId);
  const zone = zoneId === 'exterior' ? null : (config?.zones.find((z) => z.id === zoneId) ?? null);
  const library = useMemo(() => new ZoneLibrary(loadZoneGltf), []);
  useEffect(() => () => library.retain(new Set()), [library]);
  const sizeScale = config?.sizeScale ?? 1;
  const worldBounds = classmateId === 'maris' ? MARIS_BOUNDS : ROOM_BOUNDS;
  const env = useRef<FlightEnv>({ unit: 1 / sizeScale, bounds: worldBounds, hold: false, fovKick: 0 });
  const autopilotDrive = useRef<AutopilotDrive>({
    active: false,
    direction: null,
    throttle: 1,
    lastWallNormal: null,
    wallHitAge: 99,
  });
  const whoosh = useRef(0);
  const meshBox = useRef<{ zoneId: string; box: THREE.Box3 } | null>(null);
  const [zoneReady, setZoneReady] = useState(0);
  const onZoneReady = useCallback((scene: THREE.Object3D) => {
    env.current.bounds = zoneBounds(scene);
    const curZone = useSession.getState().zoneId;
    if (curZone !== 'exterior') {
      meshBox.current = { zoneId: curZone, box: zoneMeshBox(scene) };
    } else {
      meshBox.current = null;
    }
    setZoneReady((n) => n + 1);
  }, []);
  useEffect(() => {
    if (zoneId === 'exterior') meshBox.current = null;
  }, [zoneId]);

  // Rebuild the collision BVH whenever the scenario (room + pose) changes, and again once Linda's GLB is posed.
  // Region anchors (minimap + teleport) come from her posed skeleton.
  const [lindaPosed, setLindaPosed] = useState(0);
  const anchors = useRef<RegionAnchor[]>([]);
  const characterBones = useRef<BoneLookup>(new Map());
  const onLindaPosed = useCallback((lindaRoot: THREE.Object3D) => {
    anchors.current = anchorsFromSkeleton(lindaRoot);
    characterBones.current = buildBoneLookup(lindaRoot);
    setLindaPosed((n) => n + 1);
  }, []);
  const [roomReady, setRoomReady] = useState(0);
  const onRoomReady = useCallback(() => setRoomReady((n) => n + 1), []);
  useEffect(() => {
    if (colliders.current) collision.build([colliders.current]);
    return () => collision.dispose();
  }, [collision, scenario.id, lindaPosed, roomReady, zoneId, zoneReady]);

  const place = useFlight(
    rig,
    spawn,
    worldBounds,
    collision,
    (p, yaw) => {
      const regions = config?.minimap.regions ?? [];
      const zoneId = useSession.getState().zoneId;
      if (zoneId !== 'exterior') {
        // Inside a zone: its region (C3.1 can refine the dot within the zone).
        const id = config?.zones.find((z) => z.id === zoneId)?.minimapRegion ?? null;
        const c = regions.find((r) => r.id === id)?.center ?? [0.5, 0.5];
        return setBusPosition({ region: id, mapX: c[0], mapY: c[1], heading: yaw });
      }
      setBusPosition({ ...mapPosition(p, anchors.current, regions), heading: yaw });
    },
    env,
    autopilotDrive,
    config,
  );
  useTeleport({ classmateId, config, anatomy, anchors, collision, colliders, spawn, place });
  useAutopilot({
    config,
    anatomy,
    scenarioId: scenario.id,
    anchors,
    characterBones,
    collision,
    colliders,
    busRoot: root,
    spawn,
    place,
    env,
    drive: autopilotDrive,
  });
  useAudioAmbience({
    scenarioId: scenario.id,
    zoneId,
    heartRateBpm: scenario.heartRateBpm,
    breathsPerMinute: scenario.breathsPerMinute,
  });
  useEffect(() => {
    if (classmateId !== 'maris' || scenario.id !== 'whole_day') return;
    return marisRoutineStore.subscribe((s, prev) => {
      if (s.jumpNonce !== prev.jumpNonce && useSession.getState().zoneId === 'exterior') {
        const sample = sampleMarisRoutine(s.hour);
        const v = vantageForMarisSample(sample);
        place(v.position, v.lookAt);
      }
    });
  }, [classmateId, scenario.id, place]);

  useZoneTransitions({
    classmateId,
    config,
    scenarioId: scenario.id,
    library,
    env,
    busRoot: root,
    place,
    exteriorSpawn: spawn,
    roomBounds: worldBounds,
    whoosh,
    meshBox,
    autopilotDrive,
    characterBones,
  });
  // Dev-only handle for QA in the browser console (zone loader state, flight scale).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __wanderpaw?: object };
    w.__wanderpaw = { library, env: env.current, bus: root, place, collision };
    return () => void delete w.__wanderpaw;
  }, [library, place, collision]);
  const quality = useSettings((s) => s.quality);
  const preset = getQualityPreset(quality);
  const tissueTone = useMemo(() => resolveTissueTone(classmateId, config?.tissueTone), [classmateId, config?.tissueTone]);
  const activeFogColor = useMemo(
    () => (zone ? zoneFog(zone.system, tissueTone) : '#1d2440'),
    [zone, tissueTone],
  );

  return (
    <>
      <MealClock liquid={scenario.id==='bar'}/>
      <PerfTelemetry quality={quality} />
      <color attach="background" args={[activeFogColor]} />
      {zone && <fog attach="fog" args={[activeFogColor, (zone.model?.endsWith('/urinary_route.glb')||(classmateId==='maris'&&zone.id==='urinary')) ? 10 : preset.fogNear, (zone.model?.endsWith('/urinary_route.glb')||(classmateId==='maris'&&zone.id==='urinary')) ? 32 : preset.fogFar]} />}
      {(zone || classmateId !== 'maris') && (
        <>
          <hemisphereLight args={['#fff4e0', '#5a4a6a', zone ? 0.35 : 0.9]} />
          <directionalLight
            key={preset.shadowMapSize /* new shadow map size needs a fresh light */}
            position={scenario.id === 'cafeteria' ? [-5, 3.8, 2.6] : [3, 6, 4]}
            intensity={zone ? 0 : 1.6}
            color="#ffe2b8"
            castShadow={preset.shadows}
            shadow-mapSize={[preset.shadowMapSize, preset.shadowMapSize]}
            shadow-camera-left={-SHADOW_HALF}
            shadow-camera-right={SHADOW_HALF}
            shadow-camera-top={SHADOW_HALF}
            shadow-camera-bottom={-SHADOW_HALF}
            shadow-camera-near={3}
            shadow-camera-far={13}
            // Without bias her curved surfaces shadow themselves in stair-step stripes ("shadow acne").
            shadow-bias={-0.0002}
            shadow-normalBias={(1.5 * 2 * SHADOW_HALF) / preset.shadowMapSize}
          />
          <directionalLight position={[-4, 3, -3]} intensity={zone ? 0 : 0.6} color="#9fc4ff" />
        </>
      )}
      <group ref={colliders}>
        {/* The exterior stays mounted (instant return through the mouth), hidden while inside a zone. */}
        <group visible={!zone}>
          {classmateId === 'vixen' ? (
            <Suspense fallback={null}><VixenWorld scenario={scenario} onPosed={onLindaPosed} onReady={onRoomReady} /></Suspense>
          ) : classmateId === 'maris' ? (
            <Suspense fallback={null}><MarisWorld busRoot={root} scenario={scenario} onPosed={onLindaPosed} onReady={onRoomReady} /></Suspense>
          ) : (
            <>
              <RoomScene scenario={scenario} onReady={onRoomReady} />
              <Suspense fallback={null}>
                <Linda
                  scenarioId={scenario.id}
                  breathsPerMinute={scenario.breathsPerMinute}
                  busRoot={root}
                  onPosed={onLindaPosed}
                />
              </Suspense>
            </>
          )}
        </group>
        {zone && (
          <ZoneScene
            collision={collision}
            key={zone.id} heartRateBpm={scenario.heartRateBpm}
            zone={zone}
            scenarioId={scenario.id}
            library={library}
            busRoot={root}
            onReady={onZoneReady}
            anatomy={anatomy}
            breathsPerMinute={scenario.breathsPerMinute}
            tissueTone={config?.tissueTone}
          />
        )}
      </group>
      <Omnibus rootRef={root} exteriorRef={exterior} cockpitRef={cockpit} sizeScale={sizeScale} />
      {zoneId === 'exterior' && scenario.id === 'clinic' && classmateId !== 'maris' && scenario.entrances && (
        <ClinicAnatomy entrances={scenario.entrances} bones={characterBones} />
      )}
      <EntranceBeacons config={config} scenarioId={scenario.id} zoneId={zoneId} characterBones={characterBones} />
      <PartHighlightController root={colliders} anatomy={anatomy} />
      <Scanner
        targets={colliders}
        anatomy={anatomy}
        dialogue={dialogue}
        classmateId={classmateId}
        scenarioId={scenario.id}
        config={config}
        busRoot={root}
        characterBones={characterBones}
        env={env}
      />
      <Whoosh amount={whoosh} />
    </>
  );
}

export default function Exploration() {
  const vascular = useSession(s => s.zoneId === 'bloodstream');
  const autoTourActive = useSession((s) => Boolean(s.autoTour?.active));
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const scenarioId = useSession((s) => s.scenarioId) ?? 'couch';
  const [loaded, setLoaded] = useState<LoadedClassmate | null>(null);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  useKeyboardAndMouseInput(canvasEl);

  useEffect(() => {
    loadClassmate(classmateId).then(setLoaded, () => setLoaded(null));
  }, [classmateId]);

  const scenario =
    loaded?.config.scenarios.find((s) => s.id === scenarioId) ??
    FALLBACK_SCENARIOS.find((s) => s.id === scenarioId) ??
    FALLBACK_SCENARIOS[1]!;
  useAutoTour({
    classmateId,
    scenarioId,
    config: loaded?.config ?? null,
    anatomy: loaded?.anatomy ?? EMPTY_ANATOMY,
    dialogue: loaded?.dialogue,
  });
  const quality = useSettings((s) => s.quality);
  const preset = getQualityPreset(quality);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        frameloop={vascular ? 'never' : 'always'}
        ref={setCanvasEl}
        shadows={preset.shadows}
        dpr={preset.dpr}
        camera={{ fov: 62, position: classmateId === 'maris' ? [30, 18.2, 60] : [0, 2, 6] }}
        gl={{
          antialias: preset.antialias,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
          logarithmicDepthBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: preset.toneMappingExposure,
        }}
      >
        <World key={classmateId+scenarioId}
          scenario={scenario}
          classmateId={classmateId}
          config={loaded?.config ?? null}
          anatomy={loaded?.anatomy ?? EMPTY_ANATOMY}
          dialogue={loaded?.dialogue}
        />
      </Canvas>
      {vascular && loaded ? (
        <>
          <VascularMap anatomy={loaded.anatomy} />
          {autoTourActive && <DialogueChat />}
        </>
      ) : (
        <>
          <ExplorationHud />
          <CardiacHud />
          <MarisRoutineHud />
        </>
      )}
    </div>
  );
}
