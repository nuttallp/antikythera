#!/usr/bin/env python3
"""Single source of truth for the Antikythera reconstruction.

Emits spec/mechanism.json: every axis, gear, tooth count, module, z-layer, mesh and
pin-and-slot. The simulator, the film and the CAD all read this file.

Units: mm at 2x the size of the original. Origin = b axis on the FRONT face of the Main Plate.
+x right, +y up, +z toward a viewer looking at the FRONT dial. Angles CCW-positive from front.

Tooth counts:  back half  Freeth et al. 2006/2008/2021 (Table S8);
               front half Freeth et al. 2021, Fig. 3e/3f.
"""
import json, math, random, sys, os
HERE=os.path.dirname(os.path.abspath(__file__))
rad=math.radians
def P(r,deg): return (r*math.cos(rad(deg)), r*math.sin(rad(deg)))
def add(a,b): return (a[0]+b[0],a[1]+b[1])
def dist(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def circ(c1,r1,c2,r2,side):
    d=dist(c1,c2)
    if d>r1+r2 or d<abs(r1-r2) or d==0: return None
    a=(r1*r1-r2*r2+d*d)/(2*d); h=math.sqrt(max(0,r1*r1-a*a))
    ux,uy=(c2[0]-c1[0])/d,(c2[1]-c1[1])/d
    return (c1[0]+a*ux-side*h*uy, c1[1]+a*uy+side*h*ux)

# ------------------------------------------------------------------ z layers (z of layer's back face)
BT,BP=4.0,5.0          # back-train gear thickness / layer pitch
FT,FP=3.6,4.4          # front-train gear thickness / layer pitch
Z={}
for i,n in enumerate("A B D C I F G H J K L".split()): Z[n]=-6-BT-i*BP     # behind main plate
Z['b1']=1.0; B1T=5.0
z=Z['b1']+B1T+0.8
for i in range(1,9): Z[f'P{i}']=round(z,3); z+=FP
Z['strap']=round(z,3); z+=6.0+0.8
for i in range(7,0,-1): Z[f'L{i}']=round(z,3); z+=FP
Z['cp']=round(z,3); z+=5.0+0.8
Z['S']=round(z,3); z+=FP
Z['sub']=round(z,3); z+=4.0
Z['front_end']=round(z,3)
Z['back']=round(Z['L']-1.0-5.0,3)

# ------------------------------------------------------------------ containers
frames={'case':{'parent':None,'axis':[0,0]},
        'b1':{'parent':'case','body':'b1','axis':[0,0]},
        'e3':{'parent':'case','body':'e34','axis':[0,-32]}}
bodies=[]; meshes=[]; pins=[]
def body(id,frame,axis,gears,**kw):
    b=dict(id=id,frame=frame,axis=[round(axis[0],5),round(axis[1],5)],gears=[],**kw)
    for g in gears:
        gid,teeth,m,layer=g[:4]
        b['gears'].append(dict(id=gid,teeth=teeth,m=round(m,6),z=Z[layer],layer=layer,
            t=B1T if gid=='b1' else (BT if Z[layer]<0 else FT)))
    bodies.append(b); return b
def mesh(a,b): meshes.append([a,b])

# ================================================================== BACK HALF (extant gears)
b=(0,0); e=(0,-32.0); n=(0,115.0); g=(0,-115.0)
m_=circ(e,125,n,34,1);  m_=m_ if m_[0]<0 else circ(e,125,n,34,-1)
l_=max((circ(b,51,m_,74.5,s) for s in(1,-1)),key=lambda p:-p[0])
d_=add(e,P(79.5,51.0))
c_=max((circ(b,51,d_,36,s) for s in(1,-1)),key=lambda p:-p[1])
f_=max((circ(e,120.5,g,42,s) for s in(1,-1)),key=lambda p:p[0])
o_=add(n,P(58.5,184)); q_=add(n,(47,-3)); p_=max((circ(n,37.5,q_,36,s) for s in(1,-1)),key=lambda p:p[1])
i_=add(g,(-46,9)); h_=min((circ(g,40,i_,37.5,s) for s in(1,-1)),key=lambda p:p[1])

body('a','side',(0,0),[],crown=dict(id='a1',teeth=48,m=1.0),name='Input crank')
body('b1','case',b,[('b1',223,1.0,'b1'),('b2',64,1.0,'A')],name='Main drive wheel (mean Sun)')
body('c','case',c_,[('c1',38,1.0,'A'),('c2',48,1.0,'B')])
body('d','case',d_,[('d1',24,1.0,'B'),('d2',127,1.0,'C')])
body('e2','case',e,[('e2',32,1.0,'C'),('e5',50,1.0,'G')],name='Mean sidereal Moon')
body('e34','case',e,[('e3',223,1.0,'F'),('e4',188,1.0,'I')],name='Lunar apsides table')
KOFF=2.2                       # 1.1 mm in the original
KM2=(50+KOFF)/50               # e6/k2 module makes the eccentric axis close exactly on e
body('k1','e3',(0,50.0),[('k1',50,1.0,'G')])
body('k2','e3',(0,50.0+KOFF),[('k2',50,KM2,'H')])
body('e6','case',e,[('e6',50,KM2,'H'),('e1',32,1.0,'D')],name='True Moon')
body('b3','case',b,[('b3',32,1.0,'D')],name='Moon pointer arbor',output='moon')
body('l','case',l_,[('l1',38,1.0,'A'),('l2',53,1.0,'B')])
body('m','case',m_,[('m1',96,1.0,'B'),('m3',27,1.0,'F'),('m2',15,1.0,'G')])
body('n','case',n,[('n2',15,1.0,'F'),('n1',53,1.0,'G'),('n3',57,1.0,'H')],name='Metonic arbor',output='metonic')
body('o','case',o_,[('o1',60,1.0,'H')],name='Games arbor',output='games')
body('p','case',p_,[('p1',60,1.0,'F'),('p2',12,1.0,'J')])
body('q','case',q_,[('q1',60,1.0,'J')],name='Callippic arbor',output='callippic')
body('f','case',f_,[('f1',53,1.0,'I'),('f2',30,1.0,'J')])
body('g','case',g,[('g1',54,1.0,'J'),('g2',20,1.0,'K')],name='Saros arbor',output='saros')
body('h','case',h_,[('h1',60,1.0,'K'),('h2',15,1.0,'L')])
body('i','case',i_,[('i1',60,1.0,'L')],name='Exeligmos arbor',output='exeligmos')
for x in [('b2','c1'),('c2','d1'),('d2','e2'),('b2','l1'),('l2','m1'),('m3','e3'),('e5','k1'),('k2','e6'),('e1','b3'),
          ('m2','n1'),('n3','o1'),('n2','p1'),('p2','q1'),('e4','f1'),('f2','g1'),('g2','h1'),('h2','i1')]: mesh(*x)
pins.append(dict(id='moon',driver='k1',follower='k2',d=19.2,note='lunar anomaly; original d=9.6, offset=1.1 mm'))

# ================================================================== FRONT HALF on b1 (Fig 3e)
A,B,C,D=60.0,-30.0,-120.0,150.0           # spokes at 1,4,7,10 o'clock
STRAP=A-79.0                              # Strap axis: 11 deg off the spokes
body('fix_rear','case',b,[('fx51',51,1.0,'P1'),('fx49',49,1.0,'P2')],fixed=True,name='Fixed gears 51 / 49')
mA=P(61.5,A); mB=P(55.5,B); mC=P(47.5,C)
iMer,iVen=66.0,53.0; pMer=P(iMer,STRAP); pVen=P(iVen,STRAP+180)
mer4=min((circ(mA,64.5,pMer,30,s) for s in(1,-1)),key=lambda p:-math.hypot(*p))
ven4=min((circ(mC,30,pVen,44.5,s) for s in(1,-1)),key=lambda p:-math.hypot(*p))
mN=55.5*2/(64+48)
body('mer2','b1',mA,[('mer72',72,1.0,'P1'),('mer89',89,1.0,'P8')],planet='mercury')
body('mer4','b1',mer4,[('mer40',40,1.0,'P8')],planet='mercury',idler=True)
body('mer5','b1',pMer,[('mer20',20,1.0,'P8')],planet='mercury')
body('nod2','b1',mB,[('nod62',62,1.0,'P2'),('nod64',64,mN,'P4')],planet='nodes')
body('nod4','case',b,[('nod48',48,mN,'P4')],planet='nodes',output='nodes',name='Dragon Hand')
body('ven2','b1',mC,[('ven44',44,1.0,'P1'),('ven34',34,1.0,'P8')],planet='venus')
body('ven4','b1',ven4,[('ven26',26,1.0,'P8')],planet='venus',idler=True)
body('ven5','b1',pVen,[('ven63',63,1.0,'P8')],planet='venus')
for x in [('fx51','mer72'),('mer89','mer40'),('mer40','mer20'),('fx51','ven44'),('ven34','ven26'),('ven26','ven63'),
          ('fx49','nod62'),('nod64','nod48')]: mesh(*x)
followers=[dict(id='mercury',driver='mer5',i=iMer,d=round(0.39*iMer,4),layer='P5'),
           dict(id='venus',driver='ven5',i=iVen,d=round(0.72*iVen,4),layer='P6')]

# ================================================================== FRONT HALF on CP (Fig 3f) - packed by search
PILLAR_L=[P(104,s+45) for s in(A,B,C,D)]
RMAX=112.0
mSat,mJup,mMar=0.86,1.0,0.9
Dsat,Djup,Dmar=86*mSat,65*mJup,80*mMar
AU=dict(mars=1.52,jupiter=5.20,saturn=9.58)
dS,dJ,dM=26.0,16.4,19.2; oS,oJ,oM=dS/AU['saturn'],dJ/AU['jupiter'],dM/AU['mars']
def solve(seed):
    R=random.Random(seed); u=lambda a,b:R.uniform(a,b)
    aS,aJ,aM=u(0,360),u(0,360),u(0,360)
    X=P(54,u(0,360)); Y=P(60,u(0,360))
    S6,J6,M6=P(Dsat,aS),P(Djup,aJ),P(Dmar,aM)
    S5=add(S6,P(oS,u(0,360))); J5=add(J6,P(oJ,u(0,360))); M5=add(M6,P(oM,u(0,360)))
    ms=u(.88,1.0); mj=u(.95,1.05); mm=u(.9,1.0)
    S4=circ(X,50.5*ms,S5,54*ms,R.choice((1,-1))); J4=circ(Y,42.5*mj,J5,41.5*mj,R.choice((1,-1))); M4=circ(Y,39*mm,M5,55.5*mm,R.choice((1,-1)))
    if not(S4 and J4 and M4): return None
    Zs=None
    for _ in range(12):
        c=add(X,P(54,u(0,360)))
        if 62<math.hypot(*c)<79 and dist(c,Y)>28+32+2.5: Zs=c;break
    if Zs is None or dist(X,Y)<26+32+2.5: return None
    # items per layer: (centre, radius, tag) - same tag never collides with itself
    tubes=dict(L1=17,L2=0,L3=15,L4=0,L5=13.5,L6=0,L7=0)
    G=lambda c,t,m,tag:(c,t*m/2+m,tag)
    st=lambda c,r,tag:(c,r,tag)
    mid=((M5[0]+M6[0])/2,(M5[1]+M6[1])/2); tower=[st(M6,6,'m'),st(mid,6,'m'),st(M5,6,'m')]
    L={
     'L1':[G(X,61,ms,'s'),G(S4,40,ms,'s'),G(S5,68,ms,'s'),st(Y,6.5,'y'),st(J6,9.5,'j'),st(J4,5,'j4'),*tower,st(M4,5,'m4'),st(Zs,6.5,'z')],
     'L2':[G(S6,86,mSat,'s'),G(b,86,mSat,'s'),st(Y,6.5,'y'),st(J6,9.5,'j'),st(J4,5,'j4'),*tower,st(M4,5,'m4'),st(Zs,6.5,'z')],
     'L3':[G(Y,45,mj,'j'),G(J4,40,mj,'j'),G(J5,43,mj,'j'),st(S6,5,'s'),*tower,st(M4,5,'m4'),st(Zs,6.5,'z')],
     'L4':[G(J6,65,mJup,'j'),G(b,65,mJup,'j'),st(Y,6.5,'y'),*tower,st(M4,5,'m4'),st(Zs,6.5,'z')],
     'L5':[G(Y,38,mm,'m'),G(M4,40,mm,'m'),G(M5,71,mm,'m'),st(J6,5,'j'),st(Zs,6.5,'z')],
     'L6':[G(M6,80,mMar,'m'),G(b,80,mMar,'m'),st(Zs,6.5,'z')],
     'L7':[st(M6,5,'m'),st(Zs,8.5,'z'),st(b,14,'b')]}
    # non-meshing members of a train must also clear one another
    extra=[(X,61*ms/2,S5,68*ms/2,ms),(Y,45*mj/2,J5,43*mj/2,mj),(Y,38*mm/2,M5,71*mm/2,mm)]
    worst=99
    for a,ra,bb,rb,mo in extra: worst=min(worst,dist(a,bb)-ra-rb-2*mo)
    for k,items in L.items():
        for c,r,t in items:
            if tubes[k] and math.hypot(*c)>1e-6: worst=min(worst,math.hypot(*c)-r-tubes[k])
            
            if (RMAX if k in('L1','L2','L3') else 109.2)-math.hypot(*c)-r<0: return None
            for pp in PILLAR_L: worst=min(worst,dist(c,pp)-r-4.8)
        for ii in range(len(items)):
            for jj in range(ii):
                if items[ii][2]!=items[jj][2]: worst=min(worst,dist(items[ii][0],items[jj][0])-items[ii][1]-items[jj][1])
        if worst<0.4: return None
    # S-layer in front of CP: 56 fixed, 52@X, 64@Y, 56@Zs   (all module 1)
    for (c,r) in((X,27),(Y,33),(Zs,29)): worst=min(worst,RMAX-math.hypot(*c)-r)
    worst=min(worst,math.hypot(*Zs)-29-29, dist(Zs,Y)-29-33)
    return (worst,dict(X=X,Y=Y,Zs=Zs,S4=S4,S5=S5,S6=S6,J4=J4,J5=J5,J6=J6,M4=M4,M5=M5,M6=M6,ms=ms,mj=mj,mm=mm)) if worst>0.4 else None

cache=os.path.join(HERE,'cp_layout.json')
if os.path.exists(cache) and '--search' not in sys.argv: best=json.load(open(cache))
else:
    import multiprocessing as mp, time
    def chunk(k):
        out=None
        for sd in range(k*20000,(k+1)*20000):
            r=solve(sd)
            if r and (out is None or r[0]>out[0]): out=r
        return out
    best=None; t0=time.time(); mp.set_start_method('fork')
    with mp.Pool() as pool:
        for k,r in enumerate(pool.imap_unordered(chunk,range(int(sys.argv[sys.argv.index('--search')+1])))):
            if r and (best is None or r[0]>best[0]): best=r; print('clearance %.2f chunk %d %.0fs'%(r[0],k,time.time()-t0),flush=True)
    if not best: sys.exit('no CP layout found')
    json.dump(best,open(cache,'w'),indent=1)
clear,W=best
g_=lambda k:tuple(W[k])
body('fix_front','case',b,[('fx56',56,1.0,'S')],fixed=True,name='Fixed gear 56')
body('sat2','b1',g_('X'),[('x52',52,1.0,'S'),('sat61',61,W['ms'],'L1')],planet='saturn')
body('sat4','b1',g_('S4'),[('sat40',40,W['ms'],'L1')],planet='saturn',idler=True)
body('sat5','b1',g_('S5'),[('sat68',68,W['ms'],'L1')],planet='saturn')
body('sat6','b1',g_('S6'),[('sat86a',86,mSat,'L2')],planet='saturn')
body('sat7','case',b,[('sat86b',86,mSat,'L2')],planet='saturn',output='saturn',name='Saturn')
body('jup2','b1',g_('Y'),[('y64',64,1.0,'S'),('jup45',45,W['mj'],'L3'),('mar38',38,W['mm'],'L5')],planet='jupiter')
body('jup4','b1',g_('J4'),[('jup40',40,W['mj'],'L3')],planet='jupiter',idler=True)
body('jup5','b1',g_('J5'),[('jup43',43,W['mj'],'L3')],planet='jupiter')
body('jup6','b1',g_('J6'),[('jup65a',65,mJup,'L4')],planet='jupiter')
body('jup7','case',b,[('jup65b',65,mJup,'L4')],planet='jupiter',output='jupiter',name='Jupiter')
body('mar4','b1',g_('M4'),[('mar40',40,W['mm'],'L5')],planet='mars',idler=True)
body('mar5','b1',g_('M5'),[('mar71',71,W['mm'],'L5')],planet='mars')
body('mar6','b1',g_('M6'),[('mar80a',80,mMar,'L6')],planet='mars')
body('mar7','case',b,[('mar80b',80,mMar,'L6')],planet='mars',output='mars',name='Mars')
body('sun3','b1',g_('Zs'),[('sun56',56,1.0,'S')],planet='sun')
for x in [('fx56','x52'),('x52','sun56'),('fx56','y64'),('sat61','sat40'),('sat40','sat68'),('sat86a','sat86b'),
          ('jup45','jup40'),('jup40','jup43'),('jup65a','jup65b'),('mar38','mar40'),('mar40','mar71'),('mar80a','mar80b')]: mesh(*x)
pins+= [dict(id='saturn',driver='sat5',follower='sat6',d=dS),dict(id='jupiter',driver='jup5',follower='jup6',d=dJ),dict(id='mars',driver='mar5',follower='mar6',d=dM)]
iSun=math.hypot(*W['Zs'])
followers.append(dict(id='sun',driver='sun3',i=round(iSun,4),d=round(iSun/24,4),layer='L7'))

# ------------------------------------------------------------------ nested output tubes (radii)
tubes=[]; r=3.95
for nme,start in [('meansun','P3'),('nodes','P4'),('mercury','P5'),('venus','P6'),('sun','L7'),('mars','L6'),('jupiter','L4'),('saturn','L2'),('date','cp')]:
    tubes.append(dict(id=nme,ri=round(r,3),ro=round(r+1.2,3),z0=Z[start])); r+=1.5
display=dict(ringZ=94.6,ringPitch=2.6,ringT=2.0,
  rings=[dict(id='date',ro=84,ri=80),dict(id='saturn',ro=79,ri=70.5),dict(id='jupiter',ro=69.5,ri=61),dict(id='mars',ro=60,ri=51.5),
         dict(id='sun',ro=50.5,ri=42),dict(id='venus',ro=41,ri=32.5),dict(id='mercury',ro=31.5,ri=23)],
  nodesZ=113.5,b0Z=116.0,capZ=119.0,capPlate=132.0,capTop=139.0,capR=39.0,ballX=29.0,ballR=7.0,ballZ=125.5,phaseM=0.8,moonTip=96.0,
  dialZ=[93.8,96.4],dialHole=86.0,zodiac=[86.5,97.0],calendar=[98.0,110.0],
  metonic=dict(c=[0,115],r0=70.0,pitch=6.2,turns=5,cells=235),saros=dict(c=[0,-115],r0=70.6,pitch=7.6,turns=4,cells=223),
  games=dict(r=10.5),callippic=dict(r=12.0),exeligmos=dict(r=20.0))
spec=dict(display=display,units='mm, 2x original',
  layers=Z, dims=dict(BT=BT,BP=BP,FT=FT,FP=FP,B1T=B1T,rmax=RMAX,mp=[-116,-108,116,120],mpT=5,backT=5,subT=4,cpT=5,strapT=6,caseHalfW=116,caseHalfH=220,cpR=112),
  spokes=dict(A=A,B=B,C=C,D=D), strapAngle=STRAP,
  pillars=dict(long=[[round(v,4) for v in p] for p in PILLAR_L], short=[[round(v,4) for v in p] for p in
     [add(P(sx*98,STRAP),P(sy*24,STRAP+90)) for sx in(1,-1) for sy in(1,-1)]], sunLug=[round(v,4) for v in P(44,D)]),
  frames=frames,bodies=bodies,meshes=meshes,pinslots=pins,followers=followers,tubes=tubes,cpClearance=round(clear,3))
json.dump(spec,open(os.path.join(HERE,'mechanism.json'),'w'),indent=1)
open(os.path.join(HERE,'..','src','mechanism.js'),'w').write('// generated by spec/build_spec.py - do not edit\nexport default '+json.dumps(spec)+';\n')
ng=sum(len(b['gears']) for b in bodies)+1
print('gears:',ng,'bodies:',len(bodies),'CP clearance %.2f'%clear, 'z range',Z['back'],Z['front_end'])
# ------------------------------------------------------------------ 2D sanity: centre distances + same-layer clearances
gi={gg['id']:(bb,gg) for bb in bodies for gg in bb['gears']}
def pos(bb):
    a=bb['axis']; return (a[0],a[1]-32) if bb['frame']=='e3' else tuple(a)
bad=0; mset={frozenset(x) for x in meshes}
for a1,b1_ in meshes:
    (ba,ga),(bb,gb)=gi[a1],gi[b1_]; want=(ga['teeth']*ga['m']+gb['teeth']*gb['m'])/2; got=dist(pos(ba),pos(bb))
    if abs(want-got)>1e-3: bad+=1; print('CENTRE',a1,b1_,want,got)
    if ga['z']!=gb['z']: bad+=1; print('LAYER',a1,b1_)
ids=list(gi)
for i in range(len(ids)):
    for j in range(i):
        (ba,ga),(bb,gb)=gi[ids[i]],gi[ids[j]]
        if ga['z']!=gb['z'] or frozenset((ids[i],ids[j])) in mset: continue
        gap=dist(pos(ba),pos(bb))-(ga['teeth']/2+1)*ga['m']-(gb['teeth']/2+1)*gb['m']
        if gap<0.8: bad+=1; print('CLASH',ids[i],ids[j],round(gap,2),ga['layer'])
print('2D problems:',bad)
