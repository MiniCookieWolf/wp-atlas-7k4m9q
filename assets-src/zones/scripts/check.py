import bpy, json, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=sys.argv[sys.argv.index('--')+1]
dg=bpy.context.evaluated_depsgraph_get()
lin=bpy.data.objects['_linda_body']
m=lin.evaluated_get(dg).to_mesh(); m.transform(lin.matrix_world)
t=BVHTree.FromPolygons([v.co.copy() for v in m.vertices],[p.vertices[:] for p in m.polygons])
res={}
for col in bpy.data.collections:
    if col.name=='linda_reference': continue
    tot=out=0; worst=0
    for o in col.objects:
        for v in list(o.data.vertices)[::7]:
            p=o.matrix_world@v.co; loc,n,i,d=t.find_nearest(p)
            tot+=1
            if (p-loc).dot(n)>0: out+=1; worst=max(worst,d)
    res[col.name]=[tot,out,round(worst*1000,1)]
print('JSON'+json.dumps(res))
# --- render: Linda as faint x-ray shell, organs coloured per system ---
sc=bpy.context.scene
sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x,sc.render.resolution_y=900,1100
sc.render.film_transparent=False
w=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.06,0.06,0.08,1); sc.world=w
def mat(name,rgba,alpha=1.0):
    mt=bpy.data.materials.new(name); mt.use_nodes=True
    b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=rgba; b.inputs['Alpha'].default_value=alpha
    b.inputs['Roughness'].default_value=0.5
    try: mt.surface_render_method='BLENDED'
    except Exception: mt.blend_method='BLEND'
    return mt
shell=mat('shell',(0.9,0.55,0.3,1),0.12)
for o in bpy.data.collections['linda_reference'].objects:
    if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(shell)
C={'digestive':(1.0,0.6,0.45,1),'respiratory':(0.55,0.8,1.0,1),'circulatory':(0.85,0.1,0.15,1),'reference':(0.7,0.7,0.5,1)}
for col in bpy.data.collections:
    k=col.name.split('_')[0]
    if k in C:
        mt=mat(col.name,C[k],0.35 if k=='reference' else 1.0)
        for o in col.objects: o.data.materials.clear(); o.data.materials.append(mt)
l=bpy.data.objects.new('key',bpy.data.lights.new('key','SUN')); l.data.energy=3; l.rotation_euler=(0.7,0.2,0.6); sc.collection.objects.link(l)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=0.75
C['nervous']=(0.75,0.6,0.95,1)
for col in bpy.data.collections:
    if col.name=='nervous_brain':
        mt=mat('nerv',C['nervous'])
        for o in col.objects: o.data.materials.clear(); o.data.materials.append(mt)
VIEWS=[('front',(0,-3,0.98),(1.5708,0,0),0.75),('side',(3,0.03,0.98),(1.5708,0,1.5708),0.75),('head_side',(3,0.0,1.42),(1.5708,0,1.5708),0.4),('head_front',(0,-3,1.42),(1.5708,0,0),0.4)]
for name,loc,rot,osc in VIEWS:
    cam.data.ortho_scale=osc
    cam.location=loc; cam.rotation_euler=rot
    sc.render.filepath=OUT+'/fit_'+name+'.png'; bpy.ops.render.render(write_still=True)
