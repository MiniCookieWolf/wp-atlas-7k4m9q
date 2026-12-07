# C3.2 Mouth zone: canid oral cavity (Linda, red fox), modeled from scratch per assets-src/concept/zones/mouth.md.
# Run: blender -b --factory-startup --python assets-src/zones/scripts/build_mouth.py
# Dentition is the canid formula I3/3 C1/1 P4/4 M2/3 = 42 teeth (upper P4 + lower M1 = carnassials).
# Zone frame = game frame (see zone_lib.G). The lips open toward +z, the fauces sleeve leaves toward -z.
import sys, math
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.016            # default interior scale (classmate.json has no unitScale for the mouth)
col = new_scene()
M = {
    'mucosa': material('mouth_mucosa', '#E88B7D', 0.22),
    'lips': material('mouth_lips', '#D46F66', 0.26),
    'funnel': material('mouth_funnel', '#E88B7D', 0.24),
    'sleeve': material('mouth_fauces', '#D47568', 0.22),
    'palate': material('mouth_palate', '#EBA59A', 0.3),
    'rugae': material('mouth_rugae', '#C96559', 0.3),
    'vestibule': material('mouth_vestibule', '#E2897B', 0.22),
    'gingiva': material('mouth_gingiva', '#C96559', 0.28),
    'tooth': material('mouth_tooth', '#EFE7D6', 0.2),
    'enamel': material('mouth_enamel', '#F8F4EC', 0.12),
    'tongue': material('mouth_tongue', '#D9786C', 0.48),
    'filiform': material('mouth_filiform', '#F0B3A6', 0.5),
    'vallate': material('mouth_vallate', '#C96559', 0.35),
    'papilla': material('mouth_papilla', '#D16A5E', 0.25),
}

# ------------------------------------------------------------------------------------------------ cavity profile
PROFILE = [  # z, width, height, centre y
    (3.15, 1.2, 0.85, 0.1), (2.6, 1.2, 0.85, 0.1), (2.3, 1.55, 1.15, 0.1), (1.6, 2.1, 1.6, 0.08),
    (0.5, 2.4, 1.8, 0.05), (-0.8, 2.4, 1.75, 0.05), (-1.55, 2.0, 1.45, 0.05), (-1.95, 1.1, 0.95, 0.05),
    (-2.95, 1.1, 0.95, 0.05)]
FLOOR = 0.85


def prof(z):
    for (z0, *a), (z1, *b) in zip(PROFILE, PROFILE[1:]):
        if z1 <= z <= z0:
            f = smooth01(0, 1, (z0 - z) / (z0 - z1))
            return [x + (y - x) * f for x, y in zip(a, b)]
    return PROFILE[0][1:] if z > PROFILE[0][0] else PROFILE[-1][1:]


def rugae(z, x, w):
    """Transverse palatine ridges: 9 ribs between z 1.5 and -0.8, curving caudally toward the sides (chevrons)."""
    if not (-0.8 < z < 1.5) or abs(x) > 0.34 * w:
        return 0.0
    ph = (1.5 - z + 0.35 * abs(x)) / 2.3 * 9
    return max(0.0, math.cos(2 * math.pi * ph)) ** 6 * smooth01(0.34 * w, 0.2 * w, abs(x))


def roof_y(x, z):
    w, h, yc = prof(z)
    return yc + h / 2 * math.sqrt(max(0.0, 1 - (2 * x / w) ** 2))


def floor_y(x, z):
    w, h, yc = prof(z)
    q = abs(2 * x / w)
    return yc - h / 2 * FLOOR * math.sqrt(max(0.0, 1 - (q / (1 - 0.15 * 0.5)) ** 2))


zs = [3.15 - 6.1 * i / 160 for i in range(161)]
path = [G(0, prof(z)[2], z) for z in zs]
K = 56


def section(i, t):
    w, h, yc = prof(zs[i])
    pts = arched_ovoid(w, h, K, FLOOR)
    out = []
    for x, y in pts:
        out.append((x, y))
    return out


