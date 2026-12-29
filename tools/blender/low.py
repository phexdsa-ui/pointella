# The light Aerie for the map and for the highlights: plain shapes with one picture, baked in Blender from the full parts.
# python3 low.py <station.blend> <out.glb> [atlas px]
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, math, bpy
from kit import strip, prof, TAU
BL,OUT=sys.argv[1:3]; A=int(sys.argv[3]) if len(sys.argv)>3 else 2048; pi=math.pi; X,Y,Z=np.eye(3)
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(BL)); S=bpy.context.scene; obs={o.name:o for o in S.objects}
place={}
for o in S.objects: place.setdefault(o.data.name,[]).append((tuple(o.location),o.rotation_euler[2]))
class Low:                                                  # grids of points; each is one patch of the picture
    def __init__(s): s.g=[]
    def grid(s,p,w=1.): s.g.append((np.asarray(p,float),w))
    def surf(s,P,us,vs,h=0,w=1.): u,v=np.meshgrid(us,vs,indexing='ij');H=np.broadcast_to(h,u.shape);s.grid(P(u.ravel(),v.ravel(),H.ravel()).reshape(*u.shape,3),w)
    def lathe(s,pts,n=32,sharp=.7,w=1.,a0=0):               # broken where the line turns sharply
        p=np.array(pts,float);d=np.diff(p,axis=0);a=np.arctan2(d[:,1],d[:,0]);cut=[0]+[i+1 for i in range(len(a)-1) if abs((a[i+1]-a[i]+pi)%TAU-pi)>sharp]+[len(p)-1]
        t=np.linspace(0,TAU,n+1)+a0
        for i,j in zip(cut[:-1],cut[1:]): q=p[i:j+1];s.grid(np.stack([np.outer(np.cos(t),q[:,0]),np.outer(np.sin(t),q[:,0]),np.broadcast_to(q[:,1],(n+1,len(q)))],-1),w)
    def box(s,o,x,y,z,lo,hi,skip='',w=1.):                  # a box in the frame o,x,y,z; skip: faces left out of 'xXyYzZ'
        o,x,y,z=[np.asarray(k,float) for k in (o,x,y,z)];c=lambda a,b,d:o+a*x+b*y+d*z;(a,b,d),(e,f,g)=lo,hi
        for n,q in dict(X=[[c(e,b,d),c(e,b,g)],[c(e,f,d),c(e,f,g)]],x=[[c(a,f,d),c(a,f,g)],[c(a,b,d),c(a,b,g)]],Y=[[c(e,f,d),c(e,f,g)],[c(a,f,d),c(a,f,g)]],y=[[c(a,b,d),c(a,b,g)],[c(e,b,d),c(e,b,g)]],Z=[[c(a,b,g),c(a,f,g)],[c(e,b,g),c(e,f,g)]],z=[[c(e,b,d),c(e,f,d)],[c(a,b,d),c(a,f,d)]]).items():
            if n not in skip: s.grid(q if np.dot(np.cross(x,y),z)>0 else q[::-1],w)
