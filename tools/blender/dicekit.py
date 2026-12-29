# Dice for Blender by script, for the Dice fleet (dice.py): true solids with softly rolled brass edges (Phex: "see that the dices have
# soft edges"), raised ivory plates with rounded corners, hangars, lamps, lattice arms, nozzles, turrets. On top of kit.py.
import itertools
from kit import *
X,Y,Z=np.eye(3);unit=lambda v:np.asarray(v,float)/np.linalg.norm(v);PHI=(1+5**.5)/2;IVORY=lambda a=.74,b=.86:np.array([1,.985,.95])*rnd(a,b);GREY=lambda a=.30,b=.5:np.array([.95,.96,1.])*rnd(a,b)**2   # grey as it looks
def _signs(*v): return [unit(np.array(p)*s) for p in v for s in itertools.product((1,-1),repeat=3)]
def _uniq(L): o=[];[o.append(v) for v in L if not any(np.linalg.norm(v-w)<1e-6 for w in o)];return np.array(o)
_cyc=lambda a,b,c:[(a,b,c),(c,a,b),(b,c,a)]
N6=np.array([X,-X,Y,-Y,Z,-Z]);N8=_uniq(_signs((1,1,1)));N12=_uniq(_signs(*_cyc(0,1,PHI)));N20=_uniq(_signs((1,1,1),*_cyc(0,PHI,1/PHI)))
def turn(a,b,roll=0.):                                       # the rotation that brings direction a onto b
    a,b=unit(a),unit(b);v=np.cross(a,b);c=a@b
    if c<-.999999: p=unit(np.cross(a,X if abs(a[0])<.9 else Y));M=2*np.outer(p,p)-np.eye(3)
    else: K_=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);M=np.eye(3)+K_+K_@K_/(1+c)
    K_=np.array([[0,-b[2],b[1]],[b[2],0,-b[0]],[-b[1],b[0],0]]);return (np.eye(3)+math.sin(roll)*K_+(1-math.cos(roll))*K_@K_)@M
def at(p=(0,0,0),s=1.,M=None): T=np.eye(4);T[:3,:3]=(np.eye(3) if M is None else M)*s;T[:3,3]=p;return T
FR=lambda o,z,x=None:(lambda z,x:frame(o,x,np.cross(z,x),z))(unit(z),unit(x if x is not None else (np.cross(Y,z) if abs(unit(z)[1])<.9 else X)))   # a flat surface at o that faces z
def solid(N,D):                                              # the corners and faces (seen from outside, against the clock) of the body behind these planes
    N=np.asarray(N,float);D=np.broadcast_to(np.asarray(D,float),(len(N),));V=[]
    for t in itertools.combinations(range(len(N)),3):
        A=N[list(t)]
        if abs(np.linalg.det(A))<1e-6: continue
        p=np.linalg.solve(A,D[list(t)])
        if (N@p<=D+1e-6).all() and not any(np.linalg.norm(p-w)<1e-5 for w in V): V.append(p)
    V=np.array(V);F=[]
    for n,d in zip(N,D):
        i=np.where(abs(V@n-d)<1e-5)[0];c=V[i].mean(0);x=unit(V[i[0]]-c);y=np.cross(n,x);F.append(i[np.argsort(np.arctan2((V[i]-c)@y,(V[i]-c)@x))])
    return V,F
def raw(v,f,mat,c,k=.35,uv=None,smooth=True):                # quads with shared points (soft); the picture lies flat on each, from its nearest side
    v=np.asarray(v,float);f=np.asarray(f,int);_,i,j=np.unique(np.round(v,6),axis=0,return_index=True,return_inverse=True);j=j.ravel();w=v[i];g=j[f];o=rnd(0,1),rnd(0,1)
    if uv is None:
        n=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]]);a=np.abs(n).argmax(1);P=v[f];uv=np.stack([np.where(a[:,None]==0,P[...,1],P[...,0]),np.where(a[:,None]==2,P[...,1],P[...,2])],-1)*k
    else: uv=np.asarray(uv)[f]*k
    ok=np.array([len(set(q))==4 for q in g]);g=g[ok];uv=uv[ok];s=G;s.v.append(w);s.f.append(g+s.n);s.uv.append(uv+np.array(o));s.c.append(np.broadcast_to(np.asarray(c,float),(*g.shape,3)));s.m.append(np.full(len(g),mat));s.sm.append(np.full(len(g),smooth));s.n+=len(w)
