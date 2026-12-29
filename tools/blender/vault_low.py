# The light Vault's shapes; low.py runs this. The numbers are vault.py's.
LINES=('Plate','Cage','Heart')
A0=1/math.sin(TAU/5)/2;RHO=A0/math.sqrt(3);u=2/(1+5**.5);ph=1/u
s=new('Plate')
for k in range(3):
    a=-TAU/4+k*TAU/3;o=np.array([math.cos(a),math.sin(a),0]);t=np.array([-o[1],o[0],0]);P=lambda u,v,h,o=o,t=t:np.outer(u*(1-v/RHO),t)+np.outer(RHO-v,o)+np.outer(h,Z)
    vs=[.010,.038,.042,.094,.098,.156,.161,.199,.201,.213,.216,.262,RHO-.001];hs=np.array([.012,.012,.002,.004,.014,.014,-.008,-.008,.016,.016,-.012,-.012,-.009]);s.surf(P,[-A0,0,A0],vs,np.broadcast_to(hs,(3,13)),1.3)
    s.surf(lambda h,q,_:P(h,np.full(len(h),.008),q),[-A0,A0],[-.085,.012],0,1.);s.surf(P,[A0,-A0],[.01,RHO-.001],-.088,.35)
KEEP={'Plate':lambda p:RHO-max(p[0]*math.cos(a)+p[1]*math.sin(a) for a in (-TAU/4,-TAU/4+TAU/3,-TAU/4+2*TAU/3))>.09 and p[2]>-.05}   # not its seams: lights run there (src/story/vault-lights.js)
s=new('Cage')
q=np.array([[x,y,z] for x in (-1,1) for y in (-1,1) for z in (-1,1)]+[k for x in (-1,1) for y in (-1,1) for k in ([0,x*u,y*ph],[x*u,y*ph,0],[x*ph,0,y*u])],float)/3**.5*.52
for i in range(20):
    for j in range(i):
        if np.linalg.norm(q[i]-q[j])<.40: bar(s,q[i],q[j],.018,w=.5)
    n=q[i]/np.linalg.norm(q[i]);bar(s,q[i]-n*.03,q[i]+n*.035,.026,w=.5)
s=new('Heart')
for a in (1,-1):
    for b in (1,-1):
        for c in (1,-1):
            p=[X*a*.33,Y*b*.33,Z*c*.33]
            if a*b*c<0: p[1],p[2]=p[2],p[1]
            s.grid([[p[0],p[0]],[p[1],p[2]]][::1],1.)
