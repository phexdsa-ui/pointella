# Building pieces for Blender by script: everything is a slab on a surface. Used by spire.py
import numpy as np, math, bpy, mathutils
TAU=2*math.pi; R=np.random.default_rng(11); K=1.35         # K: texture tiles per unit
class Mesh:
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.c=[];s.m=[];s.sm=[];s.n=0
    def add(s,v,f,uv,c,m,sm):                               # f: quads (k,4); uv per vertex; c rgb or per vertex
        v=np.asarray(v,float);f=np.asarray(f,int);c=np.broadcast_to(np.asarray(c,float),(len(v),3))
        s.v.append(v);s.f.append(f+s.n);s.uv.append(np.asarray(uv,float)[f]);s.c.append(c[f]);s.m.append(np.full(len(f),m));s.sm.append(np.broadcast_to(sm,(len(f),)));s.n+=len(v)
G=Mesh(); HULL,PAINT,TECH,CORE,LAMP,GOLD,ROSE,EMBER,GLASS,TEAL,SWIRL=range(11)   # GLASS: lilac, you see through it; TEAL: a line of light that takes the team's colour; SWIRL: a portal's picture, over 0..1
WEAR=[1.12];TINT=[np.ones(3)]                              # how bright a plate's edges are worn; what colour the plates are
def take():                                                 # the pieces so far as one part; the next part starts empty
    d=dict(v=np.concatenate(G.v),f=np.concatenate(G.f),uv=np.concatenate(G.uv).reshape(-1,2),c=np.concatenate(G.c).reshape(-1,3),m=np.concatenate(G.m),sm=np.concatenate(G.sm));G.__init__();return d
def rnd(a,b): return R.uniform(a,b)
def grid(nu,nv): i=np.arange(nu)[:,None]*(nv+1)+np.arange(nv)[None,:]; i=i.ravel(); return np.stack([i,i+nv+1,i+nv+2,i+1],1)
def slab(P,u0,u1,v0,v1,h0,h1,ch=.004,nu=1,nv=1,mat=HULL,c=(1,1,1),edge=None,uvs=None,back=False):
    """a plate with chamfered edges on the surface P(u,v,h) (u, v in units of length)"""
    edge=edge or WEAR[0];ch=min(ch,(u1-u0)*.3,(v1-v0)*.3,abs(h1-h0)*.8); o=rnd(0,1),rnd(0,1); c=np.asarray(c,float)
    U,V=np.meshgrid(np.linspace(u0+ch,u1-ch,nu+1),np.linspace(v0+ch,v1-ch,nv+1),indexing='ij');U=U.ravel();V=V.ravel()
    uv=lambda a,b:(uvs(a,b) if uvs else np.stack([a*K+o[0],b*K+o[1]],1)); f=grid(nu,nv)
    top=P(U,V,np.full(len(U),h1)); p=top[f[0]]; up=P(U[:1],V[:1],np.array([h1+.01]))[0]-top[0]; flip=np.dot(np.cross(p[1]-p[0],p[2]-p[1]),up)<0
    F=f[:,::-1] if flip else f; G.add(top,F,uv(U,V),c,mat,True)
    ring=[(i,0) for i in range(nu)]+[(nu,j) for j in range(nv)]+[(i,nv) for i in range(nu,0,-1)]+[(0,j) for j in range(nv,0,-1)]
    a=np.array(ring);iu=U.reshape(nu+1,nv+1)[a[:,0],a[:,1]];iv=V.reshape(nu+1,nv+1)[a[:,0],a[:,1]]
    ou=np.where(a[:,0]==0,u0,np.where(a[:,0]==nu,u1,iu));ov=np.where(a[:,1]==0,v0,np.where(a[:,1]==nv,v1,iv));n=len(a);k=np.arange(n);k2=(k+1)%n
    L=[(iu,iv,h1,edge),(ou,ov,h1-ch,edge),(ou,ov,h1-ch,.8),(ou,ov,h0,.55)]
    vv=np.concatenate([P(x,y,np.full(n,h)) for x,y,h,_ in L]);cc=np.concatenate([np.tile(np.minimum(c*e,1.0),(n,1)) for *_,e in L]);su,sv=np.sign(ou-iu),np.sign(ov-iv);uu=np.concatenate([uv(x+su*(h1-h),y+sv*(h1-h)) for x,y,h,_ in L])
    fs=np.concatenate([np.stack([b*n+k,(b+1)*n+k,(b+1)*n+k2,b*n+k2],1) for b in (0,2)])
    G.add(vv,fs if not flip else fs[:,::-1],uu,cc,mat,False)
