# C3.2 Hepatobiliary zone (assets-src/concept/zones/hepatobiliary.md), 1.2 cm per unit.
# Route: duodenal sleeve -> common bile duct (hollow, ~6 cm; r 0.35 = 8.4 mm lumen) -> opens at the cystic / common
# hepatic duct confluence into a cutaway chamber beneath the liver (stylized museum diorama, as the spec asks):
#   - liver_lobes: lobulated ceiling with the falciform cleft
#   - hepatic_lobule: magnified hexagonal lobules on the inferior face (central vein in each; real lobules ~1-2 mm)
#   - portal_triad: portal venule (blue), hepatic arteriole (red), bile ductule (olive) at lobule corners
#   - gallbladder: hollow pear under the right lobe (fundus, body, neck), honeycomb mucosa seen through a fundic window
#   - cystic duct with spiral folds (valves of Heister) + common hepatic duct (part of common_bile_duct's tree)
#   - pancreas_exocrine (lobulated head/body by the duct) with glowing pancreatic_islets (endocrine)
import sys, math, random
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.012
random.seed(11)
col = new_scene()
M = {
    'liver': material('hb_liver', '#8E3A36', 0.38), 'lobule': material('hb_lobule', '#A84C44', 0.4),
    'cvein': material('hb_central_vein', '#3A4F8E', 0.3), 'pv': material('hb_portal_venule', '#3A6FB8', 0.3),
    'ha': material('hb_arteriole', '#C73642', 0.3), 'bd': material('hb_ductule', '#7C8E3E', 0.3),
    'gb': material('hb_gallbladder', '#4A8E56', 0.3), 'gb_in': material('hb_gb_mucosa', '#5E9A4A', 0.55),
    'duct': material('hb_duct', '#8E9A44', 0.3), 'cbd': material('hb_cbd', '#C4B844', 0.32),
    'sleeve': material('hb_sleeve', '#C4A24A', 0.3), 'backdrop': material('hb_backdrop', '#6E3B33', 0.6),
    'pancreas': material('hb_pancreas', '#E6B87A', 0.5), 'pduct': material('hb_pancreatic_duct', '#F3E6CC', 0.4),
    'islet': material('hb_islet', '#D98C3E', 0.35, emit='#FFB45A', emit_strength=1.6),
}
CH_C, CH_R = G(0, 2.2, 0), (6.0, 3.2, 4.0)       # chamber centre and radii (x, up, depth)


def ceiling_y(x, z):
    q = 1 - (x / CH_R[0]) ** 2 - (z / CH_R[2]) ** 2
    return CH_C.z + CH_R[1] * math.sqrt(max(0.0, q))


def floor_y(x, z):
    q = 1 - (x / CH_R[0]) ** 2 - (z / CH_R[2]) ** 2
    return CH_C.z - CH_R[1] * math.sqrt(max(0.0, q))


# ------------------------------------------------------------------------------------------------ common bile duct
J = G(0.3, 0.6, 0.8)                               # confluence (top of the hollow CBD)
cbd = Tube([G(0.3, -4.6, 0.9), G(0.3, -3.0, 0.9), G(0.35, -1.0, 0.85), J], step=0.05, K=28)
S_SLEEVE = 1.0


def cbd_r(s, a):
    if s < S_SLEEVE: return 0.333                  # 4 mm, the small intestine's biliary sleeve at this scale
    return 0.333 + 0.017 * smooth01(S_SLEEVE, S_SLEEVE + 0.5, s) - 0.02 * max(0.0, math.cos(6 * a)) ** 8


objects_from(cbd.build(cbd_r, lambda s, a: 'sl' if s < S_SLEEVE else 'cbd'),
             {'sl': ('_hb_sleeve_duodenal', M['sleeve']), 'cbd': ('common_bile_duct', M['cbd'])}, col)
# cystic duct (spiral folds) and common hepatic duct: solid tubes meeting at the confluence rim
gb_neck = G(2.0, 2.9, 0.4)
cyst = Tube([J + G(0.25, 0.05, 0), G(1.2, 1.2, 0.7), G(1.8, 2.2, 0.6), gb_neck], step=0.04, K=20)
spiral = lambda s, a: 0.18 + 0.03 * max(0.0, math.cos(a + s * 9)) ** 3
cb = cyst.build(spiral, lambda s, a: 'c', cap_start=True, cap_end=True)['c']
chd = Tube([J + G(-0.25, 0.05, 0), G(-0.3, 2.0, 0.4), G(-0.2, 3.5, 0.0), G(0.0, ceiling_y(0, -0.3) + 0.3, -0.3)],
           step=0.05, K=20)
