# The Gravity fleet's later ships: python3 gravity.py <textures folder> <out folder> <ship> [...]     mothership dart shift pierce guard jam burst
# Grown dark green armour over black works, rings of ice blue light, after each ship's own picture. Phex's first three (frigate, destroyer, cruiser) stay. The nose is +x.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from smoothkit import *
SPARK[0]=CORE;P2=math.pi/2;STEEL=GOLD
def leaf(p,w,t=.02,c=(0,0,0),mir=True,mat=HULL,lit=False):    # an armour leaf along p, pointed at both ends, a steel edge; c: what it bends round
    for s in ((1,-1) if mir else (1,)):
        q=np.array(p,float)*[1,s,1];claw_(q,w,t,np.array(c,float)*[1,s,1],STEEL,.012)
        if lit: u=curve(q,28);r=u-np.array(c,float)*[1,s,1];r/=np.linalg.norm(r,axis=1,keepdims=True);tube((u+r*(t+.001))[7:20],.005,5,CORE,WHITE_)
def eye(o,d,r,mir=True):                                      # a gravity ring: steel, a band of light, works inside
    for s in ((1,-1) if mir else (1,)):
        F=FR(np.array(o,float)*[1,s,1],np.array(d,float)*[1,s,1]);f=lambda q,m:rod(F,q,48,m,WHITE_,cap=False);f([(r*1.12,-r*.5),(r*1.18,-.0),(r*1.10,r*.14),(r*1.0,r*.16)],HULL);f([(r*1.0,r*.16),(r*.94,r*.10),(r*.93,r*.04)],STEEL);f([(r*.93,r*.05),(r*.78,r*.03)],CORE);f([(r*.78,r*.06),(r*.74,r*.08),(r*.70,-.0)],STEEL);f([(r*.70,0),(r*.42,-r*.10),(.001,-r*.10)],TECH);f([(r*.40,-r*.12),(r*.38,r*.02),(r*.28,r*.06)],STEEL);f([(r*.28,r*.05),(.001,r*.02)],CORE)
        for t in np.arange(8)*TAU/8: tube([F(np.array([k*r*math.cos(t)]),np.array([k*r*math.sin(t)]),np.array([r*.03]))[0] for k in (.36,.74)],r*.035,5,STEEL,WHITE_)
def pod(o,r=.05,L=.12):                                       # four lamps in a box, on both sides
    for s in (1,-1):
        for i in range(4): F=FR([o[0]+L/2,o[1]*s+r*.55*(1 if i%2 else -1),o[2]+r*.55*(1 if i>1 else -1)],X);rod(F,[(r*.5,-L),(r*.52,-.01),(r*.40,.0)],14,STEEL,WHITE_,cap=False);rod(F,[(r*.40,-.004),(.001,-.004)],14,CORE,WHITE_)
def thruster(o,r,L,mir=True):
    for s in ((1,-1) if mir and abs(o[1])>1e-6 else (1,)):
        F=FR([o[0]+L/2,o[1]*s,o[2]],-X);f=lambda q,m:rod(F,q,32,m,WHITE_,cap=False);f([(r*.5,0),(r*.92,L*.12),(r,L*.4),(r*.9,L*.7)],STEEL);[f([(r*k*.97,L*h-.012),(r*1.07*k,L*h-.005),(r*1.07*k,L*h+.005),(r*k*.97,L*h+.012)],HULL) for k,h in ((.98,.25),(1.,.45),(.93,.62))];f([(r*.86,L*.68),(r*.92,L*.72),(r*.70,L),(r*.60,L),(r*.55,L*.92)],STEEL);f([(r*.55,L*.93),(r*.02,L*.90)],CORE)
def pipes(n,x0,x1,w,t,seed=3):                                # hoses along the works
    g=np.random.default_rng(seed)
    for _ in range(n):
        x=np.sort(g.uniform(x0,x1,2));a=g.uniform(-.6,P2+.5);q=[]
        if x[1]-x[0]<.1: continue
        for i,u in enumerate(np.linspace(x[0],x[1],5)): b=a+g.uniform(-.25,.25);k=1.03+g.uniform(0,.07);q.append([u,w(u)*k*math.cos(b),t(u)*k*math.sin(b)])
        for s in (1,-1): tube(curve(np.array(q)*[1,s,1],16),g.uniform(.005,.011),6,STEEL if g.random()<.7 else ONYX,WHITE_)
