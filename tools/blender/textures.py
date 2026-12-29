# Tiling textures for the Blender parts: python3 textures.py <folder> [size]. hull (worn pale plates), paint (navy, chipped), tech (dark works with small lit windows)
import numpy as np, sys
from PIL import Image
O=sys.argv[1]; S=int(sys.argv[2]) if len(sys.argv)>2 else 2048
R=np.random.default_rng(7); q=S/2048
fx=np.fft.fftfreq(S)[None,:]*S; fy=np.fft.fftfreq(S)[:,None]*S
def noise(lo,hi,p=1.0,sx=1,sy=1):           # tiling noise with waves between lo and hi a tile; sx/sy stretch it
    f=np.hypot(fx*sx,fy*sy); m=np.where((f>=lo)&(f<=hi),1/np.maximum(f,1)**p,0)
    n=np.real(np.fft.ifft2(np.fft.fft2(R.standard_normal((S,S)))*m)); return n/n.std()
def step(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def cut(n,lo):                               # the tile cut into rectangles, again and again
    out=[]; st=[(0,0,S,S)]
    while st:
        x,y,w,h=st.pop()
        if w*h<n and R.random()<.75 or max(w,h)<lo*2: out.append((x,y,w,h)); continue
        c=R.uniform(.3,.7)
        if w>h*R.uniform(.6,1.5): k=int(w*c); st+=[(x,y,k,h),(x+k,y,w-k,h)]
        else: k=int(h*c); st+=[(x,y,w,k),(x,y+k,w,h-k)]
    return out
def normal(h,s):                             # height (px) to a normal map, OpenGL way (y up)
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s/2; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s/2
    n=np.stack([-dx,dy,np.ones_like(h)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)*.5+.5
def save(n,a): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{O}/{n}.png')
def orm(n,r,m): save(n,np.stack([np.ones_like(r),r,m],-1))
def lerp(a,b,k): return a+(b-a)*k[...,None]
big=noise(2,14,1.1); mid=noise(10,90,1.0); fine=noise(80,700,.7); run=noise(3,500,.9,sx=1,sy=14); cloud=noise(3,40,1.2)
# ---- hull
tone=np.zeros((S,S)); H=np.zeros((S,S)); seam=np.zeros((S,S))
for x,y,w,h in cut(int(150000*q*q),int(60*q)):
    t=R.normal(0,.055); tone[y:y+h,x:x+w]=t; H[y:y+h,x:x+w]=R.uniform(0,1.6)
    g=max(1,int(2*q)); 
    for s in (np.s_[y:y+g,x:x+w],np.s_[y:y+h,x:x+g]): seam[s]=1; H[s]-=4
    if R.random()<.5:                        # rivets along the edge
        for k in range(int(14*q),w-int(10*q),int(26*q)): 
            for yy in (y+int(9*q),y+h-int(9*q)): H[yy-1:yy+2,(x+k-1):(x+k+2)]+=1.5; tone[yy-1:yy+2,x+k-1:x+k+2]-=.12
    if R.random()<.16 and w>90*q and h>70*q: # a small hatch
        a,b=int(w*.25),int(h*.3); H[y+b:y+h-b,x+a:x+w-a]-=2.5; tone[y+b:y+h-b,x+a:x+w-a]-=R.uniform(.05,.2)
near=np.clip(sum(np.roll(seam,(i,j),(0,1)) for i in range(-6,14,2) for j in (-4,0,4))/9,0,1)   # dirt gathers at and under seams
dirt=np.clip(step(big*.5+mid*.45+run*.55,.35,2.2)*.75+near*step(mid+run*.6,-.6,1.5)*.55,0,1)
rust=step(cloud*.6+run*.8+fine*.2,1.75,2.7)*.7
scr=step(noise(60,900,.4,sx=9,sy=1),2.5,3.4)*.5+step(noise(60,900,.4,sx=1,sy=9),2.7,3.5)*.4
base=np.ones((S,S,3))*np.array([.72,.70,.66])*(1+tone+fine*.012+mid*.02)[...,None]
base=lerp(base,np.array([.30,.275,.25]),dirt*.8); base=lerp(base,np.array([.36,.20,.11]),rust*.55); base=lerp(base,np.array([.88,.87,.84]),scr*.5); base=lerp(base,np.array([.07,.065,.06]),seam*.9)
save('hull',base); save('hull-n',normal(H+fine*.22+mid*.5-dirt*.4,.75/q)); orm('hull-r',np.clip(.52+dirt*.32+fine*.02-scr*.2,.2,1),np.clip(.18-dirt*.1+scr*.4,0,1))
# ---- paint: the same plates in navy, chipped to the pale primer
chip=step(mid*.5+fine*.5+near*1.3,1.75,2.1); p=np.ones((S,S,3))*np.array([.08,.14,.215])*(1+tone*2.2+mid*.06+cloud*.08)[...,None]
p=lerp(p,np.array([.045,.06,.075]),dirt*.65); p=lerp(p,np.array([.52,.52,.5]),chip*.85); p=lerp(p,np.array([.45,.5,.55]),scr*.35); p=lerp(p,np.array([.02,.025,.03]),seam*.9)
save('paint',p); save('paint-n',normal(H+fine*.2-chip*1.2,.75/q)); orm('paint-r',np.clip(.4+dirt*.4+chip*.2,.2,1),np.clip(.3-chip*.2,0,1))
# ---- tech: floors of dark works, pipes, and rows of small windows
H=np.zeros((S,S)); t=np.ones((S,S,3))*.06; E=np.zeros((S,S,3)); y=0
while y<S:
    h=min(int(R.integers(26,64)*q),S-y); kind=R.random(); g=max(1,int(3*q)); H[y:y+g]-=7; t[y:y+g]=.012
    if kind<.62:                             # a floor with windows
        x=0; ww=int(R.integers(6,12)*q); wh=max(3,int(h*R.uniform(.25,.42))); gap=int(ww*R.uniform(.7,1.3)); yy=y+(h-wh)//2; on=R.uniform(.35,.8)
        while x<S:
            n=int(R.integers(3,18)); warm=R.random()<.8; run_on=R.random()<on
            for _ in range(n):
                if x+ww>=S: break
                s=np.s_[yy:yy+wh,x:x+ww]; H[s]-=4
                if run_on and R.random()<.82: k=R.uniform(.35,1); c=np.array([1,.60,.24]) if warm else np.array([.42,.74,1]); E[s]=c*k; t[s]=c*.5*k
                else: t[s]=.018
                x+=ww+gap
            m=int(R.integers(10,70)*q); s=np.s_[y+g:y+h,x:x+m]; H[s]+=R.uniform(2,7); t[s]=np.array([.13,.125,.12])*R.uniform(.5,1.5); x+=m
    elif kind<.85:                           # boxes
        x=0
        while x<S: m=int(R.integers(12,90)*q); s=np.s_[y+g:y+h,x:x+m-2]; H[s]+=R.uniform(0,9); t[s]=np.array([.15,.145,.135])*R.uniform(.35,1.7) if R.random()<.88 else np.array([.19,.115,.065]); x+=m
    else:                                    # pipes
        for k in range(y+g,y+h-6,max(4,int(9*q))): r=np.sin(np.linspace(0,np.pi,int(7*q))); H[k:k+len(r)]+=r[:min(len(r),S-k),None]*6; t[k:k+len(r)]=np.array([.17,.14,.11])*R.uniform(.5,1.4)
    y+=h
lit=E.max(-1); t=lerp(t,np.array([.02,.018,.016]),step(mid*.6+run*.5,.2,2)*.6*(lit==0)); t*=(1+fine*.05)[...,None]
blur=lambda a,s:np.real(np.fft.ifft2(np.fft.fft2(a,axes=(0,1))*np.exp(-2*(np.pi*s/S)**2*(fx**2+fy**2))[...,None],axes=(0,1)))
E=E+blur(E,5*q)*.8+blur(E,18*q)*.35
save('tech',t); save('tech-n',normal(blur(H[...,None],.8*q)[...,0],.45/q)); orm('tech-r',np.clip(.55+fine*.03,.3,1),np.full((S,S),.55)); save('tech-e',E)
# srgb: the numbers above are what the picture shows, so they are saved as they are
# ---- core: the blue heart, slow clouds and bright threads
def core():
    k=np.clip(.32+.16*noise(1,6,1.2)+.05*mid,.04,1);th=np.exp(-np.abs(noise(2,24,1.3))*9)
    e=np.stack([.02+.10*k+.45*th**2,.16+.42*k+.35*th,.42+.55*k+.2*th],-1);Image.fromarray((np.clip(e,0,1)*255).astype(np.uint8)).resize((512,512)).save(O+'/core-e.png')
core()
# ---- gold, worn and dark in the corners; rose, ember and lilac: the core's clouds in other colours
k=np.clip(dirt*.8+step(mid*.6+run*.5,.6,2)*.5,0,1);p=np.ones((S,S,3))*np.array([.80,.60,.32])*(1+mid*.05+fine*.02)[...,None];p=lerp(p,np.array([.20,.13,.075]),k);p=lerp(p,np.array([.95,.80,.52]),scr*.6)
save('gold',p);save('gold-n',normal(fine*.35+mid*.7-k*1.2,.7/q));orm('gold-r',np.clip(.30+k*.45+fine*.03,.15,1),np.clip(.95-k*.45,0,1))
e=np.asarray(Image.open(O+'/core-e.png').convert('RGB'))/255.;g=np.clip((e.sum(-1)-.6)/2.,0,1)
for n,a,b,c in (('rose',(.30,.02,.24),(.95,.16,.72),(1,.85,.98)),('ember',(.35,.09,.01),(1,.60,.15),(1,.95,.70)),('lilac',(.20,.08,.38),(.62,.36,.98),(.96,.86,1))):
    a,b,c=map(np.array,(a,b,c));t=g[...,None];Image.fromarray((np.clip(np.where(t<.5,a+(b-a)*t*2,b+(c-b)*(t*2-1)),0,1)*255).astype(np.uint8)).save(O+f'/{n}-e.png')
