# The hall's own tiling pictures: python3 textures_hall.py <textures folder>   after textures.py and textures_regal.py
# steelw: pale brushed plates a Wing's metal can colour; flesh: pale skin for what was cut off a monster, coloured by its points
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as g
O=sys.argv[1];R=np.random.default_rng(9);L=lambda n:np.asarray(Image.open(f'{O}/{n}.png').convert('RGB'),float)/255;S=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{O}/{n}.png')
a=L('pearl').mean(2);n=a.shape[0];b=g(R.normal(size=(n,n)),(1,40),mode='wrap');b/=b.std();d=g(R.normal(size=(n,n)),60,mode='wrap');d/=d.std();line=np.clip((np.median(a)-a)*3,0,1);old=L('hull').mean(2);wear=np.clip((np.median(old)-old)*1.6,0,.5)
v=.74+.022*b+.035*d-line*.45-wear*.30;S(np.stack([v*.985,v*.995,v*1.01],2),'steelw');S(np.stack([v*0,.33+.05*b+.05*d+wear*.5,.80-wear*.5-line*.4],2),'steelw-r');Image.open(f'{O}/pearl-n.png').save(f'{O}/steelw-n.png')
def cells(k):                                                # soft bumps in rows that tile
    p=R.uniform(0,1,(k*k,2))*.8/k+np.stack(np.meshgrid(np.arange(k)/k,np.arange(k)/k),-1).reshape(-1,2);m=512;y,x=np.mgrid[0:m,0:m]/m;d=np.full((2,m,m),9.)
    for q in p:
        e=np.hypot((x-q[0]+.5)%1-.5,(y-q[1]+.5)%1-.5);d[1]=np.where(e<d[0],d[0],np.minimum(d[1],e));d[0]=np.minimum(d[0],e)
    return np.clip((d[1]-d[0])*k*1.6,0,1)
h=np.asarray(Image.fromarray(np.float32(.65*cells(16)+.35*cells(34))).resize((n,n),3),float);h=g(h,2,mode='wrap');m=.80+.12*(h-.6)+.05*d+.01*R.normal(size=(n,n));S(np.stack([m,m*.985,m*.97],2),'flesh');S(np.stack([m*0,.42-.14*(h-.5)+.05*d,m*0],2),'flesh-r')
gy,gx=np.gradient(h*6);z=np.dstack([-gx,gy,np.ones_like(h)]);z/=np.linalg.norm(z,axis=2,keepdims=True);S(z*.5+.5,'flesh-n')
