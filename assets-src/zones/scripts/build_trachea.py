# Build the `trachea` zone from BodyParts3D fitted trachea + main bronchi in linda_anatomy_fit.blend.
# Scannable meshes (7/7 in anatomy.json):
#   thyroid_cartilage, vocal_folds, trachea_lumen, tracheal_cartilages,
#   trachealis_muscle, carina_of_trachea, main_bronchus
import sys
import math
from mathutils import Vector

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from bp3d_extract import *
from zone_lib import new_scene

UNIT = 0.016  # matches pharynx so transition is seamless
col = new_scene()

loaded = load_fit_collections(['respiratory_trachea'])
tr_col = loaded['respiratory_trachea']
anchor = collection_center([tr_col])

M = {
    'mucosa': material('tr_mucosa', '#D87A82', 0.32),
    'cart': material('tr_cartilage', '#E6E4DF', 0.28),
    'muscle': material('tr_muscle', '#B9545C', 0.42),
    'vocal': material('tr_vocal', '#F2E7DF', 0.24),
    'thyroid': material('tr_thyroid', '#DDD7CF', 0.3),
    'carina': material('tr_carina', '#E49096', 0.28),
    'shell': material('tr_shell', '#4B1F28', 0.65),
    'ring': material('tr_portal_ring', '#FFF0B8', 0.2, emit='#FFD27A', emit_strength=1.4),
}

# Roomy respiratory airway chamber enclosing the BodyParts3D trachea/bronchial airway
make_chamber_shell(col, rx=3.6, ry=4.8, rz=3.2, mat=M['shell'], seed=2)

# Real BodyParts3D fitted meshes (trachea + left/right main bronchi), scaled around anchor
tr_objs = find_bp3d_objects([tr_col], ['trachea__'])
br_objs = find_bp3d_objects([tr_col], ['main_bronchus'])

# Center the BodyParts3D trachea slightly below spawn and enlarge radial lumen slightly for clear inspection
tr_mesh = import_bp3d_mesh('trachea_lumen', tr_objs, anchor, UNIT, M['mucosa'], col, max_tris=2400)
br_mesh = import_bp3d_mesh('main_bronchus', br_objs, anchor, UNIT, M['mucosa'], col, max_tris=2000)

# Laryngeal entrance landmark (superior, near pharynx junction y ~ 2.4)
add_torus_or_ring_part('thyroid_cartilage', (0.0, 2.25, 0.15), major_r=0.92, minor_r=0.2, axis_g=(0, 1, 0),
                       mat=M['thyroid'], col=col, segs=24, ring_segs=10, arc=1.35 * math.pi)
# Paired white vocal cords stretched across the laryngeal glottis
vf_bm = bmesh.new()
for sx in (-1, 1):
    t = Tube([G(sx * 0.08, 2.1, -0.55), G(sx * 0.22, 2.1, 0.0), G(sx * 0.1, 2.1, 0.55)], step=0.05, K=12)
    part = t.build(lambda s, a: 0.09 + 0.02 * math.sin(s * math.pi / t.L), lambda s, a: 'v', cap_start=True, cap_end=True)['v']
    me = bpy.data.meshes.new('_tmp_vf')
    part.to_mesh(me)
    part.free()
    vf_bm.from_mesh(me)
    bpy.data.meshes.remove(me)
mesh_object('vocal_folds', vf_bm, M['vocal'], col, smooth=True)

# Distinct C-shaped tracheal hyaline cartilage rings along the shaft
rings_bm = bmesh.new()
for k in range(11):
    yg = 1.45 - k * 0.34
    ring_obj = add_torus_or_ring_part(f'_tmp_cr_{k}', (0.0, yg, 0.05), major_r=0.82, minor_r=0.09,
                                      axis_g=(0, 1, 0), mat=M['cart'], col=col, segs=20, ring_segs=8, arc=1.55 * math.pi)
    rings_bm.from_mesh(ring_obj.data)
    bpy.data.objects.remove(ring_obj, do_unlink=True)
mesh_object('tracheal_cartilages', rings_bm, M['cart'], col, smooth=True)

# Posterior trachealis smooth muscle band completing the posterior tracheal wall
tm = Tube([G(0.0, 1.65, 0.72), G(0.0, 0.0, 0.72), G(0.0, -1.9, 0.72)], step=0.08, K=14)
tm_bm = tm.build(lambda s, a: 0.24, lambda s, a: 'tm', cap_start=True, cap_end=True)['tm']
mesh_object('trachealis_muscle', tm_bm, M['muscle'], col, smooth=True)

# Carina ridge at the bronchial bifurcation (inferior end)
add_sphere_part('carina_of_trachea', (0.0, -2.05, 0.0), (0.32, 0.22, 0.45), M['carina'], col)

# Clean airway flight portals
SPN = [0.0, 2.1, 1.35]
LOK = [0.0, -1.2, -0.1]
EX_PHARYNX = [0.0, 2.85, 0.1]
EX_LUNGS = [0.0, -2.55, 0.0]
add_portal_ring('_portal_to_pharynx', EX_PHARYNX, (0, 1, 0), 0.36, col, M['ring'])
add_portal_ring('_portal_to_lungs', EX_LUNGS, (0, -1, 0), 0.40, col, M['ring'])

# Clean up loaded source collections before export
for c in loaded.values():
    for o in list(c.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(c)

print(f'trachea total tris: {tris(col)}')
export('trachea', col, UNIT, LICENSE_TEXT)
save_config('trachea', {
    'spawn': {'position': SPN, 'lookAt': LOK},
    'entrances': [
        {'id': 'trachea_to_pharynx', 'to': 'pharynx', 'position': EX_PHARYNX, 'radius': 0.38},
        {'id': 'trachea_to_lungs', 'to': 'lungs', 'position': EX_LUNGS, 'radius': 0.42, 'maxBusScale': 0.22},
    ],
    'unitScale': UNIT,
})
