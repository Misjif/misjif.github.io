import json, cv2, numpy as np
lin=np.array([(c/255/12.92 if c/255<=.03928 else ((c/255+.055)/1.055)**2.4) for c in range(256)]); lum=lambda p: .2126*lin[p[...,2]]+.7152*lin[p[...,1]]+.0722*lin[p[...,0]]
bad=[]; n=0; low=99
for r in json.load(open('measure.json')):
  im=cv2.imread(f"png/{r['name']}-full.png"); L=lum(im)
  for t in r['T']:
    x,y,w,h=[int(round(v*2)) for v in (t['x'],t['y'],t['wd'],t['h'])]; c=L[max(0,y):y+h,max(0,x):x+w]
    if c.size<60 or c.shape[0]<8 or t['px']==14: continue
    n+=1; bg=float(np.median(c)); hi,lo=float(np.percentile(c,99.6)),float(np.percentile(c,.4)); fg=hi if hi-bg>bg-lo else lo; k=(max(fg,bg)+.05)/(min(fg,bg)+.05); low=min(low,k) if t['px']<22 else low
    if k<(3 if t['px']>=22 else 4.5): bad.append((round(k,2),r['name'],t['t'][:40],t['px']))
print(n,'texts; lowest small text',round(low,2),'; under the line:',len(bad)); [print('  ',b) for b in sorted(bad)[:24]]
