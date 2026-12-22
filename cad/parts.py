"""Every printable part of the 2x Antikythera model. Geometry is in assembly coordinates; parts that turn are drawn
about their own axis (x=y=0) in the pose of 27 April 205 BC with body angle subtracted, so poses.json places them."""
from lib import *
D=SPEC['display']; MP=SPEC['dims']['mp']; ax=lambda b:BODY[b]['axis']; ph=POSE['phase']
BZ=Z['back']; BF=BZ+5            # back plate rear / front faces
CPZ=Z['cp']; SUB=Z['sub']; ST=Z['strap']; R5=2.55   # press hole for 5 mm rod
ROD=2.7                          # running bore on 5 mm rod (radius)
hw=[]                            # bought hardware: (kind, body, p0, p1, radius)
def rod5(body,x,y,z0,z1): hw.append(('rod 5 mm',body,(x,y,z0),(x,y,z1),2.5))
def pin3(body,x,y,z0,z1): hw.append(('pin 3 mm',body,(x,y,z0),(x,y,z1),1.5))
FL=SPEC['followers']; fol={f['id']:f for f in FL}; ps={p['id']:p for p in SPEC['pinslots']}
COLR,COLT=4.9,1.7                # flush collar
def recess(p,zface,inward): p.cyl(0,0,COLR+.35,zface,zface+inward*(COLT+.35),'-')

# ======================================================================== FRAME
COLF=[(108,112),(-108,112),(108,-100),(-108,-100)]; COLB=[(108,90),(-108,90),(108,-90),(-108,-90)]
BR=[(-26,-56),(22,-56),(6,40)]
p=Part('F01_main_plate','case','Main Plate',bed='front',color='bronze_d',group='frame',note='Everything hangs from this plate.')
p.add(box(*MP).buffer(-4).buffer(4),-5,0).bore(11.65,-5,0)
for b in('c','l'): p.bore(R5,-5,0,*ax(b))
for b in('d','m'): p.cyl(*ax(b),7,-9.4,-5).bore(R5,-9.4,0,*ax(b))
for x,y in BR: p.csk(x,y,0,-5)
for x,y in COLF: p.csk(x,y,-5,0)
for x,y in COLB: p.csk(x,y,0,-5)
for s in(1,-1): p.cyl(106,14*s,1.35,-5.1,.1,'-')          # crank bracket: screwed on from the rear, the wheel covers the front
for k in range(4): p.cyl(104*math.cos(math.pi/4+k*math.pi/2),104*math.sin(math.pi/4+k*math.pi/2),4.2,-.4,.1,'-')
p=Part('F02_bridge_spindle','case','Bridge and fixed spindle',color='bronze_d',group='frame',infill=100,walls=6,note='Carries fixed gears 51 and 49; also the front bearing of axis e.')
br=hull(circle(0,0,13),circle(0,-32,10)); 
br=unary_union([br]+[hull(circle(0,0 if y>0 else -32,8),circle(x,y,6)) for x,y in BR])
p.add(br,-15,-11)
for x,y in BR: p.cyl(x,y,6,-11,-5)
p.cyl(0,0,7.5,-11,6.8).add(hexagon(12.99),6.8,14.6).bore(3.95,-15,14.6).bore(3.95,-15,-11,0,-32)
for x,y in BR: p.cyl(x,y,1.35,-14,-4.9,'-')
for n,(cols,a,b,t) in dict(F03_front_column=(COLF,0,SUB,'Front column'),F04_rear_column=(COLB,BF,-5,'Rear column')).items():
    p=Part(n,'case',t,color='bronze_d',qty=4,group='frame',walls=5); p.inst=[(x-cols[0][0],y-cols[0][1]) for x,y in cols]
    p.cyl(*cols[0],5.8,a,b).cyl(*cols[0],1.35,a-.01,a+12,'-').cyl(*cols[0],1.35,b-12,b+.01,'-')
p=Part('F09_glide_pad','case','Glide pad under the rim of b1',qty=4,color='steel',group='frame',infill=100,note='Glue into the four shallow pockets of the Main Plate. The original has brackets here.'); c0=(104*math.cos(math.pi/4),104*math.sin(math.pi/4)); p.cyl(*c0,4,-.4,.75); p.inst=[(0,0),(-2*c0[0],0),(-2*c0[0],-2*c0[1]),(0,-2*c0[1])]
# front sub-plate with fixed 56
p=Part('F05_front_subplate_gear56','case','Front sub-plate with fixed gear 56',bed='front',color='bronze_d',group='frame',note='Fixed gear 56 drives the Sun, Mars, Jupiter and Saturn.')
fr=box(-116,-108,116,120).difference(box(-103,-95,103,107)); arm=unary_union([LineString([(0,0),c]).buffer(9) for c in COLF]).intersection(box(-116,-108,116,120))
p.add(unary_union([fr,arm,circle(0,0,34)]),SUB,SUB+4).cyl(0,0,24,SUB-.8,SUB+.01).gear('fx56',relief='rear',to=SUB+.01)
p.bore(17.4,Z['S'],SUB+4)
for x,y in COLF: p.csk(x,y,SUB+4,SUB)
DM=[(x*96,y) for x in(1,-1) for y in(-101.5,113.5)]
for x,y in DM: p.cyl(x,y,1.35,SUB,SUB+4.1,'-')
# back plate: two tiles
def spiral_pts(c,r0,pitch,turns,off=0.0,n=90):
    """Greek two-centre spiral: half-circles struck alternately from the dial centre and a point half a pitch above it.
    Seen from the back, clockwise from 12 o'clock. Returned in front coordinates."""
    P=[]; r=r0+off
    for h in range(int(turns*2)):
        cy=0 if h%2==0 else pitch/2
        # right half (back view) for even h: from top to bottom clockwise; left half for odd h
        rr=r+pitch/2*h+(0 if h%2==0 else 0)
        for k in range(n+1):
            a=math.pi/2-math.pi*k/n if h%2==0 else -math.pi/2-math.pi*k/n
            P.append((-(rr*math.cos(a))+c[0], rr*math.sin(a)+cy*(-1)*(-1 if False else 1)*(1 if h%2 else 0)+c[1]))
    return P
def spiral_r(turn,r0,pitch):
    """Radius of the two-centre spiral seen from the dial centre after `turn` revolutions."""
    h=int(math.floor(turn*2+1e-9)); rr=r0+pitch/2*h
    if h%2==0: return rr
    a=math.pi/2-TAU*turn; cy=pitch/2; s=math.sin(a)*cy
    return s+math.sqrt(max(0,s*s-cy*cy+rr*rr))
