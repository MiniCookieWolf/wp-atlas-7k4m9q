import { type Bone, Matrix4, type Object3D, type Quaternion, type SkinnedMesh, Vector3 } from 'three';

export interface SurfaceBinding {
  chestBone: Object3D;
  mesh: SkinnedMesh;
  apexIndex: number;
  tris: [number, number][];
}

const tmpV0 = new Vector3();
const tmpVB = new Vector3();
const tmpVC = new Vector3();
const tmpE1 = new Vector3();
const tmpE2 = new Vector3();
const tmpCross = new Vector3();
const tmpNormal = new Vector3();
const tmpUp = new Vector3();
const tmpX = new Vector3();
const tmpY = new Vector3();
const tmpBasis = new Matrix4();

/** Walk to the highest non-Scene ancestor of `bone` and select the character's breathing body SkinnedMesh. */
export function findBodySkinnedMesh(bone: Object3D): SkinnedMesh | null {
  let top: Object3D | null = bone.parent;
  while (top?.parent && top.parent.type !== 'Scene') {
    top = top.parent;
  }
  if (!top) return null;

  let bestBreathe: SkinnedMesh | null = null;
  let breatheCount = -1;
  let bestAny: SkinnedMesh | null = null;
  let anyCount = -1;

  top.traverse((obj) => {
    const m = obj as SkinnedMesh;
    if (!m.isSkinnedMesh || !m.skeleton?.bones.includes(bone as Bone)) return;
    const count = m.geometry?.attributes?.position?.count ?? 0;
    if (m.morphTargetDictionary?.breathe !== undefined) {
      if (count > breatheCount) {
        breatheCount = count;
        bestBreathe = m;
      }
    } else if (count > anyCount) {
      anyCount = count;
      bestAny = m;
    }
  });

  return bestBreathe ?? bestAny;
}

/** Bind a chest bone anchor to the nearest vertex and incident triangles on the character's skinned body mesh. */
export function bindSurfaceVertex(chestBone: Object3D, targetWorldPos: Vector3): SurfaceBinding | null {
  const mesh = findBodySkinnedMesh(chestBone);
  if (!mesh) return null;
  const pos = mesh.geometry?.attributes?.position;
  if (!pos || pos.count === 0) return null;

  mesh.updateWorldMatrix(true, false);
  mesh.skeleton?.update();

  let apexIndex = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, tmpV0).applyMatrix4(mesh.matrixWorld);
    const dSq = tmpV0.distanceToSquared(targetWorldPos);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      apexIndex = i;
    }
  }

  const tris: [number, number][] = [];
  const index = mesh.geometry.index;
  if (index) {
    const triCount = Math.floor(index.count / 3);
    for (let t = 0; t < triCount; t++) {
      const a = index.getX(t * 3);
      const b = index.getX(t * 3 + 1);
      const c = index.getX(t * 3 + 2);
      if (a === apexIndex) tris.push([b, c]);
      else if (b === apexIndex) tris.push([c, a]);
      else if (c === apexIndex) tris.push([a, b]);
    }
  } else {
    const triCount = Math.floor(pos.count / 3);
    for (let t = 0; t < triCount; t++) {
      const a = t * 3;
      const b = t * 3 + 1;
      const c = t * 3 + 2;
      if (a === apexIndex) tris.push([b, c]);
      else if (b === apexIndex) tris.push([c, a]);
      else if (c === apexIndex) tris.push([a, b]);
    }
  }

  return { chestBone, mesh, apexIndex, tris };
}

/** Evaluate live skinned + morphed vertex position and outward surface orientation (`+Z` local along normal). */
export function sampleSurfaceBinding(
  binding: SurfaceBinding,
  outPos: Vector3,
  outQuat: Quaternion,
  lift = 0.0004,
): boolean {
  const { mesh, apexIndex, tris } = binding;
  if (!mesh.parent) return false;

  mesh.updateWorldMatrix(true, false);
  mesh.getVertexPosition(apexIndex, tmpV0).applyMatrix4(mesh.matrixWorld);

  tmpNormal.set(0, 0, 0);
  for (let i = 0; i < tris.length; i++) {
    const [b, c] = tris[i]!;
    mesh.getVertexPosition(b, tmpVB).applyMatrix4(mesh.matrixWorld);
    mesh.getVertexPosition(c, tmpVC).applyMatrix4(mesh.matrixWorld);
    tmpE1.subVectors(tmpVB, tmpV0);
    tmpE2.subVectors(tmpVC, tmpV0);
    tmpCross.crossVectors(tmpE1, tmpE2);
    tmpNormal.add(tmpCross);
  }

  if (tmpNormal.lengthSq() < 1e-10) {
    tmpNormal.set(0, 1, 0);
  } else {
    tmpNormal.normalize();
  }
  if (tmpNormal.y < 0) tmpNormal.negate();

  outPos.copy(tmpV0).addScaledVector(tmpNormal, lift);

  tmpUp.set(0, 0, -1);
  if (Math.abs(tmpNormal.dot(tmpUp)) > 0.95) {
    tmpUp.set(1, 0, 0);
  }
  tmpX.crossVectors(tmpUp, tmpNormal).normalize();
  tmpY.crossVectors(tmpNormal, tmpX);
  tmpBasis.makeBasis(tmpX, tmpY, tmpNormal);
  outQuat.setFromRotationMatrix(tmpBasis);
  return true;
}
