# Moves made from words with NVIDIA's Kimodo, to the common pose of our shared moves (docs/characters.md, "Moves made from words")
#   python3 tools/kimodo/to-moves.py <kimodo.cpp folder> <key>=<title>=<kmd-generate's output folder>[=round|=as[:group]|=dance] ...
#   =wave: =dance, and the raised arms and the body swing wide from side to side while the knees bounce (Kimodo holds raised arms nearly still)
#   =round: a walk straight on; the two steps in it that fit together best are cut out and go round for ever (Ivan's walk)
#   =as: left as Kimodo made it, head and hips too (someone who looks up); =dance: the same, and the stretch that fits together best goes round for ever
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
# Straight ahead: Kimodo runs with the body 20 to 28 degrees beside the way it goes. The whole body turns back into it, over the footprints it
# had: a foot that stands (its toe low and slow) keeps one spot and one direction from landing to lifting, and the legs bend to reach them.
# Turned hips are further from some footprints: there she runs up to LOWER metres lower, and a leg eases into its full length (from BENT of it on).
BENT,EASE,LOWER=0.965,0.03,0.035
def straight(W,P,r):
    n=len(r); up=np.broadcast_to([0,1.,0],(n,3)); near=lambda a: np.arctan2(np.sin(a),np.cos(a)); at=lambda v,q: rot(q,np.broadcast_to(v,(n,3)))
    v=np.stack([np.gradient(smooth(r[:,0],0.5)),np.gradient(smooth(r[:,2],0.5))],-1)*30; speed=np.hypot(*v.T); z=at([0,0,1.],W[:,0]); body=smooth(np.unwrap(np.arctan2(z[:,0],z[:,2])),0.5)
    c=smooth(smooth(np.clip((speed-0.4)/0.8,0,1),0.4)*near(body-np.arctan2(v[:,0],v[:,1])),0.4); old=P.copy(); W[:]=mul(np.repeat(spin(up,-c)[:,None],J,1),W)
    for j in range(1,J): P[:,j]=P[:,par[j]]+rot(W[:,par[j]],np.broadcast_to(off[j],(n,3)))
    plan=[]
    for s in('Left','Right'):
        hip,knee,foot,toe=[N[s+x] for x in('Leg','Shin','Foot','ToeBase')]; T=old[:,toe]; fast=np.hypot(np.gradient(T[:,0]),np.gradient(T[:,2]))*30; down=(fast<1)&(T[:,1]<np.percentile(T[:,1],3)+0.04)
        edge=np.flatnonzero(np.diff(np.r_[0,down.astype(int),0])); move=np.full((n,3),np.nan)
        for a,b in zip(edge[::2],edge[1::2]):
            if b-a<3: continue
            move[a:b,0]=np.median(T[a:b,0])-T[a:b,0] if b-a<30 else 0; move[a:b,1]=np.median(T[a:b,2])-T[a:b,2] if b-a<30 else 0; move[a:b,2]=c[a:b].mean()-c[a:b] # longer: standing about, still enough as it is
        ok=np.flatnonzero(~np.isnan(move[:,0])); move=np.stack([smooth(np.interp(np.arange(n),ok,move[ok,k]),0.07) for k in range(3)],-1)
        turn=spin(up,-move[:,2]); W[:,foot]=mul(turn,W[:,foot]); W[:,toe]=mul(turn,W[:,toe]); l1,l2=np.linalg.norm(off[knee]),np.linalg.norm(off[foot])
        ankle=T+np.stack([move[:,0],np.zeros(n),move[:,1]],-1)-at(off[toe],W[:,foot]); d=ankle-P[:,hip]; flat=np.hypot(d[:,0],d[:,2]); most=(l1+l2)*BENT
        plan.append((hip,knee,foot,toe,l1,l2,ankle)); need=np.maximum(0,-d[:,1]-np.sqrt(np.maximum(0,most**2-flat**2))); low=need if s=='Left' else np.maximum(low,need)
    k=4; low=np.minimum(LOWER,np.max([np.roll(np.pad(low,k,'edge'),i)[k:-k] for i in range(-k,k+1)],0)); low=smooth(low,0.25); P[:,:,1]-=low[:,None]; r[:,1]-=low
    for hip,knee,foot,toe,l1,l2,ankle in plan:
        A=P[:,hip]; d=ankle-A; far=np.linalg.norm(d,axis=-1); d/=far[:,None]; m=l1+l2; L=np.where(far<m*BENT,far,m*(BENT+EASE*(1-np.exp(-np.maximum(0,far/m-BENT)/EASE))))
        bow=P[:,knee]-A; bow-=(bow*d).sum(-1)[:,None]*d; bow/=np.linalg.norm(bow,axis=-1)[:,None]
        x=(l1*l1+L*L-l2*l2)/(2*L); K=A+d*x[:,None]+bow*np.sqrt(np.maximum(0,l1*l1-x*x))[:,None]; B=A+d*L[:,None]
        for j,a,b,was in((hip,A,K,P[:,knee]-P[:,hip]),(knee,K,B,P[:,foot]-P[:,knee])):
            W[:,j]=mul(np.stack([between(u/np.linalg.norm(u),w/np.linalg.norm(w)) for u,w in zip(was,b-a)]),W[:,j])
        P[:,knee]=K; P[:,foot]=B; P[:,toe]=B+at(off[toe],W[:,foot])
