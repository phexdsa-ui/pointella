# Two more bosses and the pirates' nest, after their pictures: python3 titans.py <textures folder> <out folder> <colossus walker nest>
# About two across, up is +z, the front is +x (the pages want it to +z: W). What moves is a part of its own, its joint at its 0,0,0.
from shipkit import *
WEAR[0]=1.35;IV=lambda a=.60,b=.80:np.array([1.,.90,.72])*rnd(a,b);DK=lambda a=.055,b=.11:np.array([.90,.95,1.05])*rnd(a,b);IRON=lambda a=.09,b=.17:np.array([1.,.88,.76])*rnd(a,b)
RED=lambda a=.30,b=.52:np.array([1.,.20,.13])*rnd(a,b);RUST=lambda a=.10,b=.22:np.array([1.,.62,.44])*rnd(a,b);GO=lambda a=.62,b=.85:np.ones(3)*rnd(a,b);V3=lambda *v:np.array(v,float)
def moved(M,fn):                                             # draws fn, then puts what it drew where M says
    n=len(G.v);r=fn()
    for i in range(n,len(G.v)): G.v[i]=G.v[i]@M[:3,:3].T+M[:3,3]
    return r
def flipped(d):                                              # a part's twin for the other side (y the other way)
    d={k:v.copy() for k,v in d.items()};d['v'][:,1]*=-1;n=len(d['f']);d['f']=d['f'][:,::-1].copy()
    for k,w in (('uv',2),('c',3)): d[k]=d[k].reshape(n,4,w)[:,::-1].reshape(-1,w).copy()
    return d
def hull_of(P):                                              # the planes of the body round these points
    P=np.asarray(P,float);N=[];D=[]
    for t in itertools.combinations(range(len(P)),3):
        a,b,c=P[list(t)];n=np.cross(b-a,c-a);l=np.linalg.norm(n)
        if l<1e-7: continue
        n/=l
        for n in (n,-n):
            if (P@n<=n@a+1e-5).all() and not any(np.linalg.norm(n-m)<1e-3 for m in N): N.append(n);D.append(n@a)
    return np.array(N),np.array(D)
def corners(N,D):
    V=[]
    for t in itertools.combinations(range(len(N)),3):
        A=N[list(t)]
        if abs(np.linalg.det(A))>1e-6:
            p=np.linalg.solve(A,D[list(t)])
            if (N@p<=D+1e-6).all() and not any(np.linalg.norm(p-w)<1e-5 for w in V): V.append(p)
    return np.array(V)
def true_(N,D,g=0.):                                         # without the planes that leave no face, or a sliver, once the edges are rolled by g
    N=np.asarray(N,float);D=np.broadcast_to(np.asarray(D,float),(len(N),)).copy()
    while True:
        V=corners(N,D-g);w=[];big=np.abs(V).max()
        for n,d in zip(N,D-g): q=V[np.abs(V@n-d)<1e-5];close=len(q)>2 and min(np.linalg.norm(a-b) for a,b in itertools.combinations(q,2))<.005;w.append(0 if len(q)<3 else np.linalg.svd(q-q.mean(0))[1][1]-close)
        for i in np.argsort(w):
            if w[i]>.004: return N,D
            N2,D2=np.delete(N,i,0),np.delete(D,i);V2=corners(N2,D2-g)
            if len(V2) and np.abs(V2).max()<big+.012: N,D=N2,D2;break
        else: return N,D
def cut2(p,n,d):                                             # the part of a flat shape where p.n < d
    o=[]
    for a,b in zip(p,np.roll(p,-1,0)):
        x,y=a@n-d,b@n-d
        if x<=0: o.append(a)
        if x*y<0: o.append(a+(b-a)*x/(x-y))
    return np.array(o)
def area(p): x,y=p.T;return abs((x*np.roll(y,-1)-np.roll(x,-1)*y).sum())/2
def deep(p): c=p.mean(0);e=np.roll(p,-1,0)-p;q=c-p;return np.min(np.abs(e[:,0]*q[:,1]-e[:,1]*q[:,0])/np.linalg.norm(e,axis=1))   # how far its middle is from its nearest side
def inside(p,q,m): e=np.roll(p,-1,0)-p;r=q-p;return ((e[:,0]*r[:,1]-e[:,1]*r[:,0])/np.linalg.norm(e,axis=1)>m).all()
def shards(p,A):                                             # a face as plates, cut along straight seams
    if area(p)<A or len(p)>8: return [p]
    w,v=np.linalg.eigh(np.cov(p.T));n=v[:,1]*math.copysign(1,v[:,1][0]+.01);a=rnd(-.12,.12);n=V3(n[0]*math.cos(a)-n[1]*math.sin(a),n[0]*math.sin(a)+n[1]*math.cos(a));d=p.mean(0)@n+rnd(-.12,.12)*math.sqrt(w[1])
    o=[cut2(p,n,d),cut2(p,-n,-d)];o=[q for q in o if len(q)>2];return [p] if len(o)<2 or min(map(deep,o))<.018 else shards(o[0],A)+shards(o[1],A)
def tidy(p): return np.array([a for a,b in zip(p,np.roll(p,1,0)) if np.linalg.norm(a-b)>.006])
def window(F,x,y,s):                                         # a small deep window in a dark frame; some are lit
    f=lambda u,v,h:F(u+x,v+y,h);w=s*rnd(.75,1.);slab(f,-w*1.4,w*1.4,-s*1.5,s*1.5,-.004,.0035,.002,c=IRON(.05,.09));lit=R.random()<.35
    slab(f,-w,w,-s*1.1,s*1.1,0,.0048,.0008,mat=LAMP if lit else HULL,c=(.006,.006,.008),edge=1);slab(f,-w*.12,w*.12,-s*1.1,s*1.1,0,.0062,.0006,c=IRON(.05,.09));slab(f,-w,w,-s*.12,s*.12,0,.0062,.0006,c=IRON(.05,.09))
def ladder(F,a,b,w=.012):                                    # rungs between two rails, on a face from a to b
    a,b=V3(*a),V3(*b);L=np.linalg.norm(b-a);d=(b-a)/L;n=V3(-d[1],d[0]);q=lambda t,s:F(np.array([a[0]+d[0]*t+n[0]*s]),np.array([a[1]+d[1]*t+n[1]*s]),np.array([.012]))[0]
    [tube([q(0,s),q(L,s)],.0022,4,c=IRON(.10,.16)+2) for s in (-w,w)];[tube([q(t,-w),q(t,w)],.0017,4,c=IRON(.10,.16)+2) for t in np.arange(.006,L,.013)]
def armour(P,col=IV,dark=None,openf=None,g=.012,rim=.011,h=.010,win=70,A=.030,edge=GOLD):   # a block of armour: gold along every edge, plates with seams, windows and bolts. P: its corners, or (N, D)
    N,D=true_(*(P if isinstance(P,tuple) else hull_of(P)),g);no=[i for i,n in enumerate(N) if openf and openf(n)];out=[]
    for i,(n,Q) in enumerate(rolled(N,D,g,edge,GO(.55,.72)+2 if edge==GOLD else IRON(.06,.09)+2,2,.6,no)):
        m=Q.mean(0);up=Z if abs(n[2])<.9 else X;x=unit(np.cross(up,n));y=np.cross(n,x);p=tidy(np.stack([(Q-m)@x,(Q-m)@y],1));F=frame(m,x,y,n);out.append((F,p,n));c=(dark and dark(n)) or col
        if len(p)<3 or deep(p)<rim*1.3+.004: continue
        if i in no: continue
        q0=tidy(inset(p,rim,1e-4,1)[::2]) if deep(p)>rim*2.2 else p
        for q in shards(q0,A):
            t=deep(q)
            if t<.008: continue
            plate(F,q,-.006,rnd(.6,1.)*h,min(.006,t*.3),.0025,HULL,c(),.8,.0014,m=1)
            for a in q:
                e=q.mean(0)-a;l=np.linalg.norm(e)
                if l>.05: rod(lambda u,v,z,b=a+e/l*.017:F(u+b[0],v+b[1],z+h*.8),[(.0032,-.004),(.0032,.0022),(.0018,.0036)],6,HULL,IRON(.12,.22))
            for _ in range(R.poisson(area(q)*win*1.8)):
                b=q.mean(0)+R.uniform(-1,1,2)*np.ptp(q,axis=0)/2
                if inside(q,b,.017): window(lambda u,v,z:F(u,v,z+h*.8),b[0],b[1],rnd(.0055,.008))
    return out
