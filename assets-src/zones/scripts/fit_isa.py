# Adds BodyParts3D IS-A parts (liver segments, ventricle wall, spleen, kidneys, bladder) to linda_anatomy_fit.blend
# and builds lung lobes around their segmental bronchial trees (BodyParts3D has no lung parenchyma).
import bpy, bmesh, re, sys, json
sys.path.insert(0, 'H:/AIGame/FurryMagicSchoolBus/assets-src/zones/scripts')
from warp import warp, R
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree
REF=R+'assets-src/reference/bodyparts3d/'; BP=REF+'obj/isa_BP3D_4.0_obj_99/'
LIC='BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution 4.0 International'
idx=[[x.strip() for x in l.split('|',1)] for l in open(REF+'index_isa.txt',encoding='utf-8')]
def coll(name):
    c=bpy.data.collections.get(name)
    if not c: c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c
def clear(name):
    c=bpy.data.collections.get(name)
    if c:
        for o in list(c.objects): bpy.data.objects.remove(o)
def add(rx, cname):
    c=coll(cname); n=0
    for fj,name in idx:
        if not re.search(rx,name): continue
        if any(o.get('bp3d_id')==fj for o in c.objects): continue
        bpy.ops.wm.obj_import(filepath=BP+fj+'.obj', forward_axis='Y', up_axis='Z')
        o=bpy.context.selected_objects[0]
        for cc in o.users_collection: cc.objects.unlink(o)
        c.objects.link(o)
        for v in o.data.vertices: v.co=warp(v.co*0.001)
        o.data.update()
        o.name=re.sub(r'\W+','_',name.lower()).strip('_')+'__'+fj
        o['bp3d_id']=fj; o['bp3d_name']=name; o['license']=LIC; n+=1
    return n
rep={}
rep['heart']=add(r'^Wall of ventricle$','circulatory_heart')
rep['liver']=add(r'^Hepatovenous segment','digestive_hepatobiliary')
clear('reference_abdomen')
rep['other']=add(r'^(Spleen|Left kidney|Right kidney|Urinary bladder)$','reference_abdomen')

# ---------- lungs: one lobe per group of segmental bronchial trees ----------
dg=bpy.context.evaluated_depsgraph_get()
def world_mesh(objs):
    verts=[];polys=[]
    for o in objs:
        m=o.evaluated_get(dg).to_mesh(); base=len(verts)
        verts+= [o.matrix_world@v.co for v in m.vertices]
        polys+= [[base+i for i in p.vertices] for p in m.polygons]
        o.evaluated_get(dg).to_mesh_clear()
    return verts,polys
lin=bpy.data.objects['_linda_body']
bv,bp=world_mesh([lin]); body=BVHTree.FromPolygons(bv,bp)
hv,hp=world_mesh(list(bpy.data.collections['circulatory_heart'].objects)); heart=BVHTree.FromPolygons(hv,hp)
dv,dp=world_mesh(list(bpy.data.collections['reference_diaphragm'].objects)); dia=BVHTree.FromPolygons(dv,dp)
def lobe_of(o):
    n=o['bp3d_name'].lower() if 'bp3d_name' in o else o.name
    c=sum((o.matrix_world@v.co for v in o.data.vertices),Vector())/max(1,len(o.data.vertices))
    left=c.x>0
    if 'lingular' in n: return 'left_upper'
    if left:
        if re.search(r'apical|posterior segmental|anterior segmental',n) and 'basal' not in n: return 'left_upper'
        return 'left_lower'
    if 'basal' in n or 'superior segmental' in n: return 'right_lower'
    if re.search(r'^(lateral|medial) segmental',n): return 'right_middle'
    return 'right_upper'
lobes={}
for o in bpy.data.collections['respiratory_lungs'].objects:
    if o.type=='MESH' and 'bp3d_id' in o: lobes.setdefault(lobe_of(o),[]).append(o)
pts={k:[o.matrix_world@v.co for o in objs for v in o.data.vertices] for k,objs in lobes.items()}
kd={}
for k,p in pts.items():
    t=kdtree.KDTree(len(p)); [t.insert(x,i) for i,x in enumerate(p)]; t.balance(); kd[k]=t
WALL=0.012     # chest wall (ribs + intercostals) thickness at Linda's scale
for k in list(bpy.data.objects.keys()):
    if k.startswith('lung_'): bpy.data.objects.remove(bpy.data.objects[k])
for k,p in pts.items():
    mb=bpy.data.metaballs.new('mb_'+k); mb.resolution=0.007; mb.threshold=0.6
    ob=bpy.data.objects.new('mb_'+k,mb); bpy.context.scene.collection.objects.link(ob)
    for x in p[::max(1,len(p)//500)]:
        e=mb.elements.new(); e.co=x; e.radius=0.05
    bpy.context.view_layer.objects.active=ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    lobe=bpy.context.view_layer.objects.active; lobe.name='lung_'+k+'_lobe'
    for c in lobe.users_collection: c.objects.unlink(lobe)
    coll('respiratory_lungs').objects.link(lobe)
    me=lobe.data
    side_others=[o for o in kd if o!=k and o.split('_')[0]==k.split('_')[0]]
    for it in range(3):
        for v in me.vertices:
            q=lobe.matrix_world@v.co
            # 1) stay inside the chest wall
            loc,n,_,d=body.find_nearest(q)
            if (q-loc).dot(n)>-WALL: q=loc-n*WALL
            # 2) stay above the diaphragm dome
            h=dia.ray_cast(q,Vector((0,0,1)),0.3)
            if h[0] is not None: q=h[0]+Vector((0,0,0.004))  # under the dome: lift onto it
            # 3) stay out of the heart / great vessels
            loc,n,_,d=heart.find_nearest(q)
            if loc is not None and d<0.006: q=loc+(q-loc).normalized()*0.006 if (q-loc).length>1e-6 else q
            # 4) fissures: give way to a neighbouring lobe whose bronchi are closer
            own=kd[k].find(q)[2]
            for o in side_others:
                od=kd[o].find(q)[2]
                if od<own: q=q+(kd[k].find(q)[0]-q)*min(0.6,(own-od)/(2*own)+0.05)
            v.co=lobe.matrix_world.inverted()@q
        me.update()
    m=lobe.modifiers.new('smooth','CORRECTIVE_SMOOTH'); m.iterations=8; m.use_only_smooth=True
    bpy.ops.object.modifier_apply(modifier='smooth')
    lobe['license']=LIC+' (derived: lobe volume built around BodyParts3D segmental bronchial trees)'
    lobe['bp3d_name']='Lung lobe ('+k.replace('_',' ')+'), built from its segmental bronchi'
    rep['lung_'+k]=len(me.vertices)
for mb in list(bpy.data.metaballs): bpy.data.metaballs.remove(mb)
bpy.ops.wm.save_mainfile()
print('JSON'+json.dumps(rep))
