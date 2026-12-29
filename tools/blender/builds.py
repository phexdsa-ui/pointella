# The game's plain buildings, after their pictures: python3 builds.py <textures folder> <out folder> <building> [...]
# station dock reactor solar drill shipyard grid turret portal network. About two across, up is +z, the front is +x (the pages want it to +z: W).
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dicekit import *
WEAR[0]=2.1;TINT[0]=np.array([.165,.188,.215]);ST=lambda a=.09,b=.18:np.array([.93,1.,1.08])*rnd(a,b)*1.4;RO=lambda n,r=0,z=0,o=0:[at([r*math.cos(o+i*TAU/n),r*math.sin(o+i*TAU/n),z],1,turn(X,X)@np.array([[math.cos(o+i*TAU/n),-math.sin(o+i*TAU/n),0],[math.sin(o+i*TAU/n),math.cos(o+i*TAU/n),0],[0,0,1.]])) for i in range(n)]
pol=lambda r,a,z=0:np.array([r*math.cos(a),r*math.sin(a),z]);out=lambda r,a,z:frame(pol(r,a,z),[-math.sin(a),math.cos(a),0],Z,pol(1,a))      # a surface facing out at this angle: u round, v up
FL=lambda z=0:frame([0,0,z],X,Y,Z)
def bricks(F,u0,u1,v0,v1,nu,nv,h=(.004,.016),gap=.005,ch=.005,c=None,skip=0.):   # plates in a loose bond on a flat field
    for i in range(nv):
        a,b=v0+(v1-v0)*i/nv,v0+(v1-v0)*(i+1)/nv;cs=[u0,*sorted(np.clip(np.linspace(u0,u1,nu+1)[1:-1]+R.uniform(-.25,.25,nu-1)*(u1-u0)/nu,u0,u1)),u1]
        for p,q in zip(cs[:-1],cs[1:]):
            if R.random()>=skip: slab(F,p+gap/2,q-gap/2,a+gap/2,b-gap/2,-.01,rnd(*h),ch,max(1,int((q-p)/.12)),1,HULL,ST() if c is None else c())
def tline(F,pts,w=.005,h=.014,mat=TEAL):                     # a thin line of light through these points
    for a,b in zip(pts[:-1],pts[1:]): a,b=np.array(a,float),np.array(b,float);d=unit(b-a);n=np.array([-d[1],d[0]]);g=lambda u,v,z,a=a,d=d,n=n:F(a[0]+u*d[0]+v*n[0],a[1]+u*d[1]+v*n[1],z);L=np.linalg.norm(b-a);slab(g,-w,L+w,-w*2.2,w*2.2,-.01,h*.75,.002,mat=HULL,c=ST(.03,.05));slab(g,-w*.5,L+w*.5,-w,w,-.01,h,.001,mat=mat)
def deck(n,r,z,rows=3,o=None,tint=1,hole=0.):                # a flat n-sided top, plated in rings
    o=TAU/n/2 if o is None else o
    for k in range(n):
        P,w,L=side(n,k,r,z,max(hole,.002),z+1e-4,o);skin(P,-w,w,0,L,-.012,3,3,TECH);e=[L*(i/rows)**.9 for i in range(rows+1)]
        for a,b in zip(e[:-1],e[1:]):
            m=max(1,round(w*2*(1-a/L)/.3)) if hole==0 else max(1,round(2*w*(1-(1-hole/r)*a/L)/.3))
            for i in range(m): u0,u1=-w*.992+2*w*.992*i/m,-w*.992+2*w*.992*(i+1)/m;slab(P,u0+.004,u1-.004,a+.004,b-.004,-.01,rnd(.002,.012),.004,2,2,HULL,WHITE()*tint)
def bolts(F,pts,r=.008,h=.02): [rod(lambda u,v,z,p=p:F(u+p[0],v+p[1],z),[(r,-.01),(r,h*.7),(r*.7,h)],6,HULL,ST(.2,.35)) for p in pts]
def torus(R_,r,mat=HULL,c=(1,1,1),a0=0,a1=TAU,n=96,m=20,z=0,b0=0,b1=TAU,k=1.,h=0): lathe_=np.linspace(b0,b1,m+1);u=np.linspace(a0,a1,n+1);P=np.array([[(R_+(r+h)*math.cos(b))*math.cos(a),(R_+(r+h)*math.cos(b))*math.sin(a),z+(r+h)*math.sin(b)] for a in u for b in lathe_]);G.add(P,grid(n,m),np.array([[a*R_*k,b*r*k] for a in u for b in lathe_]),c,mat,True)
def ball(o,r,mat,c=(1,1,1),n=32,m=16,b0=-math.pi/2,b1=math.pi/2,k=1.): o=np.asarray(o,float);b=np.linspace(b0,b1,m+1);a=np.linspace(0,TAU,n+1);G.add(np.array([o+r*np.array([math.cos(i)*math.cos(j),math.cos(i)*math.sin(j),math.sin(i)]) for j in a for i in b]),grid(n,m),np.array([[j/TAU*k,i/3*k] for j in a for i in b]),c,mat,True)
def freighter(F,s,c=None):                                   # a small ship, nose along u
    f=lambda u,v,h:F(u*s,v*s,h*s);c=c or (lambda a=1:ST(.12*a,.24*a));q=np.array([[-.5,-.16],[.3,-.16],[.62,-.06],[.62,.06],[.3,.16],[-.5,.16]]);plate(f,q,0,.13,.03,.02,HULL,c(),1.);plate(f,q*[.8,.7],.12,.21,.03,.03,HULL,c(),1.)
    for i in range(16): x=rnd(-.42,.3);w=rnd(-.10,.10);box(f,x,w,.16,rnd(.22,.27),rnd(.04,.13),rnd(.03,.08),ch=.01,c=c())
    for v in (-1,1): g=lambda u,w,h,v=v:f(u,v*w,h);slab(f,-.45,.05,v*.24-.07,v*.24+.07,.02,.12,.02,2,1,HULL,c());tube([f(np.array([-.3]),np.array([v*.12]),np.array([.09]))[0],f(np.array([-.62]),np.array([v*.12]),np.array([.09]))[0]],.055*s,12,c=c(.7));slab(f,-.40,-.05,v*.315-.006,v*.315+.006,.05,.07,.003,mat=TEAL)
    slab(f,.30,.42,-.05,.05,.12,.19,.02,mat=TECH);tube([f(np.array([-.1]),np.array([0.]),np.array([.2]))[0],f(np.array([-.1]),np.array([0.]),np.array([.42]))[0]],.008*s,5,c=(2.2,2.2,2.2));slab(f,-.3,-.2,-.008,.008,.2,.36,.005,mat=HULL,c=c())
