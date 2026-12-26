import json
A=json.load(open('meas/all.json')); seen=set()
for r in A:
  T=r['T']
  for t in T:
    if t['cut'] and (r['n'],t['t']) not in seen: seen.add((r['n'],t['t'])); print('CUT',t['cut'],r['n'],t['t'],round(t['x']),round(t['y']))
    if t['cov'] and (r['n'],t['t'],1) not in seen: seen.add((r['n'],t['t'],1)); print('COV',r['n'],t['t'],t['cov'][:40],round(t['x']),round(t['y']))
  for i in range(len(T)):
    a=T[i]
    for b in T[i+1:]:
      w=min(a['x']+a['wd'],b['x']+b['wd'])-max(a['x'],b['x']); h=min(a['y']+a['h'],b['y']+b['h'])-max(a['y'],b['y'])
      if w>3 and h>5 and a['t']!=b['t']: print('OVER',r['n'],repr(a['t']),repr(b['t']),round(w),round(h))
