import json, cv2, numpy as np, re, collections as C
lin=np.array([(c/255/12.92 if c/255<=.03928 else ((c/255+.055)/1.055)**2.4) for c in range(256)]); L=lambda p:.2126*lin[p[...,2]]+.7152*lin[p[...,1]]+.0722*lin[p[...,0]]
bad=[]; n=0; sizes=C.Counter(); small=0
for r in json.load(open('meas/all.json')):
  im=cv2.imread(f"meas/{r['n']}.png")
  for t in r['T']:
    m=[float(v) for v in re.findall(r'[\d.]+',t['c'])]; a=(m[3] if len(m)>3 else 1)*t['op']; c=np.array([m[2],m[1],m[0]],np.float32)
    x,y,w,h=[int(round(v)) for v in (t['x'],t['y'],t['wd'],t['h'])]; q=im[max(0,y+1):y+h-1,max(0,x):min(448,x+w)]
    if q.size<30: continue
    f=np.clip(c*a+q.astype(np.float32)*(1-a),0,255).astype(np.uint8); lf,lb=L(f),L(q); k=(np.maximum(lf,lb)+.05)/(np.minimum(lf,lb)+.05); v=float(np.percentile(k,12)); need=3 if t['px']>=24 or (t['px']>=18.6 and t['w']>=700) else 4.5; n+=1; sizes[t['px']]+=1; small+=t['px']<12.5
    if v<need: bad.append((round(v,2),need,r['n'],t['t'],t['px'],t['w']))
print(n,'lines of text;',len(bad),'under;',small,'smaller than 12.5'); print('sizes',sorted(sizes.items()))
seen=set()
for b in sorted(bad,key=lambda b:b[0]/b[1]):
  if (b[2],b[3]) in seen: continue
  seen.add((b[2],b[3])); print(' ',*b)
