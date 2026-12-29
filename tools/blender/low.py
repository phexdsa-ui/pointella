# A light copy for the map and for the highlights: plain shapes with one picture, baked in Blender from the full parts.
# python3 low.py <full.blend> hull:<voxels across>,<triangles>,<smallest piece whose edges glow>,<rim width> <out.glb> [px]     no shapes by hand: one skin round it all, thinned; ONLY=lines before it: just the highlights
# python3 low.py <full.blend> <shapes: station_low.py, ...> <out.glb> [atlas px]     also <out>-lines.glb; every part stays a node of its own
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, math, bpy, mathutils
from kit import strip, prof, side, TAU
BL,SHAPES,OUT=sys.argv[1:4]; A=int(sys.argv[4]) if len(sys.argv)>4 else 2048; pi=math.pi; X,Y,Z=np.eye(3)
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(BL)); S=bpy.context.scene; obs={o.name:o for o in S.objects}
place={}
for o in S.objects: place.setdefault(o.data.name,[]).append((o.name,o.matrix_world.copy()))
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
def bar(s,p,q,r,t=None,w=.6):                                # four sides along p to q
    p,q=np.asarray(p,float),np.asarray(q,float);d=(q-p)/np.linalg.norm(q-p)
    if t is None: t=np.cross(d,Z if abs(d[2])<.9 else X);t/=np.linalg.norm(t)
    n=np.cross(d,t);n/=np.linalg.norm(n);c=[(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]
    for (a0,b0),(a1,b1) in zip(c[:-1],c[1:]): s.grid([[p+r*(a0*t+b0*n),p+r*(a1*t+b1*n)],[q+r*(a0*t+b0*n),q+r*(a1*t+b1*n)]],w)
def tier(s,n,r0,z0,r1,z1,rot,h=.008,w=1.):                   # one side of a kit.py block
    P,a,L=side(n,0,r0,z0,r1,z1,rot);s.surf(P,[-a,a],[0,L],h,w);return P,a,L
def moved(s,i,d):                                            # what was added since the i-th patch, shifted
    s.g[i:]=[(p+np.asarray(d,float),w) for p,w in s.g[i:]]
KEEP={}                                                     # a shapes file can say which faces of a part (by their middle) count for the highlights
im={k:bpy.data.images.new(k,A,A,float_buffer=False,is_data=k!='base' and k!='glow') for k in ('base','glow','orm','normal')}
lm=bpy.data.materials.new('light');lm.use_nodes=True;LN=lm.node_tree;tn=LN.nodes.new('ShaderNodeTexImage');LN.nodes.active=tn
HULL_=[float(k) for k in SHAPES[5:].split(',')] if SHAPES.startswith('hull:') else None
if HULL_:
    # no shapes by hand: one skin round the whole model (a voxel shell, its hidden inside cut away, thinned to HULL_[1] triangles), its picture laid out by Blender
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get();V=[];F=[];o0=0
    for o in list(S.objects):
        M=np.array(o.matrix_world);me=o.data;v=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3];V.append(v);flip=np.linalg.det(M[:3,:3])<0;F+=[[i+o0 for i in (p.vertices[::-1] if flip else p.vertices)] for p in me.polygons];o0+=len(v)
    V=np.concatenate(V);size=float((V.max(0)-V.min(0)).max());me=bpy.data.meshes.new('hull');me.from_pydata(V,[],F);ob=bpy.data.objects.new('Whole',me);S.collection.objects.link(ob)
    def use(*m):
        bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=ob;ob.select_set(True)
        for k in m: bpy.ops.object.modifier_apply(modifier=k.name)
    import bmesh
    # the highlights: the full model's large pieces (HULL_[2] across), their soft rims pulled together to one edge
    b=bmesh.new();lv=bpy.data.meshes.new('l');lv.from_pydata(V,[],F);b.from_mesh(lv);seen=set();kill=[]
    for f in b.faces:
        if f in seen: continue
        st=[f];seen.add(f);comp=[f]
        while st:
            for e in st.pop().edges:
                for g in e.link_faces:
                    if g not in seen: seen.add(g);st.append(g);comp.append(g)
        c=np.array([v.co for g in comp for v in g.verts]);d=np.sort(c.max(0)-c.min(0))
        if len(comp)>4000 or d[2]<HULL_[2] or d[1]<HULL_[2]*.12: kill+=comp
    bmesh.ops.delete(b,geom=kill,context='FACES');bmesh.ops.remove_doubles(b,verts=b.verts,dist=HULL_[3]);b.to_mesh(lv);b.free();lo=bpy.data.objects.new('Lines',lv);S.collection.objects.link(lo);bpy.ops.object.select_all(action='DESELECT');lo.select_set(True);print('highlights from',len(lv.polygons),'faces')
    bpy.ops.export_scene.gltf(filepath=OUT.replace('.glb','-lines.glb'),export_format='GLB',use_selection=True,export_materials='NONE',export_texcoords=False);bpy.data.objects.remove(lo)
    if os.environ.get('ONLY')=='lines': os._exit(0)         # ONLY=lines: just these
    b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.holes_fill(b,edges=[e for e in b.edges if len(e.link_faces)==1],sides=0);b.to_mesh(me);b.free()   # pipes and turned pieces have open ends: without lids they hold no space and the shell loses them
    r=ob.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=size/HULL_[0];use(r);me=ob.data
    bv=BVHTree.FromObject(ob,bpy.context.evaluated_depsgraph_get());rg=np.random.default_rng(1);D=rg.normal(size=(26,3));D/=np.linalg.norm(D,axis=1)[:,None];D=[mathutils.Vector(d) for d in D];eps=size*2e-4;out=[]
    for p in me.polygons:                                    # a face that sees the sky in none of these directions lies inside
        n=p.normal;c=p.center+n*eps;out.append(any(d@n>.05 and bv.ray_cast(c,d)[0] is None for d in D))
    b=bmesh.new();b.from_mesh(me);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[f for f,k in zip(b.faces,out) if not k],context='FACES');b.to_mesh(me);b.free();n0=len(me.polygons)*2
    q=ob.modifiers.new('d','DECIMATE');q.ratio=min(1,HULL_[1]/n0);use(q);me=ob.data;me.validate();print('hull',n0,'->',len(me.polygons),'faces')
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));me.set_sharp_from_angle(angle=math.radians(50))
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=2.5/A,area_weight=0.);bpy.ops.object.mode_set(mode='OBJECT')
    me.materials.clear();me.materials.append(lm);obj={'Whole':ob};low={'Whole':None};place={'Whole':[('Whole',mathutils.Matrix.Identity(4))]}
