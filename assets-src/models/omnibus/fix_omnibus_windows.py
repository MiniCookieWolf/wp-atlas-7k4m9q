"""Fix broken hull cracks/side/rear windows on omnibus.blend and add recessed cabin interior for 3rd-person pilot."""
import os
import shutil
import bpy
import bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ROOT = r"H:\AIGame\FurryMagicSchoolBus"
BLEND_BASE = os.path.join(ROOT, "assets-src/models/omnibus/omnibus_base.blend")
BLEND_OUT = os.path.join(ROOT, "assets-src/models/omnibus/omnibus.blend")
GLB_RAW = os.path.join(ROOT, "assets-src/export/omnibus_exterior_raw.glb")

if not os.path.exists(BLEND_BASE):
    shutil.copy2(BLEND_OUT, BLEND_BASE)

bpy.ops.wm.open_mainfile(filepath=BLEND_BASE)

body = bpy.data.objects["_omnibus_body"]
ws = bpy.data.objects["_omnibus_windshield"]
glow = bpy.data.objects["_omnibus_glow"]
glass_mat = bpy.data.materials["_omnibus_glass"]

# Remove any prior generated cabin/windows if re-run
for old_name in ("_omnibus_cabin", "_omnibus_windows"):
    if old_name in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[old_name], do_unlink=True)

# Raycast against original solid hull to capture curved side/rear window contours cleanly before opening bays
depsgraph = bpy.context.evaluated_depsgraph_get()
bvh = BVHTree.FromObject(body, depsgraph)

def ray_grid_surface(u_vals, v_vals, origin_fn, dir_vec, offset=0.0):
    grid = []
    for v in v_vals:
        row = []
        for u in u_vals:
            orig = origin_fn(u, v)
            hit_loc, hit_norm, _, _ = bvh.ray_cast(orig, dir_vec, 1.0)
            if hit_loc is None:
                fallback = orig + dir_vec * 0.14
                row.append(fallback)
            else:
                n = hit_norm.normalized() if hit_norm.length > 1e-6 else -dir_vec
                row.append(hit_loc + n * offset)
        grid.append(row)
    return grid

def add_grid_quads(bm, grid, mat_index=0, flip=False):
    rows = len(grid)
    cols = len(grid[0])
    verts = [[bm.verts.new(p) for p in row] for row in grid]
    for r in range(rows - 1):
        for c in range(cols - 1):
            quad = (verts[r][c], verts[r][c + 1], verts[r + 1][c + 1], verts[r + 1][c])
            if flip:
                quad = tuple(reversed(quad))
            try:
                f = bm.faces.new(quad)
                f.material_index = mat_index
                f.smooth = True
            except ValueError:
                pass

def add_trim_border(bm, grid, thickness=0.008, depth=0.014, mat_index=1):
    """Build a neat extruded rubber gasket loop around a surface grid."""
    rows, cols = len(grid), len(grid[0])
    ring = (
        [grid[0][c] for c in range(cols)]
        + [grid[r][cols - 1] for r in range(1, rows)]
        + [grid[rows - 1][c] for c in range(cols - 2, -1, -1)]
        + [grid[r][0] for r in range(rows - 2, 0, -1)]
    )
    center = sum((p for p in ring), Vector()) / len(ring)
    n = len(ring)
    outer = []
    inner = []
    outer_in = []
    inner_in = []
    for p in ring:
        out_dir = (p - center)
        if out_dir.length > 1e-5:
            out_dir.normalize()
        inward_hull = Vector((-p.x, -p.y * 0.3, 0)).normalized() if (abs(p.x) > 0.08 or abs(p.y) > 0.08) else Vector((0, -1, 0))
        po = p + out_dir * thickness - inward_hull * 0.003
        pi = p - out_dir * (thickness * 0.45) - inward_hull * 0.002
        outer.append(bm.verts.new(po))
        inner.append(bm.verts.new(pi))
        outer_in.append(bm.verts.new(po + inward_hull * depth))
        inner_in.append(bm.verts.new(pi + inward_hull * depth))
    for i in range(n):
        j = (i + 1) % n
        for quad in (
            (outer[i], outer[j], inner[j], inner[i]),
            (inner[i], inner[j], inner_in[j], inner_in[i]),
            (outer_in[i], outer_in[j], outer[j], outer[i]),
        ):
            try:
                f = bm.faces.new(quad)
                f.material_index = mat_index
            except ValueError:
                pass

