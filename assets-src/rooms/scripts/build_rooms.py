# C3.5 Exterior rooms (cafeteria, couch lounge, bedroom) from CC0 Kenney packs (Furniture Kit 2.0, Food Kit 2.0;
# see docs/asset-licenses.md section 1) plus simple original shell geometry. Restyled to art-bible section 5.3 and the
# room specs in assets-src/concept/rooms/*.md. Furniture is scaled so the surfaces Linda's poses were fitted to
# (C1.5 placeholders) stay where they were: cafeteria stool top 0.40 / table top 0.58 (front edge z 0.3), sofa seat
# 0.42 (front edge z 0.17, backrest face z -0.24), mattress 0.50 with the pillow at z -0.85.
# Run: blender -b --factory-startup --python assets-src/rooms/scripts/build_rooms.py [-- cafeteria couch sleeping]
# Then: npm run assets:rooms
import bpy, bmesh, sys, re, math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

R = 'H:/AIGame/FurryMagicSchoolBus/'
FUR = R + 'assets-src/rooms/downloads/furniture-kit/Models/GLTF format/'
FOOD = R + 'assets-src/rooms/downloads/food-kit/Models/GLB format/'
LICENSE = ('Furniture/food models: Kenney Furniture Kit 2.0 and Food Kit 2.0 (www.kenney.nl), CC0 1.0; '
           'restyled and assembled for Wanderpaw Omnibus. Room shell, quilt, throw, posters, window: original.')


def Gm(x, y, z):
    """Game/glTF frame (y up, z toward the viewer) -> Blender (z up)."""
    return Vector((x, -z, y))


def hexcol(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c] + [1.0]


