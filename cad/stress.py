"""Load paths, tooth bending and 3-D voxel FEM of the critical printed joints. Writes ../docs/stress.md
These are calculations, not physical tests."""
import scipy.sparse as sp, subprocess, time, sys
from collections import defaultdict
from parts import *
import scipy.sparse as sp
E_,NU=2000.0,0.38; SY,SZ=45.0,25.0      # PETG: modulus, Poisson ratio, in-plane yield, interlayer strength (MPa)
W=json.loads(subprocess.run(['node','-e',"import('../src/kinematics.js').then(({Mechanism})=>{const M=new Mechanism(),N=2000,a=M.solve(0),b=M.solve(-2*Math.PI*N),r={};for(const k in b)r[k]=(b[k]-a[k])/(-2*Math.PI*N);console.log(JSON.stringify(r))})"],cwd=HERE,capture_output=True,text=True).stdout)
frame_w=lambda c:0 if c=='case' else W[SPEC['frames'][c]['body']]
rel=lambda gid,c:(0 if GEAR[gid]['body'].startswith('fix_') else W[GEAR[gid]['body']])-frame_w(c)
# ------------------------------------------------ running torque: gravity on every bearing, mu=0.25, 0.1 N spring-in per bearing
MU,RHO=0.25,1.27e-6*9.81; mass=defaultdict(float)
for p in Part.REG: mass[p.body]+=p.solid().volume()*(1.0 if p.infill==100 else .55)*RHO*p.qty
RB=defaultdict(lambda:2.7,b1=11.4,e34=6.2,e2=4.0,nod4=6.65,mercury=8.15,venus=9.65,sun=11.15,mar7=12.65,jup7=14.15,sat7=15.65,n=3.7,o=3.7,q=3.7,g=3.7,i=3.7,b3=3.7,e6=3.7,a=3.7,sat2=6.5,jup2=6.5,sun3=6.5,sat5=7.2,jup5=6.8,mar5=16)
fr=lambda b:BODY[b]['frame'] if b in BODY else 'case'; P=0; carried=sum(m for b,m in mass.items() if fr(b)=='b1')
for b,m in mass.items():
    if b in('case','loose','phase'): continue
    w=abs(W['a'] if b=='a' else W[b]-frame_w(fr(b) if fr(b) in('b1','e3') else 'case')); P+=MU*(m+.1+(carried if b=='b1' else 0))*RB[b]*w
T_run=P/.8/(223/48); T_slip=80.0; T_b1=T_slip*223/48
# ------------------------------------------------ tooth bending
def section(z,x=0):
    """min of t^2/(6h) over the root region of a unit-module tooth loaded at its tip (Lewis' construction, on the real profile)"""
    p=gear2d(z,1.0,0,x); best=9e9
    for r in np.linspace(z/2-1.2+x,z/2+.3,40):
        g=p.intersection(LineString([(r,-1.5),(r,1.5)])); L=[q for q in(g.geoms if hasattr(g,'geoms') else [g]) if q.distance(Point(r,0))<1e-6]
        if L: best=min(best,L[0].length**2/(6*(z/2+1+x-r)))
    return best
SLOW={'l2~m1':('n',300),'b2~l1':('n',300),'m2~n1':('n',300),'n3~o1':('o',30),'n2~p1':('q',33),'p2~q1':('q',33),'m3~e3':('g',300),'e4~f1':('g',300),'f2~g1':('g',300),'g2~h1':('i',54),'h2~i1':('i',54)}
rows=[]
for m in POSE['meshes']:
    k=m['a']+'~'+m['b']; pw=SLOW[k][1]*abs(W[SLOW[k][0]]) if k in SLOW else T_b1
    for gid in(m['a'],m['b']):
        g=GEAR[gid]; w=abs(rel(gid,m['carrier'])); 
        if w<1e-6: continue
        F=pw/(w*g['teeth']*g['m']/2); s=F/(g['t']*g['m']*section(g['teeth'],SHIFT.get(gid,0))); rows.append((SY/s,gid,k,g['teeth'],F,s,'pointer blocked by a 3 N finger' if k in SLOW else 'fast output jammed, crank slipping'))
rows.sort()
# ------------------------------------------------ 3-D voxel FEM
def hexK(h):
    C=np.zeros((6,6)); lam=E_*NU/((1+NU)*(1-2*NU)); mu=E_/(2*(1+NU)); C[:3,:3]=lam; C[range(3),range(3)]+=2*mu; C[range(3,6),range(3,6)]=mu
    c=np.array([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]])*2-1; K=np.zeros((24,24)); Bc=None
    def B(xi):
        dN=np.array([[c[a,0]*(1+c[a,1]*xi[1])*(1+c[a,2]*xi[2]),c[a,1]*(1+c[a,0]*xi[0])*(1+c[a,2]*xi[2]),c[a,2]*(1+c[a,0]*xi[0])*(1+c[a,1]*xi[1])] for a in range(8)])/8*2/h
        M=np.zeros((6,24))
        for a in range(8): x,y,z=dN[a]; M[:,3*a:3*a+3]=[[x,0,0],[0,y,0],[0,0,z],[y,x,0],[0,z,y],[z,0,x]]
        return M
    q=1/math.sqrt(3)
    for i in(-q,q):
        for j in(-q,q):
            for k in(-q,q): b=B((i,j,k)); K+=b.T@C@b*(h/2)**3
    return K,C@B((0,0,0)),c