def prof(pts):                                              # a line of (r,z) as length -> point and outward normal
    p=np.array(pts,float);d=np.diff(p,axis=0);l=np.hypot(*d.T);s=np.r_[0,np.cumsum(l)]
    nn=np.stack([d[:,1],-d[:,0]],1)/l[:,None];vn=np.r_[nn[:1],(nn[1:]+nn[:-1])/2,nn[-1:]];vn/=np.linalg.norm(vn,axis=1)[:,None]
    return s,p,vn
def around(pts,kr=None):                                    # surface of revolution; u is length at radius kr
    s,p,vn=prof(pts);kr=kr or p[:,0].max()
    def P(u,v,h):
        r=np.interp(v,s,p[:,0])+np.interp(v,s,vn[:,0])*h;z=np.interp(v,s,p[:,1])+np.interp(v,s,vn[:,1])*h;a=u/kr;return np.stack([r*np.cos(a),r*np.sin(a),z],-1)
    return P,s[-1],kr,s
def lathe(pts,mat=TECH,seg=96,c=(1,1,1),smooth=True,k=K,turns=None):   # profile must go so that the outside is to its right (upwards for a wall)
    P,L,kr,s=around(pts);U=np.linspace(0,TAU*kr,seg+1);t=turns or max(1,round(TAU*kr*k));off=rnd(0,1)
    for a,b in zip(s[:-1],s[1:]):
        u,v=np.meshgrid(U,[a,b],indexing='ij');u=u.ravel();v=v.ravel();G.add(P(u,v,np.zeros(len(u))),grid(seg,1),np.stack([u/(TAU*kr)*t,v*k+off],1),c,mat,True)
WHITE=lambda:np.array([1,.985,.95])*rnd(.68,1.0)*(np.array([1,.86,.62]) if R.random()<.05 else 1)*TINT[0]
NAVY=lambda:np.array([1,1,1])*rnd(.7,1)
def cover(pts,rows,kr=None,h=(.008,.02),length=(.10,.30),navy=.1,gap=.005,a0=0,a1=TAU,split=.35,step=.06,base=-.012,skip=.0):
    """worn plates over a surface of revolution, in rows"""
    P,L,kr,s=around(pts,kr);e=np.linspace(0,L,rows+1);e[1:-1]+=R.uniform(-.12,.12,rows-1)*L/rows
    for i in range(rows):
        rr=np.interp((e[i]+e[i+1])/2,s,np.array(pts,float)[:,0])/kr;u=a0*kr;end=a1*kr;st=0
        while u<end-1e-6:
            w=rnd(*length)/max(rr,.2);w=end-u if end-u-w<length[0]*.6/max(rr,.2) else w
            if st<=0 and R.random()<navy: st=int(R.integers(1,4))
            nav=st>0;st-=1;parts=[(e[i],e[i+1])]
            if R.random()<split: m=e[i]+(e[i+1]-e[i])*rnd(.35,.65);parts=[(e[i],m),(m,e[i+1])]
            for v0,v1 in parts:
                if R.random()<skip: continue
                slab(P,u+gap/2/max(rr,.2),u+w-gap/2/max(rr,.2),v0+gap/2,v1-gap/2,base,rnd(*h),.0035,max(1,math.ceil(w*rr/step)),max(1,math.ceil((v1-v0)/.09)),PAINT if nav else HULL,NAVY() if nav else WHITE())
            u+=w
