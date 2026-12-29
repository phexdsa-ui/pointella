# The Dice fleet, after its pictures: python3 dice.py <textures folder> <out folder> <ship> [<ship> ...]     (ship: dart, destroyer, cruiser, mothership, shift, pierce, guard, jam, burst)
# Built nose to +x, up +z, about two long; every die, arm and engine that stands more than once is one part in many places.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dicekit import *
FR=lambda o,z,x=None:(lambda z,x:frame(o,x,np.cross(z,x),z))(unit(z),unit(x if x is not None else (np.cross(Y,z) if abs(unit(z)[1])<.9 else X)))
def cube(what=None,seg=3,r=.13,**o): return die(N6,1.,r,what,seg=seg,**o)   # half a side = 1
def dart():
    P={};T={}
    a=unit([.31,1,1]);NP=[unit([.325,s,t]) for s in (1,-1) for t in (1,-1)]+[-X];d=[NP[0]@np.array([.86,0,0])]*4+[.13]   # a long pyramid on its edge
    fs=die(NP,d,.026,lambda n,i:'bare' if i==4 else 'plain',ins=.07,k=.9)
    for F,n,m,ap in fs[:4]:
        g=FR(m,n,X-n*(X@n));w=-1 if n[1]*n[2]>0 else 1
        slab(g,-.10,.15,-.030,.030,-.02,.010,.006,1,1,GOLD,(.7,.7,.7));slab(g,-.085,.135,-.018,.018,.0,.0115,.002,4,1,TECH)
        for i in range(5): slab(g,-.075+i*.042,-.055+i*.042,-.017,.017,.006,.018,.003,mat=HULL,c=GREY(.25,.5))
        ringlamps(FR(m+g(np.array([-.225]),np.zeros(1),np.zeros(1))[0]-m,n,X-n*(X@n)),.058,.0)
        for q,b,l in ((.30,.0,.03),(.38,.0,.018),(-.17,.10*w,.03),(.05,.075,.03),(.05,-.075,.03),(-.2,-.10*w,.02)): slab(g,q-l,q+l,b-.006,b+.006,-.01,.005,.002,mat=HULL,c=GREY(.2,.5))
    B=FR([-.13,0,0],-X);plate(B,ngon(4,.24,0),-.01,.02,.03,.008,TECH,(1,1,1),1.4);plate(B,ngon(8,.15,TAU/16),0,.035,.02,.008,HULL,GREY(.4,.5));neck(B,.082,.02,.17);rod(B,[(.095,.165),(.095,.2),(.07,.215)],28,GOLD,(.8,.8,.8))
    spikes(FR([.735,0,0],X),.16,5,.3)
    for p in ([-.10,0,.29],[-.10,0,-.29]): spikes(FR(p,[0,0,p[2]]),.10,3,.5)
    for s in (1,-1): spikes(FR([-.08,s*.30,0],[-.2,s,0]),.10,3,.5);lattice([-.21,s*.05,0],[-.62,s*.235,0],.026,8);slab(FR([-.62,s*.237,0],[0,-s,0]),-.05,.05,-.05,.05,-.02,.012,.006,mat=GOLD,c=(.8,.8,.8))
    lattice([-.70,-.24,0],[-.70,.24,0],.026,9);P['Body']=take();T['Body']=[at()]
    cube(lambda n,i:'bare' if n[0]<-.5 else 'hatch');b=FR([-1.0,0,0],-X);plate(b,np.array([[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]]),0,.05,.12,.03,HULL,GREY(.4,.5))
    for x in (-.4,.4):
        for y in (-.4,.4): nozzle(b,x,y,.36,.85)
    P['Pod']=take();T['Pod']=[at([-.72,s*.375,0],.145) for s in (1,-1)];return P,T
