# Build the `lungs` zone from BodyParts3D fitted lung lobes, segmental bronchi, and diaphragm in linda_anatomy_fit.blend.
# Scannable meshes (8/8 in anatomy.json):
#   lobar_bronchus, terminal_bronchiole, respiratory_bronchiole, alveolar_sac,
#   pulmonary_hilum, lung_lobes, visceral_pleura, diaphragm
import sys
import math
import random
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

random.seed(19)
UNIT = 0.020
col = new_scene()

loaded = load_fit_collections(['respiratory_lungs', 'reference_diaphragm'])
lg_col = loaded['respiratory_lungs']
di_col = loaded['reference_diaphragm']
anchor = collection_center([lg_col, di_col])

M = {
    'bronchus': material('lg_bronchus', '#DF8E94', 0.34),
    'bronchiole': material('lg_bronchiole', '#EA9DA3', 0.3),
    'resp_b': material('lg_resp_b', '#F2B5BA', 0.28),
    'alveoli': material('lg_alveoli', '#F7C9CD', 0.24),
    'hilum': material('lg_hilum', '#C96F79', 0.36),
    'lobes': material('lg_lobes', '#D97C86', 0.35),
    'pleura': material('lg_pleura', '#EBCFD6', 0.14, alpha=0.35),
    'diaphragm': material('lg_diaphragm', '#B84A44', 0.38),
    'thymus': material('lg_thymus', '#D8B48A', 0.36),
    'lymph': material('lg_lymph', '#74B87E', 0.34),
    'duct': material('lg_thoracic_duct', '#8CD196', 0.3),
    'shell': material('lg_shell', '#3A1C24', 0.65),
    'ring': material('lg_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

# Roomy thoracic pleural cutaway chamber enclosing both lungs + diaphragm dome
make_chamber_shell(col, rx=7.2, ry=6.8, rz=5.8, mat=M['shell'], seed=3)

lobe_objs = find_bp3d_objects([lg_col], ['lung_left_', 'lung_right_'])
bronchi_objs = find_bp3d_objects([lg_col], ['segmental_bronchial_tree'])
diaph_objs = find_bp3d_objects([di_col], ['diaphragm'])

# Real BodyParts3D fitted lung parenchyma lobes & segmental bronchi
import_bp3d_mesh('lung_lobes', lobe_objs, anchor, UNIT, M['lobes'], col, max_tris=3200,
                 offset=Vector((0, -1.6, 0)))  # set slightly posterior so airway & alveoli showcase cleanly in front
import_bp3d_mesh('lobar_bronchus', bronchi_objs[:len(bronchi_objs) // 2], anchor, UNIT, M['bronchus'], col, max_tris=2400)
import_bp3d_mesh('diaphragm', diaph_objs, anchor, UNIT, M['diaphragm'], col, max_tris=1800)

# Translucent visceral pleura envelope highlighting the right lung surface
add_sphere_part('visceral_pleura', (-2.4, 0.2, -0.4), (1.9, 3.2, 1.7), M['pleura'], col, segs=22, rings=14)

# Pulmonary hilum medial root gateway
add_torus_or_ring_part('pulmonary_hilum', (-1.1, 0.4, 0.5), major_r=0.58, minor_r=0.16, axis_g=(1, 0, 0),
                       mat=M['hilum'], col=col, segs=24, ring_segs=10)

# Magnified bronchial-to-acinar micro-diorama right at spawn center for high-detail alveolar scanning
tb_bm = bmesh.new()
rb_bm = bmesh.new()
alv_bm = bmesh.new()

term_branches = [
    ([G(0.6, 0.8, 0.6), G(1.4, 0.3, 0.8), G(2.1, -0.2, 1.0)], 0.16),
    ([G(0.6, 0.8, 0.6), G(1.2, 1.1, 0.3), G(1.9, 1.2, 0.1)], 0.15),
]
for ctrl, rad in term_branches:
    t = Tube(ctrl, step=0.05, K=14)
    part = t.build(lambda s, a, r=rad, L=t.L: r * (1.0 - 0.35 * (s / L)), lambda s, a: 'tb', cap_start=True, cap_end=True)['tb']
    me = bpy.data.meshes.new('_tmp_tb')
    part.to_mesh(me); part.free()
    tb_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('terminal_bronchiole', tb_bm, M['bronchiole'], col, smooth=True)

resp_branches = [
    ([G(2.1, -0.2, 1.0), G(2.6, -0.4, 1.2), G(3.1, -0.6, 1.2)], 0.11),
    ([G(1.9, 1.2, 0.1), G(2.5, 1.3, 0.2), G(3.0, 1.3, 0.3)], 0.10),
]
for ctrl, rad in resp_branches:
    t = Tube(ctrl, step=0.04, K=12)
    part = t.build(lambda s, a, r=rad: r, lambda s, a: 'rb', cap_start=True, cap_end=True)['rb']
    me = bpy.data.meshes.new('_tmp_rb')
    part.to_mesh(me); part.free()
    rb_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('respiratory_bronchiole', rb_bm, M['resp_b'], col, smooth=True)

# Grape-like alveolar clusters at the respiratory bronchiole terminations
for hub in (G(3.2, -0.65, 1.2), G(3.1, 1.3, 0.3)):
    for i in range(18):
        ang1 = (i / 18) * 2 * math.pi
        ang2 = ((i * 7) % 11) / 11 * math.pi - math.pi * 0.5
        d = Vector((math.cos(ang1) * math.cos(ang2), math.sin(ang1) * math.cos(ang2), math.sin(ang2))) * (0.28 + 0.12 * (i % 3))
        sub = bmesh.new()
        bmesh.ops.create_uvsphere(sub, u_segments=10, v_segments=7, radius=0.2)
        for v in sub.verts:
            v.co = v.co + hub + d
        me = bpy.data.meshes.new('_tmp_alv')
        sub.to_mesh(me); sub.free()
        alv_bm.from_mesh(me); bpy.data.meshes.remove(me)
alv_obj = mesh_object('alveolar_sac', alv_bm, M['alveoli'], col, smooth=True)
decimate(alv_obj, 2200)

# Endocrine & Lymphatic mediastinal structures (real BodyParts3D FJ3150/FJ3151 thymus + lymph nodes + thoracic duct)
import_bp3d_obj_ids('thymus', ('FJ3150', 'FJ3151'), Vector((0.0, -135.0, 1270.0)), UNIT, M['thymus'], col,
                    max_tris=1200, offset=Vector((0.0, 2.1, -1.6)), scale_mul=0.82)

ln_bm = bmesh.new()
for pos in ((-0.75, 1.4, 0.7), (0.85, 1.25, 0.5), (-0.45, 0.2, 0.85), (0.55, -0.35, 0.75)):
    sub = bmesh.new()
    bmesh.ops.create_uvsphere(sub, u_segments=12, v_segments=8, radius=1.0)
    c = G(*pos)
    for v in sub.verts:
        v.co = Vector((v.co.x * 0.24, v.co.y * 0.16, v.co.z * 0.18)) + c
    me = bpy.data.meshes.new('_tmp_ln'); sub.to_mesh(me); sub.free()
    ln_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('mediastinal_lymph_nodes', ln_bm, M['lymph'], col, smooth=True)

td = Tube([G(0.32, -2.4, 1.4), G(0.28, 0.0, 1.3), G(0.18, 2.2, 1.0), G(-0.35, 3.3, 0.5)], step=0.1, K=12)
td_bm = td.build(lambda s, a: 0.11, lambda s, a: 'td', cap_start=True, cap_end=True)['td']
mesh_object('thoracic_duct', td_bm, M['duct'], col, smooth=True)

SPN = [0.0, 1.0, 3.6]
LOK = [0.0, 0.1, 0.2]
EX_TRACHEA = [0.0, 4.4, 0.4]
EX_HEART = [-0.6, -0.6, 2.8]
EX_EXT = [0.0, 2.6, 4.4]
add_portal_ring('_portal_to_trachea', EX_TRACHEA, (0, 1, 0), 0.45, col, M['ring'])
add_portal_ring('_portal_to_heart', EX_HEART, (0, 0, 1), 0.42, col, M['ring'])
add_portal_ring('_portal_to_exterior', EX_EXT, (0, 0, 1), 0.45, col, M['ring'])

for c in loaded.values():
    for o in list(c.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)

print(f'lungs total tris: {tris(col)}')
export('lungs', col, UNIT, LICENSE_TEXT)
save_config('lungs', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'lungs_to_trachea', 'to': 'trachea', 'position': EX_TRACHEA, 'radius': 0.45},
        {'id': 'lungs_to_heart', 'to': 'heart', 'position': EX_HEART, 'radius': 0.42, 'maxBusScale': 0.2},
        {'id': 'lungs_to_exterior', 'to': 'exterior', 'position': EX_EXT, 'radius': 0.45},
    ],
    'unitScale': UNIT,
})