def mat(name, hexc, rough=0.7, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.get('room_' + name)
    if m:
        return m
    m = bpy.data.materials.new('room_' + name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexcol(hexc)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = hexcol(emit)
        b.inputs['Emission Strength'].default_value = strength
    return m


def new_scene(room):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new('room_' + room)
    bpy.context.scene.collection.children.link(col)
    return col


def link(o, col):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    col.objects.link(o)


def apply_all(o):
    o.data.transform(o.matrix_world)
    o.matrix_world = Matrix.Identity(4)


def imp(path, name, col, remap=None, default=None):
    """Import a Kenney GLB as one mesh object with transforms applied; remap its material slots by Kenney name."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    new_names = [o.name for o in new]
    meshes = [o for o in new if o.type == 'MESH']
    for o in meshes:  # bake the hierarchy into each mesh
        o.data = o.data.copy()
        o.data.transform(o.matrix_world)
    for o in new:
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    keep = o.name
    for nm in new_names:
        x = bpy.data.objects.get(nm)
        if x is not None and nm != keep:
            bpy.data.objects.remove(x, do_unlink=True)
    o.name = name
    o.data.name = name
    link(o, col)
    if remap is not None:
        for s in o.material_slots:
            key = re.sub(r'\.\d+$', '', s.material.name) if s.material else ''
            s.material = remap.get(key, default or s.material)
    return o


def bbox(o):
    # from the vertices: o.bound_box is cached and goes stale after mesh.transform()
    mw = o.matrix_world
    pts = [mw @ v.co for v in o.data.vertices]
    return (Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]))


def fit(o, size, at, yaw=0.0):
    """Rotate about up by yaw, scale to game-frame size (sx, sy, sz; None = uniform from the others), and put the
    bbox bottom-centre at game point `at`."""
    o.rotation_euler = (0, 0, yaw)
    bpy.context.view_layer.update()
    apply_all(o)
    mn, mx = bbox(o)
    cur = (mx.x - mn.x, mx.z - mn.z, mx.y - mn.y)          # game x, y (up), z extents
    f = [None if s is None else s / c for s, c in zip(size, cur)]
    known = [v for v in f if v is not None]
    u = sum(known) / len(known)
    f = [u if v is None else v for v in f]
    o.data.transform(Matrix.Diagonal((f[0], f[2], f[1], 1)))   # Blender x, y(=-game z), z(=game y)
    mn, mx = bbox(o)
    target = Gm(*at)
    o.data.transform(Matrix.Translation(Vector((target.x - (mn.x + mx.x) / 2, target.y - (mn.y + mx.y) / 2, target.z - mn.z))))
    return o


def ray(o, origin_g, dir_g, dist=10):
    dg = bpy.context.evaluated_depsgraph_get()
    t = BVHTree.FromObject(o, dg)
    d = Gm(*dir_g).normalized()
    hit = t.ray_cast(Gm(*origin_g), d, dist)
    return hit[0]


def box(name, size, at, m, col, bevel=0.0):
    """Axis-aligned box, game-frame size, bbox bottom-centre at `at`."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    o.data.materials.append(m)
    sx, sy, sz = size
    o.data.transform(Matrix.Diagonal((sx, sz, sy, 1)))
    p = Gm(*at)
    o.data.transform(Matrix.Translation(Vector((p.x, p.y, p.z + sy / 2))))
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    return o


def shell(col, floor_m, wall_m, lower_m=None, lower_h=0.0, trim_m=None):
    """Room shell matching the flight bounds (10 x 4 x 10 m, open toward +z where the camera starts)."""
    box('room_floor', (10, 0.04, 10), (0, -0.04, 0), floor_m, col)
    for name, size, at in (('room_wall_back', (10, 4, 0.1), (0, 0, -5.05)),
                           ('room_wall_left', (0.1, 4, 10), (-5.05, 0, 0)),
                           ('room_wall_right', (0.1, 4, 10), (5.05, 0, 0))):
        box(name, size, at, wall_m, col)
    if lower_m:  # wainscoting band + rail
        for name, size, at in (('room_wainscot_back', (10, lower_h, 0.04), (0, 0, -4.98)),
                               ('room_wainscot_left', (0.04, lower_h, 10), (-4.98, 0, 0)),
                               ('room_wainscot_right', (0.04, lower_h, 10), (4.98, 0, 0))):
            box(name, size, at, lower_m, col)
        for name, size, at in (('room_rail_back', (10, 0.05, 0.07), (0, lower_h, -4.96)),
                               ('room_rail_left', (0.07, 0.05, 10), (-4.96, lower_h, 0)),
                               ('room_rail_right', (0.07, 0.05, 10), (4.96, lower_h, 0))):
            box(name, size, at, trim_m or lower_m, col)


def window(col, name, centre, w, h, wall_axis, frame_m, glass_m):
    """Framed window on a wall: wall_axis 'x' (left/right wall, faces x) or 'z' (back wall)."""
    x, y, z = centre
    t = 0.08
    if wall_axis == 'z':
        box(name + '_glass', (w, h, 0.02), (x, y - h / 2, z), glass_m, col)
        for i, (sz, at) in enumerate((((w + 2 * t, t, t), (x, y + h / 2, z)), ((w + 2 * t, t, t), (x, y - h / 2 - t, z)),
                                      ((t, h, t), (x - w / 2 - t / 2, y - h / 2, z)), ((t, h, t), (x + w / 2 + t / 2, y - h / 2, z)),
                                      ((t / 2, h, t / 2), (x, y - h / 2, z + 0.02)), ((w, t / 2, t / 2), (x, y, z + 0.02)))):
            box(name + '_frame%d' % i, sz, at, frame_m, col)
    else:
        box(name + '_glass', (0.02, h, w), (x, y - h / 2, z), glass_m, col)
        s = 1 if x < 0 else -1
        for i, (sz, at) in enumerate((((t, t, w + 2 * t), (x, y + h / 2, z)), ((t, t, w + 2 * t), (x, y - h / 2 - t, z)),
                                      ((t, h, t), (x, y - h / 2, z - w / 2 - t / 2)), ((t, h, t), (x, y - h / 2, z + w / 2 + t / 2)),
                                      ((t / 2, h, t / 2), (x + s * 0.02, y - h / 2, z)), ((t / 2, t / 2, w), (x + s * 0.02, y, z)))):
            box(name + '_frame%d' % i, sz, at, frame_m, col)


def export(room, col):
    root = bpy.data.objects.new('_room_' + room, None)
    col.objects.link(root)
    root['room'] = room
    root['license'] = LICENSE
    for o in col.objects:
        if o is not root:
            o.parent = root
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in col.objects:
        o.select_set(True)
    path = R + 'assets-src/export/room_' + room + '_raw.glb'
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_yup=True, export_extras=True,
                              export_apply=True, export_animations=False, export_cameras=False, export_lights=False)
    bpy.ops.wm.save_as_mainfile(filepath=R + 'assets-src/rooms/' + room + '.blend')
    n = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in col.objects if o.type == 'MESH')
    print('ROOM', room, 'tris', n, '->', path)


