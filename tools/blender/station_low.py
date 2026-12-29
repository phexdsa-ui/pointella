# The light Aerie's shapes; low.py runs this. Each patch faces outwards.
LINES=('RingA','RingB','Spire','Pier','Gate','Pad')          # the parts whose edges glow in the highlights
# --- spire
s=new('Spire');s.lathe([(.18,-.40),(.42,-.415),(.62,-.36),(.82,-.255),(.965,-.13),(1.0,-.08),(1.0,.05),(.93,.112),(.80,.17),(.66,.212),(.60,.235),(.47,.275),(.385,.29)],48)
for z0,z1,r0,r1,rc,ch,n in ((.28,.655,.385,.335,.455,.055,36),(.71,1.045,.295,.265,.37,.05,30),(1.095,1.385,.20,.185,.258,.042,24),(1.425,1.675,.140,.128,.178,.034,20)):
    f=r0*1.6;H=z1-z0;s.lathe([(r0+.045*f,z0),(r0+.01*f,z0+.2*H),(r0+(r1-r0)*.7,z0+.7*H),(r1+.02*f,z0+.92*H)],n);s.lathe([(r1,z1-.03),(rc*.97,z1),(rc,z1+ch*.5),(rc,z1+ch*.9),(rc*.95,z1+ch+.004),(r1*.72,z1+ch+.006)],n)
s.lathe([(.128,1.705),(.105,1.78),(.05,2.06),(.004,2.075)],12);s.lathe([(.006,2.06),(.001,2.34)],3)
s.lathe([(.05,-.785),(.165,-.72),(.172,-.585),(.165,-.45),(.05,-.385)],20,1.2)
s.lathe([(.13,-1.33),(.255,-.90)],12);s.lathe([(.02,-1.30),(.13,-1.33)],8);s.lathe([(.22,-.935),(.335,-.895),(.365,-.86),(.365,-.81),(.35,-.785),(.10,-.75)],24)
for i in range(6):
    a=TAU/12+i*TAU/6-TAU/4;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-math.sin(a),math.cos(a),0])
    line=[(.80,-.27),(.985,-.14),(1.035,-.06),(1.035,.055),(.955,.135),(.80,.20),(.66,.245),(.585,.30),(.50,.45),(.445,.60),(.432,.80),(.36,.94),(.335,1.00)];sk,_,_=prof(line);W=lambda v:np.interp(v/sk[-1],[0,.10,.42,.5,.62,1],[.7,1,1,.74,.55,.42])
    P,sv=strip(line,e,t,W);s.surf(P,[-.105,.105],sv,.015)
    for k in (-1,1): s.surf(lambda u,v,h,k=k:P(np.full(len(u),k*.105),v,-u),([0,.12] if k>0 else [.12,0]),sv,0,.8)
# --- ring sections
R0,RT=2.6,.36;L=R0*TAU/8;tube=lambda u,v,h:(lambda a,q:np.stack([(R0+(RT+h)*np.cos(q))*np.cos(a),(R0+(RT+h)*np.cos(q))*np.sin(a),(RT+h)*np.sin(q)],-1))(u/R0,v/RT)
for n,b in (('RingA',0),('RingB',1)):
    s=new(n);us=[-L/2,-L/2+.075,-L/2+.08,-L/2+.105,-.62,-.345,-.34,-.11,.11,.34,.345,.62,L/2-.105,L/2-.08,L/2-.075,L/2] if b else [-L/2,-L/2+.075,-L/2+.08,-L/2+.105,-.55,-.18,.18,.55,L/2-.105,L/2-.08,L/2-.075,L/2]
    vs=list(np.linspace(.62,TAU-.42,16))+[TAU-.415,TAU-.1,TAU+.2,TAU+.615,TAU+.62] if b else np.linspace(0,TAU,21)
    vs=np.array(vs)*RT;h=np.full((len(us),len(vs)),.014);h[[0,1,-2,-1]]=.085
    if b:
        for i,u in enumerate(us):
            for j,v in enumerate(vs):
                if abs(u)<.342 and TAU-.417<v/RT<TAU+.617: h[i,j]=-.235
    s.surf(tube,us,vs,h)
    if b:
        for u in (-.75,.68): a=(u)/R0;s.box([(R0-.01)*math.cos(a),(R0-.01)*math.sin(a),RT],[-math.sin(a),math.cos(a),0],[math.cos(a),math.sin(a),0],Z,(-.13,-.085,.0),(.13,.085,.09),'z',.6)
