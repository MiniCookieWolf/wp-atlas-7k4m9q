# C3.2 Small intestine zone (assets-src/concept/zones/small_intestine.md): pyloric sleeve -> duodenal bulb ->
# C-loop (superior, descending with the major duodenal papilla, horizontal, ascending) -> duodenojejunal flexure ->
# jejunum (tall, dense plicae circulares carpeted with villi) -> ileum (sparser folds, Peyer's patches) -> ileocecal
# sleeve. Real lumen sizes at 2 cm per unit (r 0.6 = 2.4 cm duodenum/jejunum, r 0.5 = 2 cm ileum); the whole organ
# (~3-6 m) is shown as a representative ~13 cm route, which the spec allows.
# Sleeves: pyloric r 0.35 (same as the stomach's), ileocecal r 0.375 (same as the large intestine's), biliary r 0.2
# (4 mm; the hepatobiliary zone's sleeve is the same real size at its own scale).
import sys, math, random
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.02
random.seed(7)
col = new_scene()
M = {
    'sleeve': material('si_sleeve', '#E88B7D', 0.28), 'duo': material('si_duodenum', '#E88B7D', 0.3),
    'jej': material('si_jejunum', '#F0A899', 0.34), 'ile': material('si_ileum', '#E3958A', 0.32),
    'plicae': material('si_plicae', '#F4B3A5', 0.36), 'villi': material('si_villi', '#F7C0B2', 0.55),
    'peyer': material('si_peyer', '#E2C298', 0.45), 'papilla': material('si_papilla', '#D9AD4E', 0.3),
    'bile': material('si_bile_sleeve', '#C4A24A', 0.3),
}
V = Vector
ctrl = [V(p) for p in [
    (-2.3, 1.8, 0.4), (-1.3, 1.8, 0.4), (-0.4, 1.9, 0.3), (0.7, 1.75, 0.1), (1.3, 0.9, 0.0), (1.35, -0.2, 0.0),
    (1.0, -1.35, 0.05), (-0.1, -1.75, 0.2), (-1.2, -1.3, 0.2), (-1.6, -0.2, 0.3),                # duodenum
    (-1.2, 0.6, 1.6), (0.1, 0.9, 2.3), (1.5, 0.3, 2.1), (1.5, -0.9, 2.6), (0.2, -1.4, 3.3),        # jejunum
    (-1.3, -0.6, 3.6), (-1.2, 0.8, 4.5), (0.2, 1.0, 5.2), (1.4, 0.0, 5.0), (1.7, -1.3, 4.4),        # ileum
    (1.7, -2.4, 4.2), (1.7, -3.4, 4.2)]]
tube = Tube([G(*p) for p in ctrl], step=0.045, K=40)
L = tube.L
S_PYL_END = 1.0            # pyloric sleeve (1 unit, centred on the entrance at s = 0.5)
S_BULB = 2.2
S_DUO_END = tube.locate(G(-1.6, -0.2, 0.3))[0]
S_JEJ_END = tube.locate(G(-1.3, -0.6, 3.6))[0]
S_ILE_SLEEVE = L - 1.0
S_PAPILLA = tube.locate(G(1.35, -0.2, 0.0))[0]


def base_r(s):
    if s < S_PYL_END: return 0.35
    if s < S_BULB: return 0.35 + 0.3 * smooth01(S_PYL_END, S_PYL_END + 0.6, s) - 0.05 * smooth01(S_BULB - 0.5, S_BULB, s)
    if s < S_JEJ_END: return 0.6
    if s < S_ILE_SLEEVE - 0.6: return 0.6 - 0.1 * smooth01(S_JEJ_END, S_JEJ_END + 2, s)
    return 0.5 - 0.125 * smooth01(S_ILE_SLEEVE - 0.6, S_ILE_SLEEVE, s)


# plicae circulares: crescentic / circular shelves; per-fold phase + coverage so some are partial crescents
folds = []
s = S_BULB + 0.4
while s < S_ILE_SLEEVE - 0.4:
    if s < S_DUO_END: gap, h = 0.3, 0.09
    elif s < S_JEJ_END: gap, h = 0.21, 0.13
    else: gap, h = 0.5, 0.05 * (1 - smooth01(S_JEJ_END, S_ILE_SLEEVE - 0.5, s))
    folds.append((s, h, random.uniform(0, 2 * math.pi), random.choice((0.55, 0.75, 1.0, 1.0))))
    s += gap * random.uniform(0.85, 1.15)
fold_s = [f[0] for f in folds]


def fold_at(s, a):
    """Height of the plica covering (s, a), and whether this is its crest."""
    import bisect
    j = bisect.bisect_left(fold_s, s)
    best = 0.0
    for f in folds[max(0, j - 2): j + 2]:
        fs, h, ph, cover = f
        d = (s - fs) / 0.06
        ang = math.cos(a - ph)
        if cover < 1 and ang < 1 - 2 * cover:
            continue
        taper = 1.0 if cover >= 1 else smooth01(1 - 2 * cover, 1 - 2 * cover + 0.4, ang)
        best = max(best, h * math.exp(-d * d) * taper)
    return best


