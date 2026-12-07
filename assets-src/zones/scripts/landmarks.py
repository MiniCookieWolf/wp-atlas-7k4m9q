import bpy, json
from mathutils import Vector
def obj(prefix): return next(o for o in bpy.data.objects if o.name.startswith(prefix))
def W(o): return [o.matrix_world@v.co for v in o.data.vertices]
es=W(obj('esophagus__')); st=W(obj('stomach__')); du=W(obj('duodenum__'))
top=max(v.z for v in es); bot=min(v.z for v in es)
def ring(z,pts,h=0.006):
    s=[v for v in pts if abs(v.z-z)<h]; return sum(s,Vector())/len(s) if s else None
cl=[ring(top-(top-bot)*i/40,es) for i in range(41)]
cl=[c for c in cl if c]
length=sum((a-b).length for a,b in zip(cl,cl[1:]))
botc=cl[-1]
cardia=min(st,key=lambda v:(v-botc).length)
pyl=min(st,key=lambda v:min((v-d).length for d in du[::3]))
print('JSON'+json.dumps({'es_top':list(cl[0]),'es_bot':list(botc),'es_len':length,'radius_es':max((v-ring(v.z,es)).length for v in es[::5] if ring(v.z,es)),
 'cardia':list(cardia),'pylorus':list(pyl),'st_min':[min(v[i] for v in st) for i in range(3)],'st_max':[max(v[i] for v in st) for i in range(3)]}))
