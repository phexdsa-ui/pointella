# The concert's golden room (docs/concert-film.md): python3 room.py <out.glb> [low]
# After a photograph of a gilded Viennese concert hall of 1870 that Phex sent: white walls with red and golden lines, golden balconies on brackets, doors with gables, arched windows, a coffered golden ceiling,
# an organ of silver pipes in a temple's front. In the hall's measures (hall.js, PLAN). Parts, put in place by hall.js, each one bay 15 wide looking to +x with its wall at x 0:
#   Low (under the balcony, and the balcony), Mid (the doors), High (the windows and the cornice), Ceiling (one bay, lying), Organ (looking to +z), Seat (a caryatid's block)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from palace import *
import palace
PLASTER, GOLD, MARBLE, GLASS, SILK, WOOD, SILVER, FRESCO = range(8); L = 15; F, B = -5, 22
LOOK = {'plaster': dict(rough=.55, pic=1), 'gold': dict(rough=.21, metal=1., c=(1., .66, .24), relief=1), 'marble': dict(rough=.25, pic=2), 'glass': dict(rough=.3, c=(.02, .02, .02), glow=1), 'silk': dict(rough=.8, pic=1), 'wood': dict(rough=.4, pic=2), 'silver': dict(rough=.2, metal=1., c=(.86, .87, .9)), 'fresco': dict(rough=.6, pic=2)}
T = lambda u, y, d: np.array([d, y, -u]); I = lambda u, y, d: np.array([u, y, d]); W1 = (1, 1, 1)
BX = lambda g, w, h, d, u, y, dd, mat=PLASTER, b=.12, T=T: boxT(g, T, w, h, d, u, y, dd, mat, b, W1)

def frame(g, u, y, w, h, d=0, r=.22, T=T, mat=GOLD, red=True):   # a panel on the wall: a golden moulding, inside it a thin red line
    for s in (-1, 1): BX(g, r * 2, h, r * 2, u + s * (w / 2 - r), y, d + r * .6, mat, r * .6, T); BX(g, w, r * 2, r * 2, u, y + s * (h / 2 - r), d + r * .6, mat, r * .6, T)
    if red:
        for s in (-1, 1): BX(g, .22, h - 2.2, .1, u + s * (w / 2 - 1.1), y, d + .06, SILK, 0, T); BX(g, w - 2.2, .22, .1, u, y + s * (h / 2 - 1.1), d + .06, SILK, 0, T)
def scroll(g, T, u, y, d, s, turn=1, up=1, r=.17):            # a rolled tendril with leaves on its back
    P = [T(u + turn * s * (1 - .86 * k) * math.cos(k * 10.5 - .3), y + up * s * (1 - .86 * k) * math.sin(k * 10.5 - .3), d + .12 * math.sin(k * 5)) for k in np.linspace(0, 1, D(26, 10))]; tube(g, P, r * 1.25, GOLD, 6, r * .8, W1)
    ballT(g, T, u, y, d + .1, r * 1.9)
    if not LOW:
        for k in (.05, .16, .27, .4):
            a = k * 10.5 - .3; q = s * (1 - .86 * k); c = np.array([u + turn * q * math.cos(a), y + up * q * math.sin(a)]); o = np.array([turn * math.cos(a + .5), up * math.sin(a + .5)]); n = np.array([-o[1], o[0]]); lf = [c + o * h * s * .42 * (1 - k * .8) + n * w * s * .12 for h, w in ((0, -1), (.5, -1.3), (1, 0), (.5, 1.3), (0, 1))]; plate(g, [tuple(p) for p in lf], [], d - .1, d + .12, T, GOLD, W1)