# --- spoke
s=new('Spoke');x0,x1,w,h=.93,2.30,.145,.125;c=.03;ring=[(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c),(-w+c,-h)]
for a,b in zip(ring[:-1],ring[1:]): s.grid([[[x,*a],[x,*b]] for x in (x1,x0)],1. if abs(a[0]-b[0])>.1 or abs(a[1]-b[1])>.1 else .7)
# --- pier
s=new('Pier');x0,x1,w,z=2.93,5.72,.335,.055
s.grid([[[x,-w,z],[x,w,z]] for x in (x0,x1)],1.2);s.grid([[[x,w*.95,z-.25],[x,-w*.95,z-.25]] for x in (x0,x1)],.5)
for k in (-1,1): q=[[[x,k*w,z-.06],[x,k*w,z+.004]] for x in ((x1,x0) if k>0 else (x0,x1))];s.grid(q);q=[[[x,k*(w-.02),z-.25],[x,k*(w-.0),z-.06]] for x in ((x1,x0) if k>0 else (x0,x1))];s.grid(q,.8)
for x in (x0+.05,x1-.05): s.box([x,0,0],X,Y,Z,(-.065,-w-.03,z-.30),(.065,w+.03,z+.05),'',.8)
# --- berth
s=new('Berth');s.lathe([(.05,-.16),(.30,-.17),(.375,-.125),(.40,-.09),(.40,.02),(.385,.05),(.31,.058),(.285,-.05),(.10,-.056),(.085,-.022),(.004,-.015)],28,.6)
for i in range(4):
    a=TAU/8+i*TAU/4;e=[math.cos(a),math.sin(a),0];t=[-math.sin(a),math.cos(a),0];s.box([0,0,0],e,t,Z,(.33,-.052,-.10),(.45,.052,.078),'z',.8)
    P,sv=strip([(.08,-.02),(.14,.005),(.24,.015),(.30,.065),(.34,.065)],np.array(e),np.array(t));s.surf(P,[-.035,.035],sv,.006,.8)
a=2.36;q=a+2.6;o=np.array([.385*math.cos(a),.385*math.sin(a),.085]);e=np.array([math.cos(q),math.sin(q),0]);t=np.array([-math.sin(q),math.cos(q),0]);k=1.15
s.lathe([(.0,.0)]*2,3) if 0 else s.box(o,e,t,Z,(-.17*k,-.05*k,.05*k),(.06*k,.05*k,.13*k),'',.8);s.box(o,e,t,Z,(-.04*k,-.04*k,0),(.04*k,.04*k,.05*k),'zZ',.6)
cr=lambda p:o+k*(p[0]*e+p[1]*t+p[2]*Z)
bar(s,cr((.03,0,.105)),cr((.30,0,.31)),.022,t);bar(s,cr((.30,0,.31)),cr((.46,0,.27)),.014,t);bar(s,cr((-.06,0,.13)),cr((-.04,0,.34)),.016,t)
# --- pad
s=new('Pad');z=.20;r=.34;n=8;t=(np.arange(n+1)+.5)*TAU/n;f=lambda q,h:np.stack([q*np.cos(t),q*np.sin(t),np.full(n+1,h)],-1)
s.grid(np.stack([f(r+.006,z+.004),f(.001,z+.004)],1),1.6);s.grid(np.stack([f(r+.012,z-.045),f(r+.012,z+.008)],1));s.grid(np.stack([f(r-.03,z-.115),f(r+.0,z-.045)],1),.8);s.grid(np.stack([f(.11,z-.085),f(r-.03,z-.115)],1),.5);s.lathe([(.12,0),(.065,.05),(.06,.10),(.11,.115)],8,3,.7)
# --- gate
s=new('Gate');D=.17
for a,b,y,h0,h1 in ((-.26,.26,.62,0,.055),(-.21,.21,.56,.055,.095)): s.box([0,0,0],X,Y,Z,(a,-y,h0),(b,y,h1),'z')
line=[(.52,.08),(.46,.30),(.46,.92),(.33,1.10),(-.33,1.10),(-.46,.92),(-.46,.30),(-.52,.08)];inn=[(.33,.08),(.33,.30),(.33,.86),(.27,.97),(-.27,.97),(-.33,.86),(-.33,.30),(-.33,.08)]
back=lambda p,w=1.:s.grid(np.asarray(p)[::-1],w)
q=np.array(line);i_=np.array(inn);pt=lambda x,p:np.c_[np.full(len(p),x),p]
back(np.stack([pt(-D,q),pt(D,q)],0),1.);back(np.stack([pt(D,i_),pt(-D,i_)],0),1.)
back(np.stack([pt(D+.008,q),pt(D+.008,i_)],0),1.2);back(np.stack([pt(-D-.008,i_),pt(-D-.008,q)],0),1.2)
t=np.linspace(0,TAU,21);c=lambda x,r:np.stack([np.full(21,x),r*np.cos(t),.345+r*np.sin(t)],-1)
back(np.stack([c(-.12,.268),c(.12,.268)],0));back(np.stack([c(.12,.212),c(-.12,.212)],0));back(np.stack([c(.12,.268),c(.12,.212)],0));back(np.stack([c(-.12,.212),c(-.12,.268)],0))
