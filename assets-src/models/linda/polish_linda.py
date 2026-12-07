"""
Upgrade Linda's exterior maw (_linda_mouth_interior) with full canid dentition,
scalloped gingiva, ribbed hard palate rugae, deep throat cup, and sculpted tongue,
plus polish pose_sleeping, pose_couch, pose_cafeteria, and chew in linda.blend.

Run:
  "D:/Steam/steamapps/common/Blender/blender.exe" -b assets-src/models/linda/linda.blend --python assets-src/models/linda/polish_linda.py
"""
import math
import os
import sys
import bpy
import bmesh
import mathutils

V = mathutils.Vector
M = mathutils.Matrix
Q = mathutils.Quaternion

ROOT_DIR = "H:/AIGame/FurryMagicSchoolBus"
PREVIEW_DIR = f"{ROOT_DIR}/assets-src/models/linda/previews"
EXPORT_RAW = f"{ROOT_DIR}/assets-src/export/linda_raw.glb"

# ------------------------------------------------------------------------------ 1. High-craft Canid Maw Geometry
# Cavity envelope in Blender rest space (Z up, -Y forward toward nose tip):
# Anterior tip y = -0.178, posterior fauces y = -0.068.
CAV_PROFILE = [
    (-0.178, 0.0218, 1.3370, 1.3160),
    (-0.167, 0.0292, 1.3353, 1.3143),
    (-0.156, 0.0352, 1.3337, 1.3127),
    (-0.145, 0.0385, 1.3320, 1.3110),
    (-0.134, 0.0409, 1.3303, 1.3093),
    (-0.123, 0.0426, 1.3287, 1.3077),
    (-0.112, 0.0422, 1.3270, 1.3060),
    (-0.101, 0.0411, 1.3254, 1.3044),
    (-0.090, 0.0370, 1.3237, 1.3027),
    (-0.079, 0.0329, 1.3220, 1.3010),
    (-0.068, 0.0318, 1.3204, 1.2994),
]


def interp_cav(y):
    if y <= CAV_PROFILE[0][0]:
        return CAV_PROFILE[0][1:]
    if y >= CAV_PROFILE[-1][0]:
        return CAV_PROFILE[-1][1:]
    for (y0, w0, t0, b0), (y1, w1, t1, b1) in zip(CAV_PROFILE, CAV_PROFILE[1:]):
        if y0 <= y <= y1:
            f = (y - y0) / (y1 - y0)
            return w0 + (w1 - w0) * f, t0 + (t1 - t0) * f, b0 + (b1 - b0) * f
    return CAV_PROFILE[-1][1:]


def get_or_make_mat(name, rgba, rough=0.35, spec=0.5):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = rough
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = spec
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.25 if rough < 0.3 else 0.0
    mat.use_backface_culling = False
    return mat


def assign_group_verts(bm, dvert_layer, verts, group_idx, weight=1.0):
    for v in verts:
        v[dvert_layer][group_idx] = weight


def add_curved_sheet(bm, dvert_layer, g_idx, mat_idx, y_vals, u_steps, profile_fn, close_u=False):
    grid = []
    for y in y_vals:
        row = []
        for iu in range(u_steps):
            u = -1.0 + 2.0 * iu / max(1, u_steps - 1)
            co = profile_fn(u, y)
            v = bm.verts.new(co)
            v[dvert_layer][g_idx] = 1.0
            row.append(v)
        grid.append(row)
    for r0, r1 in zip(grid, grid[1:]):
        cnt = u_steps if close_u else u_steps - 1
        for i in range(cnt):
            j = (i + 1) % u_steps
            try:
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = mat_idx
                f.smooth = True
            except ValueError:
                pass
    return grid


def add_tooth(bm, dvert_layer, g_idx, mat_idx, base, outward, forward, up_dir, rx, ry, h, bend_in=0.0, tip=0.14, seg=8, rings=4, cusp_split=False):
    """Build a compact stylized tooth crown weighted cleanly to `g_idx`."""
    loops = []
    for k in range(rings + 1):
        t = k / rings
        # Smooth organic bulge near gumline then taper toward crown tip
        radial = (1.0 - 0.12 * t) * ((1.0 - t) ** 0.72 + tip * t)
        if k == 0:
            radial *= 0.92
        center = base + up_dir * (h * t) + outward * (-bend_in * (t ** 1.7))
        ring = []
        for s in range(seg):
            ang = 2.0 * math.pi * s / seg
            dx = math.cos(ang) * rx * radial
            dy = math.sin(ang) * ry * radial
            z_off = 0.0
            if cusp_split and k == rings:
                # Subtle mesial/distal ridge shape on carnassials
                z_off = h * 0.12 * math.cos(ang * 2.0)
            v = bm.verts.new(center + forward * dx + outward * dy + up_dir * z_off)
            v[dvert_layer][g_idx] = 1.0
            ring.append(v)
        loops.append(ring)
    for a, b in zip(loops, loops[1:]):
        for s in range(seg):
            ns = (s + 1) % seg
            f = bm.faces.new((a[s], a[ns], b[ns], b[s]))
            f.material_index = mat_idx
            f.smooth = True
    tip_pt = base + up_dir * (h * 1.03) + outward * (-bend_in)
    vt = bm.verts.new(tip_pt)
    vt[dvert_layer][g_idx] = 1.0
    for s in range(seg):
        ns = (s + 1) % seg
        f = bm.faces.new((loops[-1][s], loops[-1][ns], vt))
        f.material_index = mat_idx
        f.smooth = True


