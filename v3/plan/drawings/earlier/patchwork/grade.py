# each kind of event gets its own light: the same paintings, their night blues moved to that kind's color, objects left as they are
import cv2, numpy as np
S='./img/'; D='./img/'
def grade(n, out, dh, ds=1, dv=1, top=None, glow=None, gv=1):
    im=cv2.imread(S+n+'.jpg'); h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV_FULL).astype(np.float32); H=h[...,0]*360/255
    m=np.clip(1-np.abs(((H-242+180)%360)-180)/62,0,1); m=np.clip(m*2.2,0,1); m=cv2.GaussianBlur(m,(0,0),3)[...,None]   # how blue or violet each spot is
    g=h.copy(); g[...,0]=((H+dh)%360)*255/360; g[...,1]=np.clip(h[...,1]*ds,0,255); g[...,2]=np.clip(h[...,2]*dv,0,255)
    o=cv2.cvtColor(np.clip(g,0,255).astype(np.uint8),cv2.COLOR_HSV2BGR_FULL).astype(np.float32)*m+im.astype(np.float32)*(1-m)*gv
    if glow:   # a soft colored light from the horizon
        c,y,r,a=glow; Y,X=np.mgrid[0:im.shape[0],0:im.shape[1]]; k=np.exp(-(((Y/im.shape[0]-y)/r)**2))[...,None]*a; c=np.array(c[::-1],np.float32); L=cv2.GaussianBlur(o.max(2),(0,0),1.2)[...,None]/255; o=255-(255-o)*(1-k*np.clip(L*1.9-.42,0,1)*c/255)
    if top: c,a,y=top; k=np.clip(1-np.arange(im.shape[0])/im.shape[0]/y,0,1)[:,None,None]*a; o=o*(1-k)+np.array(c[::-1],np.float32)*k
    cv2.imwrite(D+out+'.jpg',np.clip(o,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
grade('storytime','storytime',-22,1.1,1.28,glow=((255,170,90),.62,.24,.62))
grade('shows','shows',48,1.12,1.5,glow=((220,60,160),.74,.3,.34))
grade('holiday','holiday',-58,1.1,1.36,glow=((40,190,150),.3,.32,.30))
grade('family','family',66,1.05,1.5,glow=((255,120,110),.6,.26,.5))
grade('museum','museum',-46,1.15,1.35,glow=((255,190,110),.55,.2,.42))
grade('sled','sled',-24,2.1,1.22,top=((60,140,225),.55,.6))
grade('train','train',96,1.0,1.5,glow=((255,170,80),.62,.26,.6))
grade('drive','drive',14,1.0,1.5,gv=1.08)

grade('home-snow','home-snow',-22,2.0,1.2,top=((70,120,205),.42,.6))
grade('home-rain','home-rain',-30,2.4,1.25,top=((40,80,150),.35,.7))
grade('sky-snow','sky-snow',-22,2.0,1.15,top=((70,120,205),.42,.6))
grade('sky-rain','sky-rain',-30,2.4,1.25,top=((40,80,150),.35,.7))
def day(n, out):   # a clear day: bluer sky, greener field
    im=cv2.imread(S+n+'.jpg'); h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV_FULL).astype(np.float32); H=h[...,0]*360/255; sat=h[...,1]/255
    b=np.clip(1-np.abs(((H-215+180)%360)-180)/50,0,1); b=cv2.GaussianBlur(np.clip(b*2,0,1),(0,0),3); gr=np.clip(1-np.abs(((H-56+180)%360)-180)/34,0,1)*np.clip((sat-.12)*8,0,1); yy=np.mgrid[0:im.shape[0],0:im.shape[1]][0]/im.shape[0]; gr=cv2.GaussianBlur(np.clip(gr*2,0,1),(0,0),2)*np.clip((yy-.5)*8,0,1)
    g=h.copy(); g[...,0]=((H-6*b+40*gr)%360)*255/360; g[...,1]=np.clip(h[...,1]*(1+.95*b+.5*gr),0,255); g[...,2]=np.clip(h[...,2]*(1+.02*b+.10*gr),0,255); cv2.imwrite(D+out+'.jpg',cv2.cvtColor(np.clip(g,0,255).astype(np.uint8),cv2.COLOR_HSV2BGR_FULL),[cv2.IMWRITE_JPEG_QUALITY,90])
for n in ('sky-day','home-day','moving','make'): day(n,n)