def ray(c,turn,r0,r1): a=math.pi/2-TAU*turn; return LineString([(-r0*math.cos(a)+c[0],r0*math.sin(a)+c[1]),(-r1*math.cos(a)+c[0],r1*math.sin(a)+c[1])])
def glyph(s,h,c,turn,r,w=.5): a=math.pi/2-TAU*turn; t=affinity.scale(text2d(s,h,w),-1,1,origin=(0,0)); return shift(rot(shift(t,0,r),-(a-math.pi/2)),*c)
def dial_plate(name,up):
    q=D['metonic'] if up else D['saros']; c=q['c']; T=q['turns']
    p=Part(name,'case','Back plate, '+('Metonic' if up else 'Saros')+' half',color='bronze_d',group='frame',note='Print with the engraved face on the bed.')
    p.add(box(-116,.1 if up else -220,116,220 if up else -.1),BZ,BF)
    groove=LineString(spiral_pts(c,q['r0'],q['pitch'],T)).buffer(.9,quad_segs=3); p.cut(groove,BZ,BZ+2)
    eng=[]
    for i in range(q['cells']+1):
        t=i/q['cells']*T; r=spiral_r(min(t,T-1e-6),q['r0'],q['pitch'])
        if t<T-1e-6 or True: eng.append(ray(c,t,r+.9,r+q['pitch']-.9).buffer(.22,cap_style=2))
    if up:
        for i,m in enumerate(POSE['metonic']):
            if m['first']: t=(i+.5)/235*T; eng.append(glyph('L',2.6,c,t,spiral_r(t,q['r0'],q['pitch'])+q['pitch']/2,.45))
    else:
        for g in POSE['glyphs']:
            t=(g['n']-.5)/223*T; s=('Σ' if g['lunar'] else '')+('Η' if g['solar'] else ''); eng.append(glyph(s,3.1,c,t,spiral_r(t,q['r0'],q['pitch'])+q['pitch']/2,.45))
    subs=[('o',D['games']['r'],4,['ΛΑ','ΛΒ','ΛΓ','ΛΔ'],-1),('q',D['callippic']['r'],4,['Α','Β','Γ','Δ'],1)] if up else [('i',D['exeligmos']['r'],3,['Ο','Η','ΙϚ'.replace('Ϛ','ϛ')],1)]
    for b,r,n,lab,sg in subs:
        a=ax(b); eng.append(circle(*a,r+.3,20).difference(circle(*a,r-.3,20)))
        for k in range(n): eng.append(ray(a,k/n,4.5,r).buffer(.25)); eng.append(glyph(lab[k],2.8,a,sg*(k+.5)/n,r*.68))
    p.cut(unary_union(eng),BZ,BZ+.45)
    def boss(b,ztop,r,bore): p.cyl(*ax(b),r,BF-.01,ztop); p.bore(bore,BZ,ztop,*ax(b))
    if up:
        boss('n',Z['H']-.5,7,3.95); boss('o',Z['H']-.5,7,3.95); boss('q',Z['J']-.5,7,3.95); boss('p',Z['J']-.5,6.5,R5)
        boss('m',Z['H']-1,6.5,R5); p.cyl(*ax('m'),3.9,Z['H']-1.01,Z['G']-.5); p.bore(R5,BZ,Z['G'],*ax('m'))
    else:
        boss('e6',Z['H']-.5,7,3.95); boss('g',Z['K']-.5,7,3.95); boss('i',Z['L']-.5,6,3.95); boss('h',Z['L']-.5,6,R5); boss('f',Z['J']-.5,6.5,R5)
    for x,y in COLB:
        if (y>0)==up: p.csk(x,y,BZ,BF)
    for x in(-90,-50,50,90): p.csk(x,8 if up else -8,BZ,BF)
    for x in(-108,0,108): p.csk(x,213 if up else -213,BZ,BF)
    return p
dial_plate('F06_back_plate_upper',True); dial_plate('F07_back_plate_lower',False)
p=Part('F08_back_splice','case','Back plate splice bar',color='bronze_d',group='frame',infill=100); p.add(box(-100,-15,100,15).buffer(-3).buffer(3),BF,BF+3.6)
for x in(-90,-50,50,90):
    for y in(8,-8): p.cyl(x,y,1.35,BF-.1,BF+3.7,'-')

# ======================================================================== INPUT
AZ=Z['b1']+2.5+24; AX=111.5
def crown():
    b1=gear2d(223,1.0,0,backlash=-0.10); sec=b1.intersection(Polygon([(0,0),(140,-14),(140,14)]).difference(circle(0,0,104))).simplify(.004)
    base=ext(sec,5.6).translate([0,0,Z['b1']-.3])
    def rx(M,a): return M.translate([0,0,-AZ]).rotate([math.degrees(a),0,0]).translate([0,0,AZ])
    tool=[]
    for k in range(-26,27):
        f=k/26*2.4*TAU/223; t=base.rotate([0,0,math.degrees(f)]); tool.append(rx(t,-f*223/48))
    one=m3.Manifold.batch_boolean(tool,m3.OpType.Add)
    a=(AX-1.02,0,AZ); bl=cyl_m(a,(AX+1.35,0,AZ),26.7,26.7)-cyl_m((AX-2,0,AZ),(AX+1.35,0,AZ),20.6,20.6)
    keep=cyl_m((AX-3,0,AZ),(AX+1.5,0,AZ),27,27)
    one=(one^bl).simplify(.012)                       # only the bite this tooth takes out of the blank, to 12 microns
    for k0 in range(0,48,8): bl=(bl-m3.Manifold.batch_boolean([rx(one,TAU*k/48) for k in range(k0,k0+8)],m3.OpType.Add)).simplify(.004)
    return max(bl.decompose(),key=lambda m:m.volume())
