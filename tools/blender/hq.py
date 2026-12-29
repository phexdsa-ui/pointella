# The headquarters of Rift Breach, after its design picture: python3 hq.py <textures folder> <out.glb> [parts to leave out]
# The outer towers stand at radius 1, the ground is z=0. Nodes: Side (six), Tower (six), Gun (three, each turns by itself), Top, Dome, Mast.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
X,Y,Z=np.eye(3);parts={};DK=lambda a=.2,b=.45:np.array([.90,.96,1.05])*rnd(a,b)
def tier(r0,z0,r1,z1,rows,tint=.36,**how):
    P,w,L=side(6,0,r0,z0,r1,z1,-TAU/12);skin(P,-w,w,0,L,-.012,8,4,TECH)
    if rows: panels(P,-w*.985,w*.985,np.linspace(0,L,rows+1),tint=tint,**{'navy':.12,'length':(.05,.15),**how})
    return P,w,L
def bands(r,z0,z1,n=2):                                      # a wall with rows of lit windows between ledges
    P,w,L=tier(r,z0,r*.99,z1,0)
    for i in range(n+1): v=L*i/n;slab(P,-w,w,max(0,v-.007),min(L,v+.007),-.01,.022,.003,10,1,HULL,DK(.4,.6))
    u=-w
    while u<w-.03:
        d=rnd(.03,.09)
        for i in range(n):
            q=R.random();a,b=L*i/n+.009,L*(i+1)/n-.009
            if q<.55: slab(P,u+.003,min(w,u+d)-.003,a,b,-.01,rnd(.006,.018),.003,1,1,HULL,DK())
            elif q<.85: [slab(P,x,x+.007,a+(b-a)*.25,a+(b-a)*.8,-.01,-.002,.001,mat=LAMP) for x in np.arange(u+.006,min(w,u+d)-.012,.013)]
        if R.random()<.35: slab(P,u-.006,u+.006,0,L,-.01,.034,.004,1,2,HULL,DK(.35,.6))
        u+=d
def sidepart():
    tier(1.0,0,.98,.045,1,h=(.01,.02));bands(.955,.045,.17,3)
    P,w,L=tier(.99,.17,.74,.275,5,length=(.05,.17),h=(.002,.016))              # the lower roof
    for i in range(18): u,v=rnd(-.8,.8)*w,rnd(.02,L-.03);box(P,u*(1-.25*v/L),v,-.005,rnd(.02,.045),rnd(.02,.09),rnd(.015,.05),ch=.004,c=DK(.25,.6))
    for u in (-.27,.27): slab(P,u-.05,u+.05,.015,.10,-.02,.065,.01,2,2,HULL,DK(.35,.5));slab(P,u-.04,u+.04,.013,.0155,.012,.05,.001,1,1,LAMP)
    slab(P,-w*.98,w*.98,-.004,.012,-.03,.024,.005,10,1,HULL,DK(.45,.6))
    bands(.735,.275,.36,2)
    P,w,L=tier(.775,.36,.50,.485,5,length=(.05,.16),h=(.002,.016))             # the middle roof
    for i in range(14): u,v=rnd(-.75,.75)*w,rnd(.02,L-.03);box(P,u*(1-.3*v/L),v,-.005,rnd(.015,.04),rnd(.02,.08),rnd(.015,.05),ch=.004,c=DK(.25,.6))
    slab(P,-w*.98,w*.98,-.004,.012,-.03,.022,.005,8,1,HULL,DK(.45,.6))
    bands(.495,.485,.55,1);P,w,L=tier(.53,.55,.335,.64,4,length=(.04,.12),h=(.002,.014));slab(P,-w*.98,w*.98,-.004,.010,-.03,.020,.004,6,1,HULL,DK(.45,.6))
    for i in range(6): box(P,rnd(-.6,.6)*w,rnd(.02,L-.02),-.005,rnd(.015,.03),rnd(.02,.06),rnd(.015,.04),ch=.003,c=DK(.25,.6))
    a=TAU/12;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0])  # the ridges down the corners
    for q in (([.97,.18],[.735,.285]),([.765,.37],[.50,.49]),([.525,.555],[.335,.645])):
        u,v=[e*k[0]+[0,0,k[1]] for k in q];d=(v-u)/np.linalg.norm(v-u);n=np.cross(d,t);n=n if n[2]>0 else -n;M=np.linalg.norm(v-u);m=max(2,int(M/.05))
        for i in range(m): slab(frame(u,t,d,n),-.024,.024,M*i/m+.002,M*(i+1)/m-.002,-.05,rnd(.018,.03),.007,1,1,HULL,DK(.3,.5))
    q=math.cos(TAU/12);D=frame([.94*q,0,0],Y,Z,X);slab(D,-.13,.13,0,.155,-.02,.045,.012,3,2,HULL,DK(.4,.5));slab(D,-.085,.085,.0,.115,.03,.047,.004,2,2,HULL,(.10,.10,.11));slab(D,-.075,.075,.0,.10,.044,.050,.002,6,5,TECH)     # the gate
    for y in (-.105,.105): slab(D,y-.012,y+.012,0,.15,.03,.062,.005,1,2,HULL,DK(.5,.7));lamp([.94*q+.055,y,.162],.009)
    slab(D,-.085,.085,.118,.124,.04,.052,.002,3,1,LAMP)
    for i in range(7): p=[rnd(.42,.72),rnd(-.2,.2),0];z=.275+(.735-p[0])*0 if p[0]>.74 else .485-(p[0]*q-.43)*.45;mast(p[0]*q,p[1],z-.01,rnd(.05,.14),.0025)
