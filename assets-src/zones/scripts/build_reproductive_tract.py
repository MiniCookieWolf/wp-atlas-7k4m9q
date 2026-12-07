# H9 Reproductive tract zone (assets-src/concept/zones/reproductive_tract.md), clinical textbook level (PLAN D4).
# Teleport-only (no entrances). 1 cm per unit. The oocyte's route: fimbriae beside the right ovary -> infundibulum ->
# ampulla (tall longitudinal folds; usual fertilisation site) -> isthmus -> intramural part -> uterine cavity
# (triangular, flattened front-to-back, anteverted) -> fusiform cervical canal (plicae palmatae) -> internal os ...
# external os, closed by a clear barrier; the vagina is visible beyond it but not flyable. Left tube/ovary mirror the
# right. Same layout as the fitted `reproductive_female` meshes in linda_anatomy_fit.blend (repro.py), at 1:1 cm.
# Lumens are slightly generous where the real one is sub-millimetre (isthmus 2.8 mm here, ~1 mm real) so the bus fits.
import sys, math, random
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.01
random.seed(5)
col = new_scene()
M = {
    'endo': material('rt_endometrium', '#C985A2', 0.34), 'tube': material('rt_tube', '#B57C99', 0.32),
    'fold': material('rt_tube_folds', '#D39AB4', 0.36), 'cervix': material('rt_cervix', '#D8A8BD', 0.36),
    'ovary': material('rt_ovary', '#E3C7A8', 0.5), 'follicle': material('rt_follicle', '#F3E4D2', 0.25, alpha=0.75),
    'vagina': material('rt_vagina', '#C08098', 0.4), 'barrier': material('rt_barrier', '#E8DDF0', 0.05, alpha=0.18),
    'lig': material('rt_ligament', '#BFA3A8', 0.5), 'back': material('rt_backdrop', '#4A2A38', 0.7),
}
IO = G(0, 0, 0)                          # internal os
F = G(0, 3.6, 0.9)                       # fundus (anteverted: tilted toward the front, +z)
EO = G(0, -2.8, -0.4)                    # external os

# ------------------------------------------------------------------------------------------------ uterine cavity
ut = Tube([IO, IO.lerp(F, 0.5), F], step=0.05, K=48, up=G(1, 0, 0))
UL = ut.L


def ut_wd(s):
    f = s / UL
    return 0.5 + 2.8 * f ** 1.3, 0.45 + 0.45 * smooth01(0, 0.6, f)   # width (to the cornua), depth (front-back)


def ut_r(s, a):
    w, d = ut_wd(s)
    # ellipse in the frame: N = lateral (x), B = front-back
    return 1.0 / math.sqrt((math.cos(a) / (w / 2)) ** 2 + (math.sin(a) / (d / 2)) ** 2)


S_CORNU = UL * 0.93
cornua = {side: ut.point(S_CORNU, 0.0 if side > 0 else math.pi, ut_r(S_CORNU, 0.0)) for side in (1, -1)}
if (cornua[1] - G(1, 0, 0) * 100).length > (cornua[-1] - G(1, 0, 0) * 100).length:
    cornua = {1: cornua[-1], -1: cornua[1]}


def ut_part(s, a):
    p = ut.point(s, a, ut_r(s, a))
    if any((p - c).length < 0.13 for c in cornua.values()):
        return None
    return 'ut'


up = ut.build(ut_r, ut_part)
dome_cap(ut, UL, 0.45, lambda a: ut_r(UL, a), up['ut'], forward=True)
objects_from(up, {'ut': ('uterus', M['endo'])}, col)

# ------------------------------------------------------------------------------------------------ cervical canal
cx = Tube([IO + (IO - F).normalized() * 0.02, IO.lerp(EO, 0.5) + G(0, 0, 0.05), EO], step=0.04, K=32, up=G(1, 0, 0))
CL = cx.L


def cx_r(s, a):
    f = s / CL
    base = 0.15 + 0.3 * math.sin(math.pi * f) ** 0.8 + 0.05 * f
    # plicae palmatae: anterior + posterior longitudinal columns with oblique side branches
    col_ = max(0.0, math.cos(2 * (a - math.pi / 2))) ** 10
    branch = max(0.0, math.cos(9 * a + 7 * s * (1 if math.sin(a) > 0 else -1))) ** 6
    return base - 0.07 * col_ - 0.04 * branch * math.sin(math.pi * f)