def ballT(g, T, u, y, d, r, mat=GOLD): o = M(); lathe(o, [(r * math.sin(a) + 1e-3, -r * math.cos(a)) for a in np.linspace(0, PI, D(7, 5))], 0, 0, 0, mat, D(10, 6), col=W1); g.put(o, lambda p: T(u + p[0], y + p[1], d + p[2]))
def shell(g, T, u, y, d, r, n=7, mat=GOLD):                    # a fan of leaves
    for i in range(n): a = PI * (i + .5) / n; c, s = math.cos(a), math.sin(a); q = [(u + r * h * c - w * r * s, y + r * h * s + w * r * c) for h, w in ((.12, -.05), (.7, -.17), (1, 0), (.7, .17), (.12, .05))]; plate(g, q, [], d - .1, d + .25, T, mat, W1)
    ballT(g, T, u, y + r * .08, d + .2, r * .2, mat)
def beads(g, T, u0, u1, y, d, r=.2, step=.75, mat=GOLD):
    n = max(1, round((u1 - u0) / D(step, step * 3.4))); [ballT(g, T, u0 + (i + .5) * (u1 - u0) / n, y, d, r, mat) for i in range(n)]
def eggs(g, T, u0, u1, y, d, h=.9, step=1.0):                 # egg and dart
    n = max(1, round((u1 - u0) / D(step, step * 2)))
    for i in range(n): u = u0 + (i + .5) * (u1 - u0) / n; o = M(); lathe(o, [(.02, -h * .5), (h * .3, -h * .3), (h * .4, 0), (h * .3, h * .35), (.02, h * .5)], 0, 0, 0, GOLD, 8, col=W1); g.put(o, lambda p: T(u + p[0], y + p[1], d + p[2] * .7))
def bracket(g, T, u, y, d, w, h, out, mat=GOLD):              # an S that carries: tall h, reaching out by `out`
    q = [(0, 0), (0, -h)] + [(out * .28 * (1 + .6 * math.sin(k * PI)), -h + h * .45 * k) for k in np.linspace(0, 1, 6)] + [(out * (.35 + .65 * k ** 1.4), -h * .5 + h * .34 * k) for k in np.linspace(0, 1, 6)] + [(out, 0)]; plate(g, q, [], -w / 2, w / 2, lambda a, b, c: T(u + c, y + b, d + a), mat, W1, back=True); [ballT(g, T, u, y - h * .26, d + out * .72, w * .52, mat), ballT(g, T, u, y - h * .86, d + out * .3, w * .42, mat)]
def pilaster(g, T, u, y0, h, w, d=.6, mat=GOLD, flutes=True):
    BX(g, w * 1.35, w * .7, d * 1.8, u, y0 + w * .35, d * .7, mat, .1, T); BX(g, w, h - w * 2, d, u, y0 + w * .7 + (h - w * 2) / 2, d / 2, PLASTER if flutes == 2 else mat, .1, T)
    if flutes == 1: [BX(g, w * .13, h - w * 3, .16, u + k * w * .27, y0 + w * .7 + (h - w * 2) / 2, d + .02, mat, .05, T) for k in (-1, 0, 1)]
    if flutes == 2: frame(g, u, y0 + w * .7 + (h - w * 2) / 2, w * .8, h - w * 2.6, d, .1, T, GOLD, False)
    y = y0 + h - w * 1.3; BX(g, w * 1.1, w * .16, d * 1.4, u, y, d * .6, GOLD, .05, T); shell(g, T, u, y + .1, d + .1, w * .62, 5); [scroll(g, T, u + s * w * .5, y + w * .75, d + .25, w * .3, s, 1, .09) for s in (-1, 1)]; BX(g, w * 1.5, w * .22, d * 2, u, y + w * 1.15, d * .8, GOLD, .06, T)