else:
    exec(open(SHAPES).read())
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
S.render.bake.cage_extrusion=.045;S.render.bake.max_ray_distance=.16 if not HULL_ else .10
high={n:next(o for o in obs.values() if o.data.name==n) for n in low} if not HULL_ else {}
for o in S.objects: o.hide_render=True
for n,o in high.items(): o.matrix_world=mathutils.Matrix.Identity(4)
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
            col=src('Emission Color');em.inputs['Color'].default_value=b.inputs['Emission Color'].default_value if b.inputs['Emission Strength'].default_value and mt.name in('lamp','core','rose','ember','lilac','teal','swirl') else (0,0,0,1)
        if kind=='orm':
            q=src('Roughness');col=q.node.inputs[0].links[0].from_socket if q else None;em.inputs['Color'].default_value=(1,.3,0,1)
        if mt.name=='lilac' and kind!='orm' and not HULL_:                 # the light crystal is not see-through: its burning heart shows as a rose middle
            g=N.nodes.new('ShaderNodeNewGeometry');z=N.nodes.new('ShaderNodeSeparateXYZ');N.links.new(g.outputs['Position'],z.inputs[0]);r=N.nodes.new('ShaderNodeValToRGB');r.color_ramp.interpolation='EASE';e=r.color_ramp.elements;e[0].position=.36;e[0].color=(0,0,0,1);e[1].position=.58;e[1].color=(.7,.7,.7,1);q=e.new(.82);q.color=(0,0,0,1)
            d=N.nodes.new('ShaderNodeMath');d.operation='DIVIDE';d.inputs[1].default_value=2;N.links.new(z.outputs[2],d.inputs[0]);N.links.new(d.outputs[0],r.inputs[0]);m=N.nodes.new('ShaderNodeMix');m.data_type='RGBA';N.links.new(r.outputs[0],m.inputs[0]);N.links.new(src('Emission Color'),m.inputs[6]);m.inputs[7].default_value=(.72,.03,.48,1);col=m.outputs[2]
        if HULL_ and mt.name=='lilac' and kind!='orm': em.inputs['Strength'].default_value=.5   # glass: some of what is behind it
        if col: N.links.new(col,em.inputs['Color'])
        N.links.new(em.outputs[0],out.inputs[0])
for kind in ('base','glow','orm','normal'):
    show(kind);tn.image=im[kind]
    for n in low:
        bpy.ops.object.select_all(action='DESELECT');H_=[high[n]] if not HULL_ else list(obs.values());l=obj[n];l.hide_render=False;[(setattr(h,'hide_render',False),h.select_set(True)) for h in H_];l.select_set(True);bpy.context.view_layer.objects.active=l
        bpy.ops.object.bake(type='NORMAL' if kind=='normal' else 'EMIT');[setattr(h,'hide_render',True) for h in H_];l.hide_render=True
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
    for i,(name,M) in enumerate(place[n]):
        o=obj[n] if i==0 else obj[n].copy()
        if i: S.collection.objects.link(o)
        o.matrix_world=M;o.hide_render=False;(setattr(obs[name],'name',name+'-full') if name in obs else None);o.name=name;o.select_set(not HULL_ and n in LINES)
whole={}
for n,ok in KEEP.items():
    me=obj[n].data;whole[n]=me;q=[tuple(f.vertices) for f in me.polygons if ok(np.array(f.center))];c=bpy.data.meshes.new(n+'-cut');c.from_pydata([tuple(v.co) for v in me.vertices],[],q)
    for o in list(S.objects):
        if o.data==me: o.data=c
if not HULL_: bpy.ops.export_scene.gltf(filepath=OUT.replace('.glb','-lines.glb'),export_format='GLB',use_selection=True,export_materials='NONE',export_texcoords=False)   # the parts whose edges glow in the highlights
for o in S.objects:
    if o.data.name.endswith('-cut'): o.data=whole[o.data.name[:-4]]
    o.select_set(o.data.name.endswith('-light') or o in obj.values())
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_tangents=False)
