# Draws the app icons of the mini-games (android/games/src/<game>/res/mipmap-*):
#   python3 android/tools/game-icons.py android/games/src
# All in dots on the night ground, like Pointella's own: Brawl a fist that hits, Racer a dart flying through its gates,
# Relic Dealer an old amphora with a crack that glows. And Pointella Assets (android/store): a stack of three rounds.
import math, os, sys
from PIL import Image, ImageDraw
root = sys.argv[1]
BLUE, NIGHT, GOLD, WHITE = (64, 140, 255), (10, 14, 31), (255, 209, 102), (255, 250, 235)
MINT, ROSE, LILAC, SKY = (94, 240, 160), (255, 79, 163), (179, 136, 235), (79, 209, 255)

def mix(a, b, k):
    return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))

class Pen:                                   # places from -0.5 to 0.5, y down
    def __init__(self, N, disc):
        S = N * 4
        self.S, self.N, self.k = S, N, S * (1.0 if disc else 0.68)   # the adaptive foreground keeps to the middle
        self.im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im)
        if disc: self.d.ellipse([0, 0, S - 1, S - 1], fill=NIGHT + (255,))
    def dot(self, x, y, r, col, a=255):
        c, k = self.S / 2, self.k
        self.d.ellipse([c + (x - r) * k, c + (y - r) * k, c + (x + r) * k, c + (y + r) * k], fill=tuple(col) + (a,))
    def ring(self, x, y, rx, ry, n, r, col, a=255):
        for i in range(n):
            t = 2 * math.pi * i / n
            self.dot(x + rx * math.cos(t), y + ry * math.sin(t), r, col, a)
    def fill(self, colour, step=0.036, r=0.0155):   # a grid of dots; colour(x, y) -> None or a colour
        row = 0
        y = -0.42
        while y <= 0.42:
            x = -0.42 + (step / 2 if row % 2 else 0)
            while x <= 0.42:
                col = colour(x, y)
                if col: self.dot(x, y, r, col)
                x += step
            y += step * 0.866; row += 1
    def done(self):
        return self.im.resize((self.N, self.N), Image.LANCZOS)

def brawl(p):
    for i in range(16):                      # the hit behind it
        t = 2 * math.pi * i / 16
        for j in range(4 if i % 2 else 3):
            q = 0.325 + j * 0.037
            p.dot(q * math.cos(t), q * math.sin(t), 0.0125 - j * 0.0018, GOLD if i % 2 else ROSE)
    s, r = 0.0345, 0.0152
    for f in range(4):                       # four fingers, seen from the front: three dots wide, the middle ones higher
        x0, y0 = -0.232 + f * 0.121, -0.2 + (0.022, 0, 0.004, 0.03)[f]
        for i in range(8):
            for j in range(3):
                if i in (0, 7) and j != 1: continue
                light = 0.8 - abs(i - 2) * 0.24 - (0.12 if j == 2 else 0)
                p.dot(x0 + j * s, y0 + i * s, r, mix(mix(SKY, BLUE, i / 9), WHITE, max(0, light)))
    for i in range(3):                       # the thumb across them
        for j in range(9):
            if i != 1 and j in (0, 8): continue
            p.dot(-0.105 + j * s, 0.092 + i * s - j * 0.0035, r, mix(BLUE, WHITE, (0.75, 0.5, 0.25)[i]))
    for i in range(2):                       # the wrist
        for j in range(9): p.dot(-0.142 + j * s, 0.212 + i * s, r, mix(BLUE, NIGHT, 0.25 + 0.2 * i))