def side(n,k,r0,z0,r1,z1,rot=0.):                           # side k of an n-cornered block from (r0,z0) to (r1,z1): u along it (at its foot), v up the slope, h out. Returns P, half its width, its height
    c=lambda j,r,z:np.array([r*math.cos(rot+j*TAU/n),r*math.sin(rot+j*TAU/n),z]);a,b,d,e=c(k,r0,z0),c(k+1,r0,z0),c(k,r1,z1),c(k+1,r1,z1);m,q=(a+b)/2,(d+e)/2;w=np.linalg.norm(b-a)/2;w1=np.linalg.norm(e-d)/2
    t=np.array([-math.sin(rot+(k+.5)*TAU/n),math.cos(rot+(k+.5)*TAU/n),0]);L=np.linalg.norm(q-m);s=(q-m)/L;o=np.cross(t,s);return (lambda u,v,h:m+np.outer(u*(1+(w1/w-1)*v/L),t)+np.outer(v,s)+np.outer(h,o)),w,L
def block(n,r0,z0,r1,z1,rows,rot=0.,tint=1.,rib=.02,mat=HULL,**how):   # such a block: works, worn plates, ribs down its corners
    for k in range(n):
        P,w,L=side(n,k,r0,z0,r1,z1,rot);skin(P,-w,w,0,L,-.012,6,4,TECH);panels(P,-w*.985,w*.985,np.linspace(0,L,rows+1),tint=tint,**how)
        if rib:
            a=rot+k*TAU/n;e=np.array([math.cos(a),math.sin(a),0]);p=e*r0+[0,0,z0];q=e*r1+[0,0,z1];d=(q-p)/np.linalg.norm(q-p);t=np.array([-e[1],e[0],0]);F=frame(p,t,d,np.cross(t,d));slab(F,-rib,rib,0,np.linalg.norm(q-p),-.03,rib*.9,rib*.35,1,3,mat,c=np.minimum(WHITE()*tint*1.15,1))
def frame(o,x,y,z):                                         # flat local surface: u along x, v along y, h along z
    o,x,y,z=[np.asarray(t,float) for t in (o,x,y,z)]
    return lambda u,v,h:o+np.outer(u,x)+np.outer(v,y)+np.outer(h,z)
def box(P,u,v,h0,h1,w,d,**k): slab(P,u-w/2,u+w/2,v-d/2,v+d/2,h0,h1,**k)
def tube(pts,r,n=6,mat=HULL,c=(.35,.35,.36),r1=None):
    p=np.asarray(pts,float);t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];ref=max(np.vstack([np.eye(3),[[.6,.8,0],[.8,-.6,0]]]),key=lambda q:np.linalg.norm(np.cross(t,q),axis=1).min())
    a=np.cross(t,ref);a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(t,a);w=np.linspace(0,TAU,n+1);rr=np.linspace(r,r if r1 is None else r1,len(p))
    v=(p[:,None]+rr[:,None,None]*(np.cos(w)[None,:,None]*a[:,None]+np.sin(w)[None,:,None]*b[:,None])).reshape(-1,3)
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];uv=np.stack([np.repeat(l*K,n+1),np.tile(w/TAU*.1,len(p))],1);G.add(v,grid(len(p)-1,n)[:,::-1],uv,c,mat,n>4)
def mast(x,y,z,h,r=.0035,cross=True):
    tube([[x,y,z],[x,y,z+h*.6],[x,y,z+h]],r,5,c=(.3,.29,.28),r1=r*.35)
    if cross and h>.06:
        for q in R.uniform(.35,.8,2): a=rnd(0,TAU);d=np.array([math.cos(a),math.sin(a),0])*h*rnd(.08,.18);o=np.array([x,y,z+h*q]);tube([o-d,o,o+d],r*.6,4,c=(.3,.29,.28))
