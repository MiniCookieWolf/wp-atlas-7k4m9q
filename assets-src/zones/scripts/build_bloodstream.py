# Anatomically accurate systemic, pulmonary, and hepatic portal bloodstream vascular highway.
# Flyable open-lumen vessels connecting Heart, Lungs (alveolar capillaries), Brain (BBB),
# Small Intestine (villi -> hepatic portal vein -> Hepatobiliary liver sinusoids),
# Kidneys (urinary), Uterus (reproductive tract), Bone Marrow/Muscle, and Cutaneous plexus.
import sys
import math
import random
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.025
random.seed(11)
col = new_scene()

M = {
    'artery': material('bs_artery', '#C83546', 0.30, emit='#61131d', emit_strength=0.14),
    'vein': material('bs_vein', '#56397A', 0.34, emit='#201435', emit_strength=0.14),
    'portal': material('bs_portal', '#7E356B', 0.34, emit='#33122b', emit_strength=0.14),
    'plexus': material('bs_plexus', '#9E425D', 0.36, emit='#401624', emit_strength=0.14),
    'rbc': material('bs_rbc', '#D92B38', 0.25, emit='#7A141D', emit_strength=0.22),
    'back': material('bs_backdrop', '#220D14', 0.8),
}


def build_vessel(name, pts_xyz, r0, r1, mat, segs=18, steps=26):
    pts = [G(*p) for p in pts_xyz]
    curve = catmull(pts, steps)
    bm = sweep(curve, lambda i, t: circle(r0 + (r1 - r0) * t, segs), caps=False, K=segs)
    return mesh_object(name, bm, mat, col)


# --- Arterial systemic trunk (Heart -> Arch -> Thoracic & Abdominal Aorta) ---
build_vessel('thoracic_aorta', [
    (0.25, 3.0, 0.0),
    (0.25, 3.75, -0.15),
    (0.05, 3.55, -0.35),
    (0.0, 2.0, -0.35),
    (0.0, 0.8, -0.35),
], 0.44, 0.40, M['artery'], segs=20, steps=28)

build_vessel('abdominal_aorta', [
    (0.0, 0.8, -0.35),
    (0.0, -0.8, -0.35),
    (0.0, -2.2, -0.35),
    (0.0, -3.5, -0.35),
], 0.40, 0.34, M['artery'], segs=20, steps=24)

# --- Venous systemic trunk (SVC + IVC returning to Heart Right Atrium) ---
build_vessel('superior_vena_cava', [
    (-0.25, 5.2, -0.1),
    (-0.30, 4.1, -0.05),
    (-0.22, 3.0, 0.20),
], 0.36, 0.42, M['vein'], segs=18, steps=20)

build_vessel('inferior_vena_cava', [
    (0.0, -3.5, 0.35),
    (0.0, -1.8, 0.35),
    (-0.1, 0.2, 0.35),
    (-0.18, 2.0, 0.30),
    (-0.22, 3.0, 0.22),
], 0.36, 0.44, M['vein'], segs=20, steps=28)

# --- Cranial Brain BBB loop (Aortic Arch -> Internal Carotid Artery -> Brain BBB -> Internal Jugular Vein -> SVC) ---
build_vessel('internal_carotid_artery', [
    (0.20, 3.75, -0.15),
    (0.38, 4.75, -0.15),
    (0.26, 5.55, -0.12),
    (0.0, 5.80, -0.10),
], 0.28, 0.26, M['artery'], segs=16, steps=20)

build_vessel('internal_jugular_vein', [
    (0.0, 5.80, -0.10),
    (-0.28, 5.45, -0.08),
    (-0.32, 4.45, -0.05),
    (-0.28, 3.85, -0.02),
], 0.26, 0.30, M['vein'], segs=16, steps=20)

# --- Pulmonary Gas-Exchange Loop (Heart RV -> Pulmonary Artery -> Lung Alveoli -> Pulmonary Vein -> Heart LA) ---
build_vessel('pulmonary_artery_branch', [
    (0.0, 2.95, 0.35),
    (1.20, 2.65, 0.30),
    (2.40, 2.00, 0.20),
], 0.32, 0.28, M['vein'], segs=16, steps=18)

build_vessel('pulmonary_vein_branch', [
    (2.40, 1.80, 0.22),
    (1.30, 2.15, 0.32),
    (0.15, 2.85, 0.32),
], 0.28, 0.32, M['artery'], segs=16, steps=18)

# --- Hepatic Portal & Digestive Absorption Loop (Aorta -> SMA -> Small Intestine Villi -> Hepatic Portal Vein -> Liver -> Hepatic Vein -> IVC) ---
build_vessel('celiac_hepatic_artery', [
    (0.0, -0.35, -0.35),
    (-1.15, -0.45, -0.15),
    (-2.30, -0.60, 0.10),
], 0.28, 0.25, M['artery'], segs=14, steps=16)

