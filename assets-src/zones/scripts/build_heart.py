# Build the `heart` zone from all 27 BodyParts3D heart structures fitted to Linda in linda_anatomy_fit.blend.
# Scannable meshes (22/22 in anatomy.json):
#   right_atrium, tricuspid_valve, right_ventricle, pulmonary_valve, pulmonary_trunk,
#   left_atrium, mitral_valve, left_ventricle, papillary_muscles, chordae_tendineae,
#   aortic_valve, ascending_aorta, aortic_arch, coronary_arteries, sinoatrial_node,
#   atrioventricular_node, purkinje_fibers, superior_vena_cava, inferior_vena_cava,
#   systemic_arteriole, capillary_bed, erythrocytes
import sys
import math
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

UNIT = 0.015
col = new_scene()

loaded = load_fit_collections(['circulatory_heart'])
ht_col = loaded['circulatory_heart']
anchor = collection_center([ht_col])

M = {
    'ra': material('ht_ra', '#5C448C', 0.34, alpha=0.72),
    'rv': material('ht_rv', '#7A3870', 0.35, alpha=0.68),
    'la': material('ht_la', '#B83D58', 0.34, alpha=0.72),
    'lv': material('ht_lv', '#A8263C', 0.36, alpha=0.62),
    'valve': material('ht_valve', '#F0E6DC', 0.22),
    'pap': material('ht_pap', '#94303E', 0.4),
    'chord': material('ht_chord', '#EFEAE4', 0.25),
    'aorta': material('ht_aorta', '#C82A3B', 0.32),
    'pulm': material('ht_pulm', '#4B5FA6', 0.32),
    'vc': material('ht_vc', '#3A4E8A', 0.34),
    'coronary': material('ht_coronary', '#DF3A4C', 0.28),
    'node': material('ht_node', '#FFD26A', 0.25, emit='#FFB838', emit_strength=1.8),
    'art': material('ht_arteriole', '#D94352', 0.3),
    'cap': material('ht_cap', '#8D4E96', 0.34),
    'rbc': material('ht_rbc', '#C21E2E', 0.28),
    'shell': material('ht_shell', '#29121B', 0.68),
    'ring': material('ht_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

# Pericardial cardiac chamber cutaway
make_chamber_shell(col, rx=6.8, ry=6.0, rz=6.2, mat=M['shell'], seed=5)

def pick(*subs):
    return find_bp3d_objects([ht_col], list(subs))

# Direct BodyParts3D fitted chambers, valves, muscles, and great vessels
import_bp3d_mesh('right_atrium', pick('right_atrium'), anchor, UNIT, M['ra'], col, max_tris=1200)
import_bp3d_mesh('right_ventricle', pick('cavity_of_right_ventricle', 'wall_of_ventricle'), anchor, UNIT, M['rv'], col, max_tris=1600)
import_bp3d_mesh('left_atrium', pick('left_atrium'), anchor, UNIT, M['la'], col, max_tris=1200)
import_bp3d_mesh('left_ventricle', pick('cavity_of_left_ventricle'), anchor, UNIT, M['lv'], col, max_tris=1400)
import_bp3d_mesh('tricuspid_valve', pick('tricuspid_valve'), anchor, UNIT, M['valve'], col, max_tris=900)
import_bp3d_mesh('mitral_valve', pick('mitral_valve'), anchor, UNIT, M['valve'], col, max_tris=900)
import_bp3d_mesh('pulmonary_valve', pick('pulmonary_valve'), anchor, UNIT, M['valve'], col, max_tris=800)
import_bp3d_mesh('aortic_valve', pick('aortic_valve'), anchor, UNIT, M['valve'], col, max_tris=800)
import_bp3d_mesh('papillary_muscles', pick('papillary_muscle'), anchor, UNIT, M['pap'], col, max_tris=1200)
import_bp3d_mesh('pulmonary_trunk', pick('pulmonary_trunk'), anchor, UNIT, M['pulm'], col, max_tris=1100)
import_bp3d_mesh('ascending_aorta', pick('ascending_aorta'), anchor, UNIT, M['aorta'], col, max_tris=1100)
import_bp3d_mesh('aortic_arch', pick('arch_of_aorta'), anchor, UNIT, M['aorta'], col, max_tris=1100)
import_bp3d_mesh('superior_vena_cava', pick('superior_vena_cava'), anchor, UNIT, M['vc'], col, max_tris=1000)

# Clean anatomical additions anchored right beside the fitted BodyParts3D heart geometry
add_sphere_part('inferior_vena_cava', (-1.5, -2.6, 0.8), (0.65, 1.1, 0.65), M['vc'], col)
add_sphere_part('sinoatrial_node', (-1.4, 1.5, 0.9), (0.28, 0.28, 0.28), M['node'], col)
add_sphere_part('atrioventricular_node', (-0.3, 0.45, 0.5), (0.26, 0.24, 0.26), M['node'], col)

# Purkinje conduction network ascending along the ventricular walls
pk_bm = bmesh.new()
for sx in (-1, 1):
    t = Tube([G(-0.2, 0.3, 0.4), G(sx * 0.45, -0.9, 0.2), G(sx * 1.1, -1.8, -0.1), G(sx * 1.4, -0.4, -0.2)], step=0.08, K=8)
    part = t.build(lambda s, a: 0.08, lambda s, a: 'p', cap_start=True, cap_end=True)['p']
    me = bpy.data.meshes.new('_tmp_pk')
    part.to_mesh(me); part.free()
    pk_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('purkinje_fibers', pk_bm, M['node'], col, smooth=True)

# Chordae tendineae tethering papillary muscles to AV valve leaflets
ch_bm = bmesh.new()
for xoff in (-0.85, -0.55, 0.55, 0.85):
    t = Tube([G(xoff, -1.35, 0.1), G(xoff * 0.85, -0.45, 0.18), G(xoff * 0.72, 0.25, 0.22)], step=0.08, K=8)
    part = t.build(lambda s, a: 0.055, lambda s, a: 'c', cap_start=True, cap_end=True)['c']
    me = bpy.data.meshes.new('_tmp_ch')
    part.to_mesh(me); part.free()
    ch_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('chordae_tendineae', ch_bm, M['chord'], col, smooth=True)

# Epicardial coronary arteries hugging the anterior surface
ca_bm = bmesh.new()
for ctrl in (
    [G(0.15, 1.3, -1.3), G(0.35, 0.2, -1.65), G(0.4, -1.3, -1.4), G(0.2, -2.2, -0.9)],
    [G(-0.2, 1.2, -1.3), G(-1.05, 0.4, -1.35), G(-1.45, -0.7, -0.8)],
):
    t = Tube(ctrl, step=0.07, K=10)
    part = t.build(lambda s, a: 0.11 * (1.0 - 0.3 * s / t.L), lambda s, a: 'ca', cap_start=True, cap_end=True)['ca']
    me = bpy.data.meshes.new('_tmp_ca')
    part.to_mesh(me); part.free()
    ca_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('coronary_arteries', ca_bm, M['coronary'], col, smooth=True)

# Microcirculation side-diorama: systemic_arteriole -> capillary_bed -> suspended biconcave erythrocytes
sa = Tube([G(2.6, 1.2, 0.4), G(3.4, 0.8, 0.7), G(4.0, 0.3, 0.8)], step=0.06, K=12)
sa_bm = sa.build(lambda s, a: 0.22 * (1.0 - 0.35 * s / sa.L), lambda s, a: 'sa', cap_start=True, cap_end=True)['sa']
mesh_object('systemic_arteriole', sa_bm, M['art'], col, smooth=True)

cap_bm = bmesh.new()
for j in range(-2, 3):
    t = Tube([G(4.0, 0.3, 0.8), G(4.5, 0.2 + j * 0.22, 0.65 + (j % 2) * 0.25), G(5.0, 0.1, 0.5)], step=0.07, K=8)
    part = t.build(lambda s, a: 0.065, lambda s, a: 'cb', cap_start=True, cap_end=True)['cb']
    me = bpy.data.meshes.new('_tmp_cap')
    part.to_mesh(me); part.free()
    cap_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('capillary_bed', cap_bm, M['cap'], col, smooth=True)

rbc_bm = bmesh.new()
for idx, pos in enumerate(((2.9, 1.6, 1.5), (3.4, 1.4, 1.9), (2.5, 1.1, 2.0), (3.7, 0.9, 1.3))):
    sub = bmesh.new()
    bmesh.ops.create_uvsphere(sub, u_segments=14, v_segments=10, radius=0.22)
    c = G(*pos)
    for v in sub.verts:
        r2 = v.co.x * v.co.x + v.co.y * v.co.y
        # Biconcave erythrocyte disc pinch at center
        pinch = 0.28 if r2 < 0.015 else 0.55
        v.co = Vector((v.co.x, v.co.y, v.co.z * pinch)) + c
    me = bpy.data.meshes.new('_tmp_rbc')
    sub.to_mesh(me); sub.free()
    rbc_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('erythrocytes', rbc_bm, M['rbc'], col, smooth=True)

SPN = [0.0, 0.8, 3.8]
LOK = [0.0, 0.0, 0.0]
EX_LUNGS = [0.0, 1.8, 4.6]
EX_EXT = [0.0, 3.6, 3.2]
add_portal_ring('_portal_to_lungs', EX_LUNGS, (0, 0, 1), 0.45, col, M['ring'])
add_portal_ring('_portal_to_exterior', EX_EXT, (0, 1, 1), 0.45, col, M['ring'])

for c in loaded.values():
    for o in list(c.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)

print(f'heart total tris: {tris(col)}')
export('heart', col, UNIT, LICENSE_TEXT)
save_config('heart', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'heart_to_lungs', 'to': 'lungs', 'position': EX_LUNGS, 'radius': 0.45},
        {'id': 'heart_to_exterior', 'to': 'exterior', 'position': EX_EXT, 'radius': 0.45},
    ],
    'unitScale': UNIT,
})
