import json, re, statistics as S, collections as C
from PIL import Image
new={r['name']:r for r in json.load(open('measure.json'))}; old={}
for l in open('../shots/measure2.jsonl'):
    r=json.loads(l)
    if r['dir']=='dark': old[r['name']]=r
D=[r for n,r in old.items() if not re.match(r'(big|small|iphone|offline)',n)]
T=[t for r in D for t in r['T']]; B=[b for r in D for b in r['B'] if b['h']>=16 and b['w']>=24]; K=[k for r in D for k in r['K'] if k['w']>0 and k['h']>0]
print('screens',len(D),'texts',len(T),'boxes',len(B),'bordered',sum(float(b['bw'][:-2])>0 for b in B),'inside another',round(100*sum(b['d']>0 for b in B)/len(B)),'%')
print('sizes',len({round(t['px'],2) for t in T}),'weights',len({t['w'] for t in T}),'styles',len({(t['fam'],round(t['px'],2),t['w']) for t in T}),'colors',len({t['c'] for t in T}),'corners',len({b['rad'].split()[0] for b in B}),'border colors',len({b['bc'] for b in B if float(b['bw'][:-2])>0}),'under14',round(100*sum(t['px']<14 for t in T)/len(T)),'%','tap<48',round(100*sum(min(k['w'],k['h'])<48 for k in K)/len(K)),'%')
def f(r,h=None,H=None): bx=[b for b in r['B'] if b['h']>=16 and b['w']>=24 and (H is None or b['y']<H)]; t=[t for t in r['T'] if t['t']!='9:10' and (H is None or t['y']<H)]; return dict(boxes=len(bx),outlined=sum(float(b['bw'][:-2])>0 for b in bx),nested=sum(b['d']>0 for b in bx),texts=len(t),sizes=len({x['px'] for x in t}),colors=len({x['c'] for x in t}))
P={'party':('ev-holiday-tickets','ev-party'),'story':('ev-storytime-free','ev-story'),'hike':('ev-moving-hard-snow','ev-hike'),'lights':('ev-lights-drive','ev-lights'),'full':('ev-make-soldout','ev-full'),'going':('ev-planned','ev-going'),'show':('ev-show-picture','ev-show'),'train':('ev-family-free','ev-train'),'signup':('ev-library-babies','ev-signup')}
o=[f(old[a]) for a,b in P.values()]; n=[f(new[b]) for a,b in P.values()]
print('party',f(old['ev-holiday-tickets']),f(new['ev-party'])); print('nine, median',{k:(S.median(x[k] for x in o),S.median(x[k] for x in n)) for k in o[0]})
print('height',S.median(Image.open(f'../shots/dark/tall/{a}.png').height//2 for a,b in P.values()),S.median(new[b]['h'] for a,b in P.values()))
for a,b in (('now-ideas','now-idea'),('now-plan-today','now-plan')): print('first screen',b,f(old[a],H=898),f(new[b],H=898))