# Peyer's patches: oval lymphoid plaques on the antimesenteric wall (a ~ pi) of the ileum
patches = [(s, math.pi + random.uniform(-0.3, 0.3)) for s in
           [S_JEJ_END + 1.2 + 1.3 * k for k in range(int((S_ILE_SLEEVE - S_JEJ_END - 2) / 1.3))]]


def peyer(s, a):
    for ps, pa in patches:
        d = ((s - ps) / 0.45) ** 2 + (math.atan2(math.sin(a - pa), math.cos(a - pa)) / 0.5) ** 2
        if d < 1:
            return 1 - d
    return 0.0


# major duodenal papilla on the posteromedial wall of the descending duodenum; the biliary duct leaves through it
pp, pt, pn, pb = tube.at(S_PAPILLA)
want = G(-1, 0, -0.6).normalized()
A_PAP = math.atan2(want.dot(pb), want.dot(pn))
hole_c = tube.point(S_PAPILLA, A_PAP, base_r(S_PAPILLA))
D = (hole_c - pp).normalized()
HOLE_R = 0.17


def r(s, a):
    return base_r(s) - fold_at(s, a) - 0.035 * peyer(s, a)


def part(s, a):
    if (tube.point(s, a, base_r(s)) - hole_c).length < HOLE_R:
        return None
    if s < S_PYL_END: return 'sl_pyl'
    if s > S_ILE_SLEEVE: return 'sl_ile'
    if fold_at(s, a) > 0.04 and s < S_JEJ_END: return 'plicae'
    if s < S_DUO_END: return 'duo'
    if s < S_JEJ_END: return 'jej'
    return 'peyer' if peyer(s, a) > 0.05 else 'ile'


parts = tube.build(r, part)
objects_from(parts, {
    'sl_pyl': ('_si_sleeve_pylorus', M['sleeve']), 'sl_ile': ('_si_sleeve_ileocecal', M['sleeve']),
    'plicae': ('plicae_circulares', M['plicae']), 'duo': ('duodenum', M['duo']), 'jej': ('jejunum', M['jej']),
    'ile': ('ileum', M['ile']), 'peyer': ('ileum_1', M['peyer'])}, col)

# biliary sleeve: a 4 mm duct through the papilla (starts slightly inside the lumen so there is no gap)
duct_pts = [hole_c - D * 0.08 + D * (1.5 * i / 20) for i in range(21)]
dbm = sweep(duct_pts, lambda i, t: circle(0.2, 20), caps=False, K=20)
mesh_object('_si_sleeve_biliary', dbm, M['bile'], col)
# papilla: hooded mucosal mound ringing the opening
pbm = bmesh.new()
bmesh.ops.create_cone(pbm, cap_ends=False, segments=28, radius1=0.38, radius2=0.2, depth=0.16,
                      matrix=Matrix.Translation(hole_c - D * 0.07) @ (-D).to_track_quat('Z', 'Y').to_matrix().to_4x4())
mesh_object('major_duodenal_papilla', pbm, M['papilla'], col)

# intestinal villi: velvety tufts crowning the jejunal plicae
vbm = bmesh.new()
for fs, h, ph, cover in folds:
    if not (S_DUO_END - 1 < fs < S_JEJ_END + 1):
        continue
    for _ in range(26):
        a = ph + random.uniform(-math.pi, math.pi) * cover
        rr = base_r(fs) - fold_at(fs, a) + 0.005
        if rr > base_r(fs) - 0.03:
            continue
        p = tube.point(fs + random.uniform(-0.03, 0.03), a, rr)
        inward = (tube.at(fs)[0] - p).normalized()
        q = inward.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(vbm, cap_ends=False, segments=4, radius1=0.018, radius2=0.004, depth=0.07,
                              matrix=Matrix.Translation(p + inward * 0.03) @ q)
mesh_object('intestinal_villi', vbm, M['villi'], col)

# ------------------------------------------------------------------------------------------------ config + export
sp = tube.at(S_BULB + 0.4)[0]
look = tube.at(S_BULB + 2.2)[0]
e_pyl = tube.at(0.5)[0]
e_ile = tube.at(L - 0.5)[0]
e_bil = hole_c + D * 0.9
save_config('small_intestine', {
    'unitScale': UNIT, 'spawn': {'position': gltf(sp), 'lookAt': gltf(look)},
    'entrances': {'small_intestine_to_stomach': {'position': gltf(e_pyl), 'radius': 0.3},
                  'small_intestine_to_hepatobiliary': {'position': gltf(e_bil), 'radius': 0.18},
                  'small_intestine_to_large_intestine': {'position': gltf(e_ile), 'radius': 0.32}},
    'axes': {'pylorus_out': gltf(-tube.at(0.5)[1]), 'ileocecal_out': gltf(tube.at(L - 0.5)[1]), 'biliary_out': gltf(D)},
    'tris': tris(col), 'path_units': round(L, 2), 'folds': len(folds),
})
export('small_intestine', col, UNIT, 'Original geometry (Wanderpaw Omnibus) built to textbook small-intestine dimensions')