# ================================================================================================ cafeteria
def cafeteria():
    col = new_scene('cafeteria')
    birch = mat('birch', '#DFC39B', 0.55)
    oak = mat('cafe_oak', '#A8794F', 0.6)
    brass = mat('brass', '#C4833E', 0.35, 0.7)
    sage = mat('sage', '#B8C8BC', 0.85)
    cream = mat('cream_plaster', '#F4ECE0', 0.9)
    tile = mat('terracotta', '#C98C62', 0.75)
    teal = mat('teal', '#3A7D74', 0.6)
    cushion = mat('cafe_cushion', '#3A7D74', 0.9)
    sky = mat('window_day', '#FFF1D6', 0.2, emit='#FFF1D6', strength=1.6)
    shell(col, tile, cream, sage, 1.0, birch)
    window(col, 'room_window_left', (-4.98, 2.6, 1.0), 2.6, 2.2, 'x', brass, sky)
    window(col, 'room_window_back', (-2.2, 2.6, -4.98), 2.2, 2.2, 'z', brass, sky)
    # Linda's table (top 0.58, front edge z 0.3) and stool (top 0.40)
    fit(imp(FUR + 'table.glb', 'room_table', col, {'wood': birch}), (1.6, 0.58, 0.8), (0, 0, 0.7))
    fit(imp(FUR + 'stoolBar.glb', 'room_stool', col, {'wood': oak, 'carpet': cushion}), (0.42, 0.40, 0.42), (0, 0, -0.05))
    # tray with the lunch on it
    fit(imp(FOOD + 'plate-rectangle.glb', 'room_tray', col, {}, mat('tray', '#F4ECE0', 0.4)), (0.45, 0.025, 0.32), (0, 0.58, 0.62))
    box('room_tray_trim', (0.47, 0.008, 0.34), (0, 0.578, 0.62), teal, col)
    fit(imp(FOOD + 'apple.glb', 'room_apple', col), (0.08, None, None), (0.12, 0.605, 0.66))
    fit(imp(FOOD + 'cup.glb', 'room_cup', col), (0.08, None, None), (-0.13, 0.605, 0.68))
    fit(imp(FOOD + 'glass.glb', 'room_water_glass', col), (0.07, 0.12, None), (0.5, 0.58, 0.55))
    # the sandwich in Linda's raised right hand (pose_cafeteria); not a collider
    s = fit(imp(FOOD + 'sandwich.glb', '_nocollide_sandwich', col), (0.085, None, None), (0, 0, 0))
    mn, mx = bbox(s)
    s.data.transform(Matrix.Translation(Vector((0, 0, -(mx.z - mn.z) / 2))))   # pivot at its centre, like the held prop
    s.matrix_world = Matrix.Translation(Gm(-0.04, 0.84, 0.33)) @ (Matrix.Rotation(0.3, 4, 'X') @ Matrix.Rotation(0.2, 4, 'Z') @ Matrix.Rotation(-0.1, 4, 'Y'))
    apply_all(s)
    # background tables and chairs (depth, out of the approach corridor z 0.3-1.2)
    for i, (x, z) in enumerate(((-2.6, -2.6), (2.4, -2.8), (3.4, 1.6))):
        fit(imp(FUR + 'tableRound.glb', 'room_cafe_table%d' % i, col, {'wood': birch}), (0.9, 0.72, 0.9), (x, 0, z))
        for j, (dx, dz, yaw) in enumerate(((0, -0.7, 0), (0, 0.7, math.pi))):
            fit(imp(FUR + 'chair.glb', 'room_cafe_chair%d_%d' % (i, j), col, {'wood': oak}), (0.45, 0.9, None), (x + dx, 0, z + dz), yaw)
    fit(imp(FUR + 'pottedPlant.glb', 'room_plant', col, {'wood': mat('pot', '#B86A45', 0.7)}), (None, 1.4, None), (-4.4, 0, -4.4))
    fit(imp(FUR + 'pottedPlant.glb', 'room_plant2', col, {'wood': mat('pot', '#B86A45', 0.7)}), (None, 1.1, None), (4.4, 0, -4.4))
    export('cafeteria', col)