def rebuild_maw():
    obj = bpy.data.objects["_linda_mouth_interior"]
    vg_names = [g.name for g in obj.vertex_groups]
    if "head" not in vg_names:
        obj.vertex_groups.new(name="head")
    if "jaw" not in vg_names:
        obj.vertex_groups.new(name="jaw")
    g_head = obj.vertex_groups["head"].index
    g_jaw = obj.vertex_groups["jaw"].index

    # Materials (0: mouth/palate deep rose-crimson, 1: gums, 2: glossy teeth, 3: tongue)
    mat_mouth = get_or_make_mat("_linda_mouth", (0.29, 0.06, 0.08, 1.0), rough=0.32, spec=0.45)
    mat_gums = get_or_make_mat("_linda_gums", (0.64, 0.19, 0.21, 1.0), rough=0.28, spec=0.55)
    mat_teeth = get_or_make_mat("_linda_teeth", (0.95, 0.90, 0.80, 1.0), rough=0.16, spec=0.7)
    mat_tongue = get_or_make_mat("_linda_tongue", (0.76, 0.27, 0.30, 1.0), rough=0.22, spec=0.6)

    obj.data.materials.clear()
    for m in (mat_mouth, mat_gums, mat_teeth, mat_tongue):
        obj.data.materials.append(m)

    MAT_MOUTH, MAT_GUMS, MAT_TEETH, MAT_TONGUE = 0, 1, 2, 3

    bm = bmesh.new()
    dvert = bm.verts.layers.deform.verify()

    # 1) Upper palate + outer mucosal liner (head VG) with subtle transverse rugae ripples
    y_samples = [-0.175 + (0.107 * i / 18) for i in range(19)]

    def roof_fn(u, y):
        hw, zt, _ = interp_cav(y)
        w = hw * 0.96
        x = u * w
        # Arch curve (highest along midline, dipping to alveolar rim at |u|=1)
        arch = 0.0095 * (1.0 - u * u)
        # Palatine rugae ridges between y = -0.165 and -0.095
        ruga = 0.0
        if -0.168 < y < -0.092 and abs(u) < 0.72:
            phase = (y + 0.168 + 0.012 * abs(u)) / 0.013
            ruga = -0.0014 * max(0.0, math.cos(2.0 * math.pi * phase)) ** 3 * (1.0 - abs(u))
        # Taper into deep throat cup near back
        throat_dip = -0.010 * max(0.0, (y + 0.088) / 0.020) ** 2
        return V((x, y, zt - 0.004 + arch + ruga + throat_dip))

    add_curved_sheet(bm, dvert, g_head, MAT_MOUTH, y_samples, 13, roof_fn)

    # 2) Stretching Fauces / Throat rear wall: bridges `head` palate down to `jaw` posterior tongue root
    # linearly weighted (`w_head = 1 - frac`, `w_jaw = frac`) so wide jaw openings stay 100% sealed!
    throat_y = [-0.105, -0.092, -0.079, -0.068]
    throat_grid = []
    for y in throat_y:
        hw, zt, zb = interp_cav(y)
        w = hw * 0.86
        row = []
        for frac in (0.0, 0.25, 0.5, 0.75, 1.0):
            # Arch from roof midline (frac=0) down to floor midline (frac=1) around outer curved back wall
            ang = -math.pi * 0.5 + frac * math.pi  # -90 deg (top) -> 0 (mid back) -> +90 deg (bottom)
            back_push = 0.012 * math.cos(ang) * max(0.0, (y + 0.105) / 0.037)
            ring_row = []
            for iu in range(9):
                u = -1.0 + 2.0 * iu / 8.0
                # Taper width smoothly toward corners
                cur_w = w * math.cos(u * math.pi * 0.22)
                x_v = u * cur_w
                z_v = zt - (zt - zb) * frac - 0.002
                y_v = y + back_push * (1.0 - 0.5 * abs(u))
                v = bm.verts.new(V((x_v, y_v, z_v)))
                if 1.0 - frac > 0.01:
                    v[dvert][g_head] = 1.0 - frac
                if frac > 0.01:
                    v[dvert][g_jaw] = frac
                ring_row.append(v)
            row.append(ring_row)
        throat_grid.append(row)
    # Connect posterior throat wall across (y=-0.068) vertically + roof/floor bridge strips from y=-0.105..-0.068
    back_slice = throat_grid[-1]
    for f0, f1 in zip(back_slice, back_slice[1:]):
        for iu in range(8):
            f = bm.faces.new((f0[iu], f0[iu + 1], f1[iu + 1], f1[iu]))
            f.material_index = MAT_MOUTH
            f.smooth = True

    # 3) Lower floor cup (jaw VG)
    def floor_fn(u, y):
        hw, _, zb = interp_cav(y)
        w = hw * 0.94
        x = u * w
        bowl = -0.0085 * (1.0 - u * u)
        return V((x, y, zb + 0.003 + bowl))

    add_curved_sheet(bm, dvert, g_jaw, MAT_MOUTH, y_samples, 13, floor_fn)

    # 3b) Rear oral commissure cheek folds (y >= -0.105 only, tucked softly & weighted to bridge head<->jaw cleanly)
    cheek_ys = [-0.105, -0.092, -0.079, -0.068]
    for side in (-1.0, 1.0):
        c_grid = []
        for iy, y in enumerate(cheek_ys):
            t_back = iy / 3.0
            hw, zt, zb = interp_cav(y)
            w_out = hw * (0.86 - 0.08 * t_back)
            col_v = []
            for frac in (0.0, 0.35, 0.68, 1.0):
                inward = 0.006 * (1.0 - 0.4 * t_back) * math.sin(frac * math.pi)
                z_v = zt - (zt - zb) * frac - 0.003 * (1.0 - frac)
                x_v = side * (w_out - inward)
                v = bm.verts.new(V((x_v, y, z_v)))
                if 1.0 - frac > 0.01:
                    v[dvert][g_head] = 1.0 - frac
                if frac > 0.01:
                    v[dvert][g_jaw] = frac
                col_v.append(v)
            c_grid.append(col_v)
        for r0, r1 in zip(c_grid, c_grid[1:]):
            for k in range(3):
                f = bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k]))
                f.material_index = MAT_MOUTH
                f.smooth = True

    # 4) Gingiva collars (upper lowered slightly so crowns sit cleanly below overhanging upper lip!)
    def add_gum_arch(y_min, y_max, upper):
        g_idx = g_head if upper else g_jaw
        arc = []
        for s in range(12):
            f = s / 11
            ang = math.pi * (0.08 + 0.84 * f)
            u_x = -math.cos(ang)
            u_y = math.sin(ang)
            yy = y_max - (y_max - y_min) * u_y
            hw, zt, zb = interp_cav(yy)
            arch_w = hw * (0.85 if upper else 0.78)
            cx = u_x * arch_w
            cz = (zt - 0.009) if upper else (zb + 0.003)
            out_v = V((u_x, -u_y * 0.7, 0.0)).normalized()
            in_z = V((0.0, 0.0, -1.0 if upper else 1.0))
            ring = []
            for p_x, p_z in ((-0.0038, -0.0018), (0.0, 0.0042), (0.0038, -0.0018), (0.0, -0.0038)):
                pt = V((cx, yy, cz)) + out_v * p_x + in_z * p_z
                v = bm.verts.new(pt)
                v[dvert][g_idx] = 1.0
                ring.append(v)
            arc.append(ring)
        for a, b in zip(arc, arc[1:]):
            for k in range(4):
                nk = (k + 1) % 4
                f = bm.faces.new((a[k], a[nk], b[nk], b[k]))
                f.material_index = MAT_GUMS
                f.smooth = True

    add_gum_arch(-0.171, -0.088, True)
    add_gum_arch(-0.168, -0.090, False)

    # 5) Dental Arches: visible crisp canid incisors, prominent upper/lower fangs, premolars & carnassials
    for sgn in (-0.011, -0.0065, -0.0022, 0.0022, 0.0065, 0.011):
        yy = -0.171 + abs(sgn) * 0.35
        hw, zt, _ = interp_cav(yy)
        out = V((sgn * 18.0, -1.0, 0.0)).normalized()
        fwd = V((1.0, sgn * 18.0, 0.0)).normalized()
        add_tooth(
            bm, dvert, g_head, MAT_TEETH,
            base=V((sgn, yy, zt - 0.008)),
            outward=out, forward=fwd, up_dir=V((0.0, -0.14, -1.0)).normalized(),
            rx=0.0021, ry=0.0018, h=0.0072, bend_in=0.0005, tip=0.32, seg=6, rings=3,
        )

    for sgn in (-0.0095, -0.0055, -0.0019, 0.0019, 0.0055, 0.0095):
        yy = -0.168 + abs(sgn) * 0.38
        hw, _, zb = interp_cav(yy)
        out = V((sgn * 18.0, -1.0, 0.0)).normalized()
        fwd = V((1.0, sgn * 18.0, 0.0)).normalized()
        add_tooth(
            bm, dvert, g_jaw, MAT_TEETH,
            base=V((sgn, yy, zb + 0.0025)),
            outward=out, forward=fwd, up_dir=V((0.0, -0.12, 1.0)).normalized(),
            rx=0.0018, ry=0.0016, h=0.0056, bend_in=0.0004, tip=0.32, seg=6, rings=3,
        )

    for side in (-1.0, 1.0):
        # Upper Canine (prominent sharp curved fang peeking nicely below upper lip when open!)
        yc = -0.157
        hw, zt, _ = interp_cav(yc)
        cx = side * hw * 0.72
        add_tooth(
            bm, dvert, g_head, MAT_TEETH,
            base=V((cx, yc, zt - 0.0085)),
            outward=V((side * 0.65, -0.75, 0.0)).normalized(),
            forward=V((side * 0.75, 0.65, 0.0)).normalized(),
            up_dir=V((0.0, -0.10, -1.0)).normalized(),
            rx=0.0038, ry=0.0033, h=0.0145, bend_in=0.0024, tip=0.05, seg=10, rings=5,
        )
        # Lower Canine
        ylc = -0.161
        hw_l, _, zb_l = interp_cav(ylc)
        clx = side * hw_l * 0.60
        add_tooth(
            bm, dvert, g_jaw, MAT_TEETH,
            base=V((clx, ylc, zb_l + 0.003)),
            outward=V((side * 0.55, -0.82, 0.0)).normalized(),
            forward=V((side * 0.82, 0.55, 0.0)).normalized(),
            up_dir=V((0.0, -0.10, 1.0)).normalized(),
            rx=0.0032, ry=0.0028, h=0.0115, bend_in=0.0018, tip=0.06, seg=8, rings=4,
        )

        # Cheek teeth: P2, P3, P4 (Carnassial!), M1
        cheek_specs = [
            (-0.143, 0.0035, 0.0023, 0.0068, False),
            (-0.128, 0.0042, 0.0025, 0.0080, False),
            (-0.112, 0.0056, 0.0031, 0.0098, True),   # P4 carnassial
            (-0.096, 0.0048, 0.0032, 0.0060, False),  # M1
        ]
        for yy, rx, ry, hh, is_carn in cheek_specs:
            hw_c, zt_c, zb_c = interp_cav(yy)
            add_tooth(
                bm, dvert, g_head, MAT_TEETH,
                base=V((side * hw_c * 0.77, yy, zt_c - 0.0085)),
                outward=V((side, 0.0, 0.0)),
                forward=V((0.0, 1.0, 0.0)),
                up_dir=V((0.0, 0.0, -1.0)),
                rx=rx, ry=ry, h=hh, bend_in=0.0006, tip=0.14, seg=8, rings=4, cusp_split=is_carn,
            )
            add_tooth(
                bm, dvert, g_jaw, MAT_TEETH,
                base=V((side * hw_c * 0.65, yy + 0.003, zb_c + 0.0028)),
                outward=V((side, 0.0, 0.0)),
                forward=V((0.0, 1.0, 0.0)),
                up_dir=V((0.0, 0.0, 1.0)),
                rx=rx * 0.90, ry=ry * 0.88, h=hh * 0.85, bend_in=0.0005, tip=0.14, seg=8, rings=4, cusp_split=is_carn,
            )

    # 6) Sculpted Plush Canid Tongue (jaw VG) — broad rounded tip, arched dorsum, median sulcus groove
    t_ys = [-0.166 + (0.094 * i / 16) for i in range(17)]
    t_rings = []
    for iy, y in enumerate(t_ys):
        t_norm = iy / 16.0  # 0 at tongue tip, 1 at base near pharynx
        hw, zt, zb = interp_cav(y)
        # Tip rounds smoothly in width, broader in middle body, slightly narrower at root
        w_t = hw * (0.28 + 0.34 * math.sin(min(1.0, t_norm * 1.15) * math.pi * 0.75)) * (0.55 + 0.45 * min(1.0, t_norm * 4.5))
        thick = 0.0042 + 0.0038 * math.sin(t_norm * math.pi * 0.85)
        z_center = zb + 0.0045 + 0.0032 * math.sin(t_norm * math.pi * 0.7)
        ring = []
        seg_t = 12
        for s in range(seg_t):
            ang = 2.0 * math.pi * s / seg_t
            cx = math.cos(ang) * w_t
            # Top half has gentle central median lingual sulcus (dip along centerline)
            sin_a = math.sin(ang)
            sulcus = -0.0018 * (1.0 - abs(math.cos(ang)) ** 1.4) if sin_a > 0 else 0.0
            cz = z_center + sin_a * thick * (0.85 if sin_a < 0 else 1.0) + sulcus
            v = bm.verts.new(V((cx, y, cz)))
            v[dvert][g_jaw] = 1.0
            ring.append(v)
        t_rings.append(ring)

    for a, b in zip(t_rings, t_rings[1:]):
        for s in range(12):
            ns = (s + 1) % 12
            f = bm.faces.new((a[s], a[ns], b[ns], b[s]))
            f.material_index = MAT_TONGUE
            f.smooth = True

    # Rounded front tongue tip cap
    tip_center = bm.verts.new(V((0.0, -0.171, interp_cav(-0.171)[2] + 0.0048)))
    tip_center[dvert][g_jaw] = 1.0
    for s in range(12):
        ns = (s + 1) % 12
        f = bm.faces.new((t_rings[0][ns], t_rings[0][s], tip_center))
        f.material_index = MAT_TONGUE
        f.smooth = True

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    print(f"Rebuilt _linda_mouth_interior: {len(obj.data.vertices)} verts, {len(obj.data.polygons)} polys")