hb = chd.build(lambda s, a: 0.24, lambda s, a: 'h', cap_start=True, cap_end=True)['h']
me = bpy.data.meshes.new('_t')
hb.to_mesh(me)
hb.free()
cb.from_mesh(me)
bpy.data.meshes.remove(me)
mesh_object('common_bile_duct_1', cb, M['duct'], col)   # duct tree: same anatomyId (scanner strips _1)

# ------------------------------------------------------------------------------------------------ chamber
cbm = bmesh.new()
bmesh.ops.create_uvsphere(cbm, u_segments=96, v_segments=48, radius=1.0)
kill = []
for v in cbm.verts:
    v.co = Vector((v.co.x * CH_R[0], v.co.y * CH_R[2], v.co.z * CH_R[1])) + CH_C
for f in cbm.faces:  # hole where the CBD chimney rises through the floor
    c = f.calc_center_median()
    if math.hypot(c.x - J.x, c.y - J.y) < 0.36 and c.z < CH_C.z:
        kill.append(f)
bmesh.ops.delete(cbm, geom=kill, context='FACES')
bmesh.ops.reverse_faces(cbm, faces=cbm.faces)
cbm.normal_update()
for v in cbm.verts:  # lobulated liver ceiling, falciform cleft between right and left lobes
    if v.co.z > CH_C.z + 0.6:
        w = smooth01(CH_C.z + 0.6, CH_C.z + 1.6, v.co.z)
        bump = 0.25 * (noise.noise(v.co * 0.6) + 0.5 * noise.noise(v.co * 1.4))
        cleft = 0.45 * math.exp(-((v.co.x + 0.9) / 0.25) ** 2)
        v.co = v.co + v.normal * w * (bump - cleft)
cav = mesh_object('_ch', cbm, None, col)
split_parts(cav, col, lambda c, t: 'liver' if c.z > CH_C.z + 1.0 else 'back',
            {'liver': ('liver_lobes', M['liver']), 'back': ('_hb_portal_backdrop', M['backdrop'])})

# ------------------------------------------------------------------------------------------------ lobules + triads
lob, cv = bmesh.new(), bmesh.new()
tri = {k: bmesh.new() for k in ('pv', 'ha', 'bd')}
RL, HEX_H = 0.5, 0.55
centres = []
for i in range(-2, 3):
    for j in range(-1, 2):
        x = -2.2 + i * RL * 1.5
        z = 0.2 + j * RL * math.sqrt(3) + (RL * math.sqrt(3) / 2 if i % 2 else 0)
        centres.append((x, z))
corners_done = set()
for x, z in centres:
    top = ceiling_y(x, z) + 0.15
    bot = top - HEX_H - 0.35
    ring_t = [lob.verts.new(G(x + RL * math.cos(math.pi / 3 * k), top, z + RL * math.sin(math.pi / 3 * k))) for k in range(6)]
    ring_b = [lob.verts.new(G(x + RL * 0.97 * math.cos(math.pi / 3 * k), bot, z + RL * 0.97 * math.sin(math.pi / 3 * k))) for k in range(6)]
    for k in range(6):
        lob.faces.new((ring_t[k], ring_t[(k + 1) % 6], ring_b[(k + 1) % 6], ring_b[k]))
    lob.faces.new(list(reversed(ring_b)))
    # radiating hepatocyte cords on the cut face (shallow ridges) and the central vein
    bmesh.ops.create_cone(cv, cap_ends=True, segments=12, radius1=0.08, radius2=0.08, depth=HEX_H + 0.36,
                          matrix=Matrix.Translation(G(x, (top + bot) / 2 - 0.02, z)))
    for k in range(6):
        cx, cz = x + RL * math.cos(math.pi / 3 * k), z + RL * math.sin(math.pi / 3 * k)
        key = (round(cx, 2), round(cz, 2))
        if key in corners_done:
            continue
        corners_done.add(key)
        for n, (dx, dz, rr) in zip(('pv', 'ha', 'bd'), ((0.0, 0.0, 0.06), (0.09, 0.05, 0.03), (-0.07, 0.07, 0.035))):
            bmesh.ops.create_cone(tri[n], cap_ends=True, segments=10, radius1=rr, radius2=rr, depth=HEX_H + 0.5,
                                  matrix=Matrix.Translation(G(cx + dx, bot + (HEX_H + 0.5) / 2 - 0.05, cz + dz)))
