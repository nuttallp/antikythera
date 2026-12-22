"""Writes docs/parts.md from out/manifest.json."""
import json, os
H=os.path.dirname(os.path.abspath(__file__)); m=json.load(open(H+'/out/manifest.json')); P=m['parts']; n={p['name']:p for p in P}
q=sum(p['qty'] for p in P); vol=sum(p['volume_cm3']*p['qty'] for p in P)
o=[f"# Parts list\n\nMade by `cad/bom.py` from the exported solids. **{len(P)} different parts, {q} pieces, {len(m['plates'])} build plates**, {vol:.0f} cm³ if every part were solid (2.9 kg of PETG at most; about 2 kg at the infill listed).\n\nFiles are named by part: `cad/out/stl/<part>.stl`, `cad/out/3mf/<part>.3mf`, and `<part>.step` in `cad/out/step_parts.zip`. Everything is already lying the right way up for printing.\n",
"## Hardware\n\n| Piece | Length (mm) | Goes with |\n|---|---|---|"]
where={0:'b1, Mercury pair (P05/P06)',1:'b1, node pair (P02/P03)',2:'b1, Venus pair (P07/P08)',3:'Main Plate, C01',4:'Main Plate, C02',5:'eccentric stud C06, for C07 and C08',6:'pin in C07 (k1)',7:'Main Plate, C12',8:'Main Plate, C13',9:'back plate F06, C15',10:'back plate F07, C18',11:'back plate F07, C20',12:'Strap, P09',13:'Strap, P11',14:'Strap, P10',15:'Strap, P12',16:'pin in P11',17:'pin in P12',18:'Circular Plate, Q02/Q17',19:'Circular Plate, Q03/Q20',20:'Circular Plate, Q04/Q23',21:'pin in Q10',22:'Circular Plate, Q11',23:'Circular Plate, Q14/Q12',24:'Circular Plate, Q15/Q13',25:'pin in Q16',26:'pin in Q19',27:'pin in Q22',28:'arbor of the Moon ball'}
for i,h in enumerate(m['hardware']): o.append(f"| {h['kind']} steel | {h['length']} | {where[i]} |")
o.append("""
In total: 0.5 m of 5 mm rod and 0.1 m of 3 mm rod, plus saw cuts. Also:

| Piece | Quantity | Where |
|---|---|---|
| M3 × 12 countersunk screw | 37 | all plates to columns and pillars, bridge, mean-Sun bar, crank clamp |
| M3 × 8 countersunk screw | 10 | splice bar (8), crank bracket (2) |
| M3 × 6 countersunk screw | 4 | front dial |
| 1.5 mm brass nail | 2 | spiral followers |
| CA glue, dry PTFE or silicone lubricant | | |

The screws cut their own thread in 2.7 mm printed holes. Six more holes along the outer edges of the back plates are for a wooden case, which is not included.
""")
o.append("## Printed parts\n\n| Part | Qty | Size (mm) | Walls | Infill | What it is |\n|---|---|---|---|---|---|")
for p in P: o.append(f"| `{p['name']}` | {p['qty']} | {' × '.join(f'{v:g}' for v in p['size'])} | {p['walls']} | {p['infill']}% | {p['title']}{'. '+p['note'] if p['note'] else ''} |")
o.append("\n## Build plates\n\nReady-packed for a 235 × 235 mm bed, grouped by colour: `cad/out/plates/`.\n\n| Plate | Parts |\n|---|---|")
for k in m['plates']:
    c={}; [c.__setitem__(x.split('_')[0],c.get(x.split('_')[0],0)+1) for x in k['parts']]
    o.append(f"| `plate_{k['plate']:02d}_{k['colour']}.3mf` | {', '.join(a+(f' ×{b}' if b>1 else '') for a,b in c.items())} |")
open(H+'/../docs/parts.md','w').write('\n'.join(o)+'\n'); print(q,'pieces')
