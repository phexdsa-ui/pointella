# The whole Aerie after src/builds/models/aerie/source/picture.jpg (docs/blender.md): python3 station.py <textures folder> <out.glb> [part,part: only these, side by side]
# Same units as spire.py (the disc's edge is 1): ring 2.6 round the middle, tube .36 thick, pier along +x, gate opposite.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
import spire; parts={'Spire':take()}
pi=math.pi;R0,RT=2.6,.36;L=R0*TAU/8;GREY=lambda:np.ones(3)*rnd(.30,.6);X,Y,Z=np.eye(3);DARK=np.array([.20,.21,.225]);MARK=(1,.98,.92);GOLD=(1,.55,.10)
def tubeP(u,v,h): a=u/R0;q=v/RT;r=R0+(RT+h)*np.cos(q);return np.stack([r*np.cos(a),r*np.sin(a),(RT+h)*np.sin(q)],-1)
def arc(v0,v1,n): return np.linspace(v0*RT,v1*RT,n+1)
def section(b):
    """one eighth of the ring, from -L/2 to L/2; b: with a lit hangar on the outer side and cranes on top"""
    P=tubeP;hu,h0,h1=.34,-.42,.62
    if b: skin(P,-L/2,L/2,h1*RT,h0*RT+TAU*RT,-.02,40,40);skin(P,-L/2,-hu,h0*RT,h1*RT,-.02,14,10);skin(P,hu,L/2,h0*RT,h1*RT,-.02,14,10)
    else: skin(P,-L/2,L/2,0,TAU*RT,-.02,40,48)
    bays=np.linspace(-L/2+.10,L/2-.10,6)
    for x,y in zip(bays[:-1],bays[1:]):
        for v0,v1,n in ((.14,1.40,5),(1.74,pi-.14,5),(pi+.14,TAU-.14,9)):
            vs=arc(v0,v1,n);vs[1:-1]+=R.uniform(-.1,.1,n-1)*RT*(v1-v0)/n
            if b and y>-hu-.02 and x<hu+.02 and v0!=1.74:
                for p,q in zip(vs[:-1],vs[1:]):
                    lo,hi=(p/RT,q/RT) if v0<2 else (p/RT-TAU,q/RT-TAU)
                    if hi>h0-.02 and lo<h1+.02: 
                        for s,t in ((x,min(y,-hu-.03)),(max(x,hu+.03),y)):
                            if t-s>.05: panels(P,s+.018,t-.018,[p,q],navy=.2)
                    else: panels(P,x+.018,y-.018,[p,q],navy=.17)
            else: panels(P,x+.018,y-.018,vs,navy=.17 if b else .13,skip=.02)
    for x in bays:                                           # hoops
        for i in range(24): v=TAU*RT*i/24;slab(P,x-.016,x+.016,v+.002,v+TAU*RT/24-.002,-.02,.026,.004,1,2,c=WHITE()*.8) if not(b and abs(x)<hu and (h0*RT<v+.05 and v<h1*RT or v>TAU*RT+h0*RT-.06)) else None
    for s in (-1,1):                                         # half a flange at each end; two make the joint
        e=s*L/2
        for i in range(20):
            v=TAU*RT*i/20;w=TAU*RT/20;nv=i%5==2;lo,hi=sorted((e,e-s*.075))
            slab(P,lo,hi,v+.003,v+w-.003,-.03,.085,.018,1,3,PAINT if nv else HULL,NAVY() if nv else WHITE());lo,hi=sorted((e-s*.08,e-s*.10));slab(P,lo,hi,v+.002,v+w-.002,-.03,.045,.005,1,3,c=GREY())
            if i%2: lo,hi=sorted((e-s*.02,e-s*.055));slab(P,lo,hi,v+w*.3,v+w*.7,.08,.094,.003,mat=TECH)
    for c in (0,pi):                                         # window bands outside and inside, with rails
        for o in (-.115,-.05,.05,.115):
            for x,y in zip(bays[:-1],bays[1:]):
                if b and c==0 and y>-hu and x<hu:
                    for s,t in ((x,min(y,-hu-.02)),(max(x,hu+.02),y)):
                        if t-s>.03: slab(P,s,t,(c+o)*RT-.004,(c+o)*RT+.004,-.02,.010,.002,4,1,c=GREY())
                else: slab(P,x,y,(c+o)*RT-.004,(c+o)*RT+.004,-.02,.010,.002,6,1,c=GREY())
        for i in range(40):
            u=rnd(-L/2+.14,L/2-.14)
            if not(b and c==0 and abs(u)<hu+.05): box(P,u,(c+rnd(-.1,.1))*RT,-.02,rnd(.0,.018),rnd(.01,.05),rnd(.01,.03),ch=.002,c=GREY())
    for i in range(110):                                     # the works on the ridge
        u=rnd(-L/2+.12,L/2-.12);q=R.random();box(P,u,(pi/2+rnd(-.15,.15))*RT,-.02,rnd(.0,.035),rnd(.015,.07),rnd(.012,.05),ch=.003,mat=TECH if q<.25 else HULL,c=(1,1,1) if q<.25 else GREY()*1.2)
    for o in (-.10,.02,.12): tube([P(np.array([u]),np.array([(pi/2+o)*RT]),np.array([.012]))[0] for u in np.linspace(-L/2+.1,L/2-.1,24)],.006,6,c=(.36,.27,.20))
    for i in range(26): p=P(np.array([rnd(-L/2+.1,L/2-.1)]),np.array([(pi/2+rnd(-.5,.5))*RT]),np.array([.0]))[0];mast(*p,rnd(.04,.17),.003)
    for i in range(12): p=P(np.array([rnd(-L/2+.1,L/2-.1)]),np.array([(1.5*pi+rnd(-.5,.5))*RT]),np.array([.0]))[0];tube([p,p-[0,0,rnd(.05,.2)]],.004,4,c=(.3,.29,.28),r1=.0015)
    for i in range(6): q=pi*1.5+rnd(-.6,.6);panels(P,(u:=rnd(-.8,.6)),u+rnd(.1,.25),[q*RT,q*RT+rnd(.05,.12)],h=(.03,.05),navy=.2)
    if b:
        W=lambda u,v,h:P(u,v,h)
        skin(W,-hu,hu,h0*RT,h1*RT,-.26,10,8,TECH,(.8,.9,1.2))
        for v in (h0,h1): G.add(np.concatenate([P(np.linspace(-hu,hu,9),np.full(9,v*RT),np.full(9,h)) for h in (-.26,.01)]),grid(1,8),np.stack([np.tile(np.linspace(0,.9,9),2),np.repeat([0,.36],9)],1),(.45,.5,.6),HULL,False)
        for u in (-hu,hu): G.add(np.concatenate([P(np.full(9,u),np.linspace(h0,h1,9)*RT,np.full(9,h)) for h in (-.26,.01)]),grid(1,8),np.stack([np.tile(np.linspace(0,.5,9),2),np.repeat([0,.36],9)],1),(.45,.5,.6),HULL,False)
        for d in (-.21,-.13,-.05): slab(P,-hu+.02,hu-.02,h1*RT-.014,h1*RT-.004,d-.012,d,.002,8,1,CORE);slab(P,-hu+.02,hu-.02,h0*RT+.004,h0*RT+.010,d-.008,d,.002,8,1,CORE)
        for u in np.linspace(-hu+.05,hu-.05,7): slab(P,u-.008,u+.008,h0*RT,h1*RT,-.26,-.235,.003,1,8,c=(.4,.45,.55));slab(P,u+.02,u+.05,.25*RT,.40*RT,-.26,-.243,.002,mat=CORE)
        for i in range(16): box(P,rnd(-hu+.06,hu-.06),rnd(h0+.12,h0+.45)*RT,-.25,rnd(-.22,-.12),rnd(.02,.07),rnd(.02,.05),ch=.003,mat=PAINT if i%3==0 else HULL,c=GREY()*1.4)
        for lo,hi,v0,v1 in ((-hu-.03,hu+.03,h1*RT,h1*RT+.035),(-hu-.03,hu+.03,h0*RT-.035,h0*RT),(-hu-.035,-hu,h0*RT,h1*RT),(hu,hu+.035,h0*RT,h1*RT)): slab(P,lo,hi,v0,v1,-.05,.036,.006,8 if hi-lo>.2 else 1,8 if v1-v0>.1 else 1,c=(.95,.93,.88))
        for u in (-hu-.017,-hu/3,hu/3,hu+.017): lamp(P(np.array([u]),np.array([h1*RT+.035]),np.array([.03]))[0],.009)
        for u,y in ((-.42,.3),(.36,-2.4)):
            a=u/R0;crane(frame([R0*math.cos(a),R0*math.sin(a),RT+.0],[math.cos(a+y),math.sin(a+y),0],[-math.sin(a+y),math.cos(a+y),0],Z),.85,(.20,.27,.36),.9,1.1)
        for u in (-.75,.68):                                 # tanks
            a=u/R0;o=np.array([(R0-.05)*math.cos(a),(R0-.05)*math.sin(a),RT+.05]);t=np.array([-math.sin(a),math.cos(a),0])
            for k in (0,1): 
                q=o+[.085*k*math.cos(a),.085*k*math.sin(a),0];tube([q+t*x for x in (-.13,-.12,-.09,.09,.12,.13)],.040,12,c=(.75,.74,.70));[tube([q+t*(x-.004),q+t*(x+.004)],.0425,12,c=(.4,.38,.35)) for x in (-.09,-.03,.03,.09)]