mesh_object('hepatic_lobule', lob, M['lobule'], col, smooth=False)
mesh_object('hepatic_lobule_1', cv, M['cvein'], col)
mesh_object('portal_triad', tri['pv'], M['pv'], col)
mesh_object('portal_triad_1', tri['ha'], M['ha'], col)
mesh_object('portal_triad_2', tri['bd'], M['bd'], col)

# ------------------------------------------------------------------------------------------------ gallbladder
fundus_tip = G(3.2, 0.2, 2.4)
gb = Tube([fundus_tip, G(2.9, 1.0, 1.8), G(2.5, 2.0, 1.1), gb_neck], step=0.05, K=40)
GL = gb.L


def gb_r(s):
    f = s / GL
    return 0.15 + 1.25 * math.sin(math.pi * min(1, f / 0.18) / 2) * (1 - smooth01(0.55, 0.98, f) * 0.85)


WIN_A = math.pi * 0.5


def window(s, a):
    return s < GL * 0.32 and math.cos(a - WIN_A) > 0.45


def gb_part(s, a):
    return None if window(s, a) else 'gb'


outer = gb.build(lambda s, a: gb_r(s), gb_part)['gb']
inner = gb.build(lambda s, a: gb_r(s) - 0.08 - 0.05 * max(0.0, math.cos(14 * a) * math.cos(s * 9)) ** 2 * smooth01(0.1, 0.4, s / GL),
                 gb_part)['gb']
# aim the fundic window at the chamber centre
mesh_object('gallbladder', outer, M['gb'], col)
mesh_object('gallbladder_1', inner, M['gb_in'], col)

# ------------------------------------------------------------------------------------------------ pancreas + islets
pbm, ibm = bmesh.new(), bmesh.new()
axis = resample(catmull([G(1.3, floor_y(1.3, 1.4) + 0.4, 1.4), G(0.0, floor_y(0.0, 1.9) + 0.4, 1.9),
                         G(-1.8, floor_y(-1.8, 1.7) + 0.4, 1.7), G(-3.4, floor_y(-3.4, 1.0) + 0.5, 1.0)], 60), 60)
for k in range(110):
    t = random.random()
    p = axis[int(t * 60)]
    rad = 0.55 * (1.2 - 0.6 * t)
    off = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.5, 1))).normalized() * rad * random.uniform(0.2, 1.0)
    bmesh.ops.create_icosphere(pbm, subdivisions=2, radius=random.uniform(0.17, 0.3),
                               matrix=Matrix.Translation(p + off))
for k in range(14):
    t = 0.1 + 0.8 * k / 13
    p = axis[int(t * 60)]
    off = Vector((math.cos(k * 2.4), math.sin(k * 2.4) * 0.6, 0.6)).normalized() * 0.55 * (1.2 - 0.6 * t)
    bmesh.ops.create_icosphere(ibm, subdivisions=2, radius=random.uniform(0.12, 0.17), matrix=Matrix.Translation(p + off))
mesh_object('pancreas_exocrine', pbm, M['pancreas'], col)
mesh_object('pancreatic_islets', ibm, M['islet'], col)
mesh_object('pancreas_exocrine_1', sweep(axis, lambda i, t: circle(0.07, 10), caps=True, K=10), M['pduct'], col)

# ------------------------------------------------------------------------------------------------ config + export
sp = J + G(0.0, 1.4, 1.6)
look = G(-1.6, ceiling_y(-1.6, 0.3) - 0.8, 0.3)
save_config('hepatobiliary', {
    'unitScale': UNIT, 'spawn': {'position': gltf(sp), 'lookAt': gltf(look)},
    'entrances': {'hepatobiliary_to_small_intestine': {'position': gltf(cbd.at(0.5)[0]), 'radius': 0.25}},
    'axes': {'duodenal_out': gltf(-cbd.at(0.5)[1])}, 'tris': tris(col),
})
export('hepatobiliary', col, UNIT, 'Original geometry (Wanderpaw Omnibus): stylized hepatobiliary diorama, textbook proportions')
