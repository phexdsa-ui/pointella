# Pieces for warships of plates, on kit.py, dicekit.py and builds.py: the nose is +x, port +y, up +z; W turns a finished ship for the pages.
from builds import *
WEAR[0]=1.55;ST=lambda a=.09,b=.18:np.array([.80,.95,1.12])*rnd(a,b)*(.72 if R.random()<.22 else 1.)*1.15   # cool grey, every fifth plate a darker one
def quad(a,b,c,d):                                           # a flat or twisted field from a: u towards b, v towards d; its outside is u x v. Returns the surface, its length, its width
    a,b,c,d=[np.asarray(k,float) for k in (a,b,c,d)];L=max((np.linalg.norm(b-a)+np.linalg.norm(c-d))/2,1e-3);B=max((np.linalg.norm(d-a)+np.linalg.norm(c-b))/2,1e-3);n=np.cross(b-a+c-d,d-a+c-b);n/=np.linalg.norm(n)+1e-12
    def P(u,v,h): s=(np.asarray(u,float)/L)[...,None];t=(np.asarray(v,float)/B)[...,None];return (a*(1-s)+b*s)*(1-t)+(d*(1-s)+c*s)*t+n*np.asarray(h,float)[...,None]
    return P,L,B
class Look: c=staticmethod(lambda:ST(.22,.40));h=(.002,.010);cell=(.13,.075);under=TECH;fine=95.;skip=.05
def plated(P,L,B,c=None,h=None,cell=None,skip=0.,under=None):   # works below, plates in a loose bond above
    u=Look.under if under is None else under;skin(P,0,L,0,B,-.006,2,2,u) if L>.02 and B>.004 else None;cu,cv=cell or Look.cell;bricks(P,0,L,0,B,max(1,round(L/cu)),max(1,round(B/cv)),h or Look.h,.0032,.0022,c or Look.c,skip or Look.skip*(L*B>.012));fine(P,L,B,(h or Look.h)[1],c or Look.c)
def fine(P,L,B,h,c):                                        # the small things on a field: hatches, slits, bolts, pipes, lit slots
    if B<.05 or L<.07: return
    for _ in range(R.poisson(L*B*Look.fine)):
        w=min(rnd(.018,.045),L*.4);d=min(rnd(.010,.020),B*.3);u=rnd(w,L-w);v=rnd(d+.006,B-d-.006) if B>2*d+.014 else B/2;k=R.random()
        if k<.30: slab(P,u-w*.6,u+w*.6,v-d,v+d,h-.004,h+.0035,.0015,c=c());slab(P,u-w*.42,u+w*.42,v-d*.6,v+d*.6,h,h+.006,.0015,c=c())
        elif k<.55: slab(P,u-w*.62,u+w*.62,v-d*1.05,v+d*1.05,h-.004,h+.003,.001,c=ST(.05,.08));[slab(P,u-w*.55+w*1.1*i/5,u-w*.55+w*1.1*(i+.55)/5,v-d*.85,v+d*.85,h,h+.007,.001,c=c()) for i in range(5)]
        elif k<.72: [rod(lambda a,b,q,x=x:P(a+x,b+v,q+h),[(.0032,-.004),(.0032,.002),(.0018,.004)],6,HULL,ST(.35,.5)) for x in np.linspace(u-w,u+w,6)]
        elif k<.88: [tube([P(np.array([a]),np.array([v+j*.007]),np.array([h+.003]))[0] for a in (u-w,u,u+w)],.0028,5,c=ST(.16,.3)) for j in range(1+R.integers(3))]
        else: slab(P,u-w*.5,u+w*.5,v-.0035,v+.0035,h-.004,h+.004,.001,mat=TEAL)
