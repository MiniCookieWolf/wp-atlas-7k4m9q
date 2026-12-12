"""
Build Vixen's modular, rigged 3D exterior character model from Tripo's HD v3.5
segmented + completed parts (`assets-src/models/vixen/vixen_tripo_decoded.glb`):
  - `_vixen_body`        (normalized 1.70 m wolf body/clothes/tail + orbital sockets + smooth lip-cut jaw + `breathe` morph)
  - `_vixen_hair`        (separate purple hair model rigged to `head` + `hair_bang_01`, `hair_bang_02`)
  - `_vixen_eye_L/R`     (separate 3D spherical eyeballs w/ sage-green wolf iris + glossy cornea on `eye.L/R`)
  - `_vixen_eyelids`     (articulated full-cup tired half-lidded gray eyelids on `eyelid_upper.L/R`, `eyelid_lower.L/R`)
  - `_vixen_oral_cavity` (palate w/ transverse rugae + throat wall bridging `head` <-> `jaw` + floor)
  - `_vixen_gums_upper`  (`head`) & `_vixen_gums_lower` (`jaw`)
  - `_vixen_teeth_upper` (`head`) & `_vixen_teeth_lower` (`jaw`)
  - `_vixen_tongue`      (plush sculpted wolf tongue rigged to `tongue_01..03`)
  - `_vixen_uvula`       (soft-palate pendant rigged to physics bone chain `uvula_01` -> `uvula_02`)

Run:
  "D:/Steam/steamapps/common/Blender/blender.exe" -b --python assets-src/models/vixen/build_vixen.py
"""
import math
import os
import bpy
import bmesh
import mathutils
from mathutils import Vector, Matrix, Quaternion

V = Vector
M = Matrix

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
DECODED_GLB = rf"{ROOT_DIR}\assets-src\models\vixen\vixen_tripo_decoded.glb"
BLEND_OUT = rf"{ROOT_DIR}\assets-src\models\vixen\vixen_refined.blend"
EXPORT_RAW = rf"{ROOT_DIR}\assets-src\export\vixen_raw.glb"
PREVIEW_DIR = rf"{ROOT_DIR}\assets-src\models\vixen\previews"
os.makedirs(PREVIEW_DIR, exist_ok=True)
os.makedirs(rf"{ROOT_DIR}\assets-src\export", exist_ok=True)


# ------------------------------------------------------------------------------ 1. Helpers
def set_mat_pbr(mat, rough=0.80, metal=0.0, spec=0.40):
    if not mat:
        return
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF") if nt else None
    if bsdf:
        if "Roughness" in bsdf.inputs:
            bsdf.inputs["Roughness"].default_value = rough
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metal
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = spec


def make_mat(name, rgba, rough=0.35, spec=0.55, metal=0.0, coat=0.0, alpha=1.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = spec
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = coat
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 0.99:
        mat.blend_method = "BLEND"
    mat.use_backface_culling = False
    return mat


def make_eye_texture(size=512):
    """Create crisp sage-green stylized wolf eyeball texture (512x512 packed RGBA) centered at UV (0.5, 0.5)."""
    img = bpy.data.images.get("_vixen_eye_tex")
    if img:
        bpy.data.images.remove(img)
    img = bpy.data.images.new("_vixen_eye_tex", width=size, height=size, alpha=False)
    px = [0.0] * (size * size * 4)
    half = size * 0.5
    for iy in range(size):
        dy = (iy + 0.5 - half) / half
        for ix in range(size):
            dx = (ix + 0.5 - half) / half
            r = math.sqrt(dx * dx + dy * dy)
            ang = math.atan2(dy, dx)
            # The pupil and limbic ring stay legible at phone resolution.
            if r < 0.25:
                col = (0.008, 0.009, 0.014)
            elif r < 0.48:
                t = (r - 0.25) / 0.23
                fib = 0.5 + 0.5 * math.sin(ang * 28.0 + math.sin(ang * 7.0) * 1.4)
                inner_sage = (0.56, 0.62, 0.43)
                mid_sage = (0.31, 0.40, 0.24)
                outer_limbal = (0.14, 0.24, 0.19)
                if t < 0.22:
                    f = t / 0.22
                    col = tuple(inner_sage[c] * (0.90 + 0.12 * f) for c in range(3))
                elif t < 0.80:
                    f = (t - 0.22) / 0.58
                    base = tuple(inner_sage[c] * (1.0 - f) + mid_sage[c] * f for c in range(3))
                    col = tuple(max(0.0, min(1.0, base[c] * (0.91 + 0.14 * fib))) for c in range(3))
                else:
                    f = (t - 0.80) / 0.20
                    col = tuple(mid_sage[c] * (1.0 - f) + outer_limbal[c] * f for c in range(3))
            else:
                edge = max(0.0, min(1.0, (r - 0.52) / 0.48))
                col = (0.87 - 0.18 * edge, 0.86 - 0.18 * edge, 0.84 - 0.17 * edge)
            if (dx + .155)**2 + (dy - .135)**2 < .072**2 or (dx - .19)**2 + (dy + .11)**2 < .032**2:
                col = (.98, .98, .96)
            off = (iy * size + ix) * 4
            px[off] = col[0]
            px[off + 1] = col[1]
            px[off + 2] = col[2]
            px[off + 3] = 1.0
    img.pixels.foreach_set(px)
    img.pack()

    mat = make_mat("_vixen_eye_mat", (1, 1, 1, 1), rough=0.28, spec=0.48, coat=0.16)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def decimate_obj(obj, ratio):
    if ratio >= 0.999 or len(obj.data.polygons) < 400:
        return
    mod = obj.modifiers.new("Dec", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def tag_all_verts(obj, tag_name):
    vg = obj.vertex_groups.get(tag_name) or obj.vertex_groups.new(name=tag_name)
    vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")


# ------------------------------------------------------------------------------ 2. Muzzle & Eye Geometry Constants
# Straight clean jaw-cut plane passing cleanly from lip tip (y=-0.175, z=1.334) back to corner (y=-0.082, z=1.353)
CUT_P0 = V((0.0, -0.175, 1.334))
CUT_P1 = V((0.0, -0.082, 1.353))
CUT_SLOPE = (CUT_P1.z - CUT_P0.z) / (CUT_P1.y - CUT_P0.y)


def lip_plane_z(y):
    return CUT_P0.z + (y - CUT_P0.y) * CUT_SLOPE


# Compact muzzle interior cavity tucked ~4-5mm inside outer fur wall so closed mouth NEVER pokes teeth/gums!
VIXEN_CAV = [
    (-0.162, 0.016, 1.366, 1.329),
    (-0.150, 0.021, 1.368, 1.328),
    (-0.135, 0.025, 1.370, 1.328),
    (-0.120, 0.028, 1.372, 1.328),
    (-0.105, 0.029, 1.373, 1.327),
    (-0.090, 0.030, 1.372, 1.327),
    (-0.074, 0.027, 1.369, 1.326),
]


def interp_curve(table, y):
    if y <= table[0][0]:
        return table[0][1:]
    if y >= table[-1][0]:
        return table[-1][1:]
    for a, b in zip(table, table[1:]):
        if a[0] <= y <= b[0]:
            f = (y - a[0]) / (b[0] - a[0])
            return tuple(a[i] + (b[i] - a[i]) * f for i in range(1, len(a)))
    return table[-1][1:]


# True 3D spherical eyeballs seated cleanly behind Vixen's almond orbital rims
EYE_R_CTR = V((-0.052, -0.0645, 1.4280))
EYE_L_CTR = V((+0.051, -0.0645, 1.4280))
EYE_RAD = 0.026


# ------------------------------------------------------------------------------ 3. Import & Normalize
def import_and_normalize():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=DECODED_GLB)

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    rot = Matrix.Rotation(-math.pi * 0.5, 4, "Z")
    for o in meshes:
        o.matrix_world = rot @ o.matrix_world
    bpy.context.view_layer.update()

    all_pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    min_z = min(p.z for p in all_pts)
    max_z = max(p.z for p in all_pts)
    h = max_z - min_z
    scale = 1.70 / h
    foot_pts = [
        o.matrix_world @ Vector(c)
        for o in meshes
        for c in o.bound_box
        if (o.matrix_world @ Vector(c)).z < min_z + 0.15 * h
    ]
    cx = 0.5 * (min(p.x for p in foot_pts) + max(p.x for p in foot_pts))
    cy = 0.5 * (min(p.y for p in foot_pts) + max(p.y for p in foot_pts))
    norm = Matrix.Translation((-cx * scale, -cy * scale, -min_z * scale)) @ Matrix.Scale(scale, 4)
    for o in meshes:
        o.matrix_world = norm @ o.matrix_world
    bpy.context.view_layer.update()

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.select_all(action="DESELECT")

    for m in bpy.data.materials:
        nm = m.name
        if "26" in nm:
            set_mat_pbr(m, rough=0.28, metal=0.78, spec=0.7)
        elif any(k in nm for k in ("5", "8", "9", "17")):
            set_mat_pbr(m, rough=0.60, metal=0.0, spec=0.45)
        elif any(k in nm for k in ("6", "11", "12")):
            set_mat_pbr(m, rough=0.62, metal=0.05, spec=0.45)
        else:
            set_mat_pbr(m, rough=0.82, metal=0.0, spec=0.35)


# ------------------------------------------------------------------------------ 4. Clean Baked Hair Cast Shadow on Face Texture
def soften_head_hair_shadow(head_obj):
    """Brighten overly sharp cast-shadow pixels from bangs on right forehead/muzzle bridge in UVs."""
    img = None
    for m in head_obj.data.materials:
        if m and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    img = n.image
                    break
        if img:
            break
    if not img:
        return
    w_px, h_px = img.size
    px = list(img.pixels[:])
    uv_layer = head_obj.data.uv_layers.active.data

    # Find UV texels corresponding to the shadowed right-side forehead/bridge (x in [-0.045, +0.012], y < -0.055, z in [1.382, 1.495])
    # Collect average clean slate-gray & muzzle-bridge colors from left symmetrical side (+0.008..+0.035)
    forehead_samples = []
    bridge_samples = []
    for p in head_obj.data.polygons:
        c = p.center
        if c.y < -0.055 and 0.008 < c.x < 0.038:
            uv = sum((uv_layer[li].uv for li in p.loop_indices), mathutils.Vector((0.0, 0.0))) / len(p.loop_indices)
            ix = max(0, min(w_px - 1, int(uv.x * w_px)))
            iy = max(0, min(h_px - 1, int(uv.y * h_px)))
            off = (iy * w_px + ix) * 4
            rgb = (px[off], px[off + 1], px[off + 2])
            lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]
            if 1.455 < c.z < 1.500 and lum > 0.25:
                forehead_samples.append(rgb)
            elif 1.385 < c.z < 1.418 and c.y < -0.115 and lum > 0.35:
                bridge_samples.append(rgb)

    if not forehead_samples or not bridge_samples:
        return
    fh_col = tuple(sum(t[c] for t in forehead_samples) / len(forehead_samples) for c in range(3))
    br_col = tuple(sum(t[c] for t in bridge_samples) / len(bridge_samples) for c in range(3))

    # Lift darkened shadow texels in forehead & upper muzzle bridge polygons smoothly (skip eye circles & brows!)
    touched = set()
    for p in head_obj.data.polygons:
        c = p.center
        if c.y > -0.055 or c.x > 0.018 or c.x < -0.048:
            continue
        is_fh = 1.455 < c.z < 1.505 and c.y < -0.060
        is_br = 1.382 < c.z < 1.425 and c.y < -0.105 and abs(c.x) < 0.026
        if not (is_fh or is_br):
            continue
        tgt = fh_col if is_fh else br_col
        tgt_lum = 0.299 * tgt[0] + 0.587 * tgt[1] + 0.114 * tgt[2]
        # Paint small UV kernel around loop centers
        uvs = [uv_layer[li].uv for li in p.loop_indices]
        us = [int(u.x * w_px) for u in uvs]
        vs = [int(u.y * h_px) for u in uvs]
        for iy in range(max(0, min(vs) - 2), min(h_px, max(vs) + 3)):
            for ix in range(max(0, min(us) - 2), min(w_px, max(us) + 3)):
                idx = iy * w_px + ix
                if idx in touched:
                    continue
                touched.add(idx)
                off = idx * 4
                lum = 0.299 * px[off] + 0.587 * px[off + 1] + 0.114 * px[off + 2]
                if lum < tgt_lum * 0.78:
                    # Gently lift toward target symmetric fur tint (70% blend preserves natural shading gradient!)
                    for k in range(3):
                        px[off + k] = px[off + k] * 0.28 + tgt[k] * 0.72
    img.pixels.foreach_set(px)
    img.pack()