def destroyer():
    P={};T={}
    die(N8,.245/3**.5,.014,lambda n,i:'port' if n[0]*n[1]*n[2]>0 else ('lamps' if n[2]>0 and n[0]>0 else 'plain'),k=1.2)
    for v,s in ((X,.13),(Z,.10),(-Z,.10),(Y,.08),(-Y,.08)): spikes(FR(v*.235,v),s,4,.4)
    P['Nose']=take();T['Nose']=[at([.735,0,0])]
    xs=[.45,.275,.10,-.075,-.25,-.425]
    cube(lambda n,i:'bare' if abs(n[0])>.5 else 'hatch');[plate(FR([s*1.0,0,0],[s,0,0]),ngon(8,.75,TAU/16),0,.09,.1,.03,TECH,(1,1,1),.7) for s in (1,-1)];P['Block']=take();T['Block']=[at([x,0,0],.066) for x in xs]
    turret(FR([0,0,0],Z,X),1.);P['Turret']=take();T['Turret']=[at([x,0,.069],.056) for x in xs[::2]]+[at([x,0,-.069],.056,np.diag([1,-1,-1.])) for x in xs[1::2]]
    for x in (.545,*[(a+b)/2 for a,b in zip(xs[:-1],xs[1:])],-.545): neck(FR([x-.03,0,0],X),.050,0,.06)
    for s in (1,-1):
        lattice([.60,s*.088,0],[-.62,s*.088,0],.0165,30);lattice([-.10,s*.10,0],[-.19,s*.485,0],.018,9);lattice([-.36,s*.10,0],[-.245,s*.485,0],.018,9)
        for x in xs: slab(FR([x,s*.07,0],[0,s,0]),-.022,.022,-.022,.022,-.01,.03,.004,mat=GOLD,c=(.8,.8,.8))
    P['Spine']=take();T['Spine']=[at()]
    die(N8,.125/3**.5,.008,lambda n,i:'hatch',k=2.);[spikes(FR(v*.12,v),.06,3,.4) for v in (Y,Z,-Z)];P['Wing']=take();T['Wing']=[at([-.215,.565,0]),at([-.215,-.565,0],1,np.diag([1,-1,-1.]))]
    M=turn(N12[0],-X);Q=N12@M.T;R_=.165;fs=die(Q,R_,.016,lambda n,i:'bare' if abs(n[0])>.9 else 'port' if n[0]*n[2]>.15 else 'glow',k=1.2)
    b=FR([-R_,0,0],-X);plate(b,ngon(5,.13,0),-.004,.02,.015,.005,TECH,(1,1,1),1.4)
    for i in range(3): a=i*TAU/3+TAU/12;nozzle(b,.066*math.cos(a),.066*math.sin(a),.052,.11)
    rod(FR([R_,0,0],X),[(.085,-.01),(.085,.02),(.06,.03)],28,GOLD,(.8,.8,.8));neck(FR([R_,0,0],X),.06,.02,.09);spikes(FR([0,0,-.17],-Z),.09,3,.5);P['Stern']=take();T['Stern']=[at([-.775,0,0])];return P,T