def station():
    P={};T={};R_=.92
    sec=[(R_-.032,-.034),(R_+.022,-.034),(R_+.036,-.02),(R_+.036,.02),(R_+.022,.034),(R_-.032,.034),(R_-.032,-.034)];lathe(sec,TECH,144,k=2.)
    for a,b,rows in (((R_+.022,.034),(R_-.030,.034),1),((R_-.030,-.034),(R_+.022,-.034),1)): cover([a,b],rows,h=(.004,.011),length=(.08,.2),navy=0,step=.05)
    for i in range(48):
        a=(i+.5)*TAU/48;F=out(R_+.036,a,0)
        if i%4==1: slab(F,-.022,.022,-.016,.016,-.01,.014,.005,1,1,HULL,ST(.2,.3));ball(pol(R_+.052,a),.0085,TEAL,n=10,m=6)
        elif i%4==3: slab(F,-.05,.05,-.019,.019,-.01,.009,.004,2,1,HULL,ST())
        slab(F,-.060,.060,.019,.024,-.01,.010,.002,2,1,HULL,ST(.2,.3));slab(F,-.060,.060,-.024,-.019,-.01,.010,.002,2,1,HULL,ST(.2,.3))
        F=frame(pol(R_-.032,a),[math.sin(a),-math.cos(a),0],Z,-pol(1,a));slab(F,-.05,.05,-.010,.010,-.01,.006,.003,2,1,HULL,ST())
    P['Ring']=take();T['Ring']=[at()]
    for s in (-1,1): tube([[.12,s*.016,0],[R_-.03,s*.016,0]],.0105,8,c=ST(.2,.26)+2);
    for x in np.linspace(.2,.84,9): slab(FR([x,0,0],Z,X),-.008,.008,-.030,.030,-.016,.016,.004,mat=HULL,c=ST(.12,.2))
    slab(FR([R_,0,0],Z,X),-.052,.056,-.03,.03,-.052,.052,.012,1,1,HULL,ST(.12,.18));slab(FR([R_,0,0],Z,X),-.03,.03,-.016,.016,.045,.062,.006,mat=HULL,c=ST(.2,.3));lamp([R_,0,.062],.007,TEAL);slab(FR([.16,0,0],Z,X),-.05,.05,-.034,.034,-.034,.034,.01,1,1,HULL,ST(.12,.18));tline(FR([.5,0,.013],Z,X),[(-.1,0),(.1,0)],.003,.006)
    P['Spoke']=take();T['Spoke']=RO(6)
    o=TAU/16;block(8,.155,.05,.105,.60,7,o,length=(.03,.10),navy=0,h=(.003,.012),rib=.010);block(8,.150,-.05,.085,-.52,6,o,length=(.03,.10),navy=0,h=(.003,.012),rib=.009)
    lathe([(.15,-.06),(.20,-.045),(.215,-.02),(.215,.02),(.20,.045),(.15,.06)],TECH,48,k=2.);cover([(.216,-.018),(.216,.018)],1,h=(.004,.014),length=(.04,.09),navy=0,step=.02);cover([(.20,.046),(.156,.060)],1,h=(.003,.01),length=(.04,.09),navy=0,step=.02)
    for k in range(0,8,2):                                   # the tall windows
        S_,w,L=side(8,k,.155,.05,.105,.60,o);plate(S_,np.array([[-w*.62,.10],[w*.62,.10],[w*.62,.44],[-w*.62,.44]]),-.0,.020,.02,.006,HULL,ST(.12,.2),1.,hole=.014,deep=0.,m=3);slab(S_,-w*.40,w*.40,.115,.425,0,.010,.004,1,1,TEAL);[slab(S_,-w*.45,w*.45,v-.0025,v+.0025,.005,.0145,.001,mat=HULL,c=ST(.05,.08)) for v in np.linspace(.13,.41,14)]
    for k in range(1,8,2):
        S_,w,L=side(8,k,.155,.05,.105,.60,o)
        for v in np.arange(.06,.5,.05): slab(S_,-w*.4,w*.4,v,v+.012,-.01,.014,.002,mat=TECH if R.random()<.5 else HULL,c=(1,1,1) if R.random()<.5 else ST())
        tline(S_,[(w*.55,.05),(w*.55,.22),(w*.3,.26)],.0022,.013)
    lathe([(.105,.60),(.115,.615),(.115,.635),(.085,.70),(.060,.72),(.060,.76),(.070,.765),(.070,.79),(.045,.80),(.030,.84),(.030,.88),(.012,.90),(.007,1.05),(.0,1.16)],HULL,24,ST(.12,.16));[mast(*(pol(.07,a)[:2]),.70,rnd(.08,.17),.0025) for a in np.arange(5)*1.3];cover([(.114,.632),(.088,.695)],2,h=(.003,.01),length=(.03,.07),navy=0,step=.02);lamp([0,0,1.155],.007,TEAL)
    for z in (.745,.86): [ball(pol(.062 if z<.8 else .032,a,z),.006,TEAL,n=8,m=5) for a in np.arange(6)*TAU/6]
    lathe([(.0,-.83),(.04,-.825),(.075,-.79),(.082,-.74),(.075,-.69),(.045,-.66),(.032,-.63),(.032,-.56),(.07,-.54),(.088,-.52)],HULL,24,ST(.12,.16));cover([(.076,-.785),(.083,-.74),(.076,-.695)],2,h=(.003,.009),length=(.03,.07),navy=0,step=.02);[ball(pol(.090,a,-.74),.006,TEAL,n=8,m=5) for a in np.arange(8)*TAU/8]
    a=.9;e=pol(1,a);tube([e*.12+[0,0,-.22],e*.42+[0,0,-.38]],.013,8,c=ST(.2,.25)+2);tube([e*.10+[0,0,-.32],e*.40+[0,0,-.39]],.008,6,c=ST(.2,.25)+2);F=FR(e*.45+[0,0,-.43],Z,e);slab(F,-.075,.075,-.038,.038,0,.07,.014,1,1,HULL,ST(.14,.2));slab(F,-.055,.055,-.044,.044,.02,.05,.004,mat=TECH);[tube([F(np.array([s*.075]),np.zeros(1),np.array([.035]))[0],F(np.array([s*.105]),np.zeros(1),np.array([.035]))[0]],.02,10,c=ST(.1,.15)) for s in (-1,1)];lamp(e*.45+[0,0,-.355],.008,LAMP);tube([e*.40+[0,0,-.36],e*.40+[0,0,-.1],e*.41+[0,0,.0]],.0025,4,c=(2.1,2.1,2.1))
    P['Hub']=take();T['Hub']=[at()];return P,T
def dock():
    P={};T={};a,b=.62,1.0
    lathe([(a,-.02),(a+.03,-.075),(b-.10,-.075),(b,-.02),(b,.035),(b-.05,.065),(a+.02,.065),(a,.04),(a,-.02)],TECH,128,k=1.6)
    cover([(b-.045,.066),(a+.02,.066)],3,h=(.004,.014),length=(.10,.26),navy=0);cover([(b,.034),(b-.048,.064)],1,h=(.003,.012),length=(.10,.24),navy=0);cover([(a+.03,-.076),(b-.10,-.076)],2,h=(.003,.012),length=(.12,.3),navy=0);cover([(b-.10,-.075),(b,-.022)],1,h=(.003,.012),length=(.12,.3),navy=0);cover([(a,.038),(a,-.018)],1,h=(.002,.008),length=(.08,.2),navy=0)
    for i in range(36):
        t=i*TAU/36;F=out(b,t,.008)
        if i%6 in (1,2): [slab(F,u-.024,u+.024,-.011,.011,-.01,.012,.003,1,1,LAMP) for u in (-.03,.03)]
        else: slab(F,-.075,.075,-.022,.022,-.01,rnd(.008,.018),.006,2,1,HULL,ST())
        if i%3==0: slab(F,.08,.092,-.03,.03,-.01,.026,.004,1,1,HULL,ST(.2,.3));lamp(pol(b-.03,t,.072),.007,TEAL if i%2 else LAMP)
        F=FR(pol(a+.12,t,.078),Z,pol(1,t));
        if i%4==0: tline(F,[(0,-.05),(.0,.03),(.03,.06)],.003,.008)
        if i%5==2: [box(F,rnd(-.05,.12),rnd(-.05,.05),-.005,rnd(.01,.03),rnd(.02,.06),rnd(.015,.04),ch=.004,c=ST(.15,.3)) for _ in range(5)]
    P['Ring']=take();T['Ring']=[at()]
    p=lambda x,s:s*(.075-.035*(x-.2)/.45)
    S=lambda u,v,h:np.stack([u,v*(.080-.030*(u-.2)/.45)/.08,h+.035-.02*np.abs((u-.42)/.22)**2*0],-1)
    slab(S,.20,.64,-.08,.08,-.07,.035,.02,6,2,HULL,ST(.10,.15));bricks(lambda u,v,h:S(u,v,h+.035),.22,.63,-.058,.058,5,2,(.004,.012));tline(lambda u,v,h:S(u,v,h+.04),[(.28,0),(.56,0)],.003,.012)
    for s in (-1,1): slab(lambda u,v,h,s=s:S(u,s*(.08+h),v),.24,.60,-.045,-.01,-.01,.006,.003,4,1,TECH)
    P['Spoke']=take();T['Spoke']=RO(6)
    lathe([(.17,-.10),(.255,-.07),(.265,.03),(.245,.07),(.20,.075),(.195,.095),(.0,.095)],TECH,64,k=1.6);cover([(.264,-.06),(.267,.03)],1,h=(.004,.014),length=(.05,.12),navy=0,step=.03);cover([(.245,.071),(.202,.076)],1,h=(.003,.012),length=(.05,.12),navy=0,step=.03);cover([(.192,.096),(.03,.096)],3,h=(.003,.012),length=(.05,.14),navy=0,step=.03)
    for i in range(12): F=out(.268,i*TAU/12+.26,-.02);slab(F,-.018,.018,-.006,.006,0,.018,.002,mat=LAMP if i%3 else TEAL)
    o=TAU/16;block(8,.13,-.62,.145,-.22,5,o,length=(.05,.12),navy=0,h=(.003,.014),rib=.012);block(8,.145,-.22,.20,-.09,2,o,length=(.05,.12),navy=0,h=(.003,.014),rib=.012);block(8,.22,-.86,.15,-.62,3,o,length=(.05,.13),navy=0,h=(.003,.014),rib=.014)
    for k in range(8):
        t=o+(k+.5)*TAU/8;F=out(.138,t,-.55)
        if k%2: tline(F,[(0,.0),(0,.26)],.0035,.022)
        else:
            e=pol(1,t);u=e*.27+[0,0,-.88];v=e*.155+[0,0,-.60];d=unit(v-u);m=np.array([-e[1],e[0],0]);n=np.cross(m,d);n=n if n@e>0 else -n;slab(frame(u,m,d,n),-.045,.045,0,np.linalg.norm(v-u),-.09,.022,.012,2,2,HULL,ST(.12,.18));slab(frame(u,m,d,n),-.018,.018,.10,.14,0,.030,.004,mat=LAMP);slab(F,-.02,.02,.10,.13,0,.022,.004,mat=LAMP)
    lathe([(.0,-.92),(.27,-.92),(.285,-.90),(.285,-.88),(.24,-.86)],HULL,48,ST(.11,.14));P['Stem']=take();T['Stem']=[at([0,0,.12])@np.diag([1.1,1.1,1.28,1.])]
    freighter(FL(),1.,lambda a=1:ST(.24*a,.42*a));P['Ship']=take();T['Ship']=[at(pol(.80,t,.075),.46,np.stack([pol(1,t+.0+d),pol(1,t+d+TAU/4),Z],1)) for t,d in ((-.55,.35),(2.5,1.9))];return P,T