def core(jaw=True,tail=True,wings=True,head=True):            # the grown body all of them share
    B=Body([.80,.6,.35,.05,-.25,-.55,-.80],[.03,.07,.11,.15,.165,.14,.07],[.02,.05,.085,.115,.13,.11,.06],[.02,.04,.07,.10,.12,.10,.05],e=1.9);B.skin(-math.pi,math.pi,TECH,n=80,m=40);pipes(26,-.7,.6,B.w,B.t)
    for x in np.arange(-.68,.55,.085): a=np.linspace(-math.pi,math.pi,33);tube(B.at(np.full(33,x),a,.004),.006,5,STEEL,WHITE_)
    if head:
        H=Body([.92,.85,.7,.5,.32,.2],[.004,.035,.066,.075,.055,.01],[.004,.03,.055,.06,.045,.01],[.004,.02,.03,.03,.02,.01],[-.0,.01,.03,.06,.085,.09]);H.skin(0,math.pi,ONYX,.006);H.line([(.88,P2),(.55,P2),(.25,P2)],.005,STEEL);leaf([(1.0,.03,-.005),(.86,.062,.02),(.62,.092,.055),(.36,.085,.10),(.12,.05,.135)],.030,.018,(.6,0,0),lit=False);leaf([(.98,.055,-.02),(.78,.10,-.005),(.5,.135,.03),(.22,.16,.075),(-.05,.15,.115)],.036,.02,(.4,0,-.02),lit=True)
    if jaw: leaf([(1.02,.075,-.045),(.8,.12,-.05),(.52,.145,-.045),(.25,.17,-.02),(.0,.185,.0)],.038,.02,(.4,0,.0));leaf([(.98,.04,-.10),(.78,.075,-.12),(.52,.09,-.12),(.28,.11,-.10)],.032,.018,(.6,0,-.02));leaf([(.62,.08,-.115),(.50,.13,-.14),(.36,.17,-.13),(.40,.21,-.17)],.022,.014,(.5,0,0));[tube([[.55,s*y,z],[.92,s*y,z-.01]],.009,8,STEEL,WHITE_) for s in (1,-1) for y,z in ((.05,-.055),(.025,-.075))]
    eye([.17,.150,.055],[.25,1,.45],.088);eye([-.20,.180,.045],[.1,1,.35],.095);eye([-.02,.13,-.10],[.1,.6,-1],.075);eye([.20,0,.115],[.3,0,1],.055,False)
    leaf([(.36,.10,.10),(.20,.09,.165),(-.05,.085,.185),(-.32,.09,.19),(-.60,.10,.17)],.036,.022,(-.1,0,0),lit=True);leaf([(.10,.20,.10),(-.02,.245,.045),(-.06,.235,-.04),(-.16,.20,-.12)],.036,.02,(-.05,0,0));leaf([(-.05,.17,.14),(-.22,.205,.155),(-.42,.20,.12),(-.62,.21,.08),(-.86,.26,.06)],.044,.022,(-.3,0,0));leaf([(.0,.235,-.02),(-.18,.27,-.055),(-.40,.25,-.07),(-.62,.21,-.06),(-.85,.20,-.09)],.042,.022,(-.3,0,0),lit=True);leaf([(.15,.14,-.10),(-.1,.13,-.16),(-.35,.12,-.17),(-.6,.10,-.14)],.036,.02,(-.2,0,0))
    if wings: blade([(-.02,.20,.03),(-.14,.36,.02),(-.34,.54,-.03),(-.66,.74,-.13)],[(-.46,.19,.03),(-.42,.34,.02),(-.48,.50,-.03),(-.66,.74,-.13)],[.045,.036,.028,.008],gold=.12);leaf([(-.12,.32,.055),(-.26,.42,.045),(-.40,.55,.0)],.016,.008,(-.2,.3,-.3),mat=HULL,lit=True);pod([-.40,.36,-.075]);pod([-.36,.27,-.14],.042)
    if tail:
        for p,w in (([(-.42,.05,.17),(-.62,.07,.23),(-.80,.12,.25),(-1.02,.17,.31)],.045),([(-.48,.13,.12),(-.68,.20,.15),(-.86,.27,.15),(-1.06,.36,.20)],.044),([(-.50,.18,.03),(-.70,.27,.04),(-.88,.34,.02),(-1.04,.43,.05)],.040),([(-.50,.12,-.08),(-.70,.19,-.12),(-.88,.23,-.15),(-1.0,.31,-.14)],.038)): leaf(p,w,.022,(-.7,0,0),lit=w>.041)
        fang([-.36,0,.15],[(0,0),(-.03,.12),(-.10,.23),(-.26,.32)],.20,.035,HULL,STEEL,False);[fang([x,.10,.16],[(0,0),(-.01,h*.6,.03),(-.07,h,.07)],.07,.022,STEEL,None) for x,h in ((-.12,.10),(-.52,.12))];[fang([x,.09,-.10],[(0,0),(-.02,-.08,.04),(-.05,-.17,.10)],.06,.02,STEEL,None) for x in (-.12,-.34)]
        thruster([-.82,.10,.075],.058,.28);thruster([-.84,.075,-.045],.052,.28);thruster([-.88,0,.02],.048,.26)