def cruiser():
    P={};T={};xs=[.42,.20,-.02,-.24,-.46]
    M=turn(N12[0],X);Q=N12@M.T;R_=.185;die(Q,R_,.018,lambda n,i:'bare' if n[0]<-.9 else 'lamps' if n[0]>.9 or n[2]>.8 else 'port' if n[0]>0 or i%2 else 'hatch',k=1.1)
    for v,s in (((.3,.1,1),.10),((.2,.95,-.3),.09),((.2,-.95,-.3),.09),((.5,.0,-.9),.10),((.9,.45,.1),.10),((.9,-.45,.1),.10)): spikes(FR(unit(v)*.195,v),s,4,.5)
    rod(FR([-R_,0,0],-X),[(.11,-.02),(.11,.015),(.09,.025)],28,GOLD,(.8,.8,.8));P['Bridge']=take();T['Bridge']=[at([.775,0,0])]
    NB=[unit([0,math.cos(a),math.sin(a)]) for a in np.arange(8)*TAU/8]+[X,-X];die(NB,[1.]*8+[.70]*2,.09,lambda n,i:'bare' if i>7 else 'plain' if i%2 else 'hatch',k=.35)
    for s in (1,-1): plate(FR([s*.7,0,0],[s,0,0]),ngon(8,.8,TAU/16),0,.07,.1,.03,TECH,(1,1,1),.6)
    P['Core']=take();T['Core']=[at([x,0,0],.128) for x in xs]
    neck(FR([.42,0,0],X),.085,.07,.20);[neck(FR([(a+b)/2-.035,0,0],X),.085,0,.07) for a,b in zip(xs[:-1],xs[1:])];neck(FR([-.66,0,0],X),.075,0,.13)
    for s in (1,-1):
        lattice([.62,s*.10,0],[.49,s*.20,0],.018,3)
        for a,b in zip(xs[:-1],xs[1:]): lattice([a-.075,s*.245,0],[b+.075,s*.245,0],.018,2)
        for x in xs: lattice([x,s*.125,0],[x,s*.178,0],.022,1)
        for t in (1,-1): lattice([-.50,s*.245,t*.03],[-.72,s*.225,t*.135],.018,6);lattice([-.80,s*.10,t*.185],[-.80,-s*.10,t*.185],.018,5) if s>0 else None
        lattice([-.86,s*.225,-.08],[-.86,s*.225,.08],.018,3,X)
    for t in (1,-1):
        for x in xs: rod(FR([x,0,t*.128],[0,0,t]),[(.052,-.01),(.052,.03),(.045,.035)],16,GOLD,(.8,.8,.8))
    P['Frame']=take();T['Frame']=[at()]
    cube();P['Side']=take();ico=lambda:die(N20,1.,.07,lambda n,i:'hatch' if i%2 else 'plain',seg=2);ico();P['D20']=take();die(N12@turn(N12[0],Z).T,1.,.09,seg=2);P['D12']=take()
    T['Side']=[at([x,s*.245,0],.072) for i,x in enumerate(xs) for s in (1,-1) if i!=2];T['D20']=[at([xs[2],s*.25,0],.085) for s in (1,-1)]+[at([xs[2],0,t*.225],.082,np.diag([1,t,t])) for t in (1,-1)];T['D12']=[at([x,0,t*.205],.062,np.diag([1,t,t])) for x in (xs[1],xs[3]) for t in (1,-1)]
    turret(FR([0,0,0],Z,X),1.);P['Turret']=take();T['Turret']=[at([x,0,t*.155],.075,np.diag([1,t,t])) for x in (xs[0],xs[4]) for t in (1,-1)]+[at([x,s*.322,0],.040,np.stack([X,-s*np.cross(X,Y*1.)*1.,s*Y],1)) for x in (xs[0],xs[1],xs[3]) for s in (1,-1)]+[at([xs[2],0,t*.305],.05,np.diag([1,t,t])) for t in (1,-1)]
    NE=[unit([0,math.cos(a),math.sin(a)]) for a in np.arange(8)*TAU/8]+[unit([1.2,math.cos(a),math.sin(a)]) for a in np.arange(8)*TAU/8]+[X,-X];die(NE,[1.]*8+[1.12]*8+[1.28,1.22],.07,lambda n,i:'bare' if i==17 else 'hatch' if i==16 or i in(1,3) else 'plain',seg=2,k=.35)
    for i in range(8):
        a=i*TAU/8;n=np.array([0,math.cos(a),math.sin(a)]);g=FR(n*1.045,n,X)
        if i%2==0: slab(g,-1.0,.35,-.2,.2,-.03,.10,.04,1,1,HULL,GREY(.55,.7));slab(g,-.9,.2,-.1,.1,.05,.105,.02,3,1,TECH);[slab(g,-.8+j*.3,-.65+j*.3,-.09,.09,.09,.14,.02,mat=HULL,c=GREY(.3,.5)) for j in range(4)]
        else: slab(g,-1.0,-.3,-.28,.28,-.03,.07,.04,1,1,HULL,IVORY(.8,.95))
    b=FR([-1.22,0,0],-X);plate(b,ngon(8,.86,TAU/16),0,.06,.1,.03,TECH,(1,1,1),.6)
    for y in (-.42,.42): nozzle(b,0,y,.38,.75)
    P['Engine']=take();T['Engine']=[at([-.80,s*.225,t*.185],.115,np.array([[1,0,0],[0,math.cos(o),-math.sin(o)],[0,math.sin(o),math.cos(o)]])) for s in (1,-1) for t in (1,-1) for o in [0]];return P,T
