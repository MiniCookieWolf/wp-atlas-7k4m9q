# Female internal reproductive tract for Linda (clinical textbook level, PLAN D4). Own geometry: BodyParts3D only has
# male reproductive organs. Built in the BodyParts3D human frame (mm; +x = her left, -y = anterior, +z = up) from
# textbook adult dimensions, placed against the fitted bladder/rectum/pelvis, then warped into Linda with warp.py.
import bpy, sys, json, math
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from warp import warp
from mathutils import Vector
from mathutils.bvhtree import BVHTree
MM=0.001
def V(x,y,z): return Vector((x,y,z))*MM
COL='reproductive_female'
c=bpy.data.collections.get(COL)
if c:
    for o in list(c.objects): bpy.data.objects.remove(o)
else:
    c=bpy.data.collections.new(COL); bpy.context.scene.collection.children.link(c)
NOTE='Own geometry (textbook adult dimensions; placed in the BodyParts3D frame, then fitted to Linda). Project licence.'

def finish(o,name,anatomy):
    for cc in o.users_collection: cc.objects.unlink(o)
    c.objects.link(o); o.name=name; o['anatomy']=anatomy; o['license']=NOTE
    for v in o.data.vertices: v.co=warp(o.matrix_world@v.co)
    o.matrix_world.identity(); o.data.update()
    m=o.modifiers.new('s','CORRECTIVE_SMOOTH'); m.iterations=4
    bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='s')
    return o

def blob(name, chain, flatten=None):
    """Metaball chain: [(point, radius_mm)], interpolated. flatten=(axis Vector, factor) squashes across that axis."""
    mb=bpy.data.metaballs.new(name); mb.resolution=1.2*MM; mb.threshold=0.6
    ob=bpy.data.objects.new(name,mb); bpy.context.scene.collection.objects.link(ob)
    for (a,ra),(b,rb) in zip(chain,chain[1:]):
        n=max(2,int((b-a).length/(2.5*MM)))
        for i in range(n):
            t=i/n; e=mb.elements.new(); e.co=a.lerp(b,t); e.radius=(ra+(rb-ra)*t)*MM*1.6
    e=mb.elements.new(); e.co=chain[-1][0]; e.radius=chain[-1][1]*MM*1.6
    for o in bpy.context.selected_objects: o.select_set(False)
    bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o=bpy.context.view_layer.objects.active
    if flatten:
        ax,f=flatten; ax=ax.normalized(); ctr=sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices)
        for v in o.data.vertices:
            d=(v.co-ctr).dot(ax); v.co-=ax*d*(1-f)
    return o

def tube(name, pts, radii):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=1.0; cu.bevel_resolution=4; cu.use_fill_caps=True
    sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u=True; sp.order_u=3
    for p,(x,r) in zip(sp.points,zip(pts,radii)): p.co=(*x,1); p.radius=r*MM
    ob=bpy.data.objects.new(name,cu); bpy.context.scene.collection.objects.link(ob)
    for o in bpy.context.selected_objects: o.select_set(False)
    bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    bpy.ops.object.convert(target='MESH'); return bpy.context.view_layer.objects.active

# --- placement, from the measured gap in this (male-bodied) dataset: bladder z 780-830 (posterior wall y -57..-61),
# rectum anterior wall y -53..-57 below z 810, sigmoid loops over the bladder. The vagina runs up and back in the thin
# vesico-rectal gap; the uterus is anteverted/anteflexed, lying on the bladder top; bowel then yields to it (below).
intro=V(0,-84,753); fornix=V(0,-62,818)
ext_os=V(0,-64,814); int_os=V(0,-76,838)
udir=Vector((0,-0.85,0.52)).normalized()
fundus=int_os+udir*52*MM
ap=Vector((0,0.52,0.85)).normalized()              # uterine anteroposterior axis
out={}
o=blob('vagina',[(intro,10),(V(0,-62,776),12),(V(0,-59,800),13),(fornix,14)],flatten=(Vector((0,1,0.25)),0.4))
out['vagina']=finish(o,'vagina','vagina').name
o=blob('cervix',[(ext_os,11),(int_os,12)])
out['cervix']=finish(o,'cervix_uteri','cervix_uteri').name
o=blob('uterus',[(int_os,13),(int_os+udir*18*MM,18),(int_os+udir*36*MM,22),(fundus,20)],flatten=(ap,0.6))
out['uterus']=finish(o,'uterus','uterus').name
for side,s in (('left',1),('right',-1)):
    cornu=fundus+udir*(-8*MM)+Vector((s*21*MM,0,0))
    ov=V(s*62,-58,848)
    pts=[cornu, cornu+V(s*16,4,8), V(s*55,-96,874), V(s*70,-76,870), V(s*72,-58,862), ov+V(s*3,-4,11)]
    o=tube('tube',pts,[3,3,4.5,5.5,7,9])               # isthmus -> ampulla -> infundibulum (fimbriae over the ovary)
    out['tube_'+side]=finish(o,'uterine_tube_'+side,'uterine_tube').name
    o=blob('ovary',[(ov+V(0,0,-11),9),(ov+V(0,0,11),9)],flatten=(Vector((1,0,0)),0.7))   # ~3 x 2 x 1.5 cm
    out['ovary_'+side]=finish(o,'ovary_'+side,'ovary').name
    o=tube('lig',[cornu+V(0,6,-6),cornu.lerp(ov,0.5)+V(0,6,-6),ov+V(-s*7,0,-3)],[1.6,1.6,1.6])
    out['lig_'+side]=finish(o,'_ovarian_ligament_'+side,'_').name
