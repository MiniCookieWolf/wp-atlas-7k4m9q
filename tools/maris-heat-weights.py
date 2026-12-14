# Blender (headless) half of tools/build-maris-rig.mjs clinic: skin Maris's clinic body to her skeleton with
# Blender's automatic (bone heat) weights, which follow the surface instead of the old position bands.
# Run by the rig builder:  blender -b --factory-startup -P tools/maris-heat-weights.py -- in.json out.bin
# in.json: {verts:[x,y,z,...] (glTF metres), tris:[i,j,k,...], bones:[{name,parent,head,tail,deform}]}
# out.bin: per vertex 4 × uint16 bone index (order of `bones`) then 4 × float32 weight (sums to 1, or 0 when
# heat found no solution for that island; the builder falls back to its band weights there).
import bpy, sys, json, struct, time

args = sys.argv[sys.argv.index('--') + 1:]
data = json.load(open(args[0]))
SCALE = 1 / 30.3  # work at human size; bone heat is tuned for metre-scale characters
VOXEL = 0.01  # proxy resolution at that size; finer proxies keep hollow shells the solver cannot handle

t0 = time.time()
V = data['verts']
verts = [(V[i] * SCALE, -V[i + 2] * SCALE, V[i + 1] * SCALE) for i in range(0, len(V), 3)]  # glTF → Blender axes
T = data['tris']
mesh = bpy.data.meshes.new('body')
mesh.from_pydata(verts, [], [tuple(T[i:i + 3]) for i in range(0, len(T), 3)])
mesh.update()
mesh.validate()
body = bpy.data.objects.new('body', mesh)
bpy.context.scene.collection.objects.link(body)

arm_data = bpy.data.armatures.new('rig')
arm = bpy.data.objects.new('rig', arm_data)
bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
conv = lambda p: (p[0] * SCALE, -p[2] * SCALE, p[1] * SCALE)
for b in data['bones']:
    e = arm_data.edit_bones.new(b['name'])
    e.head, e.tail = conv(b['head']), conv(b['tail'])
    e.use_deform = b['deform']
for b in data['bones']:
    if b['parent']:
        arm_data.edit_bones[b['name']].parent = arm_data.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')

# Tripo surfaces are not watertight, which defeats the heat solver. Weight a voxel-remeshed (closed) proxy,
# then transfer its weights to the real surface by nearest-face interpolation.
proxy = bpy.data.objects.new('proxy', mesh.copy())
bpy.context.scene.collection.objects.link(proxy)
rm = proxy.modifiers.new('remesh', 'REMESH')
rm.mode, rm.voxel_size, rm.use_remove_disconnected = 'VOXEL', VOXEL, True
bpy.context.view_layer.objects.active = proxy
bpy.ops.object.modifier_apply(modifier='remesh')
print('proxy vertices', len(proxy.data.vertices))
bpy.ops.object.select_all(action='DESELECT')
proxy.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for g in proxy.vertex_groups:
    body.vertex_groups.new(name=g.name)
dt = body.modifiers.new('weights', 'DATA_TRANSFER')
dt.object, dt.use_vert_data = proxy, True
dt.data_types_verts = {'VGROUP_WEIGHTS'}
dt.vert_mapping = 'POLYINTERP_NEAREST'
dt.layers_vgroup_select_src, dt.layers_vgroup_select_dst = 'ALL', 'NAME'
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier='weights')

names = [b['name'] for b in data['bones']]
index = {g.index: names.index(g.name) for g in body.vertex_groups}
out = bytearray()
empty = 0
for v in mesh.vertices:
    w = sorted(((g.weight, index[g.group]) for g in v.groups if g.weight > 1e-4), reverse=True)[:4]
    total = sum(x for x, _ in w)
    if total <= 0:
        empty += 1
        w, total = [], 1
    w += [(0.0, 0)] * (4 - len(w))
    out += struct.pack('<4H', *[j for _, j in w]) + struct.pack('<4f', *[x / total for x, _ in w])
open(args[1], 'wb').write(out)
print(f'maris heat weights: {len(mesh.vertices)} vertices, {empty} without a solution, {time.time() - t0:.1f} s')
