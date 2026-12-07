// C3.1 Zone library: loads interior zone scenes in the background and frees the ones no longer near the bus.
// The loader is injected (GLTFLoader in the game, a stub in tests). A zone whose model is missing or fails to load is
// "missing": the scene shows a placeholder tunnel instead, so play never blocks on it.
import type * as THREE from 'three';

export type ZoneStatus = 'loading' | 'ready' | 'missing';

interface Entry {
  status: ZoneStatus;
  scene: THREE.Group | null;
}

export class ZoneLibrary {
  private entries = new Map<string, Entry>();
  private listeners = new Set<() => void>();
  private version = 0;

  constructor(private readonly load: (url: string) => Promise<THREE.Group>) {}

  /** Start loading a zone (no-op if already requested). `url` undefined = no model yet → missing. */
  request(id: string, url: string | undefined): void {
    if (this.entries.has(id)) return;
    if (!url) {
      this.entries.set(id, { status: 'missing', scene: null });
      return this.emit();
    }
    const entry: Entry = { status: 'loading', scene: null };
    this.entries.set(id, entry);
    this.emit();
    this.load(url).then(
      (scene) => {
        if (this.entries.get(id) !== entry) return disposeScene(scene); // released while loading
        entry.status = 'ready';
        entry.scene = scene;
        this.emit();
      },
      () => {
        if (this.entries.get(id) !== entry) return;
        entry.status = 'missing';
        this.emit();
      },
    );
  }

  status(id: string): ZoneStatus | undefined {
    return this.entries.get(id)?.status;
  }

  scene(id: string): THREE.Group | null {
    return this.entries.get(id)?.scene ?? null;
  }

  /** The zone can be shown right now (loaded, or known missing → placeholder). */
  isReady(id: string): boolean {
    const s = this.status(id);
    return s === 'ready' || s === 'missing';
  }

  /** Free every zone not in `keep` (GPU geometry, materials, textures). */
  retain(keep: ReadonlySet<string>): void {
    let changed = false;
    for (const [id, entry] of this.entries) {
      if (keep.has(id)) continue;
      if (entry.scene) disposeScene(entry.scene);
      this.entries.delete(id);
      changed = true;
    }
    if (changed) this.emit();
  }

  /** Ids currently held (loading, ready or missing). */
  held(): string[] {
    return [...this.entries.keys()];
  }

  subscribe = (cb: () => void): (() => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };

  getVersion = (): number => this.version;

  private emit(): void {
    this.version++;
    for (const cb of this.listeners) cb();
  }
}

function disposeScene(scene: THREE.Object3D): void {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      for (const value of Object.values(m)) if (value && (value as THREE.Texture).isTexture) (value as THREE.Texture).dispose();
      m.dispose();
    }
  });
}