def rolled(N,D,r,mat=GOLD,c=(1,1,1),seg=3,k=.35,openf=()):   # the body with every edge and corner rolled round by r; openf: faces left open
    N=np.asarray(N,float);D=np.broadcast_to(np.asarray(D,float),(len(N),));V,F=solid(N,D-r);v=[];f=[]
    def quad(P): a,b=P.shape[:2];o=sum(map(len,v));v.append(P.reshape(-1,3));q=np.arange((a-1)*b).reshape(a-1,b)[:,:-1].ravel()+o;Q=np.stack([q,q+b,q+b+1,q+1],1);p=P;t=np.cross(p[1,0]-p[0,0],p[1,1]-p[0,1]) if np.linalg.norm(np.cross(p[1,0]-p[0,0],p[1,1]-p[0,1]))>1e-14 else np.cross(p[-1,0]-p[0,0],p[-1,-1]-p[0,-1]);return Q,t
    def put(P,n): Q,t=quad(P);f.append(Q if t@n>0 else Q[:,::-1])
    E={};t=np.linspace(0,1,seg+1);norm=lambda p:p/np.linalg.norm(p,axis=-1,keepdims=True)
    for i,q in enumerate(F):
        P=V[q]+N[i]*r;c0=P.mean(0);m=len(q)
        for a in range(m):
            E.setdefault(tuple(sorted((q[a],q[(a+1)%m]))),[]).append(i)
            if i not in openf: put(np.array([[c0,(P[a]+P[(a+1)%m])/2],[(P[a-1]+P[a])/2,P[a]]]),N[i])
    for (a,b),(i,j) in E.items():
        h=unit(N[i]+N[j]);A=np.concatenate([norm(N[i]+(h-N[i])*t[:,None]),norm(h+(N[j]-h)*t[1:,None])]);put(np.stack([V[a]+A*r,(V[a]+V[b])/2+A*r,V[b]+A*r],1),h)
    for a in range(len(V)):
        I=[i for i,q in enumerate(F) if a in q];u=unit(sum(N[i] for i in I));x=unit(np.cross(u,X if abs(u[0])<.9 else Y));y=np.cross(u,x);I.sort(key=lambda i:math.atan2(N[i]@y,N[i]@x))
        for k_,i in enumerate(I):
            p,s_=unit(N[i]+N[I[k_-1]]),unit(N[i]+N[(I+I)[k_+1]]);S_,T_=t[:,None,None],t[None,:,None];B=norm(N[i]*(1-S_)*(1-T_)+s_*S_*(1-T_)+p*(1-S_)*T_+u*S_*T_);put(V[a]+B*r,u)
    raw(np.concatenate(v),np.concatenate(f),mat,c,k)
    return [(N[i],V[q]+N[i]*r) for i,q in enumerate(F)]
def inset(p,d,q,m=3):                                        # a flat shape (points against the clock) made smaller by d, its corners rounded by q
    n=len(p);o=[]
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n];u,v=unit(b-a),unit(c-b);l=lambda t:np.array([-t[1],t[0]]);nu,nv=l(u),l(v);w=nu+nv;w/=1+nu@nv;ce=b+w*(d+q);s0=math.atan2(-nu[1],-nu[0]);s1=math.atan2(-nv[1],-nv[0]);s1+=TAU*(s1<s0-1e-9)
        o+=[ce+q*np.array([math.cos(s),math.sin(s)]) for s in np.linspace(s0,s1,m+1)]
    return np.array(o)
