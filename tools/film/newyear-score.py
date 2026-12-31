# The sound of the New Year film, media/films/newyear.mp3 (docs/new-year-film.md): the party's music cut to the film's marks, fireworks, engines, a crowd.
#   PW_MODULES=<folder>/node_modules node tools/film/film.mjs info newyear cut.json
#   python3 tools/film/newyear-score.py cut.json <party music, 120 beats a minute> <out.mp3> [folder with the countdown's voices] [the logo film's sound]      needs numpy, scipy and ffmpeg
# The music (made with Sogni, docs/new-year-film.md) opens quietly, drops at 16 s, breaks at 48 s and drops again at 64 s: PIECES lays that over the film.
# Voices: 10.wav ... 1.wav, new-year.wav, each with several people in it. Without them the crowd only cheers. The lines of the shots (`lines`, from src/chars/voices/) are laid in too. It prints how loud each four seconds are.
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
if len(sys.argv) < 4: sys.exit('See the top of this file.')
CUT, MUSIC, OUT = sys.argv[1:4]; VOICES = sys.argv[4] if len(sys.argv) > 4 else None; LOGO_SOUND = sys.argv[5] if len(sys.argv) > 5 else None # of it only the end: the name lights up again
P = os.path.dirname(os.path.abspath(__file__)) + '/../../'; SR = 48000; d = json.load(open(CUT)); N = int((d['secs'] + .05) * SR); rng = np.random.default_rng(2027)
M = {}; at = 0
for s in d['shots']:
    if s.get('mark'): M[s['mark']] = s['from']
END = d['secs']; LOGO = d['shots'][-1]['from']
def load(f, ch=1):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-'], capture_output=True, check=True).stdout, np.float32); return x.reshape(-1, ch).astype(float) if ch > 1 else x.astype(float)
def band(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(order, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x
T = lambda s: np.arange(int(s * SR)) / SR
bed = np.zeros((N, 2)); fx = np.zeros((N, 2)); wet = np.zeros((N, 2))
def add(to, x, t, g=1., pan=0., send=.2):
    i = int(t * SR)
    if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.41
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)]; to[i:i + len(x)] += x * g; wet[i:i + len(x)] += x * g * send

# ---- the music: [film from, film to, music from]. Joins lie on a bar's first beat and cross in 30 ms
m = load(MUSIC, 2); m /= np.abs(m).max()
PIECES = [(M['drop'] - 16, M['drop'], 0), (M['drop'], M['count'], 16), (M['count'], M['midnight'], 64 - (M['midnight'] - M['count'])), (M['midnight'], M['play'], 64), (M['play'], LOGO, 80), (LOGO, LOGO + .5, 112)]
for a, b, s in PIECES:
    h = .015; x = m[int((s - h) * SR) if s else 0:int((s + b - a + h) * SR)].copy(); n = int(2 * h * SR); r = np.linspace(0, 1, n)[:, None] ** .5
    if s: x[:n] *= r
    x[-n:] *= r[::-1]; add(bed, x, a - (h if s else 0), 1.25, send=0)
i, j = int((M['drop'] - 16) * SR), int(M['drop'] * SR); u = np.linspace(0, 1, j - i)[:, None]; dull = band(bed[i:j], 60, 700); bed[i:j] = (dull * (1 - u ** 1.6) * 1.15 + bed[i:j] * u ** 1.6) * (.35 + .5 * u) # heard from far: the party is behind the hill
i, j = int(M['count'] * SR), int(M['midnight'] * SR); u = np.linspace(0, 1, j - i)[:, None]; bed[i:j] = (bed[i:j] * (1 - .4 * u) + band(bed[i:j], 900) * .4 * u) * .72 # it thins out towards midnight
i = int((LOGO + .42) * SR); bed[i:] = 0

# ---- made here
def boom(p=1., s=2.8):
    t = T(s); f = 36 + 60 * np.exp(-t * 14); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4); c = band(rng.standard_normal(len(t)), 80, 1400) * np.exp(-t * 9); return np.tanh((x * 1.2 + c * 1.6) * p)
def crackle(s=1.3, n=70):
    x = np.zeros(int(s * SR)); 
    for _ in range(n): k = int(rng.beta(1.6, 2.4) * (len(x) - 700)); q = rng.standard_normal(500) * np.exp(-np.arange(500) / 60); x[k:k + 500] += q * rng.uniform(.2, 1)
    return band(x, 1800)