def low():
    g = M(); door = [(-3.4, F), (3.4, F), (3.4, 14.5), (-3.4, 14.5)]; plate(g, [(-L / 2, F), (L / 2, F), (L / 2, B), (-L / 2, B)], [door], -1, 0, T, PLASTER, W1)
    # a door of dark wood with a red curtain drawn aside, panels, a skirting of red marble
    BX(g, 6.8, 19.6, .4, 0, F + 9.8, -.8, WOOD); [BX(g, 2.6, h, .3, s * 1.6, y, -.55, WOOD, .2) for s in (-1, 1) for h, y in ((5.4, -1), (9.2, 7.8))]; [frame(g, s * 1.6, y, 2.7, h, -.5, .08, red=False) for s in (-1, 1) for h, y in ((5.6, -1), (9.4, 7.8))]
    for s in (-1, 1): BX(g, 1., 19.6, 1.1, s * 3.8, F + 9.8, .3, GOLD, .25); BX(g, 3.2, 3.4, .7, s * 5.9, F + 1.7, .3, MARBLE, .2); BX(g, 3.2, .5, .9, s * 5.9, F + 3.6, .35, GOLD); frame(g, s * 5.9, 7.6, 3, 17, 0, .16)
    BX(g, 9.6, 1.1, 1.8, 0, 15, .6, GOLD, .25); eggs(g, T, -4.4, 4.4, 14.2, 1.1, .7); shell(g, T, 0, 15.7, .5, 2.3, 9); [scroll(g, T, s * 3.1, 16.7, .5, .95, s, 1) for s in (-1, 1)]
    # the balcony from below: coffers between golden beams, brackets, small lamps; its front
    BX(g, 13.4, 1.0, L, 0, 0, 0, PLASTER, 0, lambda u, y, d: np.array([6.6 + u, B + .1 + y, d])); 
    for k in range(3):
        for j in range(2): x, z = 3.0 + j * 4.6, (k - 1) * 5; c = lambda u, y, d, x=x, z=z: np.array([x + u, B - .4 - d, z + y]); frame(g, 0, 0, 4.2, 4.4, 0, .26, c, GOLD, False); BX(g, 3.4, 3.6, .1, 0, 0, .02, FRESCO, 0, c); disc(g, c, 0, 0, .05, .85, GOLD)
    BX(g, 12.8, 1.5, 1.6, 0, 0, 0, GOLD, .2, lambda u, y, d: np.array([6.4 + u, B - 1 + y, 7.5 + d])) ; BX(g, 12.8, 1.5, 1.6, 0, 0, 0, GOLD, .2, lambda u, y, d: np.array([6.4 + u, B - 1 + y, -7.5 + d])); BX(g, L, 2.1, 1.8, 0, B - 1.2, 11.2, GOLD, .3); eggs(g, T, -L / 2, L / 2, B - .5, 12.3, .9)
    for u in (-L / 2 + .7, L / 2 - .7): bracket(g, T, u, B - 1.8, .1, 1.2, 6, 5.6)
    BX(g, L, .7, 2, 0, B + .35, 12.6, GOLD, .2); beads(g, T, -L / 2, L / 2, B + .95, 13.5, .22); BX(g, L, 4.2, .9, 0, B + 2.6, 12.5, PLASTER, 0); BX(g, L, .6, 2, 0, B + 5.0, 12.6, GOLD, .2); BX(g, L, .7, 2.2, 0, B + 5.7, 12.5, SILK, .3); P = lambda u, y, d: T(u, y, 12.98 + d)
    for s in (-1, 1): BX(g, 1.5, 4.6, 1.6, s * (L / 2 - .75), B + 2.7, 12.7, GOLD, .2); disc(g, P, s * (L / 2 - .75), B + 2.7, .5, .6)
    frame(g, 0, B + 2.7, 12.2, 3.9, 0, .17, P, GOLD, False); shell(g, P, 0, B + 1.6, .05, 1.75, 9); [(scroll(g, P, s * 2.9, B + 2.6, .1, 1.25, s, 1), scroll(g, P, s * 4.9, B + 2.9, .1, .95, -s, -1)) for s in (-1, 1)]; return g