def one(): return {'Ship':take()},{'Ship':[at()]}
def mothership():
    P={};T={};core();P['Ship']=take();T['Ship']=[at([.0,0,0],.92)]
    F=FR([-.10,0,.02],X);r=.42;rod(F,[(r-.045,-.055),(r,-.075),(r+.055,-.06),(r+.075,0),(r+.055,.06),(r,.075),(r-.045,.055)],96,STEEL,WHITE_,cap=False);rod(F,[(r-.045,.055),(r-.055,.0),(r-.045,-.055)],96,CORE,WHITE_,cap=False)
    for i in range(36):
        for h0,h1,m in ((-.055,-.004,HULL),(.004,.055,HULL)): slab(lambda u,v,h,t=i*TAU/36:F((r+.078-.22*np.asarray(v)**2/.055+h)*np.cos(t+np.asarray(u)/r),(r+.078-.22*np.asarray(v)**2/.055+h)*np.sin(t+np.asarray(u)/r),v),-.034,.034,h0,h1,-.01,.010,.004,1,3,m)
        t=i*TAU/36;[slab(lambda u,v,h,s=s,t=t:F((r+v)*np.cos(t+np.asarray(u)/r),(r+v)*np.sin(t+np.asarray(u)/r),s*(.066+h)),-.024,.024,-.012,.022,0,.012,.003,1,1,TECH if i%3 else HULL) for s in (1,-1)]
    for t in (.6,1.55,2.5,3.9,5.5): tube([F(np.array([k*math.cos(t)]),np.array([k*math.sin(t)]),np.array([0]))[0] for k in (.12,.385)],.017,8,STEEL,WHITE_)
    P['Ring']=take();T['Ring']=[at()]
    for s in (1,-1):                                          # the two great arms
        t=np.linspace(-.62,2.15,60);R_=.80;c=np.stack([.02+R_*1.12*np.cos(t),s*R_*np.sin(t)*1.0+s*.02,-.02+0*t],1);c[:,1]=s*(.10+.72*np.sin(np.clip((t+1.02)/3.3,0,1)*math.pi)**.8);c[:,0]=np.linspace(.82,-.98,60);k=.085*np.sin(np.linspace(.42,math.pi-.10,60))**.6+.012
        d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);n=np.cross(Z,d)*-s
        def S(u,a,h,c=c,k=k,n=n): i=np.clip(np.asarray(u,float)*59,0,58.999);j=i.astype(int);f=(i-j)[...,None];C=c[j]*(1-f)+c[j+1]*f;N=n[j]*(1-f)+n[j+1]*f;q=(k[j]*(1-f[...,0])+k[j+1]*f[...,0]);return C+N*((q*.62+h)*np.cos(a))[...,None]+Z*((q*1.15+h)*np.sin(a))[...,None]
        U,A=np.meshgrid(np.linspace(0,1,70),np.linspace(0,TAU,25),indexing='ij');sheet(S(U,A,-.004+0*U),S(U,A,-.06+0*U)*0+c[np.clip((U*59).astype(int),0,59)],TECH);m=22
        for i in range(m):
            for j in range(6):
                if R.random()<.05: continue
                a0=j*TAU/6+(.5 if i%2 else 0);f=lambda u,v,h:S(np.asarray(u),np.asarray(v)/.10,h);slab(f,i/m+.0012,(i+1)/m-.0012,a0*.10+.0025,(a0+TAU/6)*.10-.0025,-.004,rnd(.004,.012),.0006,2,4,HULL,np.array([1,1,1])*rnd(.7,1.15),uvs=lambda a,b:np.stack([np.asarray(a)*2.2,np.asarray(b)*1.6],1))
                if R.random()<.35: x=(i+rnd(.2,.8))/m;slab(f,x-.006,x+.006,(a0+.5)*.10-.004,(a0+.5)*.10+.004,.006,.015,.0004,1,1,CORE)
        for e in (0,1): p=S(np.full(25,float(e)),np.linspace(0,TAU,25),np.zeros(25));sheet(np.stack([p,np.repeat(c[[0,-1][e]][None],25,0)]),c[[2,-3][e]],STEEL)
        for i in (22,34,44): tube([c[i]*[1,.9,1],[c[i][0]*.8-.05,s*.20,.02]],.020,8,STEEL,WHITE_)
    P['Arms']=take();T['Arms']=[at()];return P,T
