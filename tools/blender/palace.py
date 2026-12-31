# The concert's palace as seen from space (docs/concert-film.md): python3 palace.py <out.glb> [low]
# In the hall's own measures (src/story/concert/hall.js, PLAN): x across, y up, z along; written for three.js as it stands. Parts, put in place by src/story/concert/palace.js:
#   Bay (one bay of a long wall, looking to +x, 15 wide), Tower (a corner, looking to +x and +z), Portico (looking to +z, its wall at z 0), Foot (terrace and the curve down to the ship), Roof
import sys, os, math, numpy as np, bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from PIL import Image
PI = math.pi; TAU = 2 * PI; OUT = sys.argv[1]; LOW = 'low' in sys.argv; D = lambda a, b: b if LOW else a
STONE, GOLD, ROOF, GLASS, RED = range(5); R = np.random.default_rng(7)
WARM = (1, .985, .95); DIM = (.86, .84, .8)

class M:
    def __init__(s): s.v, s.f, s.m, s.sm, s.c, s.uv = [], [], [], [], [], []
    def add(s, V, F, mat, smooth=False, col=WARM, uv=None):
        n = len(s.v); s.v += [tuple(map(float, p)) for p in V]
        for f in F: s.f.append([n + i for i in f]); s.m.append(mat); s.sm.append(smooth); s.c.append(col); s.uv.append(None if uv is None else [tuple(uv[i]) for i in f])
    def put(s, o, T):                                        # another one's pieces, moved by T (a function on points)
        n = len(s.v); s.v += [tuple(map(float, T(p))) for p in o.v]; a = np.array([T(p) for p in np.vstack([np.zeros(3), np.eye(3)])]); flip = np.linalg.det(a[1:] - a[0]) < 0
        for f, m, k, c, u in zip(o.f, o.m, o.sm, o.c, o.uv): s.f.append([n + i for i in (f[::-1] if flip else f)]); s.m.append(m); s.sm.append(k); s.c.append(c); s.uv.append(u[::-1] if u and flip else u)

def box(g, w, h, d, x, y, z, mat=STONE, b=.18, col=WARM):   # its middle at x, y, z; edges cut by b
    b = 0 if LOW else min(b, w * .3, h * .3, d * .3); X, Y, Z = w / 2, h / 2, d / 2; c = np.array([x, y, z])
    if b <= 0:
        V = [(i, j, k) for i in (-X, X) for j in (-Y, Y) for k in (-Z, Z)]; g.add(c + np.array(V), [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, False, col); return
    V, idx = [], {}
    for i in (-1, 1):
        for j in (-1, 1):
            for k in (-1, 1):
                for a, p in enumerate([(i * X, j * (Y - b), k * (Z - b)), (i * (X - b), j * Y, k * (Z - b)), (i * (X - b), j * (Y - b), k * Z)]): idx[i, j, k, a] = len(V); V.append(p)
    F = []; q = lambda *t: F.append([idx[e] for e in t])
    for s in (-1, 1): q((s, -1, -1, 0), (s, 1, -1, 0), (s, 1, 1, 0), (s, -1, 1, 0)); q((-1, s, -1, 1), (1, s, -1, 1), (1, s, 1, 1), (-1, s, 1, 1)); q((-1, -1, s, 2), (1, -1, s, 2), (1, 1, s, 2), (-1, 1, s, 2))
    for s in (-1, 1):
        for t in (-1, 1): q((s, t, -1, 0), (s, t, 1, 0), (s, t, 1, 1), (s, t, -1, 1)); q((s, -1, t, 0), (s, 1, t, 0), (s, 1, t, 2), (s, -1, t, 2)); q((-1, s, t, 1), (1, s, t, 1), (1, s, t, 2), (-1, s, t, 2))
    for i in (-1, 1):
        for j in (-1, 1):
            for k in (-1, 1): q((i, j, k, 0), (i, j, k, 1), (i, j, k, 2))
    P = np.array(V)                                          # turn each face outwards
    F = [f if np.dot(np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[1]]), P[f].mean(0)) > 0 else f[::-1] for f in F]; g.add(c + P, F, mat, False, col)

def lathe(g, pts, x, y, z, mat=STONE, seg=24, a0=0, a1=TAU, col=WARM, flute=0, smooth=True, scale=(1, 1)):   # pts (radius, height) from below up
    full = abs(a1 - a0 - TAU) < 1e-6; seg = max(min(seg, 9), int(D(seg, seg * .45))); n = seg if full else seg + 1; A = np.linspace(a0, a1, seg + 1)[:n]; V = []
    for r, h in pts:
        k = 1 if not flute else 1 - .055 * np.abs(np.sin(A * flute / 2 + .0001)) ** .6 * 0 - .05 * (np.arange(n) % 2)
        V += list(np.stack([x + r * k * np.cos(A) * scale[0], np.full(n, y + h), z + r * k * np.sin(A) * scale[1]], 1))
    F = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(pts) - 1) for j in range(seg)]; g.add(V, F, mat, smooth, col)