def mid():
    g = M(); y0, y1 = B, 58; hole = [(-3.1, B + .5), (3.1, B + .5), (3.1, B + 15.5), (-3.1, B + 15.5)]; plate(g, [(-L / 2, y0), (L / 2, y0), (L / 2, y1), (-L / 2, y1)], [hole], -1, 0, T, PLASTER, W1)
    BX(g, 6.2, 15, .3, 0, B + 8, -.8, WOOD); BX(g, .5, 15, .5, 0, B + 8, -.5, WOOD)
    for s in (-1, 1): [(BX(g, 2.1, 3.6, .1, s * 1.6, y, -.6, MARBLE, 0), frame(g, s * 1.6, y, 2.3, 3.8, -.62, .09, red=False)) for y in (B + 5.2, B + 9.2, B + 13.2)]; BX(g, 2.1, 2.4, .3, s * 1.6, B + 1.9, -.6, WOOD, .2); BX(g, 1.2, 15.6, 1, s * 3.7, B + 7.9, .3, PLASTER, .2); BX(g, .3, 15.6, .4, s * 3.05, B + 7.9, .6, GOLD, .1); BX(g, .3, 15.6, .4, s * 4.35, B + 7.9, .6, GOLD, .1); bracket(g, T, s * 3.7, B + 17.4, .3, .9, 3, 1.7)
    BX(g, 10.4, 1, 2.6, 0, B + 17.9, .9, GOLD, .25); eggs(g, T, -4.8, 4.8, B + 17, 1.3, .7); plate(g, [(-4.9, B + 18.4), (4.9, B + 18.4), (0, B + 21.7)], [], 0, 1.2, T, PLASTER, W1); shell(g, T, 0, B + 18.7, 1.2, 1.7, 7); [slant(g, T, (s * 5.5, B + 18.4), (0, B + 22.1), .75, 2.5) for s in (-1, 1)]
    for s in (-1, 1): frame(g, s * 6., B + 9, 1.9, 16, 0, .12); frame(g, s * 5.9, B + 27.5, 2.2, 11.5, 0, .12)   # narrow fields beside door and muse
    frame(g, 0, B + 28.2, 8.8, 10, 0, .16); pilaster(g, T, -L / 2, B, 32.6, 1.5, .5); pilaster(g, T, L / 2, B, 32.6, 1.5, .5)
    for s in (-1, 1): o = [T(s * 6., B + 11, .2), T(s * 6., B + 10.6, 1.3), T(s * 6., B + 11.6, 1.9)]; tube(g, o, .16, GOLD, 6, None, W1); q = M(); lathe(q, [(.1, 0), (.34, .2), (.42, .7), (.24, 1.3), (.06, 1.6)], 0, 0, 0, GLASS, 10); g.put(q, lambda p, s=s: T(s * 6. + p[0], B + 11.7 + p[1], 1.9 + p[2]))
    BX(g, L, 2.6, 1.4, 0, 55.4, .7, GOLD, .2); beads(g, T, -L / 2, L / 2, 54, 1.3, .28, .9); n = D(8, 5); [scroll(g, lambda u, y, d: T(u, y, 1.4 + d), (i + .5) * L / n - L / 2, 55.4, .1, .8, 1 if i % 2 else -1, 1, .12) for i in range(n)]
    n = D(9, 5); [bracket(g, T, (i + .5) * L / n - L / 2, 58, 1, .75, 1.5, 2.3) for i in range(n)]; BX(g, L, .9, 4.4, 0, 58.3, 1.9, GOLD, .2); return g