def dart():
    B=Body([1.0,.9,.7,.45,.2,-.1,-.4,-.62],[.003,.03,.07,.105,.125,.13,.115,.07],[.003,.028,.06,.085,.10,.10,.085,.05],[.003,.02,.04,.06,.07,.07,.06,.04]);B.hull(.006);B.skin(-math.pi,math.pi,STEEL,.004,30,40,.52,.996);B.pane([(.22,P2),(.48,P2),(.74,P2)],.056,ONYX,.006,both=False,h=.010);B.pane([(-.02,.75),(-.22,.8),(-.48,.8)],.022,TECH);B.line([(.50,.5),(.2,.65),(-.05,.55)],.004,CORE);B.line([(.50,math.pi-.5),(.2,math.pi-.65),(-.05,math.pi-.55)],.004,CORE);B.line([(.48,.12),(.2,.12),(-.1,.12)],.005,CORE);B.line([(.48,math.pi-.12),(.2,math.pi-.12),(-.1,math.pi-.12)],.005,CORE)
    eye([-.28,0,.088],[0,0,1],.062,False);blade([(.06,.10),(-.10,.30),(-.30,.56),(-.52,.76),(-.80,.84),(-1.0,.74)],[(-.44,.09),(-.44,.26),(-.52,.44),(-.66,.60),(-.84,.72),(-1.0,.74)],[.055,.045,.036,.03,.022,.006],gold=.07)
    for s in (1,-1): N=Body([.10,.05,-.1,-.3,-.45],[.045,.056,.060,.045,.01],[.045,.056,.06,.045,.01],[.045,.055,.055,.04,.01],.02,s*.20);N.skin(-math.pi,math.pi,HULL);N.line([(-.40,P2),(-.2,P2),(.05,P2)],.005,STEEL);F=FR([.10,s*.20,.02],X);rod(F,[(.045,-.004),(.050,.012),(.040,.018)],32,STEEL,WHITE_,cap=False);rod(F,[(.040,.014),(.001,.020)],32,CORE,WHITE_)
    [fang([-.52,.04,.05],[(0,0),(-.14,.03,.01),(-.30,.05,.03)],.14,.03,STEEL,None)];thruster([-.66,.05,.0],.05,.26);thruster([-.62,0,.06],.036,.22);return one()