def mothership():
    P={};T={};M=turn(unit([0,1,PHI]),Z);Q=N20@M.T;R_=.40                  # a corner up
    def do(n,i): return ('port' if n[2]<0 else 'heart') if abs(n[2])<.3 else 'lamps' if n[2]>.3 and n[0]>.45 else 'heart' if i%2==0 or n[2]<0 else 'panel'
    fs=die(Q,R_,.020,do,k=1.3,ins=.045)
    for F,n,m,ap in fs:
        if abs(n[2])>.3:
            for i in range(3):
                a=i*TAU/3;u=np.array([math.cos(a),math.sin(a)])*ap*1.05;[box(F,u[0]+rnd(-.03,.03),u[1]+rnd(-.03,.03),-.002,rnd(.004,.010),rnd(.012,.035),rnd(.006,.016),ch=.002,c=GREY(.3,.6)) for _ in range(4)]
    V=solid(Q,R_)[0];[spikes(FR(v*.955,v),.09,3,.4) for v in V if abs(v[2])<.4];P['Heart']=take();T['Heart']=[at()]
    A=.93;B=.68;n1,n2=36,28;ang=np.arange(6)*TAU/6+TAU/12
    for a in ang: e=np.array([math.cos(a),math.sin(a),0]);lattice(e*.395,e*(A-.055),.021,11)
    for a in (TAU/8,3*TAU/8,5*TAU/8,7*TAU/8): e=np.array([math.cos(a),0,math.sin(a)]);lattice(e*.40,e*(B-.045),.017,7,Y)
    P['Arms']=take();T['Arms']=[at()]
    neck(FR([0,0,0],X),.34,-.5,.5,14);P['Link']=take();T['Link']=[]
    kinds=[('D6',lambda:cube(seg=1,r=.14,lite=True),.78),('D20',lambda:die(N20@M.T,1.,.08,lambda n,i:'hatch' if i%2 else 'plain',seg=1,lite=True),.88),('D12',lambda:die(N12@turn(N12[0],Z).T,1.,.10,seg=1,lite=True),.9),('D8',lambda:die(N8,1.,.09,seg=1,lite=True),.66)]
    for n,f,_ in kinds: f();P[n]=take();T[n]=[]
    cube(lambda n,i:'bare' if n[0]>.5 else None,2,.14);b=FR([1,0,0],X);plate(b,np.array([[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]]),0,.05,.12,.03,HULL,GREY(.4,.5));[nozzle(b,x,y,.36,.7) for x in (-.4,.4) for y in (-.4,.4)];P['Thrust']=take();T['Thrust']=[]
    size={n:s for n,_,s in kinds};seq=['D6','D20','D12','D8','D12','D20']
    for nn,rr,ax,s in ((n1,A,Z,.062),(n2,B,Y,.058)):
        for i in range(nn):
            a=i*TAU/nn;e=np.array([math.cos(a),math.sin(a),0]) if ax is Z else np.array([math.cos(a),0,math.sin(a)]);t=np.cross(ax,e);R3=np.stack([e,np.cross(ax,e),ax],1);k=seq[i%6] if ax is Z else seq[(i+3)%6]
            if ax is Z and i in (15,21): k='D6';T['Thrust'].append(at(e*rr,s*size[k],np.stack([-X,-Y,Z],1)))
            else: T[k].append(at(e*rr,s*size[k],R3))
            a2=(i+.5)*TAU/nn;e=np.array([math.cos(a2),math.sin(a2),0]) if ax is Z else np.array([math.cos(a2),0,math.sin(a2)]);t=np.cross(ax,e);T['Link'].append(at(e*rr*math.cos(TAU/nn/2),.060,np.stack([t,np.cross(ax,t),ax],1)))
    return P,T