# ================================================================================================ couch lounge
def couch():
    col = new_scene('couch')
    mustard = mat('mustard', '#C9913D', 0.95)
    walnut = mat('walnut', '#6E4A30', 0.55)
    oak = mat('lounge_oak', '#B88B5E', 0.65)
    taupe = mat('taupe', '#D8CFC2', 0.9)
    slate = mat('slate_rug', '#344259', 0.95)
    slate2 = mat('slate_rug_border', '#4A5A78', 0.95)
    brass = mat('brass', '#C4833E', 0.35, 0.7)
    shade = mat('lamp_shade', '#F7E6C8', 0.8, emit='#FFDCA8', strength=1.2)
    plum = mat('plum', '#7C536E', 0.95)
    cream = mat('cream', '#F4ECE0', 0.95)
    sky = mat('window_golden', '#FFDCA8', 0.2, emit='#FFDCA8', strength=1.3)
    shell(col, oak, taupe)
    window(col, 'room_window_right', (4.98, 2.5, -1.2), 2.4, 2.0, 'x', walnut, sky)
    # sofa: scale so seat top 0.42, front edge z 0.17, backrest face z -0.24
    sofa = imp(FUR + 'loungeSofa.glb', 'room_sofa', col, {'carpet': mustard, 'wood': walnut}, mustard)
    fit(sofa, (2.2, 0.85, 0.75), (0, 0, 0))
    mn, mx = bbox(sofa)
    seat = ray(sofa, (0, 2, -mn.y - 0.08), (0, -1, 0))           # just behind the front edge
    back = ray(sofa, (0, seat.z + 0.15, 1.5), (0, 0, -1))         # backrest face above the seat
    front_z = -mn.y
    f_up = 0.42 / seat.z
    f_d = (0.17 - (-0.24)) / (front_z - (-back.y))
    sofa.data.transform(Matrix.Diagonal((1, f_d, f_up, 1)))
    mn, mx = bbox(sofa)
    sofa.data.transform(Matrix.Translation(Vector((0, -0.17 - mn.y, 0))))  # front edge (Blender min y = game max z)
    # cushions in cream/plum, throw over the right armrest
    for i, (x, m) in enumerate(((-0.82, plum), (0.82, cream))):
        o = fit(imp(FUR + 'pillow.glb', 'room_cushion%d' % i, col, {'carpet': m}, m), (0.42, 0.4, 0.14), (x, 0.42, -0.2))
    mn, mx = bbox(sofa)
    arm = ray(sofa, (mx.x - 0.08, 3, -0.05), (0, -1, 0))
    ay, ax = arm.z, mx.x
    for i, (sz, at, m) in enumerate((((0.3, 0.03, 0.62), (ax - 0.13, ay, -0.05), plum), ((0.03, ay * 0.6, 0.62), (ax + 0.03, ay * 0.4 + 0.03, -0.05), plum),
                                     ((0.3, 0.032, 0.05), (ax - 0.13, ay + 0.001, 0.2), cream), ((0.3, 0.032, 0.05), (ax - 0.13, ay + 0.001, -0.3), cream))):
        box('room_throw%d' % i, sz, at, m, col)
    # rug, coffee table with a mug (clear of the bus spawn at y 1.0), floor lamp, side table, plant
    fit(imp(FUR + 'rugRectangle.glb', 'room_rug', col, {'carpet': slate, 'carpetDarker': slate2}, slate), (2.8, 0.012, 1.9), (0, 0, 0.75))
    fit(imp(FUR + 'tableCoffee.glb', 'room_coffee_table', col, {'wood': walnut}), (1.1, 0.36, 0.55), (0.25, 0.012, 1.2))
    fit(imp(FOOD + 'mug.glb', 'room_mug', col), (0.1, None, None), (0.5, 0.372, 1.15))
    fit(imp(FUR + 'books.glb', 'room_books', col), (0.24, None, None), (0.0, 0.372, 1.25))
    lamp = imp(FUR + 'lampRoundFloor.glb', 'room_floor_lamp', col, {'metal': brass, 'lamp': shade}, brass)
    fit(lamp, (None, 1.6, None), (1.55, 0, -0.35))
    fit(imp(FUR + 'sideTable.glb', 'room_side_table', col, {'wood': walnut}, walnut), (0.5, 0.5, 0.45), (-1.5, 0, -0.2))
    fit(imp(FUR + 'plantSmall2.glb', 'room_side_plant', col, {'wood': mat('pot', '#B86A45', 0.7)}), (None, 0.3, None), (-1.5, 0.5, -0.2))
    fit(imp(FUR + 'pottedPlant.glb', 'room_plant', col, {'wood': mat('pot', '#B86A45', 0.7)}), (None, 1.3, None), (-2.6, 0, -0.7))
    # framed botanical/anatomy prints above the sofa (abstract colour fields, no text)
    prints = (('#8DAA8B', '#E8DCC0'), ('#C98C62', '#F4ECE0'), ('#5E7FA0', '#E8DCC0'))
    for i, ((a, b), x) in enumerate(zip(prints, (-1.1, 0, 1.1))):
        box('room_print%d_frame' % i, (0.62, 0.8, 0.04), (x, 1.25, -0.98), walnut, col)
        box('room_print%d_mat' % i, (0.52, 0.7, 0.02), (x, 1.3, -0.955), mat('print_bg%d' % i, b, 0.9), col)
        box('room_print%d_art' % i, (0.3, 0.42, 0.01), (x, 1.44, -0.94), mat('print_fg%d' % i, a, 0.9), col)
    # back wall behind the sofa sits close (cosy), pulled in front of the far wall
    box('room_wall_sofa', (10, 4, 0.1), (0, 0, -1.05), taupe, col)
    export('couch', col)


