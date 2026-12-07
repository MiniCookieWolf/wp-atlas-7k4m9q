# C3.2 Large intestine zone (assets-src/concept/zones/large_intestine.md). Blind cecum -> ileocecal valve (the ileum
# enters the medial wall) -> ascending colon -> right colic flexure -> transverse colon -> left colic flexure ->
# descending colon -> rectal ampulla with three transverse rectal folds, ending blind (no exit; PLAN H-rules).
# Colon wall: haustra (sacculations) between semilunar folds, puckered by three teniae coli bands. 2 cm per unit:
# r 1.0-1.1 = 4-4.4 cm (cecum/ascending), 0.9 transverse, 0.8 descending, 1.05 rectal ampulla. Lengths are shortened
# to a ~19 cm route. BodyParts3D lacks the cecum and sigmoid (see linda_anatomy_fit.md); this zone is original
# geometry to textbook dimensions.
import sys, math
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.02
col = new_scene()
M = {
    'mucosa': material('li_mucosa', '#D87A6D', 0.34), 'cecum': material('li_cecum', '#D2786C', 0.34),
    'haustra': material('li_haustra', '#E6A496', 0.36), 'rectum': material('li_rectum', '#C4685C', 0.32),
    'desc': material('li_descending', '#CF7467', 0.34), 'valve': material('li_valve', '#E59A8B', 0.3),
    'sleeve': material('li_sleeve', '#E3958A', 0.3),
}
V = Vector
ctrl = [G(*p) for p in [
    (1.6, -2.8, 0.0), (1.6, -1.6, 0.0), (1.6, 0.4, 0.1), (1.6, 2.0, 0.2), (1.0, 3.5, 0.6),       # cecum, ascending
    (0.0, 3.2, 1.4), (-1.2, 3.4, 1.0), (-2.4, 3.8, 0.1),                                         # transverse
    (-2.8, 2.2, -0.2), (-2.6, -0.6, -0.3), (-1.8, -2.4, -0.6),                                   # descending
    (-0.8, -3.6, -0.9), (-0.4, -4.9, -1.0)]]                                                      # rectum
tube = Tube(ctrl, step=0.05, K=48)
L = tube.L
S_ICV = 1.35                                    # ileocecal valve height above the start of the cecum
S_HEP = tube.locate(G(1.0, 3.5, 0.6))[0]
S_SPL = tube.locate(G(-2.4, 3.8, 0.1))[0]
S_RECT = tube.locate(G(-1.8, -2.4, -0.6))[0] + 0.6


def base_r(s):
    if s < S_ICV + 0.6: return 1.1
    if s < S_HEP: return 1.1 - 0.1 * smooth01(S_ICV + 0.6, S_ICV + 2, s)
    if s < S_SPL: return 1.0 - 0.1 * smooth01(S_HEP - 0.5, S_HEP + 0.5, s)
    if s < S_RECT - 0.5: return 0.9 - 0.1 * smooth01(S_SPL, S_SPL + 1.5, s)
    return 0.8 + 0.25 * smooth01(S_RECT - 0.5, S_RECT + 0.6, s) - 0.3 * smooth01(L - 0.9, L, s)


TENIAE = [0.0, 2 * math.pi / 3, 4 * math.pi / 3]


def tenia(a):
    return max(0.0, 1 - min(abs(math.atan2(math.sin(a - t), math.cos(a - t))) for t in TENIAE) / 0.17)


def haustral(s, a):
    """Sacculation (bulge between folds), semilunar fold crest, tenia band. Returns (dr factor, fold, tenia)."""
    if not (S_ICV + 0.3 < s < S_RECT - 0.3):
        return 0.0, 0.0, 0.0
    period = 0.85
    f = (s - S_ICV) / period
    frac = f - math.floor(f)
    te = tenia(a)
    bulge = math.sin(math.pi * frac) ** 1.4 * (1 - te)
    d = min(frac, 1 - frac) * period / 0.07
    # semilunar folds span between two teniae (crescents), not full rings
    seg = (a % (2 * math.pi / 3)) / (2 * math.pi / 3)
    fold = math.exp(-d * d) * math.sin(math.pi * seg) ** 0.5
    return 0.13 * bulge - 0.2 * fold, fold, te


RECTAL_FOLDS = [(S_RECT + 0.5, 0.0), (S_RECT + 1.2, math.pi), (S_RECT + 1.9, 0.3)]