def high():
    g = M(); y0, y1 = 58, 93; w, h, yb = 8, 24.5, 63; q = arch(w, yb, h); plate(g, [(-L / 2, y0), (L / 2, y0), (L / 2, y1), (-L / 2, y1)], [q], -1.6, 0, T, PLASTER, W1)
    for a, b, d, m in ((w + 1.1, w, .5, GOLD), (w + 3.4, w + 1.1, .3, PLASTER), (w + 4.0, w + 3.4, .7, GOLD)): e = arch(a, yb - .2, h + (a - w) / 2 + .2); i = arch(b, yb - .1, h + (b - w) / 2 + .1); plate(g, e, [i] if b > w else [q], 0, d, T, m, W1)
    BX(g, .4, h, .4, 0, yb + h / 2, -1, GOLD, .1); [BX(g, w, .35, .4, 0, y, -1, GOLD, .1) for y in (yb + 8, yb + 16.5, yb + h - 4)]; BX(g, 13, 2.6, .8, 0, 60.6, .3, PLASTER, .1); frame(g, 0, 60.7, 11.6, 2.4, .7, .13, red=False); beads(g, T, -5, 5, 60.7, .8, .3, 1.2); BX(g, 13, .6, 1.8, 0, 62.4, .7, GOLD)
    shell(g, T, 0, yb + h + .2, .6, 1.8, 7); [pilaster(g, T, s * L / 2, 59, 33, 1.9, .8) for s in (-1, 1)]; [disc(g, T, s * 5.4, yb + h + 1, .1, 1.0) for s in (-1, 1)]
    # the great cornice: eggs, brackets, a coving of leaves up to the ceiling
    BX(g, L, 1.4, 1.8, 0, 92.6, .9, GOLD, .2); eggs(g, T, -L / 2, L / 2, 93.7, 1.7, 1.1, 1.2); n = D(8, 5); [bracket(g, T, (i + .5) * L / n - L / 2, 97, .8, 1.0, 2.7, 4) for i in range(n)]; [disc(g, T, i * L / n - L / 2 + .001, 95.7, .9, .75) for i in range(1, n)]; BX(g, L, 3.4, 1, 0, 95.6, .4, FRESCO, 0); BX(g, L, 1, 6.4, 0, 97.4, 3, GOLD, .2); beads(g, T, -L / 2, L / 2, 96.7, 5.9, .25, .9); BX(g, L, 1, 7.6, 0, 98.4, 3.6, GOLD, .25); return g
def ceiling():                                                # looking down at y 100; three oval openings to the stars in deep golden frames, painted fields between
    g = M(); W = 112; Y = 99.2; C = lambda u, v, d: np.array([u, Y - d, v]); ov = lambda x, a, b, n: [(x + a * math.cos(t), b * math.sin(t)) for t in np.linspace(0, TAU, n, endpoint=False)]; n = D(56, 20); X = ((0, 34.2), (-34.2, 29), (34.2, 29))
    plate(g, [(-W / 2, -L / 2), (W / 2, -L / 2), (W / 2, L / 2), (-W / 2, L / 2)], [ov(x, w * .42, 5.1, n) for x, w in X], -1, 0, C, GOLD, W1, back=True)
    for x, w in X:
        for a, dd, m in ((.0, 1.5, GOLD), (.75, .9, PLASTER), (1.1, 1.3, GOLD)): plate(g, ov(x, w * .42 + a + .6, 5.1 + a * .55 + .3, n), [ov(x, w * .42 + a, 5.1 + a * .55, n)], 0, dd, C, m, W1)
        k = D(44, 12); [ballT(g, C, x + (w * .42 + .95) * math.cos(t), 5.55 * math.sin(t), 1.1, .22) for t in np.arange(k) / k * TAU]
        for sx in (-1, 1):
            for sy in (-1, 1): u, v = x + sx * w * .405, sy * 4.9; q = [(u + sx * 1.5, v + sy * 1.3), (u - sx * 4.6, v + sy * 1.3), (u + sx * 1.5, v - sy * 2.2)]; plate(g, q, [], 0, .25, C, FRESCO, W1); disc(g, C, u + sx * .35, v + sy * .45, .2, .8); scroll(g, C, u - sx * 2.2, v + sy * .75, .3, .5, sx, sy, .09)
    for v in (-L / 2, L / 2):                                 # the great beams across, half of each in every bay
        BX(g, W, 1.0, 3.2, 0, v - np.sign(v) * .5, 1.6, GOLD, .15, C); m = D(56, 16); [ballT(g, C, (i + .5) * W / m - W / 2, v - np.sign(v) * .1, 3.2, .42) for i in range(m)]; BX(g, W, .7, .8, 0, v - np.sign(v) * 1.3, .4, GOLD, .15, C); m = D(74, 16); [BX(g, .8, .5, .8, (i + .5) * W / m - W / 2, v - np.sign(v) * 1.2, 1.2, GOLD, .05, C) for i in range(m)]
    for x in (-51, -18.4, 18.4, 51): BX(g, 2.4, L, 2.4, x, 0, 1.2, GOLD, .2, C); [ballT(g, C, x, i * 1.5 - 6.75, 2.45, .4) for i in range(10)]; o = M(); lathe(o, [(2.0, 0), (2.1, .6), (1.4, 1.2), (1.5, 1.7), (.8, 2.6), (.5, 3.6), (.05, 4.3)], 0, 0, 0, GOLD, 16, col=W1); g.put(o, lambda p, x=x: np.array([x + p[0], Y - 2.4 - p[1], L / 2 + p[2]]))
    return g