def reactor():
    P={};T={};n=12;o=TAU/24
    block(n,1.0,0,.98,.05,1,o,length=(.12,.26),navy=0,h=(.003,.014),rib=.0);block(n,.98,.05,.80,.15,2,o,length=(.12,.26),navy=0,h=(.003,.014),rib=.016);deck(n,.80,.15,4,o)
    for k in range(n):
        S_,w,L=side(n,k,1.0,0,.98,.05,o)
        if k%3==0: slab(S_,-w*.6,w*.6,.012,.026,0,.022,.004,1,1,HULL,ST(.03,.05));slab(S_,-w*.55,w*.55,.015,.023,.01,.025,.001,1,1,TEAL)
        if k%3==1:
            for u in (-.5,.5): F=FR(pol(.9,o+(k+.5)*TAU/n,.0),Z,pol(1,o+(k+.5)*TAU/n));slab(F,-.12,.12,u*w*2*.7-.05,u*w*2*.7+.05,0,.12,.02,1,1,HULL,ST(.12,.18))
    P['Base']=take();T['Base']=[at()]
    ball([0,0,0],.19,GLASS,(1,1,1),40,14,0.,math.pi/2,2.);lathe([(.235,-.06),(.235,.02),(.215,.045),(.195,.045),(.19,.0)],HULL,40,ST(.12,.15))
    for z in (.10,.155): q=math.sqrt(.19**2-z*z)+.0015;t=np.linspace(0,TAU,41);tube(np.stack([q*np.cos(t),q*np.sin(t),np.full(41,z)],1),.003,4,HULL,ST(.2,.3)+2)
    for i in range(4): t=np.linspace(.2,math.pi/2-.05,12);q=i*TAU/4+.4;tube(np.stack([.1915*np.cos(t)*math.cos(q),.1915*np.cos(t)*math.sin(q),.1915*np.sin(t)],1),.003,4,HULL,ST(.2,.3)+2)
    for i in range(7):                                       # the guard round its outer side
        t=(i-3)*.42;F=out(.225,t,0);slab(F,-.043,.043,-.08,.075-.006*abs(i-3)**2*.8,-.02,.035,.012,1,1,HULL,ST(.12,.2));slab(F,-.02,.02,.0,.03,.02,.043,.004,mat=HULL,c=ST(.2,.3)) if i%2 else slab(F,-.022,.022,.012,.020,.02,.040,.001,mat=TEAL)
    P['Tank']=take();T['Tank']=RO(4,.565,.16,TAU/8)
    lathe([(.33,.14),(.33,.19),(.24,.22),(.20,.30)],TECH,56,k=1.6);cover([(.33,.145),(.33,.188)],1,h=(.004,.014),length=(.06,.13),navy=0,step=.03);cover([(.328,.192),(.245,.219)],1,h=(.003,.012),length=(.06,.13),navy=0,step=.03)
    torus(.255,.095,TECH,z=.34,k=1.6)
    for i in range(12):
        t=i*TAU/12;w=TAU/12/2-.012
        for b0,b1 in ((-.95,-.30),(-.26,.26),(.30,.95),(1.0,1.75)):
            glow=b0==-.26 and i%3!=1;u,v=np.meshgrid(np.linspace(-w,w,5),np.linspace(b0+.02,b1-.02,5),indexing='ij')
            if glow: torus(.255,.095,EMBER,(1,1,1),t-w,t+w,6,4,.34,b0+.08,b1-.08,.6,.004)
            S_=lambda a,b,h,t=t:np.stack([(.255+(.095+h)*np.cos(b/.095))*np.cos(t+a/.34),(.255+(.095+h)*np.cos(b/.095))*np.sin(t+a/.34),.34+(.095+h)*np.sin(b/.095)],-1)
            if glow: slab(S_,-w*.34,w*.34,b0*.095,b0*.095+.007,-.01,.012,.003,5,1,HULL,ST(.15,.25));slab(S_,-w*.34,w*.34,b1*.095-.007,b1*.095,-.01,.012,.003,5,1,HULL,ST(.15,.25))
            else: slab(S_,-w*.34,w*.34,(b0+.02)*.095,(b1-.02)*.095,-.01,rnd(.004,.012),.005,5,4,HULL,ST(.10,.17))
    C=[(.135,.25),(.135,.88),(.145,.89),(.145,.93),(.125,.95),(.10,.95),(.095,.90),(.0,.90)];lathe(C,TECH,48,k=1.6);cover([(.136,.40),(.136,.87)],4,h=(.003,.012),length=(.07,.16),navy=0,step=.02);lathe([(.146,.892),(.146,.928)],EMBER,48,k=.8);lathe([(.12,.948),(.10,.952),(.092,.91),(.0,.905)],EMBER,40,k=.8)
    for i in range(16): t=i*TAU/16;slab(out(.146,t,.91),-.006,.006,-.022,.022,-.01,.010,.003,1,1,HULL,ST(.15,.25))
    for t in np.arange(4)*TAU/4+.5: tline(out(.149,t,.42),[(0,0),(0,.20),(.02,.23),(.02,.40)],.003,.006)
    [slab(out(.149,t,.80),-.03,.03,-.006,.006,-.01,.008,.002,2,1,EMBER) for t in np.arange(4)*TAU/4+1.2]
    for t in np.arange(8)*TAU/8+.2: slab(FR(pol(.52,t,.165),Z,pol(1,t)),-.16,.16,-.018,.018,-.01,.02,.006,2,1,HULL,ST(.14,.2))
    P['Core']=take();T['Core']=[at()];return P,T