def sqx(s): return ext(SQ(s),60)
p=Part('A01_crown_gear_a1','a','Input crown gear a1 (48)',bed='x+',color='bronze',group='input',infill=100,note='Meshes at right angles with the rim of b1.')
p.mesh(crown()).rod((AX+1.3,0,AZ),(AX+5.6,0,AZ),26.7).mesh(sqx(.12).rotate([0,90,0]).translate([AX-3,0,AZ]),'-')
p=Part('A02_crank_shaft','a','Crank arbor',bed='side',color='steel',group='input',infill=100); p.mesh(sqx(0).trim_by_plane([0,0,-1],-33.2).rotate([0,90,0]).translate([AX+1.6,0,AZ]))
p=Part('A03_crank_bracket','case','Crank bearing bracket',color='bronze_d',group='input',bed='x+',infill=100)
W=MP[2]+2
p.add(box(W,-20,W+7,20),-10,AZ+10).add(box(96,-20,W+.1,20),-10,-5.05)
p.rod((W-1,0,AZ),(W+8,0,AZ),3.95,'-')
for s in(1,-1): p.csk(106,14*s,-10,-5.05)
p=Part('A04_crank_handle','a','Crank handle',bed='x-',color='wood',group='input',infill=60)
hx=W+20; p.note='The hub is a slip clamp: tighten its M3 screw only until the crank turns the machine. If anything jams, the crank slips.'
p.rod((hx,0,AZ),(hx+8,0,AZ),9.5).mesh(m3.Manifold.cube([8,12,46]).translate([hx,-6,AZ])).rod((hx,0,AZ+46),(hx+8,0,AZ+46),6).rod((hx+7,0,AZ+46),(hx+32,0,AZ+46),4.6)
p.mesh(m3.Manifold.cube([8,15,9]).translate([hx,-7.5,AZ-17])).rod((hx-1,0,AZ),(hx+9,0,AZ),3.72,'-').mesh(m3.Manifold.cube([10,1.6,30]).translate([hx-1,-.8,AZ-30]),'-')
p.rod((hx+4,-9,AZ-12.8),(hx+4,0,AZ-12.8),1.7,'-').rod((hx+4,0,AZ-12.8),(hx+4,9,AZ-12.8),1.35,'-')

# ======================================================================== MAIN DRIVE WHEEL b1
sp=SPEC['spokes']; rA=math.radians
b1w=windows(24,93,4,26,rA(sp['A']),5)
p=Part('B01_b1_main_drive_wheel','b1','b1: main drive wheel (223)',group='sun',walls=5,note='One turn is one year. Prints at 225 mm across: use a brim.')
p.gear('b1',relief='rear',win=b1w).cut(hexagon(19.75),0,7)
for b in('mer2','nod2','ven2'): p.bore(R5,1,6,*ax(b)); rod5('b1',*ax(b),1,(Z['P4'] if b=='nod2' else Z['P8'])+3.4)
lug=SPEC['pillars']['sunLug']; p.add(shift(rot(box(-6,-5,6,5),rA(sp['D'])),*lug),6,Z['P3']-.05); p.cyl(*lug,1.35,7,Z['P3'],'-')
for x,y in SPEC['pillars']['long']+SPEC['pillars']['short']: p.csk(x,y,1,6)
p=Part('B02_b2_wheel','b1','b2 (64) with drive tube',group='sun',infill=100,note='Tube passes through the Main Plate and keys into b1.')
p.gear('b2',relief='rear').cyl(0,0,11.3,-6.01,.9).add(hexagon(19.5),.89,6).bore(7.75,-10,6)
for n,key,z0,z1,t in(('B03_long_pillar','long',6,CPZ,'Long pillar (b1 to Circular Plate)'),('B04_short_pillar','short',6,ST,'Short pillar (b1 to Strap)')):
    L=SPEC['pillars'][key]; p=Part(n,'b1',t,qty=4,color='bronze_d',group='sun',walls=5); x,y=L[0]; r=4.4 if key=='long' else 4.0
    p.inst=[(a-x,b-y) for a,b in L]; p.cyl(x,y,r,z0,z1).cyl(x,y,1.35,z0-.01,z0+11,'-').cyl(x,y,1.35,z1-11,z1+.01,'-')
p=Part('B05_fixed_51_49','case','Fixed gears 51 and 49',color='bronze_d',group='sun',infill=100,note='Glue on the spindle hexagon. These never turn.')
p.gear('fx51',relief='rear').gear('fx49',to=10.39).cut(hexagon(13.2),6,16)

# ======================================================================== BACK TRAIN
def stud(b,z0,z1): rod5('case',*ax(b),z0,z1)
p=Part('C01_c1_c2','c','c1 (38) + c2 (48)',group='moon'); p.gear('c2',relief='rear').gear('c1',to=-11.01).bore(ROD,-15,-6); recess(p,-15,1); stud('c',-14.8,0)
p=Part('C02_d1_d2','d','d1 (24) + d2 (127)',group='moon'); p.gear('d2',relief='rear',win=windows(14,56,5,11,0,4)).gear('d1',to=-21.01).bore(ROD,-25,-11); recess(p,-25,1); stud('d',-24.8,0)
p=Part('C03_e2_tube','e2','e2 (32) with tube to e5',group='moon',infill=100); p.gear('e2',relief='rear') if False else p.gear('e2',relief='front').cyl(0,0,6.0,-35.9,-24.99).add(hexagon(10.39),-40,-35.89).bore(4.0,-40,-21); p.bed='front'
p=Part('C04_e5','e2','e5 (50)',group='moon'); p.gear('e5',relief='rear').cut(hexagon(10.6),-41,-35)
p=Part('C05_e3_e4_table','e34','e3 (223) + e4 (188): lunar apsides table',group='saros',walls=5,note='Turns once in 8.88 years carrying k1 and k2.')
w34=windows(17,80,4,24,math.pi/2,5); wr=circle(0,0,99,40).difference(circle(0,0,80.01,40))
p.gear('e3',relief='rear',win=w34).gear('e4',win=w34,to=-31.01).bore(6.25,-35,-26)
kk=hull(circle(0,50,3.9),circle(0,52.2,3.9)); p.cut(kk.buffer(.1),-35.1,-32).bore(R5,-35,-26,0,52.2)
p=Part('C06_k_eccentric','e34','Eccentric stud for k1/k2',color='steel',group='moon',infill=100,note='2.2 mm between the two axes makes the lunar anomaly.')
p.cyl(0,50,5.5,-40.3,-35).add(kk,-35.01,-32.1).bore(R5,-41,-32,0,52.2); hw.append(('rod 5 mm','e34',(0,52.2,-44.8),(0,52.2,-26.2),2.5))
def pinhole(p,d,a,z0,z1): p.cyl(d*math.cos(a),d*math.sin(a),1.52,z0-.01,z1+.01,'-')
p=Part('C07_k1','k1','k1 (50) with pin',group='moon'); p.gear('k1',relief='rear').bore(5.72,-40,-36); pinhole(p,19.2,ph['moon'],-40,-36); pin3('k1',19.2*math.cos(ph['moon']),19.2*math.sin(ph['moon']),-44.8,-36.2)
p=Part('C08_k2','k2','k2 (50) with slot',group='moon'); p.gear('k2',relief='rear').bore(ROD,-45,-41).cut(slot(16.2,22.2,3.3),-46,-40); recess(p,-45,1)
p=Part('C09_e6','e6','e6 (50)',group='moon'); p.gear('e6',relief='rear').cut(SQ(.12),-46,-40)
p=Part('C10_e1','e6','e1 (32)',group='moon'); p.gear('e1',relief='rear').cut(SQ(.12),-21,-15)
p=Part('C11_b3','b3','b3 (32)',group='moon'); p.gear('b3',relief='rear').cut(SQ(.12),-21,-15)
p=Part('C12_l1_l2','l','l1 (38) + l2 (53)',group='metonic'); p.gear('l2',relief='rear').gear('l1',to=-11.01).bore(ROD,-15,-6); recess(p,-15,1); stud('l',-14.8,0)
p=Part('C13_m1_m2_m3','m','m1 (96) + m3 (27) + m2 (15)',bed='front',group='metonic',infill=100); p.gear('m1',relief='front',win=windows(12,41,5,9,0,3)).cyl(0,0,8,-31.01,-14.99).cone(0,0,11.9,8,-31,-26).gear('m3').gear('m2',to=-34.99).bore(ROD,-40,-11); stud('m',BZ+.5,0)
p=Part('C14_n1_n2_n3','n','n3 (57) + n1 (53) + n2 (15)',group='metonic'); p.gear('n3',relief='rear').gear('n1',to=-41.01).gear('n2',to=-36.01).cut(SQ(.12),-46,-30)
p=Part('C15_p1_p2','p','p1 (60) + p2 (12)',bed='front',group='metonic',infill=100); p.gear('p1',relief='front').cyl(0,0,5,-46.01,-34.99).gear('p2').bore(ROD,-50,-31); stud('p',BZ+.5,-31.2)
p=Part('C16_q1','q','q1 (60)',group='metonic'); p.gear('q1',relief='rear').cut(SQ(.12),-51,-45)
p=Part('C17_o1','o','o1 (60)',group='metonic'); p.gear('o1',relief='rear').cut(SQ(.12),-46,-40)
p=Part('C18_f1_f2','f','f1 (53) + f2 (30)',bed='front',group='saros',infill=100); p.gear('f1',relief='front').cyl(0,0,7,-46.01,-29.99).cone(0,0,13.4,7,-46,-39.6).gear('f2').bore(ROD,-50,-26); stud('f',BZ+.5,-26.2)
p=Part('C19_g1_g2','g','g1 (54) + g2 (20)',bed='front',group='saros'); p.gear('g1',relief='front').gear('g2',to=-49.99).cut(SQ(.12),-56,-45)
p=Part('C20_h1_h2','h','h1 (60) + h2 (15)',bed='front',group='saros'); p.gear('h1',relief='front').gear('h2',to=-54.99).bore(ROD,-60,-51); stud('h',BZ+.5,-51.2)
p=Part('C21_i1','i','i1 (60)',group='saros'); p.gear('i1',relief='rear').cut(SQ(.12),-61,-55)

