# Smooth shells for the curved fleets, on shipkit.py: a hull as one skin (Body), wings and hooks between two edges (blade), gold inlays and black windows that lie on them.
from shipkit import *
WHITE_=(1.,1.,1.);ONYX=PAINT;SPARK=[EMBER]           # SPARK: what the small lights on a wing are made of
def slopes(x,y):                                             # a smooth line through points that never overshoots (PCHIP)
    h=np.diff(x);d=np.diff(y)/h;m=np.zeros(len(x));m[0],m[-1]=d[0],d[-1]
    for i in range(1,len(x)-1): m[i]=0 if d[i-1]*d[i]<=0 else (h[i-1]+h[i])*3/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i])
    return m
def via(x,y):
    x=np.asarray(x,float);y=np.asarray(y,float);m=slopes(x,y)
    def f(q): q=np.clip(np.asarray(q,float),x[0],x[-1]);i=np.clip(np.searchsorted(x,q,side='right')-1,0,len(x)-2);h=x[i+1]-x[i];t=(q-x[i])/h;return y[i]*(1+2*t)*(1-t)**2+h*m[i]*t*(1-t)**2+y[i+1]*t*t*(3-2*t)+h*m[i+1]*t*t*(t-1)
    return f
def curve(p,n=48):                                           # n points evenly along a round line through these
    p=np.asarray(p,float);k=np.concatenate([p[:1]*2-p[1:2],p,p[-1:]*2-p[-2:-1]]);o=[]
    for i in range(len(p)-1):
        a,b,c,d=k[i:i+4];t=np.linspace(0,1,24,endpoint=False)[:,None];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    q=np.concatenate(o+[p[-1:]]);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];u=np.linspace(0,s[-1],n);return np.stack([np.interp(u,s,q[:,i]) for i in range(q.shape[1])],1)