bm = sweep(path, section, up=UP, caps=False, K=K)
bmesh.ops.reverse_faces(bm, faces=bm.faces)
cav = mesh_object('_cav', bm, None, col)
cut_planes(cav, [(G(0, 0, 2.6), G(0, 0, 1)), (G(0, 0, 2.25), G(0, 0, 1)), (G(0, 0, -1.9), G(0, 0, 1))])


def part_of(c, tag):
    gx, gy, gz = c.x, c.z, -c.y
    w, h, yc = prof(gz)
    dx, dy = gx / (w / 2), (gy - yc) / (h / 2)
    if gz > 2.6: return 'funnel'
    if gz > 2.25: return 'lips'
    if gz < -1.9: return 'sleeve'
    if dy > 0.5 and -1.2 < gz < 1.7:
        return 'palate'
    if abs(dx) > 0.78 and -0.5 < dy <= 0.5 and -0.8 < gz < 1.6: return 'vestibule'
    return 'shell'


split_parts(cav, col, part_of, {
    'funnel': ('_mouth_entrance_funnel', M['funnel']), 'lips': ('lips', M['lips']),
    'sleeve': ('_fauces_tunnel_sleeve', M['sleeve']),
    'palate': ('hard_palate', M['palate']), 'vestibule': ('oral_vestibule', M['vestibule']),
    'shell': ('_mouth_mucosa_shell', M['mucosa'])})

# palatine rugae: 9 transverse ridges hugging the hard palate, curving caudally toward the sides
rbm = bmesh.new()
for k in range(9):
    z0 = 1.45 - k * 0.27
    pts = []
    for j in range(25):
        u = -1 + 2 * j / 24
        w, h, yc = prof(z0)
        x = u * 0.3 * w
        z = z0 - 0.18 * u * u
        pts.append(G(x, roof_y(x, z) - 0.012, z))
    sub = sweep(pts, lambda i, t: circle(0.032 * (1 - 0.6 * abs(2 * t - 1) ** 3), 10, 1.4, 1.0), up=UP, caps=True, K=10)
    me = bpy.data.meshes.new('_r')
    sub.to_mesh(me)
    sub.free()
    rbm.from_mesh(me)
    bpy.data.meshes.remove(me)
mesh_object('palatine_rugae', rbm, M['rugae'], col)

# ------------------------------------------------------------------------------------------------ dental arches
ARCH = [(2.02, 0.04), (1.85, 0.27), (1.45, 0.48), (0.9, 0.56), (0.0, 0.6), (-0.35, 0.68), (-0.9, 0.72), (-1.35, 0.72)]


def arch_x(z):
    for (z0, x0), (z1, x1) in zip(ARCH, ARCH[1:]):
        if z1 <= z <= z0:
            return x0 + (x1 - x0) * (z0 - z) / (z0 - z1)
    return ARCH[0][1] if z > ARCH[0][0] else ARCH[-1][1]


def arch_frame(z, side):
    """Point on the arch and its local axes: u = along the arch (rostral), v = buccal (outward)."""
    p = (arch_x(z + 0.02) - arch_x(z - 0.02)) / 0.04
    u = Vector((side * p, 1.0)).normalized()          # (dx/dz, along +z)
    U = G(u.x, 0, u.y)
    V = UP.cross(U).normalized()
    if V.dot(G(side, 0, 0)) < 0:
        V = -V
    return arch_x(z) * side, U, V


def gum_up(z): return roof_y(arch_x(z), z) - 0.3     # cervical lines (where crowns leave the gingiva)
def gum_lo(z): return floor_y(arch_x(z), z) + 0.22