def shift():
    P={};T={};core(jaw=False,head=False);P['Core']=take();T['Core']=[at([-.02,0,.02],.95)]
    B=Body([1.0,.93,.75,.45,.10,-.2,-.45],[.004,.05,.115,.17,.19,.165,.06],[.004,.05,.12,.17,.19,.16,.05],[.004,.04,.09,.12,.13,.11,.04],[-.03,-.025,0.,.03,.05,.05,.06]);B.skin(-math.pi,math.pi,PAINT,n=80,m=48);B.line([(.985,P2),(.6,P2),(.1,P2),(-.3,P2)],.008,CORE,h=.002);[B.line([(.985,f(.0)),(.6,f(-.05)),(.2,f(-.02))],.006,CORE,h=.002) for f in ((lambda a:a),(lambda a:math.pi-a))];[B.line([(x,.05),(x-.05,.9),(x-.06,P2)],.0025,STEEL) for x in (.7,.42,.14)];[B.line([(x,math.pi-.05),(x-.05,math.pi-.9),(x-.06,P2)],.0025,STEEL) for x in (.7,.42,.14)]
    for s in (1,-1):
        for p,w in (([(1.04,.02,-.10),(.80,.07,-.14),(.5,.10,-.15),(.30,.17,-.17)],.045),([(.35,.17,.06),(.12,.215,.08),(-.10,.24,.06),(-.24,.30,.03)],.045)): claw_(np.array(p)*[1,s,1],w,.024,[.3,0,0],PAINT,.012)
    leaf([(.18,.10,.215),(-.05,.13,.225),(-.28,.12,.22),(-.55,.12,.24)],.05,.022,(-.1,0,0));leaf([(.05,.03,.25),(-.12,.05,.27),(-.3,.07,.28),(-.42,.10,.34)],.035,.02,(-.1,0,0),lit=True);blade([(.02,.24,.05),(-.12,.42,.04),(-.34,.62,-.03),(-.62,.80,-.14)],[(-.36,.22,.05),(-.36,.38,.04),(-.46,.56,-.03),(-.62,.80,-.14)],[.05,.042,.03,.008],gold=.9 if 0 else .1);P['Ship']=take();T['Ship']=[at()];return P,T
def pierce():
    P={};T={};core(jaw=False,head=False);P['Core']=take();T['Core']=[at([-.42,0,.0],.62)]
    B=Body([1.10,1.0,.6,.2,-.05,-.2],[.002,.018,.052,.075,.082,.05],[.002,.016,.045,.062,.066,.04],[.002,.016,.045,.062,.066,.04],e=1.35);B.skin(-math.pi,math.pi,PAINT,n=60,m=49);[B.line([(1.09,a),(.5,a),(-.02,a)],.0035,PAINT) for a in (0,P2,math.pi,-P2)];[B.line([(.9,a),(.5,a),(.02,a)],.003,CORE) for a in (.8,math.pi-.8)]
    leaf([(.36,.05,.05),(.16,.085,.07),(-.08,.11,.10),(-.32,.10,.13)],.034,.018,(0,0,0),lit=True);leaf([(.32,.075,-.03),(.12,.11,-.03),(-.1,.135,-.02),(-.34,.13,.0)],.034,.018,(0,0,0));leaf([(.10,.06,-.08),(-.05,.10,-.12),(-.18,.13,-.12),(-.12,.17,-.17)],.026,.014,(0,0,0));leaf([(.22,.0,.07),(.06,.0,.10),(-.12,.0,.13),(-.26,.0,.19)],.03,.016,(0,0,0),False);P['Lance']=take();T['Lance']=[at()];return P,T
def guard():
    P={};T={};core(wings=False);P['Core']=take();T['Core']=[at([.10,0,-.02],.90)];o=np.array([-.36,0,-.10]);A,Bw,Cz=.62,.50,.58;m=5
    g=np.linspace(.18,math.pi-.30,m+1)                        # five bands of the shell, each a little under the one before
    for i in range(m):
        for lay,(a0,a1,k,mat) in enumerate(((g[i],g[i+1]-.085,1.-.012*i,HULL),(g[i+1]-.10,g[i+1]+.02,.955-.012*i,TECH))):
            if lay==1 and i==m-1: continue
            t=np.linspace(a0,a1,9);b=np.linspace(-.10,math.pi+.10,49);TT,BB=np.meshgrid(t,b,indexing='ij');S=lambda T_,B_,k=k:np.stack([o[0]+A*np.cos(T_)*1.0,k*Bw*np.sin(T_)**.62*np.cos(B_),o[2]+k*Cz*np.sin(T_)**.62*np.sin(B_)*np.where(np.sin(B_)<0,.6,1)],-1);V=S(TT,BB);C=np.stack([V[...,0],0*TT,0*TT+o[2]],-1);sheet(V,C,mat);
            if lay==0:
                sheet(S(TT,BB,k-.045),C*2-S(TT,BB,k-.045),STEEL);[tube(S(np.full(49,e),b,k-.012),.010,8,STEEL,WHITE_) for e in (a0,a1)];[sheet(np.stack([S(np.full(49,e),b,k),S(np.full(49,e),b,k-.045)],0),[o[0]+A*math.cos((a0+a1)/2),0,o[2]],STEEL) for e in (a0,a1)]
                for bb in (.55,1.1,P2,math.pi-1.1,math.pi-.55): tube(S(np.linspace(a0+.02,a1-.02,8),np.full(8,bb),k+.001),.0025,4,STEEL,WHITE_)
            else: [tube(S(np.full(8,(a0+a1)/2+.0),np.linspace(b0,b0+.20,8),k+.02),.013,6,CORE,WHITE_) for b0 in np.arange(.02,3.0,.30)]
        for s in (1,-1): x=o[0]+A*math.cos((g[i]+g[i+1])/2);y=Bw*math.sin((g[i]+g[i+1])/2)**.62;claw_([(x+.16,s*(y-.03),o[2]-.03),(x+.05,s*(y+.03),o[2]-.06),(x-.08,s*(y+.05),o[2]-.05),(x-.14,s*(y+.09),o[2]+.03)],.05,.024,[x,0,.1],STEEL)
    P['Shell']=take();T['Shell']=[at()];blade([(1.0,.03,-.20),(.78,.13,-.22),(.52,.22,-.20),(.22,.28,-.16)],[(1.0,.03,-.20),(.74,.06,-.21),(.48,.12,-.19),(.22,.17,-.15)],[.005,.025,.03,.03],gold=.12);P['Jaw']=take();T['Jaw']=[at()];return P,T
