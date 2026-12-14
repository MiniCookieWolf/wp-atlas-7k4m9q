// C2.1 Scanner: ray from crosshair, bus forward vector (3rd person), or tap -> first surface hit -> anatomyId.
// Also resolves aimed entrance portals so a quick scan tap can announce where an entrance leads.
import * as THREE from 'three';
import type { AnatomyDatabase, ClassmateConfig, ZoneEntrance } from '../../data/types';

/** glTF loaders make duplicate names unique with a suffix ("lips_1", "lips.001"); strip it when looking up. */
const DUP_SUFFIX = /(?:_\d+|\.\d{3})$/;

/** The anatomyId of an object: its own name or the nearest ancestor's that is in the database. */
export function resolveAnatomyId(object: THREE.Object3D | null, anatomy: AnatomyDatabase): string | null {
  for (let o = object; o; o = o.parent) {
    const name = o.name;
    if (!name || name.startsWith('_')) continue;
    if (Object.hasOwn(anatomy, name)) return name;
    const base = name.replace(DUP_SUFFIX, '');
    if (base !== name && Object.hasOwn(anatomy, base)) return base;
  }
  return null;
}

export interface ScanHit {
  anatomyId: string | null;
  distance: number;
  point: THREE.Vector3;
}

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const entranceSphere = new THREE.Sphere();
const entranceHitPt = new THREE.Vector3();
const entranceRay = new THREE.Ray();

// Linda's pinnae are part of the single skinned body mesh. Classify the
// actual surface intersection in the posed head frame, never a proxy sphere.
function surfaceId(hit: THREE.Intersection, anatomy: AnatomyDatabase) {
  const mesh = hit.object as THREE.SkinnedMesh;
  if ((mesh.name.startsWith('_linda_body')||mesh.name.startsWith('_vixen_body')) && mesh.isSkinnedMesh && anatomy.pinna_auricle?.zone === 'exterior') {
    const head = mesh.skeleton.getBoneByName('head');
    if (head) {
      const p = head.worldToLocal(hit.point.clone());
      const x = Math.abs(p.x);
      // Linda's clinic model (tools/build-linda-clinic.mjs): its ears sit further back and a little wider.
      if (mesh.name === '_linda_body_clinic')
        return p.y > .23 && p.y < .43 && x > .05 && x < .215 && p.z > -.125 && p.z < .135 ? 'pinna_auricle' : resolveAnatomyId(hit.object, anatomy);
        if(mesh.name.startsWith('_vixen_body'))return p.y>.185&&x>.056&&x<.17&&p.z<.12?'pinna_auricle':resolveAnatomyId(hit.object,anatomy);
      if (p.y > .22 && p.y < .425 && x > .068 && x < .19 && p.z > -.015 && p.z < .135 &&
          (p.y > .29 || x > .155 - .87 * (p.y - .22))) return 'pinna_auricle';
    }
  }
  return resolveAnatomyId(hit.object, anatomy);
}

/**
 * Cast from `origin` along unit `direction` against `roots`.
 * Used in 3rd-person view so outer walls blocking the trailing camera cannot hide landmarks directly ahead of the bus.
 */
export function castScanFromRay(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  roots: THREE.Object3D[],
  anatomy: AnatomyDatabase,
  maxDistance: number,
): ScanHit | null {
  raycaster.set(origin, direction.clone().normalize());
  raycaster.far = maxDistance;
  for (const hit of raycaster.intersectObjects(roots, true)) {
    if (!isVisible(hit.object)) continue;
    return { anatomyId: surfaceId(hit, anatomy), distance: hit.distance, point: hit.point.clone() };
  }
  return null;
}

/**
 * Cast from `camera` through normalized device coords (0,0 = crosshair) against `roots`.
 * Returns the first visible surface within `maxDistance`, or null when the beam hits nothing.
 */
export function castScan(
  camera: THREE.Camera,
  ndcX: number,
  ndcY: number,
  roots: THREE.Object3D[],
  anatomy: AnatomyDatabase,
  maxDistance: number,
): ScanHit | null {
  ndc.set(ndcX, ndcY);
  raycaster.setFromCamera(ndc, camera);
  raycaster.far = maxDistance;
  for (const hit of raycaster.intersectObjects(roots, true)) {
    if (!isVisible(hit.object)) continue;
    return { anatomyId: surfaceId(hit, anatomy), distance: hit.distance, point: hit.point.clone() };
  }
  return null;
}

