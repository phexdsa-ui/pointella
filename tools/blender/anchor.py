# The rift anchor of Rift Breach, after its design picture: python3 anchor.py <textures folder> <out.glb> [level 0-3, all parts without one]
# The plate's corners are at radius 1, the ground is z=0. Nodes: Side (eight), Claw (three), Base, Crystal (turns), and what the levels
# add: Ward (1, three shield masts), Turret (2), Mend (3, the mending ring) and Yard (3, a small crane).
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit; X,Y,Z=np.eye(3);N=8;T0=-TAU/16;parts={};DK=lambda a=.18,b=.42:np.array([1,.97,.93])*rnd(a,b);LV=int(sys.argv[3]) if len(sys.argv)>3 else 3
def tier(r0,z0,r1,z1,rows,tint=.34,rib=0,**how):
    P,w,L=side(N,0,r0,z0,r1,z1,T0);skin(P,-w,w,0,L,-.012,6,4,TECH);panels(P,-w*.985,w*.985,np.linspace(0,L,rows+1),tint=tint,**{'navy':.04,**how});return P,w,L
def sidepart():                                              # one eighth of the plate, looking along +x
    P,w,L=tier(1,0,.93,.07,1,h=(.008,.018));tier(.93,.07,.90,.085,1)
    P,w,L=tier(.90,.085,.56,.25,4,length=(.06,.2),h=(.003,.012))     # the slope, with a sunken works field
    slab(P,-w*.52,w*.52,L*.16,L*.74,-.01,.020,.006,4,3,HULL,DK());skin(P,-w*.44,w*.44,L*.23,L*.67,.0215,6,4,TECH);
    for i in range(9): v=L*(.26+.045*i);slab(P,-w*.40,w*.40*rnd(.3,1),v,v+.007,.015,.030,.002,4,1,HULL,DK(.3,.7))
    slab(P,-w*.44,w*.44,L*.685,L*.70,.018,.026,.001,4,1,GLASS)
    for s in (-1,1): slab(P,s*w*.48-.008,s*w*.48+.008,L*.17,L*.73,.0,.030,.003,1,3,HULL,DK(.4,.6))
    P2,w2,L2=tier(.56,.25,.54,.30,1);slab(P2,-w2*.8,w2*.8,.018,.026,0,.022,.002,6,1,LAMP)
    F=lambda u,v,h:np.stack([.54-v,u*(1-v/.54),.30+h],-1);w3=.54*math.tan(TAU/16)
    skin(F,-w3,w3,0,.30,-.008,6,4,TECH);panels(F,-w3*.97,w3*.97,np.linspace(0,.30,5),tint=.36,navy=.04,h=(.002,.012),length=(.05,.12))
    clutter(F,(-w3*.7,w3*.7),(.03,.16),16,(.01,.035),(.01,.035),.4)
    for i in range(3): p=[.50,rnd(-.15,.15),.305];mast(*p,rnd(.05,.12),.0025)
    a=TAU/16;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0])  # the rib down a corner, with a foot and a lamp
    q=[e*1.07+[0,0,.0],e*.95+[0,0,.10],e*.60+[0,0,.27],e*.52+[0,0,.335]]
    for u,v in zip(q[:-1],q[1:]):
        d=(v-u)/np.linalg.norm(v-u);n=np.cross(d,t);n=n if n[2]>0 else -n;W=frame(u,t,d,n);M=np.linalg.norm(v-u);slab(W,-.038,.038,-.01,M+.01,-.06,.035,.012,1,3,HULL,DK(.3,.45));slab(W,-.014,.014,.03,M-.03,.030,.043,.004,1,3,TECH)
    tube([e*.93+[0,0,.10],e*.93+[0,0,.26]],.007,6,c=(.3,.29,.28));tube([e*.93+[0,0,.255],e*.93+[0,0,.262]],.020,8,c=(.3,.29,.28));tube([e*.93+[0,0,.262],e*.93+[0,0,.292]],.013,8,LAMP,(1,1,1));tube([e*.93+[0,0,.292],e*.93+[0,0,.305]],.018,8,c=(.3,.29,.28),r1=.004)
