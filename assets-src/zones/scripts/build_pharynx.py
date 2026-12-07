# C3.2 Pharynx zone: the canid crossroads (nasopharynx / oropharynx / laryngopharynx), per
# assets-src/concept/zones/pharynx.md. Modeled from scratch (canid head; BodyParts3D is human).
# Run: blender -b --factory-startup --python assets-src/zones/scripts/build_pharynx.py
# Four sleeves (PLAN 4.2): mouth (same arched ovoid as the mouth's fauces sleeve), nasal cavity, esophagus (same real
# size as the esophagus zone's top sleeve: 7.5 mm radius) and trachea (laryngeal inlet). Canid: no uvula.
import sys, math
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from zone_lib import *

UNIT = 0.016
col = new_scene()
M = {
    'oro': material('ph_oro', '#E88B7D', 0.24), 'laryngo': material('ph_laryngo', '#C96559', 0.24),
    'naso': material('ph_naso', '#F09CA8', 0.28), 'sleeve_m': material('ph_sleeve_mouth', '#D47568', 0.22),
    'sleeve_n': material('ph_sleeve_nasal', '#E68C96', 0.26), 'sleeve_e': material('ph_sleeve_eso', '#C96559', 0.26),
    'sleeve_t': material('ph_sleeve_tra', '#F09CA8', 0.3), 'palate': material('ph_soft_palate', '#E3907F', 0.26),
    'tonsil': material('ph_tonsil', '#C9A08C', 0.4), 'epiglottis': material('ph_epiglottis', '#F2A9B3', 0.18),
}

# ------------------------------------------------------------------------------------------------ sleeves (game frame)
def gv(x, y, z): return G(x, y, z)


SLEEVES = {  # id: entrance centre, outward axis, radius, cross-section
    'mouth': (gv(0, 1.35, 1.4), gv(0, 0, 1), None),
    'nasal': (gv(0, 2.1, 0.6), gv(0, 0.8, 0.6).normalized(), 0.42),
    'esophagus': (gv(0, -1.9, -0.45), gv(0, -1, -0.35).normalized(), 0.47),   # 0.47 x 1.6 cm = 7.5 mm, as the esophagus
    'trachea': (gv(0, -1.7, 0.45), gv(0, -1, 0.35).normalized(), 0.35),
}
solids = [ellipsoid(gv(0, 0.45, 0.05), 0.9, 1.95, 0.75, col, 48),
          ellipsoid(gv(0, 1.15, 0.45), 0.85, 0.62, 0.62, col, 40)]
for key, (c, a, r) in SLEEVES.items():
    inner, outer = c - a * 0.95, c + a * 0.5
    if key == 'mouth':
        pts = [inner.lerp(outer, i / 20) for i in range(21)]
        solids.append(solid_from(sweep(pts, lambda i, t: arched_ovoid(1.1, 0.95, 48, 0.85), up=UP, caps=True, K=48), col))
    else:
        solids.append(cylinder((inner + outer) / 2, a, r, (outer - inner).length, col, 40))
cav = union_remesh(solids, 0.045, 6)
ends = []
for key, (c, a, r) in SLEEVES.items():
    ends.append((c + a * 0.5, a, (0.58 if key == 'mouth' else r)))
open_ends(cav, ends)


def crypts(co, n):
    return 0.0, 0.0


relief(cav, crypts, 1)
decimate(cav, 26000)
cut_planes(cav, [(gv(0, 1.75, 0), UP), (gv(0, 0.35, 0), UP)] + [sleeve_cut(e, a) for e, a, r in SLEEVES.values()])


def part_of(c, tag):
    for key, (e, a, r) in SLEEVES.items():
        d = c - e
        along = d.dot(a)
        rad = (d - a * along).length
        if along > -0.5 + 1e-3 and rad < (0.62 if key == 'mouth' else r + 0.12):
            return 'sleeve_' + key
    gy = c.z
    if gy > 1.75: return 'naso'
    if gy > 0.35: return 'oro'
    return 'laryngo'


split_parts(cav, col, part_of, {
    'sleeve_mouth': ('_sleeve_mouth', M['sleeve_m']), 'sleeve_nasal': ('_sleeve_nasal', M['sleeve_n']),
    'sleeve_esophagus': ('_sleeve_esophagus', M['sleeve_e']), 'sleeve_trachea': ('_sleeve_trachea', M['sleeve_t']),
    'naso': ('nasopharynx', M['naso']), 'oro': ('oropharynx', M['oro']), 'laryngo': ('laryngopharynx', M['laryngo'])})