def solar():
    P={};T={};o=TAU/8
    block(4,.150,.0,.135,.12,1,o,length=(.05,.1),navy=0,rib=.012);block(4,.112,.12,.112,.80,6,o,length=(.05,.12),navy=0,h=(.003,.012),rib=.012);block(4,.165,.80,.165,1.0,2,o,length=(.05,.12),navy=0,h=(.003,.012),rib=.016)
    slab(FL(1.0),-.115,.115,-.115,.115,-.01,.018,.012,1,1,HULL,ST(.12,.16));lathe([(.09,1.015),(.09,1.04),(.075,1.05)],HULL,32,ST(.15,.2));ball([0,0,1.135],.100,EMBER,(1,1,1),32,16,k=1.2)
    for i in range(6): t=np.linspace(-1.2,1.35,16);q=i*TAU/6;tube(np.stack([.1025*np.cos(t)*math.cos(q),.1025*np.cos(t)*math.sin(q),1.135+.1025*np.sin(t)],1),.0032,5,GOLD,(2.8,2.8,2.8))
    for z in (-.04,.045): q=math.sqrt(.1025**2-z*z);t=np.linspace(0,TAU,33);tube(np.stack([q*np.cos(t),q*np.sin(t),np.full(33,1.135+z)],1),.0032,5,GOLD,(2.8,2.8,2.8))
    rod(FL(1.232),[(.022,-.006),(.02,.008),(.008,.014),(.004,.05)],12,GOLD,(1,1,1))
    for k in range(4):
        t=k*TAU/4;S_=out(.080,t,.12);tline(S_,[(-.03,.05),(-.03,.36),(.02,.42),(.02,.60)],.0028,.014) if k%2==0 else [slab(S_,-.04,.04,v,v+.02,0,.018,.004,mat=HULL,c=ST(.05,.1)) for v in np.arange(.08,.6,.045)]
        for u in (-.055,.055): bolts(out(.118,t,.90),[(u*1.4,.07),(u*1.4,-.07)],.007,.026)
        plate(out(.118,t,.90),ngon(8,.05,TAU/16),0,.022,.01,.005,HULL,ST(.12,.2),1.);rod(out(.118,t,.90),[(.03,.0),(.03,.028),(.02,.032)],16,TECH,(1,1,1),k=3.)
        t2=t+TAU/8;e=pol(1,t2);m=pol(1,t2+TAU/4);slab(frame(e*.12,m,e,Z),-.045,.045,-.03,.15,-.0,.05,.016,1,1,HULL,ST(.12,.18));u=e*.25+[0,0,.04];v=e*.13+[0,0,.22];d=unit(v-u);n=np.cross(m,d);n=n if n@e>0 else -n;slab(frame(u,m,d,n),-.032,.032,0,np.linalg.norm(v-u),-.05,.015,.010,1,1,HULL,ST(.12,.18));slab(frame(u,m,d,n),-.012,.012,.05,.15,0,.021,.004,mat=TECH);bolts(frame(e*.24,m,e,Z),[(-.028,0),(.028,0)],.008,.062)
    slab(FL(0),-.16,.16,-.16,.16,0,.03,.02,1,1,HULL,ST(.10,.14))
    for s in (-1,1): F=FR([0,s*.115,.90],[0,s,0]);rod(F,[(.052,0),(.052,.05),(.04,.06),(.04,.12),(.056,.125),(.056,.16),(.04,.17)],20,HULL,ST(.12,.18))
    P['Mast']=take();T['Mast']=[at()]
    W_,H=.30,.47;F=FR([0,0,0],Z,X)                            # a panel: faces h, long side along u
    plate(F,np.array([[-H,-W_],[H,-W_],[H,W_],[-H,W_]]),-.035,.004,.02,.008,HULL,ST(.10,.14),1.);slab(F,-H+.035,H-.035,-W_+.035,W_-.035,.0,.012,.003,4,3,PAINT,(1,1,1),uvs=lambda a,b:np.stack([(a+H)/(2*H-.07)*1.25-.05,(b+W_)/(2*W_-.07)*.75-.044],1))
    for s in (-1,1):
        slab(F,-H,H,s*(W_-.017)-.017,s*(W_-.017)+.017,-.02,.026,.008,6,1,HULL,ST(.12,.17));slab(F,s*(H-.017)-.017,s*(H-.017)+.017,-W_,W_,-.02,.026,.008,1,4,HULL,ST(.12,.17))
        for t in (-1,1): q=np.array([s*(H-.035),t*(W_-.035)]);plate(lambda u,v,h,q=q:F(u+q[0],v+q[1],h),ngon(8,.062,TAU/16),-.045,.036,.012,.008,HULL,ST(.15,.22),1.);bolts(lambda u,v,h,q=q:F(u+q[0],v+q[1],h+.034),[(.018,.018),(-.018,-.018)],.006,.010)
        for u in np.linspace(-.3,.3,5): slab(F,u-.03,u+.03,s*W_-.004,s*W_+.010,-.02,.012,.004,1,1,HULL,ST(.15,.25))
        slab(F,-.10,.10,s*(W_+.004)-.004,s*(W_+.004)+.006,-.012,-.004,.001,2,1,TEAL)
    B=lambda u,v,h:F(u,-v,-h-.035);bricks(B,-H+.05,H-.05,-W_+.05,W_-.05,5,3,(.003,.012));slab(B,-H*.9,H*.9,-.025,.025,0,.03,.008,4,1,HULL,ST(.15,.2));slab(B,-.03,.03,-W_*.9,W_*.9,0,.034,.008,1,3,HULL,ST(.15,.2));slab(B,-.08,.08,-.08,.08,.01,.06,.012,1,1,HULL,ST(.12,.18))
    P['Panel']=take();c,s_=math.cos(-.95),math.sin(-.95);M=np.array([[c,0,s_],[0,1,0],[-s_,0,c]])@np.eye(3);M=np.stack([unit([-.42,0,.9]),-Y,unit([.9,0,.42])],1);T['Panel']=[at([.02,s*.59,.90],1,M) for s in (-1,1)]
    P['Arm']=(slab(FR([0,0,0],Z,Y),-.02,.09,-.03,.03,-.03,.03,.008,1,1,HULL,ST(.12,.18)),take())[1];T['Arm']=[at([0,s*.265,.90],1,np.stack([X,s*Y,s*Z],1)) for s in (-1,1)];return P,T
def drill():
    P={};T={};n=224;m=112;b=np.linspace(-math.pi/2,math.pi/2,m+1);a=np.linspace(0,TAU,n+1);D=np.array([[math.cos(i)*math.cos(j),math.cos(i)*math.sin(j),math.sin(i)] for j in a for i in b]);q=np.random.default_rng(5);k=q.normal(size=(46,3));k/=np.linalg.norm(k,axis=1)[:,None]
    wv=lambda:sum(np.sin(D@(q.normal(size=3)*f)+q.uniform(0,6))/f for f in (7,13,24,40));Dw=D+.42*np.stack([wv(),wv(),wv()],1);cell=np.sort(np.linalg.norm(Dw[:,None]-k[None],axis=2),axis=1);edge=cell[:,1]-cell[:,0];nn=sum(np.sin(D@(q.normal(size=3)*f)+q.uniform(0,6))/f for f in (3,4,6,8,11,15,20,26,34));lump=nn*.075;big=sum(np.sin(D@(q.normal(size=3)*2.2)+q.uniform(0,6)) for _ in range(4))
    crack=np.exp(-(edge/.045)**2)*np.clip((big+1.6)*1.5,0,1);r=.50*(1+lump*.75+np.clip(edge,0,.18)*.35-.05)-crack*.075;C=np.where((crack>.35)[:,None],[1.6,.7,.4],[1,1,1])*(.75+.25*np.clip(edge/.1,0,1))[:,None]
    v=D*r[:,None]*[1,1,.86];G.add(v,grid(n,m),np.stack([np.repeat(a/TAU*3,m+1),np.tile(b/3*3,n+1)],1),np.minimum(C,1.),PAINT,True);z=D*(r+crack*.075-.034)[:,None]*[1,1,.86];G.add(z,grid(n,m),np.stack([np.repeat(a/TAU*3,m+1),np.tile(b/3*3,n+1)],1),(1,1,1),EMBER,True)
    P['Rock']=take();T['Rock']=[at([0,0,-.62],1.24)]
    F=FL(0.);h=.50;plate(F,np.array([[-h,-h],[h,-h],[h,h],[-h,h]]),-.07,-.005,.05,.012,HULL,ST(.09,.12),1.)
    for i in range(4):
        for j in range(4):
            if (i in (1,2)) and (j in (1,2)): continue
            x,y=-h+.02+i*(2*h-.04)/4,-h+.02+j*(2*h-.04)/4;w=(2*h-.04)/4;bricks(F,x,x+w,y,y+w,int(R.integers(1,3)),int(R.integers(1,3)),(.002,.010))
    plate(F,ngon(4,.235*1.414,TAU/8),-.02,.018,.03,.008,HULL,ST(.12,.16),1.,hole=.10,deep=-.004);rod(F,[(.19,-.004),(.02,.002)],24,EMBER,(1,1,1));tline(F,[(-.45,-.27),(-.28,-.27),(-.27,-.45)],.0035,.013);tline(F,[(.45,.30),(.30,.30)],.0035,.013);tline(F,[(.32,-.45),(.32,-.34),(.45,-.30)],.0035,.013)
    for k in range(4):
        S_=out(h,k*TAU/4,-.04);[slab(S_,u-.09,u+.09,-.022,.022,-.01,.012,.005,2,1,HULL,ST()) for u in (-.36,-.12,.12,.36)];slab(S_,-.02,.02,-.012,.012,0,.016,.002,mat=LAMP)
        c=pol(h*1.29,k*TAU/4+TAU/8);rod(frame([c[0],c[1],-.0],X,Y,Z),[(.045,-.085),(.045,.012),(.032,.018)],16,HULL,ST(.15,.2));e=c*.72;tube([[e[0],e[1],-.06],[e[0]*.98,e[1]*.98,-.34]],.032,12,c=ST(.12,.18));rod(frame([e[0],e[1],-.1],X,Y,Z),[(.045,-.03),(.045,.03)],16,HULL,ST(.16,.22));tube([c*.93+[0,0,-.06],c*.66+[0,0,-.24]],.012,6,c=ST(.14,.2))
    L=lambda j,z:pol((.205-.150*z/.80)*1.414,j*TAU/4+TAU/8,z+.012);zs=[0,.17,.32,.45,.565,.665,.74,.80]
    for j in range(4):
        tube([L(j,0),L(j,.80)],.013,6,c=ST(.16,.2)+2)
        for u,v in zip(zs[:-1],zs[1:]): tube([L(j,u),L(j+1,v)],.0055,5,c=ST(.14,.18)+2);tube([L(j+1,u),L(j,v)],.0055,5,c=ST(.14,.18)+2);tube([L(j,v),L(j+1,v)],.008,5,c=ST(.16,.2)+2)
        slab(FR(L(j,0),Z,pol(1,j*TAU/4+TAU/8)),-.035,.035,-.035,.035,-.01,.025,.008,mat=HULL,c=ST(.15,.2))
    slab(FL(.81),-.085,.085,-.085,.085,-.0,.022,.008,1,1,HULL,ST(.14,.18));slab(FL(.832),-.055,.055,-.055,.055,-.0,.05,.012,1,1,HULL,ST(.12,.16));tube([[0,0,.88],[0,0,.905]],.03,12,c=ST(.14,.2));tube([[0,0,.90],[0,0,1.02]],.024,12,LAMP,(1,1,1));rod(FL(1.02),[(.03,0),(.03,.012),(.01,.03)],12,HULL,ST(.12,.18));[tube([pol(.028,t,.90),pol(.028,t,1.02)],.0035,4,c=(2.1,2.1,2.1)) for t in np.arange(4)*TAU/4]
    tube([[0,0,-.05],[0,0,.80]],.016,10,c=ST(.25,.3)+2);[rod(FL(z),[(.016,-.012),(.028,-.008),(.028,.008),(.016,.012)],12,HULL,ST(.2,.3),cap=False) for z in (.14,.30,.46,.62)];rod(FL(.10),[(.05,-.03),(.055,.0),(.055,.03),(.03,.045)],16,HULL,ST(.2,.26))
    F=FR([.36,.30,0],Z,X);slab(F,-.07,.07,-.075,.075,0,.15,.008,1,1,HULL,ST(.12,.17));slab(F,-.08,.08,-.085,.085,.145,.165,.006,1,1,HULL,ST(.15,.2));slab(out(0,0,0),0,.001,0,.001,0,.001) if 0 else None;S_=frame([.431,.30,.075],Y,Z,X);slab(S_,-.05,.05,-.035,.045,0,.008,.004,1,1,HULL,ST(.05,.08));slab(S_,-.04,.04,-.0,.035,.002,.010,.002,1,1,LAMP)
    for (x,y),w in (((-.38,.36),.05),((-.36,-.38),.045),((.40,-.12),.04)): rod(frame([x,y,0],X,Y,Z),[(w,0),(w,.09),(w*.8,.10)],16,HULL,ST(.15,.2));tube([[x,y,.10],[x,y,.14],[x*.7,y*.7,.14],[x*.7,y*.7,.0]],.007,6,c=ST(.2,.25)+2)
    clutter(lambda u,v,h:FL()(u,v,h+.008),(-.44,-.28),(-.2,.2),10,(.02,.05),(.01,.04),.18);t=[[-h*.97,-h*.97],[h*.97,-h*.97],[h*.97,h*.97],[-h*.97,h*.97],[-h*.97,-h*.97]]
    for (x0,y0),(x1,y1) in zip(t[:-1],t[1:]): [tube([[x0,y0,z],[x1,y1,z]],.003,4,c=ST(.25,.3)+2) for z in (.05,.085)];[tube([[x0+(x1-x0)*s,y0+(y1-y0)*s,-.01],[x0+(x1-x0)*s,y0+(y1-y0)*s,.087]],.0035,4,c=ST(.25,.3)+2) for s in np.arange(8)/8]
    P['Rig']=take();T['Rig']=[at([0,0,0],1,np.array([[math.cos(TAU/8),-math.sin(TAU/8),0],[math.sin(TAU/8),math.cos(TAU/8),0],[0,0,1]]))];return P,T
