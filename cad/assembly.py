"""The build order, as data, and a proof that it can be built.
For every step the new parts are pulled back along their insertion direction, a little at a time, and tested against
everything that is already in place. Run `python assembly.py` to check it, `python assembly.py scene` to export meshes for the pictures."""
import sys, json, struct, numpy as np
from check import place, bodies, POSE, PO
R,F,X=(0,0,-1),(0,0,1),(1,0,0)      # comes from the rear, from the front, from the crank side
_a=PO['moon']+np.pi/2+POSE['samples'][0]['st']['b3']; OUT_=(float(np.cos(_a)),float(np.sin(_a)),0.)      # outward through the rim of the Moon cap
al=lambda n,k:[n]+[f'{n}#{i}' for i in range(1,k)]; H=lambda *i:[f'HW{k}' for k in i]
# (assembly, title, [(direction, [parts that move together]), ...])   assembly 'main' or the name of a bench sub-assembly; '@name' brings one in
STEPS=[
 ('main','Prepare the Main Plate',[(F,['F01_main_plate']),(F,al('F09_glide_pad',4)),(F,al('F03_front_column',4)),(R,al('F04_rear_column',4)),(R,H(3,4,7,8))]),
 ('b1','Build up the main drive wheel',[(F,['B01_b1_main_drive_wheel']),(F,H(0,1,2)),(F,al('B03_long_pillar',4)+al('B04_short_pillar',4))]),
 ('main','Mount the main drive wheel',[(F,['@b1']),(R,['B02_b2_wheel'])]),
 ('main','Fit the bridge',[(R,['F02_bridge_spindle'])]),
 ('crank','Assemble the crank',[(X,['A03_crank_bracket']),((-1,0,0),['A01_crown_gear_a1','A02_crank_shaft']),(X,['A04_crank_handle'])]),
 ('main','Fit the crank',[(X,['@crank'])]),
 ('main','First back gears',[(R,['C01_c1_c2']),(R,['C12_l1_l2']),(R,['C11_b3','R01_moon_arbor']),(R,['C10_e1','R02_e_arbor'])]),
 ('main','Moon train and calendar wheel',[(R,['C13_m1_m2_m3']),(R,['C02_d1_d2']),(R,['C03_e2_tube'])]),
 ('main','The great lunar table',[(R,['C05_e3_e4_table','C06_k_eccentric','HW5','C18_f1_f2'])]),
 ('main','The lunar pin and slot',[(R,['C04_e5']),(R,['C07_k1','HW6']),(R,['C09_e6']),(R,['C08_k2'])]),
 ('main','Calendar and eclipse trains',[(R,['C15_p1_p2']),(R,['C14_n1_n2_n3','R03_metonic_arbor']),(R,['C17_o1','R04_games_arbor']),(R,['C16_q1','R05_callippic_arbor']),(R,['C19_g1_g2','R06_saros_arbor']),(R,['C20_h1_h2']),(R,['C21_i1','R07_exeligmos_arbor'])]),
 ('back','Join the back plate',[(R,['F06_back_plate_upper']),(R,['F07_back_plate_lower']),(F,['F08_back_splice']),(F,H(9,10,11))]),
 ('main','Close the back',[(R,['@back'])]),
 ('main','Back pointers',[(R,['E03_games_pointer','E04_callippic_pointer','E05_exeligmos_pointer']),(R,['E01_metonic_pointer','E02_saros_pointer'])]),
 ('main','Fixed gears and first front gears',[(F,['P06_mer72']),(F,['P07_ven44']),(F,['B05_fixed_51_49']),(F,['P03_nod62']),(F,['P01_mean_sun_bar'])]),
 ('main','Node train and the two inner planets',[(F,['P02_nod64']),(F,['P04_nod48_dragon']),(F,['P13_mercury_follower']),(F,['P14_venus_follower']),(F,['P05_mer89']),(F,['P08_ven34'])]),
 ('strap','Load the Strap',[(F,['P16_strap']),(R,H(12,13,14,15)),(R,['P09_mer40']),(R,['P10_ven26']),(R,['P11_mer20_crank','HW16']),(R,['P12_ven63_disc','HW17'])]),
 ('main','Fit the Strap',[(F,['@strap'])]),
 ('cp','Circular Plate: towers and through arbors',[(F,['Q01_circular_plate']),(R,['Q02_saturn_eccentric','Q03_jupiter_eccentric','Q04_mars_eccentric']),(R,['Q14_jup40_spacer','Q15_mar40_spacer']),(R,H(18,19,20,22,23,24)),(F,['Q05_x52']),(F,['Q07_y64']),(F,['Q10_sun56','HW21'])]),
 ('cp','Circular Plate: Saturn and Jupiter',[(R,['Q06_sat61']),(R,['Q11_sat40']),(R,['Q16_sat68_pin','HW25']),(R,['Q18_sat86b_output']),(R,['Q17_sat86a_slot']),(R,['Q08_jup45']),(R,['Q12_jup40']),(R,['Q19_jup43_pin','HW26']),(R,['Q21_jup65b_output']),(R,['Q20_jup65a_slot'])]),
 ('cp','Circular Plate: Mars and the Sun',[(R,['Q09_mar38']),(R,['Q13_mar40']),(R,['Q22_mar71_pin','HW27']),(R,['Q24_mar80b_output']),(R,['Q23_mar80a_slot']),(R,['P15_sun_follower'])]),
 ('main','Fit the Circular Plate',[(F,['@cp'])]),
 ('main','Fixed gear 56',[(F,['F05_front_subplate_gear56'])]),
 ('main','Front dial',[(F,['D14_front_dial']),(F,['D15_calendar_ring']),(F,['D01_ring_date']),(F,['D02_ring_saturn']),(F,['D03_ring_jupiter']),(F,['D04_ring_mars']),(F,['D05_ring_sun']),(F,['D06_ring_venus']),(F,['D07_ring_mercury'])]),
 ('main','Dragon Hand and phase gear',[(F,['D08_dragon_hand']),(F,['D09_b0'])]),
 ('cap','Moon cap on the bench',[(R,['D10_moon_cap']),(R,['D12_ball_white','D13_ball_black']),(R,['D16_moon_hub']),(R,['D11_phase_crown']),(OUT_,['HW28'])]),
 ('main','Fit the Moon cap',[(F,['@cap'])]),
]
def load():
    s=POSE['samples'][0]; return {(n.split('_')[0] if n.startswith('HW') else n):(b,place(M,b,s)) for n,b,M in bodies()}
