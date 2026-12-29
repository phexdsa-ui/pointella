# The light headquarters' shapes; low.py runs this. The numbers are hq.py's.
LINES=('Side','Tower','Top','Gun');T0=-TAU/12
s=new('Side')
for v in ((1.0,0,.98,.045),(.955,.045,.945,.17),(.99,.17,.74,.275),(.735,.275,.728,.36),(.775,.36,.50,.485),(.495,.485,.49,.55),(.53,.55,.335,.64)): tier(s,6,*v,T0,.010)
q=math.cos(TAU/12);s.box([.94*q,0,0],Y,Z,X,(-.13,0,.0),(.13,.155,.047),'yz')
a=TAU/12;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0])
for g in (([.97,.18],[.735,.285]),([.765,.37],[.50,.49]),([.525,.555],[.335,.645])):
    x,y=[e*k[0]+[0,0,k[1]] for k in g];d=(y-x)/np.linalg.norm(y-x);n=np.cross(d,t);n=n if n[2]>0 else -n;s.box(x,t,d,n,(-.024,0,-.03),(.024,np.linalg.norm(y-x),.025),'yYz',.7)
s=new('Tower');s.lathe([(.141,0),(.134,.03),(.110,.33),(.119,.345),(.119,.378),(.066,.379),(.05,.405),(.030,.41),(.024,.43),(.024,.475),(.036,.48),(.004,.52)],16)
for i in range(5):
    a=i*TAU/5+.3;e=np.array([math.cos(a),math.sin(a),0]);t=np.array([-e[1],e[0],0]);x=e*.20;y=e*.118+[0,0,.15];d=(y-x)/np.linalg.norm(y-x);n=np.cross(t,d);n=n if n@e>0 else -n;s.box(x,t,d,n,(-.018,0,-.05),(.018,np.linalg.norm(y-x),.012),'yz',.6)
s=new('Gun');s.lathe([(.10,-.05),(.10,.012),(.001,.013)],14);s.box([0,0,.012],X,Y,Z,(-.125,-.073,0),(.07,.073,.065),'z');s.box([0,0,.012],X,Y,Z,(-.09,-.052,.065),(.03,.052,.088),'z')
for y in (-.045,0,.045): bar(s,[.06,y,.045],[.285,y,.059],.011)
s=new('Top');s.lathe([(.312,.62),(.310,.668),(.256,.682),(.254,.704),(.20,.705)],24)
for i in range(12): a=i*TAU/12;e=np.array([math.cos(a),math.sin(a),0]);s.box(e*.262+[0,0,.67],[-e[1],e[0],0],Z,e,(-.022,0,-.02),(.022,.07,.02),'y',.6)
s=new('Dome');s.lathe([(.227*math.cos(a),.73+.227*math.sin(a)) for a in np.linspace(-.12,1.24,9)]+[(.080,.950),(.075,.975),(.04,.985),(.001,.986)],24,.9,1.3)
s=new('Mast')
for j in range(4):
    a=lambda j,z,r:np.array([math.cos(j*TAU/4+.785)*r,math.sin(j*TAU/4+.785)*r,z]);bar(s,a(j,.98,.036),a(j,1.24,.014),.005,w=.4)
for z,r,n in ((1.19,.17,3),(1.215,.23,4),(1.24,.13,3)):
    for i in range(n): a=i*math.pi/n+z*9;e=np.array([math.cos(a),math.sin(a),0]);bar(s,e*-r+[0,0,z],e*r+[0,0,z],.006,w=.3)
bar(s,[0,0,1.24],[0,0,1.36],.004,w=.3)