sidepart();parts['Side']=take()
def base():                                                  # the socket in the middle
    lathe([(.29,.29),(.27,.33),(.20,.35),(.19,.42),(.135,.44),(.12,.50),(.0,.50)],TECH,64)
    for pts,r in (([(.285,.30),(.265,.335)],1),([(.262,.337),(.205,.352)],1),([(.200,.352),(.192,.415)],2),([(.188,.420),(.140,.437)],1),([(.136,.440),(.122,.495)],1)):
        cover(pts,r,h=(.004,.014),length=(.03,.10),navy=0)
    for i in range(16): a=i*TAU/16;e=np.array([math.cos(a),math.sin(a),0]);F=frame(e*.195+[0,0,.36],[-e[1],e[0],0],Z,e);slab(F,-.012,.012,.0,.05,-.01,.020,.003,mat=GLASS if i%2 else HULL,c=(1,1,1) if i%2 else DK())
    lathe([(.118,.503),(.02,.512),(.0,.512)],GLASS,40)
    G.c=[c*.42 for c in G.c]
base();parts['Base']=take()
def claw():                                                  # stands at +x, bends round the crystal's foot and points up
    q=np.array([[.36,.28],[.33,.36],[.24,.44],[.20,.55],[.235,.70],[.285,.86],[.30,1.02],[.285,1.20],[.25,1.40]]);t=np.linspace(0,1,9);s=np.linspace(0,1,34);x=np.interp(s,t,q[:,0]);z=np.interp(s,t,q[:,1])
    k=np.ones(5)/5;x=np.convolve(np.pad(x,2,'edge'),k,'valid');z=np.convolve(np.pad(z,2,'edge'),k,'valid');P=np.stack([x,np.zeros(34),z],1);wd=np.interp(s,[0,.2,.6,.85,1],[.075,.055,.052,.045,.004]);th=np.interp(s,[0,.2,.6,.85,1],[.06,.045,.055,.040,.004])
    for i in range(33):
        d=P[i+1]-P[i];M=np.linalg.norm(d);d/=M;n=np.cross(Y,d);n=n if n[0]>0 else -n;F=frame(P[i],Y,d,n);w=wd[i];h=th[i];c=DK(.26,.42);g=.0025
        slab(F,-w,w,g,M,-h*.5,h*.5,h*.25,1,1,HULL,c)
        if i%3!=2 and i<29: slab(F,-w*.6,w*.6,g,M-.001,h*.4,h*.5+.016,.006,1,1,HULL,DK(.35,.6))
        if 4<i<27: slab(F,-.007,.007,g,M,-h*.5-.006,-h*.4,.001,1,1,GLASS)
        if i%4==0 and i<28: [slab(F,s_*w-.008,s_*w+.008,g,M,-h*.3,h*.3,.003,1,1,TECH) for s_ in (-1,1)]
    for y,o in ((-.045,.03),(.0,.05),(.045,.03),(-.02,.06),(.03,.055)):      # hoses down its back
        i=np.arange(0,20,2);tube(np.stack([x[i]+.03+o+.02*np.sin(i*.7+y*50),np.full(len(i),y)*1.2,z[i]],1),.008,7,c=(.22,.21,.22))
    p=np.array([.285,0,.95]);tube([p,p-[.11,0,0]],.013,8,c=(.4,.39,.38));tube([p-[.105,0,0],p-[.125,0,0]],.026,10,c=(.5,.48,.46));tube([p-[.123,0,0],p-[.130,0,0]],.016,10,GLASS,(1,1,1))
claw();parts['Claw']=take()
def crystal():                                               # a long cut stone round a burning heart; its flats slightly uneven
    n=8;z=[.56,.80,.92,1.42,1.62,1.86];r=[.0,.125,.155,.145,.115,.0];off=R.uniform(-.08,.08,n);w=lambda i,j:(np.array([math.cos((j%n)*TAU/n+off[j%n]),math.sin((j%n)*TAU/n+off[j%n]),0])*r[i]*(1+.10*math.sin((j%n)*2.4))+[.012*math.sin(i),0,z[i]+(.03*math.sin((j%n)*1.9) if 0<i<5 else 0)])
    for i in range(5):
        for j in range(n):
            a,b,c,d=w(i,j),w(i,j+1),w(i+1,j+1),w(i+1,j);k=5;g=np.linspace(0,1,k+1);u,v=[q.ravel() for q in np.meshgrid(g,g,indexing='ij')];p=np.outer((1-u)*(1-v),a)+np.outer(u*(1-v),b)+np.outer(u*v,c)+np.outer((1-u)*v,d)
            f=grid(k,k)
            G.add(p,f,np.stack([u*.4+j*.13,v*.5+i*.3],1),np.ones(3)*rnd(.75,1),GLASS,False)
    q=[.0,.045,.062,.05,.03,.0];zz=[.74,.86,1.0,1.25,1.42,1.62]
    for i in range(5):
        for j in range(6):
            e=lambda i,j:np.array([math.cos(j*TAU/6),math.sin(j*TAU/6),0])*q[i]+[0,0,zz[i]];p=np.array([e(i,j),e(i,j+1),e(i+1,j+1),e(i+1,j)]);G.add(p,np.array([[0,1,2,3]]),np.array([[0,0],[.2,0],[.2,.3],[0,.3]])+rnd(0,1),(1,1,1),ROSE,False)