def voxel(M,h):
    from matplotlib.path import Path
    b=M.bounding_box(); n=[int(math.ceil((b[i+3]-b[i])/h)) for i in range(3)]; X=b[0]+(np.arange(n[0])+.5)*h; Y=b[1]+(np.arange(n[1])+.5)*h; G=np.stack(np.meshgrid(X,Y,indexing='ij'),-1).reshape(-1,2); V=np.zeros(n,bool)
    for k in range(n[2]):
        a=np.zeros(len(G),bool)
        for c in M.slice(b[2]+(k+.5)*h).to_polygons(): a^=Path(np.vstack([c,c[:1]])).contains_points(G)
        V[:,:,k]=a.reshape(n[0],n[1])
    return V,np.array(b[:3])
def fem(M,h,fixed,load,force):
    """fixed/load: predicates on node coordinates; force: total vector, or ('torque',T) about z through (0,0)."""
    V,o=voxel(M,h); K,S,c=hexK(h); el=np.argwhere(V); off=np.array([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]]); N=(el[:,None,:]+off); dims=np.array(V.shape)+1
    ids=N[...,0]*dims[1]*dims[2]+N[...,1]*dims[2]+N[...,2]; u,inv=np.unique(ids,return_inverse=True); inv=inv.reshape(ids.shape); co=np.stack(np.unravel_index(u,dims),1)*h+o
    fx=fixed(co); ld=load(co); assert fx.sum()>8 and ld.sum()>0,(fx.sum(),ld.sum()); f=np.zeros((len(u),3))
    if force[0]=='torque': r2=(co[ld,:2]**2).sum(1); f[ld,0]=-co[ld,1]; f[ld,1]=co[ld,0]; f[ld]*=force[1]/r2.sum()
    else: f[ld]=np.array(force)/ld.sum()
    d=(inv[:,:,None]*3+np.arange(3)).reshape(len(el),24); I=np.repeat(d,24,1).ravel(); J=np.tile(d,(1,24)).ravel(); A=sp.csr_matrix((np.tile(K.ravel(),len(el)),(I,J)),shape=(3*len(u),)*2)
    free=np.repeat(~fx,3); A=A[free][:,free]; b=f.ravel()[free]; D=1/A.diagonal(); x=np.zeros_like(b); r=b.copy(); z=D*r; p=z.copy(); rz=r@z; nb=np.linalg.norm(b)
    for it in range(8000):
        q=A@p; a=rz/(p@q); x+=a*p; r-=a*q
        if np.linalg.norm(r)<1e-6*nb: break
        z=D*r; rn=r@z; p=z+rn/rz*p; rz=rn
    U=np.zeros(3*len(u)); U[free]=x; s=(U[d]@S.T); vm=np.sqrt(.5*((s[:,0]-s[:,1])**2+(s[:,1]-s[:,2])**2+(s[:,2]-s[:,0])**2)+3*(s[:,3:]**2).sum(1)); cen=co[inv].mean(1)
    near=fx[inv].any(1)|ld[inv].any(1)                     # discard the clamped and loaded layer, which is singular
    near_=near; vm2=np.where(near_,0,vm); sz=np.where(near_,0,np.maximum(s[:,2],0)); return dict(n=len(el),vm=np.percentile(vm2[~near_],99.9),sz=np.percentile(sz[~near_],99.9),u=np.abs(U).max(),it=it,where=cen[vm2.argmax()].round(1).tolist())
by={p.name:p for p in Part.REG}; R=lambda c,x=0,y=0:np.hypot(c[:,0]-x,c[:,1]-y); T_moon=T_b1/(254/19); Fk=T_moon/19.2; J=[]
def job(t,name,h,fixed,load,force,desc,M=None): 
    t0=time.time(); r=fem(M or by[name].solid(),h,fixed,load,force); r.update(title=t,desc=desc); r['sf']=min(SY/max(r['vm'],1e-9),SZ/max(r['sz'],1e-9)); J.append(r); print(t,{k:(round(v,3) if isinstance(v,float) else v) for k,v in r.items() if k not in('title','desc')},round(time.time()-t0),'s',flush=True)
