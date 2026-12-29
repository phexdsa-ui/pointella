# Moves made from words with NVIDIA's Kimodo, to the common pose of our shared moves (docs/characters.md, "Moves made from words")
#   python3 tools/kimodo/to-moves.py <kimodo.cpp folder> <key>=<title>=<kmd-generate's output folder> ...
# Writes src/chars/moves/made.js (the list) and made.bin (the poses, in the form of more.bin). All moves in one call: what is not named is gone.
import sys,re,json,os
import numpy as np
t=open(sys.argv[1]+'/src/skeleton.hpp').read()
names=re.findall(r'"(\w+)"',re.search(r'soma30_names\{(.*?)\};',t,re.S).group(1)); par=[int(x) for x in re.search(r'soma30_parents\{(.*?)\};',t,re.S).group(1).split(',')]
off=np.array([[float(x.rstrip('F')) for x in m.split(',')] for m in re.findall(r'\{([-\d.eF+,\s]+?)\}',re.search(r'soma30_offsets\{\{(.*?)\}\};',t,re.S).group(1))]); J=len(names); assert len(off)==J==len(par)
def mul(a,b):
    ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def rot(a,v): u=a[...,:3]; w=a[...,3:]; c=2*np.cross(u,v); return v+w*c+np.cross(u,c)
R=np.zeros((J,3))
for j in range(1,J): R[j]=R[par[j]]+off[j]
N={n:i for i,n in enumerate(names)}
M=['Hips','Spine1','Spine2','Chest','Neck1','Head']+[s+x for s in('Left','Right') for x in('Shoulder','Arm','ForeArm','Hand')]+[s+x for s in('Left','Right') for x in('Leg','Shin','Foot','ToeBase')]
CH={'Arm':'ForeArm','ForeArm':'Hand','Leg':'Shin','Shin':'Foot'}
def between(a,b): c=np.cross(a,b); x=np.r_[c,1+a@b]; return x/np.linalg.norm(x)
def lead(n):
    m=re.match(r'(Left|Right)(\w+)',n)
    if m and m[2]=='Hand': return lead(m[1]+'ForeArm')
    if not m or m[2] not in CH: return np.array([0,0,0,1.])
    d=R[N[m[1]+CH[m[2]]]]-R[N[n]]; a=np.array([1. if m[1]=='Left' else -1,0,0]) if 'Arm' in m[2] else np.array([0,-1.,0]); return between(a,d/np.linalg.norm(d))
# Where the eyes go: Kimodo throws the head back in a run (29 degrees up) and lets it look past the way it goes. The head looks along
# the way, a little earlier than the body turns (SOON), level or a touch down, and keeps a part of its own small movements (KEEP);
# standing, and in a turn, it looks where the body faces. The neck takes half of the turn.
SOON,KEEP,DOWN=0.3,0.35,4
def smooth(x,secs):
    k=max(1,int(secs*30)); w=np.hanning(2*k+3)[1:-1]; return np.convolve(np.pad(x,(k,k),'edge'),w/w.sum(),'valid')