# A walk that goes round: turned so that it goes straight on, then the stretch whose end is most like its beginning, looking at where all
# joints are. Its last poses go over into those just before its first (BLEND of them), so nothing jumps where it starts again.
BLEND,STEPS,CALM=10,(28,62),25
def round_of(W,P,r):
    n=len(r); d=r[-CALM]-r[CALM]; way=-np.arctan2(d[0],d[2]); y=lambda k: np.broadcast_to([0,np.sin(way/2),0,np.cos(way/2)],k+(4,))
    W[:]=mul(y((n,J)),W); P[:]=rot(y((n,J)),P); r[:]=rot(y((n,)),r); F=P-r[:,None]*[1,0,1]; best=(9,)
    for T in range(*STEPS):
        for i in range(max(CALM,BLEND),n-T-CALM//2): e=np.sqrt(((F[i-2:i+3]-F[i+T-2:i+T+3])**2).sum(-1)).mean(); best=min(best,(e,i,T))
    e,i,T=best; print('round from',i,'for',T,'poses, ends',round(e*100,1),'cm from its beginning'); return i,T
# A dance that goes round: the stretch whose end is nearly like its beginning and in which most of the body moves; a longer one may fit a little worse
def dance_of(P,r):
    n=len(r); F=P-r[:,None]*[1,0,1]; V=np.gradient(F,axis=0)*4; live=np.concatenate([[0],np.cumsum(np.sqrt((np.gradient(P,axis=0)**2).sum(-1)).mean(1)*30)]); found=[]
    for T in range(105,n-BLEND-6):
        for i in range(BLEND+2,n-T-2): found.append((np.sqrt(((F[i]-F[i+T])**2).sum(-1)).mean()+np.sqrt(((V[i]-V[i+T])**2).sum(-1)).mean()*0.5-0.25*(live[i+T]-live[i])/T-T*0.0002,i,T,(live[i+T]-live[i])/T))
    e,i,T,l=min(found); print('dance from',i,'for',T,'poses, moving at',round(l,2),'m/s, ends',round((e+0.25*l+T*0.0002)*100,1),'cm from its beginning'); return i,T
# Raised arms swing: every bone turns about the way the body faces, further out more and a little later (degrees, seconds late). A swing takes
# about SWING seconds, whole ones in a round; the knees give BOUNCE degrees four times in it, and the hips go where the standing feet leave them.
SWING,BOUNCE=1.85,11
SWAY={'Spine1':(2,0),'Spine2':(5,0),'Chest':(8,.03),'Shoulder':(10,.05),'Arm':(24,.08),'ForeArm':(33,.14),'Hand':(38,.2),'Neck1':(5,.05),'Head':(6,.1),'Leg':(-4,0),'Shin':(-4,0)}
def wave(q,h):
    T=len(q)-1; t=np.arange(T+1)/T; k=max(1,round(T/30/SWING)); f=rot(q[:,0],np.broadcast_to([0,0,1.],(T+1,3))).mean(0); f[1]=0; f/=np.linalg.norm(f); side=np.cross([0,1.,0],f)
    l1,l2=[np.linalg.norm(off[N[x]]) for x in('LeftShin','LeftFoot')]; legs=lambda: np.mean([rot(q[:,M.index(s+'Leg')],np.broadcast_to([0,-l1,0],(T+1,3)))+rot(q[:,M.index(s+'Shin')],np.broadcast_to([0,-l2,0],(T+1,3))) for s in('Left','Right')],0); was=legs()
    knee=np.radians(BOUNCE)*(1-np.cos(2*np.pi*4*k*t))/2
    for i,n in enumerate(M):
        part=re.sub('^(Left|Right)','',n)
        if part not in SWAY: continue
        a,late=SWAY[part]; a=np.radians(a)*np.sin(2*np.pi*k*(t-late*30/T)); q[:,i]=mul(spin(np.broadcast_to(f,(T+1,3)),-a),q[:,i])
        if part in('Leg','Shin'): q[:,i]=mul(spin(np.broadcast_to(side,(T+1,3)),-knee if part=='Leg' else knee*l1/l2),q[:,i])
    d=was-legs(); h[:,:3]+=d/(l1+l2)
def bake(src,rounds=False,plain=False,dance=False,swing=False):
    r=np.fromfile(src+'/root_positions.f32','<f4').reshape(-1,3).astype(float); q=np.fromfile(src+'/local_rotations_xyzw.f32','<f4').reshape(len(r),J,4).astype(float)
    W=np.zeros_like(q); P=np.zeros((len(r),J,3))
    for j in range(J):
        if par[j]<0: W[:,j]=q[:,j]; P[:,j]=r; continue
        W[:,j]=mul(W[:,par[j]],q[:,j]); P[:,j]=P[:,par[j]]+rot(W[:,par[j]],np.broadcast_to(off[j],(len(r),3)))
    if not plain: straight(W,P,r)
    if rounds: i0,T=dance_of(P,r) if dance else round_of(W,P,r)
    Q=np.stack([mul(W[:,N[n]],np.broadcast_to(lead(n),(len(r),4))) for n in M],1)
    if not plain: ahead(Q,r)
    for i in range(1,len(Q)): s=(Q[i]*Q[i-1]).sum(-1)<0; Q[i][s]*=-1
    leg=np.linalg.norm(off[N['LeftShin']])+np.linalg.norm(off[N['LeftFoot']]); th=(P[:,N['LeftLeg']]+P[:,N['RightLeg']])/2; sole=min(P[:,N['LeftFoot'],1].min(),P[:,N['RightFoot'],1].min()); low=min(P[:,N['LeftToeBase'],1].min(),P[:,N['RightToeBase'],1].min())
    up=np.minimum(np.minimum(P[:,N['LeftFoot'],1],P[:,N['RightFoot'],1])-sole,np.minimum(P[:,N['LeftToeBase'],1],P[:,N['RightToeBase'],1])-low)
    H=np.stack([(th[:,0]-th[0,0]),th[:,1]-sole,th[:,2]-th[0,2],up],-1)/leg
    if rounds:
        q=Q[i0:i0+T+1].copy(); h=H[i0:i0+T+1].copy(); on=h[-1]-h[0]
        if dance: h[:,[0,2]]-=np.linspace(0,1,T+1)[:,None]*on[[0,2]]; on=on*0; H=H.copy(); H[:,[0,2]]-=H[i0,[0,2]]; h[:,[0,2]]-=h[0,[0,2]]
        for b in range(BLEND+1):
            k=1-b/BLEND; k=k*k*(3-2*k); a=Q[i0-b]; c=q[T-b]; g=np.where((a*c).sum(-1,keepdims=True)<0,-1,1); c=c*(1-k)+a*g*k; q[T-b]=c/np.linalg.norm(c,axis=-1,keepdims=True); h[T-b]=h[T-b]*(1-k)+(H[i0-b]+on*[1,0,1,0])*k
        if swing: wave(q,h)
        if not dance: h[:,0]-=np.linspace(0,on[0],T+1); h[:,[0,2]]-=h[0,[0,2]]; h[:,0]-=h[:,0].mean()
        return h.astype('<f4').tobytes()+np.round(q*32767).astype('<i2').tobytes(), T+1, float(h[-1,2])
    face=rot(W[:,0],np.broadcast_to([0,0,1.],(len(r),3))); turn=lambda i: np.arctan2(face[i,0],face[i,2])
    return H.astype('<f4').tobytes()+np.round(Q*32767).astype('<i2').tobytes(), len(r), float(np.arctan2(np.sin(turn(-1)-turn(0)),np.cos(turn(-1)-turn(0))))
moves=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/chars/moves/'); data=b''; index=[]
for a in sys.argv[2:]:
    key,title,src,*how=a.split('='); how,_,group=(how or [''])[0].partition(':'); swing=how=='wave'; dance=how=='dance' or swing; rounds=how=='round' or dance; plain=how=='as' or dance; group=group or ('dance' if dance else 'walk'); b,n,turn=bake(src,rounds,plain,dance,swing)
    index.append(f"  {key}: "+json.dumps({'title':title,'group':group,'n':n,'secs':round((n-1)/30,3),**({'loop':True,**({} if dance else {'stride':round(turn,4)})} if rounds else {'loop':False} if plain else {'loop':False,'path':True,'turn':round(turn,4)}),'at':len(data)})+','); data+=b
open(moves+'made.bin','wb').write(data)
open(moves+'made.js','w').write("// Moves made from words with NVIDIA's Kimodo by tools/kimodo/to-moves.py. Do not edit. Their poses are in made.bin, read by load-more.js.\n// path: it goes somewhere and turns; turn: how far (radians, to the left), so the next round goes on from there. stride: how far a round of a walk goes, in leg lengths.\nexport const MADE = {\n"+'\n'.join(index)+'\n};\n')
print(len(index),'moves',len(data),'bytes')