def form(secs,mir=False,closed=True,c=None,ends=True,**k):    # a hull through sections [(x,[(y,z),..])], bow first or last; points go round so that top runs outboard (+y): top middle, out, down, in. mir: its twin at -y too
    secs=sorted(secs,key=lambda q:q[0]);out={};n=len(secs[0][1]);R_=range(n if closed else n-1)
    for s in ((1,-1) if mir or not closed else (1,)):
        T=[np.array([[x,y*s,z] for y,z in p]) for x,p in secs]
        for j in range(len(T)-1):
            for i in R_:
                p,q=i,(i+1)%n;p,q=(p,q) if s>0 else (q,p);a,b,cc,d=T[j][p],T[j+1][p],T[j+1][q],T[j][q]
                if max(np.linalg.norm(d-a),np.linalg.norm(cc-b))<.004: continue
                Q=quad(a,b,cc,d);out[i,j,s]=Q;col=c(i,j) if c else None;plated(*Q,c=col,**k)
        if ends and closed:
            for p,w in ((T[0],-1),(T[-1],1)):
                m=p.mean(0);[G.add(np.array([m,p[i],p[(i+1)%n],m]),np.array([[0,1,2,3]] if (w*s>0) else [[3,2,1,0]]),np.array([[0,0],[.1,0],[.1,.1],[0,.1]]),ST(.10,.14),HULL,False) for i in range(n)] if 0 else rim(p,w)
    if ends and not closed:
        for (x,p),w in ((secs[0],-1),(secs[-1],1)): q=np.array([[x,y,z] for y,z in p]+[[x,-y,z] for y,z in p[-2:0:-1]]);rim(q,w)
    return out
def rim(p,w):                                                # closes an end with a dark plate
    a,b=p.min(0),p.max(0);dy,dz=(b-a)[1:]
    if dy<.02 or dz<.02: return
    q=p[:,1:].copy();ar=(q[:,0]*np.roll(q[:,1],-1)-np.roll(q[:,0],-1)*q[:,1]).sum();q=q if ar>0 else q[::-1];e=p[:,0].mean();u=q if w>0 else np.stack([-q[::-1,0],q[::-1,1]],1)
    keep=[i for i in range(len(u)) if np.linalg.norm(u[i]-u[i-1])>1e-4];plate(frame([e,0,0],[0,w,0],Z,[w,0,0]),u[keep],-.004,.006,.002,.003,HULL,ST(.12,.18),1.,m=1)
def wing(r0,r1,t0,t1,y0,y1,z0,z1,h0,h1,c=None,guns=0,edge=TEAL):   # both wings: root from x r0 (front) to r1, tip t0 to t1; h: half thick
    for s in (1,-1):
        A,B,C,D=[np.array(k,float) for k in ([r1,s*y0,z0],[r0,s*y0,z0],[t0,s*y1,z1],[t1,s*y1,z1])];up=lambda p,h:p+[0,0,h];w=lambda *q:q if s>0 else (q[3],q[2],q[1],q[0])
        f=.12;mid=lambda p,q:p*(1-f)+q*f;a,b,cc,d=mid(A,B),mid(B,A),mid(C,D),mid(D,C)
        plated(*quad(*w(up(a,h0),up(b,h0),up(cc,h1),up(d,h1))),c=c);plated(*quad(*w(up(d,-h1),up(cc,-h1),up(b,-h0),up(a,-h0))),c=c)
        plated(*quad(*w(up(b,h0),B,C,up(cc,h1))),c=lambda:ST(.4,.6));plated(*quad(*w(C,B,up(b,-h0),up(cc,-h1))),c=lambda:ST(.3,.45));plated(*quad(*w(A,up(a,h0),up(d,h1),D)));plated(*quad(*w(D,up(d,-h1),up(a,-h0),A)))
        Q=quad(*w(up(a,h0),up(b,h0),up(cc,h1),up(d,h1)))
        if edge is not None: tline(Q[0],[(Q[1]*.72,Q[2]*.2),(Q[1]*.72,Q[2]*.55),(Q[1]*.6,Q[2]*.75)],.0035,.013,edge)
        plate(frame([(t0+t1)/2,s*y1,z1],X*s,Z,[0,s,0]),np.array([[-(t0-t1)/2*1.05,-h1*1.6],[(t0-t1)/2*1.05,-h1*1.6],[(t0-t1)/2*1.05,h1*1.6],[-(t0-t1)/2*1.05,h1*1.6]]),-.012,.012,.006,.004,HULL,ST(.2,.3),1.)
        if guns: gunpipe([t0-.06,s*(y1+.012),z1],guns)
