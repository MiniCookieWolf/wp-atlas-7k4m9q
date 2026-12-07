import bpy, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
dg=bpy.context.evaluated_depsgraph_get()
lin=bpy.data.objects['_linda_body']
m=lin.evaluated_get(dg).to_mesh(); m.transform(lin.matrix_world)
t=BVHTree.FromPolygons([v.co.copy() for v in m.vertices],[p.vertices[:] for p in m.polygons])
def hits(p,d):
    n=0; o=p.copy()
    for _ in range(64):
        h=t.ray_cast(o,d,5)
        if not h[0]: return n
        n+=1; o=h[0]+d*1e-5
    return n
res={}
for cn in ('respiratory_lungs','circulatory_heart','digestive_hepatobiliary','reference_abdomen'):
    tot=out=0; zs=[]
    for o in bpy.data.collections[cn].objects:
        for v in list(o.data.vertices)[::7]:
            p=o.matrix_world@v.co; tot+=1
            # outside only if every direction escapes with an even count
            if all(hits(p,Vector(d))%2==0 for d in ((1,0,0),(-1,0,0),(0,-1,0))): out+=1; zs.append(round(p.z,3))
    res[cn]=[tot,out,sorted(set(zs))[:8]]
print('JSON'+json.dumps(res))