def plate(g, outer, holes, z0, z1, T, mat=STONE, col=WARM, back=False, edge=None):   # a flat shape (u, v) with holes, from depth z0 to z1; T(u, v, d) -> point; its face at z1
    area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])); outer = list(outer) if area(list(outer)) > 0 else list(outer)[::-1]; holes = [list(h) if area(list(h)) < 0 else list(h)[::-1] for h in holes]
    loops = [outer] + holes; flat = [p for l in loops for p in l]; tri = tessellate_polygon([[Vector((a, b, 0)) for a, b in l] for l in loops]); a = np.array([T(*p) for p in ((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))]); flip = np.linalg.det(a[1:] - a[0]) < 0
    def f3(t):
        p, q, r = [flat[i] for i in t]; return t if ((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) > 0) != flip else t[::-1]
    F = [f3(tuple(t)) for t in tri]; g.add([T(u, v, z1) for u, v in flat], F, mat, False, col)
    if back: g.add([T(u, v, z0) for u, v in flat], [t[::-1] for t in F], mat, False, col)
    for l in loops:
        n = len(l); V = [T(u, v, z0) for u, v in l] + [T(u, v, z1) for u, v in l]; Q = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; g.add(V, [q[::-1] for q in Q] if flip else Q, mat if edge is None else edge, False, col)

def arch(w, y0, h, n=None): n = n or D(14, 6); r = w / 2; return [(-r, y0), (r, y0)] + [(r * math.cos(a), y0 + h - r + r * math.sin(a)) for a in np.linspace(0, PI, n + 1)]
def tube(g, pts, r, mat=GOLD, n=8, r1=None, col=WARM):
    p = np.array(pts, float); n = D(n, max(4, n // 2)); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; ref = np.array([.31, .2, .93]); a = np.cross(t, ref); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(t, a); rr = np.linspace(r, r if r1 is None else r1, len(p)); w = np.arange(n) / n * TAU
    V = (p[:, None] + rr[:, None, None] * (np.cos(w)[None, :, None] * a[:, None] + np.sin(w)[None, :, None] * b[:, None])).reshape(-1, 3); F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(p) - 1) for j in range(n)]; g.add(V, F, mat, True, col)
def ball(g, r, x, y, z, mat=GOLD, n=14): lathe(g, [(r * math.sin(a) + 1e-3, -r * math.cos(a)) for a in np.linspace(0, PI, D(9, 5))], x, y, z, mat, D(n, 7))
def leaf(g, base, up, out, side, h, w, curl, mat=GOLD):      # a leaf that rises, then rolls outwards
    n = D(7, 3); V = []
    for i in range(n + 1):
        k = i / n; b = k * k * curl; c = base + up * h * (math.sin(min(1.45, k * 1.5)) * 1.0 - .25 * max(0, k - .75) * 4 * .6) + out * b; q = w * (1 - k ** 3) * (.75 + .5 * math.sin(k * PI)); V += [c - side * q, c + out * w * .35 * (1 - k), c + side * q]
    F = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(n) for j in range(2)]; g.add(V, F, mat, True); g.add(V, [f[::-1] for f in F], mat, True)

def capital(g, x, y, z, r, h):                              # Corinthian: a bell, two rows of leaves, scrolls at the corners, a slab
    lathe(g, [(r * 1.08, 0), (r * 1.14, h * .04), (r * 1.08, h * .08), (r * .96, h * .1), (r * 1.0, h * .5), (r * 1.3, h * .84)], x, y, z, GOLD, 18); up = np.array([0, 1., 0])
    for row, n, hh, cu in ((0, D(8, 5), h * .46, r * .42), (1, D(8, 0), h * .72, r * .6)):
        for i in range(n): a = (i + row * .5) / n * TAU; o = np.array([math.cos(a), 0, math.sin(a)]); leaf(g, np.array([x, y + h * .08, z]) + o * r * .98, up, o, np.array([-o[2], 0, o[0]]), hh, r * .34, cu)
    for i in range(4):
        a = PI / 4 + i * PI / 2; o = np.array([math.cos(a), 0, math.sin(a)]); c = np.array([x, y + h * .74, z]) + o * r * 1.38
        if not LOW: tube(g, [c + o * r * .34 * (1 - k * .8) * math.cos(k * 9.5 + 2.4) + up * r * .34 * (1 - k * .8) * math.sin(k * 9.5 + 2.4) for k in np.linspace(0, 1, 16)], r * .11, GOLD, 6, r * .07)
    box(g, r * 2.75, h * .14, r * 2.75, x, y + h * .93, z, GOLD, .12)
def column(g, x, y, z, r, h):
    box(g, r * 3, r * .7, r * 3, x, y + r * .35, z); lathe(g, [(r * 1.42, 0), (r * 1.5, r * .2), (r * 1.4, r * .42), (r * 1.16, r * .5), (r * 1.12, r * .7), (r * 1.26, r * .82), (r * 1.24, r * .98), (r * 1.02, r * 1.08)], x, y + r * .7, z, GOLD, 24)
    hh = h - r * 1.78 - r * 2.7; lathe(g, [(r * (1 - .14 * k ** 1.7), hh * k) for k in np.linspace(0, 1, D(5, 3))], x, y + r * 1.78, z, STONE, D(40, 20), flute=0 if LOW else 20, smooth=LOW); capital(g, x, y + h - r * 2.7, z, r * .88, r * 2.7)
