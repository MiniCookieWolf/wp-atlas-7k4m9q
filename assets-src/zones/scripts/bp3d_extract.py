# Shared BodyParts3D extraction & anatomical diorama helpers for Wanderpaw Omnibus zones.
import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Matrix

sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import G, gltf, hexcol, material, mesh_object, decimate, tris, export, save_config, smooth01, Tube, UP

BLEND_FIT = 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/linda_anatomy_fit.blend'
BP3D_OBJ_DIRS = (
    'H:/AIGame/FurryMagicSchoolBus/assets-src/reference/bodyparts3d/obj/isa_BP3D_4.0_obj_99/',
    'H:/AIGame/FurryMagicSchoolBus/assets-src/reference/bodyparts3d/obj/partof_BP3D_4.0_obj_99/',
)
LICENSE_TEXT = 'Built from BodyParts3D (DBCLS, CC BY 4.0) organ shapes fitted to Linda; see docs/asset-licenses.md'
ROT_Z_PI = Matrix.Rotation(math.pi, 4, 'Z')


def import_bp3d_obj_ids(name, fj_ids, bp3d_anchor_mm, unit, mat, target_col, max_tris=2000, offset=Vector((0, 0, 0)), scale_mul=1.0):
    """Import raw BodyParts3D 4.0 OBJs (in mm), map to zone coordinates around `bp3d_anchor_mm`, join & decimate."""
    bm_all = bmesh.new()
    imported_count = 0
    for fj in fj_ids:
        path = None
        for d in BP3D_OBJ_DIRS:
            cand = f'{d}{fj}.obj'
            if os.path.exists(cand):
                path = cand
                break
        if not path:
            continue
        bpy.ops.wm.obj_import(filepath=path)
        for obj in list(bpy.context.selected_objects):
            if obj.type == 'MESH':
                bm = bmesh.new()
                bm.from_mesh(obj.data)
                for v in bm.verts:
                    p_m = (obj.matrix_world @ v.co - bp3d_anchor_mm) * 0.001 * scale_mul
                    v.co = (ROT_Z_PI @ p_m) / unit + offset
                tmp_me = bpy.data.meshes.new('_tmp_obj')
                bm.to_mesh(tmp_me)
                bm.free()
                bm_all.from_mesh(tmp_me)
                bpy.data.meshes.remove(tmp_me)
                imported_count += 1
            bpy.data.objects.remove(obj, do_unlink=True)
    if imported_count == 0:
        bm_all.free()
        return None
    obj = mesh_object(name, bm_all, mat, target_col, smooth=True)
    decimate(obj, max_tris)
    return obj


def load_fit_collections(collection_names):
    """Append requested collections from linda_anatomy_fit.blend into a hidden scratch collection."""
    with bpy.data.libraries.load(BLEND_FIT, link=False) as (data_from, data_to):
        data_to.collections = [c for c in collection_names if c in data_from.collections]
    loaded = {}
    for col in data_to.collections:
        if col is not None:
            loaded[col.name] = col
    return loaded


def find_bp3d_objects(collections, substrings):
    """Return unique mesh objects across collections whose name matches any substring (case-insensitive)."""
    seen = set()
    hits = []
    subs = [s.lower() for s in substrings]
    for col in collections:
        if not col:
            continue
        for o in col.all_objects:
            if o.type != 'MESH' or o.name in seen:
                continue
            lname = o.name.lower()
            if any(s in lname for s in subs):
                seen.add(o.name)
                hits.append(o)
    return hits


def collection_center(collections):
    """World-space bounding center of all mesh objects in the given collections."""
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for col in collections:
        if not col:
            continue
        for o in col.all_objects:
            if o.type != 'MESH':
                continue
            for c in o.bound_box:
                wc = o.matrix_world @ Vector(c)
                mn.x = min(mn.x, wc.x)
                mn.y = min(mn.y, wc.y)
                mn.z = min(mn.z, wc.z)
                mx.x = max(mx.x, wc.x)
                mx.y = max(mx.y, wc.y)
                mx.z = max(mx.z, wc.z)
    return (mn + mx) * 0.5


def to_zone_co(linda_world_co, anchor_linda, unit, offset=Vector((0, 0, 0))):
    """Convert Linda-fitted world coordinate into zone Blender coordinates (no mirror, scale 1/unit)."""
    return (ROT_Z_PI @ (linda_world_co - anchor_linda)) / unit + offset


