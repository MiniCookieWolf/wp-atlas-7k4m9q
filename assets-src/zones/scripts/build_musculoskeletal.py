# Build the `musculoskeletal` zone from BodyParts3D skeletal/muscular OBJs + Linda's diaphragm fit.
# Scannable meshes (14 total — 6 skeletal, 7 muscular, 1 lymphatic/hematopoietic):
#   cranium, mandible, cervical_vertebrae, thoracic_rib_cage, sternum, caudal_vertebrae,
#   diaphragm_muscle, masseter_muscle, temporalis_muscle, intercostal_muscles,
#   rectus_abdominis, biceps_brachii, quadriceps_femoris, bone_marrow
import sys
import math
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

UNIT = 0.045  # 4.5 cm per zone unit -> full standing skeleton/muscle cutaway spans ~22 units nicely inside enclosure
col = new_scene()

loaded = load_fit_collections(['reference_diaphragm'])
di_col = loaded['reference_diaphragm']

M = {
    'bone': material('ms_bone', '#EFE8D8', 0.42),
    'cart': material('ms_cartilage', '#D9DFDF', 0.34),
    'muscle': material('ms_muscle', '#B84C4C', 0.42),
    'muscle_deep': material('ms_muscle_deep', '#9A383C', 0.46),
    'marrow': material('ms_marrow', '#D96459', 0.32, emit='#FF7466', emit_strength=0.45),
    'shell': material('ms_shell', '#24211C', 0.72),
    'ring': material('ms_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

# Roomy anatomical skeletal/myology cutaway vault
make_chamber_shell(col, rx=11.5, ry=19.5, rz=9.5, mat=M['shell'], seed=13)

ANCHOR_MM = Vector((0.0, -110.0, 1180.0))  # mid-thorax BodyParts3D reference origin in mm
SCALE_FIT = 0.85

# Real BodyParts3D skeletal structures
import_bp3d_obj_ids('cranium', ('FJ3200', 'FJ3274', 'FJ3380', 'FJ3309'), ANCHOR_MM, UNIT, M['bone'], col, max_tris=2600, scale_mul=SCALE_FIT)
import_bp3d_obj_ids('mandible', ('FJ3289',), ANCHOR_MM, UNIT, M['bone'], col, max_tris=1400, scale_mul=SCALE_FIT)
import_bp3d_obj_ids('cervical_vertebrae', ('FJ3176', 'FJ3177', 'FJ3202'), ANCHOR_MM, UNIT, M['bone'], col, max_tris=1200, scale_mul=SCALE_FIT)
import_bp3d_obj_ids('sternum', ('FJ3178', 'FJ3290'), ANCHOR_MM, UNIT, M['bone'], col, max_tris=1200, scale_mul=SCALE_FIT)
import_bp3d_obj_ids('thoracic_rib_cage', ('FJ3228', 'FJ3231', 'FJ3234', 'FJ3334', 'FJ3340', 'FJ3346'),
                    ANCHOR_MM, UNIT, M['bone'], col, max_tris=2800, scale_mul=SCALE_FIT)

# Caudal vertebrae: BodyParts3D sacrum base + articulated vulpine tail vertebral chain extending posteriorly
caudal_base = import_bp3d_obj_ids('_tmp_sacrum', ('FJ3393',), ANCHOR_MM, UNIT, M['bone'], col, max_tris=800, scale_mul=SCALE_FIT)
cv_bm = bmesh.new()
if caudal_base:
    cv_bm.from_mesh(caudal_base.data)
    bpy.data.objects.remove(caudal_base, do_unlink=True)
tail_t = Tube([G(0.0, -4.6, -1.2), G(0.0, -5.8, -3.5), G(0.0, -5.6, -5.8), G(0.0, -4.2, -7.2)], step=0.25, K=10)
part_tail = tail_t.build(lambda s, a, L=tail_t.L: (0.28 - 0.16 * (s / L)) * (0.75 + 0.25 * abs(math.cos(s * 6.0))),
                         lambda s, a: 'cv', cap_start=True, cap_end=True)['cv']
me = bpy.data.meshes.new('_tmp_tail'); part_tail.to_mesh(me); part_tail.free()
cv_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('caudal_vertebrae', cv_bm, M['bone'], col, smooth=True)

# Real BodyParts3D musculature + Linda's diaphragm
di_anchor = collection_center([di_col])
import_bp3d_mesh('diaphragm_muscle', find_bp3d_objects([di_col], ['diaphragm']), di_anchor, UNIT, M['muscle'], col,
                 max_tris=1600, offset=Vector((0.0, 0.0, -4.2)))
import_bp3d_obj_ids('biceps_brachii', ('FJ1478', 'FJ1478M', 'FJ1512', 'FJ1512M'), ANCHOR_MM, UNIT, M['muscle'], col, max_tris=1800, scale_mul=SCALE_FIT)
import_bp3d_obj_ids('quadriceps_femoris', ('FJ1433', 'FJ1433M', 'FJ1441', 'FJ1441M', 'FJ1442', 'FJ1442M', 'FJ1443', 'FJ1443M'),
                    ANCHOR_MM, UNIT, M['muscle'], col, max_tris=2400, scale_mul=SCALE_FIT)
import_bp3d_obj_ids('intercostal_muscles', ('FJ1451M', 'FJ1454M', 'FJ1455M'), ANCHOR_MM, UNIT, M['muscle_deep'], col, max_tris=1800, scale_mul=SCALE_FIT)

# Distinct cranial & abdominal musculature + medullary bone marrow window
ms_bm = bmesh.new()
tp_bm = bmesh.new()
for sx in (-1.0, 1.0):
    sub_m = bmesh.new()
    bmesh.ops.create_uvsphere(sub_m, u_segments=12, v_segments=8, radius=1.0)
    cm = G(sx * 1.12, 4.9, 0.75)
    for v in sub_m.verts:
        v.co = Vector((v.co.x * 0.25, v.co.y * 0.55, v.co.z * 0.65)) + cm
    me = bpy.data.meshes.new('_tmp_mas'); sub_m.to_mesh(me); sub_m.free()
    ms_bm.from_mesh(me); bpy.data.meshes.remove(me)

    sub_t = bmesh.new()
    bmesh.ops.create_uvsphere(sub_t, u_segments=12, v_segments=8, radius=1.0)
    ct = G(sx * 1.25, 6.2, 0.2)
    for v in sub_t.verts:
        v.co = Vector((v.co.x * 0.22, v.co.y * 0.75, v.co.z * 0.75)) + ct
    me2 = bpy.data.meshes.new('_tmp_tem'); sub_t.to_mesh(me2); sub_t.free()
    tp_bm.from_mesh(me2); bpy.data.meshes.remove(me2)
mesh_object('masseter_muscle', ms_bm, M['muscle'], col, smooth=True)
mesh_object('temporalis_muscle', tp_bm, M['muscle_deep'], col, smooth=True)

ra_bm = bmesh.new()
for sx in (-0.52, 0.52):
    for seg_y in (-0.8, -1.9, -3.0, -4.1):
        sub = bmesh.new()
        bmesh.ops.create_uvsphere(sub, u_segments=12, v_segments=8, radius=1.0)
        c = G(sx, seg_y, 1.65)
        for v in sub.verts:
            v.co = Vector((v.co.x * 0.42, v.co.y * 0.22, v.co.z * 0.46)) + c
        me = bpy.data.meshes.new('_tmp_ra'); sub.to_mesh(me); sub.free()
        ra_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('rectus_abdominis', ra_bm, M['muscle'], col, smooth=True)

# Sternal/femoral red bone_marrow trabecular window (lymphatic/hematopoietic site)
add_sphere_part('bone_marrow', (0.0, 1.15, 2.25), (0.36, 0.95, 0.26), M['marrow'], col)

SPN = [0.0, 2.8, 7.6]
LOK = [0.0, 1.8, 0.5]
EX_EXT = [0.0, 3.2, 8.6]
add_portal_ring('_portal_to_exterior', EX_EXT, (0, 0, 1), 0.75, col, M['ring'])

for c in loaded.values():
    for o in list(c.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)

print(f'musculoskeletal total tris: {tris(col)}')
export('musculoskeletal', col, UNIT, LICENSE_TEXT)
save_config('musculoskeletal', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'musculoskeletal_to_exterior', 'to': 'exterior', 'position': EX_EXT, 'radius': 0.75},
    ],
    'unitScale': UNIT,
})
