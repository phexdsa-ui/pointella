# Synth sounds for the 3D fights: oscillators at 4x rate, a real resonant filter, a room. Every sound in three styles:
#   a  synthwave: fat detuned saws, filter sweeps, echo      b  heavy: chirped blasters, low hits, a big room      c  clean: phasers, FM, glassy
# run: python make.py <out dir>   writes <kind>-<style>[-n].wav (48 kHz stereo) and prints how long and how bright each is
import sys, numpy as np, scipy.signal as ss
from numba import njit
from scipy.io import wavfile
SR = 48000; OS = 4; R = SR * OS; rng = np.random.default_rng(7)
def T(s): return np.arange(int(s * R)) / R
def ex(t, a, b, s): return b + (a - b) * np.exp(-t / s)                      # from a to b, s: how fast
def ph(f): return np.cumsum(f) / R
def saw(f, p=0.0): return 2 * ((ph(f) + p) % 1) - 1
def sqr(f, w=0.5, p=0.0): return np.where((ph(f) + p) % 1 < w, 1.0, -1.0)
def sine(f, p=0.0): return np.sin(2 * np.pi * (ph(f) + p))
def tri(f): return 2 * np.abs(saw(f)) - 1
def fat(f, n=5, d=0.008): return sum(saw(f * (1 + d * (i - (n - 1) / 2) / n * 2), rng.random()) for i in range(n)) / n ** 0.6
def noise(n): return rng.standard_normal(n) * 0.4
@njit(cache=True)
def svf(x, fc, q, kind, rate):   # Zavalishin's state variable filter; kind 0 low, 1 band, 2 high
    a = b = 0.0; y = np.empty(len(x)); k = 1.0 / q
    for i in range(len(x)):
        g = np.tan(np.pi * min(fc[i], rate * 0.45) / rate); h = 1.0 / (1.0 + g * (g + k)); v3 = x[i] - b; v1 = h * (a + g * v3); v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b
        y[i] = v2 if kind == 0 else (v1 if kind == 1 else x[i] - k * v1 - v2)
    return y
def flt(x, fc, q=0.8, kind='low'): return svf(np.asarray(x, float), np.broadcast_to(np.asarray(fc, float), x.shape).copy(), q, dict(low=0, band=1, high=2)[kind], float(R))
def env(t, a, d, hold=0.0, end=None):
    e = np.where(t < a, t / max(a, 1e-6), np.exp(-np.maximum(0, t - a - hold) / d)); return e * np.clip((t[-1] - t) / (end or 0.02), 0, 1)
def drive(x, g): return np.tanh(x * g) / np.tanh(g)
def chirp(s, lo, hi, d, up=1):   # a blow on a long steel spring: the high notes arrive first, the low ones later. The film blaster
    t = T(s); n = len(t); f = lo + (hi - lo) / (1 + t / d) ** 2.2; return sine(f) * env(t, 0.0008, s * 0.28) + 0.35 * sine(f * 1.51) * env(t, 0.0008, s * 0.12)
def crack(s, rate, d, lo=300, hi=6000):   # sparks
    t = T(s); n = len(t); x = np.zeros(n); k = rng.random(n) < rate * np.exp(-t / d) / R; x[k] = rng.standard_normal(k.sum()) * 3; return flt(flt(x, hi, 0.7), lo, 0.7, 'high') * 6
_rooms = {}
def room(secs, bright, seed=3):
    key = (secs, bright)
    if key not in _rooms:
        r = np.random.default_rng(seed); n = int(secs * SR); t = np.arange(n) / SR; w = r.standard_normal((2, n)) * np.exp(-t * 6.0 / secs); b, a = ss.butter(1, [160 / (SR / 2), bright / (SR / 2)], 'band'); w = ss.lfilter(b, a, w, axis=1); w[:, :int(0.012 * SR)] *= 0.2; _rooms[key] = w / np.sqrt((w ** 2).sum(axis=1, keepdims=True))
    return _rooms[key]
