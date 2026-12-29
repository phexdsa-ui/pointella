# The Aerie's spire, after its design picture: python3 spire.py <textures folder> <out.glb>. The disc's edge is radius 1, height 0.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ARMS=[TAU/12+i*TAU/6-TAU/4 for i in range(6)]
# --- the disc
top=[(1.0,.045),(.93,.10),(.80,.155),(.66,.195),(.60,.205)];under=[(.42,-.40),(.62,-.345),(.82,-.24),(.96,-.12),(1.0,-.075)]
lathe([(.12,-.385),(.42,-.385),(.62,-.33),(.80,-.225),(.93,-.115),(.955,.05),(.92,.085),(.80,.14),(.66,.18),(.36,.21)],TECH,144)
cover(top,4,h=(.004,.022),length=(.09,.26),navy=.10,a0=.02);cover(under,5,h=(.004,.02),length=(.09,.28),navy=.09)
for z,h in ((-.066,.010),(-.034,.006),(-.004,.006),(.034,.010)): lathe([(.95,z-h/2),(.985,z-h/2),(.985,z+h/2),(.95,z+h/2)],HULL,144,(.36,.35,.34),False)   # rails of the window band
for i in range(72): a=i/72*TAU; P=frame([0,0,0],[-math.sin(a),math.cos(a),0],[0,0,1],[math.cos(a),math.sin(a),0]); slab(P,-.006,.006,-.07,.04,.94,.992,.002,c=(.4,.39,.37))
cover([(.16,-.392),(.42,-.40)],3,h=(.002,.02),length=(.06,.16),navy=.12,step=.04,skip=.12)
for i in range(24): a=i/24*TAU;P=frame([0,0,-.39],[-math.sin(a),math.cos(a),0],[math.cos(a),math.sin(a),0],[0,0,-1]);slab(P,-.009,.009,.17,.40,0,.032,.004,1,4,c=np.ones(3)*.55)
# steps up to the tower
for r0,r1,z,h,row in ((.60,.53,.205,.03,1),(.53,.47,.235,.03,1),(.47,.38,.262,.022,2)):
    lathe([(r0,z-.03),(r0,z+h-.012)],TECH,120,k=2.2);cover([(r0+.004,z+h-.012),(r0-.01,z+h),(r1,z+h)],row,h=(.002,.012),length=(.07,.2),navy=.08)