if __name__=='__main__':
    print('running torque at crank %.0f N.mm, slip setting %.0f N.mm, b1 torque %.0f'%(T_run,T_slip,T_b1)); [print(*[round(x,2) if isinstance(x,float) else x for x in r]) for r in rows[:8]]
    trim=lambda M,z0,z1:M.trim_by_plane([0,0,1],z0).trim_by_plane([0,0,-1],-z1)
    job('b2 drive tube and hexagon key','B02_b2_wheel',.8,lambda c:c[:,2]>5.0,lambda c:(c[:,2]<-6)&(R(c)>29),('torque',T_b1),f'{T_b1:.0f} N.mm torsion from b1 into b2')
    job('Bridge spindle, side load at gear 49','F02_bridge_spindle',.8,lambda c:c[:,2]>1e9 if False else (c[:,2]>-5.9)&(np.min([R(c,x,y) for x,y in BR],0)<6.2),lambda c:c[:,2]>13.5,(12.0,0,0),'12 N sideways at the tip of the spindle')
    job('k1 pin wheel, pin load on the hole','C07_k1',.5,lambda c:R(c)<6.3,lambda c:R(c,19.2*math.cos(ph['moon']),19.2*math.sin(ph['moon']))<1.95,(Fk*math.sin(ph['moon']),-Fk*math.cos(ph['moon']),0),f'{Fk:.1f} N tangential on the 3 mm pin')
    job('k2 slot wheel, pin load on the slot wall','C08_k2',.5,lambda c:R(c)<3.3,lambda c:(abs(c[:,0]-19.2)<1)&(c[:,1]>1.6)&(c[:,1]<2.3),(0,Fk,0),f'{Fk:.1f} N on the slot wall')
    A=ax('mar5'); B=ax('mar6'); T56=T_b1/abs(rel('mar71','b1')); Fm=T56/ps['mars']['d']
    job('Mars eccentric tower','Q04_mars_eccentric',.7,lambda c:c[:,2]>CPZ-.1,lambda c:c[:,2]<Z['L5']+.6,(Fm,0,0),f'{Fm:.1f} N sideways at the journal')
    d=fol['venus']['d']; Tv=T_b1/abs(rel('ven63','b1')); Fv=min(Tv/d,T_b1/(fol['venus']['i']))
    job('Venus follower arm','P14_venus_follower',.7,lambda c:R(c)<10.3,lambda c:(c[:,0]>88)&(abs(c[:,1])<2.6)&(c[:,2]<32.5),(0,Fv,0),f'{Fv:.1f} N at full reach',M=trim(by['P14_venus_follower'].solid(),28,33))
    job('Long pillar (one of four carries 40%)','B03_long_pillar',.5,lambda c:c[:,2]<6.4,lambda c:c[:,2]>CPZ-.5,(.4*T_b1/104,0,0),f'{.4*T_b1/104:.1f} N shear at the Circular Plate')
    job('Longest output tube (mean Sun), torsion','P01_mean_sun_bar',.4,lambda c:c[:,2]<19.7,lambda c:c[:,2]>112,('torque',60.0),'60 N.mm twist',M=trim(by['P01_mean_sun_bar'].solid(),19.2,119))
    L=['# Strength check','','Finite-element and tooth-bending calculations for the printed parts, run by `cad/stress.py`. **These are calculations. No physical print has been tested.**','',f'Material model: PETG, E = {E_:.0f} MPa, yield {SY:.0f} MPa in the layer plane, {SZ:.0f} MPa between layers.','',
    f'- Estimated torque to turn the machine at the crank: **{T_run:.0f} N·mm** (friction coefficient 0.25, every bearing loaded by its own weight; an ideal lower bound).',f'- Slip-clamp setting assumed on the crank: **{T_slip:.0f} N·mm**, well above the estimate because real prints run rougher than the model. That is {T_slip/46:.1f} N at the handle.','','## Printed joints (3-D voxel finite elements)','','| Joint | Load | Elements | Peak von Mises (MPa) | Peak layer-peeling (MPa) | Movement (mm) | Safety factor |','|---|---|---|---|---|---|---|']
    L+=[f"| {r['title']} | {r['desc']} | {r['n']:,} | {r['vm']:.1f} | {r['sz']:.1f} | {r['u']:.2f} | **{r['sf']:.1f}** |" for r in J]
    L+=['','Peaks are 99.9th-percentile element stresses, leaving out the clamped and loaded element layers, where a voxel model is singular.','','## Weakest teeth (full load at the tip of one tooth)','','| Gear | Mesh | Teeth | Load case | Force (N) | Stress (MPa) | Safety factor |','|---|---|---|---|---|---|---|']
    L+=[f'| {r[1]} | {r[2]} | {r[3]} | {r[6]} | {r[4]:.1f} | {r[5]:.1f} | **{r[0]:.1f}** |' for r in rows[:12]]
    L+=['','## Second opinion on the weakest tooth','','The 38-tooth Mars gear was also solved with the print solver of the 3D Builds model, which reads the walls, infill and print direction: 23.7 N on the tip of one tooth, hexagon held. It gives a safety factor of **1.73** in a typical PETG print, against 1.8 above.']
    L+=['','## What this does not cover','','- A jam inside the slow back trains (debris in e3, or a Callippic gear glued to its plate). Those trains gear down by up to 76 times, so the crank clamp cannot protect them. Turn every shaft by hand before closing the case.','- Creep, heat and layer defects.','']
    open('../docs/stress.md','w').write('\n'.join(L)+'\n')