parts['RingA']=(section(0),take())[1];parts['RingB']=(section(1),take())[1]
# --- a spoke, from the disc out to the ring
def truss(a,b,n,w,h,o=0,c=.42):                              # side work of a bridge: posts and crossed beams between the edges of its two chords
    a=np.asarray(a,float);b=np.asarray(b,float);col=np.array([1,.97,.92])*c;zz=np.array([0,0,h])
    for i in range(n):
        p,q=a+(b-a)*i/n,a+(b-a)*(i+1)/n;m=(p+q)/2;beam(p,m+zz,w,col);beam(m+zz,q,w,col);beam(p,p+zz,w*.8,col*.8)
        for x in (m+zz*.96,q): tube([x-[0,.008,0],x+[0,.008,0]],w*1.4,8,c=col*1.1)
    beam(b,b+zz,w*.8,col*.8);beam(a,b,w*1.3,col*1.1);beam(a+zz,b+zz,w*1.3,col*1.1)
def spoke():
    x0,x1,w,h=.93,2.30,.135,.115;T=frame([0,0,0],X,Y,Z);n=6;xs=np.linspace(x0,x1,n+1)
    S={'top':frame([0,0,h],X,Y,Z),'bot':frame([0,0,-h],X,Y,-Z)}
    for s in (-1,1):
        Q=frame([0,s*.085,0],X,Z,[0,s,0]);skin(Q,x0,x1,-h,h,0,8,2,TECH);truss([x0,s*w,-h+.012],[x1,s*w,-h+.012],12,.011,2*h-.05)
        for i in range(30): box(Q,rnd(x0,x1),rnd(-h*.7,h*.7),0,rnd(.01,.04),rnd(.01,.06),rnd(.01,.04),ch=.002,c=GREY())
        for z in (-.05,.0,.045): tube([[x0,s*.105,z],[x1,s*.105,z]],.006,6,c=(.33,.24,.17))
        C=frame([0,s*(w-.018),h-.018],X,np.array([0,s,-1])/2**.5,np.array([0,s,1])/2**.5)
    for a,b in zip(xs[:-1],xs[1:]):
        panels(S['top'],a+.014,b-.014,[-w,-.045,.045,w],h=(.004,.016),navy=.12,length=(.07,.2));panels(S['bot'],a+.014,b-.014,[-w,-.04,.04,w],navy=.1)
        slab(S['top'],a+.03,b-.03,-.032,.032,0,.022,.004,mat=PAINT if R.random()<.7 else TECH)
        for s in (-1,1): Q=frame([0,s*w,h-.02],X,Z,[0,s,0]);slab(Q,a+.012,b-.012,-.02,.022,-.02,.012,.005,c=WHITE());slab(Q,(a+b)/2-.05,(a+b)/2+.05,-.012,.012,0,.016,.002,mat=TECH)
    for x in xs:                                             # frames round it
        for Q,lo,hi in ((S['top'],-w-.02,w+.02),(S['bot'],-w-.02,w+.02)): slab(Q,x-.015,x+.015,lo,hi,-.02,.030,.007,1,3,c=WHITE()*.9)
        for s in (-1,1): slab(frame([0,s*w,0],X,Z,[0,s,0]),x-.015,x+.015,-h,h,-.02,.024,.006,1,3,c=WHITE()*.9);lamp([x,s*(w+.005),h+.03],.008)
    clutter(S['top'],(x0,x1),(-w,w),60,(.01,.045),(.018,.036));[mast(rnd(x0+.1,x1-.1),rnd(-w,w),h,rnd(.03,.12),.0025) for _ in range(12)]