# ------------------------------------------------------------------------------ 2. Improved Natural Poses & Chew
NEW_LINDA_POSES = """
def pose_cafeteria():
    reset()
    root(M.Translation((0,0,-0.34)))
    rot("hips",(0,0,1),-3)
    for s,sx in (("L",1),("R",-1)):
        hp=P[f"thigh.{s}"].head.copy()
        # Slightly asymmetric knee stance so legs read lively instead of cloned
        knee=hp+V((sx*0.022 + (0.01 if s=="L" else 0.0), -0.34, 0.025 if s=="L" else 0.015))
        ank=knee+V((sx*0.008, -0.05, -0.33))
        chain([f"thigh.{s}",f"shin.{s}",f"foot.{s}"],[knee,ank,ank+V((sx*0.01,-0.12,-0.075))])
    rot("spine",(1,0,0),9); rot("spine",(0,0,1),-3)
    rot("chest",(1,0,0),5); rot("chest",(0,0,1),3)
    rot("neck",(1,0,0),-2); rot("head",(1,0,0),8)
    rot("head",(0,0,1),-7); rot("head",(0,1,0),4)
    mouth=pt("head",(0,-0.18,1.295))
    sh=P["upper_arm.R"].head.copy()
    chain(["upper_arm.R"],[V((sh.x-0.01, sh.y-0.19, sh.z-0.09))])
    e=P["forearm.R"].head.copy()
    chain(["forearm.R"],[e+(mouth+V((-0.03,-0.07,-0.06))-e).normalized()*P["forearm.R"].length])
    chain(["hand.R"],[mouth+V((0.0,-0.07,0.0))])
    sh=P["upper_arm.L"].head.copy()
    chain(["upper_arm.L","forearm.L","hand.L"],[V((sh.x+0.05,sh.y-0.15,0.61)),V((0.11,-0.39,0.605)),V((0.05,-0.47,0.60))])
    tp=[V((0.0,0.26,0.41)),V((0.03,0.32,0.29)),V((0.07,0.35,0.16)),V((0.12,0.35,0.065)),V((0.20,0.31,0.05)),V((0.28,0.23,0.055))]
    chain([f"tail_{i:02d}" for i in range(1,7)],tp)

def pose_couch():
    reset()
    root(M.Translation((0,0.13,-0.34)))
    rot("hips",(1,0,0),-10); rot("hips",(0,0,1),3)
    # Break leg symmetry gently (left leg slightly forward & angled, right leg relaxed back)
    hp_l=P["thigh.L"].head.copy()
    k_l=hp_l+V((0.045,-0.35,0.045)); a_l=k_l+V((0.025,-0.09,-0.325))
    chain(["thigh.L","shin.L","foot.L"],[k_l,a_l,a_l+V((0.025,-0.12,-0.075))])
    hp_r=P["thigh.R"].head.copy()
    k_r=hp_r+V((-0.022,-0.335,0.035)); a_r=k_r+V((-0.01,-0.07,-0.33))
    chain(["thigh.R","shin.R","foot.R"],[k_r,a_r,a_r+V((-0.015,-0.12,-0.075))])
    rot("spine",(1,0,0),4); rot("spine",(0,0,1),-4)
    rot("chest",(1,0,0),2); rot("chest",(0,1,0),4)
    rot("neck",(1,0,0),3); rot("head",(1,0,0),2)
    rot("head",(0,1,0),7); rot("head",(0,0,1),-5)
    # Left arm rests wider along sofa cushion, right forearm rests comfortably near knee/thigh
    sh_l=P["upper_arm.L"].head.copy()
    chain(["upper_arm.L"],[V((sh_l.x+0.07, sh_l.y-0.04, sh_l.z-0.21))])
    e_l=P["forearm.L"].head.copy(); tgt_l=V((k_l.x+0.06, k_l.y+0.09, k_l.z+0.05))
    w_l=e_l+(tgt_l-e_l).normalized()*P["forearm.L"].length
    chain(["forearm.L","hand.L"],[w_l, w_l+V((-0.04,-0.09,-0.03))])
    sh_r=P["upper_arm.R"].head.copy()
    chain(["upper_arm.R"],[V((sh_r.x-0.04, sh_r.y-0.07, sh_r.z-0.20))])
    e_r=P["forearm.R"].head.copy(); tgt_r=V((k_r.x+0.04, k_r.y+0.12, k_r.z+0.08))
    w_r=e_r+(tgt_r-e_r).normalized()*P["forearm.R"].length
    chain(["forearm.R","hand.R"],[w_r, w_r+V((0.03,-0.10,-0.02))])
    tp=[V((0.10,0.25,0.47)),V((0.22,0.24,0.46)),V((0.32,0.17,0.46)),V((0.39,0.07,0.465)),V((0.42,-0.05,0.47)),V((0.40,-0.16,0.475))]
    chain([f"tail_{i:02d}" for i in range(1,7)],tp)

def pose_sleeping():
    reset()
    # Position root at -0.47 so head rests nicely at pillow edge (game z ~ -0.71, matching enter_mouth!) and feet stay inside mattress
    Rm=M(((0,-1,0),(0,0,1),(-1,0,0)))
    P["root"].matrix=M.Translation((0.02,-0.47,0.67))@Rm.to_4x4()@rig.data.bones["root"].matrix_local; upd()

    # Gentle organic torso curl in root frame after Rm
    rotl("spine",(1,0,0),9); rotl("spine",(0,1,0),-4)
    rotl("chest",(1,0,0),8); rotl("chest",(0,1,0),-5)
    rotl("neck",(1,0,0),4); rotl("head",(1,0,0),5); rotl("head",(0,0,1),-6); rotl("head",(0,1,0),4)

    # Bottom leg (L, z ~ 0.55): gently relaxed down the bed
    k_l=V((0.22, 0.09, 0.55)); a_l=V((0.06, -0.21, 0.56))
    chain(["thigh.L","shin.L","foot.L"],[k_l, a_l, a_l+V((0.09, -0.09, 0.0))])

    # Top leg (R, top side): tucked cozily higher & settled softly down toward mattress (z ~ 0.64)
    k_r=V((0.34, 0.24, 0.66)); a_r=V((0.20, -0.06, 0.61))
    chain(["thigh.R","shin.R","foot.R"],[k_r, a_r, a_r+V((0.10, -0.07, -0.02))])

    # Bottom arm (L, mattress side): rests softly out onto mattress IN FRONT of pillow (x >= 0.40, zero pillow box clip!)
    e_l=V((0.22, 0.62, 0.54)); h_l=V((0.40, 0.68, 0.54))
    chain(["upper_arm.L","forearm.L","hand.L"],[e_l, h_l, h_l+V((0.08, 0.03, 0.0))])

    # Top arm (R, top side): draped softly forward over her waist/hip onto mattress
    e_r=V((0.10, 0.49, 0.74)); h_r=V((0.26, 0.41, 0.60))
    chain(["upper_arm.R","forearm.R","hand.R"],[e_r, h_r, h_r+V((0.05, -0.06, -0.05))])

    # Lush S-curved tail curled forward near legs on the mattress (armature coords after Rm)
    tp=[V((-0.09,0.27,0.65)),V((-0.14,0.15,0.58)),V((-0.10,0.01,0.55)),V((0.02,-0.11,0.54)),V((0.16,-0.17,0.55)),V((0.29,-0.15,0.56))]
    chain([f"tail_{i:02d}" for i in range(1,7)],tp)

def pose_clinic():
    reset()
    # Supine on clinical exam table: cushion top z = 0.72, headrest pillow top z = 0.77 at y = +0.78
    # Rotate -90 deg around X so bind +Z (head) -> +Y (game -Z) and bind -Y (face) -> +Z (facing straight up)
    Rm=M(((1,0,0),(0,0,1),(0,-1,0)))
    P["root"].matrix=M.Translation((0.0,-0.56,0.91))@Rm.to_4x4()@rig.data.bones["root"].matrix_local; upd()

    # Relaxed supine posture resting naturally against cushion & headrest
    rotl("spine",(1,0,0),1)
    rotl("chest",(1,0,0),-2)
    rotl("neck",(1,0,0),-4)
    rotl("head",(1,0,0),3)

    # Legs extended comfortably straight along the padded table cushion (z ~ 0.72 top)
    k_l=V((0.105,-0.16,0.805)); a_l=V((0.115,-0.51,0.79))
    chain(["thigh.L","shin.L","foot.L"],[k_l, a_l, a_l+V((0.02,-0.12,0.05))])
    k_r=V((-0.105,-0.16,0.805)); a_r=V((-0.115,-0.51,0.79))
    chain(["thigh.R","shin.R","foot.R"],[k_r, a_r, a_r+V((-0.02,-0.12,0.05))])

    # Arms relaxed neatly alongside her torso & hips on the exam paper
    e_l=V((0.23,0.34,0.78)); h_l=V((0.23,0.08,0.77))
    chain(["upper_arm.L","forearm.L","hand.L"],[e_l, h_l, h_l+V((-0.01,-0.09,-0.005))])
    e_r=V((-0.23,0.34,0.78)); h_r=V((-0.23,0.08,0.77))
    chain(["upper_arm.R","forearm.R","hand.R"],[e_r, h_r, h_r+V((0.01,-0.09,-0.005))])

    # Tail draped cleanly past her left knee/calf off the table edge (well clear of left hand!)
    tp=[V((0.05,0.12,0.73)),V((0.16,-0.04,0.73)),V((0.29,-0.18,0.735)),V((0.40,-0.32,0.695)),V((0.46,-0.46,0.625)),V((0.45,-0.59,0.56))]
    chain([f"tail_{i:02d}" for i in range(1,7)],tp)
"""