deck,_,_,_=around([(.60,.24),(.40,.285)],1.0);clutter(deck,(0,TAU),(.02,.18),150)
for i in range(46): a=rnd(0,TAU);r=rnd(.5,.93);mast(r*math.cos(a),r*math.sin(a),.2-.12*max(0,(r-.66)/.3),rnd(.03,.14),.0028)
# --- floors: a drum with windows deep between flared columns, and a collar over it
def tier(z0,z1,r0,r1,n,collar,ch,off=0,ledges=7,blue=.0):
    H=z1-z0;ri=lambda t:r0+(r1-r0)*t
    lathe([(ri(t)*.86,z0+H*t) for t in np.linspace(0,1,5)],TECH,72,k=2.6)
    for i in range(ledges): t=(i+.6)/ledges;r=ri(t);lathe([(r*.85,z0+H*t-.003),(r*.905,z0+H*t-.003),(r*.905,z0+H*t+.003),(r*.85,z0+H*t+.003)],HULL,n*6,(.3,.27,.24),False)
    prf=lambda t:np.interp(t,[0,.12,.3,.75,.92,1],[.055,.02,0,0,.018,.05])*r0*1.6
    for i in range(n):
        a=off+i/n*TAU;e=np.array([math.cos(a),math.sin(a),0]);tg=np.array([-math.sin(a),math.cos(a),0]);w=TAU*r0/n*.40
        def P(u,v,h): t=v/H;r=ri(t)*.97+prf(t)+h;return np.outer(r,e)+np.outer(u*(1+.5*np.interp(t,[0,.15,.85,1],[.5,0,0,.4])),tg)+np.outer(z0+v,[0,0,1])
        cs=[0,*sorted(R.uniform(.25,.75,2 if H>.25 else 1)),1]
        for a0,b0 in zip(cs[:-1],cs[1:]):
            nv=R.random()<blue;slab(P,-w/2,w/2,a0*H+.002,b0*H-.002,-.05,rnd(.0,.006),.004,1,6,PAINT if nv else HULL,NAVY() if nv else WHITE()*.95)
        slab(P,-w*.16,w*.16,H*.16,H*.86,0,.013,.003,1,5,TECH if R.random()<.72 else PAINT)            # inlay
        for s in (-1,1): slab(P,s*w*.40-w*.06,s*w*.40+w*.06,H*.05,H*.95,0,.012,.003,1,6,c=WHITE())    # raised edges
        b=a+TAU/n/2;Q=frame([0,0,z0],[-math.sin(b),math.cos(b),0],[0,0,1],[math.cos(b),math.sin(b),0]);wb=TAU*r0/n*.5
        for _ in range(5): slab(Q,(x:=rnd(-wb*.4,wb*.3)),x+rnd(.008,.03),(y:=rnd(.05,.8)*H),y+rnd(.01,.05),r0*.8,ri(y/H)*rnd(.89,.94),.002,c=np.ones(3)*rnd(.25,.6))
        for s in (-1,1): tube([[*(math.cos(b)*ri(t)*.9*np.array([1,0])+math.sin(b)*ri(t)*.9*np.array([0,1])+s*wb*.42*np.array([-math.sin(b),math.cos(b)])),z0+H*t] for t in (0,.5,1)],.005,5,c=(.33,.24,.17))
    rc=collar;z=z1;lathe([(r1*.95,z-.03),(rc*.93,z-.006),(rc*.955,z+.004),(rc*.955,z+ch*.5),(rc*.93,z+ch),(r1*.7,z+ch+.004)],TECH,96,k=2.6)
    m=max(1,int(rc>.2));cover([(rc*.94,z+ch*.42),(rc,z+ch*.62),(rc,z+ch*.85),(rc*.96,z+ch)],1,h=(.0,.006),length=(.05,.16),navy=.06,step=.035)
    cover([(r1*1.02,z-.022),(rc*.95,z-.002),(rc*.985,z+ch*.16)],1,h=(.0,.006),length=(.05,.16),navy=.08,step=.035);cover([(rc*.95,z+ch+.001),(r1*.8,z+ch+.004)],m,h=(.0,.006),length=(.04,.13),navy=.15,step=.035)
    D,_,_,_=around([(rc*.93,z+ch+.004),(r1*.9,z+ch+.004)],1);clutter(D,(0,TAU),(.0,max(.01,rc*.93-r1*.95)),int(150*rc),(.008,.028),(.005,.022))
    for _ in range(int(9+rc*22)): a=rnd(0,TAU);mast(rc*.95*math.cos(a),rc*.95*math.sin(a),z+ch,rnd(.03,.11),.0022,rc>.3)
    n=int(rc*90)
    for i in range(n):                                       # railing
        a=i/n*TAU;tube([[rc*.975*math.cos(a),rc*.975*math.sin(a),z+ch*.95],[rc*.975*math.cos(a),rc*.975*math.sin(a),z+ch+.02]],.0014,4)
    tube([[rc*.975*math.cos(t),rc*.975*math.sin(t),z+ch+.02] for t in np.linspace(0,TAU,97)],.0016,4)
tier(.28,.655,.385,.335,12,.455,.055,TAU/24,10,.2)
tier(.71,1.045,.295,.265,10,.37,.05,0,9,.12)
tier(1.095,1.385,.20,.185,8,.258,.042,TAU/16,8,.08)
tier(1.425,1.675,.140,.128,8,.178,.034,0,7,.05)
# crown: four blades round a lit shaft
lathe([(.062,1.70),(.060,1.95),(.035,2.02),(.001,2.03)],TECH,24,k=3)
for i in range(4):
    a=TAU/8+i*TAU/4;e=np.array([math.cos(a),math.sin(a),0]);tg=np.array([-math.sin(a),math.cos(a),0])
    def P(u,v,h): t=v/.36;return np.outer(np.interp(t,[0,.1,1],[.125,.108,.052])+h*(1-.35*t),e)+np.outer(u*(1-.55*t),tg)+np.outer(1.712+v,[0,0,1])
    for s0,s1 in ((0,.13),(.134,.25),(.254,.36)): slab(P,-.062,.062,s0,s1,-.045,0,.005,1,3,c=WHITE())
    slab(P,-.014,.014,.05,.31,0,.007,.002,1,3,TECH);[slab(P,s*.045-.009,s*.045+.009,.02,.34,0,.008,.002,1,3,c=WHITE()) for s in (-1,1)]
    p=e*.045;mast(p[0],p[1],2.05,rnd(.12,.30),.0034)
