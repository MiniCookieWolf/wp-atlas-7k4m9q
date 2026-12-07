# Shared BodyParts3D -> Linda warp (see linda_anatomy_fit.md). Profiles from profile.py (prof.json).
import json
from mathutils import Vector
R='H:/AIGame/FurryMagicSchoolBus/'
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