def spin(axis,a): return np.concatenate([axis*np.sin(a/2)[:,None],np.cos(a/2)[:,None]],-1)
def ahead(Q,r):
    n=len(Q); z=lambda q: rot(q,np.broadcast_to([0,0,1.],(n,3))); yaw=lambda d: np.unwrap(np.arctan2(d[:,0],d[:,2])); up=np.broadcast_to([0,1.,0],(n,3)); near=lambda a: np.arctan2(np.sin(a),np.cos(a))
    v=np.stack([np.gradient(smooth(r[:,0],0.5)),np.gradient(smooth(r[:,2],0.5))],-1)*30; speed=np.hypot(*v.T); body=smooth(yaw(z(Q[:,0])),0.5)
    go=body+smooth(np.clip((speed-0.4)/0.8,0,1),0.4)*near(np.arctan2(v[:,0],v[:,1])-body)*(1-smooth(np.clip(np.abs(np.gradient(body))*30/1.2,0,1),0.6)); go=smooth(go,0.3); go=go[np.minimum(n-1,np.arange(n)+int(SOON*30))]
    d=z(Q[:,5]); hy=yaw(d); own=near(hy-smooth(hy,0.5)); dy=near(go-hy)+KEEP*own
    pitch=lambda d: np.arctan2(d[:,1],np.hypot(d[:,0],d[:,2])); hp=pitch(d); want=KEEP*(hp-smooth(hp,0.5))-np.radians(DOWN)*np.clip(speed/3,0,1)
    Q[:,4]=mul(spin(up,dy/2),Q[:,4]); Q[:,5]=mul(spin(up,dy),Q[:,5]); d=z(Q[:,5]); side=np.cross(up,d); side/=np.linalg.norm(side,axis=-1,keepdims=True)
    Q[:,5]=mul(spin(side,hp-want),Q[:,5])
def bake(src):
    r=np.fromfile(src+'/root_positions.f32','<f4').reshape(-1,3).astype(float); q=np.fromfile(src+'/local_rotations_xyzw.f32','<f4').reshape(len(r),J,4).astype(float)
    W=np.zeros_like(q); P=np.zeros((len(r),J,3))
    for j in range(J):
        if par[j]<0: W[:,j]=q[:,j]; P[:,j]=r; continue
        W[:,j]=mul(W[:,par[j]],q[:,j]); P[:,j]=P[:,par[j]]+rot(W[:,par[j]],np.broadcast_to(off[j],(len(r),3)))
    Q=np.stack([mul(W[:,N[n]],np.broadcast_to(lead(n),(len(r),4))) for n in M],1)
    ahead(Q,r)
    for i in range(1,len(Q)): s=(Q[i]*Q[i-1]).sum(-1)<0; Q[i][s]*=-1
    leg=np.linalg.norm(off[N['LeftShin']])+np.linalg.norm(off[N['LeftFoot']]); th=(P[:,N['LeftLeg']]+P[:,N['RightLeg']])/2; sole=min(P[:,N['LeftFoot'],1].min(),P[:,N['RightFoot'],1].min()); low=min(P[:,N['LeftToeBase'],1].min(),P[:,N['RightToeBase'],1].min())
    up=np.minimum(np.minimum(P[:,N['LeftFoot'],1],P[:,N['RightFoot'],1])-sole,np.minimum(P[:,N['LeftToeBase'],1],P[:,N['RightToeBase'],1])-low)
    H=np.stack([(th[:,0]-th[0,0]),th[:,1]-sole,th[:,2]-th[0,2],up],-1)/leg
    face=rot(W[:,0],np.broadcast_to([0,0,1.],(len(r),3))); turn=lambda i: np.arctan2(face[i,0],face[i,2])
    return H.astype('<f4').tobytes()+np.round(Q*32767).astype('<i2').tobytes(), len(r), float(np.arctan2(np.sin(turn(-1)-turn(0)),np.cos(turn(-1)-turn(0))))
moves=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/chars/moves/'); data=b''; index=[]
for a in sys.argv[2:]:
    key,title,src=a.split('=',2); b,n,turn=bake(src)
    index.append(f"  {key}: "+json.dumps({'title':title,'group':'walk','n':n,'secs':round((n-1)/30,3),'loop':False,'path':True,'turn':round(turn,4),'at':len(data)})+','); data+=b
open(moves+'made.bin','wb').write(data)
open(moves+'made.js','w').write("// Moves made from words with NVIDIA's Kimodo by tools/kimodo/to-moves.py. Do not edit. Their poses are in made.bin, read by load-more.js.\n// path: it goes somewhere and turns; turn: how far (radians, to the left), so the next round goes on from there.\nexport const MADE = {\n"+'\n'.join(index)+'\n};\n')
print(len(index),'moves',len(data),'bytes')