def write_actions():
    rig = bpy.data.objects["LindaRig"]
    lib_code = bpy.data.texts["linda_pose_lib"].as_string()
    bpy.data.texts["linda_poses"].from_string(NEW_LINDA_POSES)

    ns = {}
    exec(lib_code, ns)
    exec(NEW_LINDA_POSES, ns)

    def bake_pose(action_name, pose_fn):
        act = bpy.data.actions.get(action_name)
        if not act:
            act = bpy.data.actions.new(action_name)
        act.use_fake_user = True
        rig.animation_data_create()
        rig.animation_data.action = act
        bpy.context.scene.frame_set(0)
        pose_fn()
        for pb in rig.pose.bones:
            pb.keyframe_insert(data_path="rotation_quaternion", frame=0)
            pb.keyframe_insert(data_path="location", frame=0)

    bake_pose("pose_cafeteria", ns["pose_cafeteria"])
    bake_pose("pose_couch", ns["pose_couch"])
    bake_pose("pose_sleeping", ns["pose_sleeping"])
    bake_pose("pose_clinic", ns["pose_clinic"])

    # Refresh chew action with wider ~22 deg open peak + gentle organic rhythm
    chew = bpy.data.actions.get("chew")
    if chew:
        rig.animation_data.action = chew
        ns["reset"]()
        # Key frames 0, 5, 11, 17, 24 with slight asymmetric lateral chew motion
        jaw = rig.pose.bones["jaw"]
        keyframes = [
            (0, 0.0, 0.0),
            (6, 22.0, 1.8),
            (12, 16.0, -1.2),
            (18, 4.0, 0.4),
            (24, 0.0, 0.0),
        ]
        for fr, deg_x, deg_z in keyframes:
            bpy.context.scene.frame_set(fr)
            qx = Q((1, 0, 0), math.radians(deg_x))
            qz = Q((0, 0, 1), math.radians(deg_z))
            jaw.rotation_mode = "QUATERNION"
            jaw.rotation_quaternion = qx @ qz
            jaw.keyframe_insert(data_path="rotation_quaternion", frame=fr)

    # Report posed mouth tip world coordinates in game (glTF) frame for all poses
    print("--- POSED MOUTH COORDS (game glTF x, y, z) ---")
    for name, fn in (
        ("cafeteria", ns["pose_cafeteria"]),
        ("couch", ns["pose_couch"]),
        ("sleeping", ns["pose_sleeping"]),
        ("clinic", ns["pose_clinic"]),
    ):
        fn()
        m_world = rig.matrix_world @ ns["pt"]("head", (0, -0.17, 1.32))
        print(f"  {name}: ({m_world.x:.3f}, {m_world.z:.3f}, {-m_world.y:.3f})")
        if name == "clinic":
            for lbl, loc in (
                ("clinic_nostrils", (0, -0.205, 1.337)),
                ("clinic_ear_left", (0.118, -0.017, 1.409)),
                ("clinic_ear_right", (-0.117, -0.018, 1.405)),
            ):
                p = rig.matrix_world @ ns["pt"]("head", loc)
                print(f"  {lbl}: ({p.x:.3f}, {p.z:.3f}, {-p.y:.3f})")
    sys.stdout.flush()


