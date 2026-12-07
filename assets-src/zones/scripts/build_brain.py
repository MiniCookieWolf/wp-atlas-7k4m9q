# Build the `brain` zone from all 58 BodyParts3D brain structures fitted to Linda in linda_anatomy_fit.blend.
# Scannable meshes (20/20 in anatomy.json):
#   frontal_lobe, parietal_lobe, temporal_lobe, occipital_lobe, corpus_callosum,
#   hippocampus, amygdala, thalamus, hypothalamus, pituitary_gland, pineal_gland,
#   olfactory_bulb, cerebellum, midbrain, pons, medulla_oblongata,
#   reticular_activating_system, ventricles_of_brain, blood_brain_barrier, spinal_cord
import sys
import math
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

UNIT = 0.015
col = new_scene()

loaded = load_fit_collections(['nervous_brain'])
br_col = loaded['nervous_brain']
anchor = collection_center([br_col])

M = {
    'frontal': material('br_frontal', '#D9A7C7', 0.36, alpha=0.58),
    'parietal': material('br_parietal', '#C697C4', 0.36, alpha=0.58),
    'temporal': material('br_temporal', '#B889BA', 0.36, alpha=0.58),
    'occipital': material('br_occipital', '#A77BB0', 0.36, alpha=0.58),
    'callosum': material('br_callosum', '#F2E7F0', 0.28),
    'limbic': material('br_limbic', '#D98CA5', 0.3),
    'thalamus': material('br_thalamus', '#C78CB8', 0.34),
    'hypo': material('br_hypothal', '#E3A17E', 0.32),
    'gland': material('br_gland', '#F2C17A', 0.25, emit='#FFD488', emit_strength=0.9),
    'olfactory': material('br_olfactory', '#C9E2AE', 0.3),
    'cerebellum': material('br_cerebellum', '#C292A8', 0.38),
    'stem': material('br_stem', '#E5CED8', 0.35),
    'ras': material('br_ras', '#9FE3D8', 0.25, emit='#72DFCF', emit_strength=1.4),
    'ventricle': material('br_ventricle', '#78C2EA', 0.16, alpha=0.68),
    'bbb': material('br_bbb', '#E8838B', 0.3),
    'shell': material('br_shell', '#1B1733', 0.72),
    'ring': material('br_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

# Cranial vault interior chamber enclosing the brain
make_chamber_shell(col, rx=7.2, ry=6.5, rz=7.5, mat=M['shell'], seed=7)

def pick(*subs):
    return find_bp3d_objects([br_col], list(subs))

# Direct BodyParts3D cortical lobes, deep nuclei, brainstem, cerebellum & ventricles
# Slight hemisphere outward spread (+0.45 left/right X) creates a clear central fly-through fissure to deep brain structures!
def hemi_offset(objs):
    l_objs = [o for o in objs if 'left_' in o.name.lower()]
    r_objs = [o for o in objs if 'right_' in o.name.lower()]
    mid_objs = [o for o in objs if o not in l_objs and o not in r_objs]
    return l_objs, r_objs, mid_objs

def import_split_lobe(name, objs, mat, max_tris=1500):
    l_objs, r_objs, mid_objs = hemi_offset(objs)
    bm = bmesh.new()
    for subset, off in ((l_objs, Vector((-0.55, 0, 0))), (r_objs, Vector((0.55, 0, 0))), (mid_objs, Vector((0, 0, 0)))):
        if not subset:
            continue
        tmp = import_bp3d_mesh(f'_tmp_{name}', subset, anchor, UNIT, mat, col, max_tris=max(350, max_tris // 2), offset=off)
        bm.from_mesh(tmp.data)
        bpy.data.objects.remove(tmp, do_unlink=True)
    return mesh_object(name, bm, mat, col, smooth=True)

import_split_lobe('frontal_lobe', pick('frontal_gyrus', 'precentral_gyrus'), M['frontal'], max_tris=1800)
import_split_lobe('parietal_lobe', pick('postcentral_gyrus', 'parietal_lobule', 'angular_gyrus', 'supramarginal_gyrus', 'cingulate_gyrus'), M['parietal'], max_tris=1800)
import_split_lobe('temporal_lobe', pick('temporal_gyrus', 'fusiform_gyrus', 'insula', 'parahippocampal_gyrus'), M['temporal'], max_tris=1600)
import_split_lobe('occipital_lobe', pick('occipital_lobe'), M['occipital'], max_tris=1400)

import_bp3d_mesh('hippocampus', pick('hippocampus'), anchor, UNIT, M['limbic'], col, max_tris=1100)
import_bp3d_mesh('hypothalamus', pick('hypothalamus', 'tuber_cinereum'), anchor, UNIT, M['hypo'], col, max_tris=900)
import_bp3d_mesh('pineal_gland', pick('pineal_body'), anchor, UNIT, M['gland'], col, max_tris=600)
import_bp3d_mesh('cerebellum', pick('cerebellum'), anchor, UNIT, M['cerebellum'], col, max_tris=1600)
import_bp3d_mesh('midbrain', pick('midbrain', 'colliculus'), anchor, UNIT, M['stem'], col, max_tris=900)
import_bp3d_mesh('pons', pick('pons'), anchor, UNIT, M['stem'], col, max_tris=900)
import_bp3d_mesh('medulla_oblongata', pick('medulla_oblongata'), anchor, UNIT, M['stem'], col, max_tris=900)
import_bp3d_mesh('ventricles_of_brain', pick('ventricle'), anchor, UNIT, M['ventricle'], col, max_tris=1500)

# Complementary deep anatomical structures tucked precisely within the central sagittal corridor
cc = Tube([G(0.0, 1.35, -2.1), G(0.0, 1.75, -0.4), G(0.0, 1.45, 1.5), G(0.0, 0.95, 2.2)], step=0.1, K=16)
cc_bm = cc.build(lambda s, a: 0.34, lambda s, a: 'cc', cap_start=True, cap_end=True)['cc']
mesh_object('corpus_callosum', cc_bm, M['callosum'], col, smooth=True)

th_bm = bmesh.new()
for sx in (-0.52, 0.52):
    sub = bmesh.new()
    bmesh.ops.create_uvsphere(sub, u_segments=14, v_segments=10, radius=1.0)
    c = G(sx, 0.65, 0.25)
    for v in sub.verts:
        v.co = Vector((v.co.x * 0.42, v.co.y * 0.68, v.co.z * 0.45)) + c
    me = bpy.data.meshes.new('_tmp_th'); sub.to_mesh(me); sub.free()
    th_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('thalamus', th_bm, M['thalamus'], col, smooth=True)

am_bm = bmesh.new()
for sx in (-1.35, 1.35):
    sub = bmesh.new()
    bmesh.ops.create_uvsphere(sub, u_segments=12, v_segments=8, radius=0.34)
    c = G(sx, -0.45, -1.1)
    for v in sub.verts:
        v.co = v.co + c
    me = bpy.data.meshes.new('_tmp_am'); sub.to_mesh(me); sub.free()
    am_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('amygdala', am_bm, M['limbic'], col, smooth=True)

add_sphere_part('pituitary_gland', (0.0, -0.85, -1.85), (0.28, 0.26, 0.26), M['gland'], col)

ob_bm = bmesh.new()
for sx in (-0.42, 0.42):
    t = Tube([G(sx, -0.2, -1.8), G(sx, -0.45, -3.1), G(sx, -0.5, -4.1)], step=0.08, K=12)
    part = t.build(lambda s, a, L=t.L: 0.14 + 0.14 * smooth01(0.5 * L, L, s), lambda s, a: 'ob', cap_start=True, cap_end=True)['ob']
    me = bpy.data.meshes.new('_tmp_ob'); part.to_mesh(me); part.free()
    ob_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('olfactory_bulb', ob_bm, M['olfactory'], col, smooth=True)

ras = Tube([G(0.0, -3.1, 0.2), G(0.0, -1.5, 0.1), G(0.0, 0.2, 0.25)], step=0.08, K=12)
ras_bm = ras.build(lambda s, a: 0.16, lambda s, a: 'ras', cap_start=True, cap_end=True)['ras']
mesh_object('reticular_activating_system', ras_bm, M['ras'], col, smooth=True)

sc = Tube([G(0.0, -3.5, 0.3), G(0.0, -4.6, 0.4), G(0.0, -5.6, 0.45)], step=0.1, K=16)
sc_bm = sc.build(lambda s, a: 0.42, lambda s, a: 'sc', cap_start=True, cap_end=True)['sc']
mesh_object('spinal_cord', sc_bm, M['stem'], col, smooth=True)

bbb = Tube([G(2.2, 0.8, 1.5), G(2.9, 1.1, 0.4), G(2.4, 1.4, -0.9)], step=0.08, K=12)
bbb_bm = bbb.build(lambda s, a: 0.15, lambda s, a: 'bbb', cap_start=True, cap_end=True)['bbb']
mesh_object('blood_brain_barrier', bbb_bm, M['bbb'], col, smooth=True)

SPN = [0.0, 0.6, -4.2]
LOK = [0.0, 0.4, 0.0]
EX_NASAL = [0.0, -0.5, -4.9]
EX_EXT = [0.0, 3.2, -3.8]
add_portal_ring('_portal_to_nasal', EX_NASAL, (0, 0, -1), 0.45, col, M['ring'])
add_portal_ring('_portal_to_exterior', EX_EXT, (0, 1, -1), 0.45, col, M['ring'])

for c in loaded.values():
    for o in list(c.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)

print(f'brain total tris: {tris(col)}')
export('brain', col, UNIT, LICENSE_TEXT)
save_config('brain', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'brain_to_nasal', 'to': 'nasal_cavity', 'position': EX_NASAL, 'radius': 0.45},
        {'id': 'brain_to_exterior', 'to': 'exterior', 'position': EX_EXT, 'radius': 0.45},
    ],
    'unitScale': UNIT,
})