def loft(F,rings,mat=HULL,c=(1,1,1),k=.35,cap=True):         # rings [(points in the plane, height)] from outside in, on the surface F; each has the same even number of points
    n=len(rings[0][0]);v=np.concatenate([F(p[:,0],p[:,1],np.full(n,h)) for p,h in rings]);m0=rings[-1][0].mean(0);top=max(h for _,h in rings);uv=np.concatenate([p+(p-m0)/np.maximum(np.linalg.norm(p-m0,axis=1),1e-6)[:,None]*(top-h) for p,h in rings]);i=np.arange(n);j=(i+1)%n;f=[np.stack([a*n+i,a*n+j,(a+1)*n+j,(a+1)*n+i],1) for a in range(len(rings)-1)]
    if cap: p,h=rings[-1];m=p.mean(0);v=np.r_[v,F(m[:1],m[1:],np.array([h]))];uv=np.r_[uv,m[None]];z=len(v)-1;b=(len(rings)-1)*n;e=np.arange(0,n,2);f.append(np.stack([np.full(len(e),z),b+e,b+e+1,b+(e+2)%n],1))
    raw(v,np.concatenate(f),mat,c,k,uv)
def plate(F,p,h0,h1,q,b,mat=HULL,c=(1,1,1),k=.35,d=0.,hole=None,deep=0.,m=3):   # a raised plate with a soft rim; hole: how far in from the edge it opens, deep: down to there
    I=lambda d,q:inset(p,d,max(q,1e-4),m)
    R_=[(I(d,q),h0),(I(d,q),h1-b)]+[(I(d+b*(1-math.cos(a)),q-b*(1-math.cos(a))),h1-b+b*math.sin(a)) for a in ((.5,1.0,math.pi/2) if m>1 else (math.pi/2,))]+([(I(d+b*1.6,q-b*1.6),h1)] if m>1 else [])
    if hole: R_+=[(I(hole-b,q),h1),(I(hole-b*.3,q),h1-b*.3),(I(hole,q),h1-b),(I(hole,q),deep)][0 if m>1 else 2:]
    loft(F,R_,mat,c,k,hole is None)
ngon=lambda n,r,o=0.,x=0.,y=0.:np.array([[x+r*math.cos(o+i*TAU/n),y+r*math.sin(o+i*TAU/n)] for i in range(n)])
def rod(F,line,n=20,mat=HULL,c=(1,1,1),x=0,y=0,k=.6,cap=True): loft(F,[(ngon(n,max(r,1e-4),0,x,y),h) for r,h in line],mat,c,k,cap)   # a turned piece along h: line [(radius, height)]
def lampat(F,x,y,r,mat=LAMP): rod(F,[(r*1.5,-.01*r),(r*1.5,r*.35),(r*1.05,r*.35)],10,HULL,GREY(),x,y,cap=False);rod(F,[(r,.2*r),(r*.8,.65*r),(r*.4,.85*r)],10,mat,(1,1,1),x,y)
def emblem(F,r,n,h,o=0.,lite=False):                            # the ringed hatch in the middle of a face
    b=r*.05
    if lite: plate(F,ngon(n,r,o),h-.01*r,h+.08*r,r*.12,b*2,GOLD,(.75,.75,.75),1.,m=1);plate(F,ngon(n,r*.62,o),h,h+.12*r,r*.08,b,HULL,GREY(.30,.45),1.,m=1);return
    plate(F,ngon(n,r,o),h-.01*r,h+.07*r,r*.12,b,HULL,GREY(.62,.72),1.,hole=r*.22,deep=h-.02*r,m=1);plate(F,ngon(n,r*.74,o),h-.02*r,h+.05*r,r*.10,b,GOLD,np.ones(3)*rnd(.7,.9),1.,m=1);plate(F,ngon(n,r*.46,o),h,h+.10*r,r*.08,b,HULL,GREY(.30,.42),1.,m=1)
    plate(F,ngon(n,r*.24,o),h,h+.13*r,r*.05,b*.6,GOLD,np.ones(3)*.9,1.,m=1)
def ringlamps(F,r,h,n=12):                                   # the fleet's ring of lamps on a pale disc
    plate(F,ngon(16,r*1.28),h-.01*r,h+.035*r,r*.2,r*.02,HULL,GREY(.68,.74),1.)
    for i in range(n): a=i*TAU/n;lampat(lambda u,v,z:F(u,v,z+h+.035*r),r*math.cos(a),r*math.sin(a),r*.105)