def lin(a, b, n):
    return [a + (b - a) * (i / (n - 1)) for i in range(n)]

# Side and rear curved window grids sampled from original fuselage surface
left_grid = ray_grid_surface(
    lin(-0.22, 0.13, 10),
    lin(0.268, 0.382, 5),
    lambda y, z: Vector((-0.38, y, z)),
    Vector((1.0, 0.0, 0.0)),
    offset=0.002,
)
right_grid = ray_grid_surface(
    lin(0.13, -0.22, 10),
    lin(0.268, 0.382, 5),
    lambda y, z: Vector((0.38, y, z)),
    Vector((-1.0, 0.0, 0.0)),
    offset=0.002,
)
rear_grid = ray_grid_surface(
    lin(-0.115, 0.115, 7),
    lin(0.27, 0.372, 4),
    lambda x, z: Vector((x, -0.58, z)),
    Vector((0.0, 1.0, 0.0)),
    offset=0.002,
)
ws_pts = [ws.matrix_world @ v.co for v in ws.data.vertices]
ws_trim_grid = ray_grid_surface(
    lin(min(p.x for p in ws_pts) + 0.015, max(p.x for p in ws_pts) - 0.015, 7),
    lin(min(p.z for p in ws_pts) + 0.012, max(p.z for p in ws_pts) - 0.012, 4),
    lambda x, z: Vector((x, 0.56, z)),
    Vector((0.0, -1.0, 0.0)),
    offset=0.003,
)

# 1) Patch small cracks and cut clean window openings on _omnibus_body so the cabin & Wolf Pilot are visible
bm = bmesh.new()
bm.from_mesh(body.data)
bm.edges.ensure_lookup_table()
bnd_edges = [e for e in bm.edges if e.is_boundary]
if bnd_edges:
    res = bmesh.ops.holes_fill(bm, edges=bnd_edges, sides=24)
    new_faces = [f for f in res.get("faces", []) if len(f.verts) > 3]
    if new_faces:
        bmesh.ops.triangulate(bm, faces=new_faces)

bm.normal_update()
to_delete = []
for f in bm.faces:
    fc = f.calc_center_median()
    fn = f.normal
    # Front windshield cutout inside frame
    if abs(fc.x) < 0.142 and 0.22 < fc.y < 0.44 and 0.252 < fc.z < 0.392 and fn.y > 0.25:
        to_delete.append(f)
    # Left & right side window cutouts
    elif 0.135 < abs(fc.x) < 0.24 and -0.225 < fc.y < 0.135 and 0.268 < fc.z < 0.382 and abs(fn.x) > 0.38:
        to_delete.append(f)
    # Rear window cutout
    elif abs(fc.x) < 0.115 and fc.y < -0.34 and 0.268 < fc.z < 0.372 and fn.y < -0.38:
        to_delete.append(f)

if to_delete:
    bmesh.ops.delete(bm, geom=to_delete, context="FACES")

bm.normal_update()
bm.to_mesh(body.data)
bm.free()

# Keep hull polycount comfortably within 10k total tri budget
dec = body.modifiers.new(name="TrimTris", type="DECIMATE")
dec.decimate_type = "COLLAPSE"
dec.ratio = 0.84
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier=dec.name)
body.data.validate(verbose=False)
body.data.update()

# 2) Build _omnibus_windows (side + rear glass) sharing _omnibus_glass material
win_mesh = bpy.data.meshes.new("_omnibus_windows")
win_obj = bpy.data.objects.new("_omnibus_windows", win_mesh)
bpy.context.collection.objects.link(win_obj)
win_obj.data.materials.append(glass_mat)

wbm = bmesh.new()
add_grid_quads(wbm, left_grid, mat_index=0, flip=False)
add_grid_quads(wbm, right_grid, mat_index=0, flip=False)
add_grid_quads(wbm, rear_grid, mat_index=0, flip=False)
bmesh.ops.triangulate(wbm, faces=wbm.faces[:])
wbm.normal_update()
wbm.to_mesh(win_mesh)
wbm.free()