def baluster(g, x, y, z, h, r=.55): lathe(g, [(r, 0), (r, h * .08), (r * .5, h * .14), (r * .62, h * .22), (r, h * .38), (r * .8, h * .52), (r * .42, h * .76), (r * .6, h * .86), (r, h * .92), (r, h)], x, y, z, STONE, 10)
def rail(g, a, b, y, h=5.2, posts=True, mat=STONE):          # a balustrade from a to b (x, z)
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(2, int(L / D(1.5, 4))); along = abs(b[0] - a[0]) > abs(b[1] - a[1]); m = (a + b) / 2; s = lambda w, hh, yy, q=STONE: box(g, L if along else w, hh, w if along else L, m[0], yy, m[1], q, .12)
    s(1.7, .8, y + .4); s(1.5, .5, y + h - .55); s(1.9, .35, y + h - .1, GOLD)
    for i in range(n): p = a + (b - a) * (i + .5) / n; baluster(g, p[0], y + .8, p[1], h - 1.6)
    if posts: [(box(g, 2.3, h, 2.3, p[0], y + h / 2, p[1]), box(g, 2.7, .5, 2.7, p[0], y + h + .1, p[1], GOLD)) for p in (a, b)]
def urn(g, x, y, z, s=1.): lathe(g, [(1.1 * s, 0), (1.1 * s, .5 * s), (.45 * s, .9 * s), (.5 * s, 1.5 * s), (1.5 * s, 2.7 * s), (1.75 * s, 3.8 * s), (1.35 * s, 4.4 * s), (1.65 * s, 4.8 * s), (1.2 * s, 5.0 * s), (.8 * s, 5.9 * s), (.05, 7.2 * s)], x, y, z, GOLD, 16)

# the wall's line: u along the wall, y up, d out of it. T maps it into the part
G0, G1, P1, E1 = -6, 25, 76, 90                              # ground, ground floor's top, columns' top, the cornice's top
def cornice(g, T, u0, u1, deep=1.):                          # architrave, frieze with golden discs, teeth, the slab
    w = u1 - u0; m = (u0 + u1) / 2; B = lambda h, d, y, mat=STONE, b=.2: boxT(g, T, w, h, d, m, y, d / 2 * 1., mat, b)
    B(3, 1.6 * deep, 77.6); B(.6, 2.3 * deep, 79.3, GOLD); B(4.6, 1.3 * deep, 81.8); B(.6, 2.2 * deep, 84.2, GOLD); B(1.8, 3.0 * deep, 86.6); B(1.5, 5.2 * deep, 88.2); B(.7, 5.9 * deep, 89.4, GOLD)
    n = max(1, round(w / D(1.9, 3.8))); [boxT(g, T, .95, 1.1, 1.3, u0 + (i + .5) * w / n, 85.2, 2.4 * deep, STONE, .08) for i in range(n)]
    n = max(1, round(w / 5)); [disc(g, T, u0 + (i + .5) * w / n, 81.8, 1.3 * deep, 1.35) for i in range(n)]
def boxT(g, T, w, h, d, u, y, dd, mat=STONE, b=.18, col=WARM): o = M(); box(o, w, h, d, 0, 0, 0, mat, b, col); g.put(o, lambda p: T(u + p[0], y + p[1], dd + p[2]))
def disc(g, T, u, y, d, r, mat=GOLD):
    o = M(); lathe(o, [(r, 0), (r, .35), (r * .8, .5), (r * .72, .3), (r * .3, .3), (r * .22, .6), (.01, .7)], 0, 0, 0, mat, 14); g.put(o, lambda p: T(u + p[0], y - p[2], d + p[1]))
def window(g, T, w, y0, h, d, seed=0):                       # a lit arched window, set back: light behind bars, a golden frame, a sill
    q = arch(w, y0, h); uv = [((u / w + .5), (v - y0) / h) for u, v in q]; g.add([T(u, v, d - 1.9) for u, v in q], [tri if np.linalg.det(np.array([T(*p) for p in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]) - np.array(T(0, 0, 0))) > 0 else tri[::-1] for tri in [tuple(range(len(q)))]], GLASS, False, WARM, uv)
    e = arch(w + 1.5, y0 - .4, h + 1.15); plate(g, e, [q], d - .3, d + .55, T, GOLD); r = w / 2; bar = lambda ww, hh, u, v: boxT(g, T, ww, hh, .4, u, v, d - 1.5, GOLD, .05)
    bar(.34, h - .3, 0, y0 + h / 2); bar(w, .34, 0, y0 + h - r); [bar(w, .26, 0, y0 + (h - r) * k) for k in ((.33, .66) if not LOW else (.5,))]; [bar(.22, h - r, s * w / 4, y0 + (h - r) / 2) for s in (-1, 1)]
    boxT(g, T, w + 3, .9, 2.4, 0, y0 - .7, d + .6, STONE); o = M(); box(o, 1.5, 3, 1.6, 0, 0, 0, GOLD, .3); g.put(o, lambda p: T(p[0] * (1 + p[1] * .12), y0 + h + 1. + p[1], d + .8 + p[2]))
