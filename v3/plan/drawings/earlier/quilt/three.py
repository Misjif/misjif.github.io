# the three looks side by side: python3 three.py out first middle patchwork [w] [crop h in phone px]
import sys; from PIL import Image
out,*P=sys.argv[1:5]; w=int(sys.argv[5]) if len(sys.argv)>5 else 560; ch=int(sys.argv[6]) if len(sys.argv)>6 else 0; off=int(sys.argv[7]) if len(sys.argv)>7 else 0; L=[]
for p in P:
    a=Image.open('../'+p).convert('RGB'); a=a.resize((w,round(a.height*w/a.width)),Image.LANCZOS); k=w/448
    if ch: a=a.crop((0,round(off*k),w,min(a.height,round((off+ch)*k))))
    L.append(a)
H=max(a.height for a in L); s=Image.new('RGB',(sum(a.width+14 for a in L)-14,H),(228,230,242)); x=0
for a in L: s.paste(a,(x,0)); x+=a.width+14
s.save(out); print(s.size)