# ------------------------------------------------------------------------------------------------ sheets (palate, epiglottis)
def sheet(fn, nu, nv, thick, name, mat):
    """Two-sided thin plate from fn(u in -1..1, v in 0..1) -> (point, normal-ish)."""
    bm = bmesh.new()
    grid = [[None] * (nv + 1) for _ in range(nu + 1)]
    back = [[None] * (nv + 1) for _ in range(nu + 1)]
    for i in range(nu + 1):
        for j in range(nv + 1):
            u, v = -1 + 2 * i / nu, j / nv
            p, n = fn(u, v)
            grid[i][j] = bm.verts.new(p + n * thick / 2)
            back[i][j] = bm.verts.new(p - n * thick / 2)
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            bm.faces.new((back[i][j + 1], back[i + 1][j + 1], back[i + 1][j], back[i][j]))
    for i in range(nu):  # rims
        for j in (0, nv):
            bm.faces.new((grid[i][j], back[i][j], back[i + 1][j], grid[i + 1][j]))
    for j in range(nv):
        for i in (0, nu):
            bm.faces.new((grid[i][j], grid[i][j + 1], back[i][j + 1], back[i][j]))
    return mesh_object(name, bm, mat, col)


def palate(u, v):
    # continues the mouth sleeve's roof back to z = 0.30, leaving a wide-open pharyngeal isthmus (z -0.65..+0.30)
    # so flight & Autopilot transition effortlessly between nasal_cavity, mouth, esophagus, and trachea!
    z = 0.95 - 0.65 * v
    y = 1.68 - 0.16 * v ** 1.4 + 0.05 * (1 - u * u)
    return gv(0.64 * u * (1 - 0.15 * v), y, z), UP


sheet(palate, 24, 14, 0.07, 'soft_palate', M['palate'])


def epiglottis(u, v):
    base, tip = gv(0, -1.08, 0.48), gv(0, -0.36, 0.28)
    p = base.lerp(tip, v)
    w = 0.21 * math.sin(math.pi * (0.12 + 0.82 * v)) ** 0.7
    p = p + gv(w * u, 0, 0) + gv(0, 0, -0.09 * u * u - 0.05 * math.sin(math.pi * v))
    n = (tip - base).cross(G(1, 0, 0)).normalized()
    return p, n


sheet(epiglottis, 14, 18, 0.045, 'epiglottis', M['epiglottis'])

# palatine tonsils: pitted ovoid cushions in the lateral fossae
tbm = bmesh.new()
for side in (1, -1):
    bmesh.ops.create_uvsphere(tbm, u_segments=24, v_segments=14, radius=1.0,
                              matrix=Matrix.Translation(gv(side * 0.8, 1.05, 0.5)) @ Matrix.Diagonal((0.15, 0.13, 0.2, 1)))
for v in tbm.verts:  # crypts: small pits
    n = noise.noise(v.co * 18)
    if n > 0.35:
        c = gv(math.copysign(0.8, v.co.x), 1.05, 0.5)
        v.co = c + (v.co - c) * 0.88
mesh_object('palatine_tonsil', tbm, M['tonsil'], col)

# auditory (Eustachian) tube orifices: small rims on the nasopharynx walls (part of the nasopharynx)
obm = bmesh.new()
for side in (1, -1):
    bmesh.ops.create_cone(obm, cap_ends=False, segments=16, radius1=0.09, radius2=0.06, depth=0.05,
                          matrix=Matrix.Translation(gv(side * 0.55, 2.05, -0.05)) @ G(side, 0, 0).to_track_quat('Z', 'Y').to_matrix().to_4x4())
mesh_object('nasopharynx_1', obm, M['naso'], col)

# ------------------------------------------------------------------------------------------------ config + export
spawn, look = gv(0, 1.2, 0.9), gv(0, -0.4, -0.2)
cfg = {'unitScale': UNIT, 'spawn': {'position': gltf(spawn), 'lookAt': gltf(look)}, 'entrances': {}, 'tris': tris(col)}
for key, eid, rr in (('mouth', 'pharynx_to_mouth', 0.45), ('nasal', 'pharynx_to_nasal', 0.4),
                     ('esophagus', 'pharynx_to_esophagus', 0.4), ('trachea', 'pharynx_to_trachea', 0.32)):
    cfg['entrances'][eid] = {'position': gltf(SLEEVES[key][0]), 'radius': rr}
save_config('pharynx', cfg)
export('pharynx', col, UNIT, 'Original geometry (Wanderpaw Omnibus), canid pharynx modeled from red fox references')