def jam():
    P={};T={};core();P['Core']=take();T['Core']=[at()];d=unit([.45,0,.89]);o=np.array([-.10,0,.17]);rod(FR(o,d,X),[(.10,-.06),(.10,.0),(.06,.05),(.055,.12),(.09,.15)],28,STEEL,WHITE_,cap=False);D=FR(o+d*.17,d);q=lambda x:.55*x**1.6
    r=np.linspace(.07,.30,10);rod(D,[(.09,-.01)]+[(x,q(x)-.014) for x in r],64,STEEL,WHITE_,cap=False);rod(D,[(x,q(x)-.006) for x in r[::-1]],64,ONYX,WHITE_,cap=False);rod(D,[(.095,.05),(.10,.03),(.09,.0)][::-1],40,STEEL,WHITE_,cap=False);rod(D,[(.092,.045),(.05,.056),(.001,.06)],40,CORE,WHITE_)
    for i in range(44):                                       # its ribs stand out over the rim
        t=i*TAU/44;x=np.linspace(.095,.345,9);V=[];h0=q(x)-.02;h1=q(x)+.045*np.sin(np.linspace(.35,2.6,9))
        for s in (-1,1): V.append(np.stack([D(np.array([a*math.cos(t)-s*.0055*math.sin(t)]),np.array([a*math.sin(t)+s*.0055*math.cos(t)]),np.array([h]))[0] for a,h in zip(np.r_[x,x[::-1]],np.r_[h0,h1[::-1]])]))
        a,b=V;c=(a.mean(0)+b.mean(0))/2;e=np.concatenate([a,a[:1]]),np.concatenate([b,b[:1]]);sheet(np.stack(e),np.stack([(a[:9]+a[9:][::-1]+b[:9]+b[9:][::-1])/4]*2).repeat(2,1)[:,np.r_[0:18:2,17:0:-2,0]],HULL)
        for w,s in ((a,-1),(b,1)): sheet(np.stack([w[:9],w[9:][::-1]]),(a+b)[:9]/2-(w-(a+b)/2)[:9]*3,HULL)
    P['Dish']=take();T['Dish']=[at()];[tube(np.array(curve([(-.36,s*.06,.16),(-.42,s*.10,.36),(-.38,s*.13,.56),(-.26,s*.12,.72)],24)),.012,8,HULL,WHITE_,r1=.003) for s in (1,-1)];P['Horns']=take();T['Horns']=[at()];return P,T