def craft(F,s):                                              # a small ship on its pad, nose along h
    f=lambda u,v,h:F(u*s,v*s,h*s);g=lambda a:GREY(.34*a,.5*a)
    plate(f,np.array([[-.09,-.06],[.09,-.06],[.09,.06],[-.09,.06]]),-.5,.35,.03,.02,HULL,g(1),1.);rod(f,[(.075,.30),(.05,.62),(.012,.95)],8,HULL,g(1.1))
    for y in (-1,1): v=np.array([[.05*y,-.02],[.42*y,-.02],[.42*y,.02],[.05*y,.02]]);plate(f,v if y>0 else v[::-1],-.42,.05,.008,.006,HULL,g(.9),1.);tube([f(np.array([.40*y]),np.array([0]),np.array([-.2]))[0],f(np.array([.40*y]),np.array([0]),np.array([.45]))[0]],.018*s,5,c=(.3,.3,.32))
def die(N,D,r,do=None,deflt='hatch',seg=3,ins=.05,col=None,k=.35,mat=HULL,trim=(1,1,1),lite=False,s=None):
    """a die: do(normal, i) says what a face carries: hatch, plain, bare (nothing), lamps, glow, port (a hangar), dots. Returns each face: (F on its plate, normal, middle, its smallest radius)"""
    N=np.asarray(N,float);D=np.broadcast_to(np.asarray(D,float),(len(N),));what=[(do(n,i) if do else None) or deflt for i,n in enumerate(N)];s=s or D.min();out=[]
    faces=rolled(N,D,r,GOLD,trim,seg,k,[i for i,w in enumerate(what) if w=='port'])
    for (n,P),w in zip(faces,what):
        m=P.mean(0);x=unit(P[0]-m);y=np.cross(n,x);p=np.stack([(P-m)@x,(P-m)@y],1);e=np.roll(p,-1,0)-p;ap=min(abs(p[:,0]*e[:,1]-p[:,1]*e[:,0])/np.linalg.norm(e,axis=1));F=frame(m,x,y,n);h=.045*s;c=IVORY() if col is None else col*rnd(.93,1.);cn=len(p);o=math.atan2(*(p[0]+p[1])[::-1]) if cn==4 else 0;out.append((lambda u,v,z,F=F,h=h:F(u,v,z+h),n,m+n*h,ap))
        if w=='bare': continue
        if w=='port':
            q=ap*.13;hole=ap*.42;deep=-ap*.75;plate(F,p,-.03*s,h,q,.022*s,mat,c,k,ap*ins,hole,deep);loft(F,[(inset(p,hole*.86,q),h*.4),(inset(p,hole*.86,q),h*1.45),(inset(p,hole*1.0,q),h*1.45),(inset(p,hole*1.04,q),h*.3),(inset(p,hole*1.04,q),deep)],TECH,(1,1,1),1.6/ap*.35,False)
            loft(F,[(inset(p,hole*.98,q),deep),(inset(p,hole*1.1,q),deep)],TECH,(1,1,1),2./ap*.35);rr=ap*.36;[lampat(lambda u,v,z,F=F:F(u,v,z+deep),rr*math.cos(a),rr*math.sin(a),ap*.045) for a in np.arange(6)*TAU/6];loft(F,[(inset(p,hole*1.0,q),deep*.45),(inset(p,hole*1.05,q),deep*.45),(inset(p,hole*1.05,q),deep*.55),(inset(p,hole*1.0,q),deep*.55)],EMBER,(1,1,1),.4,False);craft(lambda u,v,z,F=F:F(u,v,z-ap*.12),ap*.62);continue
        plate(F,p,-.03*s,h,ap*.13,.022*s,mat,c,k,ap*ins,m=1 if lite else 3)
        F2=lambda u,v,z,F=F,h=h:F(u,v,z+h);nn={4:8,5:5,3:6}.get(cn,6)
        if w=='hatch': emblem(F,ap*.40,nn,h,o+(TAU/16 if cn==4 else 0),lite)
        if w=='lamps': ringlamps(F,ap*.42,h)
        if w=='glow': a=ap*.32;plate(F,ngon(6,a,o),h-.01*s,h+.10*a,a*.15,a*.05,GOLD,(.8,.8,.8),1.,hole=a*.24,deep=h);plate(F,ngon(6,a*.74,o),h-.01*s,h+.03*a,a*.1,a*.03,EMBER,(1,1,1),.5)
        if w=='dots':                                        # pips
            for a in range(5): rr=ap*(.0 if a==4 else .5);lampat(F2,rr*math.cos(a*TAU/4+.785),rr*math.sin(a*TAU/4+.785),ap*.07)
        if w=='eye':                                         # a round window on the fire, in a deep brass ring
            a=ap*.66;rod(F2,[(a,-.02*s),(a,.035*s),(a*.96,.05*s),(a*.86,.05*s),(a*.80,.02*s),(a*.80,-.01*s)],24,GOLD,(1,1,1),cap=False);rod(F2,[(a*.81,-.012*s),(a*.7,.012*s),(a*.4,.035*s)],24,EMBER,(1,1,1),k=.9/s*.35)
            for i in range(7): lampat(F2,a*.46*math.cos(i*TAU/6)*(i>0),a*.46*math.sin(i*TAU/6)*(i>0),a*.085)
        if w=='heart':                                       # a window on the fire in the middle, held by struts, and bars to the corners
            a=ap*.55;plate(F,ngon(6,a,o),h-.01*s,h+.10*a,a*.12,a*.04,GOLD,(.8,.8,.8),1.,hole=a*.16,deep=h);plate(F,ngon(6,a*.84,o),h-.01*s,h+.02*a,a*.1,a*.02,TECH,(1,1,1),2.);lampat(F2,0,0,a*.26,EMBER)
            for i in range(6): q=a*.8*np.array([math.cos(o+i*TAU/6),math.sin(o+i*TAU/6)]);tube([F2(q[:1],q[1:],np.array([a*.07]))[0],F2(q[:1]*.3,q[1:]*.3,np.array([a*.12]))[0]],a*.025,5,GOLD,(.8,.8,.8))
        if w in ('heart','panel'):
            for i in range(cn):
                u=unit(p[i]);t=np.array([-u[1],u[0]]);z=lambda g,j,l,F2=F2,u=u,t=t:F2(g*u[0]+j*t[0],g*u[1]+j*t[1],l);l0,l1=ap*.62,np.linalg.norm(p[i])*.78;slab(z,l0,l1,-ap*.045,ap*.045,-.002*s,.014*s,.006*s,2,1,HULL,IVORY(.6,.7));slab(z,l0+ap*.05,l1-ap*.05,-ap*.012,ap*.012,.01*s,.018*s,.003*s,2,1,HULL,GREY(.2,.35))
                u=unit(p[i]+p[(i+1)%cn]);t=np.array([-u[1],u[0]]);z=lambda g,j,l,F2=F2,u=u,t=t:F2(g*u[0]+j*t[0],g*u[1]+j*t[1],l)
                for j in (-1,0,1): L=ap*rnd(.16,.24);slab(z,ap*rnd(.62,.68),ap*rnd(.80,.86),j*ap*.52-L,j*ap*.52+L,-.002*s,rnd(.008,.018)*s,.006*s,1,1,HULL,IVORY(.66,.86))
        if lite: continue
        if w in ('hatch','plain','lamps','glow'):            # small works near the corners and along the edges
            for a in range(cn):
                b=p[a]*(.66 if cn>3 else .60);u=unit(p[a]);t=np.array([-u[1],u[0]]);z=lambda g,j,l,F2=F2,b=b,u=u,t=t:F2(b[0]+g*u[0]+j*t[0],b[1]+g*u[1]+j*t[1],l);sz=ap*.075
                slab(z,-sz*.5,sz*.5,-sz,sz,-.002*s,.018*s,.004*s,mat=HULL,c=GREY(.38,.6));slab(z,-sz*.22,sz*.22,-sz*.7,sz*.7,.01*s,.024*s,.002*s,mat=HULL,c=GREY(.12,.2))
                u=unit(p[a]+p[(a+1)%cn]);t=np.array([-u[1],u[0]]);b=u*ap*.80;z=lambda g,j,l,F2=F2,b=b,u=u,t=t:F2(b[0]+g*u[0]+j*t[0],b[1]+g*u[1]+j*t[1],l);L=ap*rnd(.10,.24);slab(z,-ap*.02,ap*.02,-L,L,-.002*s,.010*s,.002*s,mat=HULL,c=GREY(.2,.5))
    return out
