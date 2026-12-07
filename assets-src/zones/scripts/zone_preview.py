# Cutaway preview of an exported zone GLB: from outside with backface culling, so you see the inner walls.
import bpy, sys, math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; glb,out=a[0],a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.render.resolution_x=900; sc.render.resolution_y=700
sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='MATERIAL'; sh.show_backface_culling=True; sh.show_cavity=True
for m in bpy.data.materials:
    try: m.diffuse_color=m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
    except Exception: pass
    m.use_backface_culling=True
meshes=[o for o in sc.objects if o.type=='MESH']
lo=Vector([min((o.matrix_world@Vector(c))[i] for o in meshes for c in o.bound_box) for i in range(3)])
hi=Vector([max((o.matrix_world@Vector(c))[i] for o in meshes for c in o.bound_box) for i in range(3)])
ctr=(lo+hi)/2; size=max(hi-lo)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=size*1.1
w=bpy.data.worlds.new('w'); sc.world=w; w.color=(0.11,0.15,0.21)
for n,d in (('front',Vector((0,-1,0))),('side',Vector((1,0,0)))):
    cam.location=ctr-d*size*3; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cam.data.clip_end=size*10
    sc.render.filepath=out+'_'+n+'.png'; bpy.ops.render.render(write_still=True)
# Optional inside view: -- glb out ex ey ez tx ty tz  (game/glTF frame: y up, +z toward the viewer)
if len(a) >= 8:
    e = [float(v) for v in a[2:5]]; t = [float(v) for v in a[5:8]]
    E = Vector((e[0], -e[2], e[1])); T = Vector((t[0], -t[2], t[1]))
    for m in bpy.data.materials: m.use_backface_culling = False
    sh.show_backface_culling = False
    cam.data.type = 'PERSP'; cam.data.lens = 18; cam.data.clip_start = 0.01; cam.data.clip_end = size * 10
    cam.location = E; cam.rotation_euler = (T - E).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = out + '_inside.png'; bpy.ops.render.render(write_still=True)
