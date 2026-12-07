# Shared helpers for the interior zone builders (C3.2 / C3.3 / H9). Run inside Blender (bpy), headless:
#   blender -b --factory-startup --python build_<zone>.py
# Authoring frame: every builder writes positions in the glTF / game frame (x right, y up, z toward the viewer) with
# G(x, y, z); Blender stores them z-up and the exporter converts back, so spawn/entrance numbers in
# zones_config.json are exactly what the builder wrote.
import bpy, bmesh, json, math, os
from mathutils import Vector, Matrix, kdtree, noise

R = 'H:/AIGame/FurryMagicSchoolBus/'
CONFIG = R + 'assets-src/zones/zones_config.json'


def G(x, y, z):
    """Game/glTF frame (y up, +z toward the viewer) -> Blender (z up)."""
    return Vector((x, -z, y))


def gltf(v):
    return [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]


UP = G(0, 1, 0)


def smooth01(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def hexcol(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1.0,)


def material(name, hexc, rough=0.32, emit=None, emit_strength=0.0, alpha=1.0):
    m = bpy.data.materials.get('zone_' + name)
    if m:
        return m
    m = bpy.data.materials.new('zone_' + name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexcol(hexc)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = hexcol(emit)
        b.inputs['Emission Strength'].default_value = emit_strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED'
    m.use_backface_culling = False  # exported doubleSided: walls read from both sides
    return m


def new_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('zone')
    bpy.context.scene.collection.children.link(col)
    return col


def mesh_object(name, bm, mat, col, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if mat:
        me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


# ------------------------------------------------------------------------------------------------ curves and sweeps
def catmull(points, n):
    """Centripetal-ish Catmull-Rom through control points, resampled to n+1 evenly spaced points."""
    P = [points[0] * 2 - points[1]] + list(points) + [points[-1] * 2 - points[-2]]
    dense = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(24):
            t = k / 24
            dense.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    dense.append(points[-1].copy())
    return resample(dense, n)


def resample(poly, n):
    seg = [(a - b).length for a, b in zip(poly[1:], poly)]
    total = sum(seg)
    out, j, acc = [], 0, 0.0
    for i in range(n + 1):
        d = total * i / n
        while j < len(seg) - 1 and acc + seg[j] < d:
            acc += seg[j]
            j += 1
        f = (d - acc) / seg[j] if seg[j] else 0
        out.append(poly[j].lerp(poly[j + 1], min(1.0, max(0.0, f))))
    return out


def length(poly):
    return sum((a - b).length for a, b in zip(poly[1:], poly))


def frames(path, up=None):
    """(T, N, B) per point. N follows `up` where it can (flat floors stay flat), parallel transport otherwise."""
    T = [(path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized() for i in range(len(path))]
    N = []
    for i, t in enumerate(T):
        if up is not None:
            n = up - t * up.dot(t)
            if n.length > 0.2:
                N.append(n.normalized())
                continue
        prev = N[-1] if N else (Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0)))
        n = prev - t * prev.dot(t)
        N.append(n.normalized())
    return T, N, [t.cross(n) for t, n in zip(T, N)]


def sweep(path, section, up=None, caps=True, K=40):
    """Closed solid along `path`. section(i, t) -> K (side, up) offsets in the (B, N) plane."""
    T, N, B = frames(path, up)
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(path):
        t = i / (len(path) - 1)
        rings.append([bm.verts.new(p + B[i] * s + N[i] * u) for s, u in section(i, t)])
    for a, b in zip(rings, rings[1:]):
        for k in range(len(a)):
            bm.faces.new((a[k], a[(k + 1) % len(a)], b[(k + 1) % len(a)], b[k]))
    if caps:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    return bm


def circle(r, K=40, sx=1.0, sy=1.0):
    return [(r * sx * math.cos(2 * math.pi * k / K), r * sy * math.sin(2 * math.pi * k / K)) for k in range(K)]


def arched_ovoid(w, h, K=40, floor=0.55):
    """Arched tunnel cross-section: round roof, flattened floor (floor = how much the lower half is squashed)."""
    pts = []
    for k in range(K):
        a = 2 * math.pi * k / K
        s, c = math.sin(a), math.cos(a)
        y = h / 2 * s if s >= 0 else h / 2 * s * floor
        x = w / 2 * c * (1 if s >= 0 else (1 - 0.15 * (-s)))
        pts.append((x, y))
    return pts


def solid_from(bm, col, name='_solid'):
    return mesh_object(name, bm, None, col, smooth=False)


def ellipsoid(center, rx, ry, rz, col, seg=32):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * rx, v.co.y * rz, v.co.z * ry)) + center  # rx: x, ry: game-up, rz: game-depth
    return solid_from(bm, col)


def cylinder(center, axis, r, depth, col, seg=40):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=depth)
    q = axis.normalized().to_track_quat('Z', 'Y').to_matrix()
    for v in bm.verts:
        v.co = q @ v.co + center
    return solid_from(bm, col)