# ------------------------------------------------------------------------------ 5. Hair + Modular Body (Clean Sockets & Clean Bisected Lip Cut)
def build_hair_and_body():
    # Remove Tripo flat eye plates cleanly
    for nm in ("tripo_part_22", "tripo_part_23"):
        o = bpy.data.objects.get(nm)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)

    # Separate hair mesh: _vixen_hair
    hair = bpy.data.objects["tripo_part_0"]
    hair.name = "_vixen_hair"
    hair.data.name = "_vixen_hair"
    # Seal the original fragmented surface, then relax small ridges. A single
    # satin material avoids the old atlas seams between adjacent locks.
    bpy.ops.object.select_all(action="DESELECT")
    hair.select_set(True)
    bpy.context.view_layer.objects.active = hair
    hair.data.remesh_voxel_size = .00155
    bpy.ops.object.voxel_remesh()
    smooth = hair.modifiers.new("Lock polish", "SMOOTH")
    smooth.factor = 0.65
    smooth.iterations = 6
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    decimate_obj(hair, min(1.0, 11000/len(hair.data.polygons)))
    hair.data.validate(clean_customdata=True)
    hair.data.update()
    hair.data.materials.clear()
    hair.data.materials.append(make_mat("_vixen_plum_satin", (.092,.035,.115,1), rough=.65,spec=.28))
    for face in hair.data.polygons:
        face.material_index = 0
        face.use_smooth = True

    # Soften baked cast shadow from hair on forehead/bridge before decimation
    head_part = bpy.data.objects["tripo_part_1"]
    soften_head_hair_shadow(head_part)

    # Selective decimation to keep total GLB cleanly under 90k tris (~73k) while preserving crisp face/hands
    ratios = {
        "tripo_part_1": 0.76,   # head/ears/muzzle (~12.7k)
        "tripo_part_2": 0.30,   # ripped jeans (~8.0k)
        "tripo_part_3": 0.30,   # wolf tail (~4.9k)
        "tripo_part_4": 0.34,   # hoodie (~4.6k)
        "tripo_part_5": 0.32,   # right boot (~3.4k)
        "tripo_part_6": 0.32,   # vest L (~2.4k)
        "tripo_part_7": 0.34,   # sleeve R (~1.8k)
        "tripo_part_8": 0.30,   # boot sole (~0.9k)
        "tripo_part_9": 0.32,   # left boot (~1.9k)
        "tripo_part_10": 0.34,  # sleeve L (~1.7k)
        "tripo_part_11": 0.32,  # vest R (~3.1k)
        "tripo_part_12": 0.34,  # hip belt/pouch (~2.5k)
        "tripo_part_17": 0.32,  # boot cuff (~0.8k)
    }
    part_tags = {
        "tripo_part_1": "_tag_head",
        "tripo_part_26": "_tag_head",
        "tripo_part_27": "_tag_head",
        "tripo_part_3": "_tag_tail",
        "tripo_part_2": "_tag_legs",
        "tripo_part_5": "_tag_legs",
        "tripo_part_8": "_tag_legs",
        "tripo_part_9": "_tag_legs",
        "tripo_part_17": "_tag_legs",
        "tripo_part_7": "_tag_arm_R",
        "tripo_part_13": "_tag_arm_R",
        "tripo_part_14": "_tag_arm_R",
        "tripo_part_18": "_tag_arm_R",
        "tripo_part_20": "_tag_arm_R",
        "tripo_part_25": "_tag_arm_R",
        "tripo_part_10": "_tag_arm_L",
        "tripo_part_15": "_tag_arm_L",
        "tripo_part_16": "_tag_arm_L",
        "tripo_part_19": "_tag_arm_L",
        "tripo_part_21": "_tag_arm_L",
        "tripo_part_24": "_tag_arm_L",
    }

    body_parts = [o for o in bpy.data.objects if o.type == "MESH" and o.name != "_vixen_hair"]
    for o in body_parts:
        if o.name in ratios:
            decimate_obj(o, ratios[o.name])
        tag_all_verts(o, part_tags.get(o.name, "_tag_torso"))

    bpy.ops.object.select_all(action="DESELECT")
    for o in body_parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = head_part
    bpy.ops.object.join()

    body = bpy.context.active_object
    body.name = "_vixen_body"
    body.data.name = "_vixen_body"
    bpy.ops.object.shade_smooth()

    bm = bmesh.new()
    bm.from_mesh(body.data)
    dvert = bm.verts.layers.deform.verify()
    g_head_tag = body.vertex_groups["_tag_head"].index

    # Recess the original eyelid surface without tearing holes in the face.
    # Keep the original UVs so the fur and eyeliner fade into the new lids.
    for v in bm.verts:
        if v[dvert].get(g_head_tag, 0.0) < .5 or v.co.y > -.04:
            continue
        for ctr in (EYE_L_CTR, EYE_R_CTR):
            d = v.co - ctr
            r = math.hypot(d.x / .034, d.z / .026)
            if r < 1 and d.y > -.045:
                t = min(1.0, (1 - r) * 3.2)
                v.co.y += max(0, ctr.y - .006 - v.co.y) * t*t*(3-2*t)

    # Ease small scan ripples around the nose and cheeks before articulation.
    cheek = [v for v in bm.verts if v[dvert].get(g_head_tag,0) > .5 and
             1.329 < v.co.z < 1.50 and v.co.y < -.025 and abs(v.co.x) < .122 and not v.is_boundary]
    for _ in range(2):
        bmesh.ops.smooth_vert(bm, verts=cheek, factor=.30, use_axis_x=True, use_axis_y=True, use_axis_z=True)

    # Closed hoodie lining under the two vest panels. Skin with the torso to
    # cover panel separation when the spine bends or the arms move.
    liner = make_mat("_vixen_hoodie_lining", (.022,.016,.023,1), rough=.92)
    body.data.materials.append(liner)
    rings = []
    for z, rx, ry, cy in [(.786,.086,.060,.014),(.85,.112,.078,.012),
                          (.96,.106,.073,.008),(1.055,.113,.079,.006),
                          (1.145,.107,.057,.021),(1.185,.070,.043,.022),
                          (1.210,.038,.028,.013)]:
        row = []
        for i in range(32):
            a = i*math.tau/32
            v = bm.verts.new((rx*math.cos(a),cy+ry*math.sin(a),z))
            v[dvert][body.vertex_groups["_tag_torso"].index] = 1
            row.append(v)
        rings.append(row)
    panels = [rings[0][::-1], rings[-1]]
    for lo, hi in zip(rings, rings[1:]):
        for i in range(32):
            panels.append([lo[i-1],lo[i],hi[i],hi[i-1]])
    for panel in panels:
        f = bm.faces.new(panel)
        f.material_index = len(body.data.materials)-1
        f.smooth = True

    # B) RAZOR-SMOOTH `bisect_plane` cut + graph-complete `split_edges` (ZERO stretched spikes!)
    bm.faces.ensure_lookup_table()
    bm.edges.ensure_lookup_table()

    plane_no = V((0.0, -(CUT_P1.z - CUT_P0.z), CUT_P1.y - CUT_P0.y)).normalized()

    muzzle_geom = []
    for f in bm.faces:
        if f.verts[0][dvert].get(g_head_tag, 0.0) < 0.5:
            continue
        c = f.calc_center_median()
        if c.y < -0.075 and abs(c.x) < 0.058 and 1.305 < c.z < 1.385:
            muzzle_geom.append(f)
    m_verts = set(v for f in muzzle_geom for v in f.verts)
    m_edges = set(e for f in muzzle_geom for e in f.edges)

    bmesh.ops.bisect_plane(
        bm,
        geom=list(muzzle_geom) + list(m_edges) + list(m_verts),
        dist=0.0002,
        plane_co=CUT_P0,
        plane_no=plane_no,
        use_snap_center=False,
        clear_outer=False,
        clear_inner=False,
    )

    bm.faces.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    jaw_faces = set()
    for f in bm.faces:
        if f.verts[0][dvert].get(g_head_tag, 0.0) < 0.5:
            continue
        c = f.calc_center_median()
        if c.y < -0.078 and abs(c.x) < 0.056 and 1.300 < c.z < 1.380:
            if c.z < lip_plane_z(c.y) - 0.0001:
                jaw_faces.add(f)

    # Split EVERY edge separating `jaw_faces` from upper faces forward of mouth corners (y < -0.078)
    boundary_edges = []
    for e in bm.edges:
        if len(e.link_faces) == 2:
            f0, f1 = e.link_faces
            if (f0 in jaw_faces) != (f1 in jaw_faces):
                mid = (e.verts[0].co + e.verts[1].co) * 0.5
                if mid.y < -0.078:
                    boundary_edges.append(e)
    if boundary_edges:
        bmesh.ops.split_edges(bm, edges=boundary_edges)

    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    g_jaw_split = body.vertex_groups.new(name="_tag_jaw_split").index

    upper_muzzle_verts = set(
        v for f in bm.faces
        if f not in jaw_faces and f.verts[0][dvert].get(g_head_tag, 0.0) > 0.5 and f.calc_center_median().y < -0.075
        for v in f.verts
    )
    jaw_verts = set(v for f in jaw_faces for v in f.verts) - upper_muzzle_verts
    for v in jaw_verts:
        v[dvert][g_jaw_split] = 1.0
        if v.co.y < -0.082 and abs(v.co.z - lip_plane_z(v.co.y)) < 0.003:
            v.co.z += 0.00025
            v.co.x *= 0.997

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    body.data.update()
    return hair, body