def sheet(V,C,mat=HULL,c=WHITE_,k=1.0,uv=None):             # a soft skin over a grid of points (n,m,3); C: points inside it, so it faces out
    V=np.asarray(V,float);n,m=V.shape[:2];C=np.broadcast_to(np.asarray(C,float),V.shape);a=V[1:,1:]-V[:-1,:-1];b=V[:-1,1:]-V[1:,:-1];N=np.cross(a,b);o=(V-C)[:-1,:-1];f=grid(n-1,m-1);f=f if (N*o).sum()>0 else f[:,::-1]
    if uv is None: s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(V,axis=0),axis=2).max(1))];w=np.concatenate([np.zeros((n,1)),np.cumsum(np.linalg.norm(np.diff(V,axis=1),axis=2),1)],1);uv=np.stack([np.repeat(s[:,None],m,1),w-w[:,m//2:m//2+1]],-1)*k+R.uniform(0,1,2)
    p=V.reshape(-1,3);f=f[[len({tuple(np.round(p[j],6)) for j in q})>=3 for q in f]];G.add(p,f,uv.reshape(-1,2),c,mat,True)
class Body:                                                  # a hull along x: at each x its half width, top, bottom, middle line (y, z) and how square it is
    def __init__(s,x,w,t,b,z=0.,y=0.,e=2.1): x=np.asarray(x,float);o=np.argsort(x);g=lambda v:via(x[o],np.broadcast_to(np.asarray(v,float),x.shape)[o]);s.x0,s.x1=x.min(),x.max();s.w,s.t,s.b,s.z,s.y=map(g,(w,t,b,z,y));s.e=e
    def at(s,x,a,h=0.): x,a=np.broadcast_arrays(np.asarray(x,float),np.asarray(a,float));q=2/s.e;c,n=np.cos(a),np.sin(a);return np.stack([x,s.y(x)+(s.w(x)+h)*np.sign(c)*np.abs(c)**q,s.z(x)+np.where(n>=0,s.t(x)+h,s.b(x)+h)*np.sign(n)*np.abs(n)**q],-1)   # a: 0 port side, pi/2 top, pi starboard
    def mid(s,x): return np.stack([x,s.y(x),s.z(x)],-1)
    def skin(s,a0,a1,mat=HULL,h=0.,n=72,m=28,x0=None,x1=None,c=WHITE_,ease=True):
        u=np.linspace(0,1,n);u=(1-np.cos(u*math.pi))/2 if ease else u;x=(x0 if x0 is not None else s.x0)+((x1 if x1 is not None else s.x1)-(x0 if x0 is not None else s.x0))*u;X_,A=np.meshgrid(x,np.linspace(a0,a1,m),indexing='ij');sheet(s.at(X_,A,h),s.mid(X_),mat,c)
    def hull(s,gold=.006,belt=.36,keel=HULL):               # white above, a gold line, a belt of lit works set in, a keel
        s.skin(0,math.pi);[s.skin(a-belt if a<1 else a,a if a<1 else a+belt,TECH,-.010,m=6) for a in (0.,math.pi)];s.skin(-math.pi+belt,-belt,keel,0.,m=20)
        for a in (0.,math.pi,-belt,-math.pi+belt): s.line([(s.x0+.002,a),(s.x1-.002,a)],gold if a in (0.,math.pi) else gold*.6)
        for x,w in ((s.x0,-1),(s.x1,1)):
            a=np.linspace(-math.pi,math.pi,33)
            if s.w(x)>.012: p=s.at(np.full(33,x),a);sheet(np.stack([p,np.repeat(s.mid(np.array([x])),33,0)]),[x-w*.1,s.y(x),s.z(x)],ONYX)
    def pts(s,p,h=0.,n=40): q=curve(p,n);return s.at(q[:,0],q[:,1],h)
    def line(s,p,r=.005,mat=GOLD,n=40,h=0.): q=s.pts(p,h,n);tube(q,r,6,mat,WHITE_)
    def pane(s,p,w,mat=ONYX,rim=.005,n=36,h=.004,both=True):   # a long lens along the line p [(x, angle)], w wide in the middle, in a gold frame
        for f in ((lambda a:a),(lambda a:math.pi-a)) if both else ((lambda a:a),):
            q=curve([(x,f(a)) for x,a in p],n);r=s.at(q[:,0],q[:,1],h);d=np.gradient(r,axis=0);nn=r-s.mid(q[:,0]);side=np.cross(d,nn);side/=np.linalg.norm(side,axis=1,keepdims=True)+1e-9;v=np.sin(np.linspace(0,math.pi,n))**.6*w;v[[0,-1]]=.0005
            nn/=np.linalg.norm(nn,axis=1,keepdims=True);u=np.linspace(-1,1,7);V=r[:,None]+side[:,None]*(v[:,None]*u)[...,None]+nn[:,None]*((1-u**2)*.10*v[:,None])[...,None];V=np.array([[s.drop(V[i,j],h,.10*v[i]*(1-u[j]**2)) for j in range(7)] for i in range(n)]);sheet(V,V-nn[:,None]*.1,mat)
            if rim: tube(np.concatenate([V[:,0],V[::-1,-1],V[:1,0]]),rim,6,GOLD,WHITE_)
    def drop(s,p,h,g):                                       # a point set down on the skin again
        y=(p[1]-s.y(p[0]))/max(s.w(p[0]),1e-4);z=p[2]-s.z(p[0]);z/=max(s.t(p[0]) if z>=0 else s.b(p[0]),1e-4);q=s.e/2;a=math.atan2(np.sign(z)*abs(z)**q,np.sign(y)*abs(y)**q);return s.at(p[0],a,h+g)
def blade(outer,inner,th,z=None,gold=.13,n=56,mir=True,inlay=True,wall=TECH,rim=.004):   # a wing between two edges [(x,y[,z])], th: half thickness along it; the outer edge is gold, the inner one dark works
    for s in ((1,-1) if mir else (1,)):
        o,i=[curve([(p[0],p[1]*s,p[2] if len(p)>2 else 0.) for p in e],n) for e in (outer,inner)];t=np.linspace(0,1,n);T=via(np.linspace(0,1,len(th)),th)(t) if np.ndim(th) else np.full(n,float(th));W_=np.linalg.norm(o-i,axis=1);T=np.minimum(T,W_*.42);C=(o+i)/2
        def P(u,h): u=np.asarray(u,float);h=np.asarray(h,float);V=i[:,None]+(o-i)[:,None]*u[None,:,None];V[...,2]+=T[:,None]*h[None];return V
        g=min(gold,.4);u=np.linspace(.05,1-g,12);cr=lambda u:.42+.58*np.sin(np.clip(u,0,1)*math.pi)**.7*(1-.35*u);top=cr(u);e=cr(np.array([1-g]))[0]
        sheet(P(u,top),C[:,None]);sheet(P(u,-top*.8),C[:,None]);sheet(P([1-g,1-g*.35,1.],[e+.05,e*.62,0]),C[:,None],GOLD);sheet(P([1.,1-g*.35,1-g],[0,-e*.6,-e*.8-.04]),C[:,None],GOLD);v=np.array([.05,.0,.02,.02,.0,.05]);sheet(P(v,[cr(.05),.30,.22,-.22,-.30,-cr(.05)*.8]),C[:,None],wall)
        tube(P([1-g],[e+.03])[:,0],rim,5,GOLD,WHITE_)
        if inlay: q=P([.16],[cr(np.array([.16]))[0]])[:,0];tube(q[2:-2]+[0,0,.0015],rim*.8,5,GOLD,WHITE_);q=P([.62],[cr(np.array([.62]))[0]])[:,0];tube(q[n//6:-n//5]+[0,0,.003],rim*.7,5,GOLD,WHITE_);p=P([.30,.50],cr(np.array([.30,.50])));[lamp(p[j,k]+[0,0,.001],.005,SPARK[0]) for j in range(n//5,n-n//5,5) for k in (0,) if W_[j]>.10]
def fang(o,pts,w,t,mat=HULL,edge=GOLD,mir=True,dark=False):  # a fin that rises along pts [(x,z)] from o: w wide along x at its foot, t thick; its front edge gold
    for s in ((1,-1) if mir else (1,)):
        c=curve([(o[0]+p[0],(o[1]+(p[2] if len(p)>2 else 0))*s,o[2]+p[1]) for p in pts],30);k=(1-np.linspace(0,1,30)**1.6);k[-1]=.012;a=np.linspace(0,TAU,17);d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);f=np.stack([d[:,2],0*d[:,0],-d[:,0]],1);f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-9
        V=lambda A,g=1.:c[:,None]+f[:,None]*(np.cos(A)*w/2*g)[None,:,None]*k[:,None,None]+np.array([0,1,0])[None,None]*(np.sin(A)*t/2*g)[None,:,None]*k[:,None,None]
        sheet(V(a),c[:,None],mat);b=np.linspace(-.9,.9,9);sheet(V(b,1.06),c[:,None],edge) if edge is not None else None
        if dark: b=np.linspace(-.6,.6,7)+(-math.pi/2 if s>0 else math.pi/2);sheet(V(b,1.03),c[:,None],TECH)
def bulb(o,L,r,glow=EMBER,intake=True,mir=True,cone=False):    # a white engine with gold rings, fire astern
    for s in ((1,-1) if mir else (1,)):
        F=FR([o[0]+L/2,o[1]*s,o[2]],-X);f=lambda q,m,c=WHITE_:rod(F,q,40,m,c,cap=False)
        f([(r*k,L*h) for k,h in ((.70,0),(.86,.10),(.97,.25),(1.,.42),(.96,.6),(.84,.76))],HULL);[f([(r*k*.97,L*h-.010),(r*k*1.05,L*h-.004),(r*k*1.05,L*h+.004),(r*k*.97,L*h+.010)],GOLD) for k,h in ((.93,.18),(.97,.58))];f([(r*.86,L*.75),(r*.90,L*.77),(r*.74,L*.99),(r*.66,L*1.0),(r*.60,L*.93)],GOLD);f([(r*.60,L*.93),(r*.02,L*.90)],glow)
        f([(r*.74,.012),(r*.76,-.008),(r*.68,-.012),(r*.62,.01)],GOLD);f([(r*.62,.01),(r*.5,.03),(r*.2,.02),(.001,-.03)] if not cone else [(r*.68,-.006),(r*.5,-L*.12),(r*.22,-L*.26),(.001,-L*.34)],ONYX if not cone else GOLD)
        if intake: [rod(lambda u,v,h,t=t:F(np.asarray(u)+r*.42*math.cos(t),np.asarray(v)+r*.42*math.sin(t),h),[(r*.07,.04),(r*.07,-.004),(r*.03,-.01)],8,GOLD,WHITE_) for t in np.arange(8)*TAU/8]
def globe(o,r,mat=SWIRL,n=48,m=28):                          # a ball whose picture sits in its middle
    b=np.linspace(-math.pi/2,math.pi/2,m);a=np.linspace(0,TAU,n+1);B,A=np.meshgrid(b,a,indexing='ij');V=np.asarray(o,float)+r*np.stack([np.cos(B)*np.cos(A),np.cos(B)*np.sin(A),np.sin(B)],-1);sheet(V,o,mat,uv=.5+.48*np.stack([np.cos(B)*np.cos(A)*.7+np.sin(B)*.3,np.cos(B)*np.sin(A)*.7+np.sin(B)*.3],-1))
def ringed(o,line,mat=HULL,seg=80,c=WHITE_,a0=0,a1=TAU,sx=1.,sy=1.,k=1.0):   # a turned shell round z at o: line [(radius, z)] , outside to the right of its way up
    q=np.asarray(line,float);a=np.linspace(a0,a1,seg+1);V=np.stack([o[0]+q[:,None,0]*np.cos(a)*sx,o[1]+q[:,None,0]*np.sin(a)*sy,o[2]+np.repeat(q[:,1:2],seg+1,1)],-1);d=np.gradient(q,axis=0);n=np.stack([d[:,1],-d[:,0]],1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;C=V-.01*np.stack([n[:,None,0]*np.cos(a),n[:,None,0]*np.sin(a),np.repeat(n[:,1:2],seg+1,1)],-1);sheet(V,C,mat,c,k)
def hoop(o,r,w,mat=GOLD,sx=1.,sy=1.,a0=0,a1=TAU,seg=96): a=np.linspace(a0,a1,seg+1);tube(np.stack([o[0]+r*sx*np.cos(a),o[1]+r*sy*np.sin(a),np.full(seg+1,o[2])],1),w,8,mat,WHITE_)
def claw_(p,w,t,out,back=ONYX,foot=.18):                               # a petal along p: w its half width sideways, t its thickness, out: its white side looks away from this point
    c=curve(p,28);k=np.sin(np.linspace(foot,1,28)*math.pi)**.75;k[-1]=.02;d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);r=c-np.asarray(out,float);r-=(r*d).sum(1,keepdims=True)*d;r/=np.linalg.norm(r,axis=1,keepdims=True);q=np.cross(d,r);u=np.linspace(-1,1,11)
    S=lambda g:c[:,None]+q[:,None]*(u*w)[None,:,None]*k[:,None,None]+r[:,None]*(g*t*(1-u**2))[None,:,None]*k[:,None,None]
    C=c[:,None];sheet(S(1.),C-r[:,None]*.05,HULL);sheet(S(-.4),C+r[:,None]*.05,back);[tube(S(0.)[:,j],.006,6,GOLD,WHITE_) for j in (0,-1)]