def gunpipe(o,L,r=.011): o=np.array(o,float);tube([o-[.10,0,0],o+[.03,0,0]],r*1.8,10,c=ST(.2,.3));tube([o,o+[L,0,0]],r*.75,8,c=ST(.25,.35));tube([o+[L*.82,0,0],o+[L*1.0,0,0]],r*1.2,8,c=ST(.14,.2))
def barrel(F,line,n=10,c=None,k=1.):                         # a turned body along h, plated: line [(radius, h)]
    rod(F,line,40,TECH,(1,1,1),cap=False)
    for (r0,h0),(r1,h1) in zip(line[:-1],line[1:]):
        if h1-h0<.02: continue
        L=math.hypot(h1-h0,r1-r0);m=max(1,round((h1-h0)/.09))
        for e in range(m):
            for i in range(n):
                if R.random()<.06: continue
                t=(i+.5*(e%2))*TAU/n
                def S(u,v,h,t=t): g=np.asarray(v)/L;r=r0+(r1-r0)*g;q=np.asarray(u)/max(r0,r1)+t;nn=(r+np.asarray(h));return F(nn*np.cos(q),nn*np.sin(q),h0+(h1-h0)*g+0*q)
                w=math.pi/n*max(r0,r1);slab(S,-w+.003,w-.003,L*e/m+.003,L*(e+1)/m-.003,-.006,rnd(.002,.010),.003,3,1,HULL,(c or Look.c)())
def nacelle(o,r,L,glow=TEAL,intake=True,c=None,petals=10):    # an engine: intake ahead, fire astern; o its middle
    F=FR(np.asarray(o,float)+[L/2,0,0],-X);barrel(F,[(r*.80,0),(r,L*.12),(r*1.0,L*.62),(r*.86,L*.80)],max(8,round(r*90)),c)
    for h,w in ((.10,1.05),(.64,1.05)): rod(F,[(r*w*.96,L*h-.014),(r*w*1.03,L*h-.008),(r*w*1.03,L*h+.008),(r*w*.96,L*h+.014)],32,HULL,ST(.4,.6),cap=False)
    if intake: rod(F,[(r*.82,.0),(r*.80,-.012),(r*.66,-.012),(r*.60,.03),(r*.30,.03),(r*.26,-.004),(r*.12,-.02),(.001,-.024)],28,HULL,ST(.2,.28))
    else: rod(F,[(r*.8,.004),(r*.7,-.02),(.001,-.024)],28,HULL,ST(.2,.28))
    rod(F,[(r*.84,L*.78),(r*.80,L*.9),(r*.70,L*.9)],28,TECH,(1,1,1),cap=False)
    for i in range(petals): t=i*TAU/petals;S=lambda u,v,h,t=t:F((r*.80+h)*np.cos(t+u/r),(r*.80+h)*np.sin(t+u/r),L*.80+v);slab(S,-r*.24,r*.24,0,L*.20,-.012,.012,.004,2,1,HULL,ST(.22,.36))
    rod(F,[(r*.72,L*.985),(r*.60,L*.93)],28,glow,(1,1,1),cap=False);rod(F,[(r*.60,L*.93),(r*.02,L*.91)],28,CORE if glow==TEAL else glow,(1,1,1),k=1.)
    for t in (.7,2.4): tline(lambda u,v,h,t=t:F((r+h)*np.cos(t+np.asarray(u)/r),(r+h)*np.sin(t+np.asarray(u)/r),np.asarray(v)),[(0,L*.2),(0,L*.5)],.003,.014,TEAL)
def gun(o,s,look=0.,tilt=.12,n=2,c=None):                     # a turret with n barrels
    o=np.asarray(o,float);d=np.array([math.cos(look),math.sin(look),0]);F=frame(o,d,np.cross(Z,d),Z);c=c or (lambda:ST(.24,.38));rod(F,[(s*.62,-.01),(s*.62,s*.12),(s*.5,s*.2)],20,HULL,c())
    plate(F,np.array([[-.62,-.42],[.35,-.42],[.62,-.22],[.62,.22],[.35,.42],[-.62,.42]])*s,s*.18,s*.62,s*.06,s*.08,HULL,c(),1.);plate(F,np.array([[-.5,-.28],[.2,-.28],[.2,.28],[-.5,.28]])*s,s*.6,s*.74,s*.05,s*.05,HULL,c(),1.)
    for i in range(n): v=(i-(n-1)/2)*s*.36;p=lambda u,F=F,v=v:F(np.array([u*s]),np.array([v]),np.array([s*.40+u*s*tilt]))[0];tube([p(.5),p(.85)],s*.12,10,c=ST(.2,.28));tube([p(.6),p(1.9)],s*.065,8,c=ST(.26,.36));tube([p(1.7),p(1.95)],s*.095,8,c=ST(.14,.2))