# ================================================================================================ bedroom
def sleeping():
    col = new_scene('sleeping')
    honey = mat('honey_wood', '#8A5E3B', 0.55)
    sheet = mat('sheet', '#F4ECE0', 0.95)
    indigo = mat('twilight_wall', '#3C4A6B', 0.9)
    floor = mat('bed_floor', '#6B4E36', 0.7)
    q1, q2, q3 = mat('quilt_slate', '#344259', 0.95), mat('quilt_amber', '#D98C3E', 0.95), mat('quilt_cream', '#F4ECE0', 0.95)
    curtain = mat('curtain', '#8E9A92', 0.95)
    moon = mat('window_night', '#2E3F66', 0.2, emit='#9BB8EB', strength=0.6)
    glow = mat('nightlight', '#FFC982', 0.4, emit='#FFC982', strength=4.0)
    ring = mat('nightlight_ring', '#E89B2D', 0.4, emit='#E89B2D', strength=1.5)
    shell(col, floor, indigo)
    # bed: mattress top 0.50, 1.2 x 2.2, headboard toward -z
    bed = imp(FUR + 'bedSingle.glb', 'room_bed', col, {'wood': honey, 'metal': honey, 'carpet': sheet, 'carpetWhite': sheet}, honey)
    fit(bed, (1.3, 0.9, 2.3), (0, 0, 0))
    a = ray(bed, (0, 3, -0.95), (0, -1, 0))
    b = ray(bed, (0, 3, 0.95), (0, -1, 0))
    if a and b and a.z < b.z:  # the higher end is the headboard: turn it to -z
        bed.data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
    top = ray(bed, (0.3, 3, 0.0), (0, -1, 0))
    bed.data.transform(Matrix.Diagonal((1, 1, 0.50 / top.z, 1)))
    # pillow (cradles her head at y 0.56-0.67, z -0.85)
    fit(imp(FUR + 'pillowLong.glb', 'room_pillow', col, {'carpet': sheet}, sheet), (0.72, 0.14, 0.36), (0.0, 0.48, -0.85))
    # folded patchwork quilt at the foot (z > 0.3; never clips her tail or legs)
    cols = (q1, q2, q3)
    for i in range(6):
        for j in range(2):
            box('room_quilt_%d_%d' % (i, j), (0.205, 0.06, 0.17), (-0.51 + 0.205 * i, 0.5, 0.835 + 0.17 * j), cols[(i + j * 2) % 3], col)
    # nightstand + planet nightlight
    fit(imp(FUR + 'sideTableDrawers.glb', 'room_nightstand', col, {'wood': honey, 'metal': mat('knob', '#C4833E', 0.35, 0.7)}, honey),
        (0.5, 0.55, 0.42), (-0.95, 0, -0.9))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=0.065, matrix=Matrix.Translation(Gm(-0.95, 0.66, -0.9)))
    me = bpy.data.meshes.new('room_nightlight')
    bm.to_mesh(me)
    o = bpy.data.objects.new('room_nightlight', me)
    col.objects.link(o)
    o.data.materials.append(glow)
    for p in me.polygons:
        p.use_smooth = True
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.11, radius2=0.11, depth=0.008,
                          matrix=Matrix.Translation(Gm(-0.95, 0.66, -0.9)) @ Matrix.Rotation(0.4, 4, 'X'))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.04, radius2=0.03, depth=0.07,
                          matrix=Matrix.Translation(Gm(-0.95, 0.585, -0.9)))
    me = bpy.data.meshes.new('room_nightlight_ring')
    bm.to_mesh(me)
    o = bpy.data.objects.new('room_nightlight_ring', me)
    col.objects.link(o)
    o.data.materials.append(ring)
    # tall curtained window on the back wall, moonlight
    WZ = -1.25   # wall behind the headboard (cosy room depth; the far part of the flight box is closed off)
    box('room_wall_head', (10, 4, 0.1), (0, 0, WZ - 0.05), indigo, col)
    window(col, 'room_window_back', (1.9, 2.5, WZ + 0.02), 1.3, 1.9, 'z', honey, moon)
    for i, x in enumerate((0.95, 2.85)):
        for k in range(5):  # gathered folds
            box('room_curtain%d_%d' % (i, k), (0.12, 2.75, 0.06), (x - 0.24 + 0.12 * k, 0.1, WZ + 0.1 + 0.04 * (k % 2)), curtain, col)
    box('room_curtain_rod', (2.6, 0.04, 0.04), (1.9, 2.87, WZ + 0.12), honey, col)
    # rug, bookcase, desk corner
    fit(imp(FUR + 'rugRounded.glb', 'room_rug', col, {'carpet': mat('bed_rug', '#4A5A78', 0.95), 'carpetDarker': q1}, q1),
        (2.2, 0.012, 1.4), (1.3, 0, 0.6), math.pi / 2)
    fit(imp(FUR + 'bookcaseOpenLow.glb', 'room_bookcase', col, {'wood': honey}, honey), (0.9, 0.9, 0.35), (-2.2, 0, -1.0))
    fit(imp(FUR + 'books.glb', 'room_books', col), (0.3, None, None), (-2.2, 0.9, -1.0))
    fit(imp(FUR + 'pottedPlant.glb', 'room_plant', col, {'wood': mat('pot', '#B86A45', 0.7)}), (None, 1.2, None), (3.4, 0, -0.95))
    export('sleeping', col)