sidepart();parts['Side']=take()
def tower():
    w=[(.135,0),(.128,.03),(.100,.33),(.112,.345),(.112,.375),(.0,.375)];lathe(w,TECH,48,(.7,.7,.7))
    cover([(.133,.002),(.127,.03)],1,h=(.006,.012),length=(.03,.07),navy=0,step=.015);cover([(.126,.034),(.101,.326)],7,h=(.007,.016),length=(.03,.10),navy=.06,step=.015);cover([(.113,.347),(.113,.373)],1,h=(.005,.010),length=(.03,.06),navy=0,step=.015);G.c=[c*.42 if m[0]!=TECH else c for c,m in zip(G.c,G.m)]
    for i in range(5):
        a=i*TAU/5+.3;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0]);u=e*.20;v=e*.118+[0,0,.15];d=(v-u)/np.linalg.norm(v-u);n=np.cross(t,d);n=n if n@e>0 else -n;slab(frame(u,t,d,n),-.018,.018,-.0,np.linalg.norm(v-u),-.05,.012,.006,1,2,HULL,DK(.35,.5))
        for z in (.12,.19,.26): b=a+.6;o=np.array([math.cos(b),math.sin(b),0]);slab(frame(o*(.128-.093*z)+[0,0,z],[-o[1],o[0],0],Z,o),-.005,.005,0,.022,-.01,.012,.001,mat=LAMP)
    a=np.linspace(0,TAU,33);tube(np.stack([np.cos(a)*.108,np.sin(a)*.108,np.full(33,.405)],1),.0025,4,c=(.4,.4,.4))
    for b in a[:-1:2]: e=np.array([math.cos(b),math.sin(b),0])*.108;tube([e+[0,0,.37],e+[0,0,.405]],.002,4,c=(.4,.4,.4))
    lathe([(.065,.375),(.05,.40),(.028,.405),(.028,.425)],HULL,20,(.35,.36,.38));tube([[0,0,.425],[0,0,.475]],.022,10,LAMP,(1,1,1))
    for b in np.arange(5)*TAU/5: e=np.array([math.cos(b),math.sin(b),0])*.026;tube([e+[0,0,.42],e+[0,0,.48]],.003,4,c=(.2,.2,.2))
    lathe([(.034,.475),(.034,.482),(.006,.505),(.0,.53)],HULL,16,(.3,.3,.32))
    F=frame([0,0,.375],X,Y,Z);clutter(F,(-.07,.07),(-.07,.07),14,(.01,.03),(.008,.03),.35);mast(.07,.02,.375,.12,.002)
tower();parts['Tower']=take()
def gun():                                                   # looks along +x, its ring at the origin
    lathe([(.10,-.05),(.10,.012),(.0,.012)],HULL,32,(.3,.31,.33));F=frame([0,0,.012],X,Y,Z)
    slab(F,-.12,.07,-.075,.075,0,.065,.022,3,3,HULL,(.42,.44,.47));slab(F,-.09,.03,-.052,.052,.06,.088,.014,2,2,HULL,(.36,.38,.41));slab(F,-.135,-.11,-.05,.05,.01,.05,.005,mat=TECH);clutter(lambda u,v,h:F(u,v,h+.086),(-.08,.02),(-.045,.045),9,(.01,.03),(.004,.014),.4)
    for y in (-.045,0,.045): tube([[.05,y,.044],[.12,y,.048]],.016,12,c=(.36,.37,.39));tube([[.11,y,.0475],[.27,y,.058]],.0095,12,c=(.30,.31,.33));tube([[.25,y,.0567],[.285,y,.059]],.014,12,c=(.25,.25,.27))
    slab(F,.068,.073,-.06,.06,.016,.022,.001,mat=LAMP)