# ------------------------------------------------------------------------------ 6. Eyes & Full-Cup Eyelids
def build_eyes_and_eyelids():
    eye_mat = make_eye_texture(512)
    lid_mat = make_mat("_vixen_eyelid_fur", (0.076, 0.057, 0.065, 1.0), rough=0.94, spec=0.14)
    lash_mat = make_mat("_vixen_lash_mat", (0.015, 0.014, 0.018, 1.0), rough=0.45, spec=0.4)

    eyes = []
    for side, ctr, obj_name, vg_name in [
        ("L", EYE_L_CTR, "_vixen_eye_L", "eye.L"),
        ("R", EYE_R_CTR, "_vixen_eye_R", "eye.R"),
    ]:
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.verify()

        bmesh.ops.create_uvsphere(
            bm, u_segments=48, v_segments=32, radius=EYE_RAD,
            matrix=Matrix.Rotation(math.pi * 0.5, 4, "X"),
        )
        for f in bm.faces:
            f.material_index = 0
            f.smooth = True
            for l in f.loops:
                co = l.vert.co
                if co.y <= 0.0:
                    u = (0.534 if side == "L" else 0.466) + (co.x / (EYE_RAD * 2.15))
                    v = 0.499 + (co.z / (EYE_RAD * 2.15))
                else:
                    ang = math.atan2(co.z, co.x)
                    u = 0.5 + 0.48 * math.cos(ang)
                    v = 0.5 + 0.48 * math.sin(ang)
                l[uv_layer].uv = (u, v)

        bmesh.ops.translate(bm, verts=bm.verts, vec=ctr)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

        mesh = bpy.data.meshes.new(obj_name)
        bm.to_mesh(mesh)
        bm.free()

        obj = bpy.data.objects.new(obj_name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(eye_mat)
        vg = obj.vertex_groups.new(name=vg_name)
        vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
        eyes.append(obj)

    # Full-width dark-charcoal orbital eyelids (`_vixen_eyelids`) hugging spherical eyeballs cleanly inside orbital rim
    bm_lids = bmesh.new()
    dvert_l = bm_lids.verts.layers.deform.verify()
    mesh_lids = bpy.data.meshes.new("_vixen_eyelids")
    obj_lids = bpy.data.objects.new("_vixen_eyelids", mesh_lids)
    bpy.context.scene.collection.objects.link(obj_lids)
    obj_lids.data.materials.append(lid_mat)   # 0
    obj_lids.data.materials.append(lash_mat)  # 1

    blink = []
    socket_group = obj_lids.vertex_groups.new(name="head").index
    for side, ctr in (("L", EYE_L_CTR), ("R", EYE_R_CTR)):
        g_up = obj_lids.vertex_groups.new(name=f"eyelid_upper.{side}").index
        g_lo = obj_lids.vertex_groups.new(name=f"eyelid_lower.{side}").index

        # Outer corner tucked under the fur instead of exposing the baked eye.
        # Tapered eyeliner at the outer canthus.
        sign = 1 if side == "L" else -1
        wing = []
        for x,y,z in ((.016,-.023,.006),(.020,-.020,.004),(.024,-.018,.003),(.033,-.015,.008),(.025,-.019,.006)):
            v = bm_lids.verts.new(ctr + V((x*sign,y,z)))
            v[dvert_l][g_up] = 1
            blink.append((v,v.co.copy()+V((0,0,-.002))))
            wing.append(v)
        face = bm_lids.faces.new(wing)
        face.material_index = 1
        # A continuous eyelid-to-cheek loft. The rim follows the lid bones
        # while the outside edge remains attached to the skull during closure.
        for upper, group in ((True,g_up),(False,g_lo)):
            rows = []
            for j,(t,weight) in enumerate(((0,1),(.085,1),(.18,.92),(.31,.72),(.48,.47),(.66,.20),(.84,.06),(1,0),(1.20,0))):
                row = []
                for i in range(49):
                    lon = -math.pi/2 + math.pi*i/48
                    x = math.sin(lon)
                    outer = x * sign
                    arch = math.cos(lon)
                    edge = (.005 if upper else -.0115)*arch + .0035*outer - .0008*arch
                    xx = x*(.024+.020*t)
                    zz = edge*(1-t)+(.027 if upper else -.026)*arch*t + .0035*outer*t
                    depth = math.sqrt(max(.00006,(EYE_RAD+.00115)**2 - xx*xx - zz*zz))
                    # Round over the socket then taper into the facial plane.
                    blend = min(1,max(0,(t-.13)/.65))
                    depth = depth*(1-blend) + (.024-.013*t-.001*outer)*blend
                    depth = max(depth, math.sqrt(max(0,(EYE_RAD+.00075)**2-xx*xx-zz*zz)))
                    if t > .84:
                        depth -= (t-.84)*.063
                    v = bm_lids.verts.new(ctr + V((xx, -depth, zz)))
                    closed_z = zz + ((-.0045*arch + .0035*outer) - edge)*(1-min(1,t))
                    closed_depth = max(depth, math.sqrt(max(0,(EYE_RAD+.0012)**2-xx*xx-closed_z*closed_z)))
                    blink.append((v,ctr+V((xx,-closed_depth,closed_z))))
                    if weight: v[dvert_l][group] = weight
                    if weight < 1: v[dvert_l][socket_group] = 1-weight
                    row.append(v)
                rows.append(row)
            for j,(a,b) in enumerate(zip(rows,rows[1:])):
                for i in range(48):
                    face = bm_lids.faces.new((a[i],a[i+1],b[i+1],b[i]))
                    face.material_index = 1 if j == 0 else 0
                    face.smooth = True

    bmesh.ops.recalc_face_normals(bm_lids, faces=bm_lids.faces)
    bm_lids.verts.index_update()
    pose_coords = [(v.index,co) for v,co in blink]
    bm_lids.to_mesh(mesh_lids)
    bm_lids.free()
    mesh_lids.update()
    obj_lids.shape_key_add(name="Basis", from_mix=False)
    closed = obj_lids.shape_key_add(name="blink", from_mix=False)
    closed.value = 0.0
    for index,co in pose_coords:
        closed.data[index].co = co
    return eyes[0], eyes[1], obj_lids


# ------------------------------------------------------------------------------ 7. Compact Separate Modular Maw & Uvula
def add_tooth(bm, dvert, g_idx, base, outward, forward, up_dir, rx, ry, h, bend_in=0.0, tip=0.14, seg=8, rings=4, cusp=False):
    loops = []
    for k in range(rings + 1):
        t = k / rings
        radial = (1.0 - 0.12 * t) * ((1.0 - t) ** 0.72 + tip * t)
        if k == 0:
            radial *= 0.92
        center = base + up_dir * (h * t) + outward * (-bend_in * (t ** 1.7))
        ring = []
        for s in range(seg):
            ang = 2.0 * math.pi * s / seg
            dx = math.cos(ang) * rx * radial
            dy = math.sin(ang) * ry * radial
            z_off = h * 0.12 * math.cos(ang * 2.0) if (cusp and k == rings) else 0.0
            v = bm.verts.new(center + forward * dx + outward * dy + up_dir * z_off)
            v[dvert][g_idx] = 1.0
            ring.append(v)
        loops.append(ring)
    for a, b in zip(loops, loops[1:]):
        for s in range(seg):
            ns = (s + 1) % seg
            f = bm.faces.new((a[s], a[ns], b[ns], b[s]))
            f.smooth = True
    vt = bm.verts.new(base + up_dir * (h * 1.03) + outward * (-bend_in))
    vt[dvert][g_idx] = 1.0
    for s in range(seg):
        ns = (s + 1) % seg
        f = bm.faces.new((loops[-1][s], loops[-1][ns], vt))
        f.smooth = True


def create_modular_part(name, mat, vg_names):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for vn in vg_names:
        obj.vertex_groups.new(name=vn)
    return obj


def build_modular_maw():
    mat_mouth = make_mat("_vixen_mouth_mat", (0.29, 0.06, 0.08, 1.0), rough=0.30, spec=0.50, coat=0.20)
    mat_gums = make_mat("_vixen_gums_mat", (0.64, 0.18, 0.21, 1.0), rough=0.25, spec=0.55, coat=0.25)
    mat_teeth = make_mat("_vixen_teeth_mat", (0.95, 0.91, 0.82, 1.0), rough=0.14, spec=0.72, coat=0.45)
    mat_tongue = make_mat("_vixen_tongue_mat", (0.76, 0.27, 0.31, 1.0), rough=0.22, spec=0.60, coat=0.30)
    mat_uvula = make_mat("_vixen_uvula_mat", (0.85, 0.34, 0.40, 1.0), rough=0.20, spec=0.60, coat=0.35)

    # 1) _vixen_oral_cavity
    obj_cav = create_modular_part("_vixen_oral_cavity", mat_mouth, ["head", "jaw"])
    g_ch = obj_cav.vertex_groups["head"].index
    g_cj = obj_cav.vertex_groups["jaw"].index
    bm = bmesh.new()
    dv = bm.verts.layers.deform.verify()

    y_samples = [-0.160 + (0.086 * i / 15) for i in range(16)]

    def sheet(g_idx, fn, ys, nu=13):
        grid = []
        for y in ys:
            row = []
            for iu in range(nu):
                u = -1.0 + 2.0 * iu / (nu - 1)
                v = bm.verts.new(fn(u, y))
                v[dv][g_idx] = 1.0
                row.append(v)
            grid.append(row)
        for r0, r1 in zip(grid, grid[1:]):
            for i in range(nu - 1):
                f = bm.faces.new((r0[i], r0[i + 1], r1[i + 1], r1[i]))
                f.smooth = True

    def roof_fn(u, y):
        hw, zt, _ = interp_curve(VIXEN_CAV, y)
        # Flare outer rim slightly at |u|=1 to seal snugly against inside of split upper lip!
        w = hw * 1.18
        x = u * w
        arch = 0.0075 * (1.0 - u * u)
        edge_drop = -0.004 * (u ** 4)
        ruga = 0.0
        if -0.155 < y < -0.095 and abs(u) < 0.72:
            phase = (y + 0.155 + 0.010 * abs(u)) / 0.010
            ruga = -0.0010 * max(0.0, math.cos(2.0 * math.pi * phase)) ** 3 * (1.0 - abs(u))
        dip = -0.007 * max(0.0, (y + 0.090) / 0.016) ** 2
        return V((x, y, zt - 0.003 + arch + edge_drop + ruga + dip))

    sheet(g_ch, roof_fn, y_samples)

    def floor_fn(u, y):
        hw, _, zb = interp_curve(VIXEN_CAV, y)
        w = hw * 1.16
        x = u * w
        bowl = -0.005 * (1.0 - u * u)
        edge_lift = 0.004 * (u ** 4)
        return V((x, y, zb + 0.004 + bowl + edge_lift))

    sheet(g_cj, floor_fn, y_samples)

    throat_grid = []
    for y in (-0.104, -0.090, -0.074):
        hw, zt, zb = interp_curve(VIXEN_CAV, y)
        w = hw * 1.05
        rows_f = []
        for frac in (0.0, 0.25, 0.5, 0.75, 1.0):
            ang = -math.pi * 0.5 + frac * math.pi
            push = 0.010 * math.cos(ang) * max(0.0, (y + 0.104) / 0.030)
            r_u = []
            for iu in range(9):
                u = -1.0 + 2.0 * iu / 8.0
                x = u * w * math.cos(u * math.pi * 0.22)
                z = zt - (zt - zb) * frac - 0.001
                yy = y + push * (1.0 - 0.45 * abs(u))
                v = bm.verts.new(V((x, yy, z)))
                if 1.0 - frac > 0.01:
                    v[dv][g_ch] = 1.0 - frac
                if frac > 0.01:
                    v[dv][g_cj] = frac
                r_u.append(v)
            rows_f.append(r_u)
        throat_grid.append(rows_f)
    back_sl = throat_grid[-1]
    for f0, f1 in zip(back_sl, back_sl[1:]):
        for iu in range(8):
            f = bm.faces.new((f0[iu], f0[iu + 1], f1[iu + 1], f1[iu]))
            f.smooth = True

    for side in (-1.0, 1.0):
        cg = []
        for iy, y in enumerate((-0.112, -0.098, -0.084, -0.074)):
            hw, zt, zb = interp_curve(VIXEN_CAV, y)
            col = []
            for frac in (0.0, 0.35, 0.70, 1.0):
                inward = 0.004 * (1.0 - 0.25 * iy / 3.0) * math.sin(frac * math.pi)
                v = bm.verts.new(V((side * (hw * 1.12 - inward), y, zt - (zt - zb) * frac)))
                if 1.0 - frac > 0.01:
                    v[dv][g_ch] = 1.0 - frac
                if frac > 0.01:
                    v[dv][g_cj] = frac
                col.append(v)
            cg.append(col)
        for r0, r1 in zip(cg, cg[1:]):
            for k in range(3):
                f = bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k]))
                f.smooth = True

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj_cav.data)
    bm.free()

    # 2) Separate _vixen_gums_upper & _vixen_gums_lower tucked neatly inside lips
    def build_gum(name, bone_name, upper):
        og = create_modular_part(name, mat_gums, [bone_name])
        gg = og.vertex_groups[bone_name].index
        bm_g = bmesh.new()
        dv_g = bm_g.verts.layers.deform.verify()
        arc = []
        y0_g, y1_g = (-0.156, -0.090) if upper else (-0.153, -0.092)
        for s in range(14):
            f = s / 13.0
            ang = math.pi * (0.08 + 0.84 * f)
            u_x = -math.cos(ang)
            u_y = math.sin(ang)
            yy = y1_g - (y1_g - y0_g) * u_y
            hw, zt, zb = interp_curve(VIXEN_CAV, yy)
            cx = u_x * hw * (0.76 if upper else 0.70)
            cz = (zt - 0.0065) if upper else (zb + 0.0048)
            out_v = V((u_x, -u_y * 0.7, 0.0)).normalized()
            in_z = V((0.0, 0.0, -1.0 if upper else 1.0))
            ring = []
            for px, pz in ((-0.0026, -0.0012), (0.0, 0.0032), (0.0026, -0.0012), (0.0, -0.0026)):
                v = bm_g.verts.new(V((cx, yy, cz)) + out_v * px + in_z * pz)
                v[dv_g][gg] = 1.0
                ring.append(v)
            arc.append(ring)
        for a, b in zip(arc, arc[1:]):
            for k in range(4):
                nk = (k + 1) % 4
                f = bm_g.faces.new((a[k], a[nk], b[nk], b[k]))
                f.smooth = True
        bmesh.ops.recalc_face_normals(bm_g, faces=bm_g.faces)
        bm_g.to_mesh(og.data)
        bm_g.free()
        return og

    obj_gums_up = build_gum("_vixen_gums_upper", "head", True)
    obj_gums_lo = build_gum("_vixen_gums_lower", "jaw", False)

    # 3) Separate _vixen_teeth_upper & _vixen_teeth_lower (compact heights so ZERO poke when jaw is closed!)
    obj_teeth_up = create_modular_part("_vixen_teeth_upper", mat_teeth, ["head"])
    bm_tu = bmesh.new()
    dv_tu = bm_tu.verts.layers.deform.verify()
    g_tu = obj_teeth_up.vertex_groups["head"].index

    obj_teeth_lo = create_modular_part("_vixen_teeth_lower", mat_teeth, ["jaw"])
    bm_tl = bmesh.new()
    dv_tl = bm_tl.verts.layers.deform.verify()
    g_tl = obj_teeth_lo.vertex_groups["jaw"].index

    for sgn in (-0.0076, -0.0045, -0.0015, 0.0015, 0.0045, 0.0076):
        yy = -0.156 + abs(sgn) * 0.42
        _, zt, _ = interp_curve(VIXEN_CAV, yy)
        out = V((sgn * 16.0, -1.0, 0.0)).normalized()
        fwd = V((1.0, sgn * 16.0, 0.0)).normalized()
        add_tooth(bm_tu, dv_tu, g_tu, V((sgn, yy, zt - 0.0068)), out, fwd, V((0, -0.12, -1)).normalized(), 0.0016, 0.0014, 0.0058, bend_in=0.0004, tip=0.30, seg=8, rings=3)
    for sgn in (-0.0066, -0.0038, -0.0013, 0.0013, 0.0038, 0.0066):
        yy = -0.153 + abs(sgn) * 0.45
        _, _, zb = interp_curve(VIXEN_CAV, yy)
        out = V((sgn * 16.0, -1.0, 0.0)).normalized()
        fwd = V((1.0, sgn * 16.0, 0.0)).normalized()
        add_tooth(bm_tl, dv_tl, g_tl, V((sgn, yy, zb + 0.0048)), out, fwd, V((0, -0.10, 1)).normalized(), 0.0013, 0.0011, 0.0040, bend_in=0.0003, tip=0.30, seg=8, rings=3)

    for side in (-1.0, 1.0):
        yc = -0.146
        hw, zt, _ = interp_curve(VIXEN_CAV, yc)
        add_tooth(
            bm_tu, dv_tu, g_tu,
            V((side * hw * 0.68, yc, zt - 0.0072)),
            V((side * 0.65, -0.75, 0)).normalized(),
            V((side * 0.75, 0.65, 0)).normalized(),
            V((0, -0.08, -1)).normalized(),
            0.0030, 0.0026, 0.0120, bend_in=0.0020, tip=0.06, seg=12, rings=5,
        )
        ylc = -0.148
        hwl, _, zbl = interp_curve(VIXEN_CAV, ylc)
        add_tooth(
            bm_tl, dv_tl, g_tl,
            V((side * hwl * 0.56, ylc, zbl + 0.0052)),
            V((side * 0.55, -0.82, 0)).normalized(),
            V((side * 0.82, 0.55, 0)).normalized(),
            V((0, -0.08, 1)).normalized(),
            0.0023, 0.0020, 0.0085, bend_in=0.0015, tip=0.07, seg=10, rings=4,
        )
        for yy, rx, ry, hh, cusp in [
            (-0.136, 0.0026, 0.0018, 0.0052, False),
            (-0.124, 0.0031, 0.0020, 0.0062, False),
            (-0.111, 0.0041, 0.0023, 0.0074, True),
            (-0.097, 0.0036, 0.0024, 0.0048, False),
        ]:
            hwc, ztc, zbc = interp_curve(VIXEN_CAV, yy)
            add_tooth(bm_tu, dv_tu, g_tu, V((side * hwc * 0.72, yy, ztc - 0.0060)), V((side, 0, 0)), V((0, 1, 0)), V((0, 0, -1)), rx, ry, hh, bend_in=0.0004, tip=0.14, seg=8, rings=4, cusp=cusp)
            add_tooth(bm_tl, dv_tl, g_tl, V((side * hwc * 0.60, yy + 0.002, zbc + 0.0050)), V((side, 0, 0)), V((0, 1, 0)), V((0, 0, 1)), rx * 0.88, ry * 0.86, hh * 0.84, bend_in=0.0004, tip=0.14, seg=8, rings=4, cusp=cusp)

    for bm_t, ot in ((bm_tu, obj_teeth_up), (bm_tl, obj_teeth_lo)):
        bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
        bm_t.to_mesh(ot.data)
        bm_t.free()

    # 4) _vixen_tongue (weighted across tongue_01 -> tongue_02 -> tongue_03 under jaw)
    obj_tongue = create_modular_part("_vixen_tongue", mat_tongue, ["tongue_01", "tongue_02", "tongue_03"])
    g_t1 = obj_tongue.vertex_groups["tongue_01"].index
    g_t2 = obj_tongue.vertex_groups["tongue_02"].index
    g_t3 = obj_tongue.vertex_groups["tongue_03"].index
    bm_tg = bmesh.new()
    dv_tg = bm_tg.verts.layers.deform.verify()

    t_ys = [-0.149 + (0.075 * i / 16) for i in range(17)]
    t_rings = []
    for iy, y in enumerate(t_ys):
        tn = iy / 16.0
        hw, _, zb = interp_curve(VIXEN_CAV, y)
        wt = hw * (0.28 + 0.34 * math.sin(min(1.0, tn * 1.15) * math.pi * 0.75)) * (0.55 + 0.45 * min(1.0, tn * 4.5))
        th = 0.0034 + 0.0032 * math.sin(tn * math.pi * 0.85)
        zc = zb + 0.0068 + 0.0026 * math.sin(tn * math.pi * 0.7)
        ring = []
        for s in range(14):
            ang = 2.0 * math.pi * s / 14
            sin_a = math.sin(ang)
            sulcus = -0.0014 * (1.0 - abs(math.cos(ang)) ** 1.4) if sin_a > 0 else 0.0
            v = bm_tg.verts.new(V((math.cos(ang) * wt, y, zc + sin_a * th * (0.85 if sin_a < 0 else 1.0) + sulcus)))
            w3 = max(0.0, 1.0 - tn * 2.2)
            w1 = max(0.0, (tn - 0.5) * 2.2)
            w2 = max(0.0, 1.0 - w1 - w3)
            s_w = w1 + w2 + w3
            if w1 > 1e-4: v[dv_tg][g_t1] = w1 / s_w
            if w2 > 1e-4: v[dv_tg][g_t2] = w2 / s_w
            if w3 > 1e-4: v[dv_tg][g_t3] = w3 / s_w
            ring.append(v)
        t_rings.append(ring)

    for a, b in zip(t_rings, t_rings[1:]):
        for s in range(14):
            ns = (s + 1) % 14
            f = bm_tg.faces.new((a[s], a[ns], b[ns], b[s]))
            f.smooth = True
    tip_pt = bm_tg.verts.new(V((0.0, -0.153, interp_curve(VIXEN_CAV, -0.153)[2] + 0.0068)))
    tip_pt[dv_tg][g_t3] = 1.0
    for s in range(14):
        ns = (s + 1) % 14
        f = bm_tg.faces.new((t_rings[0][ns], t_rings[0][s], tip_pt))
        f.smooth = True
    root_pt = bm_tg.verts.new(V((0.0, -0.072, interp_curve(VIXEN_CAV, -0.072)[2] + 0.007)))
    root_pt[dv_tg][g_t1] = 1.0
    for s in range(14):
        ns = (s + 1) % 14
        f = bm_tg.faces.new((t_rings[-1][s], t_rings[-1][ns], root_pt))
        f.smooth = True
    bmesh.ops.recalc_face_normals(bm_tg, faces=bm_tg.faces)
    bm_tg.to_mesh(obj_tongue.data)
    bm_tg.free()

    # 5) _vixen_uvula (soft-palate pendant rigged to physics bone chain `uvula_01` -> `uvula_02`)
    UVULA_BASE = V((0.0, -0.082, 1.3630))
    UVULA_LEN = 0.0155
    UVULA_RAD = 0.0040
    obj_uvula = create_modular_part("_vixen_uvula", mat_uvula, ["uvula_01", "uvula_02"])
    g_u1 = obj_uvula.vertex_groups["uvula_01"].index
    g_u2 = obj_uvula.vertex_groups["uvula_02"].index
    bm_uv = bmesh.new()
    dv_uv = bm_uv.verts.layers.deform.verify()

    uv_rings = []
    steps = 12
    for i in range(steps):
        t = i / float(steps)
        if t < 0.25:
            r = UVULA_RAD * (1.28 - 0.50 * (t / 0.25))
        elif t < 0.80:
            u = (t - 0.25) / 0.55
            r = UVULA_RAD * (0.78 + 0.26 * math.sin(u * math.pi * 0.85))
        else:
            u = (t - 0.80) / 0.20
            r = UVULA_RAD * 0.90 * math.cos(u * math.pi * 0.48)
        z_cur = UVULA_BASE.z - t * UVULA_LEN
        y_cur = UVULA_BASE.y + 0.0018 * math.sin(t * math.pi * 0.8)
        ring = []
        for s in range(16):
            ang = 2.0 * math.pi * s / 16
            v = bm_uv.verts.new(V((math.cos(ang) * r, y_cur + math.sin(ang) * r * 0.85, z_cur)))
            w2 = max(0.0, min(1.0, (t - 0.15) / 0.65))
            v[dv_uv][g_u1] = 1.0 - w2
            v[dv_uv][g_u2] = w2
            ring.append(v)
        uv_rings.append(ring)
    for a, b in zip(uv_rings, uv_rings[1:]):
        for s in range(16):
            ns = (s + 1) % 16
            f = bm_uv.faces.new((a[s], a[ns], b[ns], b[s]))
            f.smooth = True
    uv_tip = bm_uv.verts.new(UVULA_BASE + V((0.0, 0.0012, -UVULA_LEN)))
    uv_tip[dv_uv][g_u2] = 1.0
    for s in range(16):
        ns = (s + 1) % 16
        f = bm_uv.faces.new((uv_rings[-1][s], uv_rings[-1][ns], uv_tip))
        f.smooth = True
    uv_root = bm_uv.verts.new(UVULA_BASE)
    uv_root[dv_uv][g_u1] = 1.0
    for s in range(16):
        ns = (s + 1) % 16
        f = bm_uv.faces.new((uv_rings[0][ns], uv_rings[0][s], uv_root))
        f.smooth = True

    bmesh.ops.recalc_face_normals(bm_uv, faces=bm_uv.faces)
    bm_uv.to_mesh(obj_uvula.data)
    bm_uv.free()

    return obj_cav, obj_gums_up, obj_gums_lo, obj_teeth_up, obj_teeth_lo, obj_tongue, obj_uvula


