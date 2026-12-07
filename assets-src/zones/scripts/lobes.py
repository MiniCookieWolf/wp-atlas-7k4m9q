import bpy, sys
OUT=sys.argv[sys.argv.index('--')+1]
sc=bpy.context.scene
for o in sc.objects:
    if o.type=='MESH': o.hide_render=not o.name.startswith('lung_')
cols=[(0.95,0.55,0.6,1),(0.6,0.8,0.95,1),(0.95,0.85,0.5,1),(0.6,0.9,0.6,1),(0.8,0.6,0.95,1)]
for i,o in enumerate(sorted((x for x in sc.objects if x.name.startswith('lung_')), key=lambda o: o.name)):
    m=bpy.data.materials.new(o.name); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=cols[i%5]
    o.data.materials.clear(); o.data.materials.append(m)
sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=sc.render.resolution_y=700
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.06,0.06,0.08,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.5; sc.world=w
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.ortho_scale=0.35
for n,loc,rot in (('front',(0,-3,1.04),(1.5708,0,0)),('right',(-3,0.03,1.04),(1.5708,0,-1.5708)),('left',(3,0.03,1.04),(1.5708,0,1.5708))):
    cam.location=loc; cam.rotation_euler=rot; sc.render.filepath=OUT+'/lobes_'+n+'.png'; bpy.ops.render.render(write_still=True)