for mb in list(bpy.data.metaballs): bpy.data.metaballs.remove(mb)
for cu in list(bpy.data.curves):
    if cu.users==0: bpy.data.curves.remove(cu)

# --- clearances against the fitted bladder / rectum / intestines (inside fraction per pair)
dg=bpy.context.evaluated_depsgraph_get()
def bvh(objs):
    vs=[];ps=[]
    for o in objs:
        m=o.evaluated_get(dg).to_mesh(); b=len(vs); vs+=[o.matrix_world@v.co for v in m.vertices]; ps+=[[b+i for i in p.vertices] for p in m.polygons]
    return BVHTree.FromPolygons(vs,ps)
others={'bladder':[o for o in bpy.data.collections['reference_abdomen'].objects if 'bladder' in o.name],
        'rectum':[o for o in bpy.data.collections['digestive_large_intestine'].objects if 'rectum' in o.name],
        'small_int':list(bpy.data.collections['digestive_small_intestine'].objects),
        'body':[bpy.data.objects['_linda_body']]}
trees={k:bvh(v) for k,v in others.items() if v}
def inside(t,p):
    n=0;o=p.copy();d=Vector((1,0.013,0.007)).normalized()
    for _ in range(40):
        h=t.ray_cast(o,d,5)
        if not h[0]: break
        n+=1;o=h[0]+d*1e-6
    return n%2==1
print("COUNTS", {o.name: len(o.data.vertices) for o in c.objects})
# --- soft viscera make room (female pelvis: uterus on the bladder, sigmoid/rectum behind it, ileum on top)
repro=bvh(list(c.objects))
moved=0
yielding=[o for cn in ('digestive_large_intestine','digestive_small_intestine') for o in bpy.data.collections[cn].objects]
yielding+=[o for o in bpy.data.collections['reference_abdomen'].objects if 'bladder' in o.name]
if True:
    for ob in yielding:
        me=ob.data; changed=False
        for v in me.vertices:
            p=ob.matrix_world@v.co
            if inside(repro,p):
                loc,n,_,d=repro.find_nearest(p)
                v.co=ob.matrix_world.inverted()@(loc+n*0.003); changed=True; moved+=1
        if changed:
            me.update(); m=ob.modifiers.new('s','CORRECTIVE_SMOOTH'); m.iterations=3
            bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='s')
print('MOVED',moved)
# then the tract sits against (not inside) the bladder base and rectum: vesicovaginal / rectovaginal septa
for k in ('bladder','rectum'):
    t=bvh(others[k])
    for _ in range(2):
        for ob in c.objects:
            for v in ob.data.vertices:
                p=ob.matrix_world@v.co
                if inside(t,p):
                    loc,n,_,d=t.find_nearest(p); v.co=ob.matrix_world.inverted()@(loc+n*0.0015)
            ob.data.update()
for ob in c.objects:
    m=ob.modifiers.new('s','CORRECTIVE_SMOOTH'); m.iterations=3
    bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='s')
trees={k:bvh(v) for k,v in others.items() if v}
clear={}
for o in c.objects:
    vs=[o.matrix_world@v.co for v in list(o.data.vertices)[::5]]
    if not vs: continue
    clear[o.name]={k:round(sum(inside(t,p) for p in vs)/len(vs),3) for k,t in trees.items()}
bpy.ops.wm.save_mainfile()
print('JSON'+json.dumps({'objects':out,'inside_fraction':clear}))
