"""Small CSG layer: every part is a list of prisms/cylinders/cones, evaluated by manifold3d (STL/3MF, checks)
and by OpenCascade via CadQuery (STEP). All coordinates are assembly coordinates in mm."""
import math, json, os, numpy as np
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
from shapely.geometry.polygon import orient
import manifold3d as m3
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,'..')
SPEC=json.load(open(os.path.join(ROOT,'spec','mechanism.json'))); POSE=json.load(open(os.path.join(HERE,'poses.json')))
FONT=json.load(open(os.path.join(ROOT,'spec','font.json')))
Z=SPEC['layers']; BODY={b['id']:b for b in SPEC['bodies']}; GEAR={g['id']:dict(g,body=b['id']) for b in SPEC['bodies'] for g in b['gears']}
SHIFT={'p2':.30,'q1':-.30,'m2':.20,'n1':-.20,'n2':.20,'p1':-.20,'h2':.20,'i1':-.20}
BACKLASH=0.25        # mm at the pitch circle, per mesh
RUN=0.20             # radial running clearance
TAU=2*math.pi
def circle(x,y,r,n=None): return Point(x,y).buffer(r,quad_segs=n or max(8,int(r*2.2)))
def hexagon(af,x=0,y=0,rot=0): R=af/math.sqrt(3); return Polygon([(x+R*math.cos(rot+k*math.pi/3),y+R*math.sin(rot+k*math.pi/3)) for k in range(6)])
def hull(*g): return unary_union(g).convex_hull
def slot(x0,x1,w): return LineString([(x0,0),(x1,0)]).buffer(w/2,quad_segs=8)
def rot(p,a,o=(0,0)): return affinity.rotate(p,math.degrees(a),origin=o)
def shift(p,x,y): return affinity.translate(p,x,y)
SQ=lambda s=0.0: box(-3-s,-3-s,3+s,3+s).intersection(circle(0,0,3.7+s,16))    # 6 mm square arbor, corners turned to 7.4 mm

def gear2d(z,m,ph=0.0,x=0.0,backlash=BACKLASH):
    """20-degree involute gear, tooth centred on angle ph."""
    a0=math.radians(20); rp=z*m/2; rb=rp*math.cos(a0); ra=rp+m*(1+x)-0.02; rf=rp-m*(1.25-x)
    half=(math.pi/2+2*x*math.tan(a0))/z-backlash/2/(2*rp)*1.0; inv=lambda t:math.tan(t)-t
    def ang(r):
        if r<=rb: return half+inv(a0)
        return half+inv(a0)-inv(math.acos(rb/r))
    rs=[max(rf,rb)+(ra-max(rf,rb))*k/6 for k in range(7)]; pts=[]; pitch=TAU/z
    aroot=min(ang(rs[0]),pitch/2-1e-4); fil=min(0.35*m,rs[0]-rf if rs[0]>rf else 0)
    for k in range(z):
        c=ph+k*pitch
        prof=([(rf,min(aroot+0.10*m/rf,pitch/2-1e-5))]+([(rf+0.12*m,aroot)] if rs[0]>rf+0.13*m else [])+[(r,ang(r)) for r in rs])
        L=[(r*math.cos(c-a),r*math.sin(c-a)) for r,a in prof]; R=[(r*math.cos(c+a),r*math.sin(c+a)) for r,a in reversed(prof)]
        pts+=L+R
    return Polygon(pts)
def G2(gid,**k):
    g=GEAR[gid]; return gear2d(g['teeth'],g['m'],POSE['ph'][gid],SHIFT.get(gid,0),**k)
def windows(hub,rim,n,w,a0=0.0,r=3.0):
    """Openings between n spokes of width w from radius hub to rim."""
    ring=circle(0,0,rim,40).difference(circle(0,0,hub,30)); sp=unary_union([rot(box(0,-w/2,rim+5,w/2),a0+k*TAU/n) for k in range(n)])
    return ring.difference(sp).buffer(-r).buffer(r,quad_segs=5)