# ------------------------------------------------------------------------------ 8. Rigging (`VixenRig`)
def build_rig_and_weights(hair, body, eye_l, eye_r, eyelids, maw_objs):
    arm_data = bpy.data.armatures.new("VixenRig")
    rig = bpy.data.objects.new("VixenRig", arm_data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connect=False, roll=0.0):
        b = eb.new(name)
        b.head = V(head)
        b.tail = V(tail)
        b.roll = roll
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    add_bone("root", (0, 0, 0.0), (0, 0, 0.20))
    add_bone("hips", (0, 0.015, 0.78), (0, 0.015, 0.91), "root")
    add_bone("spine", (0, 0.015, 0.91), (0, 0.012, 1.05), "hips", True)
    add_bone("chest", (0, 0.012, 1.05), (0, 0.005, 1.24), "spine", True)
    add_bone("neck", (0, 0.005, 1.24), (0, -0.005, 1.33), "chest", True)
    add_bone("head", (0, -0.005, 1.33), (0, -0.005, 1.54), "neck", True)

    add_bone("jaw", (0, -0.068, 1.355), (0, -0.175, 1.326), "head")
    add_bone("eye.L", EYE_L_CTR, EYE_L_CTR + V((0, -0.028, 0)), "head")
    add_bone("eye.R", EYE_R_CTR, EYE_R_CTR + V((0, -0.028, 0)), "head")
    add_bone("eyelid_upper.L", EYE_L_CTR, EYE_L_CTR + V((0, -0.024, 0.009)), "head")
    add_bone("eyelid_upper.R", EYE_R_CTR, EYE_R_CTR + V((0, -0.024, 0.009)), "head")
    add_bone("eyelid_lower.L", EYE_L_CTR, EYE_L_CTR + V((0, -0.024, -0.009)), "head")
    add_bone("eyelid_lower.R", EYE_R_CTR, EYE_R_CTR + V((0, -0.024, -0.009)), "head")
    add_bone("ear.L", (0.092, 0.015, 1.515), (0.125, 0.025, 1.695), "head")
    add_bone("ear.R", (-0.092, 0.015, 1.515), (-0.125, 0.025, 1.695), "head")

    add_bone("hair_bang_01", (-0.045, -0.035, 1.54), (-0.135, -0.085, 1.40), "head")
    add_bone("hair_bang_02", (-0.135, -0.085, 1.40), (-0.180, -0.105, 1.24), "hair_bang_01", True)

    add_bone("tongue_01", (0, -0.074, 1.333), (0, -0.102, 1.333), "jaw")
    add_bone("tongue_02", (0, -0.102, 1.333), (0, -0.128, 1.332), "tongue_01", True)
    add_bone("tongue_03", (0, -0.128, 1.332), (0, -0.153, 1.332), "tongue_02", True)

    add_bone("uvula_01", (0, -0.082, 1.3630), (0, -0.081, 1.3555), "head")
    add_bone("uvula_02", (0, -0.081, 1.3555), (0, -0.081, 1.3475), "uvula_01", True)

    for s, sx in (("L", 1.0), ("R", -1.0)):
        add_bone(f"shoulder.{s}", (sx * 0.035, 0.012, 1.18), (sx * 0.125, 0.024, 1.13), "chest")
        add_bone(f"upper_arm.{s}", (sx * 0.125, 0.024, 1.13), (sx * 0.255, 0.038, 0.96), f"shoulder.{s}", True)
        add_bone(f"forearm.{s}", (sx * 0.255, 0.038, 0.96), (sx * 0.382, 0.002, 0.775), f"upper_arm.{s}", True)
        add_bone(f"hand.{s}", (sx * 0.382, 0.002, 0.775), (sx * 0.422, -0.004, 0.675), f"forearm.{s}", True)

    for s, sx in (("L", 1.0), ("R", -1.0)):
        add_bone(f"thigh.{s}", (sx * 0.084, 0.018, 0.785), (sx * 0.095, 0.028, 0.45), "hips")
        add_bone(f"shin.{s}", (sx * 0.095, 0.028, 0.45), (sx * 0.115, 0.028, 0.105), f"thigh.{s}", True)
        add_bone(f"foot.{s}", (sx * 0.115, 0.028, 0.105), (sx * 0.124, -0.095, 0.02), f"shin.{s}", True)

    tail_pts = [
        (0.0, 0.085, 0.775),
        (0.0, 0.140, 0.635),
        (0.0, 0.220, 0.560),
        (0.0, 0.310, 0.490),
        (0.0, 0.410, 0.380),
        (0.0, 0.505, 0.355),
        (0.0, 0.595, 0.382),
    ]
    parent_t = "hips"
    for i in range(6):
        add_bone(f"tail_{i+1:02d}", tail_pts[i], tail_pts[i + 1], parent_t, connect=(i > 0))
        parent_t = f"tail_{i+1:02d}"

    bpy.ops.object.mode_set(mode="POSE")
    for bname in ("uvula_01", "uvula_02"):
        rig.pose.bones[bname]["physics_bone"] = True
        rig.pose.bones[bname]["physics_stiffness"] = 0.35
        rig.pose.bones[bname]["physics_damping"] = 0.12
        arm_data.bones[bname]["physics_bone"] = True
        arm_data.bones[bname]["physics_stiffness"] = 0.35
        arm_data.bones[bname]["physics_damping"] = 0.12

    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
    bpy.ops.object.mode_set(mode="OBJECT")

    all_parts = [hair, body, eye_l, eye_r, eyelids] + list(maw_objs)
    for obj in all_parts:
        obj.parent = rig
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    for bn in ("head", "hair_bang_01", "hair_bang_02"):
        if bn not in hair.vertex_groups:
            hair.vertex_groups.new(name=bn)
    for v in hair.data.vertices:
        hang = max(0.0, min(1.0, (-0.065 - v.co.x) / 0.08)) * max(0.0, min(1.0, (1.48 - v.co.z) / 0.12))
        tip_w = max(0.0, min(1.0, (1.39 - v.co.z) / 0.13))
        w2 = hang * tip_w * 0.90
        w1 = hang * (1.0 - tip_w) * 0.85
        wh = max(0.05, 1.0 - w1 - w2)
        tot = wh + w1 + w2
        hair.vertex_groups["head"].add([v.index], wh / tot, "REPLACE")
        if w1 > 1e-3:
            hair.vertex_groups["hair_bang_01"].add([v.index], w1 / tot, "REPLACE")
        if w2 > 1e-3:
            hair.vertex_groups["hair_bang_02"].add([v.index], w2 / tot, "REPLACE")

    b_map = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm_data.bones}

    def pt_seg_dist(p, a, b):
        ab = b - a
        l2 = ab.length_squared
        if l2 < 1e-9:
            return (p - a).length, 0.0
        t = max(0.0, min(1.0, (p - a).dot(ab) / l2))
        return (p - (a + ab * t)).length, t

    deform_bones = [
        b.name
        for b in arm_data.bones
        if b.name
        not in (
            "root", "eye.L", "eye.R",
            "eyelid_upper.L", "eyelid_upper.R", "eyelid_lower.L", "eyelid_lower.R",
            "hair_bang_01", "hair_bang_02",
            "tongue_01", "tongue_02", "tongue_03",
            "uvula_01", "uvula_02",
        )
    ]
    for bn in deform_bones:
        if bn not in body.vertex_groups:
            body.vertex_groups.new(name=bn)

    tags = {t: body.vertex_groups[t].index for t in ("_tag_head", "_tag_tail", "_tag_legs", "_tag_arm_L", "_tag_arm_R", "_tag_torso", "_tag_jaw_split") if t in body.vertex_groups}

    for v in body.data.vertices:
        vg_dict = {g.group: g.weight for g in v.groups}
        co = v.co
        weights = {}

        if vg_dict.get(tags.get("_tag_tail", -1), 0.0) > 0.5:
            for i in range(1, 7):
                bn = f"tail_{i:02d}"
                d, _ = pt_seg_dist(co, *b_map[bn])
                weights[bn] = math.exp(-(d * d) / (2 * 0.065 * 0.065))
            if co.y < 0.105 and co.z > 0.72:
                weights["hips"] = 0.25 * (0.105 - co.y) / 0.04

        elif vg_dict.get(tags.get("_tag_head", -1), 0.0) > 0.5:
            if vg_dict.get(tags.get("_tag_jaw_split", -1), 0.0) > 0.5:
                weights["jaw"] = 1.0
            elif co.y < -0.056 and abs(co.x) < 0.060 and 1.300 < co.z < 1.356:
                lz = lip_plane_z(co.y)
                if co.z < lz + 0.002:
                    w_j = max(0.0, min(1.0, (-0.056 - co.y) / 0.025)) * max(0.0, min(1.0, (lz + 0.002 - co.z) / 0.010))
                    weights["jaw"] = w_j
                    weights["head"] = 1.0 - w_j
                else:
                    weights["head"] = 1.0
            elif co.z > 1.525 and abs(co.x) > 0.075:
                ebone = "ear.L" if co.x > 0 else "ear.R"
                w_e = max(0.0, min(1.0, (co.z - 1.525) / 0.06))
                weights[ebone] = w_e
                weights["head"] = 1.0 - w_e
            elif co.z < 1.315:
                wn = max(0.0, min(1.0, (1.315 - co.z) / 0.06))
                weights["neck"] = wn
                weights["head"] = 1.0 - wn
            else:
                weights["head"] = 1.0

        elif vg_dict.get(tags.get("_tag_legs", -1), 0.0) > 0.5:
            side = "L" if co.x >= 0 else "R"
            for bn in ["hips", f"thigh.{side}", f"shin.{side}", f"foot.{side}"]:
                d, _ = pt_seg_dist(co, *b_map[bn])
                sig = 0.055 if "hips" not in bn else 0.075
                weights[bn] = math.exp(-(d * d) / (2 * sig * sig))

        elif vg_dict.get(tags.get("_tag_arm_L", -1), 0.0) > 0.5 or vg_dict.get(tags.get("_tag_arm_R", -1), 0.0) > 0.5:
            side = "L" if vg_dict.get(tags.get("_tag_arm_L", -1), 0.0) > 0.5 else "R"
            for bn in ["chest", f"shoulder.{side}", f"upper_arm.{side}", f"forearm.{side}", f"hand.{side}"]:
                d, _ = pt_seg_dist(co, *b_map[bn])
                sig = 0.045 if ("hand" in bn or "forearm" in bn) else 0.065
                weights[bn] = math.exp(-(d * d) / (2 * sig * sig))
            # Blend across the wrist only. Fingers move with the palm.
            palm = max(0.0, min(1.0, (0.78 - co.z) / 0.045))
            if palm > 0:
                total = sum(weights.values())
                for bn in weights:
                    weights[bn] *= 1 - palm
                weights[f"hand.{side}"] += palm * total

        else:
            for bn in ["hips", "spine", "chest", "neck", "shoulder.L", "shoulder.R", "upper_arm.L", "upper_arm.R", "thigh.L", "thigh.R"]:
                d, _ = pt_seg_dist(co, *b_map[bn])
                sig = 0.078 if bn in ("hips", "spine", "chest") else 0.060
                weights[bn] = math.exp(-(d * d) / (2 * sig * sig))

        # Clamp strictly to top 4 weights before normalize (prevents glTF >4 joints warning)
        sorted_w = sorted(((bn, w) for bn, w in weights.items() if w > 1e-4), key=lambda x: x[1], reverse=True)[:4]
        tot = sum(w for _, w in sorted_w)
        if tot < 1e-8:
            sorted_w = [("hips", 1.0)]
            tot = 1.0
        for bn, w in sorted_w:
            if w / tot > 0.005:
                body.vertex_groups[bn].add([v.index], w / tot, "REPLACE")

    for tname in list(tags.keys()):
        body.vertex_groups.remove(body.vertex_groups[tname])

    body.shape_key_add(name="Basis", from_mix=False)
    sk_breath = body.shape_key_add(name="breathe", from_mix=False)
    sk_breath.value = 0.0
    for i, v in enumerate(body.data.vertices):
        co = v.co
        if 0.88 < co.z < 1.22 and co.y < 0.05:
            wz = math.sin(max(0.0, min(1.0, (co.z - 0.88) / 0.34)) * math.pi)
            wy = max(0.0, min(1.0, (-co.y + 0.04) / 0.14))
            wx = math.exp(-(co.x * co.x) / (2 * 0.10 * 0.10))
            gain = wz * wy * wx
            sk_breath.data[i].co = co + V((co.x * 0.025 * gain, -0.011 * gain, 0.004 * gain))
        else:
            sk_breath.data[i].co = co

    return rig


