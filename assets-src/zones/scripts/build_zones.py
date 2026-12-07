# C3.2 Build the esophagus and stomach zones from the organs fitted to Linda (linda_anatomy_fit.blend).
# Run: blender -b linda_anatomy_fit.blend --python build_zones.py
# Output: assets-src/export/zone_<id>_raw.glb, assets-src/zones/<id>.blend, and zones_config.json (entrances/spawns
# in zone coordinates, glTF y-up) to copy into public/content/linda/classmate.json.
#
# Zone frame: viewer's frame (Linda rotated 180 deg about vertical, so her left is zone -x), metres of Linda divided by
# UNIT. Geometry is the organ's own shape, remeshed watertight, opened into the shared tunnel sleeves and seen from
# inside (normals inward), with the mucosal relief sculpted on (esophageal longitudinal folds, gastric rugae).
import bpy, bmesh, json, math, sys
from mathutils import Vector, Matrix, kdtree
R = 'H:/AIGame/FurryMagicSchoolBus/'
UNIT = 0.02            # real metres per zone unit for the esophagus -> stomach chain
S = 1.0 / UNIT
SLEEVE_LEN = 1.0       # shared tunnel stretch (PLAN 4.2), centred on each entrance
COLORS = {             # zone spec palettes (assets-src/concept/zones/*.md, art-bible 2.1)
    'esophagus': '#EAB0A2', 'sphincter_es': '#C96559', 'sleeve': '#E88B7D',
    'gastric': '#D97064', 'rugae': '#E88B7D', 'fundus': '#DB7A6C', 'antrum': '#C96559', 'pylorus': '#B8584D',
    'cardia': '#E3907F',
}
ROT = Matrix.Rotation(math.pi, 4, 'Z')   # Linda -> viewer frame

def hexcol(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1.0,)

def material(key):
    name = 'zone_' + key
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexcol(COLORS[key])
    b.inputs['Roughness'].default_value = 0.32       # wet, glossy mucosa
    m.use_backface_culling = False                    # exported doubleSided: walls show from both sides
    return m

def gltf(v):          # Blender zone coords -> glTF (y-up) for classmate.json
    return [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]

def obj(prefix): return next(o for o in bpy.data.objects if o.name.startswith(prefix))
def wverts(o): return [o.matrix_world @ v.co for v in o.data.vertices]

def to_zone(p, anchor_linda, anchor_zone):
    return (ROT @ (p - anchor_linda)) * S + anchor_zone

def polyfit(xs, ys, deg):
    # least squares via normal equations (small degree; no numpy in Blender's python by default... it has it, but keep pure)
    n = deg + 1
    A = [[sum(x ** (i + j) for x in xs) for j in range(n)] for i in range(n)]
    b = [sum(y * x ** i for x, y in zip(xs, ys)) for i in range(n)]
    for c in range(n):                                   # Gauss-Jordan
        p = max(range(c, n), key=lambda r: abs(A[r][c])); A[c], A[p] = A[p], A[c]; b[c], b[p] = b[p], b[c]
        for r in range(n):
            if r != c:
                f = A[r][c] / A[c][c]; A[r] = [a - f * q for a, q in zip(A[r], A[c])]; b[r] -= f * b[c]
    return [b[i] / A[i][i] for i in range(n)]

def centerline(pts, n=60):
    """Smooth centreline of a roughly vertical tube: cubic fits of x(z) and y(z) through the vertex cloud."""
    top = max(v.z for v in pts); bot = min(v.z for v in pts)
    zs = [v.z for v in pts]
    cx = polyfit(zs, [v.x for v in pts], 3); cy = polyfit(zs, [v.y for v in pts], 3)
    ev = lambda c, z: sum(k * z ** i for i, k in enumerate(c))
    return [Vector((ev(cx, z), ev(cy, z), z)) for z in (top - (top - bot) * i / n for i in range(n + 1))]

def resample(poly, n):
    seg = [(a - b).length for a, b in zip(poly[1:], poly)]; total = sum(seg); out = []
    for i in range(n + 1):
        d = total * i / n; j = 0
        while j < len(seg) - 1 and d > seg[j]: d -= seg[j]; j += 1
        out.append(poly[j].lerp(poly[j + 1], min(1, d / seg[j]) if seg[j] else 0))
    return out