def cone(bm, base, U, V, W, ru, rv, h, tip=0.0, seg=10, bend=None, flat=(1.0, 1.0), rings=6, w0=-0.06, t0=0.0, grow=1.0):
    """Tapered crown from base (centre on the cervical line) toward W. bend(t) -> offset vector.
    t0 > 0 builds only the part above t0 (an enamel cap), `grow` times wider."""
    loops = []
    ru, rv = ru * grow, rv * grow
    for k in range(rings + 1):
        t = t0 + (1 - t0) * k / rings
        hh = w0 + (h - w0) * t
        s = (1 - t) ** 0.9 + tip * t
        su = ru * s * (1 + (flat[0] - 1) * t)
        sv = rv * s * (1 + (flat[1] - 1) * t)
        off = bend(t) if bend else Vector()
        c = base + W * hh + off
        loops.append([bm.verts.new(c + U * su * math.cos(2 * math.pi * j / seg) + V * sv * math.sin(2 * math.pi * j / seg))
                      for j in range(seg)])
    for a, b in zip(loops, loops[1:]):
        for j in range(seg):
            bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
    bm.faces.new(list(reversed(loops[0])))
    top = bm.verts.new(base + W * (h + 0.004) + (bend(1.0) if bend else Vector()))
    for j in range(seg):
        bm.faces.new((loops[-1][j], loops[-1][(j + 1) % seg], top))


teeth = {k: bmesh.new() for k in ('incisor', 'canine', 'premolar', 'carnassial', 'molar', 'enamel')}


def tooth(kind, z, side, upper):
    x, U, V = arch_frame(z, side)
    y = gum_up(z) if upper else gum_lo(z)
    W = -UP if upper else UP
    base = G(x, y, z)
    bm = teeth[kind]
    if kind == 'incisor':
        cone(bm, base, U, V, W, 0.05, 0.04, 0.18, tip=0.25, seg=8, flat=(1.5, 0.35))
    elif kind == 'canine':
        bend = lambda t: (-U * 0.07 - V * 0.03) * t * t
        cone(bm, base, U, V, W, 0.085, 0.075, 0.42, tip=0.02, seg=12, bend=bend)
        cone(teeth['enamel'], base, U, V, W, 0.085, 0.075, 0.42, tip=0.02, seg=12, bend=bend, t0=0.55, grow=1.06, rings=4)
    elif kind == 'premolar':
        cone(bm, base, U, V, W, 0.1, 0.05, 0.22, tip=0.3, seg=10, flat=(0.9, 0.45))
    elif kind == 'carnassial':
        for du, h in ((0.12, 0.2), (0.0, 0.3), (-0.12, 0.15)):
            cone(bm, base + U * du, U, V, W, 0.095, 0.07, h, tip=0.08, seg=10, flat=(0.7, 0.6))
        cone(teeth['enamel'], base, U, V, W, 0.095, 0.07, 0.3, tip=0.08, seg=10, flat=(0.7, 0.6), t0=0.5, grow=1.07, rings=3)
    elif kind == 'molar':
        cone(bm, base, U, V, W, 0.13, 0.12, 0.1, tip=0.85, seg=14)
        for du, dv in ((0.06, 0.05), (-0.06, 0.05), (0.06, -0.05), (-0.06, -0.05)):
            cone(bm, base + U * du + V * dv + W * 0.06, U, V, W, 0.045, 0.045, 0.07, tip=0.1, seg=8, w0=0.0)


UPPER = [('incisor', 1.98), ('incisor', 1.93), ('incisor', 1.84), ('canine', 1.43), ('premolar', 0.95),
         ('premolar', 0.62), ('premolar', 0.28), ('carnassial', -0.35), ('molar', -0.88), ('molar', -1.2)]
LOWER = [('incisor', 1.96), ('incisor', 1.9), ('incisor', 1.8), ('canine', 1.55), ('premolar', 1.08),
         ('premolar', 0.74), ('premolar', 0.4), ('premolar', 0.05), ('carnassial', -0.42), ('molar', -0.95),
         ('molar', -1.25)]
count = 0
for side in (1, -1):
    for kind, z in UPPER:
        tooth(kind, z, side, True)
        count += 1
    for kind, z in LOWER:
        tooth(kind, z, side, False)
        count += 1