spoke();parts['Spoke']=take()
# --- the pier
def dash(F,u0,u1,v0,v1,c=MARK,h=.0035): slab(F,u0,u1,v0,v1,-.002,h,.0008,max(1,int((u1-u0)/.3)),1,c=np.array(c)*rnd(.8,1))
def pier():
    x0,x1,w,z=2.93,5.72,.32,.05;T=frame([0,0,z],X,Y,Z);dk=.24
    for i in range(14):                                      # the road: worn dark slabs
        a=x0+(x1-x0)*i/14;b=x0+(x1-x0)*(i+1)/14
        for v0,v1 in ((-w,-.09),(-.09,.09),(.09,w)): slab(T,a+.002,b-.002,v0+.002,v1-.002,-.03,rnd(0,.0015),.002,1,1,c=DARK*rnd(.8,1.15))
    for s in (-1,1):
        dash(T,x0+.05,x1-.05,s*.255-.006,s*.255+.006,GOLD);dash(T,x0+.05,x1-.05,s*.13-.003,s*.13+.003,GOLD)
        for i in range(24): x=x0+.12+i*(x1-x0-.24)/24;dash(T,x,x+.06,s*.19-.004,s*.19+.004)
        for e,d in ((x0+.16,1),(x1-.16,-1)): [dash(T,*sorted((e,e+d*.14)),s*.02+s*k*.03-.008,s*.02+s*k*.03+.008) for k in range(4)]
    for i in range(20): x=x0+.4+i*(x1-x0-.8)/20;dash(T,x,x+.07,-.005,.005)
    for i in range(3):                                       # turning circles before the berths
        c=3.60+.86*i
        for r,g in ((.115,0),(.075,1)):
            for k in range(24):
                if g and k%3==0: continue
                a0,a1=k/24*TAU,(k+.8)/24*TAU;f=lambda u,v,h,r=r:np.stack([c+(r+v)*np.cos(u),(r+v)*np.sin(u),z+h],-1);slab(f,a0,a1,-.004,.004,-.002,.004,.0008,2,1,c=GOLD if g else MARK)
    skin(frame([0,0,z-.05],X,Y,-Z),x0,x1,-w*.8,w*.8,0,10,3,TECH);skin(frame([0,0,z-dk],X,Y,Z),x0,x1,-w*.55,w*.55,0,10,2,TECH);skin(frame([0,0,z-dk-.02],X,Y,-Z),x0,x1,-w*.55,w*.55,0,10,2,TECH)
    for s in (-1,1):
        E=frame([0,s*w,z],X,Z,[0,s,0]);panels(E,x0,x1,[-.055,.012],h=(.006,.02),length=(.1,.3),navy=.15,base=-.03)
        truss([x0,s*(w-.02),z-dk],[x1,s*(w-.02),z-dk],16,.014,dk-.06);truss([x0,s*w*.5,z-dk],[x1,s*w*.5,z-dk],16,.010,dk-.06,c=.3)
        for t in (.07,.12,.17): tube([[x0,s*(w-.06),z-t],[x1,s*(w-.06),z-t]],.008,6,c=(.33,.24,.17))
        n=44
        for i in range(n+1): x=x0+.1+(x1-x0-.2)*i/n;tube([[x,s*(w+.004),z+.008],[x,s*(w+.004),z+.035]],.002,4)
        tube([[x0+.1,s*(w+.004),z+.035],[x1-.1,s*(w+.004),z+.035]],.0022,4)
        for i in range(14): lamp([x0+.16+i*(x1-x0-.32)/13,s*(w-.022),z+.004],.010)
        for i in range(10): mast(rnd(x0+.1,x1-.1),s*(w+.012),z,rnd(.05,.16),.0028)
        for i in range(34): box(E,rnd(x0,x1),rnd(-.05,.005),.01,rnd(.022,.04),rnd(.01,.06),rnd(.01,.03),ch=.002,c=GREY())
    for i in range(17): x=x0+(x1-x0)*i/16;beam([x,-w+.02,z-dk],[x,w-.02,z-dk],.012,(.36,.35,.33));beam([x,-w+.02,z-dk],[x,w*.5,z-.07],.008,(.3,.29,.27))
    for x,d in ((x0+.05,-1),(x1-.05,1)):                     # a frame at each end
        line=[(w+.03,z-dk-.02),(w+.045,z-.03),(w-.02,z+.045),(-w+.02,z+.045),(-w-.045,z-.03),(-w-.03,z-dk-.02),(-w+.05,z-dk-.07),(w-.05,z-dk-.07),(w+.03,z-dk-.02)]
        P,s=strip(line,Y,X)
        for a,b in zip(s[:-1],s[1:]): panels(lambda u,v,h:P(v,u,h),a+.002,b-.002,[x-.06,x+.06],h=(.0,.012),length=(.08,.2),navy=.2,base=-.05)
        for y in (-.2,0,.2): lamp([x,y,z+.057],.009)