def frames(curve):
    """Parallel-transport frames along a polyline: (tangent, normal, binormal)."""
    T = [(curve[min(i + 1, len(curve) - 1)] - curve[max(i - 1, 0)]).normalized() for i in range(len(curve))]
    N = [Vector((0, 1, 0)).cross(T[0]).normalized()]
    if N[0].length < 0.5: N[0] = Vector((1, 0, 0))
    for i in range(1, len(curve)):
        n = N[-1] - T[i] * N[-1].dot(T[i]); N.append(n.normalized())
    return T, N, [t.cross(n) for t, n in zip(T, N)]

def new_object(name, bm, mat, collection):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me); collection.objects.link(o); return o

def clear_scene_for(zone):
    col = bpy.data.collections.get('zone_' + zone)
    if col:
        for o in list(col.objects): bpy.data.objects.remove(o)
    else:
        col = bpy.data.collections.new('zone_' + zone); bpy.context.scene.collection.children.link(col)
    return col

def export(zone, col):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in col.objects: o.select_set(True)
    root = bpy.data.objects.new('_zone_' + zone, None); col.objects.link(root)
    root['unitScale'] = UNIT; root['zone'] = zone
    root['license'] = 'Built from BodyParts3D (DBCLS, CC BY 4.0) organ shapes fitted to Linda; see docs/asset-licenses.md'
    for o in col.objects:
        if o is not root: o.parent = root
    root.select_set(True)
    path = R + 'assets-src/export/zone_' + zone + '_raw.glb'
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_yup=True, export_extras=True,
                              export_apply=True, export_animations=False, export_cameras=False, export_lights=False)
    return path

def tris(col): return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in col.objects if o.type == 'MESH')

config = {}

# ===================================================================== esophagus: a tube along its real centerline
es_pts = wverts(obj('esophagus__'))
cl_l = centerline(es_pts)
ES_TOP_ZONE = Vector((0, 0, 3.1))                       # glTF (0, 3.1, 0): the pharynx sleeve centre (spec)
# the top entrance sits half a sleeve above the anatomical top (pharyngo-esophageal junction)
es_top_l = cl_l[0]
cl = [to_zone(p, es_top_l, ES_TOP_ZONE + Vector((0, 0, -SLEEVE_LEN / 2))) for p in cl_l]
up = (cl[0] - cl[1]).normalized(); down_end = (cl[-1] - cl[-2]).normalized()
cl = [cl[0] + up * SLEEVE_LEN] + cl + [cl[-1] + down_end * SLEEVE_LEN]   # tunnel sleeves continue the axis
path = resample(cl, 220)
lens = [0] + [sum((a - b).length for a, b in zip(path[1:i + 1], path[:i])) for i in range(1, len(path))]
L = lens[-1]
real_r = 0.0112 * S                                     # measured esophageal outer radius (1.1 cm)
R_TOP, R_BOT = 0.375, 0.425                             # sleeve radii, shared with pharynx / stomach
def es_profile(d):
    s_top, s_bot = SLEEVE_LEN, L - SLEEVE_LEN
    if d <= s_top: return R_TOP, 'sleeve_top'
    if d >= s_bot: return R_BOT, 'sleeve_bottom'
    u = (d - s_top) / (s_bot - s_top)                   # 0 = UES, 1 = LES
    if u < 0.09: return R_TOP + (real_r * 0.62 - R_TOP) * (u / 0.09), 'ues'         # cricopharyngeus pinch
    if u < 0.16: return real_r * 0.62 + (real_r - real_r * 0.62) * ((u - 0.09) / 0.07), 'ues'
    if u < 0.86: return real_r, 'lumen'
    if u < 0.93: return real_r + (real_r * 0.7 - real_r) * ((u - 0.86) / 0.07), 'les'
    return real_r * 0.7 + (R_BOT - real_r * 0.7) * ((u - 0.93) / 0.07), 'les'
T, N, B = frames(path)
SEG = 44
parts = {k: bmesh.new() for k in ('sleeve_top', 'ues', 'lumen', 'les', 'sleeve_bottom')}
rings = []
for i, (p, d) in enumerate(zip(path, lens)):
    r, part = es_profile(d)
    fold = 0.0 if part.startswith('sleeve') else 0.09 * (1 if part == 'lumen' else 0.5)
    ring = []
    for k in range(SEG):
        a = 2 * math.pi * k / SEG
        # 7 longitudinal mucosal folds: the collapsed, star-shaped lumen of the resting esophagus
        rr = r - fold * max(0.0, math.cos(7 * a)) ** 3
        ring.append(p + (N[i] * math.cos(a) + B[i] * math.sin(a)) * rr)
    rings.append((ring, part))