# ======================================================================== ARBORS (square section, print lying down)
def arbor(n,body,z0,z1,t,g): p=Part(n,body,t,bed='side',color='steel',infill=100,walls=6,group=g,note='Print flat, or cut from 6 mm square brass and turn the corners to 7.4 mm.'); p.add(SQ(),z0,z1); return p
PT=BZ-8.5
arbor('R01_moon_arbor','b3',-20,D['capTop']+1.5,'Moon arbor (axis b)','moon'); arbor('R02_e_arbor','e6',BZ+.5,-11.2,'Inner arbor of axis e','moon')
arbor('R03_metonic_arbor','n',PT,-31,'Metonic arbor','metonic'); arbor('R04_games_arbor','o',PT+4.9,-41,'Games arbor','metonic'); arbor('R05_callippic_arbor','q',PT+4.9,-46,'Callippic arbor','metonic')
arbor('R06_saros_arbor','g',PT,-46,'Saros arbor','saros'); arbor('R07_exeligmos_arbor','i',PT+4.9,-56,'Exeligmos arbor','saros')

# ======================================================================== FRONT TRAIN between b1 and Strap
def tube(p,i,z0,z1): t=SPEC['tubes'][i]; p.cyl(0,0,t['ro'],z0,z1).bore(t['ri'],z0-9,z1); return t
RZ=lambda k:D['ringZ']+k*D['ringPitch']; tops=dict(saturn=RZ(1),jupiter=RZ(2),mars=RZ(3),sun=RZ(4),venus=RZ(5),mercury=RZ(6),nodes=D['nodesZ'],meansun=D['b0Z'])
p=Part('P01_mean_sun_bar','b1','Mean-Sun bar and tube',group='sun',infill=100); a=rA(sp['D'])
p.add(unary_union([hull(circle(0,0,9),shift(rot(box(-6,-5,6,5),a),*lug))]).intersection(unary_union([circle(0,0,9.5),rot(box(0,-5,60,5),a)])),15.6,19.2); tube(p,0,19.19,tops['meansun']+3); p.csk(*lug,19.2,15.6)
p=Part('P02_nod64','nod2','Node train 64 with tube',bed='front',group='planets'); p.gear('nod64',relief='front').cyl(0,0,7,14.8,20.01).add(hexagon(12),11.2,14.81).bore(ROD,11.2,23.6)
p=Part('P03_nod62','nod2','Node train 62',group='planets'); p.gear('nod62',relief='rear').cut(hexagon(12.2),11,15)
p=Part('P04_nod48_dragon','nod4','Node output 48 with tube',group='planets',infill=100); p.gear('nod48',relief='rear'); tube(p,1,23.59,tops['nodes']+2)
p=Part('P05_mer89','mer2','Mercury 89 with tube',bed='front',group='planets'); p.gear('mer89',relief='front',win=windows(12,36,5,9,0,3)).cyl(0,0,7.3,10.4,37.61).add(hexagon(12),6.8,10.41).bore(ROD,6,42); 
p=Part('P06_mer72','mer2','Mercury 72',group='planets'); p.gear('mer72',relief='rear',win=windows(12,29,5,8,0,3)).cut(hexagon(12.2),6,11)
p=Part('P07_ven44','ven2','Venus 44 with tube',group='planets'); p.gear('ven44',relief='rear').cyl(0,0,7.3,10.39,37.6).add(hexagon(12),37.59,41.2).bore(ROD,6,42)
p=Part('P08_ven34','ven2','Venus 34',group='planets'); p.gear('ven34',relief='rear').cut(hexagon(12.2),37,42)
def idler(n,b,gid,zl,t):
    p=Part(n,b,t,group='planets',bed='front'); p.gear(gid,relief='front').bore(ROD,Z[zl],Z[zl]+3.6); recess(p,Z[zl],1); return p
