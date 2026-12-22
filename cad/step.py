"""STEP export (OpenCascade). One B-rep solid per part, assembly coordinates."""
import sys,time
from parts import *
def one(i):
    import cadquery as cq
    p=Part.REG[i]; t=time.time(); f=f'{HERE}/out/step/{p.name}.step'
    try: S=p.step(); cq.exporters.export(cq.Workplane(obj=S),f); return p.name,round(time.time()-t,1),abs(S.Volume()-p.solid().volume())/p.solid().volume()
    except Exception as e: return p.name,round(time.time()-t,1),repr(e)[:150]
if __name__=='__main__':
    os.makedirs(f'{HERE}/out/step',exist_ok=True)
    want=sys.argv[1:]; idx=[i for i,p in enumerate(Part.REG) if not want or p.name in want]   # python step.py [part names]
    for i in idx: print(*one(i),flush=True)      # one process: OpenCascade's threads do not survive fork()