def race(p):
    for i, (q, col) in enumerate([(0.11, LILAC), (0.2, SKY), (0.315, MINT)]):   # gates, the near one biggest
        p.ring(0.1 - i * 0.05, -0.12 + i * 0.05, q, q, 16 + i * 8, 0.0095 + i * 0.0045, col, 170 + i * 42)
    ux, uy = 0.55, -0.835                    # the way it flies: away, up to the right
    n = math.hypot(ux, uy); ux, uy = ux / n, uy / n
    cx, cy = -0.06, 0.09
    def at(a, b): return cx + ux * a - uy * b, cy + uy * a + ux * b
    for i in range(12):                      # its trail
        x, y = at(-0.17 - i * 0.026, 0.0)
        p.dot(x, y, 0.017 - i * 0.0011, mix(GOLD, ROSE, i / 11), 255 - i * 14)
    for i in range(13):                      # the dart: rows from the nose to the wings
        a = 0.2 - i * 0.03
        half = i * 0.0135
        m = max(0, round(half / 0.03))
        for j in range(-m, m + 1):
            x, y = at(a - abs(j) * 0.008, j * 0.031)
            p.dot(x, y, 0.0152, WHITE if j == 0 else mix(WHITE, BLUE, min(0.8, 0.25 + abs(j) * 0.16)))

def relic(p):
    p.ring(0, 0, 0.425, 0.425, 44, 0.007, BLUE, 170)
    crack = [(-0.03, -0.12), (0.035, -0.045), (-0.02, 0.02), (0.045, 0.1), (0.0, 0.17)]
    def near(x, y):
        best = 9
        for (ax, ay), (bx, by) in zip(crack, crack[1:]):
            t = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
            best = min(best, math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
        return best
    def width(y):                            # half as wide as the jar is at y
        if -0.335 <= y < -0.29: return 0.115
        if -0.29 <= y < -0.185: return 0.062
        if -0.185 <= y < 0.24: return 0.062 + 0.143 * math.sin(math.pi * min(1, (y + 0.185) / 0.425) ** 0.8) ** 0.8
        if 0.24 <= y < 0.32: return 0.062 + (y - 0.24) * 0.55
        return 0
    BRONZE, DARK = (226, 150, 74), (120, 66, 40)
    def jar(x, y):
        w = width(y)
        if w and abs(x) <= w:
            if near(x, y) < 0.021: return (190, 255, 235)
            if -0.135 < y < -0.1 or 0.125 < y < 0.16: return GOLD
            return mix(mix(BRONZE, WHITE, 0.35), DARK, max(0, min(1, (x / w + 0.6) / 1.6)))
        for s in (-1, 1):                    # the handles
            if s * x > 0 and abs(math.hypot((x - s * 0.095) / 0.09, (y + 0.17) / 0.105) - 1) < 0.17: return mix(BRONZE, DARK, 0.2 if s < 0 else 0.6)
        return None
    p.fill(jar, 0.0325, 0.0142)

def store(p):                                # one store for all: three rounds stacked, seen from a little above, each full of dots
    for lay, col in ((2, LILAC), (1, SKY), (0, MINT)):   # the lowest first
        cy, rx, ry = -0.19 + lay * 0.17, 0.27, 0.095
        c, z = p.S / 2, p.k                  # solid: nothing of the one below shows through it
        for y in (cy, cy + 0.1): p.d.ellipse([c - rx * z, c + (y - ry) * z, c + rx * z, c + (y + ry) * z], fill=NIGHT + (255,))
        p.d.rectangle([c - rx * z, c + cy * z, c + rx * z, c + (cy + 0.1) * z], fill=NIGHT + (255,))
        for k in range(3):                   # its side
            for i in range(19):
                t = math.pi * i / 18
                p.dot(rx * math.cos(t), cy + 0.03 + k * 0.034 + ry * math.sin(t), 0.0135, mix(mix(BLUE, col, 0.45), NIGHT, 0.12 + abs(i - 6) * 0.045))
        for q in range(4):                   # its top
            n = max(1, round(q * 8.6))
            for i in range(n):
                t = 2 * math.pi * i / n
                p.dot(rx * q / 3 * math.cos(t), cy + ry * q / 3 * math.sin(t), 0.0155, mix(col, WHITE, 0.5 - q * 0.13))

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for game, draw in (('brawl', brawl), ('race', race), ('relic', relic), ('../../store/src/main', store)):
    for name, m in dens.items():
        at = os.path.join(root, game, 'res', 'mipmap-' + name); os.makedirs(at, exist_ok=True)
        for file, size, disc in (('ic_launcher.png', 48, True), ('ic_launcher_foreground.png', 108, False)):
            p = Pen(int(size * m), disc); draw(p); p.done().save(os.path.join(at, file))