idler('P09_mer40','mer4','mer40','P8','Mercury idler 40'); idler('P10_ven26','ven4','ven26','P8','Venus idler 26')
for b in('mer4','mer5','ven4','ven5'): rod5('b1',*ax(b),(Z['P8'] if b[3]=='4' else Z['P7'])+.2,ST+6)
for n,b,gid,f,t in(('P11_mer20_crank','mer5','mer20','mercury','Mercury epicycle 20 with crank disc'),('P12_ven63_disc','ven5','ven63','venus','Venus epicycle 63 with disc (Fragment D)')):
    d=fol[f]['d']; p=Part(n,b,t,group='planets'); disc=circle(0,0,d+4,20); 
    p.add(disc if f=='venus' else disc.difference(windows(11,d-5,4,9,ph[f],3)),33.2,36.8).gear(gid,to=36.79).bore(ROD,33,42); pinhole(p,d,ph[f],33.2,36.8); recess(p,33.2,1)
    zf=Z[fol[f]['layer']]; pin3(b,d*math.cos(ph[f]),d*math.sin(ph[f]),zf+.2,36.7)
for n,f,i,t in(('P13_mercury_follower','mercury',2,'Mercury slotted follower and tube'),('P14_venus_follower','venus',3,'Venus slotted follower and tube'),('P15_sun_follower','sun',4,'True Sun slotted follower and tube')):
    F=fol[f]; z0=Z[F['layer']]; r0,r1=F['i']-F['d']-2.1,F['i']+F['d']+2.1; T=SPEC['tubes'][i]
    p=Part(n,f,t,group='planets',infill=100); hwid={'venus':7.5,'mercury':6.5,'sun':5.0}[f]; body=hull(circle(0,0,T['ro']+3.5),circle(T['ro']+6,0,hwid)).union(box(0,-hwid,r1+2.2,hwid).intersection(circle(0,0,r1+2.2,40))).buffer(-1).buffer(1)
    p.add(body,z0,z0+3.6); tube(p,i,z0+3.59,tops[f]+2); p.bore(T['ri'],z0,z0+4).cut(slot(r0,r1,3.3).difference(circle(0,0,T['ro']+.6)) if r0<T['ro']+3 else slot(r0,r1,3.3),z0-.1,z0+3.7)
sa=rA(SPEC['strapAngle']); p=Part('P16_strap','b1','The Strap',group='planets',color='bronze_d',walls=5,note='Rectangular plate on the four short pillars; carries the final Mercury and Venus gears.')
strap=rot(box(-106,-29,106,29),sa).intersection(circle(0,0,106,40))
strap=unary_union([strap,hull(circle(*ax('ven4'),8),circle(*[.6*v for v in ax('ven4')],14)),hull(circle(*ax('mer4'),8),circle(*[.75*v for v in ax('mer4')],14))]).buffer(3).buffer(-3)
strap=strap.difference(unary_union([shift(rot(box(-13,-14,13,14).buffer(-4).buffer(4),sa),*[r*v for v in(math.cos(sa),math.sin(sa))]) for r in(33,-31)]))
p.add(strap,ST,ST+6).bore(9.9,ST,ST+6)
for b in('mer4','mer5','ven4','ven5'): p.bore(R5,ST,ST+6,*ax(b))
for x,y in SPEC['pillars']['short']: p.csk(x,y,ST+6,ST)

# ======================================================================== FRONT TRAIN on the Circular Plate
p=Part('Q01_circular_plate','b1','Circular Plate with date tube',group='planets',color='bronze_d',walls=5,note='Hung on the four long pillars; turns once a year.')
cp=circle(0,0,112,48); keep=[circle(*ax(b),r) for b,r in(('sat2',12),('jup2',12),('sun3',12),('sat4',8),('sat5',14),('sat6',10),('jup4',8),('jup5',14),('jup6',10),('mar4',8),('mar5',16),('mar6',12))]+[circle(0,0,24)]+[circle(x,y,9) for x,y in SPEC['pillars']['long']]
cand=[rot(shift(circle(0,0,r),R,0),rA(a)) for R,r,n,o in((82,11,16,0),(50,8,10,12)) for a in[o+360*k/n for k in range(n)]]
p.add(cp.difference(unary_union([c for c in cand if not c.intersects(unary_union(keep))])),CPZ,CPZ+5).cyl(0,0,17.15,CPZ+4.99,RZ(0)+2).bore(15.95,CPZ,RZ(0)+2)
for b in('sat2','jup2','sun3'): p.bore(6.72,CPZ,CPZ+5,*ax(b))
for x,y in SPEC['pillars']['long']: p.csk(x,y,CPZ+5,CPZ)
for b in('sat4','jup4','mar4'): p.bore(R5,CPZ,CPZ+5,*ax(b))
def eccentric(n,a5,a6,rj,zg,zend,t):
    """Journal for the pin gear about a5, bored for the 5 mm rod that carries the slot gear about a6."""
    A,B=ax(a5),ax(a6); key=hull(circle(*A,4),circle(*B,4)); top=zg+3.6
    q=Part(n,'b1',t,color='steel',group='planets',infill=100,note='The key fits one way into the Circular Plate and sets the eccentricity.')
    q.cyl(*A,rj,zg-.35,top+.3)
    if CPZ-top>2: q.cone(*A,rj,rj+2,top+.29,top+2.3).add(key.buffer(1.6),top+2.29,CPZ).cone(*A,rj+2,rj*.6,top+2.29,min(CPZ,top+6.3))
    q.add(key,CPZ-.01 if CPZ-top>2 else top+.29,CPZ+3); q.cyl(*B,2.55,zg-1,CPZ+3.1,'-')
    p.cut(key.buffer(.12),CPZ-.1,CPZ+3.1).bore(R5,CPZ,CPZ+5,*B); rod5('b1',*B,zend+.2,CPZ+5); return q
