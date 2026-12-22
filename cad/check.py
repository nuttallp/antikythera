"""Poses the whole printed assembly with the kinematic solver and looks for solid-to-solid collisions."""
import sys, itertools, time
from parts import *
def place(M,body,s):
    st,axs=s['st'],s['axes']
    if body=='case': return M
    if body=='a': return M.translate([0,0,-AZ]).rotate([math.degrees(st['a']),0,0]).translate([0,0,AZ])
    if body=='phase':
        an=PO['moon']+math.pi/2+st['b3']; r=math.degrees(st['phaseBall']-PO['moon']-math.pi/2); return M.translate([0,0,-bz]).rotate([r,0,0]).translate([0,0,bz]).rotate([0,0,math.degrees(an)])
    x,y=axs.get(body,[0,0]); return M.rotate([0,0,math.degrees(st[body])]).translate([x,y,0])
def bodies():
    out=[]
    for p in Part.REG:
        if p.body=='loose': continue
        for k,(dx,dy) in enumerate(getattr(p,'inst',[(0,0)])): out.append((p.name+(f'#{k}' if k else ''),p.body,p.solid().translate([dx,dy,0]) if (dx or dy) else p.solid()))
    for k,(kind,body,a,b,r) in enumerate(hw): out.append((f'HW{k}_{kind[:3]}_{body}',body,cyl_m(a,b,r,r)))
    return out
def run(ns,verbose=True):
    B=bodies(); bad={}; t0=time.time()
    for n in ns:
        s=POSE['samples'][n]; P=[(nm,b,place(M,b,s)) for nm,b,M in B]; bb=[p[2].bounding_box() for p in P]
        for i,j in itertools.combinations(range(len(P)),2):
            if P[i][1]==P[j][1] and n!=ns[0]: continue
            a,b=bb[i],bb[j]
            if a[0]>=b[3] or b[0]>=a[3] or a[1]>=b[4] or b[1]>=a[4] or a[2]>=b[5] or b[2]>=a[5]: continue
            v=(P[i][2]^P[j][2]).volume()
            if v>0.02: k=(P[i][0],P[j][0]); bad.setdefault(k,[]).append((n,round(v,2)))
        if verbose: print(f'pose {n}: {time.time()-t0:.0f}s, {len(bad)} clashing pairs so far',flush=True)
    return bad
def mutation():
    """Prove the checker can fail: turn single gears by half a tooth and expect a clash."""
    res=[]; s=POSE['samples'][3]; name={g:p for p in Part.REG for op in p.ops for g in GEAR if p.body==GEAR[g]['body']}
    for m in POSE['meshes']:
        fix=lambda b:'case' if b.startswith('fix_') else b; A=[p for p in Part.REG if p.body==fix(GEAR[m['a']]['body'])]; Bp=[p for p in Part.REG if p.body==GEAR[m['b']]['body']]
        U=lambda L:m3.Manifold.batch_boolean([p.solid() for p in L],m3.OpType.Add)
        g=GEAR[m['b']]; a=place(U(A),fix(GEAR[m['a']]['body']),s); ok=(a^place(U(Bp),g['body'],s)).volume(); half=(a^place(U(Bp).rotate([0,0,180/g['teeth']]),g['body'],s)).volume(); res.append((m['a'],m['b'],round(ok,3),round(half,1)))
    return res
if __name__=='__main__':
    if 'mutation' in sys.argv:
        R=mutation(); print(len(R),'meshes; overlap when correct max',max(r[2] for r in R),'mm3; overlap when half a tooth out, min',min(r[3] for r in R),'mm3'); sys.exit()
    ns=[int(x) for x in sys.argv[1:]] or [0,7,23]
    for k,v in sorted(run(ns).items(),key=lambda kv:-max(x[1] for x in kv[1])): print(k,v[:4])