# 3) Build _omnibus_cabin (opaque interior cockpit floor, walls, dash, seat, + rubber window gaskets)
cabin_mat = bpy.data.materials.get("_omnibus_cabin_mat") or bpy.data.materials.new("_omnibus_cabin_mat")
cabin_mat.use_nodes = True
bsdf_cab = cabin_mat.node_tree.nodes.get("Principled BSDF")
if bsdf_cab:
    bsdf_cab.inputs["Base Color"].default_value = (0.045, 0.062, 0.105, 1.0)
    bsdf_cab.inputs["Roughness"].default_value = 0.78

seat_mat = bpy.data.materials.get("_omnibus_seat_mat") or bpy.data.materials.new("_omnibus_seat_mat")
seat_mat.use_nodes = True
bsdf_seat = seat_mat.node_tree.nodes.get("Principled BSDF")
if bsdf_seat:
    bsdf_seat.inputs["Base Color"].default_value = (0.16, 0.11, 0.08, 1.0)
    bsdf_seat.inputs["Roughness"].default_value = 0.72

cab_mesh = bpy.data.meshes.new("_omnibus_cabin")
cab_obj = bpy.data.objects.new("_omnibus_cabin", cab_mesh)
bpy.context.collection.objects.link(cab_obj)
cab_obj.data.materials.append(cabin_mat)
cab_obj.data.materials.append(cabin_mat)
cab_obj.data.materials.append(seat_mat)

cbm = bmesh.new()
# Hollow interior cabin shell (faces inverted so interior surfaces face inward cleanly)
cab_res = bmesh.ops.create_cube(cbm, size=1.0)
cab_verts = cab_res["verts"]
for v in cab_verts:
    v.co.x *= 0.30
    v.co.y = v.co.y * 0.56 - 0.02
    v.co.z = 0.15 + (v.co.z + 0.5) * 0.255
cab_faces = list({f for v in cab_verts for f in v.link_faces})
bmesh.ops.reverse_faces(cbm, faces=cab_faces)

# Driver seat cushion + backrest centered slightly behind front dashboard (Blender +Y = front)
for size_xyz, pos_xyz in [
    ((0.13, 0.12, 0.035), (0.0, 0.03, 0.175)),
    ((0.12, 0.035, 0.14), (0.0, -0.025, 0.245)),
    ((0.25, 0.09, 0.07), (0.0, 0.215, 0.215)),
]:
    res = bmesh.ops.create_cube(cbm, size=1.0)
    for v in res["verts"]:
        v.co.x = v.co.x * size_xyz[0] + pos_xyz[0]
        v.co.y = v.co.y * size_xyz[1] + pos_xyz[1]
        v.co.z = v.co.z * size_xyz[2] + pos_xyz[2]
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = 2 if pos_xyz[1] < 0.1 else 0

# Clean rubber window frames around front windshield, side windows, and rear window
add_trim_border(cbm, left_grid, thickness=0.009, depth=0.012, mat_index=1)
add_trim_border(cbm, right_grid, thickness=0.009, depth=0.012, mat_index=1)
add_trim_border(cbm, rear_grid, thickness=0.009, depth=0.012, mat_index=1)
add_trim_border(cbm, ws_trim_grid, thickness=0.009, depth=0.012, mat_index=1)

bmesh.ops.triangulate(cbm, faces=cbm.faces[:])
cbm.normal_update()
cbm.to_mesh(cab_mesh)
cbm.free()

# Count triangles across _omnibus_* exterior parts
ext_objs = [o for o in bpy.data.objects if o.name.startswith("_omnibus_")]
total_tris = 0
for o in ext_objs:
    t = sum(max(1, len(p.vertices) - 2) for p in o.data.polygons)
    total_tris += t
    print(f"  {o.name}: {t} tris")
print(f"TOTAL_EXTERIOR_TRIS={total_tris}")

bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

bpy.ops.object.select_all(action="DESELECT")
for o in ext_objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=GLB_RAW,
    use_selection=True,
    export_yup=True,
    export_apply=True,
)
print("Exported:", GLB_RAW)