/** Check whether a scan ray intersects any active zone entrance portal sphere within `maxDistance`. */
export function castEntranceScan(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  entrances: readonly ZoneEntrance[],
  maxDistance: number,
): { entrance: ZoneEntrance; distance: number } | null {
  if (entrances.length === 0) return null;
  entranceRay.origin.copy(origin);
  entranceRay.direction.copy(direction).normalize();
  let best: { entrance: ZoneEntrance; distance: number } | null = null;
  for (const entrance of entrances) {
    entranceSphere.center.set(entrance.position[0], entrance.position[1], entrance.position[2]);
    // Keep the margins of the pinna and intact drum available for anatomy scans.
    entranceSphere.radius = /^(enter_ear_|phase_eardrum_|return_eardrum_)/.test(entrance.id)
      ? entrance.radius * .65
      : Math.max(entrance.radius * 1.45, 0.045);
    if (entranceRay.intersectSphere(entranceSphere, entranceHitPt)) {
      const distance = origin.distanceTo(entranceHitPt);
      if (distance <= maxDistance && (!best || distance < best.distance)) {
        best = { entrance, distance };
      }
    }
  }
  return best;
}

/** Human-readable upper-HUD label showing where an aimed entrance leads. */
export function formatEntranceDestination(entrance: ZoneEntrance, config: ClassmateConfig | null): string {
  const destTitle =
    entrance.to === 'exterior'
      ? 'Exterior'
      : (config?.zones.find((z) => z.id === entrance.to)?.title ?? entrance.to.replace(/_/g, ' '));
  const id = entrance.id.toLowerCase();
  let qualifier = '';
  if (id.includes('villi')) qualifier = 'Intestinal Villus Capillary';
  else if (id.includes('alveoli')) qualifier = 'Alveolar Capillary';
  else if (id.includes('bbb') || (id.includes('brain') && id.includes('bloodstream'))) qualifier = 'Blood–Brain Barrier';
  else if ((id.includes('nasal') && id.includes('brain')) || id.includes('cribriform')) qualifier = 'Cribriform Plate';
  else if (id.includes('eardrum_')) qualifier = 'Simulated phase crossing · size slider ≤1%';
  else if (id.includes('auditory_tube')) qualifier = id.endsWith('_left') ? 'Left auditory tube' : 'Right auditory tube';
  else if (id.includes('acoustic_fat')||id.startsWith('jaw_fat_')) qualifier='Mandibular acoustic fat';
  else if (id==='enter_blowhole') qualifier='Single blowhole';
  else if (id.startsWith('enter_ear_')) qualifier = 'External acoustic meatus';
  else if (id.includes('nostril_left')) qualifier = 'Left Nostril';
  else if (id.includes('nostril_right')) qualifier = 'Right Nostril';
  else if (id === 'enter_urethra' || id === 'urinary_to_exterior') qualifier = 'External urethral orifice';
  else if (id === 'enter_mammary' || id === 'mammary_to_exterior') qualifier = 'Lactiferous duct opening';
  else if (id.includes('vagina') || id.includes('pelvis') || id.includes('reproductive_to_exterior')) qualifier = 'Vaginal Orifice';
  else if (id.includes('left')) qualifier = 'Left';
  else if (id.includes('right')) qualifier = 'Right';
  return qualifier ? `Entrance → ${destTitle} (${qualifier})` : `Entrance → ${destTitle}`;
}

function isVisible(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/** A pointer press counts as a tap (not a look-drag) if it is short and barely moves. */
export const TAP_MAX_MS = 300;
export const TAP_MAX_PX = 8;

export const SCAN_RANGE_BUS_LENGTHS = 45;

/** Match the crosshair in chase view while starting the beam in front of the hull. */
export function chaseScanRay(camera: THREE.Camera, bus: THREE.Object3D, len: number) {
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(bus.quaternion).normalize();
  const origin = bus.position.clone().addScaledVector(forward, 0.48 * len);
  const cameraForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const aim = camera.position.clone().addScaledVector(cameraForward, SCAN_RANGE_BUS_LENGTHS * len * 0.6).sub(origin);
  return { origin, direction: aim.dot(forward) > 0.25 * len ? aim.normalize() : forward };
}
