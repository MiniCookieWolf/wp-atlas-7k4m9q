import bpy, json, mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R='H:/AIGame/FurryMagicSchoolBus/'
BP=R+'assets-src/reference/bodyparts3d/obj/partof_BP3D_4.0_obj_99/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=R+'public/models/linda/exterior.glb')
for o in bpy.data.objects:
    if o.type=='ARMATURE': o.data.pose_position='REST'
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
lin=bpy.data.objects['_linda_body']
bpy.ops.wm.obj_import(filepath=BP+'FJ2810.obj', forward_axis='Y', up_axis='Z')
skin=bpy.context.selected_objects[0]; skin.scale=(0.001,)*3
bpy.context.view_layer.update()
def bvh(o):
    m=o.evaluated_get(dg).to_mesh(); m.transform(o.matrix_world)
    t=BVHTree.FromPolygons([v.co.copy() for v in m.vertices],[p.vertices[:] for p in m.polygons]); return t
def prof(t,cy0,z0,z1):
    out=[]
    z=z0
    while z<=z1+1e-6:
        c=Vector((0,cy0,z)); r={}
        for k,d in (('x+',(1,0,0)),('x-',(-1,0,0)),('y+',(0,1,0)),('y-',(0,-1,0))):
            h=t.ray_cast(c,Vector(d),1.0); r[k]=h[3] if h[0] else None
        if None not in r.values():
            # recentre y once
            cy=cy0+(r['y+']-r['y-'])/2
            out.append([round(z,3),round(r['x+']+r['x-'],4),round(r['y+']+r['y-'],4),round(cy,4),round((r['x+']-r['x-'])/2,4)])
        else: out.append([round(z,3),None,None,None,None])
        z+=0.01
    return out
tl,th=bvh(lin),bvh(skin)
def crotch(t,cy,z):
    h=t.ray_cast(Vector((0,cy,z)),Vector((0,0,-1)),1.0); return h[0].z if h[0] else None
res={'linda':prof(tl,0.0,0.5,1.35),'human':prof(th,-0.11,0.6,1.5),
     'crotchL':crotch(tl,0.0,0.9),'crotchH':crotch(th,-0.11,0.95)}
print('JSON'+json.dumps(res))