def shipyard():
    P={};T={};L=.98;w=.30;F=FL(0)
    slab(F,-L,L,-w-.02,w+.02,-.06,-.012,.01,6,2,HULL,ST(.08,.1));bricks(F,-L+.02,L-.02,-w,w,9,5,(.002,.010));[tline(F,[(-L+.1,y),(L-.15,y)],.003,.014,LAMP if abs(y)<.2 else TEAL) for y in (-.18,.18)]
    for s in (-1,1):
        o=np.array([0,s*w,0]);up=unit([0,s*.12,.17]);n=np.cross(X,up);n=n if n[2]>0 else -n;A=frame(o,X,up,n);h=math.hypot(.12,.17);slab(A,-L,L,-.01,h,-.05,-.01,.01,8,1,HULL,ST(.08,.1));bricks(A,-L+.02,L-.02,.0,h,8,2,(.002,.012))
        B=frame([0,s*(w+.12),.17],X,Z,[0,-s,0]);slab(B,-L,L,-.005,.12,-.06,-.012,.012,8,1,HULL,ST(.08,.11));bricks(B,-L+.02,L-.02,.0,.115,10,1,(.002,.014))
        for x in np.arange(-.88,.95,.2): slab(B,x-.016,x+.016,-.01,.118,-.02,.030,.008,1,1,HULL,ST(.14,.2));slab(A,x-.016,x+.016,.0,h,-.02,.028,.008,1,2,HULL,ST(.14,.2));slab(B,x+.05,x+.13,.05,.058,0,.018,.001,1,1,TEAL) if x<.8 else None
        slab(FR([0,s*(w+.15),.29],Z,X),-L,L,-.055,.055,-.02,.018,.012,10,1,HULL,ST(.11,.15));C=frame([0,s*(w+.205),.0],X,Z,[0,s,0]);D=C;slab(C,-L,L,.0,.30,-.05,-.008,.012,8,1,HULL,ST(.08,.11));bricks(C,-L+.01,L-.01,.01,.29,9,3,(.002,.016))
        for x in np.arange(-.8,.9,.4): slab(C,x-.03,x+.03,-.03,.30,-.01,.045,.014,1,2,HULL,ST(.12,.17));slab(C,x+.12,x+.24,.20,.21,0,.022,.002,1,1,TEAL) if x<.7 else None;slab(C,x+.08,x+.12,.06,.14,0,.02,.004,mat=TECH)
        [lamp([x,s*(w+.15),.308],.008,LAMP) for x in np.arange(-.9,.95,.3)];slab(frame([0,s*(w+.10),-.02],X,[0,s,0],-Z),-L*.95,L*.95,-.12,.10,-.02,.02,.01,4,1,HULL,ST(.08,.1))
    slab(frame([L-.0,0,.0],Y,Z,X),-w-.02,w+.02,-.06,.03,-.03,.012,.01,4,1,HULL,ST(.12,.16));slab(frame([-L,0,.12],-Y,Z,-X),-w-.12,w+.12,-.16,.16,-.04,.012,.012,4,2,HULL,ST(.10,.14));bricks(frame([-L+.03,0,.10],Y,Z,X),-w-.05,w+.05,-.09,.16,6,2,(.0,.012))
    P['Tub']=take();T['Tub']=[at()]
    q=[(-(w+.15),.30),(-(w+.15),.62),(-(w+.05),.72),(w+.05,.72),(w+.15,.62),(w+.15,.30)]
    for a,b in zip(q[:-1],q[1:]):
        a,b=np.array([0,*a]),np.array([0,*b]);d=unit(b-a);n=np.cross(X,d);n=n if n@(np.array([0,0,.4])-a)<0 else -n;l=np.linalg.norm(b-a);S_=frame(a,X,d,n);slab(S_,-.065,.065,-.012,l+.012,-.05,.045,.014,1,3,HULL,ST(.10,.14));m=max(1,round(l/.13));[slab(S_,-.05,.05,l*i/m+.005,l*(i+1)/m-.005,.03,rnd(.048,.058),.006,1,1,HULL,ST()) for i in range(m)]
        for s in (-1,1): E=frame(a,d,n,s*X);slab(E,.0,l,-.03,.03,.05,.072,.006,3,1,HULL,ST(.12,.17));slab(E,l*.15,l*.85,-.008,.008,.06,.0745,.001,2,1,TEAL) if l>.2 else None
        slab(frame(a,X,d,-n),-.03,.03,l*.08,l*.92,.045,.054,.003,1,3,TECH)
    for s in (-1,1): slab(FR([0,s*(w+.15),.30],Z,X),-.10,.10,-.075,.075,-.01,.05,.016,1,1,HULL,ST(.12,.17));bolts(FR([0,s*(w+.15),.35],Z,X),[(-.08,.05),(.08,.05),(-.08,-.05),(.08,-.05)],.008,.014)
    P['Gantry']=take();T['Gantry']=[at([-.08,0,0]),at([-.62,0,0])]
    YE=lambda a=.55,b=.8:np.array([1.,.52,.10])*rnd(a,b)
    for x in (-.08,-.62): slab(FR([x,0,.768],Z,X),-.02,.02,-w,w,-.01,.018,.005,1,4,HULL,ST(.2,.3))
    x0=-.08
    for s in (-1,1): slab(FR([x0+s*.05,.02,.80],Z,Y),-.38,.34,-.018,.018,-.012,.050,.006,6,1,HULL,YE());[slab(FR([x0+s*.069,y,.82],[s,0,0],Y),-.03,.03,-.016,.016,-.002,.004,.002,mat=HULL,c=ST(.04,.07)) for y in np.arange(-.30,.36,.09)]
    for y in np.arange(-.34,.36,.10): slab(FR([x0,y,.80],Z,X),-.05,.05,-.007,.007,.0,.04,.004,mat=HULL,c=YE(.4,.6))
    for y in (-.22,.20): slab(FR([x0,y,.775],Z,X),-.085,.085,-.045,.045,-.01,.03,.01,1,1,HULL,YE());[rod(FR([x0+s*.06,y,.785],[0,1,0]),[(.018,-.055),(.018,.055)],12,HULL,ST(.06,.09)) for s in (-1,1)]
    F=FR([x0,-.20,.84],Z,X);slab(F,-.075,.075,-.075,.075,0,.10,.012,1,1,HULL,YE());slab(F,-.055,.077,-.05,.05,.04,.085,.004,1,1,TECH);slab(F,-.06,.06,-.06,.06,.098,.116,.006,mat=HULL,c=YE(.5,.7));lamp([x0,-.20,.957],.009,LAMP);clutter(FR([x0,.12,.845],Z,X),(-.045,.045),(-.12,.15),9,(.02,.05),(.01,.04),.2)
    [tube([[x0+s*.02,.08,.80],[x0+s*.02,.08,.42]],.0028,4,c=(2.05,2.05,2.05)) for s in (-1,1)];slab(FR([x0,.08,.40],Z,X),-.045,.045,-.02,.02,0,.03,.006,mat=HULL,c=YE())
    P['Crane']=take();T['Crane']=[at()]
    WH=lambda a=.55,b=.85:np.array([1,.98,.94])*rnd(a,b);S_=lambda sc,h0,h1,c:plate(FL(0),np.array([[-.42,-.10],[-.30,-.30],[-.02,-.30],[.52,-.045],[.52,.045],[-.02,.30],[-.30,.30],[-.42,.10]])*sc,h0,h1,.012,.010,HULL,c,1.2)
    S_(1.,.09,.125,WH());S_(.86,.12,.155,WH());S_(.62,.15,.20,WH());S_(.95,.07,.10,ST(.1,.15))
    for s in (-1,1):
        for _ in range(34): x=rnd(-.32,.25);y=s*rnd(.03,.26)*(1-(x+.3)/.9);box(FL(0),x,y,.12,rnd(.16,.18)+(.05 if abs(y)<.13 else 0),rnd(.02,.07),rnd(.012,.032),ch=.003,c=WH(.4,.85) if R.random()<.7 else ST(.08,.15))
        slab(FL(0),-.25,.0,s*.302-.006,s*.302+.006,.10,.118,.002,3,1,TEAL);slab(FL(0),-.28,-.10,s*.21-.02,s*.21+.02,.14,.168,.005,2,1,HULL,np.array([.75,.28,.05])*.8);nozzle(FR([-.36,s*.085,.16],-X),0,0,.062,.20)
    plate(lambda u,v,h:np.stack([u,v,h+.20-(u-.05)*.18],-1),np.array([[.0,-.045],[.26,-.022],[.26,.022],[.0,.045]]),-.02,.035,.01,.012,TECH,(1,1,1),2.);[tube([[x,s*.16,.0],[x,s*.16,.10]],.012,8,c=ST(.2,.3)) for x in (-.2,.12) for s in (-1,1)];spikes(FR([.52,0,.11],X),.09,3,.3)
    P['Ship']=take();T['Ship']=[at([.30,0,-.0],1.0*1.22,np.diag([-1,-1,1.]))];return P,T
