import {renalCap} from '../game/systems/busScale';
import type { AutoTourState } from '../game/systems/autoTour';
import { create } from 'zustand';
import { useSettings, type CameraMode } from './settings';
import { useProgress } from './progress';

export type Screen =
  | 'menu'
  | 'settings'
  | 'credits'
  | 'gallery'
  | 'intro'
  | 'levelSelect'
  | 'scenarioSelect'
  | 'exploration';

export interface InputState {
  move: { x: number; y: number }; // -1..1, y = forward
  look: { x: number; y: number }; // per-frame look delta (pixels-ish, scaled by touchSensitivity in game)
  turn: { pitch: number; yaw: number }; // -1..1 continuous pitch/yaw flight stick & I/J/K/L rate
  altitude: -1 | 0 | 1;
  boost: boolean;
}

export interface BusAttitude {
  pitchDeg: number;
  yawDeg: number;
}

export interface BusPosition {
  region: string | null;
  mapX: number; // 0..1
  mapY: number; // 0..1
  heading: number; // radians, 0 = facing up on the map
}

/** Outcome of the last teleport (game-side). `unbuiltZone`: parked outside because that interior isn't built yet. */
export interface TeleportResult {
  target: string;
  ok: boolean;
  zoneId: string;
  region?: string;
  unbuiltZone?: string;
  reason?: string;
}

export interface ScanResult {
  anatomyId: string;
  omniLine: string;
  lindaLine?: string;
}

export type DialogueSpeaker = 'omni' | 'classmate';
export type LindaExpression = 'warm' | 'teasing' | 'curious' | 'sleepy';
export type OmniExpression = 'deadpan' | 'alert' | 'scanning';
export type DialogueExpression = LindaExpression | OmniExpression;

export interface DialogueMessage {
  id: number;
  speaker: DialogueSpeaker;
  speakerName: string;
  expression: DialogueExpression;
  portrait: string;
  text: string;
  timestamp: number;
}

export interface AutopilotState {
  guidance?: 'approach' | 'aiming' | 'avoiding' | 'rerouting' | 'phasing' | 'waiting';
  distanceLengths?: number;
  target: string;
  label: string;
  phase: 'flying' | 'arrived' | 'cancelled' | 'unreachable';
  zonePath: string[];
  destinationZone: string;
  reason?: string;
}

export const MAX_FLIGHT_SPEED = 2;

export interface SessionState {
  screen: Screen;
  playerName: string;
  classmateId: string | null;
  scenarioId: string | null;
  cameraMode: CameraMode;
  speed: number; // 0..2 (0%..200%)
  busScale: number; // 0..1 (1 = full size)
  input: InputState;
  zoneId: string; // 'exterior' or interior zone id
  vascularOrigin: string;
  busPosition: BusPosition;
  busAttitude: BusAttitude;
  portalHint: string | null;
  autoLevel: boolean;
  holdingLevel: boolean;
  uiHidden: boolean;
  gravityOn:boolean;
  naturalTransit:boolean;
  toggleGravity():void;
  toggleTransit():void;
  headlampOn: boolean;
  activeSystem: string | null;
  lastScan: ScanResult | null;
  dialogueLog: DialogueMessage[];
  paused: boolean;
  /** Temporary futuristic-blue emissive highlight pulse triggered when Autopilot arrives at a landmark. */
  highlightPart: { anatomyId: string; startedAt: number } | null;
  /** Live Automatic Tour Mode state (queues organ systems and hands-free fly -> scan -> listen loop). */
  autoTour: AutoTourState | null;
  /** Incremented when user clicks Skip during an active Auto-Tour. */
  autoTourSkipNonce: number;
  /** True while DialogueChat subtitles or voice acting clips are active/queued. */
  dialogueBusy: boolean;
  /** Increments only when the user holds SCAN / F to reveal nearby entrance beacons. */
  entrancePulseCount: number;
  /** Upper-HUD pill describing where an aimed-at entrance leads after a quick SCAN tap. */
  entranceHint: string | null;
  photoMode: boolean;
  photoFov: number;
  photoHideBus: boolean;
  photoUiHidden: boolean;