def storey(g, T, L, cols=True):                              # one bay: arcade below, the great window above, half free columns at both sides
    d = 0; low = arch(7.4, G0, 23); high = arch(7.6, 33, 32); plate(g, [(-L / 2, G0), (L / 2, G0), (L / 2, E1), (-L / 2, E1)], [low, high], -3, 0, T)
    for i in range(7):                                       # cut stone round the arcade
        y = G0 + 1.6 + i * 4.2; a = 3.9 if y < 12 else 3.9 + (y - 12) * -.12
        if y < 22: [boxT(g, T, L / 2 - 4.4, 3.8, 1.3, s * (L / 4 + 2.2), y + .3, .4, STONE, .35, (WARM, DIM)[(i + (s > 0)) % 2] if False else WARM) for s in (-1, 1)]
    n = D(9, 5)
    for i in range(n):                                       # the arch's own stones
        a = PI * (i + .5) / n; o = M(); box(o, 3.4 if i != n // 2 else 4.4, 2 * 4.9 * math.sin(PI / n / 2) * .96, 1.5 if i != n // 2 else 2.2, 0, 0, 0, STONE if i != n // 2 else GOLD, .3); c, s = math.cos(a), math.sin(a); g.put(o, lambda p: T((5.4 + p[0]) * c - p[1] * s, G0 + 23 - 3.7 + (5.4 + p[0]) * s + p[1] * c, .5 + p[2]))
    uv = [((u / 7.4 + .5), (v - G0) / 23) for u, v in low]; F = tuple(range(len(low))); f = np.linalg.det(np.array([T(*p) for p in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]) - np.array(T(0, 0, 0))) > 0; g.add([T(u, v, -2.6) for u, v in low], [F if f else F[::-1]], GLASS, False, WARM, uv); boxT(g, T, .35, 19, .4, 0, G0 + 9.5, -2.2, GOLD); boxT(g, T, 7.4, .4, .4, 0, G0 + 19.2, -2.2, GOLD)
    boxT(g, T, L, 1.4, 2.6, 0, G1 + 1.2, 1.0); boxT(g, T, L, .5, 3.2, 0, G1 + 2.2, 1.2, GOLD); boxT(g, T, L, 1.6, 1.3, 0, G1 - .6, .4)
    window(g, T, 7.6, 33, 32, 0)
    # a gable over the window, a garland under it, a balcony before it
    s = [(-6, 68.6), (6, 68.6), (0, 72.4)]; plate(g, s, [], 0, 1.5, T); boxT(g, T, 12.4, .6, 2.4, 0, 68.4, 1.1, GOLD); [slant(g, T, (sg * 6.4, 68.7), (0, 73), .7, 2.4) for sg in (-1, 1)]; disc(g, T, 0, 70.1, 1.5, .95)
    boxT(g, T, 10.4, 1, 3.6, 0, 29.3, 1.8); [boxT(g, T, 1, 2.4, 2.6, s * 3.9, 27.7, 1.4, GOLD, .3) for s in (-1, 1)]; o = M(); rail(o, (-4.8, 0), (4.8, 0), 29.8, 3.8, False); g.put(o, lambda p: T(p[0], p[1], 3.0 + p[2]))
    cornice(g, T, -L / 2, L / 2)
def slant(g, T, a, b, h, d, mat=GOLD):
    a, b = np.array(a), np.array(b); l = np.linalg.norm(b - a); t = (b - a) / l; n = np.array([-t[1], t[0]]); n = n if n[1] > 0 else -n; plate(g, [tuple(a), tuple(b), tuple(b + n * h), tuple(a + n * h)], [], 0, d, T, mat)

def bay():
    g = M(); T = lambda u, y, d: np.array([d, y, -u]); storey(g, T, 15)
    for s in (-1, 1): o = M(); column(o, 0, 28, 0, 1.25, 48.2); g.put(o, lambda p: np.array([2.1 + p[0], p[1], s * 5.75 + p[2]])) if s < 0 or True else None; boxT(g, T, 3.6, 2.4, 4.2, s * 5.75, 26.8, 2.1)
    for s in (-1, 1): boxT(g, T, 3.4, 3, 1.8, s * 5.75, 77.6, 2.6); boxT(g, T, 3.4, 9, 1.2, s * 5.75, 82.6, 2.2)
    o = M(); rail(o, (0, -7.5), (0, 7.5), 89.8, 5.4); g.put(o, lambda p: np.array([3.6 + p[0], p[1], p[2]])) if False else g.put(o, lambda p: np.array([3.4 + p[0], p[1], p[2]])); return g
def tower():                                                 # a corner pavilion 36 wide with a drum and a ribbed dome
    g = M(); H = 18
    for k in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; T = lambda u, y, d, c=c, s=s: np.array([(H + d) * c - u * s, y, (H + d) * s + u * c]) if True else None; q = M(); I = lambda u, y, d: np.array([u, y, d]); storey(q, I, 16)
        for t in (-1, 1): plate(q, [(t * 8, G0), (t * 18, G0), (t * 18, E1), (t * 8, E1)] if t > 0 else [(-18, G0), (-8, G0), (-8, E1), (-18, E1)], [], -1, 0, I); cornice(q, I, t * 13 - 5, t * 13 + 5); boxT(q, I, 10, 2, 2.6, t * 13, G1 + 1.4, 1.0); [boxT(q, I, 9.8, 3.8, 1.3, t * 13, G0 + 1.9 + i * 4.2, .4, STONE, .35) for i in range(7)]
        for x in (-15.2, -9.6, 9.6, 15.2): column(q, x, 28, 2.2, 1.35, 48.2); boxT(q, I, 3.7, 2.4, 4.4, x, 26.8, 2.2); boxT(q, I, 3.6, 12, 1.4, x, 81.5, 2.4)
        for x in (-12.4, 12.4): disc(q, I, x, 60, 0, 2.2); boxT(q, I, 3.2, 12, .5, x, 46, .2, RED)
        rail(q, (-18, 4), (18, 4), 89.8, 5.4); g.put(q, lambda p, T=T: T(-p[0], p[1], p[2]) if False else T(p[0], p[1], p[2]))
        a = PI / 4 + k * PI / 2; urn(g, 21.6 * (1 if math.cos(a) > 0 else -1), 95.4, 21.6 * (1 if math.sin(a) > 0 else -1), 1.15)
    box(g, 40, 1.5, 40, 0, 90, 0); y = 90.6
    lathe(g, [(16.6, 0), (16.6, 3), (15.4, 3.4), (14.6, 4), (14.6, 21), (15.6, 21.6), (16.4, 23), (17, 23.4), (17, 24.6), (15.6, 25)], 0, y, 0, STONE, 64)
    n = 12
    for i in range(n):
        a = (i + .5) / n * TAU; o = np.array([math.cos(a), math.sin(a)]); T = lambda u, v, d, o=o: np.array([o[0] * (14.3 + d) - o[1] * -u, v, o[1] * (14.3 + d) + o[0] * -u]); q = arch(4., y + 5.5, 13.5); F = tuple(range(len(q))); g.add([T(u, v, .42) for u, v in q], [F], GLASS, False, WARM, [((u / 4 + .5), (v - y - 5.5) / 13.5) for u, v in q]); plate(g, arch(5.1, y + 5, 14.6), [q], .1, 1.0, T, GOLD); boxT(g, T, .3, 13, .3, 0, y + 12, .6, GOLD)
        a = i / n * TAU; column(g, 15.6 * math.cos(a), y + 3.4, 15.6 * math.sin(a), .72, 17.8); urn(g, 16.2 * math.cos(a), y + 25, 16.2 * math.sin(a), .55)
    Y = y + 25; r, h = 14.4, 21; dome = [(r * math.cos(t) ** .86, h * math.sin(t)) for t in np.linspace(0, 1.36, D(16, 8))]; lathe(g, [(15, -.4), (15, .6), (14.6, 1)], 0, Y, 0, GOLD, 48); lathe(g, dome, 0, Y + .6, 0, ROOF, 64)
    for i in range(16):
        a = i / 16 * TAU; tube(g, [(math.cos(a) * (q + .12), Y + .6 + v, math.sin(a) * (q + .12)) for q, v in dome], .42, GOLD, 6, .22)
        if not LOW:
            for k in (3, 5, 7): q, v = dome[k]; b = a + PI / 16; ball(g, .5 - k * .03, math.cos(b) * (q + .05), Y + .6 + v, math.sin(b) * (q + .05), GOLD, 8)
    T1 = Y + .6 + dome[-1][1]; q = dome[-1][0]; lathe(g, [(q + .8, -.4), (q + 1.1, .4), (q, .9), (q - .4, 1.4)], 0, T1, 0, GOLD, 24)
    lathe(g, [(1.7, 0), (1.7, 6.2)], 0, T1 + 1.2, 0, GLASS, 16); [tube(g, [(2.5 * math.cos(i / 8 * TAU), T1 + 1, 2.5 * math.sin(i / 8 * TAU)), (2.5 * math.cos(i / 8 * TAU), T1 + 7.6, 2.5 * math.sin(i / 8 * TAU))], .3, GOLD, 6) for i in range(8)]
    lathe(g, [(3.3, 0), (3.4, .6), (2.8, 1), (2.6, 1.6), (1.7, 3.3), (.7, 4.6), (.35, 6), (.8, 6.8), (.35, 7.6), (.12, 13)], 0, T1 + 7.4, 0, GOLD, 24); return g
def portico(w=76):                                           # six free columns, a gable with a lyre, steps
    g = M(); I = lambda u, y, d: np.array([u, y, d]); n = 5; L = w / n
    for i in range(n): q = M(); storey(q, I, L); g.put(q, lambda p, x=(i - (n - 1) / 2) * L: p + np.array([x, 0, 0]) if not isinstance(p, tuple) else np.array(p) + [x, 0, 0])
    dp = 15; F = lambda u, y, d: np.array([u, y, d + dp - 2])
    for i in range(n + 1):
        x = (i - n / 2) * (w - 4) / n; box(g, 5.6, 32.6, 5.6, x, G0 + 16.3, dp - 1, STONE, .3); box(g, 6.2, .7, 6.2, x, 26.4, dp - 1, GOLD); [box(g, 6, 3.6, 6, x, G0 + 2 + k * 4.4, dp - 1, STONE, .4) for k in range(6)]; column(g, x, 27, dp - 1, 1.85, 49.2)
        if i < n: q = arch((w - 4) / n - 5.6, G0, 27); plate(g, [(-(w - 4) / n / 2 + 2.6, G0 + 10), (-(w - 4) / n / 2 + 2.6, 26.4), ((w - 4) / n / 2 - 2.6, 26.4), ((w - 4) / n / 2 - 2.6, G0 + 10)], [], 0, 0, lambda u, v, d: np.array([0, -900, 0])) if False else spandrel(g, x + (w - 4) / n / 2, (w - 4) / n - 5.6, dp); o = M(); rail(o, (-(w - 4) / n / 2 + 2.8, 0), ((w - 4) / n / 2 - 2.8, 0), 26.8, 4.6, False); g.put(o, lambda p, x=x: np.array(p) + [x + (w - 4) / n / 2, 0, dp])
    box(g, w, 1.6, dp, 0, 25.8, dp / 2); cornice(g, F, -w / 2, w / 2, 1.1); box(g, w, 13, dp - 2, 0, 83, dp / 2 - 1)
    for s in (-1, 1): Q = lambda u, y, d, s=s: np.array([s * (w / 2 - .5 + d), y, dp / 2 - u * s]); cornice(g, Q, -dp / 2, dp / 2 - 1, .8)
    # the gable: a field with a golden lyre and scrolls, two sloping cornices
    h = 17; plate(g, [(-w / 2, 90), (w / 2, 90), (0, 90 + h)], [], -dp, 1.2, F)
    for s in (-1, 1): slant(g, F, (s * (w / 2 + 3), 89.6), (0, 90.4 + h), 1.6, 5.4, STONE); slant(g, F, (s * (w / 2 + 3.6), 91), (0, 92 + h), .8, 6.2, GOLD)
    P = lambda u, v, d: F(u, v, 1.2 + d); lyre(g, P, 0, 92, 1.0, .4)
    for s in (-1, 1):
        for x0, sz in ((11, 3.4), (19, 2.5), (26, 1.6)): tube(g, [P(s * (x0 + sz * (1 - .8 * k) * math.cos(k * 11)), 92.6 + sz * 1.05 + sz * (1 - .8 * k) * math.sin(k * 11), .5) for k in np.linspace(0, 1, D(26, 12))], .42, GOLD, 6, .3)
    lyre(g, F, 0, 91.6 + h, 1.45, 1.5); box(g, 9, 3, 6, 0, 91 + h, dp - 2, STONE, .3)
    # steps down before it
    for i in range(6): box(g, w + 2 + i * 2.6, 1.05, 4 + i * 5.2, 0, G0 - .52 - i * 1.0, dp + 1, STONE, .1)
    return g
def spandrel(g, x, w, dp):                                   # the arch between two piers
    q = arch(w, G0 + 6, 24); top = [(-w / 2, 26.4), (-w / 2, G0 + 6 + 24 - w / 2)] + [(u, v) for u, v in q[2:]][::-1] + [(w / 2, 26.4)]; plate(g, top, [], -2, 2, lambda u, v, d: np.array([x + u, v, dp - 1 + d]), back=True); e = [(u * 1., v) for u, v in q[2:]]; tube(g, [np.array([x + u, v, dp + 1.1]) for u, v in e], .4, GOLD, 6)
def lyre(g, T, u, y, s, d):
    for k in (-1, 1): tube(g, [T(u + k * s * a, y + s * b, d) for a, b in ((.6, 1.4), (2.6, 2.2), (3.6, 4.2), (3, 6.4), (2.2, 8.2), (2.5, 9.8), (3.7, 10.4), (4.2, 9.5), (3.5, 9.1))], .5 * s, GOLD, 8, .28 * s)
    boxT(g, T, 5.2 * s, .6 * s, .7 * s, u, y + 8.6 * s, d, GOLD); boxT(g, T, 3.4 * s, 1.4 * s, 1.2 * s, u, y + .7 * s, d, GOLD, .3); [boxT(g, T, .14 * s, 6.6 * s, .14 * s, u + x * s, y + 5 * s, d, GOLD, 0) for x in (-1.2, -.4, .4, 1.2)]

X, Z0, Z1 = 94, -136, 242                                     # half the terrace's width, its ends
def ring(r=22, seg=None):                                    # round the terrace: points and which way is out
    seg = seg or D(10, 4); P = []
    for cx, cz, a0 in ((X - r, Z1 - r, 0), (-X + r, Z1 - r, PI / 2), (-X + r, Z0 + r, PI), (X - r, Z0 + r, 1.5 * PI)): P += [(cx + r * math.cos(a), cz + r * math.sin(a), math.cos(a), math.sin(a)) for a in a0 + np.linspace(0, PI / 2, seg + 1)]
    out = []
    for p, q in zip(P, P[1:] + P[:1]): L = math.hypot(q[0] - p[0], q[1] - p[1]); n = max(1, round(L / 15)); out += [tuple(np.array(p) * (1 - k / n) + np.array(q) * k / n) for k in range(n)]
    return out
def foot():
    g = M(); C = ring(); n = len(C)
    def sweep(pts, mat, smooth=True): V = [(x + ox * o, y, z + oz * o) for o, y in pts for x, z, ox, oz in C]; g.add(V, [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(pts) - 1) for j in range(n)], mat, smooth)
    top = -11.6; q = [(x, z) for x, z, *_ in C]; plate(g, q, [], -1, 0, lambda u, v, d: np.array([u, top + d, v]))
    curve = [(1 + 26 * k ** 2.6, top - 5 - 62 * (1 - (1 - k) ** 1.15)) for k in np.linspace(0, 1, D(12, 6))][::-1]
    sweep(curve, STONE); sweep([(1, top - 5), (3.2, top - 4.6), (3.6, top - 4), (3.2, top - 3.4), (1.6, top - 3)], GOLD); sweep([(1.6, top - 3), (1.6, top - 1.2)], STONE, False); sweep([(1.6, top - 1.2), (3, top - .8), (3, top + .1), (0, top + .1)], GOLD, False)
    m = curve[len(curve) // 3]; sweep([(m[0] - .2, m[1] - 1), (m[0] + 1, m[1] - .6), (m[0] + 1, m[1] + .6), (m[0] - .4, m[1] + 1)], GOLD)
    for i in range(0, n, 1):                                 # ribs down to the ship, as its own golden lines
        x, z, ox, oz = C[i]; tube(g, [(x + ox * (o + .3), y, z + oz * (o + .3)) for o, y in curve[::-1]], 1.0, GOLD, 6, 1.9)
    for i in range(n):
        a, b = C[i], C[(i + 1) % n]; pa, pb = [(p[0] - p[2] * 2.2, p[1] - p[3] * 2.2) for p in (a, b)]; L = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); t = math.atan2(pb[1] - pa[1], pb[0] - pa[0]); o = M(); rail(o, (-L / 2, 0), (L / 2, 0), 0, 4.8, False); mx, mz = (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2; c, s = math.cos(t), math.sin(t)
        g.put(o, lambda p: np.array([mx + p[0] * c - p[2] * s, top + p[1], mz + p[0] * s + p[2] * c])); box(g, 2.4, 5, 2.4, pa[0], top + 2.5, pa[1]); (urn if i % 2 else lambda g, x, y, z, s: (lathe(g, [(.8, 0), (.35, .8), (.3, 6), (.7, 6.6)], x, y, z, GOLD, 10), lathe(g, [(.1, 0), (1.0, .6), (1.25, 1.5), (.9, 2.5), (.1, 3)], x, y + 6.6, z, GLASS, 12)))(g, pa[0], top + 5, pa[1], .8)
    for s in (0, 1): box(g, 126 + 6 * s, 2.0, 306 + 6 * s, 0, -7.2 - s * 1.9, 53, STONE, .2)
    return g
def roof():                                                  # a steep roof round the hall's own ceiling, with round dormers and a golden crest
    g = M(); W, A, B = 60, -92, 198; q = [(1.2, 90.5), (-1.2, 96), (-3.2, 101), (-6.2, 105.5), (-6.2, 107)]
    for i, (p, r) in enumerate(zip(q, q[1:])):
        V = [(s * (W + o), y, z) for o, y in (p, r) for s, z in ((1, A - o), (1, B + o), (-1, B + o), (-1, A - o))]; g.add(V, [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)], ROOF if i < 3 else GOLD, False)
    V = [(s * w, 107, z) for w, zz in ((W - 6.2, 0), (W - 9.5, 3.3)) for s, z in ((1, A + 6.2 + zz), (1, B - 6.2 - zz), (-1, B - 6.2 - zz), (-1, A + 6.2 + zz))]; g.add(V, [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)], STONE); V = [(p[0], y, p[2]) for y in (107, 98) for p in V[4:]]; g.add(V, [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)], GOLD)
    for i in range(18):
        z = -82 + (i + .5) * 15
        for s in (-1, 1):
            T = lambda u, v, d: np.array([s * (W - 3.4 + d), v, z - u * s]); q = [(2.0 * math.cos(a), 98.4 + 2.0 * math.sin(a)) for a in np.linspace(0, TAU, D(18, 10), endpoint=False)]; e = [(3.0 * math.cos(a), 98.4 + 3.0 * math.sin(a)) for a in np.linspace(0, TAU, D(18, 10), endpoint=False)]; plate(g, e, [q], 0, 4.4, T, GOLD); F = tuple(range(len(q))); g.add([T(u, v, 3.6) for u, v in q], [F], GLASS, False, WARM, [(u / 5 + .5, (v - 98.4) / 5 + .5) for u, v in q])
            for k in range(D(5, 2)): zz = z + (k - (D(5, 2) - 1) / 2) * 15 / D(5, 2); lathe(g, [(.5, 0), (.25, .6), (.55, 1.3), (.2, 2), (.03, 3.6)], s * (W - 7), 107, zz, GOLD, 8)
    for i in range(D(35, 14)): x = (i / (D(35, 14) - 1) - .5) * 104; [lathe(g, [(.5, 0), (.25, .6), (.55, 1.3), (.2, 2), (.03, 3.6)], x, 107, z, GOLD, 8) for z in (A + 7, B - 7)]
    return g