def render_previews():
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 560
    scene.render.resolution_y = 420
    if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
        scene.eevee.taa_render_samples = 4

    # Ensure simple camera + sun light exist
    cam = bpy.data.objects.get("_QA_Cam")
    if not cam:
        cam_data = bpy.data.cameras.new("_QA_Cam")
        cam = bpy.data.objects.new("_QA_Cam", cam_data)
        scene.collection.objects.link(cam)
    light = bpy.data.objects.get("_QA_Light")
    if not light:
        ld = bpy.data.lights.new("_QA_Light", type="SUN")
        ld.energy = 3.0
        light = bpy.data.objects.new("_QA_Light", ld)
        scene.collection.objects.link(light)
        light.rotation_euler = (math.radians(35), math.radians(20), math.radians(15))
    scene.camera = cam

    rig = bpy.data.objects["LindaRig"]
    lib_code = bpy.data.texts["linda_pose_lib"].as_string()
    poses_code = bpy.data.texts["linda_poses"].as_string()
    ns = {}
    exec(lib_code, ns)
    exec(poses_code, ns)

    def aim_cam(pos, target):
        cam.location = V(pos)
        direction = V(target) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    # Clear active NLA/action during manual render inspection so render() doesn't reset jaw to frame 0!
    if rig.animation_data:
        rig.animation_data.action = None

    eyelids = bpy.data.objects.get("_linda_eyelids")
    prev_hide = eyelids.hide_render if eyelids else False
    if eyelids:
        eyelids.hide_render = True
    # Render clinical supine pose overview (with temporary reference exam-table plane at z=0.72)
    ns["pose_clinic"]()
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    eval_mesh = bpy.data.objects["_linda_body"].evaluated_get(deps).to_mesh()
    vs = [rig.matrix_world @ v.co for v in eval_mesh.vertices]
    for lbl, lo, hi in (("head", 0.65, 1.05), ("upper_back", 0.30, 0.60), ("pelvis", 0.05, 0.30), ("legs", -0.60, 0.05)):
        sub = [p.z for p in vs if lo <= p.y <= hi]
        if sub:
            print(f"  clinic eval {lbl}: min_z={min(sub):.3f}, max_z={max(sub):.3f}")
    sys.stdout.flush()

    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.68))
    ref_pad = bpy.context.active_object
    ref_pad.scale = (0.94, 2.16, 0.08)
    aim_cam((1.80, -0.55, 1.55), (0.0, 0.15, 0.80))
    scene.render.filepath = f"{PREVIEW_DIR}/clinic_pose.png"
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ref_pad, do_unlink=True)
    if eyelids:
        eyelids.hide_render = prev_hide

    # Remove temporary QA objects before saving & exporting
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.objects.remove(light, do_unlink=True)


def export_linda():
    rig = bpy.data.objects["LindaRig"]
    for obj in bpy.data.objects:
        obj.select_set(obj.name in ("LindaRig", "_linda_body", "_linda_mouth_interior", "_linda_eyelids"))
    bpy.context.view_layer.objects.active = rig
    # Reset rig to bind pose before export
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()

    os.makedirs(os.path.dirname(EXPORT_RAW), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=EXPORT_RAW,
        use_selection=True,
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_morph=True,
        export_skins=True,
        export_materials="EXPORT",
    )
    bpy.ops.wm.save_mainfile()
    print(f"Exported {EXPORT_RAW} and saved linda.blend")


rebuild_maw()
write_actions()
render_previews()
export_linda()