cparts = cx.build(cx_r, lambda s, a: 'cx')
objects_from(cparts, {'cx': ('cervix_uteri', M['cervix'])}, col)
# clear barrier just inside the external os (tour ends here)
bbm = bmesh.new()
bmesh.ops.create_circle(bbm, cap_ends=True, segments=32, radius=0.32,
                        matrix=Matrix.Translation(cx.at(CL - 0.08)[0]) @ cx.at(CL - 0.08)[1].to_track_quat('Z', 'Y').to_matrix().to_4x4())
mesh_object('_repro_cervical_stop_barrier', bbm, M['barrier'], col, smooth=False)

# vagina beyond the barrier: fibromuscular canal, collapsed front-to-back (H-shaped), closed (not flyable)
vg = Tube([EO + G(0, -0.25, 0.05), G(0, -5.5, 0.6), G(0, -10.2, 1.6)], step=0.08, K=32, up=G(1, 0, 0))


def vg_r(s, a):
    w, d = 2.6, 0.9 + 0.5 * smooth01(0, 1.2, s)
    rugae = 0.05 * max(0.0, math.cos(s * 14)) ** 4
    return 1.0 / math.sqrt((math.cos(a) / (w / 2)) ** 2 + (math.sin(a) / (d / 2)) ** 2) - rugae


vparts = vg.build(vg_r, lambda s, a: 'vg', cap_end=True)
# vaginal vault: bridge the cervical canal's outer ring to the top of the vagina (fornices)
vb = vparts['vg']
ring_c = [cx.point(CL, 2 * math.pi * k / 32, cx_r(CL, 2 * math.pi * k / 32)) for k in range(32)]
ring_v = [vg.point(0.0, 2 * math.pi * k / 32, vg_r(0.0, 2 * math.pi * k / 32)) for k in range(32)]
a_ = [vb.verts.new(p) for p in ring_c]
b_ = [vb.verts.new(p) for p in ring_v]
for k in range(32):
    vb.faces.new((a_[k], a_[(k + 1) % 32], b_[(k + 1) % 32], b_[k]))
objects_from(vparts, {'vg': ('vagina', M['vagina'])}, col)