def dish(o,d,r):                                            # a dish at o looking along d, on a short arm
    o=np.array(o,float);d=np.array(d,float);d/=np.linalg.norm(d);x=np.cross(d,[0,0,1]);x/=np.linalg.norm(x);y=np.cross(x,d);n=28;w=np.linspace(0,TAU,n+1);rs=np.linspace(0.02,1,7)
    for side,off,c in ((1,0,.82),(-1,-.006,.45)):
        v=np.concatenate([o+d*((q*q)*r*.32+off)+r*q*(np.outer(np.cos(w),x)+np.outer(np.sin(w),y)) for q in rs]);f=grid(6,n);G.add(v,f if side<0 else f[:,::-1],np.stack([np.repeat(rs*r*K,n+1),np.tile(w/TAU*.5,7)],1),(c,c,c*.97),HULL,True)
    rim=[o+d*(r*.32-.003)+r*(math.cos(t)*x+math.sin(t)*y) for t in w];tube(rim,.004,5,c=(.7,.7,.68))
    tip=o+d*r*.62;[tube([o+d*r*.3+r*.97*(math.cos(t)*x+math.sin(t)*y),tip],.0022,4) for t in (0,TAU/3,2*TAU/3)];tube([tip-d*.012,tip+d*.012],.008,6,c=(.25,.25,.27));tube([o-d*.004,o-d*r*.55-np.array([0,0,r*.5])],.010,6)
def clutter(P,u,v,n,size=(.012,.05),h=(.006,.035),c=.5):    # small boxes on a deck
    for _ in range(n):
        w,d=rnd(*size),rnd(*size);x,y=rnd(*u),rnd(*v);q=R.random();t=c*rnd(.5,1.5)
        slab(P,x-w/2,x+w/2,y-d/2,y+d/2,-.004,rnd(*h),.002,mat=TECH if q<.3 else HULL,c=(1,1,1) if q<.3 else np.minimum(np.array([1,.98,.94])*t,1))
def strip(line,e,t,W=None):                                # a line in the plane (e, up), drawn out along t: u along t, v along the line, h outwards
    s,p,vn=prof(line);e=np.asarray(e,float);t=np.asarray(t,float);W=W or (lambda v:1)
    return lambda u,v,h:np.outer(np.interp(v,s,p[:,0])+np.interp(v,s,vn[:,0])*h,e)+np.outer(u*W(v),t)+np.outer(np.interp(v,s,p[:,1])+np.interp(v,s,vn[:,1])*h,[0,0,1]),s
def panels(P,u0,u1,vs,h=(.004,.02),length=(.09,.28),navy=.1,gap=.005,split=.35,su=.08,sv=.06,base=-.012,skip=0.,tint=1.):
    """rows of worn plates between the lines vs on any surface P"""
    for a,b in zip(vs[:-1],vs[1:]):
        u=u0;st=0
        while u<u1-1e-6:
            w=rnd(*length);w=u1-u if u1-u-w<length[0]*.6 else w
            if st<=0 and R.random()<navy: st=int(R.integers(1,4))
            nav=st>0;st-=1;parts=[(a,b)]
            if R.random()<split: m=a+(b-a)*rnd(.35,.65);parts=[(a,m),(m,b)]
            for x,y in parts:
                if R.random()>=skip: slab(P,u+gap/2,u+w-gap/2,x+gap/2,y-gap/2,base,rnd(*h),.0035,max(1,math.ceil(w/su)),max(1,math.ceil((y-x)/sv)),PAINT if nav else HULL,(NAVY() if nav else WHITE())*tint)
            u+=w
def skin(P,u0,u1,v0,v1,h=0,nu=8,nv=8,mat=TECH,c=(1,1,1),k=K):   # the bare surface; flips itself to face along +h
    u,v=np.meshgrid(np.linspace(u0,u1,nu+1),np.linspace(v0,v1,nv+1),indexing='ij');u=u.ravel();v=v.ravel();p=P(u,v,np.full(len(u),h));f=grid(nu,nv);q=p[f[0]];up=P(u[:1],v[:1],np.array([h+.01]))[0]-p[0]
    G.add(p,f[:,::-1] if np.dot(np.cross(q[1]-q[0],q[2]-q[1]),up)<0 else f,np.stack([u*k,v*k],1),c,mat,True)