gun();parts['Gun']=take()
def top():
    lathe([(.30,.62),(.30,.665),(.245,.675),(.245,.70),(.0,.70)],TECH,64);cover([(.30,.622),(.30,.662)],1,h=(.004,.014),length=(.03,.09),navy=0);cover([(.298,.667),(.25,.675)],1,h=(.003,.012),length=(.03,.09),navy=0);cover([(.245,.677),(.245,.70)],1,h=(.004,.012),length=(.02,.06),navy=0);G.c=[c*.4 if m[0]!=TECH else c for c,m in zip(G.c,G.m)]
    for i in range(12):
        a=i*TAU/12;e=np.array([math.cos(a),math.sin(a),0]);F=frame(e*.262+[0,0,.67],[-e[1],e[0],0],Z,e);slab(F,-.022,.022,0,rnd(.05,.09),-.02,.02,.007,1,1,HULL,DK(.35,.5));mast(*(e*.29+[0,0,.66]),rnd(.06,.17),.0025)
        if i%2: lamp(e*.295+[0,0,.672],.008)
top();parts['Top']=take()
def dome():                                                  # lit from inside, held by ribs
    r,z0=.225,.70;w=np.linspace(-.12,1.33,15);S_=[(r*math.cos(a),z0+.03+r*math.sin(a)) for a in w]
    for (a,b),(c,d) in zip(S_[:-1],S_[1:]): lathe([(a,b),(c,d)],EMBER,48,k=.9)
    for i in range(16): a=i*TAU/16;tube([[math.cos(a)*(q+.002),math.sin(a)*(q+.002),z] for q,z in S_],.0042,5,c=(.30,.22,.15))
    for j in range(0,15,2): q,z=S_[j];a=np.linspace(0,TAU,49);tube(np.stack([np.cos(a)*(q+.002),np.sin(a)*(q+.002),np.full(49,z)],1),.0035,5,c=(.30,.22,.15))
    lathe([(.075,.945),(.08,.955),(.075,.975),(.04,.985),(.0,.985)],HULL,32,(.34,.35,.37))
dome();parts['Dome']=take()
def aerial():                                                # the lattice mast with its cross arms; turns
    z0,z1=.98,1.24;c=(.30,.31,.33);k=lambda z,j:np.array([math.cos(j*TAU/4+.785),math.sin(j*TAU/4+.785),0])*(.036-.022*(z-z0)/(z1-z0))+[0,0,z];zs=np.linspace(z0,z1,8)
    for j in range(4):
        beam(k(z0,j),k(z1,j),.006,c)
        for a,b in zip(zs[:-1],zs[1:]): beam(k(a,j),k(b,j+1),.0035,c);beam(k(b,j),k(b,j+1),.0035,c)
    for z,r,n in ((1.19,.17,3),(1.215,.23,4),(1.24,.13,3)):
        for i in range(n):
            a=i*math.pi/n+z*9;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0]);beam(e*-r+[0,0,z],e*r+[0,0,z],.0045,c)
            for q in np.linspace(-r,r,7): beam(e*q+t*-.025+[0,0,z],e*q+t*.025+[0,0,z],.003,c)
    mast(0,0,1.24,.12,.004,False);lamp([0,0,1.362],.009);dish([.05,0,1.08],[1,.2,.35],.05)
aerial();parts['Mast']=take()
for d in parts.values(): d['c'][np.repeat(d['m'],4)==HULL]*=np.array([.22,.26,.33])      # slate
ro=lambda n,r=0,z=0,o=0:[(r*math.cos(o+i*TAU/n),r*math.sin(o+i*TAU/n),z,o+i*TAU/n) for i in range(n)]
finish({k:v for k,v in parts.items() if k not in sys.argv[3:]},sys.argv[1],sys.argv[2],{'Side':ro(6),'Tower':ro(6,1.0,0,TAU/12),'Gun':ro(3,.60*math.cos(TAU/12)+.03,.475,0)})
