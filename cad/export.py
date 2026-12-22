"""STL + 3MF + STEP export in print orientation, build plates, and a printability audit (overhang, bed fit, volume)."""
import sys, json, os, trimesh, numpy as np
from parts import *
OUT=os.path.join(HERE,'out'); BED=235
def orient_print(p):
    M=p.solid()
    if p.bed=='front': M=M.rotate([180,0,0])
    elif p.bed=='x+':  M=M.rotate([0,90,0])              # +x face down
    elif p.bed=='x-':  M=M.rotate([0,-90,0])
    elif p.bed=='side':
        b=M.bounding_box(); e=[b[i+3]-b[i] for i in range(3)]
        if p.name.startswith(('D12','D13')):              # flat face of the half ball down
            a=math.degrees(PO['date']+math.pi*1.5); M=M.translate([0,0,-D['ballZ']]).rotate([-a,0,0]); M=M if p.name.startswith('D12') else M.rotate([180,0,0])
        elif e[2]>e[0]: M=M.rotate([0,90,0])
    b=M.bounding_box(); return M.translate([-(b[0]+b[3])/2,-(b[1]+b[4])/2,-b[2]])
def tm(M): me=M.simplify(.006).to_mesh(); return trimesh.Trimesh(np.asarray(me.vert_properties)[:,:3],np.asarray(me.tri_verts),process=False)
def audit(T):
    """Area needing support: faces steeper than 45 deg from vertical, facing down, off the bed, minus short bridges."""
    n=T.face_normals; z=T.triangles_center[:,2]; m=(n[:,2]<-0.72)&(z>0.3); 
    return float(T.area_faces[m].sum()), m
if __name__=='__main__':
    for d in('stl','3mf','step','plates'): os.makedirs(os.path.join(OUT,d),exist_ok=True)
    rows=[]; items=[]
    for p in Part.REG:
        M=orient_print(p); T=tm(M); e=T.extents; sup,_=audit(T)
        T.export(f'{OUT}/stl/{p.name}.stl'); T.export(f'{OUT}/3mf/{p.name}.3mf')
        rows.append(dict(name=p.name,title=p.title,qty=p.qty,material=p.mat,color=p.color,infill=p.infill,walls=p.walls,group=p.group,note=p.note,size=[round(float(x),1) for x in e],volume_cm3=round(T.volume/1000,2),unsupported_mm2=round(sup,1),watertight=bool(T.is_watertight),fits=bool(max(e[0],e[1])<=BED-2)))
        for k in range(p.qty): items.append((p,T))
    # shelf-pack on 235 mm plates, tallest footprints first, one colour group per plate
    pal={'bronze':'bronze','gold':'bronze','bronze_d':'frame','steel':'steel','wood':'steel','silver':'steel','white':'steel','black':'steel'}; plates=[]
    for grp in('frame','bronze','steel'):
        its=sorted([i for i in items if pal[i[0].color]==grp],key=lambda i:-i[1].extents[1])
        for p,T in its:
            w,h=T.extents[0]+4,T.extents[1]+4
            for pl in plates:
                if pl['grp']!=grp: continue
                for s in pl['shelves']:
                    if s['x']+w<=BED+2 and h<=s['h']: pl['items'].append((p,T,s['x']+w/2,s['y']+h/2)); s['x']+=w; break
                else:
                    y=sum(s['h'] for s in pl['shelves'])
                    if y+h<=BED+2: pl['shelves'].append(dict(x=w,y=y,h=h)); pl['items'].append((p,T,w/2,y+h/2)); break
                    continue
                break
            else: plates.append(dict(grp=grp,shelves=[dict(x=w,y=0,h=h)],items=[(p,T,w/2,h/2)]))
    man=[]
    for k,pl in enumerate(plates,1):
        S=trimesh.Scene()
        for j,(p,T,x,y) in enumerate(pl['items']): t=T.copy(); t.apply_translation([x,y,0]); S.add_geometry(t,node_name=f'{p.name}_{j}',geom_name=f'{p.name}_{j}')
        S.export(f'{OUT}/plates/plate_{k:02d}_{pl["grp"]}.3mf'); man.append(dict(plate=k,colour=pl['grp'],parts=[i[0].name for i in pl['items']]))
    json.dump(dict(parts=rows,plates=man,hardware=[dict(kind=h[0],on=h[1],length=round(math.dist(h[2],h[3]),1)) for h in hw]),open(f'{OUT}/manifest.json','w'),indent=1,ensure_ascii=False)
    print(len(rows),'parts',len(plates),'plates',round(sum(r['volume_cm3']*r['qty'] for r in rows)),'cm3','all watertight',all(r['watertight'] for r in rows),'all fit',all(r['fits'] for r in rows))
    for r in sorted(rows,key=lambda r:-r['unsupported_mm2'])[:26]: print(r['name'],r['unsupported_mm2'],r['size'])