for i in range(7): mast(rnd(-.03,.03),rnd(-.03,.03),1.98,rnd(.10,.36),.0026)
# dishes on the third and the fourth collar
for r,z,n,s,o in ((.335,1.13,6,.056,.5),(.225,1.455,4,.034,.2)):
    for i in range(n): a=o+i/n*TAU+rnd(-.12,.12);dish([r*math.cos(a),r*math.sin(a),z+s*1.05],[math.cos(a+.25),math.sin(a+.25),.45],s)
# --- six arms from the disc's edge up the tower
def arm(a):
    e=np.array([math.cos(a),math.sin(a),0]);tg=np.array([-math.sin(a),math.cos(a),0])
    line=[(.80,-.27),(.985,-.14),(1.035,-.06),(1.035,.055),(.955,.135),(.80,.20),(.66,.245),(.585,.30),(.50,.45),(.445,.60),(.432,.80),(.36,.94),(.335,1.00)]
    s,p,vn=prof(line);W=lambda v:np.interp(v/s[-1],[0,.10,.42,.5,.62,1],[.7,1,1,.74,.55,.42])
    def P(u,v,h): r=np.interp(v,s,p[:,0])+np.interp(v,s,vn[:,0])*h;z=np.interp(v,s,p[:,1])+np.interp(v,s,vn[:,1])*h;return np.outer(r,e)+np.outer(u*W(v),tg)+np.outer(z,[0,0,1])
    b=.105;cuts=list(s);seg=[]
    for x,y in zip(cuts[:-1],cuts[1:]): seg+=[(x,y)] if y-x<.2 else [(x,(x+y)/2),((x+y)/2,y)]
    for x,y in seg:
        slab(P,-b,b,x+.0015,y-.0015,-.11,0,.004,1,2,c=WHITE())
        for t in (-1,1): slab(P,t*b*.80-b*.17,t*b*.80+b*.17,x+.002,y-.002,0,.020,.005,1,2,c=WHITE())
        q=R.random();slab(P,-b*.55,b*.55,x+.008,y-.008,0,.009,.003,1,2,PAINT if q<.38 else TECH if q<.58 else HULL,NAVY() if q<.38 else (1,1,1) if q<.58 else WHITE())
        if y-x>.07:
            for _ in range(3): u=rnd(-b*.4,b*.4);v=rnd(x+.02,y-.02);box(P,u,v,.004,rnd(.012,.022),rnd(.01,.04),rnd(.01,.03),ch=.002,c=np.ones(3)*rnd(.3,.8))
    # web between arm and tower
    Y=frame([0,0,0],e,[0,0,1],tg)
    for t in (-1,1):
        Q=lambda u,v,h,t=t:np.outer(np.interp(v,[.28,.45,.62,.95],[.60,.51,.45,.37])-u,e)+np.outer(t*(.030+h),tg)+np.outer(v,[0,0,1])
        for v0,v1 in ((.285,.43),(.434,.60),(.604,.70),(.71,.90)): nv=R.random()<.4;[slab(Q,(x:=rnd(.02,.08)),x+rnd(.01,.025),(y:=rnd(v0+.01,v1-.04)),y+rnd(.01,.03),0,rnd(.008,.016),.002,mat=TECH if i%2 else HULL,c=np.ones(3)*rnd(.5,.9)) for i in range(5)];slab(Q,.01,.11,v0,v1,-.02,rnd(.0,.006),.003,1,3,PAINT if nv else HULL,NAVY() if nv else WHITE())