low={}
def new(n): low[n]=Low(); return low[n]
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
def bar(p,q,r):
    p,q=[o+k*(x*e+y*t+z*Z) for x,y,z in (p,q)];d=(q-p)/np.linalg.norm(q-p);n=np.cross(d,t);n/=np.linalg.norm(n);c=[(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]
    for (a0,b0),(a1,b1) in zip(c[:-1],c[1:]): s.grid([[p+r*(a0*t+b0*n),p+r*(a1*t+b1*n)],[q+r*(a0*t+b0*n),q+r*(a1*t+b1*n)]],.6)
bar((.03,0,.105),(.30,0,.31),.022);bar((.30,0,.31),(.46,0,.27),.014);bar((-.06,0,.13),(-.04,0,.34),.016)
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
# ---------- the picture: every patch a rectangle, sized by its length and width
J=[]
for n,s in low.items():
    for i,(p,w) in enumerate(s.g):
        du=np.linalg.norm(np.diff(p,axis=0),axis=2).max(1);dv=np.linalg.norm(np.diff(p,axis=1),axis=2).max(0);J.append([n,i,max(du.sum(),1e-3)*w,max(dv.sum(),1e-3)*w,du,dv])
def pack(k):
    x=y=row=0;out=[]
    for n,i,a,b,_,_ in sorted(J,key=lambda q:-min(q[2],q[3])):
        rot=b>a;W,H=(b,a) if rot else (a,b);W=min(W*k,A-8);H=max(H*k,3);W=max(W,3)
        if x+W+8>A: x=0;y+=row;row=0
        out.append((n,i,x+4,y+4,W,H,rot));x+=W+8;row=max(row,H+8)
    return out,y+row
a_,b_=20,2000
for _ in range(40):
    m=(a_+b_)/2;a_,b_=(m,b_) if pack(m)[1]<=A else (a_,m)
lay,_=pack(a_);print('texture',round(a_),'px a unit')
where={(n,i):(x,y,W,H,r) for n,i,x,y,W,H,r in lay};dims={(q[0],q[1]):q for q in J}
im={k:bpy.data.images.new(k,A,A,float_buffer=False,is_data=k!='base' and k!='glow') for k in ('base','glow','orm','normal')}
lm=bpy.data.materials.new('light');lm.use_nodes=True;LN=lm.node_tree;tn=LN.nodes.new('ShaderNodeTexImage');LN.nodes.active=tn
obj={};tri=0
for n,s in low.items():
    v=[];f=[];uv=[];o0=0
    for i,(p,w) in enumerate(s.g):
        a,b=p.shape[:2];x,y,W,H,r=where[n,i];_,_,_,_,du,dv=dims[n,i];U=np.r_[0,np.cumsum(np.maximum(du,1e-4))];V=np.r_[0,np.cumsum(np.maximum(dv,1e-4))];U/=U[-1];V/=V[-1]
        g,h=np.meshgrid(U,V,indexing='ij');g,h=(x+h*W,y+g*H) if r else (x+g*W,y+h*H);v.append(p.reshape(-1,3));q=np.arange((a-1)*b).reshape(a-1,b)[:,:-1].ravel()
        ff=np.stack([q,q+b,q+b+1,q+1],1);f.append(ff+o0);uv.append(np.stack([g.ravel(),h.ravel()],1)[ff]/A);o0+=a*b
    v=np.concatenate(v);f=np.concatenate(f);uv=np.concatenate(uv);me=bpy.data.meshes.new(n+'-light');me.from_pydata(v,[],f.tolist());me.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.ravel());me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));me.materials.append(lm);me.update()
    ob=bpy.data.objects.new(n+'-light',me);S.collection.objects.link(ob);obj[n]=ob;tri+=len(f)*2*len(place[n])