def grid_():
    P={};T={};n=8;o=TAU/16
    block(n,1.0,0,1.0,.07,1,o,length=(.14,.3),navy=0,h=(.003,.014),rib=.016);block(n,1.0,.07,.60,.33,4,o,length=(.10,.26),navy=0,h=(.003,.014),rib=.026);deck(n,.60,.33,3,o,hole=.3)
    for k in range(n):
        S_,w,L=side(n,k,1.0,.07,.60,.33,o)
        if k==7: slab(S_,-w*.72,w*.72,.02,.16,-.01,.05,.016,2,2,HULL,ST(.12,.16));slab(S_,-w*.64,w*.64,.05,.12,.03,.053,.004,2,1,TECH);slab(S_,-w*.70,w*.70,.13,.17,.0,.075,.012,2,1,HULL,ST(.14,.2))
        elif k%2==0: D=frame(pol(.93,o+(k+.5)*TAU/n,0),[-math.sin(o+(k+.5)*TAU/n),math.cos(o+(k+.5)*TAU/n),0],Z,pol(1,o+(k+.5)*TAU/n));slab(D,-.17,.17,0,.20,-.25,.03,.03,2,2,HULL,ST(.12,.17));slab(D,-.11,.11,0,.135,.02,.034,.005,1,1,HULL,(.02,.02,.022));slab(D,-.10,.10,.0,.125,.025,.038,.003,2,2,TECH);slab(D,-.10,.10,.145,.155,.02,.036,.002,1,1,TEAL)
        else: tline(S_,[(-w*.4,.10),(-w*.1,.10),(0,.18),(0,.30)],.0045,.020)
        slab(S_,w*.30,w*.44,L-.09,L-.075,0,.022,.002,mat=TEAL);[box(S_,rnd(-.5,.5)*w,rnd(.05,L-.05),0,rnd(.015,.03),rnd(.03,.09),rnd(.02,.05),ch=.005,c=ST(.12,.2)) for _ in range(4)]
    P['Base']=take();T['Base']=[at()]
    lathe([(.46,.32),(.46,.36),(.43,.38),(.38,.58),(.40,.59),(.40,.615),(.36,.63),(.0,.63)],TECH,72,k=1.4);cover([(.461,.322),(.461,.358)],1,h=(.004,.016),length=(.08,.18),navy=0,step=.04);cover([(.43,.382),(.381,.578)],3,h=(.003,.016),length=(.08,.2),navy=0,step=.03);torus(.425,.0095,CORE,(1,1,1),n=96,m=8,z=.604);[slab(out(.40,t,.604),-.012,.012,-.016,.016,-.01,.038,.005,mat=HULL,c=ST(.2,.3)) for t in np.arange(12)*TAU/12]
    [tline(out(.408+0*t,t,.44),[(0,-.03),(0,.03),(.05,.07)],.003,.012) for t in np.arange(6)*TAU/6+.6]
    D=[(.30*math.cos(b),.63+.05+.27*math.sin(b)) for b in np.linspace(0,1.42,9)];lathe([(.33,.625),(.33,.655),(.305,.665),(.30,.68)],HULL,64,ST(.12,.15));lathe(D+[(.0,.952)],TECH,64,k=1.4);cover(D[:5],2,h=(.004,.014),length=(.08,.2),navy=0,step=.03);cover(D[4:8],2,h=(.004,.014),length=(.10,.22),navy=0,step=.03);rod(FL(.945),[(.085,-.01),(.085,.008),(.07,.014)],24,HULL,ST(.14,.2))
    F=FR([.24,0,.74],X);slab(F,-.09,.07,-.075,.075,-.1,.055,.02,2,2,HULL,ST(.12,.17));tube([[.28,0,.745],[.36,0,.75]],.040,14,c=ST(.12,.16));tube([[.34,0,.748],[.60,0,.768]],.026,14,c=ST(.14,.18));tube([[.57,0,.766],[.63,0,.770]],.036,14,c=ST(.1,.14));ball([-.1,-.24,.80],.03,HULL,ST(.2,.3),12,8)
    for s in (-1,1):
        y=s*.085;F=FR([.40,y,.44],X);slab(F,-.075,.075,-.075,.075,-.08,.09,.018,2,2,HULL,ST(.12,.17));slab(F,-.05,.05,-.05,.05,.08,.12,.014,1,1,HULL,ST(.15,.2));tube([[.50,y,.44],[.60,y,.425]],.042,16,c=ST(.10,.14));tube([[.58,y,.428],[.92,y,.377]],.030,16,c=ST(.14,.18));tube([[.86,y,.386],[.95,y,.3725]],.041,16,c=ST(.10,.14));tube([[.945,y,.3732],[.952,y,.372]],.020,12,LAMP,(1,1,1));[tube([[x,y,.428-(x-.58)*.15],[x+.02,y,.425-(x-.58)*.15]],.037,16,c=ST(.12,.2)) for x in (.66,.72,.78)]
    mast(-.2,.2,.62,.30,.004);mast(-.26,.1,.62,.2,.003);P['Tower']=take();T['Tower']=[at()];return P,T
