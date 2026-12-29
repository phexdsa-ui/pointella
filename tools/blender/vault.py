# The Vault, the galaxy core's boss: a twenty-sided die the size of a moon. python3 vault.py <textures folder> <out.glb>
# Radius 1. Its twenty plates are one part (nodes Plate-0..19, in three.js's order of an icosahedron's faces, so the scene can swing
# each out); inside turn a gold cage of twelve sides (Cage) and a rose crystal of eight (Heart) round the white core (Core).
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
parts={};A=1/math.sin(TAU/5)/2;RHO=A/math.sqrt(3);INR=math.sqrt(1-(A*2/math.sqrt(3))**2);X,Y,Z=np.eye(3)      # half an edge, the middle of a face to its edge, the middle to a face
DK=lambda:np.array([1,.96,.92])*rnd(.13,.30)
def plate():                                                 # lies in the plane z=0 (the face), outwards is +z; a corner points to +y
    for k in range(3):
        a=-TAU/4+k*TAU/3;o=np.array([math.cos(a),math.sin(a),0]);t=np.array([-o[1],o[0],0])
        P=lambda u,v,h,o=o,t=t:np.outer(u*(1-v/RHO),t)+np.outer(RHO-v,o)+np.outer(h,Z)
        S=lambda u,v,h,o=o,t=t:P(u,v,h)*np.array([1,1,1])
        skin(P,-A,A,.010,RHO,-.022,12,8,TECH);skin(lambda u,v,h:P(u,v,-h),-A,A,.02,RHO,.085,10,6,TECH,(.9,.7,.85))
        for x,y in zip(np.linspace(-A,A,6)[:-1],np.linspace(-A,A,6)[1:]): slab(P,x+.002,y-.002,.012,.036,-.085,rnd(.012,.018),.007,3,1,GOLD,c=np.ones(3)*rnd(.8,1))          # the gold rim
        n=9
        for i in range(n):                                   # the light in the seam, and its clasps
            x0,x1=-A*.93+i*A*1.86/n,-A*.93+(i+1)*A*1.86/n
            if i not in (0,n-1): slab(P,x0+.012,x1-.012,.002,.0095,-.05,-.004,.002,2,1,LAMP if i%4 else ROSE)
            slab(P,x0-.006,x0+.008,.008,.046,-.03,.012,.003,1,1,HULL,DK()*1.6)
        panels(P,-A*.99,A*.99,[.039,.066,.094],h=(-.012,.006),length=(.05,.16),navy=0,tint=.22,base=-.03,gap=.004)
        for i in range(34): v=rnd(.042,.09);u=rnd(-1,1)*A*.95;box(P,u,v,-.012,rnd(.004,.018),rnd(.01,.05),rnd(.006,.018),ch=.002,mat=TECH if i%4==0 else HULL,c=(1,1,1) if i%4==0 else DK()*rnd(.8,1.8))
        for v0,v1,h in ((.096,.103,.014),(.151,.157,.014)): slab(P,-A*.995,A*.995,v0,v1,-.02,h,.002,8,1,GOLD)
        cs=[-A,*sorted(R.uniform(-A*.8,A*.8,4)),A]
        for x,y in zip(cs[:-1],cs[1:]):                      # the ivory band, cracked and stepped
            if y-x>.03: slab(P,x+.002,y-.002,.105,.149,-.02,rnd(.008,.020),.005,max(1,int((y-x)/.05)),1,HULL,c=np.array([1,.95,.84])*rnd(.8,1))
        for i in range(5): u=rnd(-.8,.8)*A;box(P,u,rnd(.10,.15),.0,.026,rnd(.02,.05),rnd(.014,.03),ch=.003,mat=HULL,c=DK()*1.5)
        panels(P,-A,A,[.160,.198],h=(-.018,-.006),length=(.05,.12),navy=0,tint=.18,base=-.03,gap=.004)
        slab(P,-A,A,.200,.212,-.03,.016,.004,6,1,GOLD);slab(P,-A,A,.214,.262,-.035,-.012,.004,4,1,HULL,c=DK());slab(P,-A,A,.236,.241,-.02,-.006,.001,4,1,ROSE)
        slab(P,-A,A,.264,RHO-.0005,-.035,rnd(-.012,-.006),.004,3,1,HULL,c=DK()*1.3)
        for i in range(4): u=(i-1.5)*A*.42;slab(P,u-.008,u+.008,.05,.2,-.115,-.082,.004,1,3,c=DK()*2)      # ribs behind
    for i in range(3):
        a=TAU/4+i*TAU/3;c=np.array([math.cos(a),math.sin(a),0]);tube([c*(2*RHO-.05)-Z*.0,c*(2*RHO-.05)+Z*.022],.030,6,GOLD,(1,1,1));tube([c*(2*RHO-.05)+Z*.021,c*(2*RHO-.05)+Z*.030],.014,8,HULL,(.3,.29,.28))
        tube([c*.16-Z*.09,c*.10-Z*.20],.014,8,HULL,(.45,.43,.42));tube([c*.10-Z*.20,c*.07-Z*.26],.008,8,HULL,(.8,.78,.75))
    lathe([(.07,-.10),(.10,-.085)],GOLD,24);tube([-Z*.08,-Z*.22],.024,10,HULL,(.4,.38,.37));tube([-Z*.215,-Z*.235],.034,10,ROSE,(1,1,1))