  goTo(screen: Screen): void;
  setPlayerName(name: string): void;
  selectClassmate(id: string): void;
  selectScenario(id: string): void;
  setCameraMode(mode: CameraMode): void;
  setSpeed(v: number): void;
  setBusScale(v: number): void;
  setInput(partial: Partial<InputState>): void;
  requestScan(): void;
  clearScan(): void;
  pushDialogue(msg: Omit<DialogueMessage, 'id' | 'timestamp'>): void;
  clearDialogue(): void;
  teleport(anatomyIdOrZoneId: string): void;
  startAutopilot(anatomyIdOrZoneId: string): void;
  cancelAutopilot(): void;
  startAutoTour(tour: AutoTourState): void;
  updateAutoTour(partial: Partial<AutoTourState>): void;
  stopAutoTour(): void;
  skipAutoTourStop(): void;
  setDialogueBusy(busy: boolean): void;
  resetFreeLook(): void;
  levelHorizon(): void;
  toggleAutoLevel(): void;
  setHoldingLevel(holding: boolean): void;
  setPortalHint(hint: string | null): void;
  setUiHidden(hidden: boolean): void;
  toggleUiHidden(): void;
  toggleHeadlamp(): void;
  setActiveSystem(system: string | null): void;
  setPaused(paused: boolean): void;
  flashAnatomyPart(anatomyId: string): void;
  clearHighlightPart(): void;
  triggerEntrancePulse(): void;
  setEntranceHint(hint: string | null): void;
  setPhotoMode(on: boolean): void;
  setPhotoFov(fov: number): void;
  setPhotoHideBus(hide: boolean): void;
  setPhotoUiHidden(hide: boolean): void;