off=lambda a,b:math.dist(ax(a),ax(b))
eJ={'sat':off('sat5','sat6')+2.55+1.0,'jup':off('jup5','jup6')+2.55+.9,'mar':off('mar5','mar6')+2.55+.7}
eccentric('Q02_saturn_eccentric','sat5','sat6',eJ['sat'],Z['L1'],Z['L2'],'Saturn eccentric journal'); eccentric('Q03_jupiter_eccentric','jup5','jup6',eJ['jup'],Z['L3'],Z['L4'],'Jupiter eccentric tower'); eccentric('Q04_mars_eccentric','mar5','mar6',eJ['mar'],Z['L5'],Z['L6'],'Mars eccentric tower')
p=Part('Q05_x52','sat2','Shared 52 (Sun, Saturn)',bed='front',group='planets',infill=100); p.gear('x52',relief='front').cyl(0,0,6.5,79.0,85.41).add(hexagon(10),75.2,79.01).cyl(0,0,1.35,74,86,'-')
p=Part('Q06_sat61','sat2','Saturn 61',group='planets'); p.gear('sat61',relief='rear').cut(hexagon(10.2),75,79)
p=Part('Q07_y64','jup2','Shared 64 (Mars, Jupiter)',bed='front',group='planets',infill=100); p.gear('y64',relief='front').cyl(0,0,6.5,79.2,85.41).add(hexagon(10),57.6,79.21).cyl(0,0,1.35,57,70,'-')
p=Part('Q08_jup45','jup2','Jupiter 45',group='planets'); p.gear('jup45',relief='rear').cyl(0,0,7.4,69.99,78.9).cut(hexagon(10.2),66,80)
p=Part('Q09_mar38','jup2','Mars 38',group='planets'); p.gear('mar38',relief='rear').cyl(0,0,7.4,61.19,66.2).cut(hexagon(10.2),57,67)
p=Part('Q10_sun56','sun3','True Sun 56 with long arbor',bed='front',group='planets',infill=100,note='The offset pin gives the Sun its unequal seasons.'); p.gear('sun56',relief='front').cyl(0,0,6.5,53.2,85.41); ds=fol['sun']['d']
p.cyl(ds*math.cos(ph['sun']),ds*math.sin(ph['sun']),1.52,53,64,'-'); pin3('sun3',ds*math.cos(ph['sun']),ds*math.sin(ph['sun']),Z['L7']+.2,63)
for n,b,gid,zl,t in(('Q11_sat40','sat4','sat40','L1','Saturn idler 40'),('Q12_jup40','jup4','jup40','L3','Jupiter idler 40'),('Q13_mar40','mar4','mar40','L5','Mars idler 40')):
    idler(n,b,gid,zl,t); rod5('b1',*ax(b),Z[zl]+.2,CPZ+5)
for n,b,zl,t in(('Q14_jup40_spacer','jup4','L3','Spacer for Jupiter idler'),('Q15_mar40_spacer','mar4','L5','Spacer for Mars idler')):
    p=Part(n,'b1',t,color='steel',group='planets'); p.cyl(*ax(b),4.6,Z[zl]+4.1,CPZ-.05).cyl(*ax(b),2.6,Z[zl],CPZ+1,'-')
for k,(pl,g5,g6,g7a,l5,l6,i,nm) in enumerate((('saturn','sat68','sat86a','sat86b','L1','L2',7,'Saturn'),('jupiter','jup43','jup65a','jup65b','L3','L4',6,'Jupiter'),('mars','mar71','mar80a','mar80b','L5','L6',5,'Mars'))):
    b5,b6,b7=(GEAR[g]['body'] for g in(g5,g6,g7a)); d=ps[pl]['d']; o=off(b5,b6); a=ph[pl]; z5,z6=Z[l5],Z[l6]
    p=Part(f'Q{16+3*k}_{g5}_pin',b5,f'{nm} pin gear {GEAR[g5]["teeth"]}',group='planets',infill=100); p.gear(g5,relief='rear').bore(eJ[g5[:3]]+RUN,z5,z5+3.6); pinhole(p,d,a,z5,z5+3.6); pin3(b5,d*math.cos(a),d*math.sin(a),z6+.2,z5+3.5)
    p=Part(f'Q{17+3*k}_{g6}_slot',b6,f'{nm} slot gear {GEAR[g6]["teeth"]}',group='planets'); p.gear(g6,relief='rear').bore(ROD,z6,z6+3.6).cut(slot(d-o-.1,d+o+.1,3.3),z6-.1,z6+3.7); recess(p,z6,1) if d-o>COLR+4 else p.cyl(0,0,4.3,z6-.01,z6+1.6,'-')
    p=Part(f'Q{18+3*k}_{g7a}_output',b7,f'{nm} output gear {GEAR[g7a]["teeth"]} with tube',group='planets',infill=100); R=GEAR[g7a]['teeth']*GEAR[g7a]['m']/2; p.gear(g7a,relief='rear',win=windows(21,R-7,6,8,0,3)); tube(p,i,z6+3.59,tops[pl]+2)

# ======================================================================== DISPLAY
rn={r['id']:r for r in D['rings']}; EN=.45
sm=dict(mars=(GREEK:='ΑΡΗΣ'),jupiter='ΖΕΥΣ',saturn='ΚΡΟΝΟΣ',sun='ΗΛΙΟΣ',venus='ΑΦΡΟΔΙΤΗ',mercury='ΕΡΜΗΣ')
srcb=dict(date='b1',saturn='sat7',jupiter='jup7',mars='mar7',sun='sun',venus='venus',mercury='mercury',nodes='nod4',moon='b3'); PO=POSE['offset']
for k,r in enumerate(D['rings']):
    i=r['id']; z=RZ(k); t=SPEC['tubes'][{'date':8,'saturn':7,'jupiter':6,'mars':5,'sun':4,'venus':3,'mercury':2}[i]]; an=PO[i]+math.pi/2  # pointer direction inside the body
    p=Part(f'D0{k+1}_ring_{i}',srcb[i],('Date' if i=='date' else i.capitalize())+' ring',color='gold' if i=='sun' else 'bronze',group='display',note='Friction fit on its tube: rotate by hand to set the epoch.')
    hubr=t['ro']+3; sh=circle(0,0,r['ro'],40).difference(windows(hubr,r['ri'],4,7,an,1.5) if r['ri']-hubr>5 else Polygon()); p.add(sh,z,z+2).bore(t['ro']+.06,z,z+2)
    if i=='date': p.add(rot(Polygon([(82,-3),(98,-1.6),(108.5,0),(98,1.6),(82,3)]).buffer(.3),an),z+2,z+3.4); p.add(rot(box(80.5,-4,83.8,4),an),z,z+2.6)
    else:
        mid=(r['ri']+r['ro'])/2; p.cyl(mid*math.cos(an),mid*math.sin(an),2.6,z+1.9,z+3.0,'+' if i not in('sun',) else '+')
        p.cone(mid*math.cos(an),mid*math.sin(an),2.6,1.2,z+1.9,z+2.4) if False else None
        p.cut(rot(polar_text(sm[i],3.6,mid,math.pi/2),an+math.pi),z+2-EN,z+2.1)
        p.cut(rot(LineString([(mid+3.4,0),(r['ro']+1,0)]).buffer(.3),an),z+2-EN,z+2.1)