# ---------- pictures: cut stone, copper roof, what one sees through a window ----------
TMP = os.path.dirname(os.path.abspath(OUT)); S = 512
def noise(n, cells, seed):
    r = np.random.default_rng(seed); a = r.random((cells, cells)); u = np.arange(n) * cells / n; i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f); j = (i + 1) % cells; A = a[i][:, i] * (1 - f)[None] + a[i][:, j] * f[None]; B = a[j][:, i] * (1 - f)[None] + a[j][:, j] * f[None]; return A * (1 - f)[:, None] + B * f[:, None]
def fbm(n, c, seed): return sum(noise(n, c * 2 ** k, seed + k) / 2 ** k for k in range(5)) / 1.94
def normal(h, k): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); return (n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5)
save = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{TMP}/palace-{n}.png')
def pictures():
    f = fbm(S, 4, 1); fine = fbm(S, 32, 9); vein = np.abs(f - .5) < .012; save(np.stack([.80 + .16 * (f - .5) + .08 * (fine - .5) - .05 * vein] * 3, -1) * [1, .965, .9], 'stone'); save(normal(fine * .7 + f, 2.2), 'stone-n')
    y, x = np.mgrid[0:S, 0:S] / S; tile = np.minimum(np.abs((y * 8) % 1 - .02), np.abs((x * 8 + .5 * (np.floor(y * 8) % 2)) % 1 - .02)) < .035; sc = noise(S, 16, 3); lapse = (y * 8) % 1; save(np.stack([.05 + .05 * sc, .12 + .10 * sc + .04 * f, .20 + .12 * sc], -1) * (1 - .6 * tile[..., None]) * (.75 + .4 * lapse[..., None]), 'roof'); save(normal(lapse * .8 - tile * .6, 3), 'roof-n')
    y, x = np.mgrid[0:S, 0:256] / [[[S]], [[256]]]; up = 1 - y; glow = np.exp(-(((x - .5) / .32) ** 2 + ((up - .66) / .2) ** 2)); room = .32 + .4 * up + 1.1 * glow; c = np.stack([room, room * .62, room * .26], -1); cur = np.clip((np.abs(x - .5) - (.27 + .13 * np.cos(up * 3.0) ** 2)) * 30, 0, 1); fold = .55 + .45 * np.sin(x * 120); c = c * (1 - cur[..., None]) + cur[..., None] * np.stack([.46 * fold, .06 * fold, .05 * fold], -1)
    for i in range(26): r = R.random(4); d = np.hypot((x - .5 - .17 * math.cos(i * 2.4) * (1 - (i % 4) * .2)) * .5, up - .62 - (i % 4) * .025); c += np.exp(-(d / .006) ** 2)[..., None] * [1, .8, .5]
    save(c, 'glass')

