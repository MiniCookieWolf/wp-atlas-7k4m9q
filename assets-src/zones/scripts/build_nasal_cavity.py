# C3.3 Nasal Cavity zone: elongated canid dual-corridor nasal cavity with scrolled maxilloturbinates,
# dorsal nasoturbinate shelves, caudal olfactory ethmoturbinates, vomeronasal organ, and vaulted paranasal sinuses.
# Run: blender -b --factory-startup --python assets-src/zones/scripts/build_nasal_cavity.py
import math
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.016
col = new_scene()

M = {
    'mucosa': material('nasal_mucosa', '#D97482', 0.28),
    'vestibule': material('nasal_vestibule', '#E79CA6', 0.26),
    'rhinarium': material('nasal_rhinarium', '#2D2628', 0.48),
    'septum': material('nasal_septum', '#E08694', 0.25),
    'conchae': material('nasal_conchae', '#F09CA8', 0.24),
    'olfactory': material('nasal_olfactory', '#E7C15A', 0.24, emit='#F2D15B', emit_strength=0.18),
    'vomer': material('nasal_vomer', '#E5B454', 0.26, emit='#E5B454', emit_strength=0.12),
    'sinus': material('nasal_sinus', '#D16E80', 0.26),
    'sleeve': material('nasal_sleeve', '#E68C96', 0.26),
}


def g(x, y, z):
    return G(x, y, z)


# ------------------------------------------------------------------------------------------------ Outer shell + sleeves
# Outer nasal chamber spans z = +1.85 (vestibule merge) to z = -2.45 (choanae)
# Dual left & right nostril tunnels branch anteriorly (z = +2.65 -> +1.65) so players enter/exit either left or right!
PROFILE = [
    (1.85, 1.38, 1.02, 0.05),   # vestibule meets dual nostril bifurcation
    (1.15, 1.95, 1.40, 0.04),   # main nasal cavity
    (0.00, 2.10, 1.52, 0.04),
    (-0.90, 2.00, 1.48, 0.00),
    (-1.55, 1.35, 1.05, -0.06), # narrowing toward choana
    (-2.00, 0.86, 0.82, -0.10), # choanal sleeve matching pharynx_to_nasal (r ~ 0.42)
    (-2.45, 0.86, 0.82, -0.10),
]


def prof(z):
    for (z0, *a), (z1, *b) in zip(PROFILE, PROFILE[1:]):
        if z1 <= z <= z0:
            f = smooth01(0, 1, (z0 - z) / (z0 - z1))
            return [x + (y - x) * f for x, y in zip(a, b)]
    return PROFILE[0][1:] if z > PROFILE[0][0] else PROFILE[-1][1:]


zs = [1.85 - 4.30 * i / 96 for i in range(97)]
path = [g(0, prof(z)[2], z) for z in zs]
K = 48


def cav_sec(i, t):
    w, h, _ = prof(zs[i])
    return arched_ovoid(w, h, K, floor=0.62)


bm = sweep(path, cav_sec, up=UP, caps=False, K=K)
bmesh.ops.reverse_faces(bm, faces=bm.faces)
cav = mesh_object('_cav', bm, None, col)
cut_planes(cav, [
    (g(0, 0, 1.38), g(0, 0, 1)),
    (g(0, 0.36, 0), g(0, 1, 0)),
    (g(0, 0, -0.35), g(0, 0, 1)),
    (g(0, 0, -1.55), g(0, 0, 1)),
])


def part_of(c, tag):
    gx, gy, gz = c.x, c.z, -c.y
    if gz > 1.38:
        return 'vestibule'
    if gz < -1.55:
        return 'sleeve_choana'
    if -1.45 < gz < -0.35 and gy > 0.36:
        return 'olfactory'
    return 'shell'


split_parts(cav, col, part_of, {
    'vestibule': ('nasal_vestibule', M['vestibule']),
    'olfactory': ('olfactory_epithelium', M['olfactory']),
    'sleeve_choana': ('_nasal_sleeve_choana', M['sleeve']),
    'shell': ('_nasal_outer_shell', M['mucosa']),
})

# Dual anterior nostril tubes (Left at x = -0.44, Right at x = +0.44) merging seamlessly into nasal_vestibule!
nos_bm = bmesh.new()
for sx in (-1.0, 1.0):
    n_pts = [
        g(sx * 0.44, 0.05, 2.62),
        g(sx * 0.44, 0.05, 2.20),
        g(sx * 0.42, 0.05, 1.80),
        g(sx * 0.40, 0.04, 1.50),
    ]
    sub = sweep(n_pts, lambda i, t: circle(0.32 + 0.06 * smooth01(0.4, 1.0, t), 20), up=UP, caps=False, K=20)
    bmesh.ops.reverse_faces(sub, faces=sub.faces)
    me = bpy.data.meshes.new('_tmp_nos')
    sub.to_mesh(me); sub.free()
    nos_bm.from_mesh(me); bpy.data.meshes.remove(me)