# ------------------------------------------------------------------------------------------------ cavity pipeline
def union_remesh(objs, voxel, smooth=6):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    cav = bpy.context.view_layer.objects.active
    m = cav.modifiers.new('vox', 'REMESH')
    m.mode = 'VOXEL'
    m.voxel_size = voxel
    m.adaptivity = 0
    bpy.ops.object.modifier_apply(modifier='vox')
    if smooth:
        m = cav.modifiers.new('sm', 'SMOOTH')
        m.iterations = smooth
        m.factor = 0.6
        bpy.ops.object.modifier_apply(modifier='sm')
    return cav


def open_ends(cav, ends, slack=0.12):
    """Delete the end discs of sleeves so tunnels stay open. ends: (centre of end disc, outward axis, radius)."""
    bm = bmesh.new()
    bm.from_mesh(cav.data)
    kill = []
    for f in bm.faces:
        c = f.calc_center_median()
        for e, a, r in ends:
            d = c - e
            along = d.dot(a)
            if along > -0.08 and (d - a * along).length < r + slack:
                kill.append(f)
                break
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bmesh.ops.reverse_faces(bm, faces=bm.faces)  # normals into the lumen
    bm.normal_update()
    bm.to_mesh(cav.data)
    bm.free()


def relief(cav, fn, smooth_passes=2):
    """fn(co, normal) -> (offset along the inward normal, tag 0..1). Tags are stored for part assignment."""
    bm = bmesh.new()
    bm.from_mesh(cav.data)
    tag = bm.verts.layers.float.new('tag')
    bm.normal_update()
    for v in bm.verts:
        h, t = fn(v.co.copy(), v.normal.copy())
        v[tag] = t
        v.co = v.co + v.normal * h
    for _ in range(smooth_passes):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(cav.data)
    bm.free()


def decimate(o, max_tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > max_tris:
        bpy.context.view_layer.objects.active = o
        m = o.modifiers.new('dec', 'DECIMATE')
        m.ratio = max_tris / n
        bpy.ops.object.modifier_apply(modifier='dec')


def split_parts(cav, col, part_of, mats):
    """part_of(face_centre, mean_tag) -> part key; mats[key] = (object name, material). Removes cav."""
    bm = bmesh.new()
    bm.from_mesh(cav.data)
    tag = bm.verts.layers.float.get('tag')
    groups = {}
    for f in bm.faces:
        t = sum(v[tag] for v in f.verts) / len(f.verts) if tag else 0.0
        groups.setdefault(part_of(f.calc_center_median(), t), []).append(f)
    out = {}
    for key, faces in groups.items():
        nb = bmesh.new()
        vm = {}
        for f in faces:
            vs = []
            for v in f.verts:
                if v.index not in vm:
                    vm[v.index] = nb.verts.new(v.co)
                vs.append(vm[v.index])
            try:
                nb.faces.new(vs)
            except ValueError:
                pass
        name, mat = mats[key]
        out[key] = mesh_object(name, nb, mat, col)
    bm.free()
    bpy.data.objects.remove(cav)
    return out


def bake(o):
    """Apply an object's transform into its mesh."""
    o.data.transform(o.matrix_world)
    o.matrix_world = Matrix.Identity(4)
    return o


def join(objs, name, mat=None):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    if mat:
        o.data.materials.clear()
        o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tris(col):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in col.objects if o.type == 'MESH')


# ------------------------------------------------------------------------------------------------ export
def export(zone, col, unit, license_text):
    root = bpy.data.objects.new('_zone_' + zone, None)
    col.objects.link(root)
    root['unitScale'] = unit
    root['zone'] = zone
    root['license'] = license_text
    for o in col.objects:
        if o is not root:
            o.parent = root
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o is not None and o.name in bpy.context.view_layer.objects:
            o.select_set(o.users_collection and o.users_collection[0] == col)
    path = R + 'assets-src/export/zone_' + zone + '_raw.glb'
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_yup=True, export_extras=True,
                              export_apply=True, export_animations=False, export_cameras=False,
                              export_lights=False)
    bpy.ops.wm.save_as_mainfile(filepath=R + 'assets-src/zones/' + zone + '.blend')
    return path


def save_config(zone, entry):
    cfg = json.load(open(CONFIG)) if os.path.exists(CONFIG) else {}
    cfg[zone] = entry
    json.dump(cfg, open(CONFIG, 'w'), indent=1)
    print('JSON ' + zone + ' ' + json.dumps(entry))


def check_inside(col, points, names):
    """Ray parity: report which named points are inside the closed-ish cavity (debug aid; not exact for open tubes)."""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    trees = [BVHTree.FromObject(o, dg) for o in col.objects if o.type == 'MESH']
    res = {}
    for p, n in zip(points, names):
        dists = []
        for d in (Vector((1, 0, 0)), Vector((-1, 0, 0)), Vector((0, 1, 0)), Vector((0, -1, 0)), Vector((0, 0, 1)), Vector((0, 0, -1))):
            best = None
            for t in trees:
                hit = t.ray_cast(p, d)
                if hit[0] is not None and (best is None or hit[3] < best):
                    best = hit[3]
            dists.append(None if best is None else round(best, 3))
        res[n] = dists
    return res


