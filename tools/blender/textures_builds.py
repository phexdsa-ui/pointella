# More textures for the game's buildings: python3 textures_builds.py <folder> [size], after textures.py. solar (cells), rock, swirl-e (the portal)
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'textures.py')).read();exec(src[:src.index('# ---- hull')])
mid=noise(10,90,1.0);fine=noise(80,700,.7);big=noise(2,14,1.1);y,x=np.mgrid[0:S,0:S]/S
def lines(n,w,a): t=np.abs(((a*n)%1)-.5);return step(t,.5-w*n,.5-w*n*.4)                # n lines a tile, w wide
cell=np.floor(x*8)*7.3+np.floor(y*8)*3.1;tone=(np.sin(cell*12.99)*43758.5)%1;g=np.maximum(lines(8,.0035,x),lines(8,.0035,y));f=np.maximum(lines(48,.0006,x)*.35,lines(16,.0009,y)*.8);dot=((np.abs(((x*8+.5)%1)-.5)+np.abs(((y*8+.5)%1)-.5))<.09)
c=np.ones((S,S,3))*np.array([.055,.085,.215])*(1+(tone-.5)*.35+big*.08)[...,None];c=lerp(c,np.array([.22,.30,.50]),f*.55);c=lerp(c,np.array([.62,.55,.40]),np.maximum(g*.8,dot*.95))
save('solar',c);save('solar-n',normal(-g*2+fine*.02,.5/q));orm('solar-r',np.clip(.18+g*.3+fine*.01,.1,1),np.clip(.35+g*.4,0,1))
v=np.asarray(Image.open(O+'/rose-e.png').convert('RGB')).astype(np.float32)/255;Image.fromarray((np.clip(np.stack([v[...,0]*.42+v[...,1]*.2,v[...,1]*.9+v[...,0]*.10,v[...,2]*.55+v[...,0]*.55],-1),0,1)*255).astype(np.uint8)).save(O+'/violet-e.png')   # the portal's rim
rid=1-np.abs(noise(3,40,1.3));r=np.ones((S,S,3))*np.array([.30,.20,.16])*(1+big*.12+mid*.12+fine*.06)[...,None];r=lerp(r,np.array([.12,.08,.07]),step(mid*.7+big*.5,.4,2));r=lerp(r,np.array([.45,.30,.20]),step(rid,.75,1)*.5)
save('rock',r);save('rock-n',normal(mid*3+fine*.8+rid*3,.8/q));orm('rock-r',np.clip(.85+fine*.03,.5,1),np.zeros((S,S)))
u,v=x*2-1,y*2-1;d=np.hypot(u,v);a=np.arctan2(v,u);w=lambda n,t,p=0:.5+.5*np.sin(n*a+t*np.log(d+.06)*n+p)
s1,s2,s3=w(3,2.1)**3,w(5,2.4,1.2)**5,w(9,2.6,.4)**4;e=np.stack([.20+.42*s1+.25*s2+.18*s3,.10+.28*s1+.75*s2*.7+.18*s3,.45+.40*s1+.55*s2+.2*s3],-1)*(.55+.6*np.clip(1-d,0,1))[...,None]+np.array([.95,.9,1.])*np.exp(-(d/.16)**2)[...,None]*.9
Image.fromarray((np.clip(e*(1+mid[...,None]*.04),0,1)*255).astype(np.uint8)).resize((1024,1024)).save(O+'/swirl-e.png')
t=np.asarray(Image.open(O+'/tech-e.png').convert('RGB')).astype(np.float32)/255;l=t.max(-1);Image.fromarray((np.clip(np.stack([l*.12+(l>.9)*.15,l*.85,l*.72],-1),0,1)*255).astype(np.uint8)).save(O+'/techt-e.png')   # the Terran ships' works, lit teal
import shutil
for k in ('','-n','-r'): shutil.copy(O+f'/tech{k}.png',O+f'/techt{k}.png')