assert count == 42, count
names = {'incisor': 'incisor_tooth', 'canine': 'canine_tooth', 'premolar': 'premolar_tooth',
         'carnassial': 'carnassial_tooth', 'molar': 'molar_tooth', 'enamel': 'tooth_enamel'}
for k, bm in teeth.items():
    mesh_object(names[k], bm, M['enamel'] if k == 'enamel' else M['tooth'], col)

# gingiva: thick horseshoe collars along both arches, merging into roof / floor
gbm = bmesh.new()
for side in (1, -1):
    for upper in (True, False):
        zz = [2.0 - 3.45 * i / 60 for i in range(61)]
        gp = [G(arch_x(z) * side, (gum_up(z) + 0.12) if upper else (gum_lo(z) - 0.1), z) for z in zz]
        sub = sweep(gp, lambda i, t: circle(0.15, 16, 1.25, 1.15), up=UP, caps=True, K=16)
        me = bpy.data.meshes.new('_g')
        sub.to_mesh(me)
        sub.free()
        gbm.from_mesh(me)
        bpy.data.meshes.remove(me)
mesh_object('gingiva', gbm, M['gingiva'], col)

# ------------------------------------------------------------------------------------------------ tongue
TONGUE = [(1.58, 0.05, -0.36, -0.42), (1.4, 0.4, -0.27, -0.48), (1.1, 0.62, -0.22, -0.6), (0.7, 0.8, -0.2, -0.7),
          (0.0, 0.86, -0.18, -0.71), (-0.9, 0.86, -0.2, -0.71), (-1.4, 0.88, -0.26, -0.71), (-1.75, 0.9, -0.42, -0.71)]


def tongue_at(z):  # width, top y, bottom y
    for (z0, *a), (z1, *b) in zip(TONGUE, TONGUE[1:]):
        if z1 <= z <= z0:
            f = (z0 - z) / (z0 - z1)
            return [p + (q - p) * f for p, q in zip(a, b)]
    return TONGUE[0][1:] if z > TONGUE[0][0] else TONGUE[-1][1:]


tz = [1.58 - 3.33 * i / 90 for i in range(91)]
tpath = [G(0, 0, z) for z in tz]
TK = 36


def tsec(i, t):
    w, top, bot = tongue_at(tz[i])
    pts = []
    for k in range(TK):
        a = 2 * math.pi * k / TK
        s, c = math.sin(a), math.cos(a)
        x = w / 2 * c
        if s >= 0:
            y = bot + (top - bot) * (0.25 + 0.75 * s ** 0.6) - 0.03 * math.exp(-(x / 0.07) ** 2)  # median sulcus
        else:
            y = bot + (top - bot) * 0.25 * (1 + s)
        pts.append((x, y))
    return pts


tbm = sweep(tpath, tsec, up=UP, caps=True, K=TK)
tongue = mesh_object('_tongue', tbm, None, col)
split_parts(tongue, col, lambda c, t: 'apex' if -c.y > 0.7 else 'body',
            {'apex': ('tongue_apex', M['tongue']), 'body': ('tongue_body', M['tongue'])})


def tongue_top(x, z):
    w, top, bot = tongue_at(z)
    s = math.sqrt(max(0.0, 1 - (2 * x / w) ** 2))
    return bot + (top - bot) * (0.25 + 0.75 * s ** 0.6) - 0.03 * math.exp(-(x / 0.07) ** 2)


# filiform papillae: fine caudally angled cones on the dorsum
fbm = bmesh.new()
for iz in range(30):
    for ix in range(13):
        z = 0.8 - 1.6 * iz / 29 + 0.02 * math.sin(ix * 1.7)
        x = -0.3 + 0.6 * ix / 12 + 0.015 * math.cos(iz * 2.3)
        b = G(x, tongue_top(x, z) - 0.01, z)
        cone(fbm, b, G(1, 0, 0), G(0, 0, 1), (UP + G(0, 0, -0.6)).normalized(), 0.012, 0.012, 0.028, tip=0.05,
             seg=4, rings=1, w0=0.0)