pier();parts['Pier']=take()
# --- a berth: a bowl with blue light, a cross of docking arms and a crane
def berth():
    r=.40;lathe([(.05,-.16),(.30,-.155),(.375,-.10),(.375,.045),(.30,.045),(.285,-.06),(.02,-.062)],TECH,72,k=2)
    cover([(.30,-.165),(.365,-.125),(.395,-.095)],1,h=(.0,.01),length=(.05,.14),navy=.2,step=.04);cover([(.388,-.09),(.388,.02)],2,h=(.0,.014),length=(.05,.16),navy=.22,step=.04);cover([(.385,.03),(.375,.05),(.315,.055)],2,h=(.0,.008),length=(.05,.13),navy=.35,step=.035)
    B,_,_,_=around([(.30,.05),(.283,-.055)],.3)
    for i in range(24):
        u=i/24*TAU*.3;slab(B,u+.006,u+.034,.018,.032,-.004,.006,.002,mat=CORE if i%3 else LAMP);slab(B,u+.036,u+.044,.0,.105,-.01,.012,.003,c=GREY())
    F=frame([0,0,-.06],X,Y,Z);D,_,_,_=around([(.275,-.058),(.07,-.058)],1.0)
    for a in range(12): slab(D,a/12*TAU+.01,(a+1)/12*TAU-.01,.004,.10,-.004,.004,.002,3,1,PAINT if a%3==0 else HULL,DARK*rnd(.9,1.6) if a%3 else (1,1,1))
    for rr,c in ((.165,GOLD),(.15,MARK)):
        for k in range(28): f=lambda u,v,h,rr=rr:np.stack([(rr+v)*np.cos(u),(rr+v)*np.sin(u),-.056+h],-1);slab(f,k/28*TAU,(k+.75)/28*TAU,-.003,.003,0,.004,.0008,2,1,c=c)
    lathe([(.085,-.06),(.085,-.03),(.075,-.022),(.001,-.022)],HULL,24,(.6,.58,.55),False);lathe([(.05,-.022),(.05,-.012),(.001,-.012)],HULL,16,(.35,.35,.36),False)
    for i in range(4):
        a=TAU/8+i*TAU/4;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-math.sin(a),math.cos(a),0])
        P,s=strip([(.08,-.02),(.14,.005),(.24,.015),(.30,.065),(.40,.065)],e,t)
        for x,y in zip(s[:-1],s[1:]): slab(P,-.032,.032,x+.001,y-.001,-.03,.0,.004,1,2,c=WHITE());slab(P,-.012,.012,x+.006,y-.006,0,.008,.002,mat=PAINT if R.random()<.5 else TECH);[slab(P,k*.026-.005,k*.026+.005,x+.001,y-.001,0,.010,.002,c=WHITE()) for k in (-1,1)]
        tube([.12*e+t*.036+[0,0,-.03],.20*e+t*.036+[0,0,-.02],.29*e+t*.036+[0,0,.03]],.005,5,c=(.33,.24,.17))
        Q=frame([0,0,0],e,t,Z);slab(Q,.33,.445,-.052,.052,-.10,.075,.014,c=WHITE());slab(Q,.35,.43,-.036,.036,.07,.086,.004,mat=PAINT);O=frame(.445*e,t,Z,e);slab(O,-.032,.032,-.075,.045,-.004,.010,.005,mat=TECH);[lamp(.42*e+t*k*.04+[0,0,.076],.006) for k in (-1,1)]
        clutter(Q,(.34,.44),(-.05,.05),8,(.01,.03),(.08,.10))
    a=2.36;crane(frame([.385*math.cos(a),.385*math.sin(a),.085],[math.cos(a+2.6),math.sin(a+2.6),0],[-math.sin(a+2.6),math.cos(a+2.6),0],Z),1.15)
    for i in range(12): a=rnd(0,TAU);mast(.38*math.cos(a),.38*math.sin(a),.05,rnd(.03,.10),.0022)
    for i in range(14): a=rnd(0,TAU);q=rnd(.1,.36);tube([[q*math.cos(a),q*math.sin(a),-.12],[q*math.cos(a),q*math.sin(a),-.18-rnd(.02,.14)]],.004,4,c=(.3,.29,.28),r1=.0015)
    for i in range(26): a=rnd(0,TAU);O=frame([.385*math.cos(a),.385*math.sin(a),0],[-math.sin(a),math.cos(a),0],Z,[math.cos(a),math.sin(a),0]);box(O,0,rnd(-.08,.01),0,rnd(.016,.034),rnd(.015,.05),rnd(.015,.04),ch=.003,c=GREY()*1.2)