def beam(a,b,w,c=(.42,.41,.39),mat=HULL): tube([a,b],w*.7,4,mat,c)
def lamp(o,r=.012,mat=LAMP):
    o=np.asarray(o,float);w=np.linspace(0,math.pi/2,4);a=np.linspace(0,TAU,9);v=np.array([o+r*np.array([math.cos(x)*math.cos(y),math.cos(x)*math.sin(y),math.sin(x)]) for x in w for y in a]);G.add(v,grid(3,8)[:,::-1],np.zeros((len(v),2)),(1,1,1),mat,True);tube([o-[0,0,.006],o],r*1.35,8,c=(.35,.33,.3))
def crane(F,s=1.,c=(.62,.60,.56),reach=1.,lift=1.):         # cab on a turntable, lattice boom, cable and hook; F: x is where it points, h is up
    p=lambda x,y,z:F(np.array([x*s]),np.array([y*s]),np.array([z*s]))[0];col=np.array(c)
    tube([p(0,0,0),p(0,0,.05)],.055*s,12,c=col*.7);slab(lambda u,v,h:F(u,v,h),-.12*s,.05*s,-.05*s,.05*s,.05*s,.13*s,.006*s,c=col);slab(F,-.17*s,-.10*s,-.042*s,.042*s,.06*s,.12*s,.005*s,mat=PAINT);slab(F,.045*s,.062*s,-.035*s,.035*s,.075*s,.115*s,.003*s,mat=LAMP,c=(.7,.7,.7))
    k=(.30*reach,.20*lift);q=(.46*reach,.17*lift);rails=[]
    for y in (-1,1):
        beam(p(.02,y*.03,.12),p(k[0],y*.018,.12+k[1]),.012*s,col);beam(p(.05,y*.03,.09),p(k[0],y*.018,.095+k[1]),.009*s,col);beam(p(k[0],y*.018,.12+k[1]),p(q[0],y*.008,.10+q[1]),.010*s,col);beam(p(-.06,y*.03,.13),p(-.04,y*.012,.30*lift+.04),.010*s,col);tube([p(-.04,y*.012,.30*lift+.04),p(k[0],y*.018,.12+k[1])],.0022*s,4,c=(.15,.15,.15));tube([p(-.04,y*.012,.30*lift+.04),p(-.14,y*.03,.12)],.0022*s,4,c=(.15,.15,.15))
        for i in range(6): t=i/6;tt=t+1/12;a=lambda t,o:p(.02+(k[0]-.02)*t,y*(.03-.012*t),(.12 if o else .09)+(k[1]+(0 if o else .005))*t);beam(a(t,1),a(tt,0),.005*s,col*.8);beam(a(tt,0),a(t+1/6,1),.005*s,col*.8)
    for i in range(7): t=i/6;x=.02+(k[0]-.02)*t;beam(p(x,-.03+.012*t,.12+k[1]*t),p(x,.03-.012*t,.12+k[1]*t),.005*s,col*.8)
    e=p(q[0],0,.10+q[1]);d=p(q[0],0,.02);tube([e,d],.0022*s,4,c=(.12,.12,.12));tube([d+[0,0,.012*s],d-[0,0,.018*s]],.010*s,6,c=(.5,.28,.08))