mesh_object('filiform_papillae', fbm, M['filiform'], col)

# vallate papillae: 5 domes in a V, each in a moat
vbm = bmesh.new()
for x, z in ((0.0, -1.56), (0.15, -1.46), (-0.15, -1.46), (0.3, -1.32), (-0.3, -1.32)):
    y = tongue_top(x, z)
    bmesh.ops.create_uvsphere(vbm, u_segments=14, v_segments=7, radius=0.06,
                              matrix=Matrix.Translation(G(x, y - 0.005, z)) @ Matrix.Diagonal((1, 1, 0.6, 1)))
    bm2 = bmesh.new()
    bmesh.ops.create_cone(bm2, cap_ends=False, segments=20, radius1=0.1, radius2=0.085, depth=0.03)
    me = bpy.data.meshes.new('_moat')
    for v in bm2.verts:
        v.co = G(x, y + v.co.z - 0.01, z) + Vector((v.co.x, v.co.y, 0))
    bm2.to_mesh(me)
    bm2.free()
    vbm.from_mesh(me)
    bpy.data.meshes.remove(me)
loose = [v for v in vbm.verts if not v.link_faces]
bmesh.ops.delete(vbm, geom=loose, context='VERTS')
mesh_object('vallate_papillae', vbm, M['vallate'], col)

# lingual frenulum: thin midline web from the mouth floor to the underside of the lifted apex
_, _, b0 = tongue_at(0.95)
fr = bmesh.new()
pts = [G(0, -0.73, 0.85), G(0, b0 + 0.02, 0.85), G(0, tongue_at(1.3)[2] + 0.02, 1.3), G(0, -0.73, 1.3)]
vs = [fr.verts.new(p + Vector((dx, 0, 0))) for dx in (-0.015, 0.015) for p in pts]
fr.faces.new(vs[0:4])
fr.faces.new(list(reversed(vs[4:8])))
for k in range(4):
    a, b = k, (k + 1) % 4
    fr.faces.new((vs[a], vs[b], vs[b + 4], vs[a + 4]))
mesh_object('lingual_frenulum', fr, M['papilla'], col, smooth=False)

# parotid duct papillae: raised domes with a dimple, on both cheeks opposite the upper carnassial
pbm = bmesh.new()
for side in (1, -1):
    w, h, yc = prof(-0.35)
    xw = w / 2 * math.sqrt(max(0.0, 1 - ((0.2 - yc) / (h / 2)) ** 2))
    bmesh.ops.create_uvsphere(pbm, u_segments=16, v_segments=8, radius=0.08,
                              matrix=Matrix.Translation(G(side * (xw + 0.01), 0.2, -0.35)) @ Matrix.Diagonal((0.55, 1, 1, 1)))
for v in pbm.verts:  # pinhole dimple at the apex of each dome
    gx = v.co.x
    if abs(abs(gx) - 1.18) < 0.06 and (v.co - G(math.copysign(1, gx) * abs(gx), 0.2, -0.35)).length < 0.03:
        v.co.x += math.copysign(0.02, gx)
mesh_object('parotid_duct_papilla', pbm, M['papilla'], col)

# ------------------------------------------------------------------------------------------------ config + export
spawn, look = G(0, 0.1, 1.8), G(0, 0.0, -1.5)
save_config('mouth', {
    'unitScale': UNIT,
    'spawn': {'position': gltf(spawn), 'lookAt': gltf(look)},
    'entrances': {'mouth_to_exterior': {'position': [0, 0.1, 2.5], 'radius': 0.45},
                  'mouth_to_pharynx': {'position': [0, 0.05, -2.4], 'radius': 0.5}},
    'tris': tris(col), 'teeth': count,
})
export('mouth', col, UNIT, 'Original geometry (Wanderpaw Omnibus), canid oral cavity modeled from red fox references')