# ------------------------------------------------------------------------------ 9. Actions & Previews
def bake_actions(rig):
    P = rig.pose.bones
    B = rig.data.bones

    def upd():
        bpy.context.view_layer.update()

    def reset():
        for pb in P:
            pb.matrix_basis = Matrix.Identity(4)
        upd()

    def rot(bn, axis, deg):
        pb = P[bn]
        q = Quaternion(V(axis).normalized(), math.radians(deg))
        pb.rotation_quaternion = pb.rotation_quaternion @ q
        upd()

    def chain(bnames, targets):
        for bn, tgt in zip(bnames, targets):
            pb = P[bn]
            cur_dir = (pb.tail - pb.head).normalized()
            want_dir = (V(tgt) - pb.head).normalized()
            if cur_dir.length > 1e-6 and want_dir.length > 1e-6:
                dq = cur_dir.rotation_difference(want_dir)
                R_world = dq.to_matrix().to_4x4()
                pb.matrix = Matrix.Translation(pb.head) @ R_world @ Matrix.Translation(-pb.head) @ pb.matrix
                upd()

    def root_xf(mat4):
        P["root"].matrix = mat4 @ B["root"].matrix_local
        upd()

    def pose_alley():
        reset()
        root_xf(M.Translation((0, 0, -0.34)))
        rot("hips", (0, 0, 1), -6)
        rot("hips", (0, 1, 0), 2)
        rot("spine", (1, 0, 0), 3)
        rot("spine", (0, 0, 1), 5)
        rot("chest", (0, 0, 1), 3)
        rot("neck", (1, 0, 0), -4)
        rot("head", (1, 0, 0), 3)
        rot("head", (0, 0, 1), 6)
        rot("head", (0, 1, 0), -4)
        for s, sx in (("L", 1), ("R", -1)):
            hip = P[f"thigh.{s}"].head.copy()
            knee = hip + V((sx * .068, -.32, .045 if sx > 0 else .015))
            ankle = knee + V((sx * .025, -.12 if sx > 0 else .035, -.33))
            chain([f"thigh.{s}", f"shin.{s}", f"foot.{s}"],
                  [knee, ankle, ankle + V((sx * .04, -.12, -.065))])
            chain([f"upper_arm.{s}", f"forearm.{s}", f"hand.{s}"],
                  [V((sx * .205, -.075, .60)), knee + V((0, .035, .10)),
                   knee + V((-sx * .045, -.09, .072))])
        for i, d in enumerate((5, 7, 6, 4, 2, 1)):
            rot(f"tail_{i+1:02d}", (0, 0, 1), d)

    def pose_bar():
        reset()
        root_xf(M.Translation((0, 0, -0.34)))
        rot("hips", (0, 0, 1), 4)
        for s, sx in (("L", 1.0), ("R", -1.0)):
            hp = P[f"thigh.{s}"].head.copy()
            knee = hp + V((sx * 0.03, -0.33, 0.03))
            ank = knee + V((sx * 0.01, -0.06, -0.33))
            chain([f"thigh.{s}", f"shin.{s}", f"foot.{s}"], [knee, ank, ank + V((sx * 0.01, -0.12, -0.06))])
        rot("spine", (1, 0, 0), 10)
        rot("chest", (1, 0, 0), 6)
        rot("neck", (1, 0, 0), -3)
        rot("head", (1, 0, 0), 10)
        rot("head", (0, 0, 1), -5)
        for side, sx in (("L", 1), ("R", -1)):
            chain([f"upper_arm.{side}", f"forearm.{side}", f"hand.{side}"],
                  [V((sx*.18, -.144, .636)), V((sx*.071, -.314, .742)), V((sx*.044, -.388, .815))])
        for i, d in enumerate((-4, -6, -6, -4, 3, 5)):
            rot(f"tail_{i+1:02d}", (0, 0, 1), d)

    def pose_nap():
        reset()
        Rm = M(((0, -1, 0), (0, 0, 1), (-1, 0, 0)))
        root_xf(M.Translation((0.02, -0.47, 0.67)) @ Rm.to_4x4())
        rot("spine", (1, 0, 0), 10)
        rot("chest", (1, 0, 0), 8)
        rot("neck", (1, 0, 0), 5)
        rot("head", (1, 0, 0), 6)
        rot("head", (0, 0, 1), -7)
        # The viewer blends the continuous blink morph for the nap.
        k_l = V((0.22, 0.09, 0.55)); a_l = V((0.06, -0.21, 0.56))
        chain(["thigh.L", "shin.L", "foot.L"], [k_l, a_l, a_l + V((0.09, -0.09, 0.0))])
        k_r = V((0.34, 0.24, 0.66)); a_r = V((0.20, -0.06, 0.61))
        chain(["thigh.R", "shin.R", "foot.R"], [k_r, a_r, a_r + V((0.10, -0.07, -0.02))])
        e_l = V((0.22, 0.62, 0.54)); h_l = V((0.40, 0.68, 0.54))
        chain(["upper_arm.L", "forearm.L", "hand.L"], [e_l, h_l, h_l + V((0.08, 0.03, 0.0))])
        e_r = V((0.10, 0.49, 0.74)); h_r = V((0.26, 0.41, 0.60))
        chain(["upper_arm.R", "forearm.R", "hand.R"], [e_r, h_r, h_r + V((0.05, -0.06, -0.05))])
        tp = [V((-0.09, 0.27, 0.65)), V((-0.14, 0.15, 0.58)), V((-0.10, 0.01, 0.55)), V((0.02, -0.11, 0.54)), V((0.16, -0.17, 0.55)), V((0.29, -0.15, 0.56))]
        chain([f"tail_{i:02d}" for i in range(1, 7)], tp)

    def pose_clinic():
        reset()
        Rm = M(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
        root_xf(M.Translation((0.0, -0.56, 0.91)) @ Rm.to_4x4())
        rot("spine", (1, 0, 0), 1)
        rot("chest", (1, 0, 0), -2)
        rot("neck", (1, 0, 0), -3)
        rot("head", (1, 0, 0), 3)
        k_l = V((0.105, -0.16, 0.805)); a_l = V((0.115, -0.51, 0.79))
        chain(["thigh.L", "shin.L", "foot.L"], [k_l, a_l, a_l + V((0.02, -0.12, 0.05))])
        k_r = V((-0.105, -0.16, 0.805)); a_r = V((-0.115, -0.51, 0.79))
        chain(["thigh.R", "shin.R", "foot.R"], [k_r, a_r, a_r + V((-0.02, -0.12, 0.05))])
        e_l = V((0.26, 0.34, 0.78)); h_l = V((0.26, 0.08, 0.77))
        chain(["upper_arm.L", "forearm.L", "hand.L"], [e_l, h_l, h_l + V((-0.01, -0.09, -0.005))])
        e_r = V((-0.26, 0.34, 0.78)); h_r = V((-0.26, 0.08, 0.77))
        chain(["upper_arm.R", "forearm.R", "hand.R"], [e_r, h_r, h_r + V((0.01, -0.09, -0.005))])
        tp = [V((0.05, 0.12, 0.73)), V((0.16, -0.04, 0.73)), V((0.29, -0.18, 0.735)), V((0.40, -0.32, 0.695)), V((0.46, -0.46, 0.625)), V((0.45, -0.59, 0.56))]
        chain([f"tail_{i:02d}" for i in range(1, 7)], tp)

    def pose_mouth_open():
        reset()
        rot("jaw", (1, 0, 0), 42)
        rot("tongue_01", (1, 0, 0), -5)
        rot("tongue_02", (1, 0, 0), -6)

    rig.animation_data_create()
    for aname, pfn in [
        ("pose_alley", pose_alley),
        ("pose_bar", pose_bar),
        ("pose_nap", pose_nap),
        ("pose_clinic", pose_clinic),
        ("mouth_open", pose_mouth_open),
    ]:
        act = bpy.data.actions.new(aname)
        act.use_fake_user = True
        rig.animation_data.action = act
        bpy.context.scene.frame_set(0)
        pfn()
        if aname == "pose_bar":
            print("Glass grip lip", P["head"].matrix @ B["head"].matrix_local.inverted() @ CUT_P0)
            for side in ("L", "R"):
                hand = P[f"hand.{side}"]
                print("Glass grip", side, hand.head, hand.tail, "mouth", P["jaw"].tail)
        for pb in P:
            pb.keyframe_insert(data_path="location", frame=0)
            pb.keyframe_insert(data_path="rotation_quaternion", frame=0)

    act_chew = bpy.data.actions.new("chew")
    act_chew.use_fake_user = True
    rig.animation_data.action = act_chew
    bpy.context.scene.frame_set(0)
    reset()
    for fr, ang in [(0, 0.0), (6, 8.0), (12, 1.0), (18, 11.0), (24, 0.0)]:
        bpy.context.scene.frame_set(fr)
        reset()
        rot("jaw", (1, 0, 0), ang)
        rot("tongue_02", (1, 0, 0), -ang * 0.15)
        P["jaw"].keyframe_insert(data_path="rotation_quaternion", frame=fr)
        P["tongue_02"].keyframe_insert(data_path="rotation_quaternion", frame=fr)

    rig.animation_data.action = None
    reset()


def render_previews(rig, hair, body, eye_l, eye_r, eyelids, maw_objs):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.world = bpy.data.worlds.new("QAWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.32, 0.34, 0.38, 1.0)
        bg.inputs[1].default_value = 0.85

    bpy.ops.object.light_add(type="SUN", location=(2.0, -3.5, 4.0))
    bpy.context.active_object.data.energy = 3.0
    bpy.ops.object.light_add(type="AREA", location=(-1.5, -2.0, 1.6))
    bpy.context.active_object.data.energy = 60.0
    bpy.ops.object.light_add(type="AREA", location=(0.0, -0.45, 1.32))
    bpy.context.active_object.data.energy = 4.0

    cam_data = bpy.data.cameras.new("QACam")
    cam = bpy.data.objects.new("QACam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    def aim(pos, target, lens=50.0):
        cam.data.lens = lens
        d = V(target) - V(pos)
        cam.location = pos
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    def apply_act(name):
        rig.animation_data.action = bpy.data.actions[name]
        scene.frame_set(0)
        bpy.context.view_layer.update()

    def clear_act():
        rig.animation_data.action = None
        for pb in rig.pose.bones:
            pb.matrix_basis = Matrix.Identity(4)
        bpy.context.view_layer.update()

    clear_act()
    aim((0.0, -2.9, 0.90), (0.0, 0.0, 0.88), lens=55.0)
    scene.render.filepath = rf"{PREVIEW_DIR}\apose_front.png"
    bpy.ops.render.render(write_still=True)

    aim((0.18, -0.58, 1.44), (0.0, -0.05, 1.43), lens=65.0)
    scene.render.filepath = rf"{PREVIEW_DIR}\face_eyes_closeup.png"
    bpy.ops.render.render(write_still=True)

    apply_act("mouth_open")
    aim((0.12, -0.48, 1.35), (0.0, -0.10, 1.345), lens=70.0)
    scene.render.filepath = rf"{PREVIEW_DIR}\maw_open_closeup.png"
    bpy.ops.render.render(write_still=True)

    clear_act()
    offsets = {
        hair: V((-0.26, 0.0, 0.14)),
        eye_l: V((0.14, -0.14, 0.04)),
        eye_r: V((-0.14, -0.14, 0.04)),
        eyelids: V((0.0, -0.24, 0.08)),
        maw_objs[0]: V((0.0, -0.26, 0.0)),
        maw_objs[1]: V((0.18, -0.22, -0.02)),
        maw_objs[2]: V((-0.18, -0.22, -0.06)),
        maw_objs[3]: V((0.18, -0.32, -0.02)),
        maw_objs[4]: V((-0.18, -0.32, -0.06)),
        maw_objs[5]: V((0.0, -0.34, -0.09)),
        maw_objs[6]: V((0.0, -0.16, -0.12)),
    }
    for o, dv in offsets.items():
        o.location += dv
    aim((0.35, -0.78, 1.42), (0.0, -0.12, 1.40), lens=50.0)
    scene.render.filepath = rf"{PREVIEW_DIR}\parts_exploded.png"
    bpy.ops.render.render(write_still=True)
    for o in offsets:
        o.location = V((0, 0, 0))

    # Full clinic pose framed cleanly from side-above
    apply_act("pose_clinic")
    aim((1.45, 0.15, 2.25), (0.0, 0.15, 0.72), lens=40.0)
    scene.render.filepath = rf"{PREVIEW_DIR}\pose_clinic.png"
    bpy.ops.render.render(write_still=True)

    apply_act("pose_bar")
    aim((1.4, -2.2, 1.05), (0.0, -0.05, 0.65), lens=50.0)
    scene.render.filepath = rf"{PREVIEW_DIR}\pose_bar.png"
    bpy.ops.render.render(write_still=True)

    clear_act()
    for o in list(bpy.data.objects):
        if o.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(o, do_unlink=True)


def main():
    import_and_normalize()
    hair, body = build_hair_and_body()
    eye_l, eye_r, eyelids = build_eyes_and_eyelids()
    maw_objs = build_modular_maw()
    rig = build_rig_and_weights(hair, body, eye_l, eye_r, eyelids, maw_objs)
    bake_actions(rig)
    for item in (body,eyelids):
        for key in item.data.shape_keys.key_blocks[1:]:
            key.value = 0.0
    bpy.context.view_layer.update()

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    for ch in rig.children:
        ch.select_set(True)
    bpy.context.view_layer.objects.active = rig

    bpy.ops.export_scene.gltf(
        filepath=EXPORT_RAW,
        use_selection=True,
        export_format="GLB",
        export_apply=False,
        export_animations=True,
        export_skins=True,
        export_morph=True,
        export_extras=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )

    total_tris = sum(sum(len(p.vertices) - 2 for p in ch.data.polygons) for ch in rig.children)
    print(f"Exported {EXPORT_RAW}: {len(rig.children)} meshes, total_tris={total_tris}")
    for ch in rig.children:
        t = sum(len(p.vertices) - 2 for p in ch.data.polygons)
        print(f"  {ch.name:22s}: {t:6d} tris")

    if os.environ.get("VIXEN_RENDER_PREVIEWS") == "1":
        render_previews(rig, hair, body, eye_l, eye_r, eyelids, maw_objs)


if __name__ == "__main__":
    main()