def gem(x0,x1,xr,sides,r,what,what2,rear=HULL,cols=(None,None),k=.9,cut=None):   # a long cut stone: sides [(slope to the nose, slope to the stern, y, z)], nose at x1, widest at x0, cut off at xr
    A=np.array([[a,y,z] for a,_,y,z in sides]);B=np.array([[-b,y,z] for _,b,y,z in sides]);la,lb=np.linalg.norm(A,axis=1),np.linalg.norm(B,axis=1);d=A[:,0]*(x1-x0)
    f=die(np.r_[A/la[:,None],[-X],[X]][:len(A)+1+(cut is not None)],np.r_[(A[:,0]*x1)/la,[-x0],[cut or 0]][:len(A)+1+(cut is not None)],r,lambda n,i:'bare' if i>=len(sides) else what(n,i),ins=.06,k=k,col=cols[0],s=.15);g=die(np.r_[B/lb[:,None],[-X],[X]],np.r_[(d+B[:,0]*x0)/lb,[-xr],[x0+.0]],r,lambda n,i:'bare' if i>=len(sides) else what2(n,i),ins=.06,k=k,mat=rear,col=cols[1],s=.15);return f,g
def pods(P,T,y,x,s,arm=True):                                # two dice with four engines each, on arms
    if arm:
        for t in (1,-1): lattice([x+.17,t*.07,0],[x+.05,t*(y-s),0],.022,4)
        lattice([x,-y+s,0],[x,y-s,0],.022,8)
    P['Body']=take();T['Body']=[at()];cube(lambda n,i:'bare' if n[0]<-.5 else 'hatch');b=FR([-1.0,0,0],-X);plate(b,np.array([[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]]),0,.05,.12,.03,HULL,GREY(.4,.5));[nozzle(b,u,v,.36,.8) for u in (-.4,.4) for v in (-.4,.4)];P['Pod']=take();T['Pod']=[at([x,t*y,0],s) for t in (1,-1)]
def shift():
    P={};T={};S_=[(.27,.12,0,1),(.27,.12,0,-1)]+[(.34,.16,s,t*.62) for s in (1,-1) for t in (1,-1)]
    f,g=gem(-.02,.80,-.56,S_,.022,lambda n,i:'plain',lambda n,i:'plain',PAINT,(None,np.array([1.,1,1])))
    for F,n,m,ap in f[:6]:
        h=FR(m,n,X-n*(X@n));ringlamps(FR(h(np.array([-.13]),np.zeros(1),np.zeros(1))[0],n,X-n*(X@n)),.050,0)
        if abs(n[2])>.9: slab(h,.05,.24,-.022,.022,-.02,.008,.005,1,1,GOLD,(.7,.7,.7));slab(h,.06,.23,-.013,.013,0,.0095,.002,4,1,TECH)
    for F,n,m,ap in g[:6]: h=FR(m,n,X-n*(X@n));ringlamps(h,.048,0);[slab(h,a-.03,a+.03,b-.004,b+.004,-.01,.006,.002,mat=EMBER) for a,b in ((-.18,.03),(.17,-.04),(-.14,-.05))]
    c=[p for p in solid(np.r_[[unit([0,y,z]) for _,_,y,z in S_],[X,-X]],np.r_[[a*.82/np.linalg.norm([y,z]) for a,_,y,z in S_],[1,1]])[0] if p[0]>0];c.sort(key=lambda p:math.atan2(p[2],p[1]));c=[np.array([-.02,p[1],p[2]]) for p in c]
    for a,b in zip(c,c[1:]+c[:1]): u=unit(b-a);n=np.cross(u,X);n=n if n@(a+b)>0 else -n;L=np.linalg.norm(b-a);F=frame(a,u,X,n);slab(F,-.004,L+.004,-.017,.017,-.03,.006,.004,6,1,GOLD,(.9,.9,.9));slab(F,0,L,-.008,.008,-.01,.0095,.002,6,1,EMBER)
    spikes(FR([.70,0,0],X),.14,5,.3);neck(FR([-.55,0,0],-X),.08,0,.10);pods(P,T,.27,-.76,.115);return P,T
