# The pieces of a Wing's hall (docs/lms/wings.md): python3 hall.py <textures folder> <out folder> <piece> [...]
# hearts heart-forge -cage -binary -hole -crystal -clock -eye -maw -abyss, works work-*, trophies trophy-*. A heart is about 1 in radius, up is +z.
# What a Wing paints is a material of its own: hull (its metal), core (colour A), teal (colour B), lilac (glass in A), swirl (the disc in A). Parts that turn are nodes.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from smoothkit import *
from builds import pol,out,FL,torus,ball,RO,tline,bolts,bricks,freighter
WEAR[0]=1.5;TINT[0]=np.ones(3)
MG=lambda a=.34,b=.62:np.array([.97,.985,1.])*rnd(a,b)**.72;DG=lambda a=.10,b=.2:np.array([.95,.98,1.06])*rnd(a,b);GO=lambda a=.75,b=1.:np.ones(3)*rnd(a,b)
def moved(M,fn,*a,**k):                                      # draws fn, then puts what it drew where M (4x4) says
    n=len(G.v);fn(*a,**k);M=np.asarray(M)
    for i in range(n,len(G.v)): G.v[i]=G.v[i]@M[:3,:3].T+M[:3,3]
def two(r,a,z=0.): p=pol(r,a,z);e=pol(1,a);t=np.array([-e[1],e[0],0]);return [frame(p,e,t,Z),frame(p,e,-t,-Z)]   # both sides of a flat wheel: u outwards, v along it
UX=turn(Z,X);UY=turn(Z,Y)                                    # stands a wheel up: its axle along x, along y
def ring(r0,r1,t,mat=HULL,c=(1,1,1),seg=128,b=.012,k=2.): b=min(b,(r1-r0)*.3,t*.5);lathe([(r0,-t+b),(r0+b,-t),(r1-b,-t),(r1,-t+b),(r1,t-b),(r1-b,t),(r0+b,t),(r0,t-b),(r0,-t+b)],mat,seg,c,False,k)
def gear(r,n,t,w=.2,hub=.24,sp=5,mat=GOLD,c=None,tooth=None,holes=True,jewel=None):   # a wheel with teeth: rim, spokes, hub, a jewel in its middle
    c=GO() if c is None else c;h=tooth or TAU*r/n*.62;b=TAU*r/n*.56;ring(r*(1-w),r,t,mat,c,max(48,n*2),t*.25)
    for i in range(n):
        for F in two(r-.004,i*TAU/n): plate(F,np.array([[0,-b/2],[h*.55,-b*.42],[h,-b*.2],[h,b*.2],[h*.55,b*.42],[0,b/2]]),-.001,t*.82,b*.08,t*.12,mat,c,1.,m=1)
    if sp:
        ring(r*hub*.45,r*hub,t*1.25,mat,c,40,t*.25)
        for i in range(sp):
            for F in two(0,(i+.5)*TAU/sp): L0,L1=r*hub*.9,r*(1-w)+.006;W=r*.055;plate(F,np.array([[L0,-W*1.5],[L1,-W],[L1,W],[L0,W*1.5]]),-.001,t*.7,W*.2,t*.15,mat,c,1.,m=1)
        for F in two(0,0): rod(F,[(r*hub*.5,0),(r*hub*.5,t*1.7),(r*hub*.36,t*2.)],18,HULL,MG(.5,.7));rod(F,[(r*hub*.26,t*1.8),(r*hub*.22,t*2.3),(r*hub*.08,t*2.6)],12,jewel if jewel is not None else ROSE)
    if holes:
        for i in range(n//4):
            for F in two(r*(1-w*.5),(i+.5)*TAU/(n//4)): rod(F,[(r*w*.17,t*.9),(r*w*.17,t*1.12),(r*w*.10,t*1.2)],8,HULL,MG(.5,.8))
def spring(r0,r1,turns,w,h,mat=HULL,c=(.6,.63,.7)):             # a flat coiled spring
    n=int(turns*28);a=np.linspace(0,TAU*turns,n+1);r=np.linspace(r0,r1,n+1);p=np.stack([r*np.cos(a),r*np.sin(a),0*a],1);q=pol(1,0)*0;e=np.stack([np.cos(a),np.sin(a),0*a],1);V=np.stack([p+e*w/2-Z*h,p+e*w/2+Z*h,p-e*w/2+Z*h,p-e*w/2-Z*h,p+e*w/2-Z*h],1);sheet(V,p[:,None],mat,c)
def pearls(r,n,s,mat,z=0.,a0=0.): [ball(pol(r,a0+i*TAU/n,z),s,mat,GO() if mat==GOLD else (1,1,1),10,6) for i in range(n)]
def patch(o,r0,r1,b0,b1,a0,a1,mat,c,n=8,m=6,g=.0,ch=.010):         # a plate cut from a ball's shell: r0 to r1 deep
    b0,b1,a0,a1=b0+g,b1-g,a0+g/max(.2,math.cos((b0+b1)/2)),a1-g/max(.2,math.cos((b0+b1)/2));P=lambda u,v,h:np.asarray(o)+np.stack([(r0+h)*np.cos(v)*np.cos(u),(r0+h)*np.cos(v)*np.sin(u),(r0+h)*np.sin(v)],-1);slab(P,a0,a1,b0,b1,0,r1-r0,ch,n,m,mat,c,uvs=lambda u,v:np.stack([u,v],1)*r1*1.6)
# ---------- hearts ----------
def clock():                                                 # three great wheels round a clock's works, a burning heart in the middle
    P={};T={}
    def band(r,w,t,n,sty):
        ring(r-w,r,t,HULL,MG(.42,.55),192,.010);ring(r-w-.018,r-w+.004,t*1.25,GOLD,GO(),192,.005);ring(r-.004,r+.016,t*1.25,GOLD,GO(),192,.005)
        for i in range(n):
            for F in two(r+.014,i*TAU/n): b=TAU*r/n*.5;h=b*1.05;plate(F,np.array([[0,-b/2],[h*.6,-b*.40],[h,-b*.18],[h,b*.18],[h*.6,b*.40],[0,b/2]]),-.001,t*.9,b*.08,t*.14,GOLD,GO(.7,.95),1.,m=1)
        for i in range(60 if sty<2 else 48):
            N_=60 if sty<2 else 48;a=i*TAU/N_;big=i%5==0 if sty<2 else i%4==0
            for F in two(r-w,a):
                if big: plate(F,np.array([[w*.16,-.014],[w*.84,-.014],[w*.84,.014],[w*.16,.014]]),t*.95,t*1.0+.014,.004,.004,GOLD,GO(),1.,m=1);rod(F,[(.011,t),(.011,t+.020),(.006,t+.026)],10,TEAL if sty!=1 else CORE,(1,1,1),w*.5,0)
                else: slab(F,w*.55,w*.86,-.004,.004,t-.004,t+.007,.0015,1,1,GOLD,GO())
        for i in range(12):
            a=(i+.5)*TAU/12;F=out(r-w-.018,a,0);F=frame(pol(r-w-.018,a),[math.sin(a),-math.cos(a),0],Z,-pol(1,a));slab(F,-.07,.07,-t*.7,t*.7,-.004,.012,.004,3,1,HULL,MG(.3,.45));slab(F,-.045,.045,-t*.25,t*.25,.008,.018,.002,2,1,TEAL if sty%2 else CORE)
    band(1.0,.115,.040,72,0)
    for s in (0,math.pi): F=out(1.03,s,0);rod(F,[(.06,-.05),(.06,.05),(.045,.07),(.030,.075),(.030,.12),(.0,.13)],24,HULL,MG(.5,.65));rod(F,[(.066,.0),(.066,.02)],24,GOLD,GO())
    P['Wheel1']=take();T['Wheel1']=[at()]
    band(.80,.095,.034,60,1);P['Wheel2']=take();T['Wheel2']=[at(M=UX)]
    band(.625,.085,.028,48,2);P['Wheel3']=take();T['Wheel3']=[at(M=UY@turn(Z,unit([.5,0,1])))]
    # the works: two bridges, wheels of all sizes between them, a mainspring, a balance, columns
    for s in (-1,1):
        F=FL(0) if s>0 else frame([0,0,0],X,-Y,-Z);z=.150
        for a in np.arange(3)*TAU/3+(.3 if s>0 else .9):
            e=lambda u,v,a=a:np.stack([u*math.cos(a)-v*math.sin(a),u*math.sin(a)+v*math.cos(a)],-1);q=e(np.array([.15,.46,.50,.46,.15]),np.array([-.075,-.045,0,.045,.075]));q=np.concatenate([q[:2],q[2:3],q[3:]]);plate(F,q,z,z+.028,.018,.006,HULL,MG(.42,.6),1.,m=3);[rod(F,[(.017,z+.02),(.017,z+.040),(.010,z+.046)],12,GOLD,GO(),*e(np.array([u]),np.array([v]))[0]) for u,v in ((.45,0),(.30,.035),(.30,-.035))];tline(lambda u,v,h,a=a:F(*e(np.asarray(u,float),np.asarray(v,float)).T,h+z+.026),[(.19,.0),(.41,.0)],.004,.010,TEAL)
        rod(F,[(.17,z-.01),(.17,z+.032),(.155,z+.040),(.12,z+.040),(.11,z+.03)],40,GOLD,GO(),cap=False);rod(F,[(.105,z),(.105,z+.05),(.07,z+.075),(.03,z+.085)],24,CORE)
        for i in range(8): t=i*TAU/8;rod(F,[(.010,z+.036),(.010,z+.050),(.004,z+.055)],8,HULL,MG(.6,.8),.137*math.cos(t),.137*math.sin(t))
    for a in np.arange(6)*TAU/6+.3: tube([pol(.44,a,-.15),pol(.44,a,.15)],.013,10,GOLD,GO());[rod(FL(z),[(.022,-.01),(.022,.01)],12,GOLD,GO(),*pol(.44,a)[:2]) for z in (-.09,0,.09)]
    P['Bridge']=take();T['Bridge']=[at()]
    for i,(x,y,z,r,n,t,sp) in enumerate(((.0,.0,.03,.40,64,.016,6),(.30,.10,-.045,.17,28,.014,5),(-.20,.24,-.07,.19,30,.013,5),(-.12,-.30,-.03,.15,24,.014,4),(.17,-.27,.075,.16,26,.012,5),(-.31,-.02,.085,.13,20,.012,4),(.14,.32,.095,.12,18,.011,4))):
        gear(r,n,t,.17,.26,sp,GOLD if i%2==0 else HULL,GO() if i%2==0 else MG(.5,.7),jewel=ROSE if i%3 else TEAL);P[f'Gear{i}']=take();T[f'Gear{i}']=[at([x,y,z])]
    moved(at([0,0,-.02]),spring,.12,.30,5.5,.006,.022,HULL,(.45,.52,.7));gear(.24,8,.010,.10,.2,3,GOLD,holes=False);moved(at([0,0,.03]),spring,.03,.14,4,.0035,.008,HULL,(.4,.5,.8));P['Balance']=take();T['Balance']=[at([0,0,-.115])]
    ball([0,0,0],.150,CORE,(1,1,1),40,20,k=2.);P['Heart']=take();T['Heart']=[at()]
    return P,T
def forge():                                                 # a caged star: burning gaps between hammered plates, arcs of fire, a belt of crucibles
    P={};T={};ball([0,0,0],.80,CORE,(1,1,1),96,48,k=2.2);P['Star']=take();T['Star']=[at()]
    rows=[(-1.35,-1.05,7),(-1.05,-.70,11),(-.70,-.34,15),(.34,.70,15),(.70,1.05,11),(1.05,1.35,7)]
    for b0,b1,n in rows:
        o=rnd(0,1)
        for i in range(n):
            a,b=(i+o)*TAU/n,(i+1+o)*TAU/n;q=R.random();d=rnd(.0,.035)
            if q<.16: patch([0,0,0],.81,.85+d,b0,b0+(b1-b0)*.42,a,b,HULL,MG(.2,.4),6,3,.028);continue
            patch([0,0,0],.81,.875+d,b0,b1,a,b,HULL,MG(.22,.46),7,6,.026,.014)
            m=(a+b)/2;c=(b0+b1)/2;patch([0,0,0],.87+d,.900+d,b0+(b1-b0)*.24,b1-(b1-b0)*.24,a+(b-a)*.24,b-(b-a)*.24,HULL,MG(.3,.55),5,4,.01,.008)
            for u,v in ((.13,.15),(.87,.15),(.13,.85),(.87,.85)):
                A,B=a+(b-a)*u,b0+(b1-b0)*v;w=np.array([math.cos(B)*math.cos(A),math.cos(B)*math.sin(A),math.sin(B)]);rod(FR(w*(.868+d),w),[(.014,0),(.014,.012),(.008,.018)],8,GOLD,GO(.6,.9))
    for s in (-1,1):
        F=FL(0) if s>0 else frame([0,0,0],X,-Y,-Z);rod(F,[(.20,.78),(.23,.84),(.23,.90),(.18,.93),(.13,.93),(.11,.88)],40,HULL,MG(.35,.5),cap=False);rod(F,[(.11,.86),(.05,.90)],24,CORE);rod(F,[(.245,.85),(.245,.875)],40,GOLD,GO(),cap=False);[rod(F,[(.018,.90),(.018,.99),(.006,1.03)],8,GOLD,GO(),.18*math.cos(t),.18*math.sin(t)) for t in np.arange(8)*TAU/8]
    P['Shell']=take();T['Shell']=[at()]
    for z in (-.20,.20): ring(.86,.985,.022,HULL,MG(.35,.5),160,.008);n=0;G.v[-8:]=[v+Z*z for v in G.v[-8:]];ring(.975,1.0,.032,GOLD,GO(),160,.006);G.v[-8:]=[v+Z*z for v in G.v[-8:]]
    for i in range(12):
        a=i*TAU/12;F=out(.90,a,0)
        if i%2==0:                                           # a crucible, poured full
            moved(at(pol(.98,a,-.02)),rod,FL(-.13),[(.05,0),(.09,.03),(.115,.12),(.12,.20),(.128,.205),(.128,.23),(.105,.23),(.10,.20)],28,HULL,MG(.25,.38),cap=False);rod(FL(.055),[(.102,0),(.06,.012)],24,CORE,(1,1,1),*pol(.98,a)[:2]);[rod(FL(z),[(.122,-.006),(.127,0),(.122,.012)],28,GOLD,GO(),*pol(.98,a)[:2],cap=False) for z in (-.02,.02)];[tube([pol(.98,a,.0)+t*.12,pol(.98,a,.0)+t*.17],.02,10,GOLD,GO()) for t in (np.array([-math.sin(a),math.cos(a),0]),np.array([math.sin(a),-math.cos(a),0]))]
        else:                                                # a strut with a lit slot
            slab(F,-.075,.075,-.18,.18,-.02,.08,.02,2,3,HULL,MG(.3,.45));slab(F,-.05,.05,-.13,.13,.07,.10,.010,1,2,HULL,MG(.4,.6));slab(F,-.014,.014,-.10,.10,.09,.112,.003,1,2,TEAL);bolts(lambda u,v,h,F=F:F(u,v,h+.095),[(-.036,-.11),(.036,-.11),(-.036,.11),(.036,.11)],.008,.014)
    P['Belt']=take();T['Belt']=[at()]
    for i in range(9):                                       # fire that leaps from gap to gap
        a=rnd(0,TAU);b=rnd(-1.1,1.1)*(1 if i%2 else .8);w=np.array([math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b)]);t=unit(np.cross(w,unit(R.normal(size=3))));s=rnd(.16,.30);u=np.linspace(0,math.pi,20);tube(np.outer(np.sin(u)*s*.8,w)+np.outer(np.cos(u)*s,t)+w*.84,.013,7,CORE,(1,1,1));tube(np.outer(np.sin(u)*s*.55,w)+np.outer(np.cos(u)*s*.7,t)+w*.84,.007,6,TEAL,(1,1,1))
    P['Fire']=take();T['Fire']=[at()];return P,T
def cage():                                                  # a star behind bars: eight curved beams with lamps, two crowns, an equator of locks
    P={};T={};ball([0,0,0],.70,CORE,(1,1,1),80,40,k=2.);P['Star']=take();T['Star']=[at()]
    b=np.linspace(-1.30,1.30,25)
    for j in range(24):
        b0,b1=b[j],b[j+1];w=.085-.02*abs((b0+b1)/2);p=lambda r,x:np.array([r*math.cos(x),0,r*math.sin(x)]);o=p(1.0,b0);d=p(1.,b1)-o;L=np.linalg.norm(d);d/=L;n=unit(p(1,(b0+b1)/2));F=frame(o,Y,d,n);B=frame(o,-Y,d,-n)
        slab(F,-w,w,.003,L-.003,-.05,.030,.014,2,1,HULL,MG(.36,.56));slab(B,-w,w,.003,L-.003,-.05,.055,.014,2,1,HULL,MG(.2,.3));slab(F,-.018,.018,.0,L,.026,.040,.004,1,1,TECH if j%3 else GOLD)
        [slab(F,s*w*.68-.012,s*w*.68+.012,.012,L-.012,.024,.044,.004,1,1,GOLD,GO()) for s in (-1,1)]
        if j%3==1: slab(B,-.02,.02,.02,L-.02,.05,.062,.004,1,1,TEAL)
        if j%6==3: slab(F,-w*1.35,w*1.35,-.01,L*.9,-.04,.056,.018,2,1,HULL,MG(.42,.6));rod(lambda u,v,h,F=F,L=L:F(u,v+L*.45,h),[(.040,.05),(.040,.070),(.030,.075)],18,GOLD,GO());rod(lambda u,v,h,F=F,L=L:F(u,v+L*.45,h),[(.027,.070),(.020,.088),(.008,.095)],14,TEAL)
    P['Bar']=take();T['Bar']=[at(M=turn(X,pol(1,a))) for a in np.arange(8)*TAU/8]
    ring(.99,1.11,.050,HULL,MG(.4,.52),160,.014);ring(1.10,1.13,.066,GOLD,GO(),160,.008)
    for i in range(48):
        a=i*TAU/48
        for F in two(1.0,a): slab(F,.02,.09,-.045,.045,.045,.058,.005,1,1,HULL,MG(.34,.6)) if i%6 else (slab(F,-.02,.11,-.05,.05,.045,.080,.010,1,1,HULL,MG(.45,.6)),rod(F,[(.022,.078),(.022,.094),(.008,.10)],12,TEAL,(1,1,1),.045,0))
        F=out(1.13,a,0);slab(F,-.045,.045,-.022,.022,-.004,.012,.004,1,1,HULL,MG(.3,.45)) if i%6 else (slab(F,-.055,.055,-.055,.055,-.01,.045,.014,1,1,HULL,MG(.45,.6)),slab(F,-.03,.03,-.010,.010,.04,.052,.003,1,1,CORE))
    P['Belt']=take();T['Belt']=[at()]
    for s in (-1,1):
        F=FL(0) if s>0 else frame([0,0,0],X,-Y,-Z);rod(F,[(.34,.93),(.36,.96),(.36,1.02),(.30,1.06),(.20,1.08),(.18,1.14),(.12,1.17),(.10,1.26),(.05,1.30),(.02,1.42),(.002,1.52)],48,HULL,MG(.4,.55));[rod(F,[(r,h),(r+.012,h+.01),(r,h+.02)],48,GOLD,GO(),cap=False) for r,h in ((.36,.98),(.195,1.09),(.105,1.20))];rod(F,[(.34,.93),(.10,.92)],32,HULL,MG(.2,.3))
        for i in range(16): t=i*TAU/16;rod(F,[(.017,1.02),(.017,1.050),(.007,1.058)],8,TEAL if i%2 else GOLD,(1,1,1),.31*math.cos(t),.31*math.sin(t))
    P['Crowns']=take();T['Crowns']=[at()];return P,T
def binary():                                                # two stars on a bar: collars hold them, light winds from one to the other
    P={};T={};d=.92
    for x,r,m in ((-d,.50,CORE),(d,.36,ROSE)):
        ball([x,0,0],r,m,(1,1,1),64,32,k=2.)
        for a in (.0,TAU/4):                                 # a gimbal round each
            M=at([x,0,0],1,turn(Z,unit([.55 if x<0 else -.55,math.sin(a)*.9,math.cos(a)*.9])));moved(M,ring,r*1.16,r*1.32,.030,HULL,MG(.4,.55),96,.008);moved(M,ring,r*1.31,r*1.36,.042,GOLD,GO(),96,.006);moved(M,pearls,r*1.24,20,.012,TEAL if x<0 else CORE,.034);moved(M,pearls,r*1.24,20,.012,TEAL if x<0 else CORE,-.034)
            for i in range(20): [moved(M,slab,F,-.04,.04,-.03,.03,.025,.036,.004,1,1,HULL,MG(.35,.6)) for F in two(r*1.24,(i+.5)*TAU/20)]
        s=np.sign(-x);F=FR([x+s*r*.86,0,0],X*s);rod(F,[(r*.62,-.06),(r*.66,-.02),(r*.66,.05),(r*.46,.10),(r*.42,.20),(.15,.24)],40,HULL,MG(.4,.52));[rod(F,[(q,h),(q+.012,h+.010),(q,h+.022)],40,GOLD,GO(),cap=False) for q,h in ((r*.66,.0),(r*.44,.13))]
        for i in range(12): t=i*TAU/12;e=np.array([math.cos(t),math.sin(t)]);p,q=F(e[:1]*r*.60,e[1:]*r*.60,np.array([.02]))[0],F(e[:1]*r*.95,e[1:]*r*.95,np.array([-.20]))[0];tube([p,(p+q)/2+(q-p)@(q-p)*.2*X*s,q],.016,8,GOLD if i%2 else HULL,GO(.6,.9))
    for i in range(14):
        x=-.40+.86*i/14+.03;w=.86/14;F=FR([x,0,0],X);rod(F,[(.105,.002),(.115,.012),(.115,w-.012),(.105,w-.002)],8,HULL,MG(.34,.56),cap=False);rod(F,[(.095,-.01),(.095,w+.01)],8,TECH,cap=False)
        if i%3==1: rod(F,[(.12,w*.3),(.135,w*.35),(.135,w*.65),(.12,w*.7)],24,GOLD,GO(),cap=False)
        if i%2==0: [slab(out(0,0,0) if 0 else frame([x,.0,0]+.112*np.array([0,math.cos(t),math.sin(t)]),X,np.array([0,-math.sin(t),math.cos(t)]),np.array([0,math.cos(t),math.sin(t)])),.012,w-.012,-.014,.014,0,.012,.003,1,1,TEAL if i%4 else CORE) for t in np.arange(4)*TAU/4+TAU/8]
    P['Bar']=take();T['Bar']=[at()]
    u=np.linspace(0,1,90)
    for k in range(3): t=u*TAU*2.2+k*TAU/3;rr=.17+.16*np.sin(u*math.pi)**.6*0+.10*np.sin(u*math.pi);tube(np.stack([-.46+.98*u,rr*np.cos(t),rr*np.sin(t)],1),.013,7,CORE if k!=1 else ROSE,(1,1,1))
    P['Stream']=take();T['Stream']=[at()]
    ring(1.50,1.58,.026,HULL,MG(.4,.5),192,.008);ring(1.575,1.60,.036,GOLD,GO(),192,.005)
    for i in range(72):
        for F in two(1.54,i*TAU/72): slab(F,-.03,.03,-.055,.055,.02,.032,.004,1,1,HULL,MG(.35,.6)) if i%6 else (slab(F,-.045,.045,-.05,.05,.02,.046,.008,1,1,GOLD,GO()),rod(F,[(.02,.044),(.016,.058),(.006,.062)],12,TEAL))
    P['Hoop']=take();T['Hoop']=[at()];return P,T

def wrap(p,r,n=14,mat=HULL,c=(1,1,1),k=1.5,squash=1.):          # a soft skin round a line whose thickness is r at each point
    p=np.asarray(p,float);t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];a=np.cross(t,Z+.013);a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(t,a);w=np.linspace(0,TAU,n+1);r=np.broadcast_to(np.asarray(r,float),(len(p),));sheet(p[:,None]+r[:,None,None]*(np.cos(w)[None,:,None]*a[:,None]+squash*np.sin(w)[None,:,None]*b[:,None]),p[:,None],mat,c,k);return a,b
def on_ball(r,b,a): w=np.array([math.cos(b)*math.cos(a),math.cos(b)*math.sin(a),math.sin(b)]);return w*r,w
def hole():                                                  # nothing, held by a ring of pylons: the disc of falling light, thin bright rims
    P={};T={};ball([0,0,0],.36,PAINT,(.12,.12,.14),64,32);torus(.385,.011,CORE,n=128,m=10);P['Dark']=take();T['Dark']=[at()]
    u=np.linspace(0,TAU,129);rr=np.linspace(.43,1.22,20);v=np.array([[r*math.cos(a),r*math.sin(a),0] for a in u for r in rr]);uv=np.array([[.5+(r/1.22)*.5*math.cos(a),.5+(r/1.22)*.5*math.sin(a)] for a in u for r in rr])
    for s in (1,-1): w=v.copy();w[:,2]=s*np.tile(.012+.030*np.exp(-((rr-.55)/.16)**2),129);G.add(w,grid(128,19)[:,::-1] if s>0 else grid(128,19),uv,(1,1,1),SWIRL,True)
    for i in range(26):                                      # streaks that fall in
        a0=rnd(0,TAU);r0=rnd(.6,1.28);q=np.linspace(0,1,26);r=r0-(r0-.42)*q*rnd(.25,.7);a=a0+q*rnd(1.2,2.6);z=.03*np.sin(q*5+a0);p=np.stack([r*np.cos(a),r*np.sin(a),z+rnd(-.05,.05)*(1-q)],1);wrap(p,.0065*np.sin(np.clip(q*.96+.02,0,1)*math.pi)**.6+.0004,6,CORE if i%3 else ROSE)
    P['Disc']=take();T['Disc']=[at()]
    a=np.linspace(-math.pi*.5,math.pi*.5,9)
    ring(1.34,1.50,.055,HULL,MG(.28,.4),192,.016);[moved(at([0,0,z]),ring,1.325,1.345,.012,GOLD,GO(),192,.004) for z in (-.045,.045)];ring(1.495,1.525,.030,GOLD,GO(),192,.006)
    for i in range(72):
        for F in two(1.42,i*TAU/72): slab(F,-.055,.055,-.052,.052,.05,.064,.005,1,1,HULL,MG(.26,.5)) if i%6 else None
        F=frame(pol(1.34,i*TAU/72),[math.sin(i*TAU/72),-math.cos(i*TAU/72),0],Z,-pol(1,i*TAU/72));slab(F,-.045,.045,-.020,.020,0,.010,.003,1,1,ROSE if i%6==3 else HULL,MG(.3,.5))
    P['Ring']=take();T['Ring']=[at()]
    for s in (-1,1):                                         # a pylon: claws over the disc that point at the dark, their tips alight
        c=curve([(1.40,0,.05*s),(1.36,0,.22*s),(1.16,0,.36*s),(.90,0,.36*s),(.66,0,.24*s)],26);w=np.linspace(1,.12,26)
        for j in range(25):
            d_=c[j+1]-c[j];L=np.linalg.norm(d_);d_/=L;n=np.cross(Y,d_)*1.;n=n if n@(c[j]-np.array([.9,0,0]))>0 else -n;W=.062*w[j]
            for f in (1,-1): slab(frame(c[j],Y*f,d_,n*f),-W,W,.001,L-.001,-.002,W*.62,.006,1,1,HULL,MG(.3,.52))
            if j%4==1: slab(frame(c[j],Y,d_,n),-W*.4,W*.4,.004,L-.004,W*.55,W*.62+.012,.003,1,1,ROSE)
            if j%4==3: slab(frame(c[j],Y,d_,n),-W*1.15,W*1.15,.0,L,-W*.5,W*.62+.012,.005,1,1,GOLD,GO())
        rod(FR(c[-1],c[-1]-c[-2]),[(.013,-.01),(.016,.02),(.003,.09)],10,CORE)
    for f in two(1.42,0): slab(f,-.10,.10,-.085,.085,.03,.095,.022,2,2,HULL,MG(.36,.5));rod(f,[(.040,.09),(.040,.11),(.030,.118)],20,GOLD,GO());rod(f,[(.027,.112),(.02,.135),(.006,.142)],14,ROSE)
    P['Claw']=take();T['Claw']=RO(6);return P,T
def crystal():                                               # a tall cut stone round a second light, held above and below, splinters going round it
    P={};T={};n=6;off=R.uniform(-.05,.05,n)
    def stone(o,h,r,mat,n,off,k=1,mid=(.18,-.12)):
        z=[-h,mid[1]*h,mid[0]*h,h];q=[.0,r*.94,r,.0];e=lambda i,j:np.asarray(o)+np.array([math.cos((j%n)*TAU/n+off[j%n]),math.sin((j%n)*TAU/n+off[j%n]),0])*q[i]*(1+.08*math.sin(j%n*2.3))+Z*(z[i]+(.05*r*math.sin(j%n*1.7) if 0<i<3 else 0))
        for i in range(3):
            for j in range(n):
                a,b,c,d=e(i,j),e(i,j+1),e(i+1,j+1),e(i+1,j);g=np.linspace(0,1,k+1);u,v=[t.ravel() for t in np.meshgrid(g,g,indexing='ij')];p=np.outer((1-u)*(1-v),a)+np.outer(u*(1-v),b)+np.outer(u*v,c)+np.outer((1-u)*v,d);G.add(p,grid(k,k),np.stack([u*.4+j*.13,v*.5+i*.3],1),np.ones(3)*rnd(.75,1),mat,False)
        return e
    e=stone([0,0,0],1.42,.60,GLASS,n,off,5)
    for i in range(3):
        for j in range(n):
            a,b=e(i,j),e(i+1,j);tube([a+(b-a)*.02,b-(b-a)*.02],.010,6,CORE,(1,1,1))
            if 0<i: tube([e(i,j),e(i,j+1)],.008,6,CORE,(1,1,1))
    P['Stone']=take();T['Stone']=[at()];stone([0,0,0],.78,.20,ROSE,6,off*.5,1)
    for i in range(5): t=i*TAU/5;stone(pol(.17,t,rnd(-.35,.1)),rnd(.22,.4),.06,ROSE,5,off,1)
    P['Seed']=take();T['Seed']=[at()]
    for s in (1,-1):
        F=FL(0) if s>0 else frame([0,0,0],X,-Y,-Z);rod(F,[(.17,1.16),(.21,1.20),(.21,1.27),(.15,1.31),(.12,1.40),(.07,1.44),(.05,1.60),(.012,1.80)],40,HULL,MG(.36,.5));[rod(F,[(r,h),(r+.012,h+.008),(r,h+.018)],40,GOLD,GO(),cap=False) for r,h in ((.21,1.225),(.128,1.35),(.06,1.5))];[rod(F,[(.013,1.28),(.013,1.315),(.005,1.325)],8,TEAL,(1,1,1),.185*math.cos(t),.185*math.sin(t)) for t in np.arange(12)*TAU/12]
        for k in range(3):                                   # three long fingers that hold it
            a=k*TAU/3+(0 if s>0 else TAU/6);c=curve([[.18,0,1.22],[.40,0,1.10],[.62,0,.78],[.72,0,.44],[.66,0,.22]],22);c=np.stack([c[:,0]*math.cos(a),c[:,0]*math.sin(a),c[:,2]*s],1);r=.042*np.linspace(1,.12,22);wrap(c,r,10,HULL,MG(.36,.5));[wrap(c[j:j+2],r[j]*1.18,10,GOLD,GO()) for j in (3,8,13,17)];ball(c[-1],.018,TEAL,n=10,m=6)
    P['Holder']=take();T['Holder']=[at()]
    for i in range(14): t=i*TAU/14;r=.98+.08*math.sin(i*2.1);stone(pol(r,t,.10*math.sin(i*3.7)),.10+.06*abs(math.sin(i*1.9)),.035+.012*math.cos(i),CORE if i%3 else ROSE,5,off,1)
    ring(.955,1.0,.012,HULL,MG(.4,.5),160,.004);ring(1.0,1.012,.018,GOLD,GO(),160,.004);P['Orbit']=take();T['Orbit']=[at()];return P,T
def eye():                                                   # the watcher's eye, taken: it still looks round; a brass socket, nine small eyes on stalks. The front is +x
    P={};T={}
    def look(r,k=1.,n=48):
        b=np.linspace(0,1,14);A=np.linspace(0,TAU,n+1);f=lambda q0,q1,g:np.stack([np.outer(np.cos(q0+(q1-q0)*b)*g(b),np.ones(n+1)),np.outer(np.sin(q0+(q1-q0)*b)*g(b),np.cos(A)),np.outer(np.sin(q0+(q1-q0)*b)*g(b),np.sin(A))],-1)*r
        one=lambda b:1+0*b;sheet(f(.62,math.pi,one),[0,0,0],PAINT,np.array([1.16,1.06,1.0]));uv=np.stack([np.repeat(b[:,None],n+1,1)*.6,np.repeat(A[None]/TAU*3,14,0)],-1);sheet(f(.24,.62,lambda b:1.035-.03*b),[0,0,0],EMBER,(1,1,1),uv=uv);sheet(f(0,.25,lambda b:1.02+0*b),[0,0,0],PAINT,(.03,.02,.03))
        q=np.linspace(0,TAU,n+1);[tube(np.stack([np.full(n+1,math.cos(t)*r*g),math.sin(t)*r*g*np.cos(q),math.sin(t)*r*g*np.sin(q)],1),w*r,6,m,c) for t,g,w,m,c in ((.62,1.0,.028,PAINT,(.5,.2,.3)),(.25,1.03,.014,EMBER,(1,1,1)))]
    look(.86,n=80)
    for i in range(34):                                      # veins
        a=rnd(0,TAU);q=np.linspace(0,1,16);t=.68+q*rnd(.5,1.3);aa=a+np.cumsum(R.normal(0,.05,16));g=.865;p=np.stack([np.cos(t)*g,np.sin(t)*g*np.cos(aa),np.sin(t)*g*np.sin(aa)],1);wrap(p,.0085*(1-q*.85),5,PAINT,(.75,.18,.22))
    P['Ball']=take();T['Ball']=[at()]
    for s in (1,-1):                                         # lids of overlapping plates
        for j in range(4):
            for i in range(9):
                b0=.62+j*.20;b1=b0+.235;a0=-1.35+i*2.7/9;r=.90+.022*j;patch([0,0,0],r,r+.034,b0 if s>0 else -b1,b1 if s>0 else -b0,a0,a0+2.7/9,PAINT,np.array([.42,.18,.34])*rnd(.55,.95),5,4,.008,.012)
                if j==0: p,w=on_ball(r+.02,s*(b0+.02),a0+.15);F=FR(p,unit(w+np.array([.5,0,-.6*s])));rod(F,[(.024,-.02),(.018,.03),(.002,.13)],8,GOLD,GO())
    P['Lids']=take();T['Lids']=[at()]
    lathe_=[(.93,-.09),(1.05,-.07),(1.08,0),(1.05,.07),(.93,.09),(.91,0),(.93,-.09)];M=at([-.12,0,0],1,turn(Z,X));moved(M,lathe,lathe_,HULL,128,MG(.3,.45),True,1.5)
    for i in range(27):
        t=i*TAU/27
        for F in two(1.0,t): moved(M,slab,F,-.045,.045,-.07,.07,.075,.100,.008,1,1,HULL if i%3 else GOLD,MG(.35,.55));(moved(M,rod,F,[(.022,.095),(.020,.115),(.006,.125)],10,TEAL if i%2 else CORE) if i%3==0 else None)
    P['Socket']=take();T['Socket']=[at()]
    for i in range(9):
        a=i*TAU/9;e=np.array([0,math.cos(a),math.sin(a)]);t=np.array([0,-math.sin(a),math.cos(a)]);c=curve([-X*.12+e*1.04,-X*.30+e*1.28+t*.06,-X*.12+e*1.50+t*.16,X*.14+e*1.60+t*.12],26);wrap(c,.050*np.linspace(1,.55,26),12,PAINT,np.array([.62,.34,.66]));[wrap(c[j:j+2],.056-.0010*j,12,GOLD,GO()) for j in (2,9,16)];moved(at(c[-1]+X*.06,.115,turn(X,unit(X+e*.25))),look,1.,n=20)
    P['Stalks']=take();T['Stalks']=[at()];return P,T
def maw():                                                   # two jaws of shell plates, rows of teeth, a light in the throat
    P={};T={}
    def jaw():
        rows=[(.10,.42,16),(.42,.78,13),(.78,1.12,9),(1.12,1.45,5)]
        for j,(b0,b1,n) in enumerate(rows):
            for i in range(n):
                a0,a1=(i+.5*(j%2))*TAU/n,(i+1+.5*(j%2))*TAU/n;r=.96-.0*j;patch([0,0,0],r-.05+.018*j,r+.018*j+rnd(0,.02),b0-.05,b1,a0,a1,PAINT,np.array([.72,.20,.13])*rnd(.55,1.),7,6,.006,.020);p,w=on_ball(r+.018*j+.01,b0+(b1-b0)*.40,(a0+a1)/2);rod(FR(p,w),[(.052,-.01),(.044,.02),(.022,.06),(.002,.12 if j<3 else .2)],9,PAINT,np.array([.36,.13,.10]))
        sheet(np.array([[on_ball(.90,b,a)[0] for a in np.linspace(0,TAU,65)] for b in np.linspace(.10,1.5,14)]),np.array([[on_ball(1.5,b,a)[0] for a in np.linspace(0,TAU,65)] for b in np.linspace(.10,1.5,14)]),PAINT,(.45,.12,.12))
        torus(.90,.060,PAINT,(.75,.25,.22),n=96,m=14,z=.09)
        for k,(rr,m,L,w) in enumerate(((.905,26,.34,.052),(.80,20,.22,.040),(.70,16,.16,.032))):
            for i in range(m):
                a=(i+.5*(k%2))*TAU/m;e=pol(1,a);l=L*(1+.22*math.sin(i*2.7));c=curve([e*rr+Z*.12,e*(rr-.01)-Z*l*.35,e*(rr-.09)-Z*l],9);wrap(c,w*np.array([1.05,1,.93,.84,.72,.57,.4,.22,.02]),9,PAINT,np.array([1.2,1.12,.92])*rnd(.8,1.))
        for i in range(16): a=i*TAU/16;c=curve([on_ball(.93,.2,a)[0]*[1,1,.6],pol(.97,a,.02),pol(1.02,a,-.03)],6);ball(pol(.965,a,.075),.022,CORE if i%2 else TEAL,n=12,m=6)
    jaw();P['Jaw']=take();T['Jaw']=[at([0,0,.18],1,turn(Z,unit([-.16,0,1]))),at([0,0,-.18],1,turn(Z,unit([-.16,0,-1])))]
    ball([0,0,0],.34,CORE,(1,1,1),48,24,k=2.)
    for i in range(7): a=i*TAU/7;q=np.linspace(0,1,16);wrap(np.stack([(.30+.45*q)*np.cos(a+q*.5),(.30+.45*q)*np.sin(a+q*.5),.10*np.sin(q*6+i)],1),.030*(1-q*.8),8,CORE)
    P['Throat']=take();T['Throat']=[at()]
    for s in (-1,1):                                         # the hinge the Wing put on
        o=np.array([-.98,s*.42,0]);F=FR(o,Y*s,X);rod(F,[(.15,-.05),(.15,.05),(.12,.075),(.07,.075),(.07,.10),(.0,.10)],28,HULL,MG(.4,.52));rod(F,[(.155,-.01),(.165,0),(.155,.012)],28,GOLD,GO(),cap=False);rod(F,[(.04,.095),(.03,.12),(.01,.128)],14,TEAL)
        for q in (-1,1): tube([o,o+np.array([.18,0,.36*q])],.034,10,HULL,MG(.4,.55));tube([o+np.array([.09,0,.18*q]),o+np.array([.20,0,.40*q])],.046,12,GOLD,GO())
    P['Hinge']=take();T['Hinge']=[at()];return P,T
def abyss():                                                 # a black eye of water with a bright rim, eight arms that curl out of it
    P={};T={};ball([0,0,0],.52,PAINT,(.05,.03,.09),64,32);torus(.60,.024,CORE,n=128,m=12);torus(.54,.010,ROSE,n=128,m=8,z=.05);torus(.54,.010,ROSE,n=128,m=8,z=-.05)
    for i in range(20): p,w=on_ball(.522,rnd(-1.2,1.2),rnd(0,TAU));ball(p,.012+.012*rnd(0,1),ROSE if i%3 else CORE,n=8,m=5)
    P['Dark']=take();T['Dark']=[at()]
    n=64;q=np.linspace(0,1,n)
    def arm(z0,curl,L):
        a=curl*q**1.35;r=.50+L*q**.85;p=np.stack([r*np.cos(a),r*np.sin(a),z0*np.sin(q*4.2)+.10*q*np.sin(q*9)],1)
        t=np.linspace(0,1,30);e=p[-1];d=unit(p[-1]-p[-4]);s=unit(np.cross(Z,d));rad=.15*(1-t*.82);th=t*TAU*1.25;c=e+s*.15;w=c+np.stack([(-s*math.cos(h)+d*math.sin(h))*rr for h,rr in zip(th,rad)]);p=np.concatenate([p,w[1:]]);m=len(p);u=np.linspace(0,1,m);th_=.098*(1-u)**.75+.008;A,B=wrap(p,th_,16,PAINT,np.array([.30,.13,.60]),1.6)
        for i in range(2,m-8,2):                             # suckers below, small lights above
            for g in (-1,1): nn=unit(-Z*.86+A[i]*g*.5*(1 if A[i]@A[i]>0 else 1));F=FR(p[i]+nn*th_[i]*.95,nn);k=th_[i]*.30;rod(F,[(k,-.01),(k*1.1,k*.35),(k*.75,k*.45),(k*.5,k*.1)],10,PAINT,(.75,.50,.95),cap=True)
            if i%4==0: nn=unit(Z+.0*A[i]);ball(p[i]+nn*th_[i]*.96,th_[i]*.15,CORE if i%8 else ROSE,n=8,m=5)
        for f in np.linspace(.12,.55,3): i=int(f*m);wrap(p[i:i+3],th_[i]*1.10,16,GOLD,GO(),1.5)
    arm(.24,1.25,.95);P['Arm']=take();T['Arm']=RO(4);arm(-.30,1.7,.80);P['Arm2']=take();T['Arm2']=RO(4,0,0,TAU/8)
    ring(.66,.74,.030,HULL,MG(.3,.42),128,.010);ring(.735,.75,.040,GOLD,GO(),128,.004)
    for i in range(32):
        for F in two(.70,i*TAU/32): slab(F,-.026,.026,-.05,.05,.025,.040,.005,1,1,HULL,MG(.3,.5)) if i%4 else rod(F,[(.022,.02),(.022,.045),(.008,.06)],10,TEAL)
    P['Collar']=take();T['Collar']=[at()];return P,T

# ---------- works ----------
def plinth(r=.42,z=-.95,n=8):                                # the small foot a work or a trophy stands on
    F=FL(z);rod(F,[(r*.55,-.16),(r*.9,-.10),(r,-.04),(r,.02),(r*.92,.05),(r*.80,.06)],n*4,HULL,MG(.3,.42));rod(F,[(r*1.01,-.03),(r*1.03,-.01),(r*1.01,.01)],n*4,GOLD,GO(),cap=False)
    for i in range(n): t=(i+.5)*TAU/n;rod(F,[(r*.05,.04),(r*.045,.075),(r*.02,.085)],8,TEAL,(1,1,1),r*.86*math.cos(t),r*.86*math.sin(t))
def w_ringworld():                                           # a band of land round a small sun, walls at its rims, shades between them
    P={};T={};n=360;W=.17;x=np.linspace(-W,W,25);a=np.linspace(0,TAU,n+1);R_=np.random.default_rng(4)
    h=np.zeros((n+1,25))
    for _ in range(46): k,q,ph,am=R_.integers(2,22),R_.uniform(-14,14),R_.uniform(0,TAU),R_.uniform(.3,1);h+=am*np.sin(a[:,None]*k+x[None]*q+ph)/k**.5
    h=h/h.std();land=np.clip(h*.5,-.2,1.6);V=np.stack([(.965-.022*np.maximum(land,0))*np.cos(a)[:,None],(.965-.022*np.maximum(land,0))*np.sin(a)[:,None],np.broadcast_to(x,(n+1,25))],-1);C=np.where(land[...,None]<0,np.array([.03,.16,.34]),np.where(land[...,None]<.12,np.array([.62,.52,.30]),np.where(land[...,None]<.85,np.array([.08,.30,.08])*(1.3-.5*land[...,None]),np.array([.75,.76,.78]))));m0=len(G.v);sheet(V,V*[1.2,1.2,1],PAINT,C.reshape(-1,3),2.)
    lathe([(1.03,-W-.015),(1.03,W+.015)],TECH,180,k=2.);cover([(1.032,-W),(1.032,W)],3,h=(.004,.018),length=(.08,.2),navy=0,step=.05);G.c=[c*np.array([.8,.82,.86]) if False else c for c in G.c]
    for s in (-1,1):
        z=s*(W+.012);moved(at([0,0,z]),ring,.905,1.045,.016,HULL,MG(.36,.5),240,.005);moved(at([0,0,z]),ring,.898,.908,.020,GOLD,GO(),240,.003)
        for i in range(60): t=i*TAU/60;[slab(F,-.055,.05,-.032,.032,.010,.026,.004,1,1,HULL,MG(.3,.5)) if i%5 else rod(F,[(.020,.01),(.020,.034),(.007,.046)],10,TEAL) for F in [two(.975,t,z)[0 if s>0 else 1]]]
    for i in range(12): t=(i+.5)*TAU/12;F=out(1.045,t,0);slab(F,-.06,.06,-.10,.10,-.01,.05,.014,2,2,HULL,MG(.36,.5));slab(F,-.018,.018,-.07,.07,.04,.056,.004,1,1,CORE);[rod(lambda u,v,k,F=F:F(u,v,k+.045),[(.012,0),(.012,.015),(.006,.02)],8,GOLD,GO(),x_,y_) for x_ in (-.042,.042) for y_ in (-.08,.08)]
    P['Band']=take();T['Band']=[at()];ball([0,0,0],.15,CORE,(1,1,1),32,16,k=3.);P['Sun']=take();T['Sun']=[at()]
    for i in range(8): t=i*TAU/8;F=frame(pol(.46,t),[-math.sin(t),math.cos(t),0],Z,-pol(1,t));slab(F,-.10,.10,-.13,.13,0,.010,.004,2,2,TECH);B=frame(pol(.46,t),[math.sin(t),-math.cos(t),0],Z,pol(1,t));slab(B,-.10,.10,-.13,.13,0,.010,.004,2,2,HULL,DG(.12,.2));a_=np.linspace(t+.24,t+TAU/8-.24,8);tube([pol(.46,q) for q in a_],.005,6,GOLD,GO())
    P['Shades']=take();T['Shades']=[at()];return P,T
def w_swarm():                                               # a sun and the cloud of mirrors that drink it
    P={};T={};ball([0,0,0],.34,CORE,(1,1,1),48,24,k=2.4);P['Sun']=take();T['Sun']=[at()]
    F=FL(0);h=ngon(6,.105,0);plate(F,h,0,.012,.01,.004,HULL,MG(.4,.55),1.,hole=.012,deep=.004,m=1);plate(F,ngon(6,.095,0),-.002,.006,.01,.002,GOLD,GO(),1.,m=1);B=frame([0,0,0],X,-Y,-Z);plate(B,h,0,.016,.01,.005,TECH,(1,1,1),2.,m=1);[slab(B,-.09,.09,q-.002,q+.002,.012,.021,.001,1,1,HULL,MG(.4,.6)) for q in (-.05,0,.05)]
    rod(B,[(.022,.01),(.022,.05),(.014,.06)],12,HULL,MG(.4,.6));rod(B,[(.010,.055),(.008,.07),(.003,.075)],10,TEAL);P['Mirror']=take();L=[]
    n=150
    for i in range(n):
        z=1-2*(i+.5)/n;q=math.sqrt(1-z*z);a=i*2.39996;w=np.array([q*math.cos(a),q*math.sin(a),z])
        if R.random()<.12: continue
        L.append(at(w*rnd(.84,1.0),rnd(.75,1.15),turn(Z,unit(-w+R.normal(0,.08,3)),rnd(0,1))))
    T['Mirror']=L
    for k,(tilt,r) in enumerate((((0,.3,1),.60),((.7,-.2,1),.68),((-.5,.8,.6),.76))): M=at([0,0,0],1,turn(Z,unit(tilt)));moved(M,ring,r-.012,r+.012,.008,GOLD if k!=1 else HULL,GO() if k!=1 else MG(.5,.6),144,.003);moved(M,pearls,r,16,.014,TEAL if k%2 else CORE,.012)
    P['Orbits']=take();T['Orbits']=[at()];return P,T
def truss(a,b,w,n,c=None,mat=HULL,r=.010):                      # a square lattice beam from a to b
    a,b=np.asarray(a,float),np.asarray(b,float);d=unit(b-a);x=unit(np.cross(d,Z if abs(d[2])<.9 else X));y=np.cross(d,x);c=MG(.42,.6)+2 if c is None else c;q=[x*i*w+y*j*w for i,j in ((1,1),(1,-1),(-1,-1),(-1,1))]
    for e in q: tube([a+e,b+e],r,6,mat,c)
    for k in range(n):
        u,v=a+(b-a)*k/n,a+(b-a)*(k+1)/n
        for j in range(4): tube([u+q[j],v+q[(j+1)%4]],r*.55,5,mat,c);tube([v+q[j],v+q[(j+1)%4]],r*.6,5,mat,c)
def w_yard():                                                # an arch over a hull half plated, four cranes at it, sparks where they weld
    P={};T={};n=22;c=np.array([pol(1,t)*[1,0,0]+Z*math.sin(t)*1.0 for t in np.linspace(0,math.pi,n+1)])
    for y in (-.36,.36):
        for i in range(n):
            a,b=c[i]*.95+Y*y-Z*.35,c[i+1]*.95+Y*y-Z*.35;d=b-a;L=np.linalg.norm(d);d/=L;o=unit(c[i]+c[i+1]);[slab(frame(a,Y*s,d,np.cross(Y*s,d)),-.055,.055,.002,L-.002,-.004,.040,.010,1,1,HULL,MG(.34,.55)) for s in (1,-1)]
            if i%3==1: slab(frame(a,Y,d,np.cross(Y,d)),-.018,.018,.02,L-.02,.036,.05,.003,1,1,TEAL)
            if i%4==2: slab(frame(a+Y*.057*np.sign(y),d,np.cross(Y*np.sign(y),d),Y*np.sign(y)),0,L,-.05,.05,-.01,.03,.008,1,1,GOLD,GO())
    for i in range(2,n,3): truss(c[i]*.95-Y*.33-Z*.35,c[i]*.95+Y*.33-Z*.35,.026,6,r=.007)
    for x in (-.95,.95): slab(FL(-.35),x-.12,x+.12,-.50,.50,-.14,.03,.03,2,4,HULL,MG(.3,.42));[slab(frame([x,q,-.32],X,Y,Z),-.09,.09,-.05,.05,0,.05,.01,1,1,HULL,MG(.36,.56)) for q in (-.22,0,.22)];slab(frame([x+.12*np.sign(x),0,-.40],Y*np.sign(x),Z,X*np.sign(x)),-.42,.42,-.012,.012,0,.012,.003,4,1,CORE)
    truss([-.85,0,-.44],[.85,0,-.44],.05,18);P['Arch']=take();T['Arch']=[at()]
    xs=np.linspace(-.66,.66,15);prof_=lambda x:(.24*(1-abs((x+.1)/.86)**2.6)+.02,.17*(1-abs((x+.1)/.86)**2.2)+.02)   # the hull: ribs, plates on one half
    for x in xs:
        w,h=prof_(x);t=np.linspace(0,TAU,21);tube(np.stack([np.full(21,x),w*np.cos(t),-.08+h*np.sin(t)],1),.011,6,HULL,MG(.42,.6))
    for i in range(14):
        for j in range(12):
            t0,t1=j*TAU/12,(j+1)*TAU/12
            if R.random()>(1.15-1.1*(i/13)-(.25 if j<6 else 0)*(i/13)): continue
            q=lambda x,t:np.array([x,prof_(x)[0]*1.07*math.cos(t),-.08+prof_(x)[1]*1.07*math.sin(t)]);A,B,C_,D=q(xs[i],t0),q(xs[i+1],t0),q(xs[i+1],t1),q(xs[i],t1);u=unit(B-A);nn=unit(np.cross(B-A,D-A));m=(A+B+C_+D)/4;nn=nn if nn@(m-[m[0],0,-.08])>0 else -nn;v=np.cross(nn,u);slab(frame(m,u,v,nn),-np.linalg.norm(B-A)/2+.003,np.linalg.norm(B-A)/2-.003,-np.linalg.norm(D-A)/2+.003,np.linalg.norm(D-A)/2-.003,-.006,.010,.004,1,1,HULL if R.random()>.08 else GOLD,MG(.36,.66))
    for s in (-1,1): rod(FR([-.74,s*.10,-.08],-X),[(.05,-.10),(.075,0),(.085,.09),(.07,.10),(.045,.05)],20,HULL,MG(.3,.4));rod(FR([-.79,s*.10,-.08],-X),[(.05,0),(.02,.01)],16,CORE)
    P['Hull']=take();T['Hull']=[at()]
    for i,(x,y,z,a) in enumerate(((-.42,-.36,.42,1.4),(.36,-.36,.46,1.9),(-.10,.36,.60,-1.5),(.62,.36,.26,-2.0))): F=frame([x,y*.8,z],pol(1,a),pol(1,a+TAU/4),Z);crane(F,.62,(.95,.62,.12),.8,.5);tube([[x,y*.8,z],[x,y,z-.0]],.02,6,HULL,MG(.4,.6))
    for i in range(9): x=rnd(.05,.62);t=rnd(.2,2.9);w,h=prof_(x);p=np.array([x,w*1.12*math.cos(t),-.08+h*1.12*math.sin(t)]);ball(p,.018,CORE,n=8,m=5);[tube([p,p+unit(R.normal(size=3))*rnd(.03,.08)],.003,4,ROSE,(1,1,1)) for _ in range(4)]
    P['Cranes']=take();T['Cranes']=[at()];return P,T
def w_dish():                                                # the great ear: a panelled bowl on a fork, its horn held by four arms
    P={};T={};f=lambda r:r*r*.52
    for j,(r0,r1) in enumerate(((.10,.30),(.30,.50),(.50,.70),(.70,.86),(.86,1.0))):
        n=[8,16,24,32,40][j]
        for i in range(n):
            a0,a1=i*TAU/n,(i+1)*TAU/n;q=lambda u,v,h,s=1:np.stack([(u)*np.cos(v),(u)*np.sin(v),f(u)+h],-1);slab(q,r0+.003,r1-.003,a0+.004/r1,a1-.004/r1,.0,.010+rnd(0,.004),.003,2,3,HULL,MG(.6,.85));slab(lambda u,v,h:q(u,-v,-h),r0+.003,r1-.003,-a1+.004/r1,-a0-.004/r1,.0,.012,.003,2,3,TECH if (i+j)%7==0 else HULL,MG(.26,.4))
    for i in range(16): t=i*TAU/16;r=np.linspace(.12,1.0,12);tube(np.stack([r*np.cos(t),r*np.sin(t),f(r)-.028],1),.012,6,HULL,MG(.4,.6))
    for r in (.4,.7): torus(r,.012,HULL,MG(.4,.5),n=96,m=8,z=f(r)-.034)
    torus(1.005,.020,GOLD,GO(),n=128,m=10,z=f(1.));pearls(1.005,24,.015,TEAL,f(1.)+.018)
    for t in np.arange(4)*TAU/4+TAU/8: tube([pol(.62,t,f(.62)),pol(.06,t,.86)],.012,8,HULL,MG(.42,.6)); tube([pol(.40,t,f(.40)+.0),pol(.33,t,.52)],.007,6,GOLD,GO())
    rod(FL(.78),[(.05,-.05),(.09,0),(.09,.10),(.06,.13),(.03,.16),(.008,.26)],24,HULL,MG(.4,.52));rod(FL(.78),[(.094,.03),(.100,.045),(.094,.06)],24,GOLD,GO(),cap=False);rod(frame([0,0,.73],X,-Y,-Z),[(.048,-.01),(.03,.03),(.005,.05)],16,CORE);rod(FL(.02),[(.11,-.03),(.11,.03),(.06,.05),(.03,.16)],24,GOLD,GO());rod(FL(.17),[(.028,0),(.02,.03),(.005,.04)],12,CORE)
    rod(frame([0,0,-.02],X,-Y,-Z),[(.20,-.03),(.22,.04),(.18,.12),(.10,.15)],28,HULL,MG(.32,.44));P['Bowl']=take();T['Bowl']=[at([0,0,-.16],.92,turn(Z,unit([.55,0,1])))]
    for s in (-1,1): plate(frame([0,s*.24,-.28],X*s,Z,-Y*s)if s<0 else frame([0,s*.24,-.28],-X,Z,Y),np.array([[-.16,-.44],[.16,-.44],[.09,.16],[-.09,.16]]),0,.05,.04,.012,HULL,MG(.34,.46),1.);plate(frame([0,s*.24,-.28],-X*s,Z,Y*s)if s<0 else frame([0,s*.24,-.28],X,Z,-Y),np.array([[-.16,-.44],[.16,-.44],[.09,.16],[-.09,.16]]),0,.05,.04,.012,HULL,MG(.34,.46),1.);rod(FR([0,s*.29,-.20],Y*s),[(.085,-.02),(.085,.03),(.06,.045)],24,GOLD,GO());rod(FR([0,s*.33,-.20],Y*s),[(.04,0),(.02,.025)],12,TEAL)
    rod(FL(-.72),[(.34,-.04),(.34,.02),(.28,.05)],36,HULL,MG(.36,.5));plinth(.46,-.80);P['Fork']=take();T['Fork']=[at()];return P,T
def w_spire():                                               # a tower that thins to a needle, collars of light, a lamp that sweeps
    P={};T={};o=TAU/8
    for (r0,z0,r1,z1,rows) in ((.36,-1.0,.30,-.55,4),(.27,-.55,.20,.05,5),(.17,.05,.125,.55,5)):
        block(4,r0,z0,r1,z1,rows,o,length=(.05,.14),navy=0,h=(.003,.014),rib=.018);rod(FL(z1),[(r1*1.05,-.03),(r1*1.22,0),(r1*1.22,.03),(r1*.9,.05)],4,HULL,MG(.45,.6)) if 0 else None
        for k in range(4):
            S_,w,L=side(4,k,r0,z0,r1,z1,o);slab(S_,-w*.16,w*.16,L*.06,L*.94,.004,.026,.006,1,6,HULL,MG(.42,.6));slab(S_,-w*.055,w*.055,L*.09,L*.91,.022,.034,.002,1,6,TEAL)
            for s in (-1,1):
                for v in np.arange(.08,.92,.07): slab(S_,s*w*.52-w*.16,s*w*.52+w*.16,L*v,L*(v+.022),.012,.024,.002,1,1,LAMP if R.random()<.55 else TECH)
        moved(at([0,0,z1]),ring,r1*.55,r1*1.12,.030,HULL,MG(.42,.55),48,.010);moved(at([0,0,z1]),ring,r1*1.10,r1*1.18,.018,GOLD,GO(),48,.005);[lamp(pol(r1*1.0,t,z1+.032),.012,CORE) for t in np.arange(8)*TAU/8]
    for k in range(4):                                       # flying buttresses
        t=k*TAU/4;c=curve([pol(.62,t,-1.0),pol(.52,t,-.62),pol(.34,t,-.38),pol(.22,t,-.30)],16);wrap(c,.045*np.linspace(1,.6,16),6,HULL,MG(.4,.55));rod(FL(-1.0),[(.09,-.03),(.09,.03),(.06,.05)],16,HULL,MG(.36,.5),*pol(.62,t)[:2]);rod(FL(-.96),[(.05,0),(.045,.10),(.003,.30)],10,GOLD,GO(),*pol(.62,t)[:2])
    rod(FL(.55),[(.10,0),(.12,.03),(.12,.06),(.07,.09),(.05,.20),(.075,.23),(.075,.26),(.045,.28)],28,HULL,MG(.42,.55));[rod(FL(z),[(r,-.006),(r*1.06,0),(r,.006)],28,GOLD,GO(),cap=False) for r,z in ((.122,.595),(.077,.795))];rod(FL(1.02),[(.05,-.02),(.03,.06),(.012,.26),(.002,.52)],14,HULL,MG(.5,.65));[tube([pol(.06,t,.82),pol(.085,t,.91),pol(.05,t,1.0)],.007,6,GOLD,GO()) for t in np.arange(6)*TAU/6]
    rod(FL(-1.06),[(.70,-.05),(.72,0),(.72,.04),(.66,.06)],48,HULL,MG(.32,.44));P['Tower']=take();T['Tower']=[at()];ball([0,0,.91],.070,ROSE,(1,1,1),24,12);moved(at([0,0,.91]),ring,.105,.125,.010,GOLD,GO(),48,.003);P['Lamp']=take();T['Lamp']=[at()];return P,T
def tree(p,w,s,c,kind=0):
    p=np.asarray(p,float);F=FR(p,w);rod(F,[(.09*s,-.05*s),(.06*s,.4*s)],6,PAINT,(.20,.11,.05))
    if kind: [rod(lambda u,v,h,k=k:F(u,v,h+k*.32*s),[(.34*s*(1-k*.22),.25*s),(.03*s,.80*s)],7,PAINT,np.array(c)*rnd(.8,1.2)) for k in range(3)]
    else: [ball(F(np.array([rnd(-.16,.16)*s]),np.array([rnd(-.16,.16)*s]),np.array([(.55+k*.22)*s]))[0],rnd(.24,.36)*s,PAINT,np.array(c)*rnd(.75,1.25),7,5) for k in range(3)]
def w_garden():                                              # a green island under glass, a waterfall, a small temple, roots of works below
    P={};T={};n=64;q=np.linspace(0,1,18);a=np.linspace(0,TAU,n+1);hz=lambda x,y:.09*np.exp(-((x+.25)**2+(y-.18)**2)/.06)+.05*np.exp(-((x-.3)**2+(y+.3)**2)/.05)+.018*np.sin(x*9+1)*np.sin(y*8);x,y=q[:,None]*.78*np.cos(a),q[:,None]*.78*np.sin(a);lake=np.hypot(x-.12,y-.22)<.20;z=np.where(lake,-.012,hz(x,y));V=np.stack([x,y,z],-1);C=np.where(lake[...,None],np.array([.03,.22,.34]),np.array([.09,.30,.07])*(1+.35*np.sin(x*17+y*11))[...,None]);sheet(V,V-Z,PAINT,C.reshape(-1,3),3.)
    for i in range(78):
        t,r=rnd(0,TAU),.75*rnd(.05,1)**.5;x,y=r*math.cos(t),r*math.sin(t)
        if math.hypot(x-.12,y-.22)<.24 or math.hypot(x+.02,y+.18)<.14: continue
        tree([x,y,float(hz(x,y))],Z,rnd(.09,.17),[(.06,.26,.05),(.10,.34,.08),(.30,.36,.06),(.55,.20,.30)][min(3,int(R.random()*3.35))],R.random()<.4)
    F=FL(.01);[rod(lambda u,v,h:F(np.asarray(u)-.02,np.asarray(v)-.18,h),[(.125-.012*k,.014*k),(.125-.012*k,.014*k+.014)],24,PAINT,(.75,.74,.70)) for k in range(3)];[rod(F,[(.012,.05),(.010,.16)],8,PAINT,(.85,.84,.80),-.02+.075*math.cos(t),-.18+.075*math.sin(t)) for t in np.arange(8)*TAU/8];rod(F,[(.10,.16),(.10,.175),(.06,.215),(.01,.25)],24,GOLD,GO(),-.02,-.18);rod(F,[(.02,.05),(.02,.10),(.005,.12)],10,CORE,(1,1,1),-.02,-.18)
    P['Garden']=take();T['Garden']=[at()]
    ring(.76,.92,.045,HULL,MG(.38,.5),144,.012);ring(.915,.94,.026,GOLD,GO(),144,.005)
    for i in range(36): t=i*TAU/36;[slab(f,-.05,.05,-.05,.05,.04,.056,.005,1,1,HULL,MG(.34,.56)) if i%4 else rod(f,[(.024,.04),(.024,.062),(.008,.074)],12,TEAL) for f in two(.84,t)]
    lathe([(.0,-.62),(.05,-.60),(.10,-.46),(.24,-.38),(.30,-.26),(.52,-.18),(.62,-.09),(.80,-.04)],TECH,72,k=1.6);cover([(.245,-.38),(.305,-.262)],1,h=(.006,.02),length=(.08,.16),navy=0);cover([(.33,-.255),(.525,-.18)],2,h=(.006,.02),length=(.08,.18),navy=0);cover([(.55,-.155),(.63,-.09),(.78,-.045)],2,h=(.006,.02),length=(.1,.2),navy=0);rod(frame([0,0,-.56],X,-Y,-Z),[(.045,0),(.03,.08),(.004,.22)],12,CORE)
    P['Base']=take();T['Base']=[at()]
    b=np.linspace(0,math.pi/2,14);sheet(np.array([[np.array([.77*math.cos(j)*math.cos(i),.77*math.cos(j)*math.sin(i),.03+.66*math.sin(j)]) for i in a] for j in b]),[0,0,0],GLASS)
    P['Glass']=take();T['Glass']=[at()]
    for i in range(8): t=i*TAU/8;j=np.linspace(0,math.pi/2*.93,18);tube(np.stack([.775*np.cos(j)*np.cos(t),.775*np.cos(j)*np.sin(t),.03+.665*np.sin(j)],1),.010,6,GOLD,GO())
    for j in (.5,1.0): torus(.775*math.cos(j),.007,GOLD,GO(),n=96,m=6,z=.03+.665*math.sin(j))
    rod(FL(.67),[(.11,-.02),(.12,.02),(.07,.05),(.03,.07),(.006,.20)],24,HULL,MG(.42,.55));P['Ribs']=take();T['Ribs']=[at()];return P,T
def w_statue():                                              # the monument: a ringed world in brass on a column, the Wing's ship rising over it
    P={};T={};ball([0,0,.10],.50,HULL,MG(.5,.5),64,32,k=1.4);m=at([0,0,.10])
    for i in range(26):                                      # lands on it, raised
        w=unit(R.normal(size=3));F=FR(w*.497+Z*.10,w);p=ngon(8,1);p=p*(np.array([rnd(.05,.15) for _ in range(8)])[:,None]);plate(F,p,-.03,.016,.01,.006,GOLD,GO(.7,1.),1.,m=1)
    for j in (-.9,-.45,0,.45,.9): moved(m,torus,.503*math.cos(j),.005,HULL,MG(.3,.4),n=96,m=6,z=.503*math.sin(j))
    P['World']=take();T['World']=[at()];M=at([0,0,.10],1,turn(Z,unit([.30,.12,1])))
    moved(M,ring,.70,.86,.012,HULL,MG(.42,.55),160,.004);moved(M,ring,.855,.875,.020,GOLD,GO(),160,.004);moved(M,ring,.615,.665,.007,CORE,(1,1,1),160,.002);[moved(M,slab,F,-.05,.05,-.025,.025,.008,.020,.003,1,1,HULL if i%3 else TEAL,MG(.4,.66)) for i in range(48) for F in two(.78,i*TAU/48)];P['Rings']=take();T['Rings']=[at()]
    q=np.linspace(0,1,20);t=q*2.6-2.2;c=np.stack([(.62-.10*q)*np.cos(t),(.62-.10*q)*np.sin(t),.10+.72*q**1.2],1);wrap(c,.020*np.linspace(.2,1,20),8,TEAL);d=unit(c[-1]-c[-3]);F=frame(c[-1]+d*.10,d,unit(np.cross(Z,d)),np.cross(d,unit(np.cross(Z,d))));freighter(F,.26,lambda a=1:GO(.7,.95))
    P['Ship']=take();T['Ship']=[at()]
    rod(FL(-1.0),[(.24,.10),(.17,.20),(.12,.42),(.12,.52),(.20,.62),(.24,.64),(.24,.67),(.10,.69)],32,HULL,MG(.42,.55));[slab(out(.145,t,-.72),-.016,.016,-.12,.12,-.03,.022,.005,1,3,GOLD,GO()) for t in np.arange(12)*TAU/12];rod(FL(-1.0),[(.245,.645),(.255,.655),(.245,.665)],32,GOLD,GO(),cap=False);plinth(.50,-.94,12);block(8,.40,-.90,.27,-.88,1,TAU/16,length=(.06,.12),navy=0,h=(.003,.01),rib=0);P['Column']=take();T['Column']=[at()];return P,T
def w_arch():                                                # a pointed gate of eight keystones, thin light standing in it
    P={};T={};n=16
    for i in range(n):
        a=(i+.5)*TAU/n;F=out(.80,a,0);k=TAU*.80/n/2;big=i%4==3
        for s in (1,-1):                                     # both faces and the back
            f=(lambda u,v,h,F=F,s=s:F(np.asarray(v)*s*0+np.asarray(u),np.asarray(h)*s*1.,v)) if s>0 else (lambda u,v,h,F=F:F(-np.asarray(u),-np.asarray(h),v));w=k*.96;plate(f,np.array([[-w*.86,-.04],[w*.86,-.04],[w*1.05,.17 if big else .13],[0,.30 if big else .17],[-w*1.05,.17 if big else .13]]),0,.10 if big else .08,.015,.012,HULL,MG(.36,.6),1.,m=1);slab(f,-w*.5,w*.5,.02,.05,.07,.105 if big else .09,.004,1,1,TEAL if i%2 else GOLD,GO());rod(lambda u,v,h,f=f:f(u,np.asarray(v)+.10,h),[(.032,.07),(.032,.115 if big else .095),(.022,.125 if big else .105)],14,GOLD,GO())
        slab(out(.93 if not big else .96,a,0),-k*.5,k*.5,-.05,.05,-.05,.035,.010,1,1,HULL,MG(.42,.6));slab(frame(pol(.765,a),[math.sin(a),-math.cos(a),0],Z,-pol(1,a)),-k*.9,k*.9,-.07,.07,-.02,.010,.005,1,1,TECH);slab(frame(pol(.765,a),[math.sin(a),-math.cos(a),0],Z,-pol(1,a)),-k*.95,k*.95,-.010,.010,.005,.020,.003,2,1,ROSE)
        if big: rod(FR(pol(1.06,a),pol(1,a)),[(.05,-.02),(.05,.03),(.03,.05),(.004,.20)],10,GOLD,GO())
    P['Ring']=take();T['Ring']=[at(M=turn(Z,X))]
    u=np.linspace(0,TAU,65);rr=np.linspace(0,.765,14);v=np.array([[r*math.cos(a),r*math.sin(a),0] for a in u for r in rr]);uv=np.array([[.5+r/.765*.5*math.cos(a),.5+r/.765*.5*math.sin(a)] for a in u for r in rr])
    for s in (1,-1): w=v.copy();w[:,2]=s*(.02-.05*np.exp(-(np.tile(rr,65)/.3)**2));G.add(w,grid(64,13)[:,::-1] if s>0 else grid(64,13),uv,(1,1,1),SWIRL,True)
    P['Light']=take();T['Light']=[at(M=turn(Z,X))];return P,T
def w_archive():                                             # a cube of shelves: every slab in it is a record, corners bound in brass
    P={};T={};h=.56
    for d in (X,-X,Y,-Y,Z,-Z):
        F=FR(d*h,d);slab(F,-h*.93,h*.93,-h*.93,h*.93,-.03,.0,.01,4,4,TECH)
        for i in range(5):
            y=-.44+.22*i;slab(F,-h*.92,h*.92,y-.098,y-.086,-.01,.05,.003,4,1,GOLD,GO());x=-h*.90
            while x<h*.88:
                w=rnd(.018,.052);k=rnd(.10,.165)
                if R.random()<.90: slab(F,x+.002,min(x+w,h*.9)-.002,y-.085,y-.085+k,-.01,rnd(.015,.055),.004,1,1,HULL if R.random()>.10 else (CORE if R.random()<.5 else TEAL),MG(.24,.75))
                x+=w
        for a,b in ((X,Y),): pass
        for u in (-1,1): slab(F,u*h*.96-.035,u*h*.96+.035,-h,h,-.03,.07,.012,1,4,HULL,MG(.42,.55));slab(F,-h,h,u*h*.96-.035,u*h*.96+.035,-.03,.07,.012,4,1,HULL,MG(.42,.55))
        plate(F,ngon(6,.16),.04,.085,.02,.010,HULL,MG(.4,.55),1.,m=1);plate(F,ngon(6,.115),.06,.10,.02,.008,GOLD,GO(),1.,m=1);rod(F,[(.07,.09),(.05,.115),(.015,.125)],20,CORE)
    P['Shelves']=take();T['Shelves']=[at()]
    for s in itertools.product((-1,1),repeat=3):
        o=np.array(s,float)*h*1.03;[slab(FR(o+0*X,np.eye(3)[k]*s[k],None),-.085,.085,-.085,.085,-.09,.085,.022,1,1,GOLD,GO(.75,.9)) for k in range(3)];w=unit(s);rod(FR(o+w*.10,w),[(.05,-.02),(.05,.03),(.03,.05)],16,HULL,MG(.45,.6));rod(FR(o+w*.145,w),[(.028,0),(.018,.03),(.004,.036)],12,TEAL)
    P['Corners']=take();T['Corners']=[at()];moved(np.eye(4),ring,.98,1.01,.012,HULL,MG(.45,.6),144,.004);moved(np.eye(4),pearls,.995,12,.022,CORE,0.);P['Orbit']=take();T['Orbit']=[at(M=turn(Z,unit([.35,0,1])))];return P,T
def w_forge():                                               # a furnace: glowing mouths all round, six hammers on arms
    P={};T={};n=12;o=TAU/24
    ball([0,0,0],.50,CORE,(1,1,1),48,24,k=2.2);block(n,.52,-.34,.62,-.13,2,o,length=(.06,.16),navy=0,h=(.004,.018),rib=.016);block(n,.62,.13,.50,.36,2,o,length=(.06,.16),navy=0,h=(.004,.018),rib=.016)
    for k in range(n): a=o+k*TAU/n;F=out(.60,a,0);slab(F,-.040,.040,-.16,.16,-.08,.04,.012,1,2,HULL,MG(.34,.5));slab(F,-.012,.012,-.10,.10,.034,.05,.003,1,2,GOLD if k%2 else TEAL,GO())
    for z,s in ((.36,1),(-.34,-1)): F=FL(z) if s>0 else frame([0,0,z],X,-Y,-Z);rod(F,[(.47,-.01),(.49,.02),(.44,.05),(.30,.09),(.24,.09)],36,HULL,MG(.36,.5));rod(F,[(.49,.0),(.505,.012),(.49,.024)],36,GOLD,GO(),cap=False)
    for i in range(4): t=i*TAU/4+.4;q=pol(.24,t);rod(FL(.42),[(.075,-.02),(.065,.22),(.055,.40),(.070,.42),(.070,.46),(.045,.46),(.045,.42)],18,HULL,MG(.30,.42),q[0],q[1],cap=False);rod(FL(.42),[(.044,.43),(.02,.44)],14,CORE,(1,1,1),q[0],q[1]);rod(FL(.42),[(.070,.18),(.074,.19),(.070,.20)],18,GOLD,GO(),q[0],q[1],cap=False)
    rod(frame([0,0,-.40],X,-Y,-Z),[(.22,0),(.16,.12),(.10,.20),(.04,.34)],20,HULL,MG(.32,.45));P['Furnace']=take();T['Furnace']=[at()]
    truss([.60,0,0],[.86,0,0],.035,4,r=.010);slab(FR([.88,0,0],Z,X),-.06,.12,-.10,.10,-.15,.15,.025,2,2,HULL,MG(.34,.46));slab(FR([.88,0,0],-Z,X),-.06,.12,-.10,.10,-.15,.15,.025,2,2,HULL,MG(.34,.46));slab(FR([1.0,0,0],X,Y),-.07,.07,-.11,.11,-.01,.022,.006,2,2,GOLD,GO());slab(FR([1.02,0,0],X,Y),-.045,.045,-.018,.018,0,.012,.003,1,1,CORE);tube([[.60,.0,.07],[.72,0,.13],[.84,0,.12]],.016,8,GOLD,GO());P['Hammer']=take();T['Hammer']=RO(6,0,0,TAU/12*0);return P,T
# ---------- trophies ----------
def t_banner():                                              # a prize held for a day: a small world with the Wing's flag planted on it
    P={};T={};R_=np.random.default_rng(2);b=np.linspace(-math.pi/2,math.pi/2,33);a=np.linspace(0,TAU,65);D=np.stack([np.outer(np.cos(b),np.cos(a)),np.outer(np.cos(b),np.sin(a)),np.repeat(np.sin(b)[:,None],65,1)],-1);h=sum(math.sin(1+k)*np.sin((D@R_.normal(size=3))*rnd(2,6)+R_.uniform(0,6)) for k in range(14));h=h/h.std();V=D*(.55+.018*np.maximum(h,0)[...,None])-[.10,0,.28];C=np.where(h[...,None]>0,np.array([.40,.34,.27])*(1+.2*h[...,None]),np.array([.16,.18,.22]));sheet(V,[-.10,0,-.28],PAINT,np.clip(C,0,1).reshape(-1,3),2.)
    for i in range(30): p,w=on_ball(.556,rnd(-1.2,.9),rnd(0,TAU));F=FR(p-[.10,0,.28],w);r=rnd(.03,.15)*rnd(.5,1);rod(F,[(r*1.35,-.01),(r*1.05,.022),(r*.9,.020),(r*.72,-.004),(r*.3,-.002)],18,PAINT,np.array([.30,.27,.23])*rnd(.6,1.1));[lamp(p*1.004-[.10,0,.28]+R.normal(0,.02,3)*[1,1,0],.008,LAMP) for _ in range(2 if i%5==0 else 0)]
    P['World']=take();T['World']=[at()]
    o=np.array([-.06,0,.26]);rod(FL(o[2]-.02),[(.10,-.02),(.10,.03),(.06,.05)],20,HULL,MG(.42,.55),o[0],o[1]);tube([o,o+Z*.98],.020,10,GOLD,GO());ball(o+Z*1.01,.045,TEAL,n=14,m=8);tube([o+Z*.93-X*.04,o+Z*.93+X*.80],.014,8,GOLD,GO())
    u,v=np.meshgrid(np.linspace(0,1,40),np.linspace(0,1,20),indexing='ij');cut=.10*np.abs(((u*3)%1)-.5)*2;W=np.stack([o[0]+.03+u*.74,.05*np.sin(u*9+v*2)*(.25+v)*1.0,o[2]+.92-v*(.56+.12-cut)],-1)
    for s in (1,-1): sheet(W+np.array([0,s*.004,0]),W-np.array([0,s,0]),CORE)
    for k in (.10,.82): q=W[:,int(k*19)];[tube(q+[0,s*.008,0],.008,5,GOLD,GO()) for s in (1,-1)]
    for s in (1,-1): m=W[20,9]+[0,s*.018,0];F=FR(m,Y*s,X*-s);plate(F,ngon(6,.13),-.01,.012,.02,.006,GOLD,GO(),1.,m=1);plate(F,ngon(3,.075,.5),.0,.022,.01,.005,TEAL,(1,1,1),1.,m=1)
    P['Flag']=take();T['Flag']=[at()];return P,T
def t_wreck():                                               # what is left of a core guard: torn ribs and plates round an ember that will not go out
    P={};T={};ball([0,0,0],.17,EMBER,(1,1,1),24,12,k=3.);[tube([unit(q)*.14,unit(q)*rnd(.26,.40)],.010,5,EMBER,(1,1,1)) for q in R.normal(size=(9,3))];P['Ember']=take();T['Ember']=[at()]
    for i in range(9):                                       # ribs
        a=i*TAU/9+rnd(-.1,.1);k=rnd(.75,1.1);c=curve([pol(.20,a,-.30),pol(.52*k,a,-.34),pol(.74*k,a,.02),pol(.60*k,a,.34*k)],18);j=int(rnd(11,18));wrap(c[:j],.052*np.linspace(1,.45,18)[:j],8,HULL,MG(.10,.2),1.5,.45);[wrap(c[m:m+2],.052*(1-m*.03)*1.12,8,HULL,MG(.3,.45),1.5,.55) for m in range(1,j-2,3)];tube([c[j-1],c[j-1]+R.normal(0,.05,3)],.012,5,PAINT,(.5,.28,.12))
    for i in range(20):                                      # torn plates adrift
        w=unit(R.normal(size=3)*[1,1,.7]);p=w*rnd(.42,.95);F=FR(p,unit(w+R.normal(0,.5,3)));B=lambda u,v,h,F=F:F(u,-np.asarray(v),-np.asarray(h));s=rnd(.08,.20);m=ngon(8,1)*np.array([rnd(.55,1.1) for _ in range(8)])[:,None]*s;plate(F,m,0,.016,.004,.004,HULL,MG(.10,.42),1.,m=1);plate(B,m*[1,-1] if 0 else ngon(8,s*.7),0,.02,.004,.004,TECH,(1,1,1),2.,m=1);[tube([F(np.array([x]),np.array([0]),np.array([-.02]))[0],F(np.array([x*1.2]),np.array([rnd(-.1,.1)]),np.array([-rnd(.05,.14)]))[0]],.006,5,PAINT,(.4,.2,.1)) for x in (-s*.4,s*.3)]
    for i in range(3): a=i*TAU/3+.6;rod(FR(pol(.36,a,-.08),unit(pol(1,a,.5))),[(.10,-.10),(.13,.0),(.13,.12),(.10,.15),(.07,.12)],14,HULL,MG(.26,.4));rod(FR(pol(.36,a,-.08),unit(pol(1,a,.5))),[(.07,.10),(.03,.11)],12,EMBER)
    P['Ribs']=take();T['Ribs']=[at()];plinth(.44,-.62);tube([[0,0,-.60],[0,0,-.18]],.034,10,GOLD,GO());P['Stand']=take();T['Stand']=[at()];return P,T
def t_shard():                                               # a splinter of the rift anchor's stone, still burning, in three brass claws
    P={};T={};n=7;off=R.uniform(-.12,.12,n);z=[-.62,-.30,.18,.92];q=[.0,.24,.20,.0];e=lambda i,j,k=1.:np.array([math.cos(j%n*TAU/n+off[j%n]),math.sin(j%n*TAU/n+off[j%n]),0])*q[i]*k*(1+.16*math.sin(j%n*2.3))+Z*z[i]*(1 if k==1 else .86)+X*[0,.02,.05,.10][i]+Z*(.07*math.sin(j%n*1.7) if 0<i<3 else 0)
    def st(k,mat,m):
        for i in range(3):
            for j in range(n):
                g=np.linspace(0,1,m+1);u,v=[t.ravel() for t in np.meshgrid(g,g,indexing='ij')];p=np.outer((1-u)*(1-v),e(i,j,k))+np.outer(u*(1-v),e(i,j+1,k))+np.outer(u*v,e(i+1,j+1,k))+np.outer((1-u)*v,e(i+1,j,k));G.add(p,grid(m,m),np.stack([u*.4+j*.13,v*.5+i*.3],1),np.ones(3)*rnd(.75,1),mat,False)
    st(1.,GLASS,4);st(.42,EMBER,1);[tube([e(i,j),e(i+1,j)],.007,5,EMBER,(1,1,1)) for i in range(3) for j in range(n)]
    for i in range(11): w=pol(rnd(.38,.62),rnd(0,TAU),rnd(-.3,.6));s=rnd(.03,.08);rod(FR(w,unit(R.normal(size=3)+Z)),[(.002,-s*1.4),(s*.5,-s*.2),(s*.45,s*.3),(.002,s*1.8)],5,EMBER)
    P['Shard']=take();T['Shard']=[at()]
    for i in range(3): a=i*TAU/3+.3;c=curve([pol(.12,a,-.74),pol(.40,a,-.66),pol(.46,a,-.36),pol(.27,a,-.14)],20);wrap(c,.045*np.linspace(1,.15,20),8,GOLD,GO());[wrap(c[m:m+2],.05*(1-m*.03),8,HULL,MG(.45,.6)) for m in (3,8,12)]
    plinth(.44,-.80);rod(FL(-.78),[(.20,0),(.16,.06),(.14,.10)],24,HULL,MG(.36,.5));P['Stand']=take();T['Stand']=[at()];return P,T
def t_vault():                                               # one plate of the Vault, cut free: gold on three sides, a rose light in it
    P={};T={};t=ngon(3,.92,TAU/4)
    for s in (1,-1):
        F=FR(np.array([s*.0,0,.05]),X*s,Y*s);plate(F,t,0,.10,.06,.025,HULL,MG(.42,.55),1.,hole=.13,deep=.05,m=3);plate(F,ngon(3,.62,TAU/4),.02,.075,.03,.012,HULL,MG(.28,.4),1.,m=2);plate(F,ngon(3,.40,-TAU/4),.05,.100,.03,.012,GOLD,GO(),1.,hole=.05,deep=.07,m=2);plate(F,ngon(3,.27,-TAU/4),.05,.092,.02,.010,TECH,(1,1,1),2.,m=1);rod(F,[(.11,.07),(.11,.12),(.08,.14)],24,GOLD,GO());rod(F,[(.075,.12),(.055,.165),(.018,.185)],20,ROSE)
        for i in range(3):
            a,b=t[i]*.86,t[(i+1)%3]*.86;tline(lambda u,v,h:F(u,v,np.asarray(h)+.088),[a*.93+b*.07,a*.07+b*.93],.010,.020,CORE);rod(F,[(.085,.05),(.085,.115),(.065,.13)],18,GOLD,GO(),*(t[i]*.80));rod(F,[(.045,.12),(.03,.145),(.01,.15)],12,TEAL,(1,1,1),*(t[i]*.80));m=t[i]*-.5*.62;[rod(F,[(.018,.07),(.018,.088),(.01,.094)],8,GOLD,GO(),*(a*(1-q)*.70+b*q*.70)) for q in (.2,.35,.5,.65,.8)]
    for i in range(3): a,b=t[i],t[(i+1)%3];d=unit([0,*(b-a)]);A,B=np.array([0,a[0],a[1]+.05]),np.array([0,b[0],b[1]+.05]);tube([A*.99+B*.01+0*d,B*.99+A*.01],.035,8,GOLD,GO())
    P['Plate']=take();T['Plate']=[at()];plinth(.44,-.72);rod(FL(-.70),[(.12,0),(.08,.06),(.07,.26)],20,HULL,MG(.42,.55));P['Stand']=take();T['Stand']=[at()];return P,T
#MAIN
OWN={'rose':'core','hull':'steelw','gold':'goldw','paint':'onyx'};SW={**{'heart-'+k:{'ember':'rose','paint':'flesh'} for k in ('eye','maw','abyss')},'work-ringworld':{'paint':'flesh'},'work-garden':{'paint':'flesh','glass':(.13,.12)},'trophy-wreck':{'paint':'flesh'},'trophy-banner':{'paint':'flesh'},'trophy-shard':{'ember':'rose'}};PRE={'heart':'','work':'w_','trophy':'t_'}
if __name__=='__main__':
    tex,to,*ids=sys.argv[1:]
    for i in ids:
        k,n=i.split('-',1);G.__init__();parts,T=globals()[PRE[k]+n]();W=np.eye(4);print(i,'drawn',sum(len(d['f'])*2*len(T[n]) for n,d in parts.items()),'faces');finish(parts,tex,f'{to}/{i}.glb',{n:[W@m for m in t] for n,t in T.items()},ao=.12,samples=16,strength=.8,swap={**OWN,**SW.get(i,{})})