  // ---- game-side (UI may read but should not call) ----
  /** Increments on every requestScan(); the scanner system reacts to changes. */
  scanRequest: number;
  /** Increments each time a scan finds nothing scannable (UI can show "no target"). */
  scanMisses: number;
  /** Pending teleport target, consumed by the game. */
  teleportTarget: string | null;
  lastTeleport: TeleportResult | null;
  /** Pending autopilot destination target, consumed by the autopilot system. */
  autopilotTarget: string | null;
  /** Live autopilot state reported by the game for HUD status & free-look indicator. */
  autopilot: AutopilotState | null;
  /** Increments when the user requests re-centering the unlocked camera during autopilot. */
  freeLookResetCount: number;
  /** Increments when the user triggers Level Horizon to upright the Omnibus smoothly. */
  levelHorizonCount: number;
  reportTeleport(result: TeleportResult): void;
  reportAutopilot(state: AutopilotState | null): void;
  /** Scanner result; null = the beam found no catalogued part (counts a miss, clears lastScan). */
  reportScan(result: ScanResult | null): void;
  setZone(zoneId: string): void;
  setBusPosition(pos: BusPosition): void;
  setBusAttitude(att: BusAttitude): void;
  consumeTeleport(): string | null;
  consumeAutopilotTarget(): string | null;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const PLAYER_NAME_KEY = 'wanderpaw.playerName';
const MAX_DIALOGUE_MESSAGES = 24;
const DIALOGUE_DEDUP_MS = 1500;
let nextDialogueId = 1;

function loadPlayerName(): string {
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export const neutralInput: InputState = {
  move: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  turn: { pitch: 0, yaw: 0 },
  altitude: 0,
  boost: false,
};

export const useSession = create<SessionState>()((set, get) => ({
  screen: 'menu',
  playerName: typeof window === 'undefined' ? '' : loadPlayerName(),
  classmateId: null,
  scenarioId: null,
  cameraMode: useSettings.getState().defaultCamera,
  speed: 0.5,
  busScale: 1,
  input: neutralInput,
  zoneId: 'exterior',
  vascularOrigin: 'heart',
  busPosition: { region: null, mapX: 0.5, mapY: 0.5, heading: 0 },
  busAttitude: { pitchDeg: 0, yawDeg: 0 },
  portalHint: null,
  autoLevel: false,
  holdingLevel: false,
  uiHidden: false,
  gravityOn:false,
  naturalTransit:true,
  toggleGravity:()=>set(s=>({gravityOn:!s.gravityOn,autopilotTarget:null,autopilot:null})),
  toggleTransit:()=>set(s=>({naturalTransit:!s.naturalTransit})),
  headlampOn: true,
  activeSystem: null,
  lastScan: null,
  dialogueLog: [],
  paused: false,
  highlightPart: null,
  autoTour: null,
  autoTourSkipNonce: 0,
  dialogueBusy: false,
  entrancePulseCount: 0,
  entranceHint: null,
  photoMode: false,
  photoFov: 58,
  photoHideBus: false,
  photoUiHidden: false,
  scanRequest: 0,
  scanMisses: 0,
  teleportTarget: null,
  lastTeleport: null,
  autopilotTarget: null,
  autopilot: null,
  freeLookResetCount: 0,
  levelHorizonCount: 0,

  goTo: (requested) =>
    set((s) => {
      // First play: "Play" (menu → levelSelect) runs the intro once (PLAN.md §3).
      const screen =
        requested === 'levelSelect' && s.screen === 'menu' && !useProgress.getState().introSeen ? 'intro' : requested;
      if (screen === 'exploration') {
        return {
          screen,
          zoneId: 'exterior',
          gravityOn:false,
          busScale: 1,
          lastScan: null,
          dialogueLog: [],
          paused: false,
          input: neutralInput,
          cameraMode: useSettings.getState().defaultCamera,
          autopilotTarget: null,
          autopilot: null,
          autoTour: null,
          dialogueBusy: false,
          portalHint: null,
          entranceHint: null,
          highlightPart: null,
          photoMode: false,
          photoUiHidden: false,
          holdingLevel: false,
          uiHidden: false,
        };
      }
      return {
        screen,
        input: neutralInput,
        autopilotTarget: null,
        autopilot: null,
        autoTour: null,
        dialogueBusy: false,
        portalHint: null,
        entranceHint: null,
        highlightPart: null,
        photoMode: false,
        photoUiHidden: false,
        holdingLevel: false,
        uiHidden: false,
      };
    }),
  setPlayerName: (name) => {
    const playerName = name.trim().slice(0, 24);
    try {
      window.localStorage.setItem(PLAYER_NAME_KEY, playerName);
    } catch {
      /* ignore */
    }
    set({ playerName });
  },
  selectClassmate: (classmateId) => set({ classmateId, scenarioId: null, autoTour: null }),
  selectScenario: (scenarioId) => set({ scenarioId, autoTour: null }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setSpeed: (v) => set({ speed: Math.min(MAX_FLIGHT_SPEED, Math.max(0, v)) }),
  setBusScale: (v) => set(s=>({ busScale: Math.min(clamp01(v),renalCap(s.zoneId)) })),
  setInput: (partial) => set((s) => ({ input: { ...s.input, ...partial } })),
  requestScan: () => set((s) => ({ scanRequest: s.scanRequest + 1 })),
  clearScan: () => set({ lastScan: null }),
  pushDialogue: (msg) =>
    set((s) => {
      const text = msg.text.trim();
      if (!text) return s;
      const now = Date.now();
      const prev = s.dialogueLog[s.dialogueLog.length - 1];
      if (prev && prev.speaker === msg.speaker && prev.text === text && now - prev.timestamp < DIALOGUE_DEDUP_MS) {
        return s;
      }
      const next: DialogueMessage = {
        ...msg,
        text,
        id: nextDialogueId++,
        timestamp: now,
      };
      const log = [...s.dialogueLog, next];
      if (log.length > MAX_DIALOGUE_MESSAGES) {
        log.splice(0, log.length - MAX_DIALOGUE_MESSAGES);
      }
      return { dialogueLog: log };
    }),
  clearDialogue: () => set({ dialogueLog: [] }),
  teleport: (target) => set({ teleportTarget: target, autopilotTarget: null, autopilot: null, autoTour: null }),
  startAutopilot: (target) => set({ gravityOn:false,autopilotTarget: target, teleportTarget: null }),
  cancelAutopilot: () =>
    set((s) => ({
      autopilotTarget: null,
      autoTour: null,
      autopilot: s.autopilot?.phase === 'flying' ? { ...s.autopilot, phase: 'cancelled' } : null,
    })),
  startAutoTour: (tour) =>
    set({
      gravityOn: false,
      autoTour: tour,
      lastScan: null,
      teleportTarget: null,
      autopilotTarget: tour.stops[tour.currentIndex] ?? null,
    }),
  updateAutoTour: (partial) =>
    set((s) => (s.autoTour ? { autoTour: { ...s.autoTour, ...partial } } : s)),
  stopAutoTour: () =>
    set((s) => ({
      autoTour: null,
      autopilotTarget: null,
      autopilot: s.autopilot?.phase === 'flying' ? { ...s.autopilot, phase: 'cancelled' } : s.autopilot,
    })),
  skipAutoTourStop: () => set((s) => ({ autoTourSkipNonce: s.autoTourSkipNonce + 1 })),
  setDialogueBusy: (busy) =>
    set((s) => (s.dialogueBusy === busy ? s : { dialogueBusy: busy })),
  resetFreeLook: () => set((s) => ({ freeLookResetCount: s.freeLookResetCount + 1 })),
  levelHorizon: () => set((s) => ({ levelHorizonCount: s.levelHorizonCount + 1 })),
  toggleAutoLevel: () => set((s) => ({ autoLevel: !s.autoLevel })),
  setHoldingLevel: (holdingLevel) => set({ holdingLevel }),
  setPortalHint: (portalHint) => set({ portalHint }),
  setUiHidden: (uiHidden) => set({ uiHidden }),
  toggleUiHidden: () => set((s) => ({ uiHidden: !s.uiHidden })),
  toggleHeadlamp: () => set((s) => ({ headlampOn: !s.headlampOn })),
  setActiveSystem: (activeSystem) => set({ activeSystem }),
  setPaused: (paused) => set({ paused, input: neutralInput }),
  flashAnatomyPart: (anatomyId) => set({ highlightPart: { anatomyId, startedAt: Date.now() } }),
  clearHighlightPart: () => set({ highlightPart: null }),
  triggerEntrancePulse: () => set((s) => ({ entrancePulseCount: s.entrancePulseCount + 1 })),
  setEntranceHint: (entranceHint) => set({ entranceHint }),
  setPhotoMode: (photoMode) =>
    set((s) => ({
      photoMode,
      input: neutralInput,
      photoUiHidden: false,
      ...(photoMode ? { uiHidden: false, activeSystem: s.activeSystem } : { photoHideBus: false }),
    })),
  setPhotoFov: (photoFov) => set({ photoFov: Math.min(95, Math.max(28, Math.round(photoFov))) }),
  setPhotoHideBus: (photoHideBus) => set({ photoHideBus }),
  setPhotoUiHidden: (photoUiHidden) => set({ photoUiHidden }),

  reportScan: (lastScan) => set((s) => (lastScan ? { lastScan } : { lastScan: null, scanMisses: s.scanMisses + 1 })),
  setZone: (zoneId) => set(s => ({
    gravityOn: s.zoneId==='large_intestine' && zoneId==='exterior' && s.naturalTransit ? false : s.gravityOn,
    busScale:Math.min(s.busScale,renalCap(zoneId)),
    zoneId, entranceHint: null, portalHint: null,
    vascularOrigin: zoneId === 'bloodstream' ? s.zoneId : s.vascularOrigin,
  })),
  reportTeleport: (lastTeleport) => set({ lastTeleport }),
  reportAutopilot: (autopilot) => set({ autopilot }),
  setBusPosition: (busPosition) => set({ busPosition }),
  setBusAttitude: (busAttitude) => set({ busAttitude }),
  consumeTeleport: () => {
    const t = get().teleportTarget;
    if (t !== null) set({ teleportTarget: null });
    return t;
  },
  consumeAutopilotTarget: () => {
    const t = get().autopilotTarget;
    if (t !== null) set({ autopilotTarget: null });
    return t;
  },
}));