def hit(a,b):
    p,q=a.bounding_box(),b.bounding_box()
    return 0 if any(p[k]>=q[k+3] or q[k]>=p[k+3] for k in range(3)) else (a^b).volume()
def check(P):
    done={}; bad=[]; seen=set(); D=[.6,1.2,2,3,4,5]+list(range(7,60,2))+list(range(60,200,6))
    for i,(asm,title,moves) in enumerate(STEPS,1):
        here=done.setdefault(asm,[])
        for d,names in moves:
            group=[n for x in names for n in (done.pop(x[1:]) if x[0]=='@' else [x])]
            for n in group:
                for t in D:
                    M=P[n][1].translate([c*t for c in d])
                    for o in here:
                        v=hit(M,P[o][1])
                        if v>.6: bad.append((i,n,o,t,round(v,1)))
            here+=group; seen|=set(group)
        print(f'step {i:2d} {title}: {"clear" if not [b for b in bad if b[0]==i] else "BLOCKED"}',flush=True)
    miss=set(P)-seen; print('not placed by any step:',sorted(miss) or 'none'); first={}
    for b in bad: first.setdefault((b[0],b[1],b[2]),(b[3],b[4]))
    for k,v in first.items(): print('  BLOCKED step',k,'from',v[0],'mm out,',v[1],'mm3')
    return not bad and not miss
# Which step drives the screws whose heads sit in this part (F01 has three groups).
DRIVE=dict(F03=1,B01=2,A03=6,F05=23,P01=15,P16=18,Q01=22,D14=24)
def drivers(P):
    """Can a 6 mm driver, 80 mm long, reach every screw head at the step that needs it? The main wheel may be turned out of the way."""
    from parts import Part; from lib import cyl_m; bad=0; n=0
    st={}; done={}
    for i,(asm,_,moves) in enumerate(STEPS,1):
        done.setdefault(asm,[]); [done[asm].extend(done.pop(x[1:]) if x[0]=='@' else [x]) for _,names in moves for x in names]; st[i]=list(done[asm])
    for name,x,y,z,d in Part.SCREWS:
        k=name[:3]; steps=[DRIVE[k]] if k in DRIVE else [4 if abs(x)<30 else 1] if k=='F01' else [13] if abs(abs(y)-90)<1 else [12] if abs(y)<10 else []
        for i in steps:
            n+=1; b,_=P[name][0],0; T=place(cyl_m((x,y,z+d*.05),(x,y,z+d*80),3,3),b,POSE['samples'][0]); hits=[]
            for o in st[i]:
                if o==name: continue
                M=P[o][1]
                if k=='F01' and i==4 and P[o][0]=='b1':       # turn b1: is there any angle that clears it?
                    if min(hit(T,M.rotate([0,0,a])) for a in range(0,360,10))<.05: continue
                v=hit(T,M)
                if v>.05: hits.append((o,round(v,1)))
            if hits: bad+=1; print('  NO ACCESS',name,(round(x),round(y)),'step',i,hits)
    print(f'screwdriver access: {n-bad} of {n} screws'); return not bad
def scene(P,out='out/scene'):
    from parts import Part
    col={p.name:p.color for p in Part.REG}; idx=[]; buf=bytearray()
    for n,(b,M) in P.items():
        me=M.simplify(.03).to_mesh(); v=np.asarray(me.vert_properties)[:,:3].astype('<f4'); f=np.asarray(me.tri_verts).astype('<u4'); idx.append(dict(name=n,body=b,color=col.get(n.split('#')[0],'steel'),v=[len(buf),len(v)],f=[len(buf)+v.nbytes,len(f)])); buf+=v.tobytes()+f.tobytes()
    open(out+'.bin','wb').write(buf); json.dump(dict(parts=idx,steps=[dict(asm=a,title=t,moves=[dict(dir=d,parts=p) for d,p in m]) for a,t,m in STEPS]),open(out+'.json','w')); print('scene',len(idx),'solids',len(buf)//1000000,'MB')
if __name__=='__main__':
    P=load(); scene(P) if 'scene' in sys.argv else sys.exit(0 if drivers(P) and ('drivers' in sys.argv or check(P)) else 1)