def whistle(s=1.1):
    t = T(s); f = 900 + 1500 * (t / s) ** .7; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .3 + band(rng.standard_normal(len(t)), 2500, 7000) * .25) * np.sin(np.pi * np.clip(t / s, 0, 1)) ** .7 * (1 - .3 * t / s)
def crowd(s, wild=1., people=70):   # many voices on "aah" and "ooh", each on its own pitch, and hands
    out = np.zeros((int(s * SR), 2)); t = T(s)
    for k in range(people):
        f0 = rng.choice([rng.uniform(130, 230), rng.uniform(240, 430)]) * (1 + .12 * wild * rng.random()); a = rng.uniform(0, max(.05, s * .45)); l = rng.uniform(.6, 1.9); e = np.clip((t - a) / .08, 0, 1) * np.clip((a + l - t) / .35, 0, 1)
        if e.max() <= 0: continue
        gl = f0 * (1 + .18 * np.sin(np.pi * np.clip((t - a) / l, 0, 1)) + .008 * np.sin(2 * np.pi * 5.5 * t + k)); ph = np.cumsum(gl) / SR; x = (2 * (ph % 1) - 1) * e
        F = [(730, 90), (1150, 110), (2500, 160)] if rng.random() < .7 else [(400, 80), (850, 100), (2300, 160)]; y = sum(sosfilt(butter(1, [f - w, f + w], 'band', fs=SR, output='sos'), x) * g for (f, w), g in zip(F, (1, .7, .4))); p = rng.uniform(0, 1); out[:, 0] += y * p; out[:, 1] += y * (1 - p)
    h = band(rng.standard_normal((len(t), 2)), 900, 5000) * .05 * (np.interp(t, [0, .3, s * .6, s], [0, 1, .8, 0]) * (1 + .5 * np.repeat(rng.random(len(t) // 1200 + 1), 1200)[:len(t)]))[:, None]
    out = out / (np.abs(out).max() + 1e-9) * .8 + h; return out * np.interp(t, [0, .15, s * .7, s], [0, 1, .8, 0])[:, None]

# ---- space, the landing, the ramp
t = T(M['drop']); rumble = band(rng.standard_normal(len(t)), 28, 140); rumble /= np.abs(rumble).max(); land = d['shots'][1]['from'] + 3.1
add(fx, rumble * np.interp(t, [0, 2, 6.5, 7.2, land - .4, land, land + .8, M['drop']], [0, .07, .10, .26, .42, .48, .04, .02]), 0, .9)
hum = sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate((55, 82.5, 110.3, 165))) / 4; add(fx, hum * np.interp(t, [0, 3, 7, M['drop']], [0, .08, .05, 0]), 0, 1, send=.5)
add(fx, boom(1.1), land, .34); hiss = lambda s: band(rng.standard_normal(int(s * SR)), 1800, 9000) * np.interp(T(s), [0, .06, s], [0, 1, 0]) ** 1.5; ramp = d['shots'][2]['from']; add(fx, hiss(1.8), ramp + .15, .16, -.3); add(fx, hiss(1.4), land + .1, .14, .3); add(fx, boom(.6, 1.), ramp + 1.85, .4)
whale = lambda f, s: np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.sin(np.pi * T(s) / s) ** 2 + .01 * np.sin(2 * np.pi * 4 * T(s)))) / SR) * np.sin(np.pi * T(s) / s) ** .8
w = next(s['from'] for s in d['shots'] if s.get('id') == 'whales')
for a, f, s, g in ((1.0, 190, 2.6, .20), (3.4, 310, 1.6, .10), (w + .3, 170, 2.4, .26), (w + 2.1, 290, 1.5, .14), (M['away'] + 6.4, 180, 2.8, .16)): x = whale(f, s); add(fx, x + .3 * band(np.tanh(3 * x), 300, 2000), a, g, rng.uniform(-.5, .5), send=1.2)
# ---- fireworks: far ones come softer and duller
for b in d['booms']:
    g = b['power'] * (.30 if b['t'] < M['midnight'] else .34 if b['t'] < M['play'] else .2); pan = max(-.8, min(.8, b['x'] / 420)); x = boom(.6 + .5 * rng.random(), 2.); add(fx, x, b['t'] + .06, g, pan, send=.5)
    if b['kind'] in ('crackle', 'willow') or rng.random() < .3: add(fx, crackle(), b['t'] + .7, .30 * b['power'], pan, send=.35)
    if b['rise'] and rng.random() < .4: add(fx, whistle(), b['t'] - 1.15, .05, pan, send=.4)