def side_(o,d): return max(o,key=lambda q:q[2]@unit(d))
def joint(o,ax,r,w,gold=True):                                # a round hinge across the axis ax, w to each side
    for s in (1,-1): F=FR(V3(*o),V3(*ax)*s);rod(F,[(r*.93,-.01),(r*.93,w*.30),(r*.99,w*.34),(r*.99,w*.62),(r*.93,w*.66),(r*.93,w*.74),(r,w*.78),(r,w*.94),(r*.92,w)],24,HULL,IRON(.05,.08),cap=False);rod(F,[(r*.92,w),(r*.74,w),(r*.70,w*.93)],24,GOLD if gold else HULL,GO() if gold else IRON(.15,.2),cap=False);rod(F,[(r*.70,w*.93),(r*.42,w*.93),(r*.40,w*1.02),(r*.22,w*1.04)],20,HULL,IRON(.08,.14));bolts(F,[pol(r*.56,a)[:2] for a in np.arange(8)*TAU/8],r*.06,w*.96)
def piston(a,b,r,c=None):
    a,b=V3(*a),V3(*b);m=a+(b-a)*.58;tube([a,m],r,10,c=(c or IRON)(.10,.16));tube([m-(b-a)*.05,m],r*1.2,10,GOLD,GO());tube([m,b],r*.6,8,c=V3(.62,.62,.65));[ball(p,r*1.25,HULL,IRON(.09,.14),12,8) for p in (a,b)]
def cable(a,b,sag,r=.006,n=9,c=None): a,b,s=V3(*a),V3(*b),V3(*sag);t=np.linspace(0,1,n)[:,None];tube(a+(b-a)*t+s*(4*t*(1-t)),r,6,c=(c or IRON)(.07,.13))
def bellows(a,b,r,n=None,c=None):                             # a ribbed sleeve from a to b
    a,b=V3(*a),V3(*b);L=np.linalg.norm(b-a);F=FR(a,b-a);n=n or max(2,round(L/.022));rod(F,[(r*.88,0),(r*.88,L)],24,TECH,(1,1,1),k=1.6,cap=False)
    for i in range(n): z=L*(i+.5)/n;e=L/n*.36;rod(F,[(r*.86,z-e),(r,z-e*.5),(r,z+e*.5),(r*.86,z+e)],24,HULL,(c or IRON)(.07,.12),cap=False)
def shaft(F,p,L,steps=7,mat=ROSE):                            # a deep lit well in a face, in steps to a burning middle
    k=1.;z=0.;c=p.mean(0);s=lambda k:c+(p-c)*k;e=lambda q:np.repeat(q,2,0)*1.
    for i in range(steps):
        k1=k*.86;z1=z-L/steps;q0,q1=inset(s(k),.0,.006,1),inset(s(k1),.0,.006,1);loft(F,[(q0,z),(q0,z1)],mat if i%2 else TECH,(1,1,1),1.2,False);loft(F,[(q0,z1),(q1,z1)],HULL,IRON(.10,.16),1.,False);w=inset(s(k1),-.004,.006,1);loft(F,[(w,z1+.001),(w,z1+.007),(q1,z1+.007),(q1,z1)],HULL,V3(.30,.16,.28),1.,False);k=k1;z=z1
        if i%2==0:
            for a in range(len(p)):
                for t in (.3,.7): b=s(k)[a]*(1-t)+s(k)[(a+1)%len(p)]*t;o=c+(b-c)*1.05;slab(lambda u,v,h,o=o:F(u+o[0],v+o[1],h+z),-.007,.007,-.007,.007,0,.014,.002,c=IRON(.10,.2))
    loft(F,[(inset(s(k),0,.006,1),z),(inset(s(k*.55),0,.004,1),z-.004)],mat,(1,1,1),1.,True);ball(F(c[:1],c[1:],np.array([z+.012]))[0],k*deep(p)*.60,CORE,n=24,m=12)