def pierce():
    P={};T={};F=FR([0,0,0],X)
    rod(F,[(.045,.40),(.135,.405),(.145,.425),(.135,.445)],8,GOLD,(1,1,1),cap=False);n=8;L=[(.130,.445),(.10,.58),(.055,.79),(.012,.985),(.002,1.0)]   # the silver spike, eight sides
    for i in range(n):
        a,b=i*TAU/n,(i+1)*TAU/n;v=[];[v.extend([[h,r*math.cos(a),r*math.sin(a)],[h,r*math.cos(b),r*math.sin(b)]]) for r,h in L];raw(v,[[2*j,2*j+1,2*j+3,2*j+2] for j in range(len(L)-1)],PAINT,(1,1,1),1.)
    for i in range(18): x=.385-i*.0615;rod(F,[(.050,x-.050),(.060,x-.047),(.064,x-.040),(.064,x-.012),(.060,x-.005),(.050,x-.002)],20,HULL,IVORY(),k=1.5,cap=False);rod(F,[(.048,x-.062),(.055,x-.060),(.055,x-.052),(.048,x-.050)],20,GOLD,(.9,.9,.9),cap=False)
    for a in np.arange(4)*TAU/4+TAU/8: e=np.array([0,math.cos(a),math.sin(a)]);bar(e*.066+X*.40,e*.066-X*.72,.0045,(.9,.9,.9))
    for x in (.29,-.47):
        for s in (1,-1): tube([[x,s*.05,0],[x,s*.10,0]],.020,10,GOLD,(.8,.8,.8))
    P['Shaft']=take();T['Shaft']=[at()];die(N8,.105/3**.5,.007,lambda n,i:'hatch',k=2.);P['Wing']=take();T['Wing']=[at([x,s*.175,0],1,np.diag([1,s,s])) for x in (.29,-.47) for s in (1,-1)]
    M=turn(N12[0],-X);R_=.135;die(N12@M.T,R_,.014,lambda n,i:'bare' if abs(n[0])>.9 else 'port' if i%3==0 else 'glow',k=1.4);b=FR([-R_,0,0],-X);plate(b,ngon(5,.11,0),-.004,.02,.015,.005,TECH,(1,1,1),1.4)
    for i in range(3): a=i*TAU/3+TAU/12;nozzle(b,.055*math.cos(a),.055*math.sin(a),.043,.09)
    spikes(FR([0,0,.14],Z),.08,3,.4);P['Stern']=take();T['Stern']=[at([-.835,0,0])];return P,T
def guard():
    P,T=cruiser()
    for n in ('Side','D20','D12','Turret'): del P[n],T[n]
    c=lambda:np.array([.86,.76,.50])*rnd(.9,1.05);F=FR([0,0,0],Z,X);o=TAU/16;plate(F,ngon(8,1.0,o),-.14,.0,.12,.05,HULL,c(),.35);plate(F,ngon(8,.78,o),-.01,.09,.10,.035,HULL,c(),.35);plate(F,ngon(8,.52,o),.08,.115,.07,.02,HULL,c(),.35);plate(lambda u,v,h:F(u,-v,-h),ngon(8,.7,o),.13,.2,.1,.03,HULL,GREY(.4,.5),.35);plate(lambda u,v,h:F(u,-v,-h),ngon(8,.25,o),.18,.45,.05,.02,GOLD,(.8,.8,.8),.35)
    for r in (.90,.65): [slab(FR([math.cos(a)*r*.93,math.sin(a)*r*.93,.0 if r>.8 else .09],Z,[-math.sin(a),math.cos(a),0]),-r*.28,r*.28,-.006,.006,-.01,.006,.002,mat=HULL,c=GREY(.45,.55)) for a in np.arange(8)*TAU/8]
    P['Shield']=take();T['Shield']=[]
    for x in (.36,.09,-.18,-.45):
        for a,d in ((0,.335),(math.pi,.335),(.95,.285),(math.pi-.95,.285),(-.95,.285),(math.pi+.95,.285)): n=np.array([0,math.cos(a),math.sin(a)]);T['Shield'].append(at(n*d+X*x,.138,np.stack([X,np.cross(n,X),n],1)))
    return P,T
