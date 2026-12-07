import bpy, json, re, os
from mathutils import Vector
R='H:/AIGame/FurryMagicSchoolBus/'
REF=R+'assets-src/reference/bodyparts3d/'
BP=REF+'obj/partof_BP3D_4.0_obj_99/'
P=json.load(open(R+'assets-src/zones/scripts/prof.json'))
# --- profiles: z -> (width, depth, cy), smoothed, clamped against arms / tail ---
def table(rows, zlo, zhi, wmax, dmax):
    rows=[r for r in rows if r[1] is not None]
    out=[]
    for i,r in enumerate(rows):
        win=rows[max(0,i-2):i+3]
        z=r[0]; w=sum(x[1] for x in win)/len(win); d=sum(x[2] for x in win)/len(win); cy=sum(x[3] for x in win)/len(win)
        out.append((z,min(w,wmax),min(d,dmax),cy))
    def at(z):
        z=min(max(z,zlo),zhi)
        best=min(out,key=lambda r:abs(r[0]-z)); return best[1:]
    return at
H=table(P['human'],0.78,1.42,0.33,0.225)
L=table(P['linda'],0.80,1.23,0.265,0.225)
# vertical landmarks human -> linda (m): crotch, neck base (shoulder top), narrowest neck
LM=[(P['crotchH'],P['crotchL']),(1.34,1.17),(1.41,1.22)]
def fz(z):
    pts=LM
    if z<=pts[0][0]: (a,b),(c,d)=pts[0],pts[1]
    elif z>=pts[-1][0]: (a,b),(c,d)=pts[-2],pts[-1]
    else:
        for i in range(len(pts)-1):
            if pts[i][0]<=z<=pts[i+1][0]: (a,b),(c,d)=pts[i],pts[i+1]; break
    return b+(z-a)*(d-b)/(c-a)
def warp(v):
    zh=v.z; zl=fz(zh)
    wh,dh,cyh=H(zh); wl,dl,cyl=L(zl)
    sx,sy=wl/wh,dl/dh
    g=(sx*sy)**0.5; lo,hi=g/1.12,g*1.12     # keep organ shapes recognisable: limit anisotropy
    sx,sy=min(max(sx,lo),hi),min(max(sy,lo),hi)
    return Vector((v.x*sx, cyl+(v.y-cyh)*sy, zl))
# --- organ selection: (zone collection, regex on English name) ---
SEL=[('digestive_esophagus',r'^Esophagus$'),
     ('digestive_stomach',r'^Stomach$'),
     ('digestive_small_intestine',r'^(Duodenum|(Proximal|Middle|Distal) part of (jejunum|ileum)|Ileocecal junction)$'),
     ('digestive_large_intestine',r'^(Ascending colon|Transverse colon|Descending colon|Sigmoid colon|Cecum|Appendix|Rectum)$'),
     ('digestive_hepatobiliary',r'^(.*lobe of liver|Gallbladder|Pancreas)$'),
     ('respiratory_trachea',r'^(Trachea|Left main bronchus|Right main bronchus proper)$'),
     ('respiratory_lungs',r'bronchial tree$'),
     ('circulatory_heart',r'^(Cavity of (left|right) (atrium|ventricle)|Wall of (left|right) atrium|.*(cusp|leaflet) of .*valve|.*papillary muscle.*|Pulmonary trunk|Arch of aorta|Ascending aorta|Superior vena cava)$'),
     ('reference_diaphragm',r'^Diaphragm$')]
idx=[l.rstrip('\n').split('|',1) for l in open(REF+'index.txt',encoding='utf-8')]
idx=[(f.strip(),n.strip()) for f,n in idx]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=R+'public/models/linda/exterior.glb')
for o in list(bpy.data.objects):
    if o.name=='Icosphere': bpy.data.objects.remove(o)
    elif o.type=='ARMATURE': o.data.pose_position='REST'
linda=bpy.data.collections.new('linda_reference'); bpy.context.scene.collection.children.link(linda)
for o in list(bpy.context.scene.collection.objects): bpy.context.scene.collection.objects.unlink(o); linda.objects.link(o)
report={}
for zone,rx in SEL:
    col=bpy.data.collections.new(zone); bpy.context.scene.collection.children.link(col)
    for fj,name in idx:
        if not re.search(rx,name,re.I): continue
        bpy.ops.wm.obj_import(filepath=BP+fj+'.obj', forward_axis='Y', up_axis='Z')
        o=bpy.context.selected_objects[0]
        for c in o.users_collection: c.objects.unlink(o)
        col.objects.link(o)
        me=o.data
        for v in me.vertices: v.co=warp(v.co*0.001)
        me.update()
        o.name=re.sub(r'\W+','_',name.lower()).strip('_')+'__'+fj
        o['bp3d_id']=fj; o['bp3d_name']=name
        o['license']='BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution 4.0 International'
        report.setdefault(zone,[]).append(name)
out=R+'assets-src/zones/linda_anatomy_fit.blend'
bpy.ops.wm.save_as_mainfile(filepath=out)
print('JSON'+json.dumps({k:len(v) for k,v in report.items()}))