for i in range(len(rings) - 1):
    (ra, pa), (rb, _) = rings[i], rings[i + 1]
    bm = parts[pa]
    va = [bm.verts.new(v) for v in ra]; vb = [bm.verts.new(v) for v in rb]
    for k in range(SEG):
        k2 = (k + 1) % SEG
        bm.faces.new((va[k], va[k2], vb[k2], vb[k]))     # winding: normals point inward (seen from inside)
col = clear_scene_for('esophagus')
names = {'sleeve_top': ('_esophagus_sleeve_top', 'sleeve'), 'ues': ('upper_esophageal_sphincter', 'sphincter_es'),
         'lumen': ('esophageal_lumen', 'esophagus'), 'les': ('lower_esophageal_sphincter', 'sphincter_es'),
         'sleeve_bottom': ('_esophagus_sleeve_bottom', 'sleeve')}
for k, bm in parts.items():
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    n, m = names[k]; o = new_object(n, bm, material(m), col)
    for poly in o.data.polygons: poly.use_smooth = True
top_ent = path[0].lerp(path[1], 0) + (path[int(len(path) * SLEEVE_LEN / L)] - path[0]) * 0.5
bot_idx = len(path) - 1 - int(len(path) * SLEEVE_LEN / L)
bot_ent = path[bot_idx].lerp(path[-1], 0.5)
spawn = path[int(len(path) * 0.2)]
config['esophagus'] = {
    'unitScale': UNIT,
    'spawn': {'position': gltf(spawn), 'lookAt': gltf(path[int(len(path) * 0.45)])},
    'entrances': {'esophagus_to_pharynx': {'position': gltf(top_ent), 'radius': 0.4},
                  'esophagus_to_stomach': {'position': gltf(bot_ent), 'radius': 0.45}},
    'tris': tris(col), 'length_units': round(L, 2),
}
ES_DIR = down_end.copy()                                  # sleeve axis entering the stomach (zone frame)
config['_es_sleeve_dir_gltf'] = gltf(ES_DIR)
export('esophagus', col)

# ===================================================================== stomach: the real organ, hollowed out
st = obj('stomach__'); du = obj('duodenum__')
st_pts = wverts(st); du_pts = wverts(du)
es_bot_l = cl_l[-1]
cardia_l = min(st_pts, key=lambda v: (v - es_bot_l).length)
pyl_l = min(st_pts, key=lambda v: min((v - d).length for d in du_pts[::3]))
duo_near = sorted(du_pts, key=lambda d: (d - pyl_l).length)[:40]
duo_dir_l = (sum(duo_near, Vector()) / len(duo_near) - pyl_l).normalized()
CARDIA_ZONE = Vector((-0.3, 0, 1.4))                     # sleeve centre lands near the spec's (-0.3, 1.9, 0)
Z = lambda p: to_zone(p, cardia_l, CARDIA_ZONE)
cardia = Z(cardia_l); pyl = Z(pyl_l)
es_dir = (ROT.to_3x3() @ (cl_l[-1] - cl_l[-4])).normalized()   # esophagus direction entering the cardia (downward)
up_dir = -es_dir
duo_dir = (ROT.to_3x3() @ duo_dir_l).normalized()
col = clear_scene_for('stomach')
# 1) organ shell in zone frame
me = st.data.copy(); shell = bpy.data.objects.new('_stomach_shell_src', me); col.objects.link(shell)
shell.matrix_world = Matrix.Identity(4)
for v, p in zip(me.vertices, st_pts): v.co = Z(p)
# 2) sleeves as solids, overlapping into the cavity, then voxel-remesh everything into one watertight cavity
def cylinder(center, axis, r, length, name):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=36, radius1=r, radius2=r, depth=length)
    o = new_object(name, bm, material('sleeve'), col)
    o.matrix_world = Matrix.Translation(center) @ axis.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return o
