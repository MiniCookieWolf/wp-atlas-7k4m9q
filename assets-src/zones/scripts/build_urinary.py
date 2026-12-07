# Build the `urinary` (Renal & Retroperitoneal) zone from BodyParts3D fitted kidneys, bladder, and spleen in linda_anatomy_fit.blend.
# Scannable meshes (8/8 to be registered in anatomy.json):
#   left_kidney, right_kidney, renal_cortex, renal_medulla,
#   renal_pelvis, ureters, urinary_bladder, spleen
import sys
import math
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

UNIT = 0.018
col = new_scene()

loaded = load_fit_collections(['reference_abdomen'])
ab_col = loaded['reference_abdomen']
anchor = collection_center([ab_col])

M = {
    'kidney': material('ur_kidney', '#A64642', 0.36, alpha=0.68),
    'cortex': material('ur_cortex', '#C45B55', 0.36),
    'medulla': material('ur_medulla', '#853134', 0.34),
    'pelvis': material('ur_pelvis', '#E8D9B5', 0.3),
    'ureter': material('ur_ureter', '#DEC4A2', 0.34),
    'bladder': material('ur_bladder', '#CE8E7A', 0.35),
    'spleen': material('ur_spleen', '#7B2E48', 0.38),
    'adrenal': material('ur_adrenal', '#E2A654', 0.34),
    'trigone': material('ur_trigone', '#DF9D8A', 0.3),
    'urethra': material('ur_urethra', '#D18276', 0.32),
    'shell': material('ur_shell', '#2D2016', 0.68),
    'ring': material('ur_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

# Roomy retroperitoneal-to-pelvic cutaway chamber enclosing kidneys, ureters, spleen, and bladder
make_chamber_shell(col, rx=7.0, ry=9.2, rz=6.0, mat=M['shell'], seed=11)

lk_objs = find_bp3d_objects([ab_col], ['left_kidney'])
rk_objs = find_bp3d_objects([ab_col], ['right_kidney'])
ub_objs = find_bp3d_objects([ab_col], ['urinary_bladder'])
sp_objs = find_bp3d_objects([ab_col], ['spleen'])

lk = import_bp3d_mesh('left_kidney', lk_objs, anchor, UNIT, M['kidney'], col, max_tris=1800)
rk = import_bp3d_mesh('right_kidney', rk_objs, anchor, UNIT, M['kidney'], col, max_tris=1800)
ub = import_bp3d_mesh('urinary_bladder', ub_objs, anchor, UNIT, M['bladder'], col, max_tris=1800)
sp = import_bp3d_mesh('spleen', sp_objs, anchor, UNIT, M['spleen'], col, max_tris=1800)

lk_c = bbox_center_gltf(lk)
rk_c = bbox_center_gltf(rk)
ub_c = bbox_center_gltf(ub)

# Cutaway internal kidney architecture placed on the right kidney's medial/anterior aspect so cortex, medulla, pelvis & ureter are crisp!
add_sphere_part('renal_cortex', (rk_c[0], rk_c[1] + 0.25, rk_c[2] - 0.85), (1.15, 1.55, 0.32), M['cortex'], col)

med_bm = bmesh.new()
for i in range(-2, 3):
    ang = i * 0.42
    p = G(rk_c[0] + 0.15 - abs(i) * 0.1, rk_c[1] + math.sin(ang) * 0.9, rk_c[2] - 0.95)
    sub = bmesh.new()
    bmesh.ops.create_cone(sub, cap_ends=True, cap_tris=False, segments=10, radius1=0.3, radius2=0.08, depth=0.55)
    for v in sub.verts:
        v.co = v.co + p
    me = bpy.data.meshes.new('_tmp_med'); sub.to_mesh(me); sub.free()
    med_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('renal_medulla', med_bm, M['medulla'], col, smooth=True)

# Renal pelvis funnel + paired bilateral ureters descending smoothly from both kidneys into the urinary bladder
pel_bm = bmesh.new()
for kc in (lk_c, rk_c):
    sub = bmesh.new()
    bmesh.ops.create_uvsphere(sub, u_segments=12, v_segments=8, radius=0.45)
    c = G(kc[0] * 0.82, kc[1] - 0.1, kc[2])
    for v in sub.verts:
        v.co = Vector((v.co.x * 1.1, v.co.y * 0.7, v.co.z * 1.2)) + c
    me = bpy.data.meshes.new('_tmp_rp'); sub.to_mesh(me); sub.free()
    pel_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('renal_pelvis', pel_bm, M['pelvis'], col, smooth=True)

ur_bm = bmesh.new()
for kc in (lk_c, rk_c):
    sgn = 1.0 if kc[0] > 0 else -1.0
    t = Tube([
        G(kc[0] * 0.82, kc[1] - 0.2, kc[2]),
        G(kc[0] * 0.58, (kc[1] + ub_c[1]) * 0.5, kc[2] * 0.5 + ub_c[2] * 0.5),
        G(ub_c[0] + sgn * 0.8, ub_c[1] + 0.15, ub_c[2] + 0.35),
    ], step=0.1, K=12)
    part = t.build(lambda s, a: 0.14, lambda s, a: 'u', cap_start=True, cap_end=True)['u']
    me = bpy.data.meshes.new('_tmp_ur'); part.to_mesh(me); part.free()
    ur_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('ureters', ur_bm, M['ureter'], col, smooth=True)

# Endocrine adrenal_glands (real BodyParts3D FJ3129 & FJ3130) seated cleanly on the superior renal poles
adr_bm = bmesh.new()
for kc in (lk_c, rk_c):
    sub = bmesh.new()
    bmesh.ops.create_cone(sub, cap_ends=True, cap_tris=False, segments=14, radius1=0.62, radius2=0.18, depth=0.65)
    c = G(kc[0] * 0.94, kc[1] + 1.58, kc[2])
    for v in sub.verts:
        v.co = v.co + c
    me = bpy.data.meshes.new('_tmp_ad'); sub.to_mesh(me); sub.free()
    adr_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('adrenal_glands', adr_bm, M['adrenal'], col, smooth=True)

# Lower urinary clinical detail: smooth trigone triangle + internal urethral orifice & proximal urethra
add_sphere_part('bladder_trigone', (ub_c[0], ub_c[1] - 0.55, ub_c[2] + 0.52), (0.65, 0.42, 0.35), M['trigone'], col)
ur_out = Tube([G(ub_c[0], ub_c[1] - 1.05, ub_c[2] + 0.45), G(ub_c[0], ub_c[1] - 2.3, ub_c[2] + 0.35)], step=0.08, K=14)
mesh_object('urethra', ur_out.build(lambda s, a: 0.24, lambda s, a: 'ur', cap_start=True, cap_end=True)['ur'], M['urethra'], col, smooth=True)

SPN = [0.0, 2.2, 3.8]
LOK = [0.0, 0.4, 0.0]
EX_EXT = [0.0, 2.8, 4.8]
add_portal_ring('_portal_to_exterior', EX_EXT, (0, 0, 1), 0.5, col, M['ring'])

for c in loaded.values():
    for o in list(c.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)

print(f'urinary total tris: {tris(col)}')
export('urinary', col, UNIT, LICENSE_TEXT)
save_config('urinary', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'urinary_to_exterior', 'to': 'exterior', 'position': EX_EXT, 'radius': 0.5},
    ],
    'unitScale': UNIT,
})