def finish(parts,tex,out,put=None,ao=.13,samples=24,strength=.9,swap={}):
    """parts {name: take()} as Blender objects, put {name: [(x,y,z,turn),..]} where they stand (one mesh, many places): textures, shade in the corners baked into its colours (Cycles), glb"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MT=[];S=bpy.context.scene;obs={}
    for n in ('hull','paint','tech','core','lamp','gold','rose','ember','lilac','teal','swirl'):
        mt=bpy.data.materials.new(n);mt.use_nodes=True;N=mt.node_tree;b=N.nodes['Principled BSDF'];MT.append(mt)
        def img(k,data):
            t=N.nodes.new('ShaderNodeTexImage');a,*b_=k.split('-');t.image=bpy.data.images.load(f"{tex}/{'-'.join([swap.get(a,a),*b_])}.png");t.image.colorspace_settings.name='Non-Color' if data else 'sRGB';return t.outputs['Color']
        if n in ('core','rose','ember','lilac','swirl'):
            b.inputs['Base Color'].default_value={'core':(.02,.10,.18,1),'rose':(.18,.02,.14,1),'ember':(.2,.07,.01,1),'lilac':(.30,.2,.5,1),'swirl':(.05,.03,.1,1)}[n];b.inputs['Alpha'].default_value=swap.get('glass',(.55,.7))[0] if n=='lilac' else 1;N.links.new(img(n+'-e',0),b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value={'core':2.4,'rose':2.4,'ember':1.7,'lilac':swap.get('glass',(.55,.7))[1],'swirl':1.5}[n];b.inputs['Roughness'].default_value=.25
            if swap.get(n)=='sapphire': b.inputs['Base Color'].default_value=(.0,.018,.10,1);b.inputs['Roughness'].default_value=.06
            continue
        if n=='teal': b.inputs['Base Color'].default_value=(.02,.25,.2,1);b.inputs['Emission Color'].default_value=(.0,.62,.42,1);b.inputs['Emission Strength'].default_value=1.;continue
        if n=='lamp': b.inputs['Base Color'].default_value=(.3,.12,.03,1);b.inputs['Emission Color'].default_value=(1,.24,.02,1);b.inputs['Emission Strength'].default_value=1.3;continue
        N.links.new(img(n,0),b.inputs['Base Color']);s=N.nodes.new('ShaderNodeSeparateColor');N.links.new(img(n+'-r',1),s.inputs[0]);N.links.new(s.outputs[1],b.inputs['Roughness']);N.links.new(s.outputs[2],b.inputs['Metallic'])
        q=N.nodes.new('ShaderNodeNormalMap');N.links.new(img(n+'-n',1),q.inputs['Color']);N.links.new(q.outputs[0],b.inputs['Normal'])
        if n=='tech': N.links.new(img('tech-e',0),b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=2.6
    S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=samples;w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=ao
    for name,d in parts.items():
        me=bpy.data.meshes.new(name);me.from_pydata(d['v'],[],d['f'].tolist());me.polygons.foreach_set('material_index',d['m'].astype(np.int32));me.polygons.foreach_set('use_smooth',d['sm']);me.uv_layers.new(name='UVMap').data.foreach_set('uv',d['uv'].ravel())
        for mt in MT: me.materials.append(mt)
        n0=len(me.loops);me.validate();assert len(me.loops)==n0,name+': broken faces'
        ob=bpy.data.objects.new(name,me);S.collection.objects.link(ob);bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=ob;ob.select_set(True)
        A=me.color_attributes.new(name='AO',type='FLOAT_COLOR',domain='CORNER');me.color_attributes.active_color=A;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
        c=d['c'];free=c.max(1)>1.5;c=np.where(free[:,None],c-2,c);a=np.empty(len(c)*4,np.float32);me.color_attributes['AO'].data.foreach_get('color',a);a=np.clip(a.reshape(-1,4)[:,:1],.03,1)**strength;a[free]=.9          # a colour with 2 added takes no shade: thin bars, whose ends sit in each other
        me.color_attributes.remove(me.color_attributes['AO']);C=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='CORNER');C.data.foreach_set('color',np.c_[c*a,np.ones(len(c))].astype(np.float32).ravel());me.color_attributes.active_color=C
        ob.hide_render=True;obs[name]=ob;print(name,len(d['v']),'points',len(d['f'])*2,'faces, shade',a.mean().round(2),flush=True)
    for name,ob in obs.items():
        ob.hide_render=False
        for i,at in enumerate((put or {}).get(name,[(0,0,0,0)])):   # (x,y,z,turn), or a whole 4x4 matrix
            o=ob if i==0 else ob.copy()
            if i: S.collection.objects.link(o)
            if len(at)==4 and np.ndim(at)==2: o.matrix_world=mathutils.Matrix([list(map(float,k)) for k in at])
            else: o.location=at[:3];o.rotation_euler=(0,0,at[3])
            o.name=f'{name}-{i}'
    bpy.ops.wm.save_as_mainfile(filepath=out.replace('.glb','.blend'))
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_vertex_color='NAME',export_vertex_color_name='Col',export_all_vertex_colors=False,export_tangents=False)