# keep ring markers from fouling the disc above: they sit outside its radius
p=Part('D08_dragon_hand','nod4','Dragon Hand (lunar nodes)',color='steel',group='display'); z=D['nodesZ']; an=PO['nodes']+math.pi/2; t=SPEC['tubes'][1]
hand=unary_union([circle(0,0,10.5),Polygon([(0,-2.6),(74,-1.5),(84,0),(74,1.5),(0,2.6)]),Polygon([(0,-2.6),(-70,-1.4),(-76,-3.6),(-82,-3.6),(-79,0),(-82,3.6),(-76,3.6),(-70,1.4),(0,2.6)])]); p.add(rot(hand,an),z,z+2).bore(t['ro']+.06,z,z+2)
zb=D['b0Z']; PM=D['phaseM']; p=Part('D09_b0','b1','b0 (20): mean Sun input to the phase ball',group='display',infill=100); g=gear2d(20,PM,0); p.add(g,zb,zb+3).bore(SPEC['tubes'][0]['ro']+.06,zb,zb+3)
CZ,CP_,CT,CR=D['capZ']+.8,D['capPlate'],D['capTop'],D['capR']; an=PO['moon']+math.pi/2; bx,br_,bz=D['ballX'],D['ballR'],D['ballZ']
def loc(x,y): return (x*math.cos(an)-y*math.sin(an),x*math.sin(an)+y*math.cos(an))
HR=18.6
p=Part('D10_moon_cap','b3','Moon cap and pointer',bed='front',color='bronze',group='display',note='Print face down. The ball shows through the round window.')
p.add(circle(0,0,CR,40).difference(circle(0,0,HR+.15,32)),CP_-2.4,CP_).add(circle(0,0,CR,40).difference(circle(0,0,CR-2.2,40)),CZ,CP_-2.39)
p.cyl(*loc(bx,0),br_+1.0,CP_-3,CP_+1,'-')
p.add(rot(Polygon([(CR-1.5,-4),(D['moonTip']-10,-1.7),(D['moonTip'],0),(D['moonTip']-10,1.7),(CR-1.5,4)]),an),CZ,CZ+2.4)
p.rod((*loc(12,0),bz),(*loc(CR+1,0),bz),1.65,'-')
p=Part('D16_moon_hub','b3','Moon hub',bed='front',color='bronze',group='display',infill=100,note='Glue its flange under the cap; the square socket grips the Moon arbor.')
wall=circle(0,0,HR,32).difference(circle(0,0,HR-1.9,32))
p.add(circle(0,0,HR,32),CT-2.4,CT).cyl(0,0,6.6,CT-6.5,CT-2.39).add(wall,CZ+2.6,CT-2.39).cone(0,0,HR+1.9,HR,CP_-2.5,CP_-4.4)
p.cyl(0,0,HR-1.9,CP_-4.5,CP_-2.4,'-') ; p.cyl(0,0,6.6,CT-6.5,CT-2.39).cut(SQ(.12),CT-7,CT+1).rod((*loc(12,0),bz),(*loc(CR+1,0),bz),1.65,'-')
hw.append(('pin 3 mm','phase',(9.6,0,bz),(CR-.2,0,bz),1.5))
def phaseparts():
    """Contrate gear (20) on a 3 mm radial arbor with the two-tone ball; posed by the differential Moon - Sun."""
    rg=10*PM; b0=gear2d(20,PM,0,backlash=-.12); base=ext(b0,4.2).translate([0,0,bz-rg-2.1])
    rx=lambda M,a:M.translate([0,0,-bz]).rotate([math.degrees(a),0,0]).translate([0,0,bz])
    one=m3.Manifold.batch_boolean([rx(base.rotate([0,0,math.degrees(f)]),-f) for f in np.linspace(-2.2*TAU/20,2.2*TAU/20,31)],m3.OpType.Add)
    x0=rg-.8; bl=cyl_m((x0,0,bz),(rg+1.2,0,bz),rg+1.4,rg+1.4)-cyl_m((x0-1,0,bz),(rg+1.2,0,bz),rg-1.6,rg-1.6)
    al=m3.Manifold.batch_boolean([rx(one,TAU*k/20) for k in range(20)],m3.OpType.Add)
    c=Part('D11_phase_crown','phase','Phase crown (20)',bed='x+',group='display',infill=100); c.mesh(bl-al).rod((rg+1.1,0,bz),(rg+4.6,0,bz),rg+1.4).rod((rg-3,0,bz),(rg+6,0,bz),1.52,'-')
    s=m3.Manifold.sphere(br_,64).translate([bx,0,bz])
    for nm,sg,col,ti in(('D12_ball_white',1,'white','Moon ball, light half'),('D13_ball_black',-1,'black','Moon ball, dark half')):
        q=Part(nm,'phase',ti,color=col,group='display',bed='side'); h=rx(s.trim_by_plane([0,0,sg],sg*bz),PO['date']+math.pi*1.5); q.mesh(h).rod((bx-9,0,bz),(bx+9,0,bz),1.52,'-')
phaseparts()
# dial plate, calendar ring
z0,z1=D['dialZ']; p=Part('D14_front_dial','case','Front dial: Zodiac plate',color='bronze_d',group='display',note='360 divisions, twelve signs. Print face up.')
p.add(box(-116,-108,116,120).difference(circle(0,0,D['dialHole'],48)),z0,z1); eng=[]
zr0,zr1=D['zodiac']; cr0,cr1=D['calendar']
for k in range(360): eng.append(rot(box(zr1-(4 if k%30==0 else 2.6 if k%5==0 else 1.6) if k%30 else zr0,-.2,zr1,.2),math.pi/2-rA(k)))
ZN=['ΚΡΙΟΣ','ΤΑΥΡΟΣ','ΔΙΔΥΜΟΙ','ΚΑΡΚΙΝΟΣ','ΛΕΩΝ','ΠΑΡΘΕΝΟΣ','ΧΗΛΑΙ','ΣΚΟΡΠΙΟΣ','ΤΟΞΟΤΗΣ','ΑΙΓΟΚΕΡΩΣ','ΥΔΡΟΧΟΟΣ','ΙΧΘΥΕΣ']
for k,s in enumerate(ZN): eng.append(polar_text(s,3.6,zr0+3.6,math.pi/2-rA(30*k+15)))
p.cut(unary_union(eng),z1-EN,z1+.1).cut(circle(0,0,cr1+.25,48).difference(circle(0,0,cr0-.25,48)),z1-1.5,z1+.1)
for x,y in DM: p.csk(x,y,z1,z0)
p=Part('D15_calendar_ring','case','Egyptian calendar ring',color='silver',group='display',note='Sits loose in its groove. Move back one day every four years.')
p.add(circle(0,0,cr1,48).difference(circle(0,0,cr0,48)),z1-1.45,z1+.05); eng=[]
eg=POSE['egyptian']['index']; sunlon=None
EGN=['ΘΩΘ','ΦΑΩΦΙ','ΑΘΥΡ','ΧΟΙΑΚ','ΤΥΒΙ','ΜΕΧΕΙΡ','ΦΑΜΕΝΩΘ','ΦΑΡΜΟΥΘΙ','ΠΑΧΩΝ','ΠΑΥΝΙ','ΕΠΕΙΦ','ΜΕΣΟΡΗ']
date0=PO['date']+math.pi/2                       # world direction of the date pointer at the epoch
day=lambda d:date0-(d-eg)*TAU/365
for d in range(365): eng.append(rot(box(cr0-.1,-.2,cr0+(12.2 if d%30==0 else 3 if d%10==0 else 1.8),.2),day(d)))
for k,s in enumerate(EGN): eng.append(polar_text(s,3.6,cr0+7.2,day(30*k+15)))
p.cut(unary_union(eng),z1+.05-EN,z1+.2)