def turret_():
    P={};T={};n=8;o=TAU/16;block(n,.98,0,.98,.045,1,o,length=(.2,.36),navy=0,h=(.003,.012),rib=.012);block(n,.98,.045,.90,.085,1,o,length=(.2,.36),navy=0,h=(.003,.012),rib=.014);deck(n,.90,.085,3,o,hole=.42)
    for k in range(n):
        t=o+k*TAU/n;bolts(FL(.095),[pol(.86,t)[:2]],.014,.02);S_,w,L=side(n,k,.98,.045,.90,.085,o);bolts(S_,[(u*w,.045) for u in (-.8,-.4,0,.4,.8)],.008,.02);t+=TAU/16;tline(FR(pol(.68,t,.10),Z,pol(1,t)),[(-.08,0),(.10,0)],.004,.012) if k%2 else None;[lamp(pol(.80,t+d,.10),.009,TEAL) for d in (-.1,.1)] if k%2==0 else None
    lathe([(.44,.085),(.44,.12),(.41,.13),(.40,.125)],HULL,72,ST(.12,.15));lathe([(.385,.12),(.385,.135),(.25,.33),(.27,.34),(.27,.365),(.0,.365)],HULL,72,ST(.18,.2));[bolts(FL(.12),[pol(.425,t)[:2]],.009,.016) for t in np.arange(20)*TAU/20]
    for i in range(16): t=i*TAU/16;e=pol(1,t);u=e*.385+[0,0,.135];v=e*.255+[0,0,.325];d=unit(v-u);m=pol(1,t+TAU/4);q=np.cross(m,d);q=q if q@e>0 else -q;S_=frame(u,m,d,q);slab(S_,-.010,.010,.0,.23,-.01,.016,.005,1,2,HULL,ST(.2,.3));slab(lambda a,b,h,S_=S_:S_(a+.055*(1-b/.40),b,h),-.003,.003,.05,.18,-.0,.006,.001,mat=TEAL) if i%2 else None
    P['Foot']=take();T['Foot']=[at()]
    lathe([(.20,.36),(.20,.40),(.16,.41),(.16,.45),(.0,.45)],TECH,40,k=2.)
    for s in (-1,1): slab(FR([-.02,s*.13,.40],Z,X),-.12,.12,-.035,.035,-.02,.16,.02,1,1,HULL,ST(.12,.17));rod(FR([-.02,s*.165,.50],[0,s,0]),[(.055,-.01),(.055,.02),(.03,.03)],18,HULL,ST(.16,.22));tube([[-.12,s*.10,.38],[.12,s*.07,.50]],.014,8,c=ST(.25,.3))
    B=np.array([[-.42,-.17],[.20,-.17],[.26,-.10],[.26,.10],[.20,.17],[-.42,.17]]);F=FL(.50);plate(F,B,0,.20,.03,.02,HULL,ST(.10,.13),1.);plate(F,B*[.92,.8]+[-.02,0],.19,.235,.03,.02,HULL,ST(.11,.15),1.);bricks(lambda u,v,h:F(u,v,h+.235),-.40,.18,-.115,.115,4,2,(.003,.012));tline(lambda u,v,h:F(u,v,h+.24),[(-.35,.0),(-.1,.0),(-.05,.04),(.15,.04)],.0035,.013)
    for s in (-1,1):
        Q=np.array([[-.44,0],[.10,0],[.20,.06],[.20,.13],[.14,.18],[-.38,.18],[-.44,.12]]);Q=Q if s>0 else (Q*[1,-1])[::-1];Q=Q+[0,s*.18];F=FL(.485);plate(F,Q,0,.175,.02,.02,HULL,ST(.11,.15),1.);S_=frame([-.13,s*.36,.575],X,Z,[0,s,0]);bricks(S_,-.24,.24,-.07,.07,3,2,(.0,.010));bolts(S_,[(u,v) for u in (-.22,0,.22) for v in (-.055,.055)],.008,.018);slab(S_,-.16,-.04,-.008,.008,0,.016,.002,mat=TEAL);slab(frame([.20,s*.275,.575],Y,Z,X),-.035,.035,-.03,.03,-.01,.012,.004,mat=TECH);bolts(FL(.66),[(u,s*v) for u in (-.36,-.1,.08) for v in (.22,.32)],.009,.012)
        y=s*.085;z=.60;A=lambda x:np.array([x,y,z-(x-.2)*.035]);tube([A(.22),A(.33)],.068,20,c=ST(.10,.14));[tube([A(x),A(x+.016)],.078,20,c=ST(.16,.24)) for x in (.25,.285,.32)];tube([A(.30),A(1.0)],.043,20,c=ST(.12,.15));tube([A(.96),A(1.07)],.056,20,c=ST(.10,.13));[tube([A(x),A(x+.012)],.060,20,c=ST(.16,.24)) for x in (.97,1.045)];tube([A(1.066),A(1.073)],.038,16,TEAL,(1,1,1));tube([A(.36)+[0,0,.052],A(.80)+[0,0,.050]],.010,6,c=ST(.2,.26));tube([A(.35)+[0,s*.05,-.03],A(.6)+[0,s*.046,-.02]],.013,8,c=ST(.2,.26))
    slab(frame([.26,0,.575],Y,Z,X),-.17,.17,-.06,.09,-.05,.004,.01,3,1,TECH);slab(frame([-.43,0,.60],-Y,Z,-X),-.14,.14,-.07,.08,-.03,.02,.012,1,1,TECH);[slab(frame([-.44,0,.60],-Y,Z,-X),u-.012,u+.012,-.06,.07,0,.04,.006,mat=HULL,c=ST(.14,.2)) for u in np.linspace(-.12,.12,6)]
    tube([[-.28,.06,.73],[-.28,.06,.82]],.016,10,c=ST(.2,.26));rod(FL(.73),[(.045,0),(.045,.02),(.03,.03)],16,HULL,ST(.15,.2),-.28,.06);D=FR([-.28,.06,.82],unit([.25,0,1]));rr=np.linspace(.01,.15,8);rod(D,[(r,.018+r*r*1.6) for r in rr[::-1]],32,HULL,ST(.16,.2));rod(D,[(.02,-.005)]+[(r,.008+r*r*1.6) for r in rr[2:]]+[(.153,.045),(.153,.056),(.148,.055)],32,HULL,ST(.12,.16),cap=False);rod(D,[(.012,.0),(.008,.08),(.014,.085),(.004,.10)],10,HULL,ST(.25,.3));rod(FL(.73),[(.03,0),(.03,.04),(.02,.045)],14,HULL,ST(.15,.2),-.34,-.08);lamp([-.34,-.08,.775],.01,TEAL);mast(-.38,.1,.73,.16,.003)
    P['Head']=take();T['Head']=[at([0,0,-.06],1.14)];return P,T
