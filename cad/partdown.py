"""Translate the printed parts into Partdown, the CAD language of Claude's 3D Builds, with every joint and gear ratio live.
Gears become real gear features, plates and pockets become sketches with arcs, and the whole machine hangs on one joint: the crank.
python partdown.py OUTDIR"""
import sys, math, json, os, base64, itertools
from fractions import Fraction
import numpy as np
import lib
_gear=lib.Part.gear; SEM={}
def gear(s,gid,relief=None,win=None,to=None):
    n=len(s.ops); r=_gear(s,gid,relief,win,to); SEM.setdefault(s.name,[]).append((n,len(s.ops),gid,win)); return r
lib.Part.gear=gear
from parts import *
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); TITLE={}
f=lambda v:('%.4f'%v).rstrip('0').rstrip('.').replace('-0','0') if abs(v)<5e-5 else ('%.4f'%v).rstrip('0').rstrip('.')
pt=lambda p:'['+', '.join(f(v) for v in p)+']'
low=lambda n:n.lower()
# ---------------------------------------------------------------- outlines: find the arcs again
def circ(a,b,c):
    ax,ay=a; bx,by=b[0]-ax,b[1]-ay; cx,cy=c[0]-ax,c[1]-ay; d=2*(bx*cy-by*cx)
    if abs(d)<1e-7: return None
    ux=(cy*(bx*bx+by*by)-by*(cx*cx+cy*cy))/d; uy=(bx*(cx*cx+cy*cy)-cx*(bx*bx+by*by))/d; return ux+ax,uy+ay,math.hypot(ux,uy)