CAR_R, PYL_R = 0.425, 0.35
car_center = cardia + up_dir * (SLEEVE_LEN * 0.5 + 0.15)
pyl_center = pyl + duo_dir * (SLEEVE_LEN * 0.5 + 0.1)
c1 = cylinder(cardia + up_dir * 0.4, up_dir, CAR_R, SLEEVE_LEN + 0.6, '_c1')
c2 = cylinder(pyl + duo_dir * 0.35, duo_dir, PYL_R, SLEEVE_LEN + 0.6, '_c2')
for o in bpy.context.view_layer.objects: o.select_set(False)
for o in (shell, c1, c2): o.select_set(True)
bpy.context.view_layer.objects.active = shell
bpy.ops.object.join()
cav = bpy.context.view_layer.objects.active
mod = cav.modifiers.new('vox', 'REMESH'); mod.mode = 'VOXEL'; mod.voxel_size = 0.06; mod.adaptivity = 0
bpy.ops.object.modifier_apply(modifier='vox')
mod = cav.modifiers.new('sm', 'SMOOTH'); mod.iterations = 6; mod.factor = 0.6
bpy.ops.object.modifier_apply(modifier='sm')
# 3) open the sleeve ends (shared tunnel continues past the entrance) and turn the normals inward
bm = bmesh.new(); bm.from_mesh(cav.data)
ends = [(cardia + up_dir * 0.4 + up_dir * (SLEEVE_LEN + 0.6) / 2, up_dir, CAR_R), (pyl + duo_dir * 0.35 + duo_dir * (SLEEVE_LEN + 0.6) / 2, duo_dir, PYL_R)]
def at_cap(c, e, a, r):
    d = c - e; along = d.dot(a)
    return along > -0.08 and (d - a * along).length < r + 0.12   # only the sleeve's end disc, not the half-space
