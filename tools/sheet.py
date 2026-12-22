import sys
from PIL import Image
d,out,cols,w,*n=sys.argv[1:]; cols=int(cols); w=int(w); s=Image.open(f"{d}/{n[0]}.png").size; h=w*s[1]//s[0]; W=Image.new('RGB',(cols*w,-(-len(n)//cols)*h))
for i,k in enumerate(n): W.paste(Image.open(f'{d}/{k}.png').convert('RGB').resize((w,h)),(i%cols*w,i//cols*h))
W.save(out)