gap=lambda r:min(.5*r,math.sqrt(8*r*.15))         # a longer chord than this is a real flat, as on a square socket, not a facet of an arc
def ring(co,tol=.004):
    P=[tuple(p) for p in co]; P=P[:-1] if P[0]==P[-1] else P; Q=[]
    for p in P:
        if not Q or math.dist(p,Q[-1])>1e-3: Q.append(p)
    if math.dist(Q[0],Q[-1])<1e-3: Q.pop()
    n=len(Q)
    if n>=16:
        c=circ(Q[0],Q[n//3],Q[2*n//3])
        if c and all(abs(math.dist(p,c[:2])-c[2])<tol for p in Q) and max(math.dist(Q[i-1],Q[i]) for i in range(n))<gap(c[2]): return f'circle(r: {f(c[2])}, center: {pt(c[:2])})'
    def run(i):                                       # longest arc starting at vertex i
        j=i+3; best=0
        while j<i+n:
            a,b,c=Q[i%n],Q[(i+(j-i)//2)%n],Q[j%n]; k=circ(a,b,c)
            if not k or k[2]>400: break
            pts=[Q[t%n] for t in range(i,j+1)]; ch=[math.dist(p,q) for p,q in zip(pts,pts[1:])]
            if any(abs(math.dist(p,k[:2])-k[2])>tol for p in pts) or max(ch)>gap(k[2]) or sum(ch)>5.6*k[2]: break
            best=j; j+=1
        return best
    # start at a corner, so that no arc is split over the seam
    st=0
    for i in range(n):
        a,b,c=Q[i-1],Q[i],Q[(i+1)%n]; t=abs((math.atan2(c[1]-b[1],c[0]-b[0])-math.atan2(b[1]-a[1],b[0]-a[0])+math.pi)%(2*math.pi)-math.pi)
        if t>.6 or math.dist(b,c)>6: st=i; break
    Q=Q[st:]+Q[:st]; out=[]; i=0; arcs=0
    while i<n:
        j=run(i)
        if j and j<=n: out.append(f'arc({pt(Q[j%n])}, through: {pt(Q[(i+(j-i)//2)%n])})'); i=j; arcs+=1
        else:
            i+=1; out.append(f'line({pt(Q[i%n])})')
    if not arcs: return 'polygon(['+', '.join(pt(p) for p in Q)+'])'
    if out[-1].startswith('line(' ): out.pop()
    return f'path({pt(Q[0])}, '+', '.join(out)+')'
class W:
    """One part file."""
    def __init__(s,p): s.p=p; s.L=[]; s.n={}; s.par=[]; s.frames=[]; s.up=p.bed
    def nm(s,b): s.n[b]=s.n.get(b,0)+1; return b if s.n[b]==1 else f'{b}_{s.n[b]}'
    def sketch(s,plane,shapes,holes,why,base):
        k=s.nm(base); s.L.append(f'  // {why}\n  sketch {k}_plan on {plane} {{'); use=[]
        for i,(o,hs) in enumerate(shapes):
            s.L.append(f'    s{i} = {o}'); t=f's{i}'
            for j,h in enumerate(hs): s.L.append(f'    s{i}_h{j} = {h}'); t+=f' - s{i}_h{j}'
            use.append((f's{i}',t,bool(hs)))
        for a,t,h in use:
            if h: s.L.append(f'    {a}_cut = {t}')
        s.L.append('  }'); return k
def shapes(poly): return [(ring(q.exterior.coords),[ring(i.coords) for i in q.interiors]) for q in lib.polys(poly)]
GN={}
def emit_gear(w,g,win,a,b):
    G=GEAR[g]; ops=w.p.ops[a:b]; z0=min(o[3] for o in ops); z1=max(o[4] for o in ops); rel=[o for o in ops if abs(o[4]-o[3]-.4)<1e-6 and len(ops)>1]
    w.par+= [f'  param {g}_teeth: count = {G["teeth"]} "Teeth on {g}"']
    k=w.nm(f'gear_{g}'); turn=math.degrees(POSE['ph'][g])%(360/G['teeth']); sh=SHIFT.get(g,0)
    big=f'gear({g}_teeth, module: {f(G["m"])}, backlash: 0.125, turn: {f(turn)} deg'+(f', shift: {f(sh)}' if sh else '')+')'
    ws=shapes(win) if win is not None else []
    def one(name,lo,hi,off):
        w.L.append(f'  sketch {name}_plan on xy({f(lo)}) {{\n    teeth = '+big); t='teeth' if not off else 'offset(teeth, -0.2)'
        for i,(o,_) in enumerate(ws): w.L.append(f'    window_{i} = {o}'); t+=f' - window_{i}'
        w.L.append(f'    outline = {t}\n  }}\n  {name} = extrude({name}_plan, {f(hi-lo)})')
    w.L.append(f'  // Gear {g}, {G["teeth"]} teeth, module {f(G["m"])}')
    if rel:
        r=rel[0]; lo,hi=(z0+.4,z1) if abs(r[3]-z0)<1e-6 else (z0,z1-.4); one(k,lo,hi,False); w.L.append(f'  // Slightly smaller first layers, so the print cannot spread into the mesh'); one(k+'_relief',r[3],r[4],True)
    else: one(k,z0,z1,False)
def plane(z): return f'xy({f(z)})' if abs(z)>1e-9 else 'xy'
def noops(ops,sem):
    """Steps that change nothing (a second bore through a hole already there): leave them out of the feature list."""
    t=Part.__new__(Part); t._m=None; t.name='t'; t.ops=[]; v=0; out=set()
    for i,o in enumerate(ops):
        t.ops=t.ops+[o]; t._m=None; n=t.solid().volume()
        if abs(n-v)<1e-3 and not any(a<=i<b for a,(b,_,_) in sem.items()): out.add(i)
        v=n
    return out
def emit(p):
    w=W(p); sem={a:(b,g,win) for a,b,g,win in SEM.get(p.name,[])}; ops=p.ops; i=0; idle=noops(ops,sem)
    while i<len(ops):
        if i in sem: b,g,win=sem[i]; emit_gear(w,g,win,i,b); i=b; continue
        if i in idle: i+=1; continue
        o=ops[i]
        if o[1]=='p':
            thin=o[0]=='-' and o[4]-o[3]<.7; sh=shapes(o[2].buffer(.03,join_style=2).buffer(-.015,join_style=2) if thin else o[2])
            if not sh: i+=1; continue
            if o[0]=='+': k=w.sketch(plane(o[3]),sh,0,'Flat shape','body'); w.L.append(f'  {k} = extrude({k}_plan, {f(o[4]-o[3])})')
            else: k=w.sketch(plane(o[4]),sh,0,'Engraved marks and lettering' if thin and len(sh)>1 else 'Shallow groove' if thin else 'Opening',('marks' if thin else 'opening')); w.L.append(f'  {k} = cut({k}_plan, depth: {f(o[4]-o[3])})')
        elif o[1]=='c':
            a,b,r0,r1=o[2:6]; d=[b[j]-a[j] for j in range(3)]; L=math.dist(a,b); ax=abs(abs(d[2])-L)<1e-9
            if ax and r0==r1:                         # gather equal cylinders into one feature
                grp=[]; j=i
                while j<len(ops) and j not in sem and j not in idle and ops[j][1]=='c' and ops[j][0]==o[0] and ops[j][4]==ops[j][5]==r0 and [round(v,6) for v in(ops[j][2][2],ops[j][3][2])]==[round(v,6) for v in(a[2],b[2])]: grp.append(ops[j]); j+=1
                z0,z1=sorted((a[2],b[2])); sh=[(f'circle(r: {f(r0)}, center: {pt(q[2][:2])})',[]) for q in grp]
                dot=o[0]=='-' and r0<.7 and z1-z0<.7
                if o[0]=='+': k=w.sketch(plane(z0),sh,0,'Round boss or tube','boss'); w.L.append(f'  {k} = extrude({k}_plan, {f(z1-z0)})')
                else: k=w.sketch(plane(z1),sh,0,'Timing dot: one dot goes between the pair on the next gear' if dot else 'Bore' if r0>2 else 'Hole for a screw or a pin','timing_dot' if dot else 'bore' if r0>2 else 'hole'); w.L.append(f'  {k} = cut({k}_plan, depth: {f(z1-z0)})')
                i=j; continue
            if ax:
                k=w.nm('cone'); lo,hi=((a,r0),(b,r1)) if a[2]<b[2] else ((b,r1),(a,r0))
                w.L.append(f'  // {"Countersink" if o[0]=="-" else "Cone, so that nothing overhangs"}\n  sketch {k}_low on {plane(lo[0][2])} {{ c = circle(r: {f(lo[1])}, center: {pt(a[:2])}) }}\n  sketch {k}_high on {plane(hi[0][2])} {{ c = circle(r: {f(hi[1])}, center: {pt(a[:2])}) }}\n  {k} = '+(f'loft([{k}_low, {k}_high])' if o[0]=='+' else f'cut(loft: [{k}_low, {k}_high])'))
            else:
                k=w.nm('shaft' if o[0]=='+' else 'cross_bore'); u=[v/L for v in d]; s=1 if o[0]=='+' else -1; org=a
                w.L.append(f'  // {"Round bar" if s>0 else "Cross bore"}\n  frame {k}_at = place(origin: {pt(a if s>0 else b)}, z: {pt(u)})\n  sketch {k}_plan on {k}_at {{ c = circle(r: {f(r0)}) }}\n  {k} = '+(f'extrude({k}_plan, {f(L)})' if s>0 else f'cut({k}_plan, depth: {f(L)})'))
        else: special(w,i,o)
        i+=1
    return w
SQP=ring(SQ().exterior.coords); SQH=ring(SQ(.12).exterior.coords)
def yz(w,base,x,shape,h,sign,why):
    k=w.nm(base); w.L.append(f'  // {why}\n  sketch {k}_plan on yz({f(x)}) {{ outline = move({shape}, by: [0, {f(AZ)}]) }}\n  {k} = '+(f'extrude({k}_plan, {f(h)})' if sign>0 else f'cut({k}_plan, depth: {f(h)})'))
def stl(name,man):
    import trimesh; me=man.simplify(.008).to_mesh(); t=trimesh.Trimesh(np.asarray(me.vert_properties)[:,:3],np.asarray(me.tri_verts),process=False); open(f'{OUT}/{name}.stl.txt','w').write(base64.b64encode(t.export(file_type='stl')).decode()); return len(t.faces)
DONE=set()
def special(w,i,o):
    n=w.p.name[:3]
    if n=='A02': yz(w,'bar',AX+1.6,SQP,33.2,1,'Square bar, turned round at the corners to run in the bearing')
    elif n=='A04':
        b=o[2].bounding_box(); k=w.nm('arm' if o[0]=='+' else 'clamp_slit'); w.L.append(f'  // {"Arm and clamp" if o[0]=="+" else "Slit that lets the clamp grip and slip"}\n  sketch {k}_plan on {plane(b[2] if o[0]=="+" else b[5])} {{ outline = rect({f(b[3]-b[0])}, {f(b[4]-b[1])}, center: [{f((b[0]+b[3])/2)}, {f((b[1]+b[4])/2)}]) }}\n  {k} = '+(f'extrude({k}_plan, {f(b[5]-b[2])})' if o[0]=='+' else f'cut({k}_plan, depth: {f(b[5]-b[2])})'))
    elif n=='A01' and o[0]=='+': stl('a01_crown_gear_teeth',o[2]); w.L.append('  // Crown teeth, cut by rolling the 223-tooth wheel round the blank\n  crown = import("a01_crown_gear_teeth.stl")')
    elif n=='A01': yz(w,'socket',AX+17,SQH,20,-1,'Square socket for the crank arbor')
    elif n=='D11': stl('d11_phase_crown_teeth',o[2]); w.L.append('  // Crown teeth, cut by rolling gear b0 round the blank\n  crown = import("d11_phase_crown_teeth.stl")')
    elif n in('D12','D13'):
        bx,r,bz=D['ballX'],D['ballR'],D['ballZ']; a=PO['date']+math.pi*1.5; s=1 if n=='D12' else -1; z=[0,-s*math.sin(a),s*math.cos(a)]
        w.L.append(f'  // The ball, then everything on the other side of its middle removed\n  sketch ball_plan on xz {{ half = path([{f(bx)}, {f(bz-r)}], arc([{f(bx)}, {f(bz+r)}], through: [{f(bx+r)}, {f(bz)}])) }}\n  ball = revolve(ball_plan, axis: y, at: {f(bx)})\n  frame split_at = place(origin: [{f(bx)}, 0, {f(bz)}], z: {pt(z)}, x: [1, 0, 0])\n  sketch split_plan on split_at {{ all = rect(30, 30) }}\n  halved = cut(split_plan, depth: 10)')
    else: raise SystemExit(('special',w.p.name,o[0]))
COLOR=dict(bronze='#c08a48',bronze_d='#8f6434',steel='#9aa0a5',gold='#d8a84a',silver='#c4c6c4',wood='#7a4a28',white='#f0ede4',black='#5a5a60')
def bed(p):
    b=p.solid().bounding_box(); c=[(b[k]+b[k+3])/2 for k in range(3)]
    if p.name[:3] in('D12','D13'):
        a=PO['date']+math.pi*1.5; s=1 if p.name[:3]=='D12' else -1; return [D['ballX'],0,D['ballZ']],[0,s*math.sin(a),-s*math.cos(a)]
    if p.bed=='side': return ([c[0],-3,c[2]],[0,-1,0])
    return {'rear':([c[0],c[1],b[2]],[0,0,-1]),'front':([c[0],c[1],b[5]],[0,0,1]),'x+':([b[3],c[1],c[2]],[1,0,0]),'x-':([b[0],c[1],c[2]],[-1,0,0])}[p.bed]
FR={}                                                  # extra frames per part: name -> [(frame, origin, z, x)]
def fr(part,name,o,z=(0,0,1),x=(1,0,0)): FR.setdefault(part,[]).append((name,o,z,x))
def write(p,w):
    clean=lambda s:s.replace('"',"'").replace('\n',' ')
    if p.name[:3] in('A02','R01','R02','R03','R04','R05','R06','R07'): alt=['  or made by machine, material "360 brass"']
    else: alt=['  or made by print(process: "SLS"), material "PA12"']+(['  or made by machine, material "360 brass"'] if getattr(p,'gids',None) else [])
    o,z=bed(p); L=['partdown 2',f'part "{clean(p.name.split("_")[0]+" "+p.title)}" {{']+([f'  // {clean(p.note)}'] if p.note else [])+['  material "PETG"',f'  color "{COLOR[p.color]}"',f'  made by print(walls: {p.walls}, infill: {p.infill}, supports: false)']+alt+['']+w.par+['']+w.L+['','  frame hub = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])',f'  frame print_bed = place(origin: {pt(o)}, z: {pt(z)})']
    L+=[f'  frame {n} = place(origin: {pt(a)}, z: {pt(b)}, x: {pt(c)})' for n,a,b,c in FR.get(p.name,[])]+['}','']
    open(f'{OUT}/{low(p.name)}.part.txt','w').write('\n'.join(L))
# ================================================================ the assembly
S0_=POSE['samples'][0]; rows=POSE['samples']; per=223/48                 # crank turns in a year
par={b:('b1' if BODY[b]['frame']=='b1' else 'e34' if BODY[b]['frame']=='e3' else None) for b in BODY}; par.update({b:'b1' for b in('sat7','jup7','mar7','mercury','venus','sun','nod4')}); par['e6']='e34'
free={'k2':('k1','moon'),'sat6':('sat5','saturn'),'jup6':('jup5','jupiter'),'mar6':('mar5','mars'),'mercury':('mer5','mercury'),'venus':('ven5','venus'),'sun':('sun3','sun')}
geared={'e6':'k2','sat7':'sat6','jup7':'jup6','mar7':'mar6'}
rel=lambda s,b:s['st'][b]-(s['st'][par[b]] if par[b] else 0)
def rate(fn):   # measured from the solver, to check the exact fraction
    """Turns per crank turn, as an exact fraction, checked on every sample."""
    x=np.array([s['years']*per*TAU for s in rows]); y=np.array([fn(s) for s in rows]); k=(y[-1]-y[0])/(x[-1]-x[0]); assert np.abs(y-y[0]-k*(x-x[0])).max()<1e-5,'not linear'; q=Fraction(k).limit_denominator(3000000)
    for D_ in(500,5000,50000,300000):
        t=Fraction(k).limit_denominator(D_)
        if abs(float(t)-k)*x[-1]<1e-5: q=t; break
    return q
# exact rates, in turns per turn of the crank, from the tooth counts alone
EX={'b1':Fraction(-48,223)}; EX.update({b:Fraction(0) for b in BODY if b.startswith('fix')}); CAR={'case':None,'b1':'b1','e3':'e34','e34':'e34'}
for _ in range(60):
    for m in POSE['meshes']:
        c=CAR[m['carrier']]; A,B=GEAR[m['a']],GEAR[m['b']]
        if c and c not in EX: continue
        w=EX[c] if c else 0
        for u,v in((A,B),(B,A)):
            if u['body'] in EX and v['body'] not in EX and u['body'] not in('k2','e6','b3') and not(m['a'][:3] in('sat','jup','mar') and m['a'][3:]in('86a','65a','80a')): EX[v['body']]=w-(EX[u['body']]-w)*Fraction(u['teeth'],v['teeth'])
def exact(q,fn):
    r=float(rate(fn)); assert abs(float(q)-r)<2e-8,(q,r); return q
frac=lambda q:f'{q.numerator}' if q.denominator==1 else f'{q.numerator} / {q.denominator}'
deg=lambda v:f((math.degrees(v)+180)%360-180)
main={}                                                # body -> its first part
PARTS=[p for p in Part.REG]; 
for p in PARTS:
    if p.body not in main and p.body!='loose': main[p.body]=p.name
main['a']='A02_crank_shaft'; main['b1']='B01_b1_main_drive_wheel'
use=[]; J=[]; seen=set()
sg=1 if rate(lambda s:s['st']['a'])>0 else -1; ax_=((AX,0,AZ),(sg,0,0),(0,1,0)); fr('F01_main_plate','crank_axis',*ax_); fr('A02_crank_shaft','axle',*ax_)
J.append(f'  // The only input. One turn moves the machine 48/223 of a year, or 78.6 days\n  joint crank = revolute({low("F01_main_plate")}.crank_axis, {low("A02_crank_shaft")}.axle, same_way: true, limit: 0..3345 deg, at: 0 deg)')
NOTE=dict(b1='The main drive wheel: one turn a year',c='Moon train',d='Moon train',e2='The mean Moon, 254/19 turns a year',l='Calendar train',m='Calendar train',e34='The great lunar table: one turn in 8.88 years',k1='Carried round by the great table',n='Metonic pointer: 5 turns in 19 years',o='Games pointer: one turn in 4 years, the other way',p='Callippic train',q='Callippic pointer: one turn in 76 years',f='Eclipse train',g='Saros pointer: 4 turns in 223 months',h='Exeligmos train',i='Exeligmos pointer: one turn in 54 years',nod4='The lunar nodes: one turn backwards in 18.6 years')
def joint(b):
    if b in seen or b in('case','a','phase','loose') or b.startswith('fix'): return
    seen.add(b); P_=par[b]
    if P_: joint(P_)
    A=main[P_ or 'case']; axis=BODY[b]['axis'] if BODY.get(b) else [0,0]
    if b in('e6',): axis=[0,0]
    if b in('sat7','jup7','mar7','mercury','venus','sun','nod4'): axis=[0,0]
    fr(A,f'axis_{b}',(axis[0],axis[1],0)); a=low(A); m=low(main[b]); c=f'  // {NOTE[b]}\n' if b in NOTE else ''
    if b in free:
        drv,pid=free[b]; joint(drv); d={'moon':19.2,'saturn':26.0,'jupiter':16.4,'mars':19.2}.get(pid) or fol[pid]['d']; an=ph[pid]
        fr(main[drv],'pin',(d*math.cos(an),d*math.sin(an),0),x=(math.cos(an),math.sin(an),0))
        J.append(f'  // The pin on {low(main[drv]).split("_")[0]} drives the slot in {m.split("_")[0]}: this is where the uneven motion comes from\n  joint turn_{b} = revolute({a}.axis_{b}, {m}.hub, same_way: true, free: true, at: {deg(rel(S0_,b))} deg)\n  close slot_{pid} = pin_slot({m}.hub, {low(main[drv])}.pin, same_way: true)'); return
    if b in geared:
        k=geared[b]; joint(k); J.append(f'{c}  joint turn_{b} = revolute({a}.axis_{b}, {m}.hub, same_way: true, follows: turn_{k}, ratio: -1, at: {deg(rel(S0_,b))} deg)'); return
    J.append(f'{c}  joint turn_{b} = revolute({a}.axis_{b}, {m}.hub, same_way: true, follows: crank, ratio: {frac(exact(EX[b]-(EX[P_] if P_ else 0),lambda s:rel(s,b)))}, at: {deg(rel(S0_,b))} deg)')
for p in PARTS: joint(p.body) if p.body not in('b3',) else None
# The Moon pointer and its phase ball each follow two things at once, so each needs a bodiless frame that supplies the steady part.
open(f'{OUT}/steady_frame.part.txt','w').write('partdown 2\npart "Steady frame" {\n  // No body: it only adds a steady turn to an uneven one, as a differential does\n  frame hub = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])\n  frame spin = place(origin: [0, 0, 0], z: [1, 0, 0], x: [0, 1, 0])\n}\n')
dg=np.array([s['st']['b3']+rel(s,'e6') for s in rows]); fr('F01_main_plate','axis_moon',(0,0,0)); s0=POSE['samples'][0]
J.append(f'  // The true Moon: gear b3 turns against e6, which rides on the great table\n  use moon_steady = part("steady_frame.part")\n  joint moon_mean = revolute({low("F01_main_plate")}.axis_moon, moon_steady.hub, same_way: true, follows: crank, ratio: {frac(exact(-EX["e34"],lambda s:s["st"]["b3"]+rel(s,"e6")))}, at: {deg(dg[0])} deg)\n  joint turn_b3 = revolute(moon_steady.hub, {low(main["b3"])}.hub, same_way: true, follows: turn_k2, ratio: 1, at: {deg(-rel(s0,"e6"))} deg)')
seen.add('b3')
X=np.array([[s['st']['b3'],s['st']['b1'],1] for s in rows]); y=np.array([s['st']['phaseBall'] for s in rows]); co,res,_,_=np.linalg.lstsq(X,y,rcond=None); assert np.abs(X@co-y).max()<1e-5; ca,cb=round(co[0],6),round(co[1],6); print('phase ball =',ca,'x Moon +',cb,'x year wheel')
an=PO['moon']+math.pi/2; fr(main['b3'],'ball_axis',(0,0,D['ballZ']),(math.cos(an),math.sin(an),0),(-math.sin(an),math.cos(an),0)); fr('D11_phase_crown','ball_axis',(0,0,D['ballZ']),(1,0,0),(0,1,0))
r_=lambda s:s['st']['phaseBall']-an; stead=lambda s:r_(s)-ca*(-rel(s,'e6'))
J.append(f'  // The phase ball: the Moon minus the Sun\n  use phase_steady = part("steady_frame.part")\n  joint phase_mean = revolute({low(main["b3"])}.ball_axis, phase_steady.spin, same_way: true, follows: crank, ratio: {frac(exact(-int(ca)*EX['e34']+int(cb)*EX['b1'],stead))}, at: {deg(stead(s0))} deg)\n  joint turn_phase = revolute(phase_steady.spin, {low("D11_phase_crown")}.ball_axis, same_way: true, follows: turn_k2, ratio: {f(ca)}, at: {deg(ca*(-rel(s0,"e6")))} deg)')
main['phase']='D11_phase_crown'
# parts that ride with their body
for p in PARTS:
    n=low(p.name); inst=getattr(p,'inst',None)
    if p.body=='loose': continue
    use.append(f'  use {n} = part("{n}.part")' if not inst else f'  use {n} = part("{n}.part", copies: {len(inst)})')
    b='case' if p.body.startswith('fix') else p.body; host=main[b]
    if inst:
        for k,(dx,dy) in enumerate(inst): fr(host,f'{n.split("_")[0]}_{k}',(dx,dy,0)); J.append(f'  joint hold_{n.split("_")[0]}_{k} = fixed({low(host)}.{n.split("_")[0]}_{k}, {n}[{k}].hub, same_way: true)')
    elif p.name!=host: J.append(f'  joint hold_{n.split("_")[0]} = fixed({low(host)}.hub, {n}.hub, same_way: true)')
# rods, collars, screws
F=[]; col={3:0,4:0,7:0,5:0,12:0,13:0,14:0,15:0,18:0,19:0,22:0,23:0,24:0}; nc=0
open(f'{OUT}/rod.part.txt','w').write('partdown 2\npart "Steel rod" {\n  material "1018 steel"\n  color "#a9adb1"\n  bought\n  designation "Steel rod, {d} mm, cut to {length} mm"\n  param length: length = 20 in 5..80 "Length"\n  param d: length = 5 in 3..5 "Diameter"\n  sketch rod_plan on xy { rod = circle(d: d) }\n  rod = extrude(rod_plan, length)\n  frame low = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])\n}\n')
open(f'{OUT}/screw.part.txt','w').write('partdown 2\npart "M3 countersunk screw" {\n  material "304 stainless"\n  color "#b9bcc0"\n  bought\n  designation "ISO 10642 M3 x {length}"\n  param length: length = 12 in 6..16 "Length"\n  sketch shank_plan on xy { shank = circle(d: 2.6) }\n  shank = extrude(shank_plan, length, down: true)\n  sketch head_low on xy(-1.6) { c = circle(d: 2.6) }\n  sketch head_high on xy { c = circle(d: 5.6) }\n  head = loft([head_low, head_high])\n  sketch key_plan on xy { key = ngon(6, across: 2) }\n  key = cut(key_plan, depth: 1.1)\n  frame seat = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])\n}\n')
for k,(kind,b,a,c,r) in enumerate(hw):
    L=math.dist(a,c); z=[(c[j]-a[j])/L for j in range(3)]; host=main['case' if b=='case' else b]; fr(host,f'rod_{k}',a,z,(1,0,0) if abs(z[0])<.5 else (0,1,0)); use.append(f'  use rod_{k} = part("rod.part", length: {f(L)}, d: {f(2*r)})'); J.append(f'  joint hold_rod_{k} = fixed({low(host)}.rod_{k}, rod_{k}.low, same_way: true)')
    if k in col: J.append(f'  joint hold_collar_{k} = fixed(rod_{k}.low, {low("E07_flush_collar")}[{nc}].hub, same_way: true)'); nc+=1
    if k==20: J.append(f'  joint hold_collar_{k} = fixed(rod_{k}.low, {low("E09_small_collar")}.hub, same_way: true)')
use+= [f'  use {low("E07_flush_collar")} = part("{low("E07_flush_collar")}.part", copies: {nc})',f'  use {low("E09_small_collar")} = part("{low("E09_small_collar")}.part")']
cnt={}; done_=set()
for name,x,y,z,d in Part.SCREWS:
    p=next(q for q in PARTS if q.name==name); L=8 if name[:3] in('A03',) or (name[:2]=='F0' and name[2] in '67' and abs(y)<10) else 6 if name[:3]=='D14' else 12
    if name[:3] in('F06','F07') and abs(y)>200: continue
    cnt.setdefault(L,[]).append((name,x,y,z,d))
for L,v in sorted(cnt.items()):
    use.append(f'  use screws_{L} = part("screw.part", length: {L}, copies: {len(v)})')
    for k,(name,x,y,z,d) in enumerate(v): fr(name,f'screw_{L}_{k}',(x,y,z+(-.02*d)),(0,0,d)); J.append(f'  joint hold_screw_{L}_{k} = fixed({low(name)}.screw_{L}_{k}, screws_{L}[{k}].seat, same_way: true)')
# the two spiral followers slide along their pointers
for k,(b,ptr,t0) in enumerate((('n','E01_metonic_pointer',S0_['st']['n']/TAU-(4+FCQ)/47),('g','E02_saros_pointer',S0_['st']['g']/TAU-FCQ*4/223))):
    q=D['metonic' if b=='n' else 'saros']; r0=q['r0']+q['pitch']*t0; a=PTR[b]; tr=rate(lambda s:s['st'][b]); fr(ptr,'slide',(0,0,0),(math.cos(a),math.sin(a),0),(0,0,1))
    J.append(f'  // This follower creeps outward as its pointer turns\n  joint creep_{b} = prismatic({low(ptr)}.slide, {low("E06_spiral_slider")}[{k}].slide, same_way: true, follows: crank, per_turn: {f(abs(float(tr))*q["pitch"])}, at: {f(r0)})\n  joint hold_cap_{b} = fixed({low("E06_spiral_slider")}[{k}].hub, {low("E08_slider_cap")}[{k}].hub, same_way: true)')
fr('E06_spiral_slider','slide',(0,0,0),(1,0,0),(0,0,1)); use+=[f'  use {low(n)} = part("{low(n)}.part", copies: 2)' for n in('E06_spiral_slider','E08_slider_cap')]
for p in PARTS: write(p,emit(p))
first=[u for u in use if 'f01_main_plate' in u]; rest=[u for u in use if u not in first]
ex=lambda j:j
open(f'{OUT}/main.asm.txt','w').write('partdown 2\nassembly "Antikythera mechanism" {\n  // Every gear follows the crank through its tooth counts. Turn the crank and everything moves\n'+'\n'.join(first+rest)+'\n\n'+'\n'.join(J)+'\n}\n')
print(len(PARTS),'part files,',len(J),'joints')

# ---------------------------------------------------------------- the Build it tab: the same 27 steps as docs/assembly.md, each path checked by assembly.py
import re, assembly as asm_
P_all=asm_.load(); md=open(os.path.join(lib.ROOT,'docs','assembly.md')).read(); sec=re.split(r'\n### (\d+)\. ',md.split('## Steps')[1].split('## First run')[0])
def note(t):
    L=[l.strip() for l in t.strip().split('\n')[1:]]; out=[]
    for l in L:
        if not l or l.startswith('!') or set(l)<=set('|-: '): continue
        if l.startswith('|'): c=[x.strip() for x in l.strip('|').split('|')]; l='' if c[0] in('Pointer','Ring','Rod') else c[0]+': '+', '.join(c[1:])+'.'
        out.append(re.sub(r'\*\*|\*|`','',re.sub(r'^- ','',l)))
    return ' '.join(x for x in out if x)
NOTE={int(sec[i]):note(sec[i+1]) for i in range(1,len(sec),2)}
def inst_name(n):                                             # solver name -> body name in the assembly
    if n.startswith('HW'): return 'rod_'+n[2:]
    a,_,k=n.partition('#'); p=next(q for q in PARTS if q.name==a); return low(a)+(f'[{k or 0}]' if getattr(p,'inst',None) else '')
def touching(n,pool):
    M=P_all[n][1]; best=(9e9,None)
    for o in pool:
        Q=P_all[o][1]; a,b=M.bounding_box(),Q.bounding_box()
        if any(a[k]>b[k+3]+3 or b[k]>a[k+3]+3 for k in range(3)): continue
        g=M.min_gap(Q,3); best=min(best,(g,o))
        if g<.02: break
    return best
def way(d):
    if min(abs(abs(x)-1) for x in d)>1e-6: return [round(x,4) for x in d]
    k=max(range(3),key=lambda i:abs(d[i])); return ('+' if d[k]>0 else '-')+'xyz'[k]
GLUED=('B02','A01','F09','C06','C11','C10','C04','C09','B05','P02','P05','P08','Q02','Q03','Q04','Q06','Q08','Q09','Q14','Q15','D09','D16','D13','R0')
screw_at={}
for L,v in sorted(cnt.items()):
    for k,(name,x,y,z,d) in enumerate(v):
        c=name[:3]; st_=asm_.DRIVE.get(c) or (4 if abs(x)<30 else 1) if c in asm_.DRIVE or c=='F01' else 13 if abs(abs(y)-90)<1 else 12
        screw_at.setdefault(st_,[]).append((f'screws_{L}[{k}]',low(name),way((0,0,d))))
pool={}; steps=[]; gaps=[]; nc_={k:i for i,k in enumerate(k for k in range(len(hw)) if k in col)}
for i,(asm,title,moves) in enumerate(asm_.STEPS,1):
    here=pool.setdefault(asm,[]); mv=[]; up=None
    def add(b,on,d,**kw):
        global up_
        m=dict(add=b,on=on); 
        m['from']=way(d) if not isinstance(d,str) else d; m.update(kw); mv.append(m)
    for d,names in moves:
        for x in names:
            grp=pool.pop(x[1:]) if x[0]=='@' else [x]
            if here:
                if x[0]=='@':
                    b=min(((*touching(n,here),n) for n in grp),key=lambda t:t[0]); on,n=b[1],b[2]; gaps.append((b[0],x,on))
                else: n=x; g,on=touching(n,here); gaps.append((g,n,on))
                on=on or here[0]; kw={}
                if n.startswith('HW') or (x[0]!='@' and n[:3] in GLUED or n[:2]=='R0'): kw['glue']=True
                add(inst_name(n),inst_name(on),d,**kw)
            here+=grp
            if not x.startswith(('@','HW')):                  # the collar goes on as soon as its gear is in place
                for k in list(nc_)+[20]:
                    a=hw[k]; H='HW%d'%k
                    if H in here and k not in screw_at.get('done',[]):
                        zc=a[2][2]; M=lib.cyl_m((a[2][0],a[2][1],zc),(a[2][0],a[2][1],zc+1.3),COLR if k!=20 else 4,COLR if k!=20 else 4); b='case' if a[1]=='case' else a[1]
                        C=asm_.place(M,b,POSE['samples'][0]) if b!='fix' else M
                        if x in P_all and P_all[x][0]!=P_all[H][0] and P_all[x][1].min_gap(C,1)<.75: add('e09_small_collar' if k==20 else f'e07_flush_collar[{nc_[k]}]','rod_%d'%k,(0,0,-1),glue=True); screw_at.setdefault('done',[]).append(k)
    mk=lambda *q:[dict(zip(('add','on','from'),t),**({'glue':True} if len(t)>3 else {})) for t in q]
    if i==9: mv=mk(('c06_k_eccentric','c05_e3_e4_table','-z',1),('rod_5','c06_k_eccentric','-z',1),('c18_f1_f2','c05_e3_e4_table','-y'),('c05_e3_e4_table','c03_e2_tube','-z'))
    if i==19:
        for m in mv:
            if m['add']=='rod_21': m['from']='-z'
    if i==26: mv=[m for m in mv if m['add'][:3] not in('d12','d13')]; mv[:0]=mk(('d13_ball_black','d12_ball_white','+z',1),('d12_ball_white','d10_moon_cap','-z'))
    if i==14:
        for k,pt_ in enumerate(('e01_metonic_pointer','e02_saros_pointer')): mv[:0]=[{'add':f'e06_spiral_slider[{k}]','on':pt_,'from':'+z'},{'add':f'e08_slider_cap[{k}]','on':f'e06_spiral_slider[{k}]','from':'-z','glue':True}]
    for b,on,d in screw_at.get(i,[]): mv.append({'add':b,'on':on,'from':d,'by':'screw'})
    side=None
    for m in mv:
        if isinstance(m['from'],str) and m['from'][1]=='z' and m['from']!=side and asm!='crank': side=m['from']; m['up']=side
    steps.append(dict(title=title,note=NOTE[i],moves=mv))
print('collars placed',len(screw_at.get('done',[])),'of',len(nc_)+1,'; steps',len(steps),'; loose contacts',[(round(g,2),a,b) for g,a,b in gaps if g>.35])
tab=dict(title='Build it',about='Print the parts and put them together',show='build',format='2.116',
  buy=[dict(name='PETG filament',note='About 2.2 kg. Three colours look good: frame, bronze and steel.'),dict(name='Brass nail, 1.5 mm',note='Cut down, one for each spiral follower.',count=2),dict(name='CA glue'),dict(name='Dry lubricant',note='PTFE or silicone, a light coat on teeth and rods.'),dict(name='Paint and a fine marker',note='To make the timing dots easy to see.')],
  tools=['3D printer, bed at least 235 mm square','2 mm hex key','Hacksaw and file, for the steel rod','5 mm and 3 mm drill bits, to clean holes'],
  before=[dict(title='Print the fit test first',note='Nobody has built this yet, so test the fits before you print two kilograms. Print the parts C10, C11, C04, C07, R02 and one collar E07. C10 should slide on R02 by hand without rocking. A 5 mm rod should spin freely in a 5.4 mm bore. C04 and C07, laid flat with their centres 50 mm apart, should turn together without binding. If they bind, set horizontal expansion to -0.05 mm in your slicer and try again.'),
          dict(title='Mark the timing dots',note='Where two gears meet, the single dot on one goes between the pair of dots on the other. Paint the dots and carry each up to the tooth tips with a marker. After every gear that you add, move it by hand through its play. If it does not click freely, stop and find out why.')],
  steps=steps,flexible=['screws_12[0]'])      # this screw goes in after the main wheel is turned out of its way, which the animation cannot show
json.dump(tab,open(f'{OUT}/build_it.tab.txt','w'),indent=1,ensure_ascii=False)