def pad(x, s): return np.concatenate([x, np.zeros(int(s * R))])
def add(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def at(x, s): return np.concatenate([np.zeros(int(s * R)), x])
def out(x, wet=0.25, secs=1.2, bright=5000, echo=0.0, et=0.13, wide=0.0, peak=0.8, cut=24):
    x = ss.resample_poly(x, 1, OS); x = ss.lfilter(*ss.butter(2, cut / (SR / 2), 'high'), x); n = len(x) + int((secs + (et * 5 if echo else 0)) * SR); d = np.zeros((2, n)); d[:, :len(x)] = x
    if wide: k = int(wide * SR); d[1, k:len(x) + k] = x; d[1, :k] = 0; d[1] *= 0.92
    if echo:
        for i in range(1, 5): k = int(i * et * SR); d[i % 2, k:k + len(x)] += x * echo ** i; d[1 - i % 2, k:k + len(x)] += x * echo ** i * 0.35
    w = np.stack([ss.fftconvolve(d[i], room(secs, bright)[i])[:n] for i in (0, 1)]); y = d + w * wet * 1.0
    y = small(y); m = np.abs(y).max(); y = y / m * peak; e = np.abs(y).max(axis=0); last = np.where(e > 0.003)[0][-1] + 1; y = y[:, :last]; k = min(2400, last); y[:, -k:] *= np.linspace(1, 0, k); return y
def small(y, least=0.5):   # a phone's speaker plays next to nothing below 300 Hz: enough of the sound has to lie above
    h = ss.sosfilt(ss.butter(2, 300 / (SR / 2), 'high', output='sos'), y, axis=1); rms = lambda q: np.sqrt((q ** 2).mean())
    for _ in range(12):
        if rms(h) / rms(y) >= least: break
        y = y + 0.5 * h; h = ss.sosfilt(ss.butter(2, 300 / (SR / 2), 'high', output='sos'), y, axis=1)
    return np.tanh(y / np.abs(y).max() * 1.6)
S = {}
def snd(name):
    def deco(f): S[name] = f; return f
    return deco

# ---- laser: a Dart's shot, heard all the time: short, never sharp ----
def la(v): t = T(0.24); f = ex(t, 1500 * v, 170, 0.045); x = fat(f, 3, 0.012) * 0.6 + sqr(f / 2, 0.35) * 0.3; return out(drive(flt(x, ex(t, 5200, 400, 0.06), 2.2), 1.6) * env(t, 0.002, 0.07), 0.22, 0.7, 4200, 0.32, 0.11)
def lb(v): t = T(0.34); x = chirp(0.34, 140 * v, 5200 * v, 0.012); b = sine(ex(t, 190, 55, 0.03)) * env(t, 0.001, 0.05); return out(drive(add(x * 0.8, b * 0.8, flt(noise(len(t)), 2600, 1, 'band') * env(t, 0.0005, 0.012)), 1.8), 0.4, 1.1, 3800)
def lc(v): t = T(0.3); m = 1 + 0.16 * np.sin(2 * np.pi * 46 * t); f = ex(t, 1180 * v, 620 * v, 0.16) * m; return out((sine(f + 0) * 0.7 + sine(f * 2.01) * 0.22) * env(t, 0.008, 0.09, 0.05), 0.3, 0.9, 5000, 0.25, 0.09, 0.004)
for i, v in enumerate((1, 0.84, 1.17)):
    S[f'laser-a-{i+1}'] = (lambda v=v: la(v)); S[f'laser-b-{i+1}'] = (lambda v=v: lb(v)); S[f'laser-c-{i+1}'] = (lambda v=v: lc(v))
# ---- cannon: a flagship's guns and heavy bolts ----
@snd('cannon-a')
def _(): t = T(0.7); f = ex(t, 620, 60, 0.07); x = fat(f, 7, 0.014); return out(drive(flt(x, ex(t, 4200, 180, 0.12), 3), 2.2) * env(t, 0.002, 0.2) + 0.7 * sine(ex(t, 130, 42, 0.06)) * env(t, 0.001, 0.22), 0.35, 1.4, 3500, 0.35, 0.16)
@snd('cannon-b')
def _(): t = T(0.9); x = chirp(0.8, 60, 3600, 0.03); return out(drive(add(x, sine(ex(t, 160, 36, 0.05)) * env(t, 0.001, 0.26) * 1.3, flt(noise(len(t)), ex(t, 3000, 120, 0.08), 0.8) * env(t, 0.001, 0.12)), 2.2), 0.55, 1.9, 2800)
@snd('cannon-c')
def _(): t = T(0.7); f = ex(t, 460, 150, 0.2) * (1 + 0.1 * np.sin(2 * np.pi * 31 * t)); x = sine(f + 0) + 0.5 * np.sin(2 * np.pi * ph(f * 2) + 2.2 * np.exp(-t / 0.15) * np.sin(2 * np.pi * ph(f * 3.01))); return out(x * env(t, 0.006, 0.2, 0.05), 0.4, 1.4, 4500, 0.3, 0.14, 0.005)
# ---- charge: a Lance winds up; it ends where the beam begins ----
def rise(t, a, b, p=2.0): return a * (b / a) ** ((t / t[-1]) ** p)
@snd('charge-a')
def _(): t = T(1.25); u = t / t[-1]; f = rise(t, 110, 440, 1.6); x = fat(f, 5, 0.012) + 0.4 * fat(f * 2, 3, 0.01); g = 0.6 + 0.4 * sqr(rise(t, 7, 28)); g = ss.lfilter([0.004], [1, -0.996], g); return out(drive(flt(x, rise(t, 260, 6500, 1.5), 3.2), 1.5) * u ** 1.4 * g * np.clip((1 - u) / 0.02, 0, 1), 0.3, 0.9, 5000, 0, wide=0.007)
@snd('charge-b')
def _(): t = T(1.25); u = t / t[-1]; x = saw(rise(t, 46, 92)) * 0.6 + saw(rise(t, 46.7, 93)) * 0.6; n = flt(noise(len(t)), rise(t, 200, 5200, 2.2), 6, 'band') * 1.6; w = sine(rise(t, 180, 1500, 2.6)) * 0.35 * u; return out((drive(flt(x, rise(t, 120, 1800, 2), 2), 2) + n + w) * u ** 1.8 * np.clip((1 - u) / 0.015, 0, 1), 0.45, 1.4, 3600)
@snd('charge-c')
def _(): t = T(1.25); u = t / t[-1]; f = rise(t, 330, 1320, 1.3); x = sum(sine(f * m) * a for m, a in ((1, 0.6), (1.5, 0.3), (2.005, 0.25), (3.01, 0.1))); return out(x * (0.65 + 0.35 * np.sin(2 * np.pi * ph(rise(t, 9, 36)))) * u ** 1.2 * np.clip((1 - u) / 0.02, 0, 1), 0.4, 1.2, 7000, 0, wide=0.009)
# ---- beam: it burns for about a second ----
@snd('beam-a')
def _(): t = T(1.15); f = 110 * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t)); x = fat(f, 7, 0.016) + 0.5 * fat(f * 2, 5, 0.012) + 0.35 * fat(f * 3, 3, 0.01); return out(drive(flt(x, 500 + 3400 * np.exp(-t / 0.28) + 260 * np.sin(2 * np.pi * 11 * t), 2.6), 1.8) * env(t, 0.004, 0.16, 0.62), 0.3, 1.2, 4500, 0, wide=0.009)
@snd('beam-b')
def _(): t = T(1.3); g = 1 + 0.35 * saw(np.full(len(t), 57.0)); x = fat(np.full(len(t), 55.0), 5, 0.02) * g + flt(noise(len(t)), 1500 + 500 * np.sin(2 * np.pi * 3 * t), 2, 'band') * 0.9; k = chirp(0.5, 90, 5200, 0.02); return out(drive(add(flt(x, ex(t, 3800, 900, 0.2), 1.4) * env(t, 0.003, 0.2, 0.6), k * 0.9, sine(ex(t, 150, 40, 0.05)) * env(t, 0.001, 0.25)), 1.9), 0.45, 1.7, 3200)
@snd('beam-c')
def _(): t = T(1.15); m = np.sin(2 * np.pi * 17 * t); f = 740 * (1 + 0.012 * m); x = sine(f) * 0.5 + sine(f * 1.4983) * 0.35 + sine(f * 0.5) * 0.4 + 0.25 * np.sin(2 * np.pi * ph(f * 2) + 1.4 * m); return out(x * env(t, 0.015, 0.12, 0.7) * (0.85 + 0.15 * m), 0.35, 1.1, 6000, 0, wide=0.011)
# ---- pierce: a Piercer's rail shot, right through ----
@snd('pierce-a')
def _(): t = T(0.55); f = ex(t, 3200, 90, 0.05); x = fat(f, 5, 0.02); return out(drive(flt(x, ex(t, 9000, 300, 0.09), 2.5), 1.7) * env(t, 0.001, 0.13) + 0.6 * sine(ex(t, 110, 45, 0.05)) * env(t, 0.001, 0.2), 0.35, 1.3, 5000, 0.42, 0.12)
@snd('pierce-b')
def _(): x = add(chirp(0.9, 70, 9000, 0.02) * 1.1, at(chirp(0.7, 60, 5000, 0.025) * 0.5, 0.03)); t = T(0.6); return out(drive(add(x, sine(ex(t, 200, 34, 0.04)) * env(t, 0.0005, 0.22) * 1.2, flt(noise(len(t)), 4000, 0.7) * env(t, 0.0003, 0.012) * 2), 2.4), 0.6, 2.2, 3600)
@snd('pierce-c')
def _(): t = T(0.6); f = ex(t, 2600, 880, 0.03); x = np.sin(2 * np.pi * ph(f) + 5 * np.exp(-t / 0.05) * np.sin(2 * np.pi * ph(f * 1.41))); return out(x * env(t, 0.001, 0.14), 0.5, 1.6, 7000, 0.4, 0.1, 0.004)
# ---- zap: a Burster's lightning jumps on ----
def arc(s, f, d): t = T(s); n = len(t); g = (ss.lfilter([0.02], [1, -0.98], (rng.random(n // 900 + 1) > 0.42).repeat(900)[:n].astype(float))); return t, saw(np.full(n, f) * (1 + 0.5 * ss.lfilter([0.002], [1, -0.998], rng.standard_normal(n) * 6))) * g * env(t, 0.001, d)
@snd('zap-a')
def _(): t, x = arc(0.5, 220, 0.16); y = sqr(ex(t, 1400, 120, 0.08) * (1 + 0.4 * sqr(np.full(len(t), 38.0))), 0.4) * env(t, 0.001, 0.1); return out(drive(flt(x + 0.6 * y, ex(t, 7000, 900, 0.15), 1.8), 2), 0.3, 1, 5500, 0.35, 0.09)
@snd('zap-b')
def _(): t, x = arc(0.7, 90, 0.2); return out(drive(add(flt(x, 2600, 1.2) * 1.2, crack(0.7, 900, 0.16) * 0.8, chirp(0.3, 200, 7000, 0.008) * 0.6, sine(ex(t, 170, 45, 0.04)) * env(t, 0.001, 0.15)), 2), 0.5, 1.6, 4200)
@snd('zap-c')
def _(): t = T(0.5); f = 1500 * 2 ** (np.floor(t * 34) % 5 / 5 * 1.4 - t * 2.4); return out(np.sin(2 * np.pi * ph(f) + 2.5 * np.sin(2 * np.pi * ph(f * 0.503))) * env(t, 0.002, 0.13), 0.35, 1.1, 7000, 0.4, 0.075, 0.005)
# ---- jam: a Jammer's wave ----
@snd('jam-a')
def _(): t = T(0.95); f = 220 * (1 + 0.45 * np.sin(2 * np.pi * ph(ex(t, 13, 4, 0.5)))); return out(flt(fat(f, 5, 0.02), 900 + 700 * np.sin(2 * np.pi * 7 * t), 4) * env(t, 0.03, 0.25, 0.3), 0.35, 1.2, 4000, 0.3, 0.17)
@snd('jam-b')
def _(): t = T(1.1); f = ex(t, 130, 52, 0.4); x = fat(f, 5, 0.03) * (0.5 + 0.5 * np.sin(2 * np.pi * 15 * t)); return out(drive(flt(x, 1100, 2), 2) * env(t, 0.02, 0.3, 0.3) + flt(noise(len(t)), 1800, 9, 'band') * env(t, 0.1, 0.3) * 0.5, 0.5, 1.8, 3000)
@snd('jam-c')
def _(): t = T(0.9); f = 520 + 260 * np.sin(2 * np.pi * 9 * t); return out(sine(f) * 0.6 * env(t, 0.03, 0.22, 0.3) + sine(f * 1.26) * 0.35 * env(t, 0.03, 0.22, 0.3), 0.45, 1.5, 6000, 0.3, 0.15, 0.008)
# ---- hit: a shot on a shield ----
@snd('hit-a')
def _(): t = T(0.4); return out(flt(fat(ex(t, 520, 330, 0.03), 3, 0.02), ex(t, 4500, 500, 0.06), 4) * env(t, 0.001, 0.09), 0.4, 1, 5000, 0.3, 0.1)
@snd('hit-b')
def _(): t = T(0.5); x = sum(sine(np.full(len(t), f)) * env(t, 0.001, d) * a for f, d, a in ((174, .14, .8), (311, .1, .5), (467, .07, .35), (811, .04, .2))); return out(x + flt(noise(len(t)), 1800, 1, 'band') * env(t, 0.0005, 0.02), 0.55, 1.5, 3200)
@snd('hit-c')
def _(): t = T(0.6); return out(np.sin(2 * np.pi * 988 * t + 3 * np.exp(-t / 0.06) * np.sin(2 * np.pi * 988 * 1.4 * t)) * env(t, 0.001, 0.13), 0.5, 1.4, 7000, 0.25, 0.12, 0.004)
# ---- boom: a ship is lost ----
def ba(v): t = T(0.9); n = flt(noise(len(t)), ex(t, 3200 * v, 160, 0.1), 1.4) * env(t, 0.001, 0.2) * 1.6; s = sine(ex(t, 210 * v, 42, 0.07)) * env(t, 0.001, 0.25); d = flt(fat(ex(t, 330 * v, 50, 0.12), 5, 0.03), ex(t, 2200, 160, 0.12), 2) * env(t, 0.002, 0.2) * 0.6; return out(drive(n + s + d, 2), 0.35, 1.3, 3200)
def bb(v): t = T(1.3); n = flt(noise(len(t)), ex(t, 2400 * v, 90, 0.16), 0.8) * env(t, 0.001, 0.3) * 2.2; s = sine(ex(t, 150 * v, 31, 0.08)) * env(t, 0.001, 0.38) * 1.3; return out(drive(add(n, s, crack(1.1, 260, 0.35, 200, 3500) * 0.5), 2.6), 0.6, 2.2, 2300)
def bc(v): t = T(0.9); n = flt(noise(len(t)), ex(t, 1600 * v, 130, 0.14), 2.5) * env(t, 0.004, 0.22) * 1.8; s = sine(ex(t, 130 * v, 48, 0.1)) * env(t, 0.004, 0.26); return out(n + s, 0.5, 1.6, 3000, wide=0.006)
for i, v in enumerate((1, 0.78, 1.25)):
    S[f'boom-a-{i+1}'] = (lambda v=v: ba(v)); S[f'boom-b-{i+1}'] = (lambda v=v: bb(v)); S[f'boom-c-{i+1}'] = (lambda v=v: bc(v))
# ---- big: a flagship breaks up ----
@snd('big-a')
def _(): t = T(3.2); n = flt(noise(len(t)), ex(t, 5200, 90, 0.35), 1.2) * env(t, 0.001, 0.75) * 1.8; s = sine(ex(t, 160, 28, 0.25)) * env(t, 0.002, 0.95) * 1.2; d = flt(fat(ex(t, 440, 32, 0.4), 7, 0.03), ex(t, 5000, 110, 0.45), 3) * env(t, 0.002, 0.8) * 0.9; return out(drive(n + s + d, 2.2), 0.45, 2.6, 3200, 0.3, 0.21)
@snd('big-b')
def _(): t = T(3.6); pre = flt(noise(int(0.28 * R)), np.linspace(300, 5000, int(0.28 * R)), 1.5, 'band') * np.linspace(0, 1, int(0.28 * R)) ** 3 * 1.5; n = flt(noise(len(t)), ex(t, 4200, 60, 0.4), 0.8) * env(t, 0.001, 0.8) * 2.4; s = sine(ex(t, 120, 24, 0.3)) * env(t, 0.001, 1.1) * 1.6; two = flt(noise(len(t)), ex(t, 1800, 70, 0.3), 0.8) * env(t, 0.001, 0.5) * 1.6; return out(drive(add(pre, at(n, 0.28), at(s, 0.28), at(two, 0.62), at(crack(2.4, 420, 0.8, 200, 4200) * 0.6, 0.3)), 3), 0.7, 3.4, 2200)
@snd('big-c')
def _(): t = T(2.8); n = flt(noise(len(t)), ex(t, 2600, 100, 0.4), 2) * env(t, 0.01, 0.7) * 1.8; s = sine(ex(t, 110, 36, 0.3)) * env(t, 0.004, 0.9); g = sum(sine(ex(t, f * 1.5, f, 0.3)) for f in (220, 330.5, 441)) * env(t, 0.02, 0.6) * 0.16; return out(n + s + g, 0.6, 2.6, 3600, wide=0.008)
# ---- jump: a fleet drops in ----
@snd('jump-a')
def _(): t = T(0.62); u = t / t[-1]; r = (flt(noise(len(t)), rise(t, 300, 7000), 2.5, 'band') * 1.6 + flt(fat(rise(t, 80, 640), 5, 0.02), rise(t, 300, 6000), 2.5) * 0.6) * u ** 2.2; h = T(0.7); return out(drive(add(r, at(sine(ex(h, 180, 40, 0.06)) * env(h, 0.001, 0.22) + flt(fat(ex(h, 660, 82, 0.05), 5, 0.02), ex(h, 5000, 200, 0.12), 2) * env(h, 0.001, 0.2) * 0.8, 0.62)), 1.7), 0.4, 1.8, 4500, 0.35, 0.15)
@snd('jump-b')
def _(): t = T(0.7); u = t / t[-1]; r = flt(noise(len(t)), rise(t, 120, 3200, 1.6), 1.4, 'band') * u ** 3 * 2.4; h = T(1.3); return out(drive(add(r, at(sine(ex(h, 140, 27, 0.1)) * env(h, 0.001, 0.45) * 1.5 + flt(noise(len(h)), ex(h, 3000, 80, 0.12), 0.8) * env(h, 0.001, 0.2), 0.7), at(chirp(0.8, 60, 4200, 0.03) * 0.6, 0.7)), 2.2), 0.7, 2.8, 2600)
@snd('jump-c')
def _(): t = T(0.6); u = t / t[-1]; r = (sine(rise(t, 160, 1900)) * 0.5 + sine(rise(t, 240, 2860)) * 0.3) * u ** 2; h = T(0.8); return out(add(r, at((sine(ex(h, 1900, 420, 0.06)) * 0.5 + sine(ex(h, 120, 50, 0.08))) * env(h, 0.001, 0.2), 0.6)), 0.55, 2, 7000, 0.35, 0.12, 0.006)
# ---- engines: a loop of 6 s, its end runs into its start ----
def loop(x, wet, secs, bright, peak=0.5, wide=0.013, least=0.3):
    x = ss.resample_poly(np.concatenate([x[-R:], x]), 1, OS)[SR:]; n = len(x); d = np.stack([x, np.roll(x, int(wide * SR))]); w = np.stack([np.real(np.fft.ifft(np.fft.fft(d[i]) * np.fft.fft(room(secs, bright)[i], n))) for i in (0, 1)]); y = small(d + wet * w, least); return y / np.abs(y).max() * peak
def lsaw(k, L): t = T(L); return 2 * ((k / L * t) % 1) - 1                    # k whole turns in the loop: no seam
@snd('engine-a')
def _(): L = 6; t = T(L); x = sum(lsaw(k, L) for k in (330, 331, 329, 495, 660, 661)) / 4; lf = 330 + 150 * np.sin(2 * np.pi * t / L) + 60 * np.sin(2 * np.pi * 5 * t / L); x2 = np.concatenate([x, x]); return loop(flt(x2, np.concatenate([lf, lf]), 1.6)[len(x):], 0.4, 1.6, 2500)
@snd('engine-b')
def _(): L = 6; t = T(L); n = noise(len(t)); F = np.fft.rfft(n); fr = np.fft.rfftfreq(len(n), 1 / R); F *= 1 / (1 + (fr / 95) ** 2); r = np.fft.irfft(F, len(n)); r /= r.std(); x = sum(lsaw(k, L) for k in (210, 211, 212)) / 4; x2 = np.concatenate([x, x]); return loop(flt(x2, np.full(len(x2), 190.0), 1.2)[len(x):] + r * 0.28 * (1 + 0.2 * np.sin(2 * np.pi * 3 * t / L)), 0.5, 2.2, 1600)
@snd('engine-c')
def _(): L = 6; t = T(L); x = sum(np.sin(2 * np.pi * k / L * t) * a for k, a in ((390, .6), (391, .5), (585, .3), (587, .25), (780, .15), (1170, .3), (1560, .22), (1563, .2), (2340, .12))); return loop(x * (0.85 + 0.15 * np.sin(2 * np.pi * 2 * t / L)), 0.4, 1.8, 4000, wide=0.004)

if __name__ == '__main__':
    o = sys.argv[1]; only = sys.argv[2:]
    for k, f in S.items():
        if only and not any(k.startswith(q) for q in only): continue
        y = f(); assert np.isfinite(y).all(), k; wavfile.write(f'{o}/{k}.wav', SR, (np.clip(y, -1, 1).T * 32767).astype(np.int16))
        m = y.mean(axis=0); F = np.abs(np.fft.rfft(m)) ** 2; c = np.cumsum(F) / F.sum(); fr = np.fft.rfftfreq(len(m), 1 / SR); e = np.convolve(np.abs(m), np.ones(480) / 480, 'same'); print(f'{k:12} {len(m)/SR:5.2f} s  loudest at {e.argmax()/SR:4.2f}  rms {np.sqrt((m**2).mean()):.3f}  10/50/90 % below {fr[np.searchsorted(c,.1)]:5.0f} {fr[np.searchsorted(c,.5)]:5.0f} {fr[np.searchsorted(c,.9)]:5.0f} Hz')