def portal():
    P={};T={};up=.0                                           # the ring stands: its axis is x; built lying (axis z), then set up
    lathe([(.70,-.12),(.92,-.12),(.96,-.08),(.96,.08),(.92,.12),(.70,.12),(.67,.09),(.67,-.09),(.70,-.12)],TECH,96,k=1.6)
    for s in (-1,1): cover([(.90,.121),(.705,.121)] if s>0 else [(.705,-.121),(.90,-.121)],1,h=(.003,.012),length=(.10,.2),navy=0,step=.04);torus(.690,.008,ROSE,n=96,m=8,z=s*.122)
    for i in range(48): t=i*TAU/48;F=frame(pol(.67,t),[math.sin(t),-math.cos(t),0],Z,-pol(1,t));slab(F,-.036,.036,-.07,.07,-.01,.008,.004,1,1,HULL,ST(.08,.13)) if i%4 else (slab(F,-.03,.03,-.075,.075,-.01,.022,.006,1,1,HULL,ST(.14,.2)),slab(F,-.006,.006,-.05,.05,.01,.026,.002,mat=ROSE))
    P['Ring']=take();up=np.array([[0,0,1.],[1,0,0],[0,1,0]]);T['Ring']=[at(M=up)]
    w=.17;Q=[(.76,-.17),(.99,-.17),(1.05,-.11),(1.05,.11),(.99,.17),(.76,.17)]     # a clamp: over the rim
    for (a,b),(c,d) in zip(Q[:-1],Q[1:]):
        p,q=np.array([a,0,b]),np.array([c,0,d]);dd=unit(q-p);nn=np.cross(Y,dd);nn=nn if nn@(p-np.array([.8,0,0]))>=-1e-6 and nn@((p+q)/2-np.array([.85,0,0]))>0 else -nn;l=np.linalg.norm(q-p);S_=frame(p,Y,dd,nn);slab(S_,-w,w,-.004,l+.004,-.05,.006,.012,2,1,HULL,ST(.11,.14));slab(S_,-w*.8,w*.8,l*.12,l*.88,0,.020,.008,2,1,HULL,ST(.11,.17));bolts(lambda u,v,h:S_(u,v,h+.018),[(-w*.66,l*.5),(w*.66,l*.5)],.010,.014)
        if l>.2: slab(S_,-.045,.045,l*.25,l*.6,.01,.030,.006,1,1,HULL,ST(.14,.2))
    slab(frame([1.055,0,0],Y,Z,X),-.05,.05,-.05,.05,0,.035,.01,1,1,HULL,ST(.14,.2));slab(frame([1.055,0,0],Y,Z,X),-.03,.03,-.006,.006,.02,.040,.002,mat=TEAL)
    for s in (-1,1): slab(frame([.76,0,s*.165],Y,X*1.,Z*s),-w*.7,w*.7,-.05,.03,-.05,.010,.008,2,1,HULL,ST(.13,.18));slab(frame([.76,0,s*.165],Y,X*1.,Z*s),-w*.4,w*.4,-.034,-.024,0,.014,.002,2,1,ROSE)
    P['Clamp']=take();N_=14;T['Clamp']=[at(M=up)@m for m in RO(N_,0,0,TAU/N_/2)]
    u=np.linspace(0,TAU,65);rr=np.linspace(0,.675,14);v=np.array([[r*math.cos(a),r*math.sin(a),0] for a in u for r in rr]);uv=np.array([[.5+r/.675*.5*math.cos(a),.5+r/.675*.5*math.sin(a)] for a in u for r in rr])
    dz=np.tile(-.055*np.exp(-(rr/.28)**2),65);v1=v.copy();v1[:,2]=.02+dz;G.add(v1,grid(64,13)[:,::-1],uv,(1,1,1),SWIRL,True);v2=v.copy();v2[:,2]=-.02-dz;G.add(v2,grid(64,13),uv,(1,1,1),SWIRL,True)
    P['Swirl']=take();T['Swirl']=[at(M=up)]
    F=FL(-1.17);plate(F,np.array([[-.26,-.36],[.26,-.36],[.26,.36],[-.26,.36]]),0,.05,.04,.014,HULL,ST(.10,.14),1.);bricks(lambda u,v,h:F(u,v,h+.05),-.2,.2,-.30,.30,3,4,(.002,.010))
    for x in (-.21,.21):
        for y in (-.31,.31): rod(F,[(.055,-.02),(.055,.065),(.04,.075)],16,HULL,ST(.16,.22),x,y);a=np.array([x,y,-1.10]);b=np.array([x*.62,y*.72,-.93]);tube([a,b],.022,10,c=ST(.15,.2));slab(FR(b,Z,X),-.05,.05,-.05,.05,-.03,.03,.01,mat=HULL,c=ST(.15,.2))
    slab(FL(-1.12),-.13,.13,-.24,.24,0,.10,.025,2,2,HULL,ST(.11,.15));[slab(frame([s*.262,0,-1.145],Y*s,Z,X*s),-.12,.12,-.006,.006,0,.008,.002,mat=ROSE) for s in (-1,1)]
    P['Foot']=take();T['Foot']=[at()];return P,T
def network():
    P={};T={};lathe([(1.0,0),(1.0,.07),(.97,.095),(.93,.10),(.0,.10)],TECH,96,k=1.4);cover([(1.0,.003),(1.0,.068)],1,h=(.004,.018),length=(.10,.24),navy=0,step=.05);cover([(.965,.101),(.36,.101)],4,h=(.002,.012),length=(.12,.3),navy=0,step=.06)
    lathe([(.36,.10),(.36,.115),(.33,.118),(.33,.105)],HULL,64,ST(.15,.2));lathe([(.33,.106),(.24,.107)],ROSE,64,k=1.);lathe([(.24,.10),(.24,.13),(.21,.14),(.17,.14),(.165,.11),(.0,.11)],HULL,48,ST(.12,.16));lathe([(.16,.112),(.0,.113)],ROSE,40,k=1.)
    for i in range(12): t=i*TAU/12+.26;tline(FR(pol(.60,t,.108),Z,pol(1,t)),[(-.2,0),(.02,0),(.08,.05 if i%2 else -.05),(.25,.05 if i%2 else -.05)],.0032,.010,ROSE if i%2 else TEAL);slab(FR(pol(.345,t,.11),Z,pol(1,t)),-.03,.03,-.02,.02,0,.022,.006,mat=HULL,c=ST(.16,.22))
    P['Base']=take();T['Base']=[at()]
    r0,r1=.165,.085;o=TAU/8;block(4,.20,.0,.20,.06,1,o,length=(.05,.12),navy=0,h=(.003,.012),rib=.014);block(4,r0,.06,r1,.72,6,o,length=(.05,.13),navy=0,h=(.003,.013),rib=.014);block(4,.10,.72,.085,.77,1,o,length=(.05,.12),navy=0,h=(.003,.012),rib=.010)
    for k in range(4):
        S_,w,L=side(4,k,r0,.06,r1,.72,o);tline(S_,[(0,.05),(0,.30),(w*.3,.36),(w*.3,.60)],.0035,.018,ROSE if k==1 else TEAL)
        if k!=1: slab(S_,-w*.8,w*.8,-.02,.10,-.01,.035,.012,1,1,HULL,ST(.12,.17));slab(S_,-w*.4,w*.4,.02,.06,.02,.040,.004,mat=TECH)
    rod(FL(.77),[(.06,-.01),(.06,.02),(.045,.035),(.045,.05)],20,HULL,ST(.15,.2));ball([0,0,.875],.072,CORE,(1,1,1),28,14);[tube([pol(.052,t,.80),pol(.076,t,.84),pol(.078,t,.875)],.005,5,c=ST(.2,.26)+2) for t in np.arange(4)*TAU/4]
    P['Pylon']=take();T['Pylon']=RO(6,.80,.09,TAU/12)
    H=.42;torus(.295,.030,HULL,ST(.12,.15),z=H,k=1.);[slab(out(.322,t,H),-.05,.05,-.022,.022,-.01,.014,.006,2,1,HULL,ST(.12,.2)) for t in np.arange(18)*TAU/18];[slab(frame(pol(.268,t,H),[math.sin(t),-math.cos(t),0],Z,-pol(1,t)),-.05,.05,-.006,.006,-.004,.006,.002,2,1,ROSE) for t in np.arange(12)*TAU/12]
    for i in range(6): t=i*TAU/6+TAU/12;tube([pol(.32,t,H),pol(.69,t,H+.02)],.024,10,c=ST(.12,.17));[tube([pol(x,t,H+.004),pol(x+.02,t,H+.005)],.033,12,c=ST(.17,.24)) for x in (.37,.62)];slab(FR(pol(.335,t,H),Z,pol(1,t)),-.035,.03,-.045,.045,-.04,.04,.012,mat=HULL,c=ST(.12,.17))
    P['Cradle']=take();T['Cradle']=[at()];ball([0,0,.0],.235,ROSE,(1,1,1),48,24,k=1.6);P['Heart']=take();T['Heart']=[at([0,0,H])];return P,T
SW={'portal':{'rose':'violet'},'solar':{'paint':'solar'},'drill':{'paint':'rock'}};ALL={'grid':grid_,'turret':turret_}
if __name__=='__main__':
    tex,to,*ids=sys.argv[1:]
    for i in ids:
        G.__init__();parts,T=(ALL.get(i) or globals()[i])();print(i,'drawn',sum(len(d['f'])*2*len(T[n]) for n,d in parts.items()),'faces');finish(parts,tex,f'{to}/{i}.glb',{n:[W@m for m in t] for n,t in T.items()},ao=.14,samples=16,strength=.8,swap=SW.get(i,{}))