def organ():                                                  # a temple's front with three fields of silver pipes, the wall behind the orchestra; the clock's place at y 69 stays free (hall.js draws it)
    g = M(); W = 112; P = I; plate(g, [(-W / 2, F), (W / 2, F), (W / 2, 58), (-W / 2, 58)], [], -9, -8, P, PLASTER, W1); [BX(g, 2, 64, 10, s * (W / 2 + .6), 27, -4.6, PLASTER, 0, P) for s in (-1, 1)]; BX(g, W + 2, 1.2, 10, 0, 58.3, -4.2, GOLD, .1, P); BX(g, W, 13.6, 7, 0, F + 6.8, -4.5, PLASTER, 0, P); BX(g, W, 1.2, 8.4, 0, 9, -4.6, GOLD, .25, P); eggs(g, P, -W / 2, W / 2, 8, -.7, .9, 1.3); BX(g, W, 2.4, .8, 0, F + 1.2, -.8, MARBLE, .2, P)
    for i in range(9): x = (i - 4) * 12.2; frame(g, x, 2.8, 9.6, 8.2, -1, .2, P); disc(g, P, x, 2.8, -1, 1.5); [scroll(g, P, x + s * 2.9, 2.8, -.9, 1.3, s, 1, .14) for s in (-1, 1)]; pilaster(g, P, x + 6.1, F + 2.2, 11, 1.2, .5) if 0 else BX(g, 1.2, 11, .6, x + 6.1, 3, -.9, GOLD, .2, P)
    # the second balcony over it, its front of open golden work, and what stands on it
    BX(g, 76, 7.6, 8, 0, 13.6, -4.6, PLASTER, 0, P); BX(g, 77, .8, 9.2, 0, 17.7, -4.6, GOLD, .2, P); BX(g, 77, .7, 9.2, 0, 10.2, -4.6, GOLD, .2, P); beads(g, P, -38, 38, 17, .1, .26, 1.0)
    for i in range(7): x = (i - 3) * 10.8; frame(g, x, 13.8, 9.4, 5.4, -.6, .18, P, red=False); shell(g, P, x, 12.2, -.5, 2.4, 9); [scroll(g, P, x + s * 3.2, 13.7, -.4, 1.3, s, 1) for s in (-1, 1)]
    top = 48; bays = ((-23, 15, 17), (0, 21, 23), (23, 15, 17))
    BX(g, 66, 32, 1, 0, 33, -7.6, WOOD, 0, P)
    for x, w, n in bays:
        for i in range(n):
            u = (i - (n - 1) / 2) / ((n - 1) / 2); r = w / n * .47; h = (24.5 if n < 20 else 26) * (1 - .22 * (1 - abs(u)) ** 1.1 if n < 20 else 1 - .2 * abs(u)); X = x + u * (w / 2 - r); y = 19.4; z = -5.4 + (0 if n < 20 else 1.1 * math.sqrt(max(0, 1 - u * u)))
            lathe(g, [(r * .28, 0), (r, 3.2), (r, 3.4), (r, h), (r * .82, h + .02)], X, y, z, SILVER, 14, col=W1); BX(g, r * 1.1, r * 1.5, .3, X, y + 4.2, z + r * .93, WOOD, 0, P); plate(g, [(X - r * .55, y + 3.6), (X + r * .55, y + 3.6), (X, y + 3.0)], [], 0, .12, lambda a, b, d, z=z, r=r: np.array([a, b, z + r + d - .02]), GOLD, W1)
        BX(g, w + .6, 1, 2.6, x, 18.7, -5, GOLD, .2, P); [scroll(g, P, x + s * (w / 2 - 1.8 - k * 2.6), 45.9 - k * .5, -4.1, 1.5 - k * .35, -s, -1, .2) for s in (-1, 1) for k in range(3)]; shell(g, P, x, 44.6, -4.1, 2.4, 9); BX(g, w, 1, 1, x, 47.6, -4.2, GOLD, .2, P)
    for x in (-32.2, -13.2, 13.2, 32.2):                      # double pilasters, white and gold, with a golden column before each
        BX(g, 4.4, 31, 3.4, x, 33, -5.4, PLASTER, .2, P); frame(g, x, 33, 4, 29, -3.7, .16, P, red=False); o = M(); column(o, 0, 18.2, 0, .95, 29.6); g.put(o, lambda p, x=x: np.array([x + p[0], p[1], -2 + p[2]]))
    BX(g, 72, 2.2, 6.2, 0, 49.1, -4, GOLD, .3, P); BX(g, 71, 2.4, 5.6, 0, 51.2, -4.2, PLASTER, 0, P); n = 24; [scroll(g, P, (i + .5) * 70 / n - 35, 51.2, -1.3, .95, 1 if i % 2 else -1, 1, .14) for i in range(n)]; BX(g, 74, 1.2, 8, 0, 53, -3.8, GOLD, .25, P); eggs(g, P, -36, 36, 52, -.7, .8, 1.2)
    # its flat gable, whose peak ends under the clock
    plate(g, [(-20, 53.6), (20, 53.6), (0, 59.4)], [], -7, -1.6, P, PLASTER, W1); [slant(g, lambda u, y, d: P(u, y, d - 7), (s * 21.4, 53.6), (0, 59.9), 1.1, 7.2) for s in (-1, 1)]; shell(g, P, 0, 54, -1.5, 4, 11); [scroll(g, P, s * (6.3 + k * 3.4), 54.9 - k * .1, -1.5, 1.5 - k * .4, s, 1, .18) for s in (-1, 1) for k in range(3)]
    for s in (-1, 1): urn(g, s * 34, 53.6, -3, 1.1); urn(g, s * 25, 53.6, -3, .9)
    # the wall beside it, framed
    for s in (-1, 1): frame(g, s * 46, 33, 15, 42, -8, .3, P); disc(g, P, s * 46, 40, -8, 4); [scroll(g, P, s * 46 + k * 4.4, 28, -7.8, 2.4, k, 1, .24) for k in (-1, 1)]; shell(g, P, s * 46, 22, -7.8, 4.4, 9)
    lathe_clock(g); return g