# ======================================================================== BACK POINTERS
def bptr(n,b,L,t,turn0=0,slider=None,g=''):
    zt=BZ-(4.4 if slider else 1.2); p=Part(n,b,t,color='steel',group='display',bed='front'); a=PTR[b]
    sh=unary_union([circle(0,0,6.4),Polygon([(0,-3),(L,-3 if slider else -.8),(L,3 if slider else .8),(0,3)])])
    p.add(rot(sh,a),zt-2.4,zt).cut(SQ(.12),zt-3,zt+1)
    if slider: p.cut(rot(slot(slider[0],slider[1],3.2),a),zt-3,zt+1)
s0=POSE['samples'][0]['st']; PTR={}
def turn0(b,turn): PTR[b]=math.pi/2+TAU*turn-s0[b]          # direction (front coords, CCW) for a back-view clockwise turn
FCQ=2/38; turn0('g',-FCQ*4/223); turn0('i',-FCQ/669); turn0('n',-(4+FCQ)/47); turn0('q',-(4+FCQ)/940); turn0('o',(4+FCQ)/(4*235/19))
bptr('E01_metonic_pointer','n',107,'Metonic pointer',slider=(66,103)); bptr('E02_saros_pointer','g',107,'Saros pointer',slider=(66,103))
bptr('E03_games_pointer','o',9.5,'Games pointer'); bptr('E04_callippic_pointer','q',11,'Callippic pointer'); bptr('E05_exeligmos_pointer','i',18.5,'Exeligmos pointer')
p=Part('E06_spiral_slider','loose','Spiral follower (rides the groove)',qty=2,color='gold',group='display',infill=100,note='Slides along the slot of a long pointer. Pass the stem through from the plate side. Glue a 1.5 mm brass nail through it to ride in the spiral.')
p.cyl(0,0,2.6,BZ-4.25,BZ-3.7).cyl(0,0,1.5,BZ-8.2,BZ-4.19).cyl(0,0,.8,BZ-9.1,BZ,'-')
p=Part('E08_slider_cap','loose','Cap for the spiral follower',qty=2,color='gold',group='display',infill=100,note='Glue on the stem after passing it through the pointer slot.'); p.cyl(0,0,3.4,BZ-8.4,BZ-7.0).cyl(0,0,1.6,BZ-9,BZ-6.9,'-')
p=Part('E07_flush_collar','loose','Flush collar for 5 mm rods',qty=13,color='steel',group='hardware',infill=100,note='Press on the rod end, flush in its recess. A drop of CA glue locks it.'); p.cyl(0,0,COLR,0,COLT).bore(2.52,0,COLT)
p=Part('E09_small_collar','loose','Small collar, Mars slot gear only',color='steel',group='hardware',infill=100,note='Same job as E07, but narrow enough to stay clear of the Mars slot. Goes on the rod in the rear of Q23.'); p.cyl(0,0,4.0,0,1.35).bore(2.52,0,1.35)

# ======================================================================== timing dots and part labels
from shapely.geometry import Point
def xs(M,z):
    g=Polygon()
    for c in M.slice(z).to_polygons():
        q=Polygon(c); g=g.symmetric_difference(q.buffer(0))
    return g
part_of={g:p for p in Part.REG for g in getattr(p,'gids',[])}
PLAIN={p.name:p.solid() for p in part_of.values()}; BLIND=[]
def dot(gid,ang):
    g=GEAR[gid]; root=(g['teeth']/2-1.25)*g['m']; r,q=(root-1.7,.6) if root>8 else (root-.95,.5); p=part_of[gid]      # pinions get a smaller dot nearer the teeth
    x,y=r*math.cos(ang),r*math.sin(ang); M=PLAIN[p.name]; n=0
    for z,o in((g['z'],-1),(g['z']+g['t'],1)):         # only on a face that is open to the air, never buried in a long pinion or under a boss
        if xs(M,z+o*.15).buffer(1e-6).intersects(Point(x,y).buffer(q)): continue
        p.cyl(x,y,q,z+o*.1,z-o*.5,'-'); n+=1
    if not n: BLIND.append(gid)
S0=POSE['samples'][0]
def rest_axis(gid,carrier):
    b=BODY[GEAR[gid]['body']]; o=SPEC['frames'][carrier]['axis']; return b['axis'] if b['frame']==carrier and carrier!='case' else [b['axis'][0]-o[0],b['axis'][1]-o[1]]
for m in POSE['meshes']:
    w=0 if m['carrier']=='case' else S0['st'][SPEC['frames'][m['carrier']]['body']]; A,B=rest_axis(m['a'],m['carrier']),rest_axis(m['b'],m['carrier']); al=math.atan2(B[1]-A[1],B[0]-A[0])
    for gid,a,paired in((m['a'],al,False),(m['b'],al+math.pi,True)):
        g=GEAR[gid]; loc_=a-(S0['st'][g['body']]-w)-POSE['ph'][gid]; u=loc_*g['teeth']/TAU; pit=TAU/g['teeth']
        ks=[round(u)] if not paired else [math.floor(u),math.floor(u)+1]
        for k in ks: dot(gid,POSE['ph'][gid]+k*pit)
def label(p):
    if not hasattr(p,'gids') and p.name[:3] not in('F01','Q01','P16','F08'): return
    code=p.name.split('_')[0]; M=p.solid(); b=M.bounding_box(); up=p.bed!='front'; levels=sorted({round(o[4],3) if up else round(o[3],3) for o in p.ops if o[0]=='+' and o[1]=='p'},reverse=up)
    for z in levels:
        s=1 if up else -1; sec=lambda zz:unary_union([Polygon(c) for c in M.slice(zz).to_polygons() if len(c)>3]) if False else xs(M,zz)
        face=xs(M,z-.25*s).difference(xs(M,z+.25*s)).buffer(-1.0)
        if face.is_empty: continue
        t=text2d(code,4.6,.6); t=t if up else affinity.scale(t,-1,1,origin=(0,0)); mx=max(abs(v) for v in face.bounds)
        for r in np.arange(10,mx,1.5):
            for a in np.arange(0,TAU,TAU/24):
                q=rot(shift(t,0,r),a)
                if face.contains(q.envelope if False else q.convex_hull): p.cut(q,z-.4*s,z+.2*s); p._m=None; return
for p in Part.REG: p._m=None
for p in list(Part.REG): label(p)
