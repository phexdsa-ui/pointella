# The light rift anchor's shapes; low.py runs this. The numbers are anchor.py's.
LINES=('Side','Claw','Crystal','Base');N8=8;T0=-TAU/16
s=new('Side')
for v in ((1,0,.93,.07),(.93,.07,.90,.085),(.90,.085,.56,.25),(.56,.25,.54,.30)): tier(s,8,*v,T0)
w3=.54*math.tan(TAU/16);s.surf(lambda u,v,h:np.stack([.54-v,u*(1-v/.54),.30+h],-1),[-w3,w3],[0,.30],.008)
a=TAU/16;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0]);q=[e*1.07,e*.95+[0,0,.10],e*.60+[0,0,.27],e*.52+[0,0,.335]]
for x,y in zip(q[:-1],q[1:]):
    d=(y-x)/np.linalg.norm(y-x);n=np.cross(d,t);n=n if n[2]>0 else -n;s.box(x,t,d,n,(-.038,-.01,-.03),(.038,np.linalg.norm(y-x)+.01,.036),'yYz' if n[2] else 'z',.8)
bar(s,e*.93+[0,0,.12],e*.93+[0,0,.262],.007,w=.4);bar(s,e*.93+[0,0,.262],e*.93+[0,0,.30],.014,w=1.5)
s=new('Base');s.lathe([(.29,.29),(.27,.335),(.205,.352),(.198,.42),(.140,.44),(.126,.503),(.0,.51)],24)
s=new('Claw')
q=np.array([[.36,.28],[.33,.36],[.24,.44],[.20,.55],[.235,.70],[.285,.86],[.30,1.02],[.285,1.20],[.25,1.40]]);tt=np.linspace(0,1,9);f=np.linspace(0,1,34);xx=np.interp(f,tt,q[:,0]);zz=np.interp(f,tt,q[:,1]);kk=np.ones(5)/5
xx=np.convolve(np.pad(xx,2,'edge'),kk,'valid');zz=np.convolve(np.pad(zz,2,'edge'),kk,'valid');I=[0,3,6,9,12,15,18,21,24,27,30,33];C=np.stack([xx,0*xx,zz],1);D=np.gradient(C,axis=0);D/=np.linalg.norm(D,axis=1)[:,None];M=np.cross(np.broadcast_to(Y,D.shape),D)
wd=np.interp(f,[0,.2,.6,.85,1],[.075,.055,.052,.045,.004]);th=np.interp(f,[0,.2,.6,.85,1],[.06,.045,.055,.040,.004])*.55
cs=[(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]
if np.dot(np.cross(Y,M[5]),D[5])<0: cs=cs[::-1]
for (a0,b0),(a1,b1) in zip(cs[:-1],cs[1:]): s.grid([[C[i]+Y*a1*wd[i]+M[i]*b1*th[i] for i in I],[C[i]+Y*a0*wd[i]+M[i]*b0*th[i] for i in I]][::-1],1.)
bar(s,[.285,0,.95],[.16,0,.95],.016)
s=new('Crystal');s.lathe([(.001,.56),(.125,.80),(.155,.93),(.145,1.42),(.115,1.62),(.001,1.86)],8,9,1.2)
s=new('Ward');s.lathe([(.05,.12),(.045,.22),(.046,.31),(.030,.335),(.034,.36),(.024,.384),(.001,.394)],8);moved(s,0,(.80,0,0))
s=new('Turret');s.lathe([(.13,.30),(.13,.335),(.10,.375),(.001,.376)],14);s.box([0,0,.375],X,Y,Z,(-.12,-.082,0),(.085,.082,.075),'z');s.box([0,0,.375],X,Y,Z,(-.08,-.06,.075),(.04,.06,.10),'z')
for y in (-.045,.045): bar(s,[.07,y,.427],[.385,y,.4695],.013)
s=new('Mend');t=np.linspace(0,TAU,41);r=np.linspace(0,TAU,7);s.grid(np.stack([np.stack([(.70+.027*np.cos(b))*np.cos(t),(.70+.027*np.cos(b))*np.sin(t),.40+.027*np.sin(b)+0*t],-1) for b in r],1),1.2)
for i in range(8): b=i*TAU/8;e=np.array([math.cos(b),math.sin(b),0]);bar(s,e*.74+[0,0,.19],e*.71+[0,0,.385],.011,w=.4)
s=new('Yard');k=.62;p=lambda x,y,z:np.array([x*k,y*k,.30+z*k]);s.box(p(0,0,0),X,Y,Z,(-.17*k,-.05*k,.0),(.06*k,.05*k,.13*k),'z');bar(s,p(.03,0,.105),p(.30,0,.365),.016);bar(s,p(.30,0,.365),p(.46,0,.31),.010);bar(s,p(-.06,0,.13),p(-.04,0,.42),.010)