def text2d(s,h,w=0.45,anchor='c'):
    """Stroke text as polygons, cap height h, stroke width w."""
    k=h/6; x=0; out=[]
    for ch in s:
        adv,st=FONT.get(ch,FONT[' '])
        for l in st: out.append(LineString([(x+px*k,py*k) for px,py in l]).buffer(w/2,quad_segs=3))
        x+=(adv+1.5)*k
    if not out: return Polygon()
    g=unary_union(out); return shift(g,-(x-1.5*k)/2 if anchor=='c' else 0,-h/2)
def polar_text(s,h,r,a,w=0.45,out=True,mirror=False):
    t=text2d(s,h,w)
    if mirror: t=affinity.scale(t,-1,1,origin=(0,0))
    return rot(shift(t,0,r),a-math.pi/2)

def polys(p):
    if p.is_empty: return []
    return [q for q in (p.geoms if hasattr(p,'geoms') else [p]) if q.geom_type=='Polygon' and q.area>1e-4]
class Part:
    REG=[]; SCREWS=[]
    def __init__(s,name,body,title,bed='rear',color='bronze',qty=1,mat='PETG',walls=4,infill=40,group='',note='',frame=None,register=True):
        s.name,s.body,s.title,s.bed,s.color,s.qty,s.mat,s.walls,s.infill,s.group,s.note=name,body,title,bed,color,qty,mat,walls,infill,group,note
        s.ops=[]; s._m=None; s.extra=[]
        if register: Part.REG.append(s)
    def add(s,poly,z0,z1): s.ops.append(('+','p',poly,min(z0,z1),max(z0,z1))); return s
    def cut(s,poly,z0,z1): s.ops.append(('-','p',poly,min(z0,z1),max(z0,z1))); return s
    def cyl(s,x,y,r,z0,z1,sign='+'): s.ops.append((sign,'c',(x,y,min(z0,z1)),(x,y,max(z0,z1)),r,r)); return s
    def bore(s,r,z0,z1,x=0,y=0): return s.cyl(x,y,r,min(z0,z1)-.01,max(z0,z1)+.01,'-')
    def cone(s,x,y,r0,r1,z0,z1,sign='+'): s.ops.append((sign,'c',(x,y,z0),(x,y,z1),r0,r1)); return s
    def rod(s,p0,p1,r,sign='+'): s.ops.append((sign,'c',tuple(p0),tuple(p1),r,r)); return s
    def mesh(s,man,sign='+'): s.ops.append((sign,'m',man)); return s
    def csk(s,x,y,zface,zother,r=1.7):          # M3 clearance + countersink opening on zface
        d=1 if zother>zface else -1; Part.SCREWS.append((s.name,x,y,zface,-d)); s.cyl(x,y,r,zface-d*.01,zother+d*.01,'-'); return s.cone(x,y,3.3,r,zface-d*.01,zface+d*1.7,'-') if d>0 else s.cone(x,y,r,3.3,zface+d*1.7,zface-d*.01,'-')
    def gear(s,gid,relief=None,win=None,to=None):
        g=GEAR[gid]; p=G2(gid); z0,z1=g['z'],g['z']+g['t']; s.gids=getattr(s,'gids',[])+[gid]
        if to is not None: z0,z1=min(z0,to),max(z1,to)      # run the teeth on to the next wheel: no overhang to print
        if win is not None: p=p.difference(win)
        if relief=='rear': s.add(p.buffer(-0.2,join_style=2),z0,z0+.4); z0+=.39
        if relief=='front': s.add(p.buffer(-0.2,join_style=2),z1-.4,z1); z1-=.39
        return s.add(p,z0,z1)
    # ---- evaluation
    def solid(s):
        if s._m is not None: return s._m
        M=m3.Manifold()
        for op in s.ops:
            if op[1]=='p':
                qs=polys(op[2]); 
                if not qs: continue
                cs=[]
                for q in map(orient,qs): cs.append(np.asarray(q.exterior.coords)[:-1]); cs+= [np.asarray(i.coords)[:-1] for i in q.interiors]
                t=m3.Manifold.extrude(m3.CrossSection(cs),op[4]-op[3]).translate([0,0,op[3]])
            elif op[1]=='c': t=cyl_m(op[2],op[3],op[4],op[5])
            else: t=op[2]
            M=(M+t) if op[0]=='+' else (M-t)
        ds=M.decompose()                          # drop specks left by the rolled crown teeth
        if len(ds)>1 and min(d.volume() for d in ds)<.01: M=m3.Manifold.batch_boolean([d for d in ds if d.volume()>=.01],m3.OpType.Add)
        s._m=M; return M
    def step(s):
        import cadquery as cq
        S=None; V=cq.Vector
        if any(op[1]=='m' or op[1] not in 'pc' for op in s.ops):             # swept or spherical parts: one faceted solid, under 9,000 faces
            M=s.solid(); tol=.01
            while True:
                Q=M.simplify(tol)
                if Q.num_tri()<9000 or tol>.12: break
                tol*=1.4
            me=Q.to_mesh(); v=np.asarray(me.vert_properties)[:,:3]; f=np.asarray(me.tri_verts)
            from OCP.BRepBuilderAPI import BRepBuilderAPI_Sewing
            sew=BRepBuilderAPI_Sewing(1e-4)
            for t in f:
                try: sew.Add(cq.Face.makeFromWires(cq.Wire.makePolygon([V(*map(float,v[i])) for i in t],close=True)).wrapped)
                except Exception: pass
            sew.Perform(); sh=cq.Shape.cast(sew.SewedShape()); print(f'  {s.name}: {Q.num_tri()} facets, tolerance {tol:.3f} mm',flush=True)
            return cq.Solid.makeSolid(sh if isinstance(sh,cq.Shell) else max(sh.Shells(),key=lambda q:len(q.Faces())))
        for op in s.ops:
            ts=[]
            if op[0]=='-' and op[1]=='p' and op[4]-op[3]<0.62: continue      # shallow engraving is left to the STL/3MF
            if op[1]=='p' and len(ops_:=s.ops)>1 and op[0]=='+' and abs(op[4]-op[3]-.4)<1e-6 and s.bed in('rear','front'):   # elephant-foot step: keep full profile
                nxt=ops_[ops_.index(op)+1]; op=(op[0],op[1],nxt[2] if nxt[1]=='p' else op[2],op[3],op[4])
            if op[1]=='p':
                for q in polys(op[2]):
                    q=q.simplify(0.02)
                    w=lambda c:cq.Wire.makePolygon([V(x,y,op[3]) for x,y in list(c.coords)[:-1]],close=True)
                    ts.append(cq.Solid.extrudeLinear(w(q.exterior),[w(i) for i in q.interiors],V(0,0,op[4]-op[3])))
            elif op[1]=='c':
                a,b=V(*op[2]),V(*op[3]); d=b-a
                ts.append(cq.Solid.makeCylinder(op[4],d.Length,a,d) if op[4]==op[5] else cq.Solid.makeCone(op[4],op[5],d.Length,a,d))
            else:
                me=op[2].to_mesh(); v=np.asarray(me.vert_properties)[:,:3]; f=np.asarray(me.tri_verts); fs=[]
                for t in f:
                    try: fs.append(cq.Face.makeFromWires(cq.Wire.makePolygon([V(*map(float,v[i])) for i in t],close=True)))
                    except Exception: pass
                ts.append(cq.Solid.makeSolid(cq.Shell.makeShell(fs)))
            if not ts: continue
            if S is None: S=ts[0]; ts=ts[1:]
            if ts: S=S.fuse(*ts) if op[0]=='+' else S.cut(*ts)
        return S
def cyl_m(a,b,r0,r1):
    a,b=np.array(a,float),np.array(b,float); d=b-a; L=np.linalg.norm(d); n=max(24,min(160,int(max(r0,r1)*8)))
    t=m3.Manifold.cylinder(L,r0,r1,n); w=d/L
    u=np.cross([0,1,0] if abs(w[1])<.9 else [1,0,0],w); u/=np.linalg.norm(u); v=np.cross(w,u)
    return t.transform(np.column_stack([u,v,w,a]).tolist())
def ext(poly,h):
    """Extrude one simple shapely polygon from z=0."""
    return m3.Manifold.extrude(m3.CrossSection(np.asarray(orient(polys(poly)[0]).exterior.coords)[:-1]),h)