print('drawn',tri,'faces')
# ---------- bake: what each full material shows, as light
S.render.engine='CYCLES';S.cycles.samples=4;S.cycles.device='CPU';S.render.bake.use_selected_to_active=True;S.render.bake.use_clear=False;S.render.bake.margin=6
S.render.bake.cage_extrusion=.045;S.render.bake.max_ray_distance=.16
high={n:next(o for o in obs.values() if o.data.name==n) for n in low}
for o in S.objects: o.hide_render=True
for n,o in high.items(): o.location=(0,0,0);o.rotation_euler=(0,0,0)
def show(kind):
    for mt in bpy.data.materials:
        if mt==lm or not mt.use_nodes: continue
        N=mt.node_tree;out=next(x for x in N.nodes if x.type=='OUTPUT_MATERIAL');b=N.nodes['Principled BSDF'];em=N.nodes.get('show') or N.nodes.new('ShaderNodeEmission');em.name='show'
        for l in list(em.inputs['Color'].links): N.links.remove(l)
        src=lambda k:(b.inputs[k].links[0].from_socket if b.inputs[k].links else None);col=None;em.inputs['Strength'].default_value=1
        if kind=='normal': N.links.new(b.outputs[0],out.inputs[0]);continue
        if kind=='base':
            t=src('Base Color')
            if t: 
                m=N.nodes.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type='MULTIPLY';m.inputs[0].default_value=1;at=N.nodes.new('ShaderNodeVertexColor');at.layer_name='Col';N.links.new(t,m.inputs[6]);N.links.new(at.outputs[0],m.inputs[7]);col=m.outputs[2]
            else: em.inputs['Color'].default_value=b.inputs['Base Color'].default_value
        if kind=='glow':
            col=src('Emission Color');em.inputs['Color'].default_value=b.inputs['Emission Color'].default_value if b.inputs['Emission Strength'].default_value and mt.name in('lamp','core') else (0,0,0,1)
        if kind=='orm':
            q=src('Roughness');col=q.node.inputs[0].links[0].from_socket if q else None;em.inputs['Color'].default_value=(1,.3,0,1)
        if col: N.links.new(col,em.inputs['Color'])
        N.links.new(em.outputs[0],out.inputs[0])
for kind in ('base','glow','orm','normal'):
    show(kind);tn.image=im[kind]
    for n in low:
        bpy.ops.object.select_all(action='DESELECT');h=high[n];l=obj[n];h.hide_render=l.hide_render=False;h.select_set(True);l.select_set(True);bpy.context.view_layer.objects.active=l
        bpy.ops.object.bake(type='NORMAL' if kind=='normal' else 'EMIT');h.hide_render=l.hide_render=True
    im[kind].filepath_raw=OUT.replace('.glb',f'-{kind}.png');im[kind].file_format='PNG';im[kind].save();print(kind,flush=True)
# ---------- the glb
b=LN.nodes['Principled BSDF'];LN.nodes.remove(tn)
def tex(k): t=LN.nodes.new('ShaderNodeTexImage');t.image=im[k];return t.outputs[0]
from PIL import Image
g=np.asarray(Image.open(OUT.replace('.glb','-glow.png')).convert('RGB'));c=np.asarray(Image.open(OUT.replace('.glb','-base.png')).convert('RGB'));Image.fromarray(np.maximum(g,c)).save(OUT.replace('.glb','-base.png'));im['base'].reload()   # what is lit shows its light
LN.links.new(tex('base'),b.inputs['Base Color']);LN.links.new(tex('glow'),b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1.5
sp=LN.nodes.new('ShaderNodeSeparateColor');LN.links.new(tex('orm'),sp.inputs[0]);LN.links.new(sp.outputs[1],b.inputs['Roughness']);LN.links.new(sp.outputs[2],b.inputs['Metallic']);nm=LN.nodes.new('ShaderNodeNormalMap');LN.links.new(tex('normal'),nm.inputs['Color']);LN.links.new(nm.outputs[0],b.inputs['Normal'])
bpy.ops.object.select_all(action='DESELECT')
for n in low:
    for i,(p,q) in enumerate(place[n]):
        o=obj[n] if i==0 else obj[n].copy()
        if i: S.collection.objects.link(o);o.data=o.data.copy()
        o.location=p;o.rotation_euler=(0,0,q);o.hide_render=False;o.select_set(True)
for o in bpy.context.selected_objects: o.select_set(o.data.name.split('-')[0] in ('RingA','RingB','Spire','Pier','Gate','Pad'))
bpy.ops.export_scene.gltf(filepath=OUT.replace('.glb','-lines.glb'),export_format='GLB',use_selection=True,export_materials='NONE',export_texcoords=False)   # the parts whose edges glow in the highlights
for n in low:
    for o in S.objects:
        if o.data.name.startswith(n+'-light'): o.select_set(True)
bpy.context.view_layer.objects.active=obj['Spire']
bpy.ops.object.join();bpy.context.view_layer.objects.active.name='Aerie'
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_tangents=False)