# Anterior rhinarium collar plate with subtle median column separating left/right nares visually from inside
bridge_bm = bmesh.new()
bmesh.ops.create_cube(bridge_bm, size=1.0)
for v in bridge_bm.verts:
    v.co = Vector((v.co.x * 0.24, -(1.78 + v.co.y * 0.14), 0.05 + v.co.z * 1.15))
nos_bm.from_mesh(bridge_bm.to_mesh(bpy.data.meshes.new('_tmp_brg')) or bpy.data.meshes['_tmp_brg'])
bridge_bm.free()
mesh_object('rhinarium', nos_bm, M['rhinarium'], col)


# ------------------------------------------------------------------------------------------------ Nasal Septum (X = 0)
# Median smooth rounded partition from the dual nostril bridge (z=+1.95) to the posterior choana (z=-1.35)
# Both passages converge cleanly behind z=-1.35 into the unified nasopharynx!
s_zs = [1.95 - 3.30 * i / 42 for i in range(43)]
s_path = [g(0, 0.04, z) for z in s_zs]


def sep_sec(i, t):
    z = s_zs[i]
    _, h, _ = prof(z)
    # Tapered sleek rounded leading and trailing edges (zero flat block silhouette)
    edge_taper = math.sin(math.pi * min(1.0, max(0.05, t))) ** 0.55
    hw = 0.065 * edge_taper
    hh = h * 0.48
    pts = []
    for k in range(20):
        a = 2 * math.pi * k / 20
        pts.append((hw * math.cos(a), hh * math.sin(a)))
    return pts


mesh_object('nasal_septum', sweep(s_path, sep_sec, up=UP, caps=True, K=20), M['septum'], col)


# ------------------------------------------------------------------------------------------------ Nasal Conchae (Turbinates)
# Iconic canid coiled maxilloturbinates (ventral scroll branching) & dorsal nasoturbinate shelves
# Kept clear of flight lanes (x ~ +/- 0.34, width ~ 0.38 each side)
cbm = bmesh.new()


def add_scroll_shelf(side, z_start, z_end, y_base, x_root, reach, coil_turns, thickness=0.045, radial_dir=-1.0):
    steps_z = 26
    steps_s = 16
    grid = []
    for iz in range(steps_z + 1):
        u = iz / steps_z
        z = z_start + (z_end - z_start) * u
        taper = math.sin(math.pi * u) ** 0.55
        # Sinusoidal surface ripples representing secondary turbinate branching folds
        wave = 0.022 * math.sin(u * math.pi * 6.0)
        row = []
        for is_ in range(steps_s + 1):
            v = is_ / steps_s  # 0 = lateral wall attachment, 1 = curled free margin
            # Logarithmic spiral roll into the meatus
            ang = v * math.pi * coil_turns
            r_cur = reach * taper * (0.28 + 0.72 * (1.0 - 0.52 * v))
            dx = side * (x_root - r_cur * (1.0 - math.cos(ang * 0.45)) * 0.65 - 0.08 * math.sin(ang) * v)
            dy = y_base + radial_dir * (r_cur * 0.42 * math.sin(ang) + thickness * 0.5 * v) + wave
            row.append((dx, dy, z))
        grid.append(row)

    # Offset surface slightly by thickness along local Y to give clean thin manifold fold
    top_v = [[cbm.verts.new(g(x, y + thickness * 0.5, z)) for x, y, z in row] for row in grid]
    bot_v = [[cbm.verts.new(g(x, y - thickness * 0.5, z)) for x, y, z in row] for row in grid]
    for i in range(steps_z):
        for j in range(steps_s):
            cbm.faces.new((top_v[i][j], top_v[i + 1][j], top_v[i + 1][j + 1], top_v[i][j + 1]))
            cbm.faces.new((bot_v[i][j], bot_v[i][j + 1], bot_v[i + 1][j + 1], bot_v[i + 1][j]))
    for i in range(steps_z):
        for j in (0, steps_s):
            cbm.faces.new((top_v[i][j], bot_v[i][j], bot_v[i + 1][j], top_v[i + 1][j]))
    for j in range(steps_s):
        for i in (0, steps_z):
            cbm.faces.new((top_v[i][j], top_v[i][j + 1], bot_v[i][j + 1], bot_v[i][j]))


for side in (-1.0, 1.0):
    # Dorsal Nasoturbinate scroll (curves cleanly below dorsal meatus roof)
    add_scroll_shelf(side, 1.15, -1.05, y_base=0.34, x_root=0.90, reach=0.34, coil_turns=1.15, radial_dir=-1.0)
    # Ventral Maxilloturbinate primary scroll (iconic fox spiral lamella projecting into lower corridor)
    add_scroll_shelf(side, 1.10, -0.85, y_base=-0.22, x_root=0.95, reach=0.40, coil_turns=1.65, radial_dir=1.0)
    # Ventral Maxilloturbinate secondary lower scroll (interdigitates nicely below primary scroll)
    add_scroll_shelf(side, 0.95, -0.75, y_base=-0.42, x_root=0.88, reach=0.30, coil_turns=-1.35, radial_dir=-1.0)

