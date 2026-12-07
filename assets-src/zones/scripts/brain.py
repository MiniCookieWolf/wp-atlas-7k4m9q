import bpy, json, re, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R='H:/AIGame/FurryMagicSchoolBus/'; REF=R+'assets-src/reference/bodyparts3d/'; BP=REF+'obj/partof_BP3D_4.0_obj_99/'
OUT=sys.argv[sys.argv.index('--')+1]
RX=r'(gyrus|lobe|lobule|insula|hippocampus|colliculus|internal capsule|ventricle$|Fourth ventricle|Third ventricle|Cerebellum|Midbrain|Pons|Medulla oblongata|Hypothalamus|Habenula|Pineal body|Tuber cinereum|White matter of .* cerebral hemisphere)'
idx=[[x.strip() for x in l.split('|',1)] for l in open(REF+'index.txt',encoding='utf-8')]
pick=[(f,n) for f,n in idx if re.search(RX,n) and not re.search(r'cardi|heart|atri|papill|liver|thymus|vein|artery|Cavity|caudate',n,re.I)]
old=bpy.data.collections.get('nervous_brain')
if old:
    for o in list(old.objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(old)
dg=bpy.context.evaluated_depsgraph_get()
lin=bpy.data.objects['_linda_body']
m=lin.evaluated_get(dg).to_mesh(); m.transform(lin.matrix_world)
t=BVHTree.FromPolygons([v.co.copy() for v in m.vertices],[p.vertices[:] for p in m.polygons])
D=[Vector(d) for d in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))]
def ext(c):
    r=[]
    for d in D:
        h=t.ray_cast(c,d,1); r.append(h[3] if h[0] else 0)
    return r
# inscribed-sphere search for the braincase: behind the eyes, above the jaw
best=None
for yi in range(0,13):
    for zi in range(0,16):
        c=Vector((0,yi*0.01,1.41+zi*0.01)); e=ext(c)
        if min(e)>0 and (best is None or min(e)>best[0]): best=(min(e),c,e)
r,c,e=best
col=bpy.data.collections.new('nervous_brain'); bpy.context.scene.collection.children.link(col)
objs=[]
for f,n in pick:
    bpy.ops.wm.obj_import(filepath=BP+f+'.obj', forward_axis='Y', up_axis='Z')
    o=bpy.context.selected_objects[0]
    for cc in o.users_collection: cc.objects.unlink(o)
    col.objects.link(o); objs.append((o,n,f))
# fit on the cerebrum + cerebellum box (brainstem trails down into the neck)
pts=[v.co*0.001 for o,n,f in objs if not re.search(r'Midbrain|Pons|Medulla',n) for v in o.data.vertices]
lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)])
half=(hi-lo)/2; mid=(hi+lo)/2
# braincase half-extents from the ray extents (x symmetric; y, z use the shorter side)
room=Vector((min(e[0],e[1]),min(e[2],e[3]),min(e[4],e[5])))
s=min(1.0,0.88*min(room[i]/half[i] for i in range(3)))  # never larger than a human brain
for o,n,f in objs:
    for v in o.data.vertices: v.co=(v.co*0.001-mid)*s+c
    o.data.update()
    o.name=re.sub(r'\W+','_',n.lower()).strip('_')+'__'+f
    o['bp3d_id']=f; o['bp3d_name']=n
    o['license']='BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution 4.0 International'
bpy.ops.wm.save_mainfile()
print('JSON'+json.dumps({'parts':len(objs),'centre':list(c),'radius':r,'extents':e,'scale':s,'brain_size_m':list((hi-lo)*s)}))