def lathe_clock(g):                                           # a golden wreath for the clock
    q = M(); lathe(q, [(8.6, 0), (9.4, .5), (9.6, 1.1), (9, 1.6), (8.2, 1.3), (7.6, 1.7), (7.0, 1.2), (6.9, .3)], 0, 0, 0, GOLD, 56, col=W1); lathe(q, [(6.9, .3), (.01, .3)], 0, 0, 0, FRESCO, 40, col=(.25, .3, .5)); g.put(q, lambda p: np.array([p[0], 69 - p[2], .6 + p[1]]))
    for i in range(D(28, 14)): a = i / D(28, 14) * TAU; c, s = math.cos(a), math.sin(a); shell(g, lambda u, y, d, c=c, s=s: np.array([(9.4 + y) * c - u * s, 69 + (9.4 + y) * s + u * c, 1 + d]), 0, 0, 0, 1.7 if i % 2 else 2.4, 5)
def seat():                                                   # what a caryatid stands on: red marble and gold, 7.2 high
    g = M(); y = F; box(g, 4.8, 1, 4.8, 0, y + .5, 0, MARBLE, .15, W1); box(g, 4.4, .5, 4.4, 0, y + 1.2, 0, GOLD, .15, W1); box(g, 3.7, 4.4, 3.7, 0, y + 3.6, 0, MARBLE, .1, W1); box(g, 4.5, .5, 4.5, 0, y + 6.0, 0, GOLD, .15, W1); box(g, 4.9, .8, 4.9, 0, y + 6.7, 0, GOLD, .2, W1)
    for k in range(4): c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; q = lambda u, v, d, c=c, s=s: np.array([(1.86 + d) * c - u * s, v, (1.86 + d) * s + u * c]); frame(g, 0, y + 3.6, 3.3, 4, 0, .13, q, GOLD, False); shell(g, q, 0, y + 2.6, 0, 1.3, 7); [scroll(g, q, t * .85, y + 4.6, .05, .45, t, 1, .08) for t in (-1, 1)]
    return g