LOOK = {'stone': dict(rough=.62, pic=1), 'gold': dict(rough=.3, metal=1., c=(.86, .52, .18)), 'roof': dict(rough=.42, metal=.45, pic=1), 'glass': dict(rough=.3, c=(.02, .015, .01), glow=1), 'silk': dict(rough=.9, c=(.36, .02, .02))}   # pic: a picture and its relief; glow: a picture that shines
def build(PARTS, LOOK, pre='palace', tile=11, far=9, low=.3):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; mats = []
    for n, k in LOOK.items():
        m = bpy.data.materials.new(n); m.use_nodes = True; N = m.node_tree; b = N.nodes['Principled BSDF']; mats.append(m)
        def img(k, data=False): t = N.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TMP}/{pre}-{k}.png'); t.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return t.outputs['Color']
        b.inputs['Roughness'].default_value = k['rough']; b.inputs['Metallic'].default_value = k.get('metal', 0.)
        if k.get('pic'): N.links.new(img(n), b.inputs['Base Color'])
        else: b.inputs['Base Color'].default_value = (*k['c'], 1)
        if k.get('pic') == 1 or k.get('relief'): q = N.nodes.new('ShaderNodeNormalMap'); N.links.new(img(n + '-n', True), q.inputs['Color']); N.links.new(q.outputs[0], b.inputs['Normal'])
        if k.get('glow'): N.links.new(img(n), b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 20; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = far
    for name, fn in PARTS:
        g = fn(); V = np.array(g.v); V = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1); me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], g.f); me.polygons.foreach_set('material_index', g.m); me.polygons.foreach_set('use_smooth', g.sm); [me.materials.append(m) for m in mats]
        uv = []; P = np.array(g.v)
        for f, u in zip(g.f, g.uv):
            if u: uv += u; continue
            q = P[f]; k = np.abs(np.cross(q[1] - q[0], q[2] - q[0])).argmax(); uv += (q[:, [(2, 1), (0, 2), (0, 1)][k]] / tile).tolist()
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(uv, np.float32).ravel()); n0 = len(me.loops); me.validate(); print('loops', n0, len(me.loops)); assert len(me.loops) == n0, name + ': broken faces'
        ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ob; ob.select_set(True); A = me.color_attributes.new(name='AO', type='FLOAT_COLOR', domain='CORNER'); me.color_attributes.active_color = A; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        a = np.empty(n0 * 4, np.float32); me.color_attributes['AO'].data.foreach_get('color', a); a = low + (1 - low) * np.clip(a.reshape(-1, 4)[:, :1], 0, 1) ** .7; me.color_attributes.remove(me.color_attributes['AO']); n = [len(f) for f in g.f]; col = np.repeat(np.array(g.c), n, 0) * a; mi = np.repeat(np.array(g.m), n); col[mi == list(LOOK).index('glass')] = 1
        C = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER'); C.data.foreach_set('color', np.c_[col, np.ones(n0)].astype(np.float32).ravel()); me.color_attributes.active_color = C; ob.hide_render = True; print(name, len(V), 'points', sum(k - 2 for k in n), 'faces, shade', round(float(a.mean()), 2), flush=True)
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False, export_tangents=False)
if __name__ == '__main__': pictures(); build((('Bay', bay), ('Tower', tower), ('Portico', portico), ('Foot', foot), ('Roof', roof)), LOOK)
