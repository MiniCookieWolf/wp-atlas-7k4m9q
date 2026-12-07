# Build the `integumentary` magnified cutaneous & canid specialty structures zone.
# Scannable meshes (8/8 in anatomy.json):
#   epidermis, dermis, hair_follicle, sebaceous_gland, eccrine_sweat_gland,
#   mystacial_vibrissae, pinna_auricle, digital_footpads
import sys
import math
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

UNIT = 0.006  # 6 mm per unit -> high magnification across dermal layers & specialized vulpine integument
col = new_scene()

M = {
    'epidermis': material('ig_epidermis', '#D9946A', 0.42),
    'dermis': material('ig_dermis', '#E49B98', 0.34, alpha=0.62),
    'follicle': material('ig_follicle', '#B56B45', 0.36),
    'sebaceous': material('ig_sebaceous', '#F2D27E', 0.28),
    'sweat': material('ig_sweat', '#8CD2E5', 0.22),
    'vibrissa': material('ig_vibrissa', '#9C2A3B', 0.32),
    'pinna': material('ig_pinna', '#D67D54', 0.44),
    'pad': material('ig_footpad', '#4A4346', 0.48),
    'shell': material('ig_shell', '#2A1C17', 0.72),
    'ring': material('ig_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

make_chamber_shell(col, rx=7.5, ry=5.6, rz=6.8, mat=M['shell'], seed=17)

# Stratified squamous keratinized epidermis cap slab (elevated gently above dermal papillae)
ep_bm = bmesh.new()
bmesh.ops.create_cube(ep_bm, size=1.0)
for v in ep_bm.verts:
    wave = 0.14 * math.sin(v.co.x * 5.0) * math.cos(v.co.y * 5.0)
    v.co = Vector((v.co.x * 6.4, v.co.y * 4.4, 1.45 + v.co.z * 0.45 + wave))
mesh_object('epidermis', ep_bm, M['epidermis'], col, smooth=True)

# Translucent collagen/elastin-rich dermis block below epidermis
de_bm = bmesh.new()
bmesh.ops.create_cube(de_bm, size=1.0)
for v in de_bm.verts:
    v.co = Vector((v.co.x * 6.2, v.co.y * 4.2, -0.35 + v.co.z * 2.8))
mesh_object('dermis', de_bm, M['dermis'], col, smooth=False)

# Paired hair_follicle shafts rooted in dermis and emerging obliquely through epidermis
hf_bm = bmesh.new()
for sx in (-1.4, 0.2):
    t = Tube([G(sx - 0.1, -1.35, -0.2), G(sx, 0.35, 0.0), G(sx + 0.35, 2.75, 0.1)], step=0.08, K=12)
    part = t.build(lambda s, a, L=t.L: 0.26 - 0.15 * smooth01(0.2 * L, L, s), lambda s, a: 'hf', cap_start=True, cap_end=True)['hf']
    me = bpy.data.meshes.new('_tmp_hf'); part.to_mesh(me); part.free()
    hf_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('hair_follicle', hf_bm, M['follicle'], col, smooth=True)

# Holocrine lobular sebaceous_gland flanking hair follicle
sb_bm = bmesh.new()
for pos in ((0.48, 0.55, 0.15), (0.68, 0.72, -0.1), (-1.05, 0.45, 0.05)):
    sub = bmesh.new()
    bmesh.ops.create_uvsphere(sub, u_segments=12, v_segments=8, radius=0.38)
    c = G(*pos)
    for v in sub.verts:
        v.co = v.co + c
    me = bpy.data.meshes.new('_tmp_sb'); sub.to_mesh(me); sub.free()
    sb_bm.from_mesh(me); bpy.data.meshes.remove(me)
mesh_object('sebaceous_gland', sb_bm, M['sebaceous'], col, smooth=True)

# Coiled eccrine_sweat_gland glomerulus & spiral excretory duct (concentrated in pawpads)
sw_t = Tube([
    G(1.7, -1.2, 0.3), G(2.0, -1.0, 0.5), G(1.6, -0.8, 0.1), G(2.1, -0.6, 0.3),
    G(1.85, 0.2, 0.25), G(1.9, 1.75, 0.25)
], step=0.06, K=10)
mesh_object('eccrine_sweat_gland', sw_t.build(lambda s, a: 0.13, lambda s, a: 'sw', cap_start=True, cap_end=True)['sw'], M['sweat'], col, smooth=True)

# Canid specialty integumentary structures staged cleanly inside the field lab wing:
# 1) Mystacial vibrissa with blood-sinus follicle complex & whisker shaft
vb_t = Tube([G(-2.8, -1.2, 0.8), G(-2.9, 0.3, 0.8), G(-3.6, 2.2, 1.3), G(-4.5, 2.6, 1.7)], step=0.08, K=12)
mesh_object('mystacial_vibrissae',
            vb_t.build(lambda s, a, L=vb_t.L: 0.38 if s < 1.2 else 0.16 * (1.0 - 0.6 * (s - 1.2) / max(0.2, L - 1.2)),
                       lambda s, a: 'vb', cap_start=True, cap_end=True)['vb'],
            M['vibrissa'], col, smooth=True)

# 2) Elastic-cartilage triangular fox pinna_auricle
pn_bm = bmesh.new()
bmesh.ops.create_cone(pn_bm, cap_ends=True, cap_tris=False, segments=18, radius1=0.95, radius2=0.14, depth=2.1)
cp = G(3.4, 0.9, 0.9)
for v in pn_bm.verts:
    v.co = Vector((v.co.x * 0.95, v.co.y * 0.35, v.co.z)) + cp
mesh_object('pinna_auricle', pn_bm, M['pinna'], col, smooth=True)

# 3) Keratinized fibro-adipose digital_footpads cushion
add_sphere_part('digital_footpads', (2.8, -1.1, 1.6), (1.05, 0.55, 0.85), M['pad'], col)

SPN = [0.0, 1.2, 4.4]
LOK = [0.0, 0.2, 0.2]
EX_EXT = [0.0, 1.8, 5.4]
add_portal_ring('_portal_to_exterior', EX_EXT, (0, 0, 1), 0.52, col, M['ring'])

print(f'integumentary total tris: {tris(col)}')
export('integumentary', col, UNIT, 'Built in Blender (Wanderpaw Omnibus) from clinical cutaneous & canid histology references')
save_config('integumentary', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'integumentary_to_exterior', 'to': 'exterior', 'position': EX_EXT, 'radius': 0.52},
    ],
    'unitScale': UNIT,
})