def colossus():
    P={};T={};L={};J={}
    # chest: a front with six sides, six faces leaning back round it, as many behind
    S=V3(.285,.375,.315);N=[X,-X,Y,-Y,Z,-Z]+[V3(math.cos(t)*s,math.sin(t)*math.cos(a),math.sin(t)*math.sin(a)) for s,t in ((1,.98),(-1,1.05)) for a in np.arange(6)*TAU/6+TAU/12];D=[.92,.95,.98,.98,.94,.98]+[.98]*6+[1.]*6
    N=np.array([n/S for n in N]);l=np.linalg.norm(N,axis=1);N=N/l[:,None];D=np.array(D)/l;C=V3(.02,0,.44);D=D+N@C
    o=armour((N,D),dark=lambda n:DK if abs(n[1])<.12 or abs(n[1])>.97 else None,openf=lambda n:n[0]>.97,win=80);f=side_(o,X);p=f[1];shaft(f[0],p*.86,.25)
    q=[inset(p,0,.008,1),inset(p*.90,0,.006,1),inset(p*.85,0,.006,1)];loft(f[0],[(q[0],-.004),(q[0],.014),(q[1],.018),(q[2],.010),(q[2],-.03)],GOLD,GO(),1.,False)
    for d in ((.6,0,.8),(.6,0,-.8)): F,p,_=side_(o,d);h=p[:,1].min()*.8,p[:,1].max()*.8;ladder(F,(0,h[0]),(0,h[1]),.018);[slab(F,s*.055-.012,s*.055+.012,h[0]*.8,h[1]*.7,0,.016,.004,1,2,TECH) for s in (-1,1)]
    F,p,_=side_(o,Z);b=lambda x,y,z:V3(x,y,z)
    for s in (1,-1):
        bellows(b(.0,s*.30,.50),b(.0,s*.46,.54),.135,6);tower_=[(-.20,s*.19,.13,.055),(-.15,s*.27,.08,.035)]
        for x,y,h,r in tower_: rod(FR(b(x,y,.68),Z,X),[(r,-.05),(r,h*.5),(r*.85,h*.55),(r*.85,h),(r*.6,h),(r*.55,h*.8)],10,HULL,IRON(.07,.12));rod(FR(b(x,y,.68),Z,X),[(r*1.08,h*.42),(r*1.08,h*.52)],10,GOLD,GO())
        rail_=[b(x,s*y,.752) for x,y in ((.13,.07),(.05,.22),(-.12,.22))]
    rod(FR(b(.03,0,.70),Z,X),[(.17,-.02),(.17,.035),(.155,.05),(.135,.05),(.130,.02)],36,GOLD,GO(),cap=False);bellows(b(.03,0,.70),b(.045,0,.81),.125,5)
    back=side_(o,-X);F,p,_=back;[slab(F,x-.035,x+.035,-.14,.12,0,.05,.012,2,3,HULL,DK()) for x in (-.09,.09)];[slab(F,x-.028,x+.028,z,z+.014,.045,.056,.002,mat=ROSE) for x in (-.09,.09) for z in np.arange(-.11,.10,.03)]
    # waist: ribs, cables, a dark plate
    bellows(b(0,0,.02),b(0,0,.17),.165,6);armour([b(x,y,z) for x,y,z in ((.17,.10,.18),(.17,-.10,.18),(.205,.075,.11),(.205,-.075,.11),(.16,.05,.02),(.16,-.05,.02),(.08,.14,.18),(.08,-.14,.18),(.08,.08,.02),(.08,-.08,.02))],DK,win=40)
    for i in range(14): t=i*TAU/14+.2;cable(pol(.17,t,.20),pol(.15,t+.12,.0),pol(.022,t),.008) if abs(t-TAU)>.5 and t>.5 else None
    P['Body']=take();T['Body']=[at()]
    # hips
    hip=[(.17,.06,-.02),(.17,-.06,-.02),(.17,.09,.035),(.17,-.09,.035),(.10,.045,-.17),(.10,-.045,-.17),(-.02,.05,-.18),(-.02,-.05,-.18),(-.13,.09,-.10),(-.13,-.09,-.10),(-.16,.11,.03),(-.16,-.11,.03),(.02,.12,.035),(.02,-.12,.035),(.02,.12,-.03),(.02,-.12,-.03)]
    armour([b(*v) for v in hip],win=50);rod(FR(b(0,0,.03),Z,X),[(.19,-.01),(.19,.02),(.175,.03),(.15,.03)],36,GOLD,GO(),cap=False)
    for s in (1,-1): bellows(b(0,s*.09,-.07),b(0,s*.17,-.07),.085,4)
    P['Hips']=take();T['Hips']=[at()]
    # head: a small faceted helmet, a slit with two eyes
    H=[b(x,s*y,z) for s in (1,-1) for x,y,z in ((.112,.040,.095),(.118,.044,.030),(.112,.036,-.045),(.085,.030,-.080),(.03,.098,.105),(.03,.108,.03),(.02,.085,-.055),(-.08,.060,.115),(-.115,.066,.03),(-.08,.055,-.05),(.055,.035,.150),(-.03,.045,.165))]
    armour(H,DK,g=.006,rim=.004,h=.006,win=0,A=.02,edge=HULL)
    for s in (1,-1):
        F=frame(b(.119,s*.024,.046),Y*s,b(0,0,1),X);F=F if s>0 else (lambda u,v,h,F=F:F(u,v,h));slab(F,-.024,.022,-.010,.014,-.01,.004,.002,c=DK(.02,.03));slab(lambda u,v,h,F=F:F(u,np.asarray(v)+np.asarray(u)*.22,h),-.015,.018,-.005,.006,0,.007,.001,mat=ROSE)
        F=quad(b(.119,.046,.032),b(.045,.108,.032),b(.045,.107,.062),b(.116,.043,.062))[0];G0=len(G.v);slab(F,.0,.075,.003,.027,-.004,.009,.003,c=DK(.02,.03));slab(F,.006,.048,.010,.020,0,.0115,.001,mat=ROSE)
        if s<0:
            for i in range(G0,len(G.v)): G.v[i]=G.v[i]*V3(1,-1,1);G.f[i]=G.f[i][:,::-1];G.uv[i]=G.uv[i][:,::-1];G.c[i]=G.c[i][:,::-1]
        rod(FR(b(.02,s*.100,.03),Y*s),[(.040,0),(.040,.016),(.032,.022)],16,HULL,IRON());rod(FR(b(.02,s*.100,.03),Y*s),[(.024,.02),(.018,.028)],12,GOLD,GO());slab(FR(b(.112,s*.020,-.025),X),-.012,.012,-.018,.018,-.01,.010,.003,c=IRON(.08,.12))
    slab(FR(b(.078,0,.128),V3(.75,0,.66)),-.009,.009,-.048,.040,-.02,.016,.004,1,2,GOLD,GO());slab(FR(b(.115,0,.072),X),-.045,.045,-.006,.006,-.01,.012,.003,2,1,GOLD,GO());rod(FR(b(0,0,-.05),Z,X),[(.085,-.03),(.085,.01)],20,HULL,IRON());P['Head']=take();T['Head']=[at([.05,0,.85],1.22)]
    # the left arm and leg; the right ones are their twins. Each is drawn about its joint
    N=np.array([turn(X,unit([.9,.25,.2]))@n for n in N12]);S=V3(.185,.145,.165);N=N/S;l=np.linalg.norm(N,axis=1);N=N/l[:,None]
    o=armour((N,.96/l+N@b(0,.03,.02)),dark=lambda n:DK if n[2]<-.45 or (n[0]>.5 and n[2]<.0) else None,win=80,A=.022);F,p,_=side_(o,Y);h=p[:,1];ladder(F,(.03,h.min()*.8),(.03,h.max()*.8))
    bellows(b(0,.02,-.10),b(0,.045,-.30),.072,7);u=[b(x*sx,.04+y*sy,z) for sx in (1,-1) for sy in (1,-1) for x,y,z in ((.060,.085,-.17),(.085,.055,-.17),(.055,.078,-.275),(.080,.05,-.275))];armour(u,dark=lambda n:DK if n[0]<-.5 or abs(n[1])<.2 and n[0]>.5 else None,win=60);L['Shoulder']=take();J['Shoulder']=[.02,.520,.580]
    joint((0,0,0),Y,.056,.070);bellows((0,0,-.02),(0.01,.0,-.10),.062,3);sec=lambda z,a,c,e:[b(.03+x,y,z) for x,y in ((a,c-e),(a-e,c),(-a+e,c),(-a,c-e),(-a,-c+e),(-a+e,-c),(a-e,-c),(a,-c+e))]
    o=armour(sec(-.075,.092,.092,.042)+sec(-.12,.120,.115,.055)+sec(-.36,.140,.130,.062),dark=lambda n:DK if abs(n[1])<.2 and abs(n[0])>.8 else None,win=95,A=.020);F,p,_=side_(o,X);h=p[:,1];ladder(F,(0,h.min()*.85),(0,h.max()*.85),.016);rod(FR(b(.03,0,-.36),-Z,X),[(.125,-.01),(.125,.018),(.10,.03),(.07,.03)],32,HULL,IRON());piston((-.06,.0,.03),(-.115,0,-.12),.014)
    for y in (-.05,.05): cable((-.05,y,.0),(-.07,y,-.12),(-.05,0,0),.007)
    L['Forearm']=take();J['Forearm']=[.03,.665,.150]
    bellows((0,0,.03),(0,0,-.03),.05,3);armour([b(x,y,z) for x in (-.045,.045) for y,z in ((.035,-.02),(-.030,-.02),(.052,-.05),(-.040,-.05),(.050,-.13),(-.038,-.13))],DK,g=.007,rim=.006,h=.006,win=0,A=.01);armour([b(x,y,z) for x,y,z in ((-.05,.05,-.01),(.05,.05,-.01),(-.05,.072,-.03),(.05,.072,-.03),(-.045,.068,-.115),(.045,.068,-.115),(-.045,.046,-.13),(.045,.046,-.13))],g=.008,rim=.008,win=60)
    def finger(o,l,w,bend,sp=0.):                            # three jointed blocks that curl in
        p=V3(*o);a=0.
        for i,k in enumerate(l):
            a+=bend[i];d=V3(math.sin(sp)*math.cos(a),-math.sin(a),-math.cos(a)*math.cos(sp));q=p+d*k;F=FR(p,d,X);ball(p,w*.62,HULL,IRON(.06,.1),12,8);t=1-.12*i;plate(F,np.array([[-w,-w],[w,-w],[w,w],[-w,w]])*.86*t,k*.14,k*.95,w*.35,w*.22,HULL,DK(.09,.15),1.,m=1);slab(F,-w*.5,w*.5,-w*.5,w*.5,k*.9,k*1.02,.002,c=IRON());p=q
    for i in range(4): finger((-.036+.024*i,.012,-.13),(.050,.042,.036),.0125,(.10+.04*i,.75,.80))
    finger((.045,-.035,-.06),(.045,.04,.034),.014,(.2,.35,.45),.7);L['Hand']=take();J['Hand']=[.08,.735,-.355]
    joint((0,.03,0),Y,.095,.055);bellows((0,.0,-.02),(0,0,-.12),.078,4);sec=lambda z,a,c,e,x0=0:[b(x0+x,y,z) for x,y in ((a,c-e),(a-e,c),(-a+e,c),(-a,c-e),(-a,-c+e),(-a+e,-c),(a-e,-c),(a,-c+e))]
    o=armour(sec(-.055,.075,.070,.035,.02)+sec(-.10,.105,.095,.045,.01)+sec(-.29,.090,.082,.035),dark=lambda n:DK if abs(n[1])<.2 and n[0]>.5 else None,win=95,A=.018);F,p,_=side_(o,X);h=p[:,1];ladder(F,(0,h.min()*.85),(0,h.max()*.85),.013)
    for y in (-.045,.045): cable((-.08,y,-.05),(-.07,y,-.33),(-.05,0,0),.008)
    L['Thigh']=take();J['Thigh']=[0,.215,-.07]
    joint((0,0,0),Y,.060,.095);bellows((0,0,-.02),(0,0,-.09),.066,3);k=np.array([turn(X,unit([1,0,.15]),.3)@n for n in N12])/V3(.060,.066,.075);l=np.linalg.norm(k,axis=1);k=k/l[:,None];armour((k,1/l+k@b(.075,0,.005)),g=.008,rim=.009,win=60,A=.02)
    o=armour(sec(-.075,.085,.085,.042,.01)+sec(-.14,.115,.108,.052,.01)+sec(-.40,.150,.142,.066,.015),dark=lambda n:DK if abs(n[1])<.2 and abs(n[0])>.8 else None,win=100,A=.020);F,p,_=side_(o,X);h=p[:,1];ladder(F,(0,h.min()*.88),(0,h.max()*.88),.016);F,p,_=side_(o,Y);ladder(F,(-.04,p[:,1].min()*.8),(-.04,p[:,1].max()*.7),.010);rod(FR(b(.015,0,-.40),-Z,X),[(.12,-.01),(.12,.015),(.09,.02)],28,HULL,IRON())
    for s in (-1,1): piston((-.075,s*.05,.03),(-.095,s*.055,-.14),.013)
    L['Shin']=take();J['Shin']=[.03,.275,-.485]
    bellows((0,0,.03),(0,0,-.03),.075,3);joint((-.03,0,-.01),Y,.05,.10)
    armour([b(x,y,z) for s in (1,-1) for x,y,z in ((.09,s*.055,.0),(.02,s*.085,.0),(.20,s*.045,-.065),(.25,s*.05,-.105),(.25,s*.055,-.135),(.12,s*.115,-.09),(.10,s*.125,-.135),(-.05,s*.09,-.02),(-.08,s*.10,-.135))],DK,win=30,A=.016,rim=.010)
    for s in (1,-1): armour([b(x,s*y,z) for x,y,z in ((-.07,.05,-.05),(-.07,.12,-.06),(-.12,.05,-.135),(-.17,.10,-.135),(-.10,.15,-.135),(.0,.135,-.135),(.0,.10,-.05))],DK,win=0,rim=.008,g=.009)
    F=quad(b(.10,-.02,.0),b(.215,-.02,-.068),b(.215,.02,-.068),b(.10,.02,.0));ladder(F[0],(.02,F[2]/2),(F[1]*.95,F[2]/2),.014);L['Foot']=take();J['Foot']=[.02,.300,-1.020]
    HOW={'Shoulder':(1.26,.20),'Forearm':(1.34,.12),'Hand':(1.95,-.08),'Thigh':(1.32,.10),'Shin':(1.26,.05),'Foot':(1.36,0)}   # how large, how far it leans out
    for n in L: P[n+'-L']=L[n];P[n+'-R']=flipped(L[n]);x,y,z=J[n];k,lean=HOW.get(n,(1,0));M=lambda s,c=math.cos(lean),q=math.sin(lean):np.array([[1,0,0],[0,c,-q*s],[0,q*s,c]]);T[n+'-L']=[at([x,y,z],k,M(1))];T[n+'-R']=[at([x,-y,z],k,M(-1))]
    return P,T