def burst():
    P={};T={};o=np.array([.10,0,.02]);r=.36;ball(o,r*.90,EMBER,(1,1,1),64,40,k=.9);D=X
    n=7                                                       # the shell: broken plates, open ahead
    for i in range(n):
        a0,a1=.62+i*(math.pi-.70)/n,.62+(i+1)*(math.pi-.70)/n;m=max(6,round(13*math.sin((a0+a1)/2)))
        for j in range(m):
            if i==0 and R.random()<.30 or R.random()<.04: continue
            t0=(j+.5*(i%2))*TAU/m;f=lambda u,v,h,a0=a0,t0=t0:(lambda a,t:o+(r+np.asarray(h))[...,None]*np.stack([np.cos(a),np.sin(a)*np.cos(t),np.sin(a)*np.sin(t)],-1))(a0+np.asarray(u)/r,t0+np.asarray(v)/r);g=rnd(.006,.022);slab(f,g,(a1-a0)*r-rnd(.004,.014),g/math.sin((a0+a1)/2),TAU/m*r-rnd(.004,.014),-.02,rnd(.012,.030),.008,3,4,HULL,np.array([1,1,1])*rnd(.75,1.2),uvs=lambda a,b:np.stack([np.asarray(a),np.asarray(b)],1)*1.35)
            if R.random()<.3: slab(f,(a1-a0)*r*.45,(a1-a0)*r*.52,TAU/m*r*.3,TAU/m*r*.7,.012,.036,.002,1,2,CORE)
    B=Body([1.02,.9,.7,.5,.42],[.003,.03,.065,.09,.10],[.003,.03,.065,.09,.10],[.003,.03,.065,.09,.10],.0);B.skin(-math.pi,math.pi,HULL);B.skin(-math.pi,math.pi,STEEL,.004,30,40,.80,1.018);[B.line([(.80,a),(.66,a),(.52,a)],.006,CORE) for a in (.5,math.pi-.5,-.5,math.pi+.5)];[rod(FR([x,0,0],X),[(k-.008,-.014),(k+.006,-.008),(k+.006,.008),(k-.008,.014)],40,STEEL,WHITE_,cap=False) for x,k in ((.79,.052),(.60,.080),(.45,.10))]
    C=Body([-.12,-.35,-.6,-.85,-.98],[.22,.19,.13,.10,.06],[.20,.17,.12,.09,.05],[.18,.15,.10,.08,.05],.02);C.skin(-math.pi,math.pi,TECH);pipes(16,-.9,-.3,C.w,C.t,8);leaf([(-.08,.08,.36),(-.32,.09,.24),(-.6,.07,.17),(-.88,.05,.14)],.06,.022,(-.4,0,0),lit=True);leaf([(-.08,.26,.20),(-.32,.22,.12),(-.6,.15,.09),(-.9,.12,.08)],.06,.022,(-.4,0,0),lit=True);leaf([(-.10,.32,.0),(-.34,.23,-.03),(-.6,.15,-.03),(-.86,.12,-.04)],.055,.022,(-.4,0,0));leaf([(-.1,.12,-.30),(-.34,.10,-.17),(-.6,.07,-.11),(-.86,.05,-.08)],.06,.022,(-.4,0,0))
    eye([-.42,.185,.09],[-.1,1,.5],.055);fang([-.66,0,.12],[(0,0),(-.05,.11),(-.14,.20),(-.28,.26)],.20,.03,HULL,STEEL,False);fang([-.76,0,-.05],[(0,0),(-.05,-.08),(-.16,-.14)],.16,.03,STEEL,None,False)
    for i in range(12):
        t=(i+.5)*TAU/12;v=np.array([-.12,math.cos(t),math.sin(t)]) if abs(math.cos(t))>.2 else None
        if v is None: continue
        v=unit(v+[-.25*(i%2),0,0]);F=FR(o+v*r*.98+[-.06,0,0],v);rod(F,[(.034,-.02),(.036,.012),(.024,.024),(.018,.03),(.0008,.46)],14,STEEL,WHITE_);rod(F,[(.037,.004),(.038,.010),(.034,.013)],14,CORE,WHITE_,cap=False)
    thruster([-.92,.12,.05],.062,.34);thruster([-.98,0,.02],.055,.30);return one()
SHIPS_={'mothership':mothership,'dart':dart,'shift':shift,'pierce':pierce,'guard':guard,'jam':jam,'burst':burst}
if __name__=='__main__':
    tex,to,*ids=sys.argv[1:]
    for i in ids:
        i=i.replace('gravity-','');G.__init__();P,T=SHIPS_[i]();print(i,'drawn',sum(len(d['f'])*2*len(T[n]) for n,d in P.items()),'faces');finish(P,tex,f'{to}/gravity-{i}.glb',{n:[W@m for m in t] for n,t in T.items()},ao=.10,samples=16,strength=.75,swap={'hull':'jade','paint':{'shift':'purple','pierce':'pearl'}.get(i,'onyx'),'tech':'techc','gold':'gunm'})