add(fx, boom(1.5, 3.5), M['midnight'], .8, send=.6); add(fx, boom(1.2, 3.), LOGO, .6, send=.8)
# ---- the crowd: a murmur all through, a cheer at each of the film's turns
q = T(LOGO - M['drop']); mur = np.concatenate([crowd(6., .2, 40) for _ in range(int((LOGO - M['drop']) / 5) + 2)])[:len(q)]; add(fx, mur * .5, M['drop'], .10)
for a, s, g in ((M['drop'] + .1, 3.5, .30), (M['midnight'] + .1, 5.5, .62), (M['midnight'] + 4.5, 5, .36), (M['solo'] + .3, 4, .42), (M['all'], 4, .32), (M['wink'] + .8, 3.4, .34), (M['away'] + .5, 4, .3), (LOGO, 3.2, .4)): add(fx, crowd(s, 1.), a, g, send=.35)
for k in (6, 7.5, 9, 10): add(fx, boom(.8, 1.6), M['play'] + k + 1.2, .3, send=.5); add(fx, crowd(1.6, 1., 40), M['play'] + k + .05, .3)
# ---- ten to go
for n in range(10):
    x = T(.5); add(fx, np.tanh(np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 30)) / SR) * np.exp(-x * 7) * 2), M['count'] + n, .42 + .03 * n, send=.3)
    f = VOICES and os.path.join(VOICES, f'{10 - n}.wav')
    if f and os.path.exists(f): v = load(f, 2); add(fx, v / np.abs(v).max(), M['count'] + n - .03, .62 + .02 * n, send=.3)
rise = T(4.); u = rise / 4; add(fx, band(rng.standard_normal(len(rise)), 600, 9000) * u ** 2.5 * .3 + np.sin(2 * np.pi * np.cumsum(160 * 2 ** (u * 2)) / SR) * u ** 2 * .12, M['midnight'] - 4, .8)
f = VOICES and os.path.join(VOICES, 'new-year.wav')
if f and os.path.exists(f): v = load(f, 2); add(fx, v / np.abs(v).max(), M['midnight'] + .1, .9, send=.4)

# ---- what is said (Future asks Ivan): in the middle, dry and close, the music steps back meanwhile
said = [(s['from'] + l[0], d['voices'][l[2]]) for s in d['shots'] for l in s.get('lines') or []]
for a, (l, url, _) in said: v = load(P + url); add(fx, band(v / np.abs(v).max(), 90), a, 1.05, send=.12)

if LOGO_SOUND: v = load(LOGO_SOUND, 2)[int(3.95 * SR):]; v *= np.minimum(1, np.arange(len(v)) / (.12 * SR))[:, None]; add(fx, v, LOGO + 3.35, .76, send=0) # the film starts the logo at its 0.6th second

# ---- a wide place: a tail of two seconds; the music ducks a little under the big moments
ir = np.stack([rng.standard_normal(int(2.2 * SR)) * np.exp(-T(2.2) * 3.2) for _ in range(2)], 1); ir = band(ir, 180, 5200); ir /= np.sqrt((ir ** 2).sum(0)); tail = np.stack([fftconvolve(wet[:, k], ir[:, k])[:N] for k in range(2)], 1)
duck = np.ones(N)
for a, l, g in ((M['midnight'], 1.2, .25),): i = int(a * SR); k = int(l * SR); duck[i:i + k] *= 1 - g * np.linspace(1, 0, k)
for a, (l, *_) in said: duck *= 1 - .55 * np.interp(np.arange(N) / SR, [a - .15, a, a + l, a + l + .3], [0, 1, 1, 0])
mix = bed * duck[:, None] + fx + tail * .55; mix *= np.interp(np.arange(N) / SR, [0, .5, END - 1.2, END], [0, 1, 1, 0])[:, None]
env = np.sqrt(sosfilt(butter(1, 6, 'low', fs=SR, output='sos'), (mix ** 2).mean(1)).clip(1e-9)); gain = np.minimum(1, (.26 / env)) ** .5; mix *= gain[:, None]; mix = np.tanh(mix / np.percentile(np.abs(mix), 99.9) * 1.05) * .92
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', '-write_xing', '0', OUT], input=mix.astype(np.float32).tobytes(), check=True)
for a in range(0, int(END), 4): x = mix[a * SR:(a + 4) * SR]; print(f'{a:4d} s  {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6):6.1f} dB')
