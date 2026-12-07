import bpy, sys
from mathutils import Vector
OUT=sys.argv[sys.argv.index('--')+1]
SAGITTAL='sagittal' in sys.argv
sc=bpy.context.scene
show={'reproductive_female':(0.86,0.66,0.7,1),'reference_abdomen':(0.95,0.85,0.45,1),'digestive_large_intestine':(0.62,0.5,0.42,1)}
shell=bpy.data.materials.new('shell'); shell.use_nodes=True; b=shell.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value=0.1; shell.diffuse_color=(0.8,0.6,0.45,0.12)
try: shell.surface_render_method='BLENDED'
except Exception: pass
for o in sc.objects:
    if o.type!='MESH': continue
    col=o.users_collection[0].name
    if o.name=='_linda_body': o.data.materials.clear(); o.data.materials.append(shell); continue
    o.hide_render = col not in show or ('reference_abdomen'==col and 'bladder' not in o.name) or (col=='digestive_large_intestine' and 'rectum' not in o.name and SAGITTAL)
    if not o.hide_render:
        m=bpy.data.materials.new(o.name); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=show[col]
        m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.55; m.diffuse_color=show[col]
        o.data.materials.clear(); o.data.materials.append(m)
for o in sc.objects:
    if o.type=='MESH' and o.users_collection[0].name=='linda_reference' and o.name!='_linda_body': o.hide_render=True
sc.render.engine='BLENDER_WORKBENCH'; sc.render.resolution_x=sc.render.resolution_y=600   # light on the GPU
sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='MATERIAL'; sh.show_xray=False
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.9,0.9,0.92,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.7; sc.world=w
for r in ((0.8,0.2,0.6),(-0.6,-0.3,-2.2)):
    l=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); l.data.energy=2.5; l.rotation_euler=r; sc.collection.objects.link(l)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=0.24
VIEWS=(('sagittal',(3,0.0,0.79),(1.5708,0,1.5708)),) if SAGITTAL else (('front',(0,-3,0.79),(1.5708,0,0)),('side',(3,0.0,0.79),(1.5708,0,1.5708)))
for n,loc,rot in VIEWS:
    cam.location=loc; cam.rotation_euler=rot; sc.render.filepath=OUT+'/pelvis_'+n+'.png'; bpy.ops.render.render(write_still=True)