kill = [f for f in bm.faces if any(at_cap(f.calc_center_median(), *e) for e in ends)]
bmesh.ops.delete(bm, geom=kill, context='FACES')
bmesh.ops.reverse_faces(bm, faces=bm.faces)
bm.normal_update()
# 4) mucosal relief + part labels, by position along the stomach's own axis (cardia -> body -> antrum -> pylorus)
centroid = sum((Z(p) for p in st_pts), Vector()) / len(st_pts)
low = min((Z(p) for p in st_pts), key=lambda v: v.z)     # lowest point of the greater curvature / body
axis_pts = resample([cardia, cardia.lerp(centroid, 0.5) + Vector((0, 0, -0.1)), centroid, centroid.lerp(low, 0.5), pyl.lerp(centroid.lerp(low, 0.5), 0.45), pyl], 160)
AT, AN, AB = frames(axis_pts)
tree = kdtree.KDTree(len(axis_pts))
for i, p in enumerate(axis_pts): tree.insert(p, i)
tree.balance()
def smooth01(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
ridge_l = bm.verts.layers.float.new('ridge')   # create before iterating (adding a layer invalidates verts)
bm.verts.index_update(); bm.normal_update()
for v in bm.verts:
    p = v.co
    near_sleeve = min((p - car_center).length - CAR_R - 0.25, (p - pyl_center).length - PYL_R - 0.25)
    _, i, _ = tree.find(p); t = i / (len(axis_pts) - 1)
    r = p - axis_pts[i]; r -= AT[i] * r.dot(AT[i])
    a = math.atan2(r.dot(AB[i]), r.dot(AN[i]))
    # rugae: thick, wavy longitudinal folds, strongest in the body / along the greater curvature, gentle in the fundus,
    # fading in the antrum and pyloric canal. Raised into the lumen along the (inward) normal.
    h = 0.16 * smooth01(0.08, 0.3, t) * (1 - smooth01(0.68, 0.86, t)) + 0.03
    ridge = max(0.0, math.cos(9 * a + 0.8 * math.sin(t * 12))) ** 4
    w = smooth01(0.0, 0.5, near_sleeve)
    v[ridge_l] = ridge * w * (1.0 if h > 0.08 else 0.0)
    v.co = p + v.normal * (h * ridge * w)
for _ in range(2):                                     # soften the ridge crests
    bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.to_mesh(cav.data); bm.free()
n = len(cav.data.polygons) * 2
if n > 30000:
    m = cav.modifiers.new('dec', 'DECIMATE'); m.ratio = 30000 / n
    bpy.context.view_layer.objects.active = cav; bpy.ops.object.modifier_apply(modifier='dec')
bm = bmesh.new(); bm.from_mesh(cav.data)
ridge_l = bm.verts.layers.float.get('ridge')
part_faces = {}
for f in bm.faces:
    c = f.calc_center_median()
    if (c - car_center).dot(up_dir) > -0.45 and (c - car_center - up_dir * (c - car_center).dot(up_dir)).length < CAR_R + 0.2:
        part = 'sleeve_cardia'
    elif (c - pyl_center).dot(duo_dir) > -0.45 and (c - pyl_center - duo_dir * (c - pyl_center).dot(duo_dir)).length < PYL_R + 0.2:
        part = 'sleeve_pylorus'
    else:
        _, i, _ = tree.find(c); t = i / (len(axis_pts) - 1)
        if (c - cardia).length < 0.75: part = 'cardia'
        elif c.z > cardia.z - 0.25 and (c - cardia).dot(Vector((-1, 0, 0))) > -0.2: part = 'fundus'     # dome above the cardia, on her left (zone -x)
        elif t > 0.9: part = 'pylorus'
        elif t > 0.68: part = 'antrum'
        elif ridge_l and sum(v[ridge_l] for v in f.verts) / len(f.verts) > 0.35: part = 'rugae'
        else: part = 'body'
    part_faces.setdefault(part, []).append(f)
pmap = {'sleeve_cardia': ('_stomach_sleeve_cardia', 'sleeve'), 'sleeve_pylorus': ('_stomach_sleeve_pylorus', 'sleeve'),
        'cardia': ('stomach_cardia', 'cardia'), 'fundus': ('stomach_fundus', 'fundus'), 'body': ('stomach_body', 'gastric'),
        'rugae': ('gastric_rugae', 'rugae'), 'antrum': ('pyloric_antrum', 'antrum'), 'pylorus': ('pyloric_sphincter', 'pylorus')}
src = bm
for part, faces in part_faces.items():
    nb = bmesh.new(); vm = {}
    for f in faces:
        vs = []
        for v in f.verts:
            if v.index not in vm: vm[v.index] = nb.verts.new(v.co)
            vs.append(vm[v.index])
        nb.faces.new(vs)
    o = new_object(pmap[part][0], nb, material(pmap[part][1]), col)
    for poly in o.data.polygons: poly.use_smooth = True
src.free(); bpy.data.objects.remove(cav)
# pyloric sphincter ring: a thick muscular torus narrowing the exit (real pyloric canal ~1 cm lumen when open)
ring_r, tube_r = PYL_R * 1.05, 0.11
mat_ring = material('pylorus')
bpy.ops.mesh.primitive_torus_add(major_radius=ring_r, minor_radius=tube_r, major_segments=40, minor_segments=12)
tor = bpy.context.active_object; tor.name = 'pyloric_sphincter_ring'
for c in tor.users_collection: c.objects.unlink(tor)
col.objects.link(tor); tor.data.materials.append(mat_ring)
tor.matrix_world = Matrix.Translation(pyl + duo_dir * 0.05) @ duo_dir.to_track_quat('Z', 'Y').to_matrix().to_4x4()
bpy.context.view_layer.objects.active = tor
for o in bpy.context.view_layer.objects: o.select_set(False)
tor.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for poly in tor.data.polygons: poly.use_smooth = True
tor.name = 'pyloric_sphincter_1'  # same anatomyId as the canal wall (the scanner strips the _1 suffix)
spawn = cardia + up_dir * -0.6 + (centroid - cardia) * 0.25
config['stomach'] = {
    'unitScale': UNIT,
    'spawn': {'position': gltf(spawn), 'lookAt': gltf(centroid.lerp(low, 0.4))},
    'entrances': {'stomach_to_esophagus': {'position': gltf(car_center), 'radius': 0.4},
                  'stomach_to_small_intestine': {'position': gltf(pyl_center), 'radius': 0.4}},
    'tris': tris(col),
    'real_cm': {'cardia_to_pylorus': round((cardia_l - pyl_l).length * 100, 1)},
}
export('stomach', col)

# keep the editable zone scenes, without touching the fit file
for zone in ('esophagus', 'stomach'):
    keep = {o.name for o in bpy.data.collections['zone_' + zone].all_objects}
    data_blocks = set(o for o in bpy.data.objects if o.name in keep)
    bpy.data.libraries.write(R + 'assets-src/zones/' + zone + '.blend', data_blocks | {bpy.data.collections['zone_' + zone]}, fake_user=True)
json.dump(config, open(R + 'assets-src/zones/zones_config.json', 'w'), indent=1)
print('JSON' + json.dumps(config))