def rectal(s, a):
    best = 0.0
    for fs, fa in RECTAL_FOLDS:
        d = (s - fs) / 0.12
        c = math.cos(a - fa)
        if c > -0.1:
            best = max(best, 0.32 * math.exp(-d * d) * smooth01(-0.1, 0.4, c))
    return best


# ileocecal opening on the medial wall (toward the midline, zone -x)
pp, pt, pn, pb = tube.at(S_ICV)
want = G(-1, 0, 0.2).normalized()
A_ICV = math.atan2(want.dot(pb), want.dot(pn))
hole_c = tube.point(S_ICV, A_ICV, base_r(S_ICV))
D = (hole_c - pp).normalized()
HOLE_R = 0.34


def r(s, a):
    dr, fold, te = haustral(s, a)
    return base_r(s) * (1 + dr) - 0.02 * te - rectal(s, a)


def part(s, a):
    if (tube.point(s, a, base_r(s)) - hole_c).length < HOLE_R:
        return None
    if s < S_ICV - 0.45: return 'cecum'
    if s > S_RECT: return 'rectum'
    dr, fold, te = haustral(s, a)
    if (fold > 0.3 or te > 0.3) and s < S_SPL: return 'haustra'
    if s < S_HEP: return 'asc' if s > S_ICV + 0.45 else 'cecum'
    if s < S_SPL: return 'trans'
    return 'desc'


parts = tube.build(r, part)
dome_cap(tube, 0.0, 0.9, lambda a: base_r(0.0), parts['cecum'], forward=False)       # blind cecal pouch
objects_from(parts, {
    'cecum': ('cecum', M['cecum']), 'rectum': ('rectum', M['rectum']), 'haustra': ('haustra_of_colon', M['haustra']),
    'asc': ('ascending_colon', M['mucosa']), 'trans': ('transverse_colon', M['mucosa']),
    'desc': ('_li_descending_colon', M['desc'])}, col)

# Distal rear-end anal exit sleeve so the Omnibus can fly cleanly out the end of the digestive tract
p_end, t_end, _, _ = tube.at(L)
r_end = base_r(L)
exit_pts = [p_end + t_end * (-0.05 + 1.25 * i / 16) for i in range(17)]
exit_bm = sweep(
    exit_pts,
    lambda i, t: circle(r_end * (1.0 - 0.44 * math.sin(min(1.0, t * 1.1) * math.pi * 0.72)), 28),
    up=UP,
    caps=False,
    K=28,
)
bmesh.ops.reverse_faces(exit_bm, faces=exit_bm.faces)
mesh_object('_li_sleeve_exit', exit_bm, M['sleeve'], col)
e_rear = p_end + t_end * 0.85

# ileocecal sleeve (same real size as the small intestine's: r 0.375) and the bilabial valve around the slit
sl = [hole_c - D * 0.1 + D * (1.6 * i / 20) for i in range(21)]
mesh_object('_li_sleeve_ileocecal', sweep(sl, lambda i, t: circle(0.375, 24), caps=False, K=24), M['sleeve'], col)
vbm = bmesh.new()
wdir = D.cross(pt).normalized()
for sgn in (1, -1):
    # each lip: a unit sphere squashed into a shelf (thin along the gut, long around the wall, short into the lumen),
    # one either side of the slit; the slit between them stays open (0.34 wide) for the bus
    c = hole_c - D * 0.12 + pt * sgn * 0.3
    made = bmesh.ops.create_uvsphere(vbm, u_segments=24, v_segments=12, radius=1.0)['verts']
    for v in made:
        x, y, z = v.co
        v.co = c + pt * x * 0.13 + wdir * y * 0.5 + D * z * 0.2
mesh_object('ileocecal_valve', vbm, M['valve'], col)

# ------------------------------------------------------------------------------------------------ config + export
e_ile = hole_c + D * 0.9
sp = tube.at(S_ICV + 0.9)[0]
look = tube.at(S_ICV + 3.0)[0]
save_config('large_intestine', {
    'unitScale': UNIT, 'spawn': {'position': gltf(sp), 'lookAt': gltf(look)},
    'entrances': {
        'large_intestine_to_small_intestine': {'position': gltf(e_ile), 'radius': 0.32},
        'large_intestine_to_exterior': {'position': gltf(e_rear), 'radius': 0.4},
    },
    'axes': {'ileocecal_out': gltf(D)}, 'tris': tris(col), 'path_units': round(L, 2),
})
export('large_intestine', col, UNIT, 'Original geometry (Wanderpaw Omnibus) built to textbook large-intestine dimensions')
