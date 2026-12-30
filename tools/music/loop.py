# Cuts a loop without a seam out of a longer take (docs/music.md): python3 tools/music/loop.py <in.mp3> <out, without .wav> <bpm>      needs librosa, soundfile
# It finds the two bar lines that sound most alike, a whole number of 4-bar groups apart,
# and crossfades the end into what came just before the start, so the repeat has no seam.
import sys,numpy as np,librosa,soundfile as sf,subprocess
src,out,bpm=sys.argv[1],sys.argv[2],float(sys.argv[3])
y,sr=librosa.load(src,sr=44100,mono=False); y=np.atleast_2d(y); m=y.mean(0)
hop=256; oe=librosa.onset.onset_strength(y=m,sr=sr,hop_length=hop); fps=sr/hop
# true tempo and beat phase (the model drifts a little from the asked one)
best=(-1,)
for b in np.arange(bpm*.985,bpm*1.015,.02):
    P=60/b*fps
    for ph in np.arange(0,P,1.0):
        s=oe[np.arange(ph,len(oe)-1,P).astype(int)].mean()
        if s>best[0]: best=(s,b,ph/fps)
_,b,ph=best; beat=60/b; bar=4*beat
C=librosa.feature.chroma_cqt(y=m,sr=sr,hop_length=1024); M=librosa.power_to_db(librosa.feature.melspectrogram(y=m,sr=sr,hop_length=1024,n_mels=40))
f=lambda t:int(t*sr/1024); D=m.size/sr
cands=[]
lv=lambda t0,t1:20*np.log10(np.sqrt((m[int(t0*sr):int(t1*sr)]**2).mean())+1e-9)
for i in range(int((D-ph)/beat)):
    a=ph+i*beat
    if a<bar*1.0 : continue
    for n in range(4*int(np.ceil(45/bar/4)),200,4):
        e=a+n*bar
        if e+bar>D-3: break
        w=f(2*bar) if e+2*bar<D-1 else f(bar); p=f(bar)
        A,E=f(a),f(e); c=np.mean(np.sum(C[:,A-p:A+w]*C[:,E-p:E+w],0)/(np.linalg.norm(C[:,A-p:A+w],axis=0)*np.linalg.norm(C[:,E-p:E+w],axis=0)+1e-6))
        d=np.mean(np.abs(M[:,A-p:A+w]-M[:,E-p:E+w])); v=abs(lv(e-2,e)-lv(a,a+2)); cands.append((c-d/20-v/25+.0006*n,a,n,c,d))
cands.sort(reverse=True); _,a,n,c,d=cands[0]
i0=round(a*sr); L=round(n*bar*sr)
# line the two spots up to the sample
k=int(.02*sr); w=int(.5*sr); ref=m[i0-w:i0+w]; sh=max(range(-k,k,2),key=lambda s:np.dot(ref,m[i0+L+s-w:i0+L+s+w])); L+=sh
x=y[:,i0:i0+L].copy(); F=int(min(beat,.6)*sr); t=np.linspace(0,np.pi/2,F)
r=np.corrcoef(y[0,i0-F:i0],y[0,i0+L-F:i0+L])[0,1]; g=(np.sin(t),np.cos(t)) if r<.5 else (np.sin(t)**2,np.cos(t)**2)
x[:,-F:]=x[:,-F:]*g[1]+y[:,i0-F:i0]*g[0]
sf.write(out+'.wav',x.T,sr,subtype='PCM_16')
s=x[:,-1]-x[:,0]; e=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9)
print(f'{_:.3f} {src.split("/")[-1]}: {b:.2f} bpm, start {a:.2f}s, {n} bars = {L/sr:.2f}s, alike {c:.3f}/{d:.1f}dB, jump {np.abs(s).max():.4f}, typical step {np.percentile(np.abs(np.diff(x[0])),99):.4f}, level end/start {e(x[:,-sr//2:]):.1f}/{e(x[:,:sr//2]):.1f} dB')
