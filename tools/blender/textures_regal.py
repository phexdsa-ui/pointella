# The smooth fleets' pictures: python3 textures_regal.py <folder> [size]   pearl (white enamel, hairline seams), onyx (black glass), techw (works with gold windows), sapphire-e (deep blue, lit from inside)
import sys, numpy as np
from PIL import Image, ImageFilter
O=sys.argv[1];S=int(sys.argv[2]) if len(sys.argv)>2 else 2048;q=S/2048;R=np.random.default_rng(5)
def noise(lo,hi):
    f=np.fft.fftfreq(S)*S;r=np.hypot(*np.meshgrid(f,f));a=np.where((r>=lo)&(r<=hi),1/np.maximum(r,1),0);n=np.fft.ifft2(np.fft.fft2(R.normal(size=(S,S)))*a).real;return n/n.std()
def save(n,a): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{O}/{n}.png')
def normal(h,s): dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s/2;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s/2;n=np.stack([-dx,dy,np.ones_like(h)],-1);return n/np.linalg.norm(n,axis=-1,keepdims=True)*.5+.5
seam=np.zeros((S,S));tone=np.zeros((S,S));dot=np.zeros((S,S))
def cut(x,y,w,h):
    if w*h>R.uniform(.06,.2)*S*S and min(w,h)>S*.12:
        k=R.uniform(.35,.65)
        if w>h*R.uniform(.7,1.3): a=int(w*k);cut(x,y,a,h);cut(x+a,y,w-a,h)
        else: a=int(h*k);cut(x,y,w,a);cut(x,y+a,w,h-a)
        return
    g=max(2,int(2.5*q));tone[y:y+h,x:x+w]=R.normal(0,.012);seam[y:y+g,x:x+w]=1;seam[y:y+h,x:x+g]=1
    if R.random()<.35: a,b,c,d=x+int(w*.3),y+int(h*.35),int(w*.35),int(h*.2);seam[b:b+g,a:a+c]=.8;seam[b+d:b+d+g,a:a+c]=.8;seam[b:b+d+g,a:a+g]=.8;seam[b:b+d+g,a+c:a+c+g]=.8
    for k in range(4): xx,yy=[(x+18,y+18),(x+w-18,y+18),(x+18,y+h-18),(x+w-18,y+h-18)][k];dot[max(yy-3,0):yy+3,max(xx-3,0):xx+3]=1
cut(0,0,S,S);big=noise(2,10);fine=noise(60,500);n1=np.ones((S,S))
near=np.asarray(Image.fromarray((seam*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9*q))).astype(float)/255
c=np.array([.90,.885,.86])*(1+tone+big*.006+fine*.004)[...,None];c=c*(1-near*.16)[...,None];c=c*(1-seam*.80)[...,None]+np.array([.30,.24,.15])*seam[...,None]*.35;c=c*(1-dot*.45)[...,None]
save('pearl',c);save('pearl-n',normal(-seam*5-dot*2+fine*.05,.5/q));save('pearl-r',np.stack([n1,np.clip(.27+big*.02+seam*.4+fine*.012,.1,1),n1*.05],-1))
c=np.array([.014,.015,.019])*(1+tone*6+big*.05)[...,None];c+=seam[...,None]*np.array([.05,.04,.02]);save('onyx',c);save('onyx-n',normal(-seam*4,.5/q));save('onyx-r',np.stack([n1,np.clip(.16+seam*.4+big*.02,.05,1),n1*.35],-1))
e=np.asarray(Image.open(O+'/tech-e.png').convert('RGB')).astype(float)/255;l=e.max(-1);save('techw-e',np.stack([l,l*.68,l*.30],-1))
for k in ('','-n','-r'): Image.open(O+f'/tech{k}.png').save(O+f'/techw{k}.png')
y,x=np.mgrid[0:S,0:S]/S*2-1;r=np.hypot(x,y);a=np.arctan2(y,x);f=np.abs(np.sin(a*8+np.sin(r*9)*.7));g=np.clip(1-r,0,1);b=np.clip(.07+g**2.2*.75+f*.12*g+np.clip(noise(3,20),0,3)*.05,0,1);save('sapphire-e',np.stack([b*0,b*.20+b*b*.35,b*.62],-1))
c=np.array([.93,.66,.27])*(1+big*.03+tone*2)[...,None];c=c*(1-seam*.55)[...,None];save('goldw',c);save('goldw-n',normal(-seam*3+fine*.10,.5/q));save('goldw-r',np.stack([n1,np.clip(.24+big*.03+fine*.015+seam*.3,.1,1),n1*.96],-1))   # polished gold
# the Gravity fleet's: jade (dark green armour), gunm (dark polished steel), techc (works with ice blue windows), purple
h=np.asarray(Image.open(O+'/hull.png').convert('RGB')).astype(float)/255;l=h.mean(-1);l=l/l.mean()
save('jade',np.clip(l,.25,1.5)[...,None]**1.1*np.array([.135,.285,.235])*(1+big*.10)[...,None]);save('jade-n',np.asarray(Image.open(O+'/hull-n.png').convert('RGB'))/255.);save('jade-r',np.stack([n1,np.clip(.40+(1-l)*.35+big*.03,.2,1),n1*.35],-1))
save('gunm',np.array([.14,.155,.17])*(1+tone*8+big*.05-seam*.5)[...,None]);save('gunm-n',normal(-seam*3+fine*.08,.5/q));save('gunm-r',np.stack([n1,np.clip(.30+big*.04+seam*.3,.1,1),n1*.85],-1))
save('purple',np.array([.30,.055,.46])*(1+tone*3+big*.05-seam*.45)[...,None]);save('purple-n',normal(-seam*3,.5/q));save('purple-r',np.stack([n1,np.clip(.24+big*.03+seam*.3,.1,1),n1*.45],-1))
l=e.max(-1);save('techc-e',np.stack([l*.30,l*.75,l],-1))
for k in ('','-n','-r'): Image.open(O+f'/tech{k}.png').save(O+f'/techc{k}.png')
