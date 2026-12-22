"""Compare a posed STL of the 3D Builds assembly with this kit's own solver.  python partdown_check.py SAMPLE FILE.stl"""
import sys, trimesh, numpy as np, manifold3d as m3
from check import *
n=int(sys.argv[1]); T=trimesh.load(sys.argv[2]); T.merge_vertices(); C=[c for c in T.split(only_watertight=False) if len(c.faces)>8]
man=lambda t: m3.Manifold(m3.Mesh(np.asarray(t.vertices,np.float32),np.asarray(t.faces,np.uint32)))
cs=[(c.bounds.ravel(),c) for c in C]; s=POSE['samples'][n]; rows=[]; miss=[]
for nm,b,M in bodies():
    P=place(M,b,s); bb=np.array(P.bounding_box()); d=[np.abs(x[0]-bb).max() for x in cs]; k=int(np.argmin(d)); q=man(cs[k][1])
    if q.volume()<=0: miss.append((nm,round(d[k],2),'open mesh')); continue
    rows.append((((P-q).volume()+(q-P).volume())/P.volume()*100,nm,round(float(d[k]),2),round((q.volume()/P.volume()-1)*100,2)))
rows.sort(reverse=True); print(len(C),'pieces in the file,',len(rows),'compared at sample',n); print('worst differences, % of part volume (box mm, volume %):'); [print(f'  {r[0]:.2f}  {r[1]}  {r[2]}  {r[3]}') for r in rows[:14]]; print('median %.2f'%np.median([r[0] for r in rows])); print('not compared',miss)