def jam():
    P={};T={};S_=[(.105,.10,0,1),(.12,.14,0,-1)]+[(.15,.15,s*.8,.62) for s in (1,-1)]+[(.185,.2,s,-.55) for s in (1,-1)]
    f,g=gem(-.08,1.50,-.52,S_,.018,lambda n,i:'plain',lambda n,i:'plain',HULL,(np.array([.86,.77,.60]),np.array([.86,.77,.60])),1.2,.66)
    for F,n,m,ap in f[:6]+g[:6]:
        h=FR(m,n,X-n*(X@n))
        for a,b in ((.12,.02),(-.10,-.03),(.02,.05),(-.02,-.05)):
            q=lambda u,v,z,a=a,b=b,h=h:h(u+a,v+b,z)
            if R.random()<.45: plate(q,ngon(4,.030,TAU/8),-.01,.010,.004,.003,GOLD,(.9,.9,.9),1.,hole=.008,deep=.0,m=1);plate(q,ngon(4,.020,TAU/8),-.01,.003,.003,.002,EMBER if R.random()<.6 else TECH,(1,1,1),1.,m=1)
            else: rod(q,[(.017,-.01),(.017,.006),(.013,.007),(.012,.001)],14,GOLD,(.8,.8,.8),cap=False);rod(q,[(.013,-.01),(.012,.002)],14,HULL,GREY(.1,.16))
    B=FR([.655,0,-.002],X);rod(B,[(.092,-.03),(.088,.03),(.078,.045),(.060,.045),(.056,.02)],8,GOLD,(1,1,1),cap=False);rod(B,[(.058,-.01),(.05,.018)],18,HULL,GREY(.1,.14));rod(B,[(.036,.0),(.034,.055),(.026,.06),(.024,.04)],18,HULL,GREY(.25,.35),cap=False);[lampat(lambda u,v,h:B(u,v,h+.045),.069*math.cos(a),.069*math.sin(a),.006) for a in np.arange(8)*TAU/8];tube([[.68,0,0],[.98,0,0]],.007,6,c=(2.1,2.1,2.12),r1=.003)
    o=FR([-.07,0,.155],Z,X);rod(o,[(.10,-.03),(.10,.012),(.075,.03),(.062,.06),(.05,.065),(.05,.11),(.03,.12)],20,GOLD,(1,1,1));[lampat(lambda u,v,h:o(u,v,h+.012),.088*math.cos(a),.088*math.sin(a),.006) for a in np.arange(10)*TAU/10]
    d=unit([.62,.0,.62]);bowl(FR(np.array([-.07,0,.30]),d),.205);tube([[-.07,0,.26],np.array([-.07,0,.30])+d*.01],.028,10,GOLD,(.8,.8,.8));lattice([-.24,0,.13],[-.24,0,.62],.018,14,Y);spikes(FR([-.24,0,.62],Z),.05,3,.3)
    v=np.array([[-.42,.10],[-.30,.10],[-.52,.34],[-.60,.34]]);plate(lambda u,w,h:np.stack([u,h,w],1),v[::-1] if np.cross(np.r_[v[1]-v[0],0],np.r_[v[2]-v[1],0])[2]<0 else v,-.014,.014,.02,.006,HULL,np.array([.86,.77,.60]),1.2);plate(lambda u,w,h:np.stack([u,-h,w],1),v,-.014,.014,.02,.006,HULL,np.array([.86,.77,.60]),1.2);[bar(np.array([a[0],0,a[1]]),np.array([b[0],0,b[1]]),.011,(.95,.95,.95)) for a,b in zip(v,np.roll(v,-1,0))]
    for s in (1,-1): lattice([.02,s*.262,-.0],[-.40,s*.235,-.0],.022,8);neck(FR([-.52,s*.10,0],[-.35,s*.6,0]),.045,0,.16)
    lattice([-.66,-.12,0],[-.66,.12,0],.022,5);P['Body']=take();T['Body']=[at()]
    M=turn(N12[0],-X);die(N12@M.T,1.,.10,lambda n,i:'bare' if n[0]<-.9 else 'dots' if i%2 else 'hatch',col=np.array([.86,.77,.60]));b=FR([-1,0,0],-X);nozzle(b,0,0,.52,.8);P['Pod']=take();T['Pod']=[at([-.74,s*.26,0],.125) for s in (1,-1)];return P,T