def blade(line,W,side_v,bulge=.25):                           # a curved shield along a line in the plane (e, up): W(share) half its width; bulge: how round it is across. u across, v along, h outwards
    s,p,vn=prof(line);L=s[-1]
    def F(u,v,h):
        u,v,h=[np.asarray(k,float) for k in (u,v,h)];w=W(np.clip(v/L,0,1));t=u*w;b=-bulge*w*u*u;a=h;nx=np.interp(v,s,vn[:,0]);nz=np.interp(v,s,vn[:,1]);r=np.interp(v,s,p[:,0]);z=np.interp(v,s,p[:,1]);lean=2*bulge*u;q=np.sqrt(1+lean*lean)
        return np.stack([r+nx*(b+a/q),t*side_v+a*lean/q*side_v,z+nz*(b+a/q)],-1)
    return F,L
def walker():
    P={};T={};A,B_,H,z0=.56,.47,.33,.06;q=.5
    low=lambda a:.02+.24*np.abs(np.sin(2.5*np.asarray(a)))**.9+.26*np.exp(-(np.angle(np.exp(1j*a))/.30)**2)      # the wavy lower edge, highest over the head
    def dome(u,v,h):
        a=np.asarray(u,float)/q;v=np.asarray(v,float)/q;e=low(a)*np.clip(1-v,0,1)+v*(math.pi/2-.0);h=np.asarray(h,float);c,s=np.cos(e),np.sin(e);p=np.stack([A*c*np.cos(a),B_*c*np.sin(a),H*s],-1);n=np.stack([c*np.cos(a)/A,c*np.sin(a)/B_,s/H],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
        return p+n*h[...,None]+V3(0,0,z0+.0)
    pl=lambda a0,a1,v0,v1,h0,h1,mat,c,nu=None,nv=None,ch=.004:slab(dome,a0*q,a1*q,v0*q,v1*q,h0,h1,ch,nu or max(2,int((a1-a0)/.06)),nv or max(1,int((v1-v0)/.06)),mat,c)
    skin(dome,0,TAU*q,0,.985*q,-.012,120,14,TECH);skin(lambda u,v,h:dome(u,v,-.03-np.asarray(h)),0,TAU*q,0,.985*q,0,90,10,HULL,IRON(.05,.06))
    seams=np.array([-.42,.42,1.05,1.68,2.35,TAU-2.35,TAU-1.68,TAU-1.05,TAU-.42])
    for i in range(9): a,b=seams[i],seams[(i+1)%9]+TAU*(i==8);pl(a+.004,b-.004,0,.105,-.03,.022,GOLD,GO(.6,.7),14,3,.008);pl(a,b,.100,.13,-.01,.014,GOLD,GO(.35,.45),14,1,.004);pl(a,b,.012,.024,.0,.028,GOLD,GO(.5,.6),14,1,.003)
    for i in range(9):
        a,b=seams[i],seams[(i+1)%9];b+=TAU*(b<a);iv=i in (0,4) or i in (2,6);m=(a+b)/2
        for v0,v1 in ((.135,.40),(.405,.66),(.665,.86)):
            for j in range(2 if v0<.6 else 1): w=(b-a)/(2 if v0<.6 else 1);col=IV if (iv if i in (0,4) else iv and v0>.3) else DK;pl(a+w*j+.022/(1-v0*.6),a+w*(j+1)-(.022/(1-v0*.6) if j or v0>.6 else -.004),v0,v1,-.01,rnd(.010,.016),HULL,col(.055,.09) if col is DK else col())
        pl_=lambda w,h,mat,c,a=a:slab(lambda u,v,k:dome((a+np.asarray(u)/(1-np.asarray(v)/q*.80))*q,v,k),-w,w,.115*q,.875*q,-.01,h,.005,1,14,mat,c);pl_(.020,.022,GOLD if i in (0,1,4,5) else HULL,GO(.6,.75) if i in (0,1,4,5) else DK(.07,.1));pl_(.007,.028,GOLD if i in (0,1,4,5) else HULL,GO(.5,.6) if i in (0,1,4,5) else IRON(.12,.16))
        for x in (.18,.36,.62): [rod(FR(dome([s*q],[x*q],[.012])[0],dome([s*q],[x*q],[.05])[0]-dome([s*q],[x*q],[0.])[0]),[(.007,-.004),(.007,.004),(.004,.007)],8,HULL,IRON(.12,.2)) for s in (a+.10,b-.10)]
        if i in (1,3,5,7):                                     # round vents and slots in the dark plates
            o,w=dome([m*q],[.36*q],[.012])[0],dome([m*q],[.36*q],[.06])[0];F=FR(o,w-o);rod(F,[(.046,-.01),(.046,.010),(.040,.014),(.034,.014),(.032,.004)],24,GOLD,GO(),cap=False);rod(F,[(.033,.003),(.012,.003),(.010,.010)],20,HULL,DK(.03,.05));[slab(F,-.030,.030,y-.0025,y+.0025,0,.011,.001,c=IRON(.12,.18)) for y in (-.018,-.006,.006,.018)]
            [pl(m-.12+.06*j,m-.095+.06*j,.52,.61,0,.019,HULL,(.01,.01,.012),1,1,.001) for j in range(4)]
    for i in range(24): t=i*TAU/24;pl(t+.01,t+TAU/24-.01,.87,.985,-.01,.028,HULL,IV(),1,1)
    rod(frame([0,0,z0+H-.004],X,Y,Z),[(.05,0),(.05,.036),(.04,.044),(.030,.044),(.028,.034)],24,GOLD,GO());ball([0,0,z0+H+.032],.024,ROSE,n=16,m=8)
    for i,(x,h) in enumerate(((.24,.05),(.17,.07),(.10,.085),(-.10,.095),(-.17,.085),(-.24,.07),(-.31,.055))):   # the crest of spines
        for y in (-.045,.045): e=np.arcsin(np.clip(math.hypot(x/A,y/B_),0,1));o=V3(x,y,z0+H*math.cos(e));tube([o-[0,0,.01],o+[-.02,y*.3,h*.6],o+[-.05,y*.5,h]],.012,7,GOLD if i%2 else HULL,GO() if i%2 else IRON(.1,.15),r1=.001)
    for s in (1,-1):                                          # guns on the shell, pipes behind
        o=dome([s*1.0*q],[.60*q],[.0])[0];gun(o+[0,0,.0],.085,s*.25,.05,2,lambda:IRON(.07,.13));[tube([dome([s*a*q],[.42*q],[0.])[0],dome([s*a*q],[.42*q],[.09])[0]+[-.03,0,.03]],.016,10,c=IRON(.08,.12)) for a in (2.0,2.12,2.24)]
    for i in range(28):                                       # what hangs under the edge
        t=i*TAU/28+.1;e=pol(1,t)
        if abs(np.angle(np.exp(1j*t)))>.5: cable([e[0]*A*.86,e[1]*B_*.86,z0+.05],[e[0]*A*.62,e[1]*B_*.62,-.06],(0,0,-.05),rnd(.006,.012))
    lathe([(.001,-.20),(.16,-.19),(.27,-.13),(.33,-.05),(.36,.04),(.40,.09)],TECH,64,k=1.6)
    for z,r in ((-.155,.225),(-.095,.305),(-.02,.35)): rod(frame([0,0,z],X,Y,Z),[(r-.01,-.022),(r+.016,-.016),(r+.016,.016),(r-.01,.022)],48,HULL,IRON(.07,.11),cap=False)
    for i in range(20): t=i*TAU/20;slab(out(.335,t,-.055),-.028,.028,-.022,.022,-.03,rnd(.01,.03),.006,c=IRON(.07,.14))
    rod(frame([0,0,-.20],X,-Y,-Z),[(.13,-.01),(.13,.02),(.11,.03),(.07,.03),(.06,.01)],32,GOLD,GO(),cap=False);rod(frame([0,0,-.20],X,-Y,-Z),[(.065,.008),(.03,.016)],24,ROSE)
    P['Body']=take();T['Body']=[at()]
    # head: a skull of plates over one great eye, teeth, two tusks
    F=FR([.055,0,.0],X);ball([-.02,0,.0],.125,TECH,n=32,m=16,k=2.);rod(F,[(.105,-.03),(.108,.02),(.098,.036),(.086,.036),(.082,.0)],36,GOLD,GO(),cap=False);ball([.030,0,.0],.088,ROSE,n=36,m=20,k=1.4);ball([.092,.0,.012],.034,CORE,n=24,m=12)
    for i in range(9):                                        # brow and cheeks
        t=math.pi*(-.18+1.36*i/9)
        def S_(u,v,h,t=t): a=np.asarray(u)/.13+t;e=np.asarray(v)/.13;r=.130+np.asarray(h);return np.stack([-.02+r*np.sin(.95-e),r*np.cos(.95-e)*np.cos(a),r*np.cos(.95-e)*np.sin(a)],-1)
        w=math.pi*1.36/9*.13;slab(S_,.002,w-.002,.018,.10,-.012,.018,.004,3,3,HULL,IV());slab(S_,.002,w-.002,.103,.20,-.012,.012,.004,3,3,HULL,DK() if i%2 else IV());slab(S_,.0,w,.0,.018,-.012,.026,.004,3,1,GOLD,GO())
    slab(FR([.02,0,.135],Z,X),-.05,.06,-.016,.016,-.02,.022,.006,2,1,GOLD,GO());plate(FR([.075,0,.118],unit([.8,0,.6])),np.array([[0,-.026],[.020,0],[0,.026],[-.020,0]]),-.01,.018,.003,.004,GOLD,GO(),1.);
    armour([V3(x,y*s,z) for s in (1,-1) for x,y,z in ((.075,.05,-.095),(.095,.045,-.125),(.065,.04,-.165),(-.03,.075,-.08),(-.04,.07,-.14))],DK,g=.005,rim=.005,h=.005,win=0)
    for i in range(9): t=(i-4)*.21;o=V3(.02+.085*math.cos(t),.085*math.sin(t)*.95,-.088);tube([o,o+[.012*math.cos(t),0,-.030],o+[.004,0,-.058-.012*(i%2)]],.0085,7,c=V3(.80,.74,.60)*rnd(.7,.95),r1=.001)
    for s in (1,-1): t=np.linspace(0,1,8)[:,None];tube(V3(-.0,s*.105,-.075)+t*V3(.20,s*.035,-.07)+4*t*(1-t)*V3(0,s*.045,-.02),.024,10,c=IRON(.08,.12),r1=.002);rod(FR([-.0,s*.105,-.075],[.9,s*.3,-.35]),[(.032,-.01),(.032,.02),(.026,.026)],14,GOLD,GO(),cap=False);gunpipe([.03,s*.185,-.045],.16,.017);bellows([-.10,s*.185,-.045],[.0,s*.185,-.045],.030,4)
    bellows([-.17,0,-.0],[-.09,0,0],.095,4);P['Head']=take();T['Head']=[at([.545,0,.045])]
    # tail: a jointed ring that curls over, its sting alight
    c0=V3(-.535,.60);r=.215;t=np.linspace(-1.75,-TAU+.35,60);line=np.array([[c0[0]+r*math.cos(a),0,c0[1]+r*math.sin(a)] for a in t]);line=np.concatenate([[[-.40,0,.24],[-.455,0,.30]],line[2:]]);th=lambda k:.058-.022*k;s_=np.linspace(0,1,len(line))
    for i in range(len(line)-1): tube([line[i],line[i+1]],th(s_[i])*.78,14,TECH,(1,1,1))
    n=17
    for i in range(n):
        k=(i+.5)/n*(len(line)-1);j=int(k);o=line[j]+(line[j+1]-line[j])*(k-j);d=unit(line[j+1]-line[j]);e=np.cross(Y,d);rr=th(k/len(line));l=.034;F=frame(o,Y,-e,d) if np.cross(Y,-e)@d>0 else frame(o,Y,e,d)
        for m in range(8):
            g=lambda u,v,h,m=m,rr=rr,F=F:F((rr+np.asarray(h))*np.cos(m*TAU/8+np.asarray(u)/rr),(rr+np.asarray(h))*np.sin(m*TAU/8+np.asarray(u)/rr),np.asarray(v));w=TAU/16*rr
            if i%4==3: slab(g,-w,w,-l*.55,l*.55,-.012,.014,.005,2,1,GOLD,GO())
            else: slab(g,-w+.0015,w-.0015,-l*.98,l*.90,-.012,rnd(.003,.007),.003,2,1,HULL,IV() if (i//4)%2==0 and m not in (5,6,7) else DK())
    e=line[-1];d=unit(line[-1]-line[-3]);F=FR(e,d);rod(F,[(.040,-.03),(.050,-.01),(.050,.02),(.036,.03)],20,GOLD,GO());rod(F,[(.034,.02),(.030,.05),(.020,.10),(.001,.19)],14,HULL,IRON(.08,.12));[rod(F,[(.034,z),(.034,z+.006)],14,ROSE,(1,1,1),cap=False) for z in (.035,.05)]
    for s in (1,-1): cable([-.33,s*.06,.30],line[14]+[0,s*.05,0],(-.02,s*.05,.02),.008)
    P['Tail']=take();T['Tail']=[at()]
    # a leg, four times: drawn outwards along +x. Upper part, then the shin with its shield, then the foot
    hipp,elb,knee,ank=V3(0,0,0),V3(.19,0,-.13),V3(.40,0,.10),V3(.55,0,-.36)
    def limb(a,b,w,h,c1,c2):
        d=unit(b-a);L_=np.linalg.norm(b-a);n=np.cross(d,Y);F=frame(a,d,Y,np.cross(d,Y)) ;tube([a,b],w*.55,12,TECH,(1,1,1))
        P8=[a+d*t*L_+Y*s*y*w+n*k*h for s in (1,-1) for k in (1,-1) for t,y in ((.22,.7),(.32,1.),(.70,1.),(.80,.75))];armour(P8,c1,dark=lambda m:c2 if abs(m[1])>.8 else None,g=.007,rim=.008,h=.007,win=0,A=.012)
        for s in (1,-1): cable(a+Y*s*w*.7-n*h*.6,b+Y*s*w*.7-n*h*.6,-n*.05*(1 if n[2]>0 else -1),.007);piston(a+d*.05*L_+Y*s*w*.5+n*h*.9,b-d*.06*L_+Y*s*w*.5+n*h*.9,.010)
    ball(hipp,.085,TECH,n=24,m=12,k=2.);joint(hipp,Y,.072,.075);limb(hipp,elb,.050,.040,IV,DK);joint(elb,Y,.056,.068);limb(elb,knee,.046,.038,IV,DK);P['Leg']=take()
    s0=knee*0;a_=ank-knee;joint(s0,Y,.068,.080);bellows([0,0,-.02],a_*.96,.040,12);[piston([.02,s*.045,-.05],a_+[-.015,s*.03,.05],.012) for s in (1,-1)];[cable([-.03,s*.03,-.02],a_+[-.03,s*.02,.03],(-.06,0,-.0),.008) for s in (1,-1)]
    W_=lambda t:np.interp(t,[0,.10,.30,.55,.78,.93,1],[.012,.055,.108,.118,.100,.060,.010]);ln=[(.165,-.40),(.150,-.28),(.120,-.10),(.080,.04),(.030,.13),(-.01,.17)];F,L_=blade(ln[::1],lambda t:W_(1-t),1.,.55)
    slab(F,-1,1,.0,L_,-.004,.012,.004,10,26,GOLD,GO());slab(lambda u,v,h:F(u,v,-.004-np.asarray(h)),-.97,.97,.01,L_-.01,.0,.012,.004,8,22,HULL,IRON(.06,.09))
    e=[.12,.36,.60,.86];cols=(DK,DK,IV)
    for i in range(3):
        for u0,u1 in ((-.80,-.02),(.02,.80)): slab(F,u0,u1,L_*e[i]+.003,L_*e[i+1]-.003,0,rnd(.019,.024),.004,5,8,HULL,cols[i](.06,.09) if cols[i] is DK else cols[i]())
    slab(F,-.10,.10,L_*.10,L_*.90,.0,.030,.005,2,16,GOLD,GO(.7,.85));[slab(F,-.84,.84,L_*k-.006,L_*k+.006,0,.028,.003,8,1,GOLD,GO(.7,.9)) for k in e[1:3]]
    for v,r in ((.10,.024),(.88,.022)): o,w=F([0.],[L_*v],[.022])[0],F([0.],[L_*v],[.1])[0];plate(FR(o,w-o,Z),np.array([[-1,0],[0,-1],[1,0],[0,1]])*r*1.3,-.01,.014,.003,.004,GOLD,GO(),1.);ball(o+unit(w-o)*.012,r*.42,ROSE,n=12,m=8)
    for k in (.2,.45,.7): [rod(FR(F([s*.70],[L_*k],[.02])[0],F([s*.70],[L_*k],[.1])[0]-F([s*.70],[L_*k],[0.])[0]),[(.006,-.003),(.006,.005),(.003,.008)],8,GOLD,GO()) for s in (1,-1)]
    P['Shin']=take()
    joint([0,0,.0],Y,.045,.055);bellows([0,0,.0],[0,0,-.075],.042,4);rod(frame([0,0,-.115],X,Y,Z),[(.085,-.02),(.092,.0),(.092,.018),(.075,.030),(.055,.046)],28,HULL,IRON(.08,.12));rod(frame([0,0,-.115],X,Y,Z),[(.0935,.0),(.0935,.012)],28,GOLD,GO(),cap=False)
    for i in range(5):
        t=i*TAU/5;M=np.eye(4);M[:3,:3]=np.stack([pol(1,t),pol(1,t+TAU/4),Z],1);moved(M,lambda:(armour([V3(x,y*s,z) for s in (1,-1) for x,y,z in ((.06,.022,-.075),(.06,.030,-.135),(.115,.030,-.085),(.125,.036,-.145),(.19,.012,-.150),(.185,.014,-.165),(.06,.034,-.165))],lambda:IRON(.10,.16),g=.006,rim=.004,h=.005,win=0,A=.004),joint([.075,0,-.10],Y,.020,.036,False)))
    P['Foot']=take();az=(.72,math.pi-.72,math.pi+.72,-.72);R4=lambda o:[at([.30*math.cos(a)*1.05+(o[0])*math.cos(a),.30*math.sin(a)+o[0]*math.sin(a),-.055+o[2]],1,np.stack([pol(1,a),pol(1,a+TAU/4),Z],1)) for a in az]
    T['Leg'],T['Shin'],T['Foot']=R4(hipp),R4(knee),R4(ank);return P,T
def nest():
    P={};T={};n=200;m=100;b=np.linspace(-math.pi/2,math.pi/2,m+1);a=np.linspace(0,TAU,n+1);D=np.array([[math.cos(i)*math.cos(j),math.cos(i)*math.sin(j),math.sin(i)] for j in a for i in b]);q=np.random.default_rng(9)
    ns=lambda *fs:sum(np.sin(D@(q.normal(size=3)*f)+q.uniform(0,6))/f for f in fs for _ in range(2));big=ns(1.6,2.4,3.4);mid=ns(5,7,10);k=q.normal(size=(70,3));k/=np.linalg.norm(k,axis=1)[:,None];W2=D+.25*np.stack([ns(6,11),ns(6,11),ns(6,11)],1);cell=np.sort(np.linalg.norm(W2[:,None]-k[None],axis=2),axis=1);e=np.clip((cell[:,1]-cell[:,0])*3,0,1)
    r=1+big*.16+mid*.20+e*.13+ns(16,24,34)*.16+ns(48,70)*.10;v=D*r[:,None]*V3(.74,.96,.60);up=v[:,2]>0;kk=np.clip(-v[:,2]/.62,0,1);v[:,:2]*=(1-.62*kk**1.25)[:,None]*V3(1.04,1.02);v[:,2]=np.where(up,.135*np.tanh(v[:,2]/.135),v[:,2]*(1+.45*np.exp(-((v[:,0]/.34)**2+(v[:,1]/.42)**2)))-.02);uv=np.stack([np.repeat(a,m+1)/TAU*4,np.tile(b,n+1)/math.pi*2],1);sh=(.35+.65*e)*(.8+.2*np.clip(mid*2,-1,1));G.add(v-[0,0,.10],grid(n,m)[:,::-1] if 0 else grid(n,m),uv,sh[:,None]*V3(.30,.42,.56),PAINT,True)
    for i in range(26):                                       # loose lumps where the works meet the stone
        t=rnd(0,TAU);rr=rnd(.55,.92);o=V3(.70*rr*math.cos(t),.92*rr*math.sin(t),.045);s=rnd(.03,.085);w=q.normal(size=3);d=D[::7]
        if o[0]>.2 and abs(o[1]+.05)<.35: continue
        N=q.normal(size=(11,3));N/=np.linalg.norm(N,axis=1)[:,None];N=np.concatenate([N,N6]);V,Fc=solid(*true_(N,np.r_[q.uniform(.75,1.,11),np.ones(6)*1.05]*s));[G.add(np.array([o+V[f].mean(0),o+V[f[j]],o+(V[f[j]]+V[f[(j+1)%len(f)]])/2,o+V[f[(j+1)%len(f)]]]),[[0,1,2,3]],V[[f[0],f[j],f[j],f[(j+1)%len(f)]]][:,:2]*3,V3(.30,.42,.56)*rnd(.6,1.),PAINT,False) for f in Fc for j in range(len(f))]
    P['Rock']=take();T['Rock']=[at()]
    def arch(R_,x0,x1,z,col,seed=0,flat=1.,ext=.14,wide=1.):  # a barrel hall, open to +x: patched plates outside, fire and ribs inside, a deck that sticks out
        A0=-.30;A1=math.pi+.30;S_=lambda u,v,h:np.stack([np.asarray(v,float),(R_+np.asarray(h))*np.cos(np.asarray(u)/R_)*wide,z+(R_+np.asarray(h))*np.sin(np.asarray(u)/R_)*flat],-1)
        skin(S_,A0*R_,A1*R_,x0,x1,-.006,48,6,TECH);In=lambda u,v,h:S_(u,v,-.045-np.asarray(h));skin(In,A0*R_,A1*R_,x0+.05,x1-.01,0,48,8,EMBER,(1,1,1),.8)
        rows=max(3,round((x1-x0)/.105));cn=max(8,round(R_*(A1-A0)/.105))
        for j in range(rows):
            v0=x0+(x1-x0)*j/rows;v1=x0+(x1-x0)*(j+1)/rows;tone=col(j/(rows-1))
            for i in range(cn):
                u0=(A0+(A1-A0)*(i+.5*(j%2)*.8)/cn)*R_;u1=u0+(A1-A0)*R_/cn
                if u0>A1*R_-.02 or R.random()<.035: continue
                u1=min(u1,A1*R_);c=tone() if R.random()<.84 else (RUST() if R.random()<.5 else IRON(.07,.13));t=rnd(-.012,.012);lift=rnd(.004,.014);J_=(v0+rnd(-.012,.004),v1+rnd(.0,.022))
                f=lambda u,v,h,t=t,u0=u0,v0=v0:S_(np.asarray(u)+t*(np.asarray(v)-v0)*4,v,np.asarray(h)+(np.asarray(v)-v0)*.10);slab(f,u0+.002,u1-.002,*J_,-.008,lift,.0025,3,1,HULL,c)
                for k in range(3): rod(FR(f([u0+.012+(u1-u0-.024)*k/2],[J_[1]-.010],[lift])[0],f([(u0+u1)/2],[v1],[.1])[0]-f([(u0+u1)/2],[v1],[0.])[0]),[(.0036,-.002),(.0036,.002),(.002,.0036)],6,HULL,RUST(.12,.22))
                if R.random()<.17: g=lambda u,v,h,u0=u0,u1=u1,v0=v0,f=f:f(np.asarray(u)+(u0+u1)/2,np.asarray(v)+v0+.05,np.asarray(h)+lift);s=rnd(.012,.018);slab(g,-s*1.35,s*1.35,-s*1.35,s*1.35,-.004,.006,.002,c=IRON(.06,.1));slab(g,-s,s,-s,s,0,.0075,.001,mat=EMBER if R.random()<.55 else HULL,c=(.01,.01,.01))
        for j,v in enumerate(np.arange(x0+.07,x1-.02,.075)):   # ribs and panels over the fire
            slab(In,A0*R_,A1*R_,v-.008,v+.008,-.004,.022,.004,40,1,HULL,RUST(.10,.18))
            for i in range(cn):
                u=(A0+(A1-A0)*(i+.5)/cn)*R_;w=(A1-A0)*R_/cn
                if R.random()<.38: slab(In,u-w*.46,u+w*.46,v+.012,v+.064,-.002,rnd(.006,.016),.003,2,1,TECH if R.random()<.35 else HULL,(1,1,1) if 0 else RUST(.08,.2))
        torus_=np.linspace(A0,A1,49);E=lambda rr,x:np.stack([np.full(49,x),rr*np.cos(torus_)*wide,z+rr*np.sin(torus_)*flat],1)
        for rr,w,c in ((R_+.006,.016,IRON(.10,.14)),(R_-.040,.012,RUST(.14,.2)),(R_-.018,.010,RUST(.2,.3))): tube(E(rr,x1),w,8,c=c)
        for i in range(0,48,2): tube([E(R_+.004,x1+.004)[i],E(R_-.042,x1+.004)[i+1]],.005,5,c=RUST(.1,.2)+2)
        yy=R_*math.cos(A0)*wide*.93;zf=z+R_*math.sin(A0)*flat*.60;xe=x1+ext;Fz=frame([0,0,zf],X,Y,Z);bricks(Fz,x0+.05,x1,-yy,yy,max(3,round((x1-x0)/.12)),max(4,round(yy/.05)),(.004,.012),c=lambda:RUST(.18,.34))   # the floor runs out to a rounded deck
        nn=max(4,round(yy/.045))
        for i in range(nn):
            y0,y1=-yy*1.08+2.16*yy*i/nn,-yy*1.08+2.16*yy*(i+1)/nn;l=x1+ext*(1-.55*(abs(y0+y1)/2/yy/1.08)**2.4)+rnd(-.006,.012);[slab(Fz,p,min(p+.10,l)-.003,y0+.002,y1-.002,-.022,rnd(.004,.010),.003,c=(RUST(.10,.24) if R.random()<.85 else RED())) for p in np.arange(x1,l-.02,.10)]
        [slab(Fz,x0+.08,x1-.02,y-.012,y+.012,0,.012,.002,6,1,EMBER) for y in (-yy*.90,yy*.90)]
        for y in (-yy*.36,yy*.36): slab(Fz,x0+.1,x1+ext*.86,y-.010,y+.010,0,.018,.003,8,1,HULL,IRON(.05,.08));[slab(Fz,x,x+.018,y-.022,y+.022,0,.014,.002,c=IRON(.04,.07)) for x in np.arange(x1-.05,x1+ext*.8,.034)];[lamp([x,y*1.55,zf+.014],.0065,LAMP) for x in np.arange(x0+.2,x1+ext*.8,.09)]
        t=np.linspace(-1,1,15);edge=np.stack([x1+ext*(1-.55*np.abs(t)**2.4)-.012,t*yy*1.06,np.full(15,zf)],1);keep=np.abs(t)>.30
        for i in range(15):
            if keep[i]: tube([edge[i],edge[i]+[0,0,.062]],.0042,5,c=RUST(.1,.2)+2)
            for h in (.032,.058):
                if i<14 and keep[i] and keep[i+1]: tube([edge[i]+[0,0,h],edge[i+1]+[0,0,h-.004]],.0028,5,c=RUST(.12,.2)+2)
        for y in (-yy*.8,-yy*.3,yy*.3,yy*.8):                   # struts under the deck
            a,b=V3(x1+ext*.55,y,zf-.02),V3(x1-.02,y*.8,zf-.20);tube([a,b],.009,6,c=RUST(.08,.15)+2);tube([V3(x1-.02,y,zf-.02),a*.5+b*.5],.007,6,c=RUST(.08,.15)+2);tube([b,V3(x1-.12,y*.7,zf-.05)],.007,6,c=RUST(.08,.15)+2)
        B=frame([x0+.05,0,z],V3(0,-1/1,0) if 0 else Y,Z,X)
        for h,dirn,mat,rr in ((0,1,EMBER,R_-.03),(-.055,-1,HULL,R_-.004)):   # the end wall: fire inside, plates outside
            aa=np.linspace(A0,A1,25);pts=np.array([[math.cos(k)*rr*wide,math.sin(k)*rr*flat] for k in aa]);v=np.concatenate([B([0.],[0.],[h]),B(pts[:,0],pts[:,1],np.full(25,h))]);f=np.array([[0,i,i+1,i+2] for i in range(1,24,2)]);G.add(v,f if dirn>0 else f[:,::-1],np.r_[[[0,0]],pts]*2,IRON(.06,.08),mat,False)
        for k in np.arange(-R_*wide*.95,R_*wide*.9,.055):
            t_=math.sqrt(max(R_*R_-((abs(k+.027)+.027)/wide)**2,0))*flat*.97
            if t_>.03: [slab(frame([x0-.005,0,z],-Y,Z,-X),-k-.053,-k-.002,a_,b_-.003,-.01,rnd(.004,.016),.003,c=RED(.2,.4) if R.random()<.4 else IRON(.07,.14)) for a_,b_ in ((-R_*.29,t_*.45),(t_*.45,t_))]
        [slab(FR([x0+.05,0,z],X),y-.012,y+.012,-R_*.3,math.sqrt(max(R_*R_-(y/wide)**2,0))*flat*.95,0,.025,.004,1,3,HULL,RUST(.08,.14)) for y in np.linspace(-R_*.8,R_*.8,7)*wide];[ball([x0+.09,y,z+.02],.020,CORE if 0 else EMBER,n=12,m=8) for y in (-.05,.05)]
        ball([0,0,0],.0001,HULL,n=4,m=2)
    mix=lambda t:RED if t>.55 or t<.22 else (lambda:IRON(.07,.15));place=lambda a,x,y,z:at([x,y,z],1,np.stack([pol(1,a),pol(1,a+TAU/4),Z],1))
    moved(place(-.12,.0,.05,0),lambda:arch(.265,-.42,.56,.115,mix,ext=.27,wide=1.08));moved(place(-.62,.08,-.40,0),lambda:arch(.155,-.10,.44,.075,mix,ext=.17));moved(place(-.25,-.24,.02,.335),lambda:arch(.115,-.16,.20,.075,lambda t:RED,ext=.13));P['Halls']=take();T['Halls']=[at()]
    def dome_gun(s,n=2,tilt=.16):                             # a round turret, plates overlapping, its barrels out
        F=FL();rod(F,[(.62*s,-.02),(.62*s,.10*s),(.55*s,.14*s)],24,HULL,IRON(.08,.12));B2=lambda u,v,h,t=0:0
        for i in range(12):
            for e0,e1 in ((.05,.62),(.58,1.12)):
                g=lambda u,v,h,i=i:(lambda a,e,r:np.stack([r*np.cos(e)*np.cos(a),r*np.cos(e)*np.sin(a),.12*s+r*np.sin(e)*.92],-1))(np.asarray(u)/s*1.9+i*TAU/12,np.asarray(v)/s*1.9,.56*s+np.asarray(h));w=TAU/24*s/1.9;slab(g,-w+.001,w*1.02,e0*s/1.9,e1*s/1.9,-.01,rnd(.003,.008),.002,2,2,HULL,IRON(.08,.18) if R.random()<.8 else RUST())
        rod(frame([0,0,.60*s],X,Y,Z),[(.26*s,-.05*s),(.24*s,.05*s),(.10*s,.08*s)],14,HULL,IRON());d=V3(1,0,tilt)
        for i in range(n): y=(i-(n-1)/2)*.30*s;o=V3(.42*s,y,.32*s);tube([o,o+d*.30*s],.085*s,10,c=IRON(.07,.1));tube([o,o+d*1.35*s],.045*s,9,c=IRON(.09,.13));tube([o+d*1.22*s,o+d*1.38*s],.066*s,9,c=IRON(.06,.09))
    def platform(x,y,z,r,tall=.0,rail=True):                 # a round deck on struts, a palisade round it
        F=frame([x,y,z],X,Y,Z);rod(F,[(r*.96,-.035),(r,-.03),(r,-.006),(r*.97,.0)],24,HULL,RUST(.08,.14));[slab(F,-math.sqrt(max(r*r-v*v,1e-5))*.98,math.sqrt(max(r*r-v*v,1e-5))*.98,v-.017,v+.017,-.004,rnd(.004,.009),.003,3,1,HULL,RUST(.14,.28)) for v in np.arange(-r*.88,r*.9,.037)]
        for i in range(int(r*95)): t=i*TAU/int(r*95);p=V3(x,y,z)+pol(r*.97,t);h=rnd(.045,.085);tube([p-[0,0,.02],p+[0,0,h]],.0055,5,c=RUST(.10,.22)+2,r1=.002);t2=(i+1)*TAU/int(r*95);tube([p+[0,0,.035],V3(x,y,z+.035)+pol(r*.97,t2)],.003,4,c=RUST(.1,.2)+2)
        for i in range(6): t=i*TAU/6+.3;tube([V3(x,y,z-.02)+pol(r*.85,t),V3(x,y,z-.17)+pol(r*.35,t)],.010,6,c=RUST(.08,.14)+2)
    dome_gun(.15);P['Gun']=take();T['Gun']=[]
    def tower(x,y,z,r0,r1,h,g,look):                          # a gun's round tower
        o=TAU/20;moved(at([x,y,z]),lambda:(block(10,r0,0,r1,h,3,o,length=(.05,.12),navy=0,h=(.003,.012),rib=.008),rod(FL(h),[(r1*1.06,-.02),(r1*1.10,.0),(r1*1.10,.018),(r1*.9,.02)],20,HULL,RUST(.1,.18))));[slab(out(r0*.93,t,z+h*.40),-.012,.012,-.014,.014,-.02,.02,.003,mat=EMBER) if 0 else slab(lambda u,v,k,t=t:out(r0*.90,t,z+h*.45)(u,v,k)+V3(x,y,0),-.011,.011,-.014,.014,-.02,.018,.003,mat=EMBER) for t in np.arange(5)*TAU/5+.4];T['Gun'].append(place(look,x,y,z+h+.012)@np.diag([g,g,g,1.]))
    TINT[0]=V3(.20,.19,.19);platform(.02,.62,.115,.26);tower(-.0,.60,.115,.135,.105,.17,1.05,-.25);tower(.15,.74,.115,.060,.050,.05,.62,.15);platform(-.12,-.56,.115,.20);tower(-.33,.22,.12,.10,.085,.17,.72,.5);tower(-.46,-.12,.06,.16,.105,.43,.80,-.1);platform(-.40,.50,.095,.17)
    T['Gun'].append(place(-.75,.16,-.47,.225)@np.diag([.62,.62,.62,1.]));tower(-.12,.36,.10,.07,.06,.28,.55,.9)
    x,y,z=-.50,-.22,.42;[mast(x+a,y+b_,z-.1,h,r,True) for a,b_,h,r in ((0,0,.62,.010),(.05,-.03,.34,.006),(-.05,.06,.42,.006),(.03,.12,.30,.005))]
    for h,w in ((.30,.10),(.38,.075),(.45,.05)): tube([[x,y-w,z-.1+h],[x,y+w,z-.1+h]],.0045,5,c=RUST(.1,.2)+2);[tube([[x,y+s*w,z-.1+h-.02],[x,y+s*w,z-.1+h+.03]],.003,4,c=RUST(.1,.2)+2) for s in (-1,1)]
    ball([x,y,z+.16],.022,HULL,RUST(.15,.2),14,8);lamp([x,y,z+.53],.010,ROSE if 0 else LAMP);dish([-.36,-.26,.44],[.4,-.7,.5],.06)
    for i in range(34):                                       # spikes and stakes along the ridge
        t=rnd(0,TAU);o=V3(.60*math.cos(t),.82*math.sin(t),.03)*V3(rnd(.8,1),rnd(.8,1),1)
        if o[0]<.15 or abs(o[1])>.45: tube([o,o+V3(rnd(-.02,.02),rnd(-.02,.02),rnd(.06,.15))],.010,5,c=RUST(.08,.18)+2,r1=.001)
    for i in range(7): t=-.9+i*.16;p=V3(-.05+.09*i,.05-.011*i,.385);tube([p,p+V3(-.02,0,rnd(.05,.10))],.012,5,c=RUST(.12,.22)+2,r1=.002) if i<6 else None
    for a,b_ in (((.35,-.62,.02),(.30,-.50,-.34)),((.62,.36,-.05),(.40,.30,-.45)),((-.30,-.80,.0),(-.22,-.62,-.32))):   # hanging chains
        a,b_=V3(*a),V3(*b_);k=int(np.linalg.norm(b_-a)/.020)
        for i in range(k): p=a+(b_-a)*i/k;d=unit(b_-a);s=unit(np.cross(d,X if i%2 else Y))*.007;tube([p-s,p+s*0+d*.012-s,p+d*.022,p+s+d*.012,p+s,p-d*.004,p-s],.0026,4,c=RUST(.1,.2)+2)
    P['Works']=take();T['Works']=[at()]
    crane(FL(),1.,(.30,.14,.09),1.,1.25);P['Crane']=take();lathe([(.075,0),(.06,.02),(.05,.12),(.058,.13)],HULL,12,RUST(.1,.16));[tube([pol(.085,t,0),pol(.045,t,.13)],.008,5,c=RUST(.1,.2)+2) for t in np.arange(4)*TAU/4];P['Foot']=take()
    C=[(-.12,-.58,.12,-1.75,.92),(-.40,.50,.10,2.2,.85)];T['Foot']=[at([x,y,z],s) for x,y,z,_,s in C];T['Crane']=[place(t,x,y,z+.125*s)@np.diag([s,s,s,1.]) for x,y,z,t,s in C];return P,T
SW={'colossus':{'tech':'techr','core':'hot'},'walker':{'tech':'techr','core':'hot'},'nest':{'paint':'rock'}};AO={'colossus':.10,'walker':.10,'nest':.14}
if __name__=='__main__':
    tex,to,*ids=sys.argv[1:]
    for i in ids:
        G.__init__();parts,T=globals()[i]();print(i,'drawn',sum(len(d['f'])*2*len(T[n]) for n,d in parts.items()),'faces');finish(parts,tex,f'{to}/{i}.glb',{n:[W@m for m in t] for n,t in T.items()},ao=AO[i],samples=16,strength=.85,swap=SW[i])