for a in ARMS: arm(a)
# --- the blue core in its cage
rc=.165;zc=-.585;w=np.linspace(-1.35,1.35,17)
lathe([(rc*math.cos(t),zc+rc*1.12*math.sin(t)) for t in w],CORE,48)
for t in (-.62,-.3,0,.3,.62): r=rc*math.cos(t)+.004;z=zc+rc*1.12*math.sin(t);lathe([(r-.004,z-.004),(r+.006,z-.004),(r+.006,z+.004),(r-.004,z+.004)],HULL,48,(.12,.16,.2),False)
for i in range(12): a=i/12*TAU;tube([[(rc*math.cos(t)+.005)*math.cos(a),(rc*math.cos(t)+.005)*math.sin(a),zc+rc*1.12*math.sin(t)] for t in w],.004,5,c=(.12,.16,.2))
for i in range(8):
    a=i/8*TAU+.2;pt=lambda t:[(.17+.115*math.cos(t))*math.cos(a),(.17+.115*math.cos(t))*math.sin(a),zc+.19*math.sin(t)]
    tube([pt(t) for t in np.linspace(-1.5,1.5,15)],.013,7,c=(.42,.42,.43));o=np.array(pt(0));tube([o,o*np.array([.62,.62,1])],.008,6,c=(.4,.4,.42))
    for t in (-.8,.8): o=np.array(pt(t));tube([o*np.array([1,1,1]),[o[0]*.7,o[1]*.7,o[2]*.97]],.012,6,c=(.3,.3,.32))
tube([[.285*math.cos(t),.285*math.sin(t),zc] for t in np.linspace(0,TAU,65)],.009,6,c=(.42,.42,.43))
# --- the lower ring and the keel
lathe([(.21,-.93),(.33,-.885),(.345,-.86),(.345,-.80),(.30,-.765),(.10,-.755)],TECH,96,k=2.4)
cover([(.24,-.925),(.335,-.89),(.36,-.862)],2,h=(.002,.01),length=(.06,.18),navy=.12,step=.04);cover([(.36,-.822),(.352,-.792),(.30,-.762),(.20,-.755)],3,h=(.002,.012),length=(.06,.17),navy=.12,step=.04)
D,_,_,_=around([(.34,-.785),(.2,-.75)],1);clutter(D,(0,TAU),(0,.12),70,(.01,.03),(.006,.03))
for i in range(22): a=rnd(0,TAU);r=rnd(.24,.34);mast(r*math.cos(a),r*math.sin(a),-.78,rnd(.03,.12),.0022)
lathe([(.02,-1.36),(.085,-1.2),(.165,-.92)],TECH,40,k=3)
for i in range(4):
    a=TAU/8+i*TAU/4+.12;e=np.array([math.cos(a),math.sin(a),0]);tg=np.array([-math.sin(a),math.cos(a),0]);D=[.50,.40,.53,.44][i]
    def P(u,v,h): t=v/D;return np.outer(.235-.150*t+h*(1-.5*t),e)+np.outer(u*(1-.62*t),tg)+np.outer(-.905-v,[0,0,1])
    cs=[0,.24,.5,.74,1]
    for x,y in zip(cs[:-1],cs[1:]):
        nv=R.random()<.12;slab(P,-.135,-.004,x*D+.002,y*D-.002,-.075,rnd(0,.008),.005,1,3,PAINT if nv else HULL,NAVY() if nv else WHITE());nv=R.random()<.12;slab(P,.004,.135,x*D+.002,y*D-.002,-.075,rnd(0,.008),.005,1,3,PAINT if nv else HULL,NAVY() if nv else WHITE())
    slab(P,-.022,.022,.03,D*.9,0,.016,.004,1,5,TECH);[slab(P,s*.112-.018,s*.112+.018,.0,D*.97,0,.018,.004,1,5,c=WHITE()) for s in (-1,1)]
    p=e*.085
    for _ in range(3): x,y=p[0]+rnd(-.02,.02),p[1]+rnd(-.02,.02);tube([[x,y,-.89-D],[x,y,-.93-D-rnd(.02,.12)]],.003,4,c=(.3,.29,.28),r1=.001)
if __name__=='__main__': finish({'Spire':take()},sys.argv[1],sys.argv[2])