def face(fs,d): return max(fs,key=lambda q:q[1]@unit(d))     # the face that looks most along d
def bar(a,b,w,c):                                            # four sides, no ends
    d=unit(b-a);x=unit(np.cross(d,Z if abs(d[2])<.9 else X));y=np.cross(d,x);o=[w*(p*x+q*y) for p,q in ((1,1),(-1,1),(-1,-1),(1,-1))];v=[];f=[]
    for i in range(4): n=len(v);v+=[a+o[i],a+o[(i+1)%4],b+o[(i+1)%4],b+o[i]];f.append([n,n+1,n+2,n+3])
    G.add(v,f,np.array([[0,0],[.04,0],[.04,.5*np.linalg.norm(b-a)],[0,.5*np.linalg.norm(b-a)]]*4),np.asarray(c)+2,GOLD,False)
def lattice(a,b,w=.03,n=None,up=Z,t=.16,ends=True):          # a square arm of brass bars with crosses
    a,b=np.asarray(a,float),np.asarray(b,float);d=unit(b-a);L=np.linalg.norm(b-a);x=np.cross(d,up);x=unit(x) if np.linalg.norm(x)>1e-3 else X;y=np.cross(x,d);n=n or max(1,round(L/(2*w)));C=[(1,1),(-1,1),(-1,-1),(1,-1)];P=lambda j,s:a+d*L*s+w*(C[j%4][0]*x+C[j%4][1]*y);col=(.92,.92,.92)
    for j in range(4):
        bar(P(j,0),P(j,1),w*t*1.15,col)
        for i in range(n): bar(P(j,i/n),P(j+1,(i+1)/n),w*t*.7,(.8,.8,.8));bar(P(j+1,i/n),P(j,(i+1)/n),w*t*.7,(.8,.8,.8))
        for i in range(n+1): bar(P(j,i/n),P(j+1,i/n),w*t*.8,col)
    if ends:
        for o,s in ((a,1),(b,-1)): slab(frame(o,x,y if s>0 else -y,d*s),-w*1.5,w*1.5,-w*1.5,w*1.5,-w*.5,w*.35,w*.15,1,1,GOLD,(.8,.8,.8))