def pics():
    f = fbm(S, 4, 1); fine = fbm(S, 32, 9); sv = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{TMP}/room-{n}.png'); y, x = np.mgrid[0:S, 0:S] / S
    sv(np.stack([.97 + .05 * (f - .5) + .03 * (fine - .5)] * 3, -1) * [1, .955, .86], 'plaster'); sv(normal(fine * .4 + f * .5, 1.0), 'plaster-n')
    leaf = np.random.default_rng(3).random((8, 8)); c = np.kron(leaf, np.ones((64, 64))); seam = np.minimum((x * 8) % 1, (y * 8) % 1) < .03; sv(normal(fbm(S, 24, 5) * .9 + fbm(S, 6, 8) * 1.6 + seam * .1, .45), 'gold-n')
    v = np.abs(fbm(S, 5, 21) - .5); vein = np.exp(-(v / .012) ** 2); m = .2 + .3 * fbm(S, 8, 31); sv(np.stack([m * .95 + .4 * vein, m * .22 + .3 * vein, m * .16 + .24 * vein], -1), 'marble')
    p = np.zeros((S, S))                                      # damask
    for i in range(2):
        for j in range(3):
            for k in range(2): cx, cy = (i + .5 * (k)) / 2, (j + .5 * k) / 3 * 1.; dx = np.abs((x - cx + .5) % 1 - .5) * 6; dy = ((y - cy + .5) % 1 - .5) * 6; r = np.hypot(dx, dy); a = np.arctan2(dx, dy); p = np.maximum(p, (r < .8 + .28 * np.cos(a * 5)) * 1. - (r < .34 + .1 * np.cos(a * 7)) * .8)
    sv(np.stack([.40 + .22 * p, .035 + .05 * p, .03 + .04 * p], -1) * (.9 + .2 * fine[..., None]), 'silk'); sv(normal(p * .6 + fine * .5, 1.4), 'silk-n')
    g = fbm(S, 3, 41); gr = .5 + .5 * np.sin((x * 9 + g * 5) * TAU); sv(np.stack([.17 + .09 * gr, .075 + .045 * gr, .035 + .02 * gr], -1), 'wood')
    cl = fbm(S, 3, 51); sv(np.stack([.10 + .30 * cl ** 2, .19 + .34 * cl ** 2, .36 + .32 * cl], -1), 'fresco'); sv(np.stack([np.ones((64, 64)), np.full((64, 64), .72), np.full((64, 64), .36)], -1), 'glass')
if __name__ == '__main__': pics(); build((('Low', low), ('Mid', mid), ('High', high), ('Ceiling', ceiling), ('Organ', organ), ('Seat', seat)), LOOK, 'room', 8, 4, .5)