def ringmark(F,r,n=14,mat=TEAL): [rod(F,[(r*.13,0),(r*.13,.007),(r*.08,.011)],10,mat,(1,1,1),r*math.cos(i*TAU/n),r*math.sin(i*TAU/n)) for i in range(n)]   # the fleet's ring of lamps
def on(Q,u,v,turn_=0.):                                      # a flat frame on a field, at shares u, v of it
    P,L,B=Q;z=np.zeros(1);o=P(np.array([u*L]),np.array([v*B]),z)[0];x=unit(P(np.array([u*L+.01]),np.array([v*B]),z)[0]-o);y=P(np.array([u*L]),np.array([v*B+.01]),z)[0]-o;n=unit(np.cross(x,y));return frame(o,x,np.cross(n,x),n)
def chevron(Q,u,w=.35,lean=.10,wd=.004,mat=TEAL): P,L,B=Q;tline(P,[(u*L-lean,B*(.5-w)),(u*L,B*.5),(u*L-lean,B*(.5+w))],wd,.014,mat)
def greeble(Q,n,u=(.08,.92),v=(.12,.88),size=(.02,.07),h=(.01,.035),c=None): P,L,B=Q;[box(P,rnd(*u)*L,rnd(*v)*B,-.002,rnd(*h),rnd(*size),rnd(size[0],size[1]*.6),ch=.004,c=(c or Look.c)()) for _ in range(n)]
def fin(o,x0,x1,tip0,tip1,h,lean=0.,t=.012,c=None):           # both fins standing on the hull at y=o[1]
    for s in (1,-1):
        y=s*o[1];z=o[2];d=np.array([0,s*math.sin(lean),math.cos(lean)]);a,b=np.array([x1,y,z]),np.array([x0,y,z]);p=np.array([tip0,y,z])+d*h;q=np.array([tip1,y,z])+d*h;n=np.cross(X,d);n=n/np.linalg.norm(n)*t
        plated(*quad(b+n,a+n,q+n*.4,p+n*.4) if (np.cross(a-b,p-b)@n)>0 else quad(a+n,b+n,p+n*.4,q+n*.4),c=c);m=-n;plated(*quad(b+m,a+m,q+m*.4,p+m*.4) if (np.cross(a-b,p-b)@m)>0 else quad(a+m,b+m,p+m*.4,q+m*.4),c=c);tube([b,p],t*1.1,6,c=ST(.4,.55)+2,r1=None);tube([p,q],t*.6,6,c=ST(.4,.5)+2);tube([a,q],t*1.0,6,c=ST(.3,.4)+2)
def spikes_(o,d,L,r,c=(.27,.30,.34)): F=FR(o,d);rod(F,[(r*1.5,-.01),(r*1.5,.012),(r,.022),(r*.05,L)],14,HULL,c)
def tower(o,secs,c=None): return [plate(FR(np.asarray(o,float)+[x,0,z],Z,X),np.array([[-a*1.,-b],[a*.7,-b],[a,-b*.6],[a,b*.6],[a*.7,b],[-a,b]]),0,h,.008,.010,HULL,(c or (lambda:ST(.26,.42)))(),1.) for x,z,a,b,h in secs]
def glass(o,secs): return form([(o[0]+x,[(0,o[2]+z),(w*.55,o[2]+z*.9),(w,o[2])]) for x,w,z in secs],closed=False,ends=False,c=lambda i,j:(lambda:np.array([.025,.045,.055])*rnd(.8,1.3)),under=HULL,cell=(.10,.06),h=(.002,.004))