def import_bp3d_mesh(name, src_objs, anchor_linda, unit, mat, target_col, max_tris=2200, offset=Vector((0, 0, 0)), expand=0.0):
    """Clone and merge BodyParts3D source objects into a single scannable zone mesh."""
    if not src_objs:
        return None
    bm_all = bmesh.new()
    for src in src_objs:
        bm = bmesh.new()
        bm.from_mesh(src.data)
        mw = src.matrix_world
        bm.normal_update()
        for v in bm.verts:
            wc = mw @ v.co
            zco = to_zone_co(wc, anchor_linda, unit, offset)
            if expand != 0.0:
                n_zone = (ROT_Z_PI.to_3x3() @ (mw.to_3x3() @ v.normal)).normalized()
                zco = zco + n_zone * expand
            v.co = zco
        tmp_me = bpy.data.meshes.new('_tmp_bp3d')
        bm.to_mesh(tmp_me)
        bm.free()
        bm_all.from_mesh(tmp_me)
        bpy.data.meshes.remove(tmp_me)
    obj = mesh_object(name, bm_all, mat, target_col, smooth=True)
    decimate(obj, max_tris)
    return obj


def make_chamber_shell(col, rx, ry, rz, mat, center=None, name='_zone_enclosure', seed=1):
    """Build a roomy enclosing organ cutaway chamber with inward normals and sculpted organic relief."""
    if center is None:
        center = Vector((0, 0, 0))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=28, radius=1.0)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    for v in bm.verts:
        # Subtle undulating mural ridges so the background reads as biological serosa/cavity wall
        ripple = 1.0 + 0.03 * math.sin(v.co.x * 5.0 + seed) * math.cos(v.co.y * 4.0) + 0.02 * math.sin(v.co.z * 6.0)
        v.co = Vector((v.co.x * rx * ripple, v.co.y * rz * ripple, v.co.z * ry * ripple)) + center
    bm.normal_update()
    return mesh_object(name, bm, mat, col, smooth=True)


def add_sphere_part(name, center_g, radii_g, mat, col, segs=18, rings=12):
    """Create a smooth anatomical ellipsoid mesh centered at glTF coordinate `center_g`."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    c = G(*center_g)
    for v in bm.verts:
        v.co = Vector((v.co.x * radii_g[0], v.co.y * radii_g[2], v.co.z * radii_g[1])) + c
    bm.normal_update()
    return mesh_object(name, bm, mat, col, smooth=True)


def add_torus_or_ring_part(name, center_g, major_r, minor_r, axis_g, mat, col, segs=24, ring_segs=10, arc=2 * math.pi):
    """Create a ring / C-shaped cartilage band or valve annulus oriented around `axis_g` (glTF frame)."""
    bm = bmesh.new()
    c = G(*center_g)
    ax = G(*axis_g).normalized()
    ref = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
    u = ax.cross(ref).normalized()
    v = ax.cross(u).normalized()
    rings = []
    closed = arc >= 2 * math.pi - 1e-4
    steps = segs if closed else max(6, int(segs * arc / (2 * math.pi)))
    for i in range(steps + (0 if closed else 1)):
        ang = (i / segs) * (2 * math.pi if closed else arc) - (arc * 0.5 if not closed else 0)
        radial = u * math.cos(ang) + v * math.sin(ang)
        p = c + radial * major_r
        loop = []
        for j in range(ring_segs):
            b = 2 * math.pi * j / ring_segs
            pt = p + (radial * math.cos(b) + ax * math.sin(b)) * minor_r
            loop.append(bm.verts.new(pt))
        rings.append(loop)
    n_rings = len(rings)
    limit = n_rings if closed else n_rings - 1
    for i in range(limit):
        a_ = rings[i]
        b_ = rings[(i + 1) % n_rings]
        for j in range(ring_segs):
            bm.faces.new((a_[j], a_[(j + 1) % ring_segs], b_[(j + 1) % ring_segs], b_[j]))
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bm.normal_update()
    return mesh_object(name, bm, mat, col, smooth=True)


def add_portal_ring(name, pos_g, dir_g, radius, col, mat):
    """Add an emissive non-scannable ring marker highlighting an open portal exit."""
    return add_torus_or_ring_part(name, pos_g, radius, radius * 0.08, dir_g, mat, col, segs=28, ring_segs=10)


def bbox_center_gltf(obj):
    """Return an object's bounding box center in glTF coordinates."""
    if not obj or not obj.data or len(obj.data.vertices) == 0:
        return [0.0, 0.0, 0.0]
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for v in obj.data.vertices:
        mn.x = min(mn.x, v.co.x)
        mn.y = min(mn.y, v.co.y)
        mn.z = min(mn.z, v.co.z)
        mx.x = max(mx.x, v.co.x)
        mx.y = max(mx.y, v.co.y)
        mx.z = max(mx.z, v.co.z)
    return gltf((mn + mx) * 0.5)