# ================================================================================================ clinic
def clinic():
    col = new_scene('clinic')
    teal_pad = mat('clinic_pad', '#3D8B8A', 0.82)
    linen = mat('clinic_paper', '#F7F7F4', 0.94)
    steel = mat('clinic_steel', '#B8C0C8', 0.32, 0.82)
    cabinet_wood = mat('clinic_oak', '#C29B70', 0.62)
    wall = mat('clinic_wall', '#E6EEEB', 0.90)
    floor = mat('clinic_floor', '#D8D6CF', 0.72)
    screen_emit = mat('clinic_vitals', '#56DFCF', 0.25, emit='#56DFCF', strength=1.8)
    lamp_emit = mat('clinic_lamp_glow', '#FFF7EA', 0.2, emit='#FFF7EA', strength=3.0)
    frost_win = mat('clinic_window', '#E8F6FF', 0.2, emit='#E8F6FF', strength=1.15)
    trim = mat('clinic_trim', '#7E9190', 0.55)
    art_bg = mat('clinic_chart_bg', '#F4ECE0', 0.9)
    art_teal = mat('clinic_chart_a', '#4B9B96', 0.85)
    art_coral = mat('clinic_chart_b', '#D97254', 0.85)

    shell(col, floor, wall)
    window(col, 'room_window_left', (-4.98, 2.3, -0.4), 2.5, 2.1, 'x', trim, frost_win)

    # Central clinical examination table: padded cushion top at y = 0.72, narrow central pedestal so Omnibus flies freely all around & underneath
    box('room_exam_base', (0.48, 0.05, 0.92), (0, 0, 0), steel, col)
    box('room_exam_pedestal', (0.36, 0.54, 0.56), (0, 0.05, 0), steel, col)
    box('room_exam_frame', (0.88, 0.09, 2.10), (0, 0.58, 0.0), steel, col)
    box('room_exam_pad', (0.94, 0.08, 2.16), (0, 0.64, 0.0), teal_pad, col)
    # Crisp medical paper runner along torso/legs and soft clinical headrest pillow
    box('room_exam_paper', (0.64, 0.004, 1.98), (0, 0.72, 0.02), linen, col)
    box('room_exam_headrest', (0.44, 0.05, 0.30), (0, 0.722, -0.78), linen, col)

    # Rolling instrument cart + vital-signs monitor screen on left (well clear of flight lane)
    fit(imp(FUR + 'sideTableDrawers.glb', 'room_med_cart', col, {'wood': steel, 'metal': trim}, steel), (0.52, 0.76, 0.44), (-1.35, 0, -0.35))
    box('room_vitals_chassis', (0.28, 0.22, 0.08), (-1.35, 0.76, -0.42), trim, col)
    box('room_vitals_screen', (0.22, 0.15, 0.015), (-1.35, 0.795, -0.375), screen_emit, col)
    # Clinical rolling stool on right
    fit(imp(FUR + 'stoolBar.glb', 'room_clinic_stool', col, {'wood': teal_pad, 'metal': steel}, steel), (0.40, 0.50, 0.40), (1.28, 0, -0.40))

    # Articulated overhead exam lamp arm anchored cleanly to ceiling/wall at y = 2.45+ (zero collision near Linda)
    box('room_exam_lamp_boom', (0.04, 1.35, 0.04), (0.0, 2.65, -0.25), steel, col)
    box('room_exam_lamp_head', (0.38, 0.06, 0.38), (0.0, 2.52, -0.25), steel, col)
    box('room_exam_lamp_lens', (0.28, 0.02, 0.28), (0.0, 2.505, -0.25), lamp_emit, col)

    # Background medical cabinetry, sink counter & anatomical wall charts along z = -2.35
    WZ = -2.35
    box('room_wall_back', (10, 4, 0.1), (0, 0, WZ - 0.05), wall, col)
    box('room_cabinet_base', (2.6, 0.85, 0.55), (-1.8, 0, WZ + 0.32), cabinet_wood, col)
    box('room_cabinet_top', (2.66, 0.04, 0.59), (-1.8, 0.85, WZ + 0.32), linen, col)
    fit(imp(FUR + 'bookcaseOpenLow.glb', 'room_med_shelf', col, {'wood': cabinet_wood}, cabinet_wood), (0.95, 0.95, 0.38), (1.95, 0, WZ + 0.25))
    fit(imp(FUR + 'pottedPlant.glb', 'room_clinic_plant', col, {'wood': mat('clinic_pot', '#B8734A', 0.7)}), (None, 1.25, None), (3.1, 0, WZ + 0.35))

    for i, x in enumerate((-0.75, 0.75)):
        box('room_chart_frame%d' % i, (0.64, 0.84, 0.03), (x, 1.35, WZ + 0.03), cabinet_wood, col)
        box('room_chart_mat%d' % i, (0.56, 0.74, 0.02), (x, 1.40, WZ + 0.045), art_bg, col)
        box('room_chart_art%d' % i, (0.26, 0.48, 0.015), (x, 1.52, WZ + 0.058), art_teal if i == 0 else art_coral, col)

    export('clinic', col)


rooms = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['cafeteria', 'couch', 'sleeping', 'clinic']
for r in rooms:
    {'cafeteria': cafeteria, 'couch': couch, 'sleeping': sleeping, 'clinic': clinic}[r]()