def neck(F,r,h0,h1,n=28):                                    # a jointed collar
    L=h1-h0;rod(F,[(r*.82,h0),(r*.82,h1)],n,TECH,(1,1,1),k=1.5,cap=False);m=max(2,round(L/(r*.42)))
    for i in range(m): a=h0+L*(i+.14)/m;b=h0+L*(i+.86)/m;e=(b-a)*.2;rod(F,[(r*.8,a),(r*(.96),a),(r,a+e),(r,b-e),(r*.96,b),(r*.8,b)],n,GOLD if i%2==0 else HULL,(.8,.8,.8) if i%2==0 else GREY(.3,.4),cap=False)
def nozzle(F,x,y,r,L):                                       # an engine along h, its fire inside
    c=np.array([.115,.10,.092]);G2=lambda u,v,h:F(u+x,v+y,h)
    rod(G2,[(r*.72,-.1*r),(r*.72,L*.16),(r*.9,L*.20),(r,L*.28),(r,L*.52),(r*.93,L*.55),(r*.93,L*.6),(r*1.0,L*.64),(r*.90,L*.97),(r*.86,L),(r*.76,L),(r*.72,L*.96),(r*.55,L*.45)],24,HULL,c,cap=False)
    rod(G2,[(r*.74,L*.62),(r*.62,L*.50),(r*.3,L*.48)],24,EMBER,(1,1,1),k=.6);rod(G2,[(r*.2,L*.45),(r*.17,L*.6),(r*.04,L*.72)],10,HULL,c*.6)
    for i in range(14):
        a=i*TAU/14;e=np.array([math.cos(a),math.sin(a)]);f=lambda u,v,h,e=e:G2(e[0]*(r*.97+h)-e[1]*u,e[1]*(r*.97+h)+e[0]*u,v);slab(f,-r*.07,r*.07,L*.22,L*.52,-.05*r,r*.09,r*.03,mat=HULL,c=c*rnd(.7,1.2));slab(lambda u,v,h,f=f:f(u,v,h-r*.09*(v-L*.62)/(L*.36)),-r*.08,r*.08,L*.65,L*.95,-.05*r,r*.05,r*.02,mat=HULL,c=c*rnd(.6,1.))