crystal();parts['Crystal']=take()
if LV>=1:                                                    # level 1: a mast that holds the shield dome
    F=lambda o:frame([.80,0,.12+o],X,Y,Z);slab(F(0),-.05,.05,-.05,.05,-.06,.05,.01,c=DK(.4,.5));lathe([(.035,.17),(.022,.34)],HULL,20,(.42,.41,.40));
    for z in (.20,.25,.30): lathe([(.045,z),(.045,z+.012),(.02,z+.016)],HULL,20,(.5,.49,.48))
    v=lamp([0,0,.36],.034,CORE);tube([[0,0,.33],[0,0,.362]],.040,14,c=(.45,.44,.43))
    for m in G.v[2:]: m[:,0]+=.80                            # all but its foot, which stands there already
    parts['Ward']=take()
if LV>=2:                                                    # level 2: a twin gun
    lathe([(.13,.30),(.13,.335),(.10,.345),(.10,.375),(.0,.375)],HULL,32,(.4,.39,.38));cover([(.128,.302),(.128,.332)],1,h=(.003,.008),length=(.03,.07),navy=0)
    F=frame([0,0,.375],X,Y,Z);slab(F,-.11,.085,-.085,.085,0,.075,.02,3,3,HULL,(.62,.60,.57));slab(F,-.08,.04,-.06,.06,.07,.10,.012,2,2,HULL,(.5,.48,.46));slab(F,.08,.088,-.02,.02,.03,.055,.002,mat=LAMP);slab(F,-.13,-.10,-.06,.06,.01,.06,.006,mat=TECH)
    for y in (-.045,.045): tube([[.06,y,.425],[.17,y,.44]],.021,12,c=(.5,.49,.47));tube([[.16,y,.439],[.36,y,.466]],.012,12,c=(.42,.41,.40));tube([[.34,y,.4635],[.385,y,.4695]],.018,12,c=(.35,.34,.33))
    clutter(lambda u,v,h:F(u,v,h+.098),(-.07,.03),(-.05,.05),8,(.01,.03),(.004,.02),.5);mast(-.09,.05,.45,.14)
    for m in G.v: m[:,0]+=.0
    parts['Turret']=take()
if LV>=3:                                                    # level 3: the mending ring on posts, and a small yard crane
    a=np.linspace(0,TAU,97)
    for i in range(48):
        x,y=i*TAU/48+.006,(i+1)*TAU/48-.006;b=np.linspace(x,y,4);tube(np.stack([np.cos(b)*.70,np.sin(b)*.70,np.full(4,.40)],1),.026 if i%4 else .034,8,HULL if i%4 else TECH,DK(.5,.8) if i%4 else (1,1,1))
    tube(np.stack([np.cos(a)*.672,np.sin(a)*.672,np.full(97,.405)],1),.008,6,CORE,(1,1,1))
    for i in range(8): b=i*TAU/8;e=np.array([math.cos(b),math.sin(b),0]);tube([e*.74+[0,0,.17],e*.71+[0,0,.385]],.012,8,c=(.4,.39,.38))
    parts['Mend']=take()
    crane(frame([0,0,.30],X,Y,Z),.62,(.40,.52,.47),1,1.3);parts['Yard']=take()
for d in parts.values(): d['c'][np.repeat(d['m'],4)==HULL]*=np.array([.27,.25,.26])      # dark iron
ro=lambda n,o=0:[(0,0,0,o+i*TAU/n) for i in range(n)]
finish(parts,sys.argv[1],sys.argv[2],{'Side':ro(8),'Claw':ro(3,.5),'Ward':ro(3,1.55),'Turret':[(.42,-.16,0,-.35)],'Yard':[(-.40,.14,0,2.8)]})
