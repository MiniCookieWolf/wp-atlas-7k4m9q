import bpy, sys, os
from mathutils import Vector
F='H:/AIGame/FurryMagicSchoolBus/assets-src/rooms/downloads/furniture-kit/Models/GLTF format/'
K='H:/AIGame/FurryMagicSchoolBus/assets-src/rooms/downloads/food-kit/Models/GLB format/'
names=[F+n+'.glb' for n in ['bedSingle','sideTable','sideTableDrawers','lampRoundTable','loungeSofa','loungeDesignSofa','tableCoffee','lampRoundFloor','lampSquareFloor','rugRectangle','rugRounded','table','tableRound','stoolBar','chair','chairRounded','pillow','wallWindow','pottedPlant','books','bookcaseOpenLow','plantSmall1']]+[K+n+'.glb' for n in ['apple','sandwich','glass','plate-rectangle','mug','cup']]
for p in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=p)
    ms=[o for o in bpy.data.objects if o.type=='MESH']
    pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]
    mn=Vector([min(q[i] for q in pts) for i in range(3)]); mx=Vector([max(q[i] for q in pts) for i in range(3)])
    tri=sum(sum(len(f.vertices)-2 for f in o.data.polygons) for o in ms)
    mats=sorted({s.material.name for o in ms for s in o.material_slots if s.material})
    print('M',os.path.basename(p),'size',[round(v,3) for v in mx-mn],'min',[round(v,3) for v in mn],'tris',tri,'mats',mats)
