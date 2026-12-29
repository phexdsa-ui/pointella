# How a loop sounds where it goes round (docs/music.md): python3 tools/music/seam.py <loop.wav> [...]      needs librosa
# Is the spectral jump at the repeat bigger than at the loop's own beats?
import sys,numpy as np,librosa
for p in sys.argv[1:]:
    y,sr=librosa.load(p,sr=44100); z=np.concatenate([y,y]); o=librosa.onset.onset_strength(y=z,sr=sr,hop_length=256)
    k=len(y)//256; s=o[k-6:k+7].max(); r=[o[i-6:i+7].max() for i in range(200,k-200,13)]
    lv=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9); w=2*sr; lv2=[lv(y[i:i+w]) for i in range(0,len(y)-w,w)]
    print(p.split('/')[-1],f'seam onset {s:.2f}, percentile in track {np.mean(np.array(r)<s)*100:.0f}%, 2 s before/after {lv(y[-w:]):.1f}/{lv(y[:w]):.1f} dB, track {min(lv2):.1f}..{max(lv2):.1f}')
