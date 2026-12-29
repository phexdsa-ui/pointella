# Cuts the battle film from the shots film.mjs recorded: python3 tools/battle-film/cut.py <frames dir> <music> <logo.png> <out.mp4> [sheet]   (music: 110 bpm loop of 61.09 s, its loud part begins at 50.18 s)
import subprocess, sys, numpy as np
D, MUS, LOGO, OUT = sys.argv[1:5]; FPS, SR = 30, 48000; BAR = 240 / 110
# shot, first second in it, how long
CUT = [('mother', .1, 2*BAR), ('pass', .1, 2*BAR), ('darts', .9, BAR), ('line', .1, 2*BAR), ('beams', .1, BAR), ('doom', .35, 2*BAR), ('dome', .1, 2*BAR), ('huge', 0, 3*BAR), ('fall', .5, 3*BAR), ('king', 9.8-3*BAR, 3*BAR+1.55), ('after', .3, 5.4)]
LOGOT = 4.2; at = 0; seg = []
for n, a, d in CUT:
    f0, f1 = round(at*FPS), round((at+d)*FPS); seg.append((n, round(a*FPS), f0, f1-f0)); at += d
total = at + LOGOT; last = {n: len(__import__('glob').glob(f'{D}/{n}-*.jpg'))-1 for n, *_ in seg}; F = [f'{D}/{n}-{(i+k if i+c-1 <= last[n] else i+round(k*(last[n]-i)/(c-1))):04d}.jpg' for n, i, f, c in seg for k in range(c)]
import os
miss = [f for f in F if not os.path.exists(f)]; print('film %.2f s, frames %d, missing %d %s' % (total, len(F), len(miss), miss[:2])); print([(n, round(f/FPS, 2)) for n, i, f, c in seg])
if len(sys.argv) > 5:
    p = [F[f + c*k//4 + 2] for n, i, f, c in seg for k in range(4)]; subprocess.run(['montage', *p, '-tile', '8x', '-geometry', '240x135+1+1', sys.argv[5]], check=True); sys.exit()
def dec(f, *a): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, *a, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
N = int(total*SR); fx = np.zeros((N, 2), np.float32); n8 = int(.03*SR)
for j, (n, i, f, c) in enumerate(seg):
    s = np.fromfile(f'{D}/{n}.pcm', '<i2').reshape(-1, 2).astype(np.float32)/32768; a = i*SR//FPS; tail = 1.6 if n in ('king', 'after') else .35; L = c*SR//FPS; s = s[a:a+L+int(tail*SR)].copy(); s[:n8] *= np.linspace(0, 1, n8)[:, None]; k = len(s)-L
    if k > 0: s[L:] *= np.linspace(1, 0, k)[:, None]**1.5
    o = f*SR//FPS; s = s[:N-o]; fx[o:o+len(s)] += s
m = dec(MUS); st = int(18*BAR*SR); m = np.concatenate([m, m])[st:st+N].copy(); t = np.arange(N)/SR
m *= np.interp(t, [0, .8, total-3, total-.1], [0, 1, 1, 0])[:, None]
def rms(x): return float(np.sqrt((x**2).mean()))
loud = slice(int(5*BAR*SR), int(21*BAR*SR)); print('rms music %.3f fight %.3f' % (rms(m[loud]), rms(fx[loud]))); fx *= .8*rms(m[loud])/rms(fx[loud])
# the music steps back a little when the fight is loud
e = np.sqrt(np.convolve((fx**2).mean(1)[::480], np.ones(12)/12, 'same')); duck = 1/(1+1.6*np.interp(np.arange(N), np.arange(len(e))*480, e)); mix = m*.85*duck[:, None]+fx; mix *= .95/np.abs(mix).max() if np.abs(mix).max() > .95 else 1; mix.astype('<f4').tofile(D+'/mix.f32')
open(D+'/list.txt', 'w').write(''.join(f"file '{f}'\nduration {1/FPS:.6f}\n" for f in F))
v0 = seg[-1][2]/FPS+seg[-1][3]/FPS
fc = (f"[0:v]fps={FPS},format=yuv444p,fade=t=in:d=0.5,fade=t=out:st={v0-1.0}:d=1.0,tpad=stop_mode=add:stop_duration={LOGOT}:color=black[v];"
      f"[1:v]scale=1536:-1,format=rgba,fade=t=in:st=0:d=0.7:alpha=1,fade=t=out:st={LOGOT-.7}:d=0.7:alpha=1,setpts=PTS+{v0-.2}/TB[l];[v][l]overlay=(W-w)/2:(H-h)/2:eof_action=pass,format=yuv420p[o];"
      "[2:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,asetpts=N/SR/TB[a]")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-r', str(FPS), '-f', 'concat', '-safe', '0', '-i', D+'/list.txt', '-loop', '1', '-framerate', str(FPS), '-t', str(LOGOT), '-i', LOGO, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', D+'/mix.f32', '-filter_complex', fc, '-map', '[o]', '-map', '[a]', '-t', f'{total:.3f}', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', OUT], check=True)