def burst():
    P={};T={};N=np.r_[N12,N20];D=np.r_[np.full(12,2.327),np.full(20,2.267)]/2.327*.40;M=turn(N20[0],X);N=N@M.T;tint=np.array([.86,.76,.64])
    do=lambda n,i:'bare' if abs(n[0])>.98 else ('eye' if i>11 and (abs(n[0])<.5) else 'glow' if i>11 else 'plain')
    fs=die(N,D,.018,do,col=tint,k=1.1,ins=.05)
    for i,(F,n,m,ap) in enumerate(fs):
        if i<12: thorn(F,.030 if abs(n[0])<.7 else .022,.27 if abs(n[0])<.7 else .17)
    for s in (1,-1): F=FR([s*.385,0,0],[s,0,0]);rod(F,[(.15,-.01),(.15,.03),(.13,.045),(.115,.045)],28,GOLD,(1,1,1),cap=False);rod(F,[(.118,-.01),(.118,.05)],28,EMBER,(1,1,1),k=1.)
    for s,L in ((1,.13),(-1,.12)):
        F=FR([s*.43,0,0],[s,0,0]);rod(F,[(.075,0),(.075,L)],20,TECH,(1,1,1),k=2.,cap=False)
        for i in range(10):
            p=lambda j,h:F(np.array([.095*math.cos(j*TAU/10)]),np.array([.095*math.sin(j*TAU/10)]),np.array([h]))[0];bar(p(i,0),p(i,L),.005,(.9,.9,.9));bar(p(i,0),p(i+1,L),.0035,(.8,.8,.8));bar(p(i+1,0),p(i,L),.0035,(.8,.8,.8))
        for h in (0,L*.5,L): rod(F,[(.088,h-.008),(.102,h-.006),(.102,h+.006),(.088,h+.008)],20,GOLD,(1,1,1),cap=False)
    H=lambda c,L,r,w0,w1:die(np.r_[[unit([0,math.cos(a),math.sin(a)]) for a in np.arange(6)*TAU/6],[unit([1,math.cos(a),math.sin(a)]) for a in np.arange(6)*TAU/6],[unit([-1,math.cos(a),math.sin(a)]) for a in np.arange(6)*TAU/6],[X,-X]],[r]*6+[r*1.17]*12+[L,L],.012,lambda n,i:'bare' if i>17 else 'hatch' if i<6 else 'plain',col=tint,k=1.4)
    def moved(f,d):
        n=len(G.v);f()
        for i in range(n,len(G.v)): G.v[i]=G.v[i]+np.asarray(d)
    moved(lambda:H(0,.105,.115,0,0),[.655,0,0]);thorn(FR([.755,0,0],X),.062,.30);moved(lambda:H(0,.085,.105,0,0),[-.625,0,0]);neck(FR([-.70,0,0],-X),.07,0,.10);lattice([-.80,-.05,0],[-.80,.05,0],.03,2)
    P['Body']=take();T['Body']=[at()]
    NC=np.r_[N6,N8];die(NC,[1.]*6+[1.42]*8,.10,lambda n,i:'bare' if n[0]<-.9 else 'dots' if i<6 and i%2 else 'hatch' if i<6 else 'plain',col=tint);b=FR([-1,0,0],-X);nozzle(b,0,0,.56,.75);P['Pod']=take();T['Pod']=[at([-.82,s*.155,0],.125) for s in (1,-1)];return P,T
if __name__=='__main__':
    tex,out,*ids=sys.argv[1:]
    for i in ids:
        parts,T=globals()[i]();print(i,'drawn',sum(len(d['f'])*2*len(T[n]) for n,d in parts.items()),'faces');finish(parts,tex,f'{out}/dice-{i}.glb',{n:[W@m for m in t] for n,t in T.items()},ao=.12,samples=16,strength=.75,swap={'paint':'silver'} if i=='pierce' else {})