plate();parts['Plate']=take()
ph=(1+5**.5)/2;u=1/ph                                        # three.js's own lists of corners and faces
V=np.array([[-1,ph,0],[1,ph,0],[-1,-ph,0],[1,-ph,0],[0,-1,ph],[0,1,ph],[0,-1,-ph],[0,1,-ph],[ph,0,-1],[ph,0,1],[-ph,0,-1],[-ph,0,1]],float);V/=np.linalg.norm(V[0])
F=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1]
B=lambda p:np.array([p[0],-p[2],p[1]])                       # three.js's axes to Blender's
at=[]
for i in range(20):
    a,b,c=[B(V[j]) for j in F[i*3:i*3+3]];m=(a+b+c)/3;z=m/np.linalg.norm(m);y=(a-m)/np.linalg.norm(a-m);M=np.eye(4);M[:3,0]=np.cross(y,z);M[:3,1]=y;M[:3,2]=z;M[:3,3]=m;at.append(M)
def hull_edges(p,d): return [(i,j) for i in range(len(p)) for j in range(i) if np.linalg.norm(p[i]-p[j])<d]
q=np.array([[x,y,z] for x in (-1,1) for y in (-1,1) for z in (-1,1)]+[k for x in (-1,1) for y in (-1,1) for k in ([0,x*u,y*ph],[x*u,y*ph,0],[x*ph,0,y*u])],float)/3**.5*.52
for i,j in hull_edges(q,.40):
    a,b=q[i],q[j];tube([a+(b-a)*.04,b+(a-b)*.04],.021,8,GOLD,(1,1,1));m=(a+b)/2;d=(b-a)/np.linalg.norm(b-a);tube([m-d*.05,m+d*.05],.029,8,HULL,(.25,.24,.23));o=m/np.linalg.norm(m);tube([m-d*.03+o*.026,m+d*.03+o*.026],.006,4,ROSE,(1,1,1))
for p in q: o=p/np.linalg.norm(p);tube([p-o*.030,p+o*.030],.036,8,GOLD,(1,1,1));tube([p+o*.028,p+o*.042],.018,8,LAMP,(1,1,1))
parts['Cage']=take()
o8=np.array([s*e for e in np.eye(3) for s in (1,-1)])*.33
for sx in (0,1):
    for sy in (2,3):
        for sz in (4,5):
            a,b,c=o8[sx],o8[sy],o8[sz];
            if np.dot(np.cross(b-a,c-a),a+b+c)<0: b,c=c,b
            g=[];n=6
            uv=np.array([[i/n,j/n] for i in range(n+1) for j in range(n+1)]);p=np.array([a*(1-i)+(b*(1-j)+c*j)*i for i,j in uv]);w=np.linalg.norm(p,axis=1);G.add(p*(.97+.03*np.sin(uv[:,:1]*9)),grid(n,n)[:,::1],uv*.6+rnd(0,1),(1,1,1),ROSE,True)
for i,j in hull_edges(o8,.5): tube([o8[i]*1.01,o8[j]*1.01],.010,6,GOLD,(1,1,1))
parts['Heart']=take()
if len(sys.argv)>3:
    for M in at: M[:3,3]*=1+float(sys.argv[3])                # the plates swung out by so much, for a picture
finish(parts,sys.argv[1],sys.argv[2],{"Plate":at})