# ------------------------------------------------------------------------------------------------ uterine tubes + ovaries
info = {}
for side in (1, -1):
    sx = side
    c = cornua[side]
    ctrl = [c - G(sx * 0.15, 0, 0), c + G(sx * 1.2, 0.1, 0), c + G(sx * 3.6, 0.4, -0.2), G(sx * 6.5, 4.6, -0.6),
            G(sx * 8.6, 4.3, -1.4), G(sx * 9.6, 2.8, -1.8), G(sx * 9.2, 1.5, -1.5)]
    tb = Tube(ctrl, step=0.04, K=36)
    TL = tb.L
    S_IM, S_IS, S_AMP = 1.3, 3.8, TL - 1.4


    def tr(s, a, TL=TL, S_IM=S_IM, S_IS=S_IS, S_AMP=S_AMP):
        if s < S_IM: base = 0.1
        elif s < S_IS: base = 0.1 + 0.04 * smooth01(S_IM, S_IS, s)
        elif s < S_AMP: base = 0.14 + 0.36 * smooth01(S_IS, S_IS + 1.5, s)
        else: base = 0.5 + 0.55 * smooth01(S_AMP, TL, s) ** 1.6     # infundibulum flares toward the opening
        h = 0.18 * smooth01(S_IS, S_IS + 1.5, s) * (1 - smooth01(S_AMP + 0.3, TL, s))
        fold = max(0.0, math.cos(7 * a + 0.6 * math.sin(s * 3))) ** 5
        return base - h * fold


    def tp(s, a, S_IS=S_IS):
        f = max(0.0, math.cos(7 * a + 0.6 * math.sin(s * 3))) ** 5
        return 'fold' if s > S_IS + 0.8 and f > 0.4 else 'tube'


    tparts = tb.build(tr, tp)
    nm = 'uterine_tube_right' if side > 0 else 'uterine_tube_left'
    objects_from(tparts, {'tube': (nm, M['tube']), 'fold': (nm + '_1', M['fold'])}, col)
    # fimbriae: finger-like fringe around the opening, one longer ovarian fimbria reaching the ovary
    ep, et, en, eb = tb.at(TL)
    fbm = bmesh.new()
    ovary_c = G(sx * 7.7, 1.6, -1.0)
    for k in range(22):
        a = 2 * math.pi * k / 22
        rim = tb.point(TL, a, tr(TL, a))
        out = ((rim - ep).normalized() * 0.6 + et * 0.8).normalized()
        L_ = 0.7 + 0.25 * random.random()
        toward = (ovary_c - rim).normalized()
        if k == 0 or (rim - ovary_c).length == min((tb.point(TL, 2 * math.pi * j / 22, 1.0) - ovary_c).length for j in range(22)):
            out, L_ = toward, (ovary_c - rim).length * 0.85
        bmesh.ops.create_cone(fbm, cap_ends=True, segments=6, radius1=0.09, radius2=0.03, depth=L_,
                              matrix=Matrix.Translation(rim + out * L_ / 2) @ out.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    mesh_object(nm + '_2', fbm, M['fold'], col)
    # ovary: almond 3 x 1.5 x 1 cm with follicles at different stages bulging from the cortex
    obm = bmesh.new()
    bmesh.ops.create_uvsphere(obm, u_segments=32, v_segments=16, radius=1.0,
                              matrix=Matrix.Translation(ovary_c) @ Matrix.Diagonal((0.75, 0.5, 1.5, 1)) @
                              Matrix.Rotation(0.5 * sx, 4, 'Y'))
    onm = 'ovary_right' if side > 0 else 'ovary_left'
    mesh_object(onm, obm, M['ovary'], col)
    flb = bmesh.new()
    for k in range(7):
        u, v = random.uniform(0, 2 * math.pi), random.uniform(-0.8, 0.8)
        p = ovary_c + Vector((0.72 * math.cos(u) * math.sqrt(1 - v * v), 0.48 * math.sin(u) * math.sqrt(1 - v * v), 1.4 * v))
        bmesh.ops.create_uvsphere(flb, u_segments=12, v_segments=6, radius=random.choice((0.12, 0.18, 0.25, 0.35)),
                                  matrix=Matrix.Translation(p))
    mesh_object(onm + '_1', flb, M['follicle'], col)
    # ovarian ligament: ovary's uterine pole to the uterus just below the cornu
    lg = [ovary_c + G(-sx * 0.6, 0.3, 0.3), G(sx * 3.0, 2.6, -0.2), c + G(-sx * 0.2, -0.6, -0.1)]
    mesh_object('_ovarian_ligament_' + ('right' if side > 0 else 'left'),
                sweep(catmull(lg, 30), lambda i, t: circle(0.12, 10), caps=True, K=10), M['lig'], col)
    info[side] = (ep, et)

# pelvic backdrop: keeps the bus in a dim peritoneal space around the organs
pbm = bmesh.new()
bmesh.ops.create_uvsphere(pbm, u_segments=48, v_segments=24, radius=1.0,
                          matrix=Matrix.Translation(G(0, 0.0, -0.3)) @ Matrix.Diagonal((13.5, 7.0, 11.5, 1)))
bmesh.ops.reverse_faces(pbm, faces=pbm.faces)
mesh_object('_repro_pelvic_backdrop', pbm, M['back'], col)

# Additional clinical histological & pelvic structures inside the textbook chamber
def add_el(name, cg, rg, mat):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1.0,
                              matrix=Matrix.Translation(G(*cg)) @ Matrix.Diagonal((rg[0], rg[2], rg[1], 1.0)))
    return mesh_object(name, bm, mat, col)

add_el('endometrium', (0.0, 1.8, 0.55), (0.75, 0.95, 0.14), M['fold'])
add_el('myometrium', (0.0, 2.0, -0.52), (1.35, 1.65, 0.34), M['endo'])
add_el('ovarian_follicle', (7.7, 2.2, -0.55), (0.36, 0.36, 0.36), M['follicle'])
add_el('corpus_luteum', (7.8, 0.95, -0.45), (0.34, 0.28, 0.28), M['ovary'])
add_el('pelvic_floor_muscles', (0.0, -4.4, 0.2), (3.6, 0.45, 2.4), M['tube'])

# ------------------------------------------------------------------------------------------------ config + export
ep, et = info[1]
sp = ep + et * 2.4 + G(0, 0.3, 0)
save_config('reproductive_tract', {
    'unitScale': UNIT, 'spawn': {'position': gltf(sp), 'lookAt': gltf(ep)}, 'entrances': {}, 'tris': tris(col),
})
export('reproductive_tract', col, UNIT, 'Original geometry (Wanderpaw Omnibus) built to textbook female reproductive tract dimensions')