berth();parts['Berth']=take()
# --- a landing pad on its stem; its foot is at height 0
def pad():
    z=.20;r=.34;n=8;T=frame([0,0,z],X,Y,Z);co=lambda k,r:np.array([r*math.cos((k+.5)*TAU/n),r*math.sin((k+.5)*TAU/n)])
    for k in range(n):
        a,b=co(k,1),co(k+1,1);f=lambda u,v,h,a=a,b=b:np.c_[(a+(b-a)*u[:,None])*v[:,None],z+h]
        for q0,q1 in ((.002,.13),(.132,.235),(.237,r-.03)): slab(f,.004,.996,q0,q1,-.03,rnd(0,.0012),.0012,1,1,c=DARK*rnd(.85,1.15),uvs=lambda u,v,o=rnd(0,1):np.stack([u*.3+o,v*K+o],1))
        m=(a+b)/2;e=np.array([*(m/np.linalg.norm(m)),0]);t=np.array([-e[1],e[0],0]);ap=r*math.cos(pi/n);l=r*math.sin(pi/n);O=frame(e*ap+[0,0,z],t,Z,e)
        nv=k%2;slab(O,-l+.004,l-.004,-.045,.008,-.035,.012,.008,c=WHITE());slab(O,-l*.6,l*.6,-.034,-.004,.01,.018,.003,mat=PAINT if nv else HULL,c=(1,1,1) if nv else (1,.5,.2));slab(O,-l+.012,l-.012,-.085,-.048,-.05,-.004,.004,mat=TECH);slab(O,-l+.01,l-.01,-.115,-.088,-.09,-.02,.006,c=WHITE()*.8)
        for u in np.linspace(-l*.8,l*.8,5): slab(O,u-.004,u+.004,-.088,-.045,-.04,.004,.002,c=GREY())
        E=frame(e*ap+[0,0,z],t,-e,Z);[dash(E,-l+.02+i*l*.36,-l+.02+i*l*.36+l*.22,.034,.046) for i in range(5)];p=co(k,r-.018);lamp([*p,z+.006],.013)
        tube([[*(m*.09),z-.14],[*(m*.30),z-.05]],.010,6,c=(.4,.39,.37))
    for rr,w,cnt,duty,c in ((.215,.007,12,.86,MARK),(.19,.006,6,.6,GOLD),(.165,.0035,36,.6,MARK),(.045,.006,8,1.,MARK)):
        for k in range(cnt): f=lambda u,v,h,rr=rr:np.stack([(rr+v)*np.cos(u),(rr+v)*np.sin(u),z+h],-1);slab(f,k/cnt*TAU,(k+duty)/cnt*TAU,-w,w,-.002,.004,.0008,max(2,48//cnt),1,c=c)
    for k in range(4): a=k*TAU/4;E=frame([0,0,z],[math.cos(a),math.sin(a),0],[-math.sin(a),math.cos(a),0],Z);dash(E,.055,.15,-.006,.006,GOLD if k%2 else MARK);dash(E,.23,.28,-.005,.005)
    skin(frame([0,0,z-.10],X,Y,-Z),-.21,.21,-.21,.21,0,2,2,TECH);lathe([(.12,0),(.10,.025),(.065,.05),(.06,.10),(.11,.115)],HULL,8,(.7,.68,.65),False)
    for i in range(8): a=i/8*TAU;tube([[.10*math.cos(a),.10*math.sin(a),.01],[.075*math.cos(a),.075*math.sin(a),.06],[.09*math.cos(a),.09*math.sin(a),.12]],.007,5,c=(.33,.25,.19))
    for i in range(5): a=rnd(0,TAU);mast(.32*math.cos(a),.32*math.sin(a),z-.02,rnd(.06,.13),.0022)
pad();parts['Pad']=take()
# --- the teleporter gate; it stands across x, its foot at height 0
def gate():
    B=frame([0,0,0],X,Y,Z);D=.17
    for x0,x1,y,h in ((-.26,.26,.62,.05),(-.21,.21,.56,.09)):
        panels(lambda u,v,k:B(v,u,k+h),-y,y,[x0,-.07,.07,x1],h=(0,.006),length=(.1,.26),navy=.2,base=-.05)
        for s in (-1,1): panels(frame([s*x1,0,0],Y,Z,[s,0,0]),-y,y,[0,h],h=(0,.008),length=(.1,.3),navy=.15,base=-.04);panels(frame([0,s*y,0],X,Z,[0,s,0]),x0,x1,[0,h],h=(0,.008),length=(.1,.2),navy=.3,base=-.04)
    line=[(.52,.08),(.46,.30),(.46,.92),(.33,1.10),(-.33,1.10),(-.46,.92),(-.46,.30),(-.52,.08)];P,s=strip(line,Y,X);th=.13
    inn=[(.33,.08),(.33,.86),(.27,.97),(-.27,.97),(-.33,.86),(-.33,.08)];I,si=strip(inn,Y,X)
    skin(lambda u,v,h:I(u,v,-h),-D*.8,D*.8,0,si[-1],-.035,2,24,TECH);skin(P,-D*.8,D*.8,0,s[-1],-.03,2,24,TECH)
    for a,b in zip(s[:-1],s[1:]): panels(lambda u,v,h:P(v,u,h),a+.003,b-.003,[-D,-.05,.05,D],h=(0,.014),length=(.09,.24),navy=.22,base=-.03)
    for f in (-1,1):
        for (a,b),(c,d) in zip(zip(line[:-1],line[1:]),[(inn[0],(.33,.30)),((.33,.30),inn[1]),(inn[1],inn[2]),(inn[2],inn[3]),(inn[3],inn[4]),(inn[4],(-.33,.30)),((-.33,.30),inn[5])]):
            a,b,c,d=[np.array(q) for q in (a,b,c,d)];n=2 if np.linalg.norm(b-a)>.4 else 1
            for i in range(n):
                q=lambda t:(a+(b-a)*t,c+(d-c)*t);(a0,c0),(a1,c1)=q(i/n),q((i+1)/n);nv=R.random()<.25
                f3=lambda u,v,h,a0=a0,a1=a1,c0=c0,c1=c1:(lambda y:np.c_[f*(D-.0+h),y])((a0+(a1-a0)*v[:,None])*(1-u[:,None])+(c0+(c1-c0)*v[:,None])*u[:,None])
                U=lambda u,v,o=rnd(0,1):np.stack([u*.2+o,v*.5+o],1);slab(f3,.01,.99,.004,.996,-.06,.0,.004,1,2,PAINT if nv else HULL,NAVY() if nv else WHITE(),uvs=U);slab(f3,.05,.26,.03,.97,0,.014,.004,1,2,c=WHITE(),uvs=U);slab(f3,.74,.95,.03,.97,0,.014,.004,1,2,c=WHITE(),uvs=U);slab(f3,.38,.62,.12,.88,0,.006,.003,1,2,TECH,uvs=U)
        for y in (-.40,.40): slab(frame([f*(D+.012),y,0],[0,1,0],Z,[f,0,0]),-.014,.014,.36,.43,0,.010,.003,mat=LAMP)
    for f in (-.6,0,.6):                                     # blue strips on the inner side
        for v0,v1 in ((.05,.34),(.40,.74),(.80,.88),(.95,1.42),(1.50,1.57),(1.62,1.95),(2.0,2.28)): v1<si[-1] and slab(lambda u,v,h:I(u,v,-h),f*D-.010,f*D+.010,v0,v1,-.03,.006,.003,1,3,CORE)
    for i in range(46): box(lambda u,v,h:I(u,v,-h),rnd(-D*.7,D*.7),rnd(.04,si[-1]-.04),-.03,rnd(-.01,.012),rnd(.01,.04),rnd(.01,.06),ch=.003,c=GREY())
    r,zc=.24,.345
    for ro,ri,hw,c in ((.262,.215,.12,.9),(.285,.25,.045,.6)):
        for k in range(20):
            nv=k%5==0;f=lambda u,v,h,ro=ro:np.stack([v,(ro+h)*np.cos(u),zc+(ro+h)*np.sin(u)],-1);slab(f,k/20*TAU+.01,(k+1)/20*TAU-.01,-hw,hw,-(ro-ri),0,.006,3,1,PAINT if nv else HULL,(1,1,1) if nv else WHITE()*c)
    for x in (-.085,-.03,.03,.085):
        for k in range(20): f=lambda u,v,h:np.stack([v,(.214-h)*np.cos(u),zc+(.214-h)*np.sin(u)],-1);slab(f,k/20*TAU+.03,(k+1)/20*TAU-.03,x-.007,x+.007,-.004,.006,.002,2,1,CORE)
    for s in (-1,1):                                         # props at the feet
        for f in (-1,1): Q=lambda u,v,h,s=s,f=f:np.stack([f*(D+.10-.09*v)+0*u,s*(.40+0*v)+h*s,.06+.26*v],-1)
        for f in (-1,1): beam([f*.23,s*.42,.08],[f*D,s*.42,.34],.03,(.30,.40,.55),PAINT)
        tube([[0,s*.50,.1],[.05,s*.485,.3],[.05,s*.475,.9],[.02,s*.35,1.10]],.010,6,c=(.4,.25,.14));tube([[-.05,s*.50,.1],[-.06,s*.48,.4],[-.06,s*.475,.9]],.008,6,c=(.3,.29,.28))
    for i in range(16): mast(rnd(-D,D),rnd(-.33,.33),1.10,rnd(.05,.28),.003)
    clutter(frame([0,0,1.10],X,Y,Z),(-D,D),(-.3,.3),26,(.02,.07),(.015,.05));[lamp([x,y,.095],.010) for x in (-.18,.18) for y in (-.52,-.17,.17,.52)]
gate();parts['Gate']=take()
J=TAU/8;put={'Spire':[(0,0,0,0)],'RingA':[(0,0,0,(i+.5)*J) for i in (0,2,4,6)],'RingB':[(0,0,0,(i+.5)*J) for i in (1,3,5,7)],'Spoke':[(0,0,0,i*J) for i in range(8)],'Pier':[(0,0,0,0)],
 'Berth':[(3.60+.86*i,s*.80,.0,0 if s<0 else pi) for i in range(3) for s in (-1,1)],'Pad':[(2.6*math.cos(i*J),2.6*math.sin(i*J),RT+.06,i*J) for i in (1,2,3,5,6,7)],'Gate':[(-2.6,0,RT+.05,0)]}
if len(sys.argv)>3: w=sys.argv[3].split(',');parts={k:parts[k] for k in w};put={}
finish(parts,sys.argv[1],sys.argv[2],put)
print('drawn',sum(len(p['f'])*2*len(put.get(k,[0])) for k,p in parts.items()),'faces')