bmesh.ops.recalc_face_normals(cbm, faces=cbm.faces)
mesh_object('nasal_conchae', cbm, M['conchae'], col)


# ------------------------------------------------------------------------------------------------ Caudal Ethmoturbinates (Olfactory detail)
# Add golden-amber ethmoturbinate folds protruding gently in the rear dorsal recess
obm = bmesh.new()
for side in (-1.0, 1.0):
    for layer in range(3):
        yy = 0.44 + layer * 0.10
        pts = [g(side * (0.28 + 0.16 * layer), yy - 0.04 * math.sin(math.pi * i / 8), -0.42 - 0.85 * i / 8)
               for i in range(9)]
        sub = sweep(pts, lambda i, t: circle(0.055 * (0.5 + 0.5 * math.sin(math.pi * t)), 10, 1.3, 0.7), up=UP, caps=True, K=10)
        me = bpy.data.meshes.new('_ethmo')
        sub.to_mesh(me)
        sub.free()
        obm.from_mesh(me)
        bpy.data.meshes.remove(me)
ethmo = mesh_object('_ethmo_folds', obm, M['olfactory'], col)
join([bpy.data.objects['olfactory_epithelium'], ethmo], 'olfactory_epithelium', M['olfactory'])


# ------------------------------------------------------------------------------------------------ Vomeronasal Organ (Jacobson's)
# Paired slender amber tubes lying beside the ventral base of the nasal septum
vbm = bmesh.new()
for side in (-1.0, 1.0):
    v_pts = [g(side * 0.15, -0.44, 1.12 - 0.88 * i / 12) for i in range(13)]
    sub = sweep(v_pts, lambda i, t: circle(0.045 * (0.65 + 0.35 * math.sin(math.pi * t)), 12), up=UP, caps=True, K=12)
    me = bpy.data.meshes.new('_vno')
    sub.to_mesh(me)
    sub.free()
    vbm.from_mesh(me)
    bpy.data.meshes.remove(me)
mesh_object('vomeronasal_organ', vbm, M['vomer'], col)


# ------------------------------------------------------------------------------------------------ Paranasal Sinuses
# Paired upper lateral frontal sinus dome alcoves flanking the dorsal meatus with open ostium portals
sin_bm = bmesh.new()
for side in (-1.0, 1.0):
    s_pts = [
        g(side * 0.72, 0.46, -0.48),  # open ostium neck off dorsal meatus
        g(side * 0.90, 0.60, -0.68),
        g(side * 1.12, 0.72, -0.92),
        g(side * 1.04, 0.68, -1.24),
    ]
    sub = sweep(s_pts, lambda i, t: circle(0.24 + 0.10 * math.sin(math.pi * t), 16, 1.0, 0.85), up=UP, caps=False, K=16)
    me = bpy.data.meshes.new('_sin')
    sub.to_mesh(me)
    sub.free()
    bm_tmp = bmesh.new()
    bm_tmp.from_mesh(me)
    bm_tmp.verts.ensure_lookup_table()
    # Cap only the far blind end (last 16 vertices), leaving ring 0 (ostium opening) open!
    end_ring = bm_tmp.verts[-16:]
    pole = bm_tmp.verts.new(s_pts[-1] + g(0, 0, -0.14))
    for k in range(16):
        bm_tmp.faces.new((end_ring[k], end_ring[(k + 1) % 16], pole))
    bmesh.ops.reverse_faces(bm_tmp, faces=bm_tmp.faces)
    bm_tmp.to_mesh(me)
    bm_tmp.free()
    sin_bm.from_mesh(me)
    bpy.data.meshes.remove(me)
mesh_object('paranasal_sinuses', sin_bm, M['sinus'], col)


# ------------------------------------------------------------------------------------------------ Config + Export
spawn, look = g(0.42, 0.05, 1.5), g(0.36, 0.0, -1.5)
save_config('nasal_cavity', {
    'unitScale': UNIT,
    'spawn': {'position': gltf(spawn), 'lookAt': gltf(look)},
    'entrances': {
        'nasal_to_exterior_left': {'position': [-0.42, 0.05, 2.2], 'radius': 0.34},
        'nasal_to_exterior_right': {'position': [0.42, 0.05, 2.2], 'radius': 0.34},
        'nasal_to_pharynx': {'position': [0, -0.1, -2.0], 'radius': 0.42},
        'nasal_to_brain': {'position': [0.38, 0.35, -0.2], 'radius': 0.35, 'maxBusScale': 0.25},
    },
    'tris': tris(col),
})
export('nasal_cavity', col, UNIT, 'Original geometry (Wanderpaw Omnibus), canid nasal cavity modeled from red fox turbinal references')