def cut_planes(cav, planes):
    """Slice the cavity along planes (point, normal) so part boundaries are clean straight seams, not voxel stairs."""
    bm = bmesh.new()
    bm.from_mesh(cav.data)
    tag = bm.verts.layers.float.get('tag')
    for co, no in planes:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, dist=1e-5)
    bm.to_mesh(cav.data)
    bm.free()


def sleeve_cut(entrance, axis, back=0.5):
    """Plane closing a sleeve part: `back` units inside the entrance, facing along the sleeve."""
    return (entrance - axis * back, axis)


# ------------------------------------------------------------------------------------------------ tube zones
class Tube:
    """A lumen swept along a path, built ring by ring so features and parts are exact functions of
    (s = arc length from the start, a = angle around the axis). r(s, a) -> radius; part(s, a) -> key or None (hole)."""

    def __init__(self, ctrl, step=0.05, K=40, up=None):
        dense = catmull(ctrl, 400)
        self.L = length(dense)
        n = max(8, int(self.L / step))
        self.path = resample(dense, n)
        self.T, self.N, self.B = frames(self.path, up)
        self.K = K
        self.s = [self.L * i / n for i in range(n + 1)]
        self.kd = kdtree.KDTree(len(self.path))
        for i, p in enumerate(self.path):
            self.kd.insert(p, i)
        self.kd.balance()

    def at(self, s):
        i = min(len(self.path) - 1, max(0, round(s / self.L * (len(self.path) - 1))))
        return self.path[i], self.T[i], self.N[i], self.B[i]

    def point(self, s, a, r):
        p, t, n, b = self.at(s)
        return p + (n * math.cos(a) + b * math.sin(a)) * r

    def locate(self, co):
        """(s, a, radial distance) of a world point."""
        _, i, _ = self.kd.find(co)
        d = co - self.path[i]
        d -= self.T[i] * d.dot(self.T[i])
        return self.s[i], math.atan2(d.dot(self.B[i]), d.dot(self.N[i])), d.length

    def build(self, rfn, part, cap_start=False, cap_end=False):
        out = {}
        rings = []
        K = self.K
        for i, p in enumerate(self.path):
            rings.append([(p + (self.N[i] * math.cos(2 * math.pi * k / K) + self.B[i] * math.sin(2 * math.pi * k / K))
                           * rfn(self.s[i], 2 * math.pi * k / K)) for k in range(K)])
        cache = {}

        def bmv(key, i, k):
            bm = out.setdefault(key, bmesh.new())
            m = cache.setdefault(key, {})
            if (i, k) not in m:
                m[(i, k)] = bm.verts.new(rings[i][k % K])
            return bm, m[(i, k)]

        for i in range(len(rings) - 1):
            for k in range(K):
                key = part((self.s[i] + self.s[i + 1]) / 2, 2 * math.pi * (k + 0.5) / K)
                if key is None:
                    continue
                bm, v0 = bmv(key, i, k)
                _, v1 = bmv(key, i, k + 1)
                _, v2 = bmv(key, i + 1, k + 1)
                _, v3 = bmv(key, i + 1, k)
                bm.faces.new((v0, v3, v2, v1))  # wound so normals face the lumen
        for flag, i, sgn in ((cap_start, 0, 1), (cap_end, len(rings) - 1, -1)):
            if not flag:
                continue
            key = part(self.s[i], 0.0)
            bm = out.setdefault(key, bmesh.new())
            c = bm.verts.new(self.path[i] - self.T[i] * sgn * 0.0)
            vs = [bm.verts.new(rings[i][k]) for k in range(K)]
            for k in range(K):
                f = (c, vs[k], vs[(k + 1) % K]) if sgn > 0 else (c, vs[(k + 1) % K], vs[k])
                bm.faces.new(f)
        return out


def dome_cap(tube, s_end, depth, rfn_end, key_bm, K=None, rings=8, forward=True):
    """Rounded blind end (cecum, rectal ampulla end) beyond s_end: shrinking rings toward a pole."""
    K = K or tube.K
    p, t, n, b = tube.at(s_end)
    t = t if forward else -t
    loops = []
    for j in range(rings + 1):
        f = j / rings
        ang = f * math.pi / 2
        loops.append([key_bm.verts.new(p + t * depth * math.sin(ang) +
                                        (n * math.cos(2 * math.pi * k / K) + b * math.sin(2 * math.pi * k / K))
                                        * rfn_end(2 * math.pi * k / K) * max(0.02, math.cos(ang))) for k in range(K)])
    for a_, b_ in zip(loops, loops[1:]):
        for k in range(K):
            q = (a_[k], a_[(k + 1) % K], b_[(k + 1) % K], b_[k])
            key_bm.faces.new(q if forward else tuple(reversed(q)))
    return key_bm


def objects_from(parts, names, col):
    """parts: key -> bmesh; names: key -> (object name, material)."""
    out = {}
    for key, bm in parts.items():
        name, mat = names[key]
        out[key] = mesh_object(name, bm, mat, col)
    return out


def ring_features(n=1):
    return None