build_vessel('superior_mesenteric_artery', [
    (0.0, -1.25, -0.35),
    (-1.25, -1.55, -0.10),
    (-2.40, -1.90, 0.20),
], 0.28, 0.26, M['artery'], segs=14, steps=16)

build_vessel('hepatic_portal_vein', [
    (-2.40, -1.90, 0.20),
    (-2.45, -1.25, 0.18),
    (-2.30, -0.60, 0.10),
], 0.29, 0.31, M['portal'], segs=16, steps=16)

build_vessel('hepatic_vein', [
    (-2.25, -0.45, 0.18),
    (-1.15, -0.10, 0.30),
    (-0.10, 0.15, 0.35),
], 0.28, 0.31, M['vein'], segs=14, steps=16)

# --- Renal Filtration Loop (Abdominal Aorta -> Renal Artery -> Kidney -> Renal Vein -> IVC) ---
build_vessel('renal_artery', [
    (0.0, -2.00, -0.35),
    (1.20, -1.95, -0.12),
    (2.30, -1.90, 0.10),
], 0.28, 0.25, M['artery'], segs=14, steps=16)

build_vessel('renal_vein', [
    (2.30, -1.80, 0.16),
    (1.15, -1.82, 0.28),
    (0.0, -1.85, 0.35),
], 0.26, 0.30, M['vein'], segs=14, steps=16)

# --- Pelvic Uterine & Femoral/Marrow Branches + Cutaneous Dermal Plexus ---
build_vessel('internal_iliac_uterine_artery', [
    (0.0, -3.45, -0.35),
    (-0.85, -3.85, -0.05),
    (-1.60, -4.10, 0.20),
], 0.29, 0.26, M['artery'], segs=14, steps=16)

build_vessel('femoral_nutrient_artery', [
    (0.0, -3.45, -0.35),
    (1.05, -3.90, -0.05),
    (1.90, -4.20, 0.15),
], 0.29, 0.26, M['artery'], segs=14, steps=16)

build_vessel('cutaneous_vascular_plexus', [
    (-0.10, 0.50, -0.25),
    (-1.35, 0.70, 0.05),
    (-2.50, 0.80, 0.30),
], 0.26, 0.25, M['plexus'], segs=14, steps=16)

# --- Decorative erythrocytes drifting through vessel lumens (non-scannable) ---
rbm = bmesh.new()
rbc_spots = [
    (0.15, 3.4, -0.2), (-0.15, 2.2, 0.3), (0.0, -0.5, -0.3), (-0.05, -2.5, 0.3),
    (1.4, 2.3, 0.28), (-1.4, -1.6, 0.05), (-2.4, -1.2, 0.15), (1.3, -1.9, 0.0),
    (0.25, 4.9, -0.14), (-1.1, -3.9, 0.05), (1.1, -3.9, 0.05), (-1.5, 0.72, 0.15),
]
for idx, (rx, ry, rz) in enumerate(rbc_spots):
    bmesh.ops.create_icosphere(
        rbm,
        subdivisions=2,
        radius=0.085,
        matrix=Matrix.Translation(G(rx, ry, rz))
        @ Matrix.Rotation(idx * 0.7, 4, 'Z')
        @ Matrix.Diagonal((1.0, 1.0, 0.42, 1.0)),
    )
mesh_object('_bloodstream_rbcs', rbm, M['rbc'], col)

# --- Deep dark vascular backdrop sphere surrounding the lumen network ---
bbm = bmesh.new()
bmesh.ops.create_uvsphere(
    bbm,
    u_segments=32,
    v_segments=16,
    radius=1.0,
    matrix=Matrix.Translation(G(0, 0.4, 0)) @ Matrix.Diagonal((5.5, 3.0, 7.8, 1.0)),
)
bmesh.ops.reverse_faces(bbm, faces=bbm.faces)
mesh_object('_bloodstream_backdrop', bbm, M['back'], col)

sp = G(0.0, 1.2, 1.65)
look_pt = G(0.0, 1.8, 0.0)
save_config('bloodstream', {
    'unitScale': UNIT,
    'spawn': {'position': gltf(sp), 'lookAt': gltf(look_pt)},
    'entrances': {
        'bloodstream_to_heart': [0.0, 3.0, 0.32],
        'bloodstream_to_lungs': [2.4, 1.9, 0.2],
        'bloodstream_to_brain': [0.0, 5.8, -0.1],
        'bloodstream_to_hepatobiliary': [-2.3, -0.6, 0.1],
        'bloodstream_to_small_intestine': [-2.4, -1.9, 0.2],
        'bloodstream_to_urinary': [2.3, -1.9, 0.1],
        'bloodstream_to_reproductive_tract': [-1.6, -4.1, 0.2],
        'bloodstream_to_musculoskeletal': [1.9, -4.2, 0.15],
        'bloodstream_to_integumentary': [-2.5, 0.8, 0.3],
    },
    'tris': tris(col),
})
export('bloodstream', col, UNIT, 'Original geometry (Wanderpaw Omnibus) systemic, pulmonary & portal bloodstream highway')