def turret(F,s,n=6,barrels=2,look=0.):                       # a gem with barrels, looking along x (turned by look)
    c,t=math.cos(look),math.sin(look);f=lambda u,v,h:F((u*c-v*t)*s,(u*t+v*c)*s,h*s);rod(f,[(.62,-.05),(.62,.10),(.5,.12)],16,GOLD,(.8,.8,.8))
    plate(f,ngon(n,.62,TAU/n/2),.1,.42,.1,.05,HULL,IVORY(),.5);loft(f,[(inset(ngon(n,.60,TAU/n/2),0,.1),.38),(inset(ngon(n,.60,TAU/n/2),.05,.09),.46),(inset(ngon(n,.60,TAU/n/2),.24,.05),.74),(inset(ngon(n,.60,TAU/n/2),.29,.03),.76)],HULL,IVORY(),.5);plate(f,ngon(n,.2,TAU/n/2),.74,.80,.03,.02,GOLD,(.9,.9,.9),1.)
    q=lambda x,y,z:f(np.array([x]),np.array([y]),np.array([z]))[0]
    for i in range(barrels): y=(i-(barrels-1)/2)*.24;tube([q(.3,y,.36),q(.72,y,.36)],.085*s,8,c=(.34,.34,.36));tube([q(.7,y,.36),q(1.35,y,.36)],.045*s,8,c=(.26,.26,.28));tube([q(1.28,y,.36),q(1.42,y,.36)],.065*s,8,c=(.2,.2,.22))
def spikes(F,s,n=4,spread=.5):                               # a bundle of aerials along h
    for i in range(n):
        a=i*TAU/n+.4;r=spread*s*(.2+.25*(i%2));q=lambda h,o=1.:F(np.array([r*math.cos(a)*o]),np.array([r*math.sin(a)*o]),np.array([h*s]))[0];l=rnd(.7,1.4)
        tube([q(-.05),q(.3)],.05*s,6,c=(2.42,2.42,2.44));tube([q(.28),q(.3+l*.5),q(.3+l)],.026*s,5,c=(2.42,2.42,2.44),r1=.008*s)
def thorn(F,r,L):                                            # a brass spike on a collar, along h
    rod(F,[(r*1.5,-.02),(r*1.5,r*.35),(r*1.35,r*.5),(r*1.12,r*.5),(r*1.12,r*.8),(r*.98,r*.9),(r*.5,L*.55),(r*.12,L*.96),(r*.03,L)],16,GOLD,(1,1,1))
def bowl(F,r):                                               # the great brass dish, open along h, its horn in the middle
    q=np.linspace(.08,1,9);pr=lambda o:[(r*a,r*(.36*a*a+o)) for a in q];rod(F,pr(0)[::-1],36,GOLD,(1.,1.,1.),cap=True);rod(F,[(r*.08,-.03*r)]+[(a,b-.02*r) for a,b in pr(0)[1:]]+[(r*1.02,r*.36)],36,GOLD,(.75,.75,.75),cap=False);rod(F,[(r*1.02,r*.34),(r*1.035,r*.36),(r*1.02,r*.385),(r*.99,r*.38),(r*.985,r*.355)],36,GOLD,(1,1,1),cap=False)
    rod(F,[(r*.15,0),(r*.13,r*.2),(r*.10,r*.24),(r*.10,r*.5),(r*.13,r*.52),(r*.12,r*.62),(r*.05,r*.66)],16,GOLD,(1,1,1));lampat(lambda u,v,h:F(u,v,h+r*.655),0,0,r*.04)
    for a in np.arange(12)*TAU/12: p=[F(np.array([math.cos(a)*r*b]),np.array([math.sin(a)*r*b]),np.array([r*(.36*b*b-.03)]))[0] for b in (.12,.4,.7,1.)];tube(p,r*.012,4,GOLD,(2.7,2.7,2.7))
W=np.array([[0,1,0,0],[-1,0,0,0],[0,0,1,0],[0,0,0,1.]])     # the ships are built nose to +x; the pages want it to +z, which is -y here
