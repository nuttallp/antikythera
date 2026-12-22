from parts import *
tot=0
for p in Part.REG:
    M=p.solid(); b=M.bounding_box(); s=[round(b[i+3]-b[i],1) for i in range(3)]; n=len(M.decompose()); tot+=M.volume()*p.qty
    print(p.name.ljust(32),str(s).ljust(24),'cm3',str(round(M.volume()/1000,1)).ljust(6),M.status().name, '' if n==1 else f'*** {n} pieces', '' if sorted(s)[1]<=232.5 and max(s)<=232.5 else '*** TOO BIG')
print(len(Part.REG),'part files',sum(p.qty for p in Part.REG),'pieces', round(tot/1000),'cm3', len(hw),'hardware')
