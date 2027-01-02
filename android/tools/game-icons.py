# Draws the app icons of the mini-games and the tools (android/games/src/<game>/res/mipmap-*):
#   python3 android/tools/game-icons.py android/games/src
# All in dots on the night ground, like Pointella's own: Brawl a fist that hits, Racer a dart flying through its gates,
# Relic Dealer an old amphora with a crack that glows. The tools stand in a ring of dots with a bright grip on it, like the dial
# a thing in hand has in a workshop (ui/workshop.js): a ship, a dressed figure, a galaxy, a star system, a captain's chair,
# two people talking, a face with its points, lips, a piece of film. And Pointella Assets (android/store): a stack of three rounds. And
# Pointella Launcher (android/launcher): four tiles, one of them lit, with a play sign.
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

# ---- the tools: the dial of a workshop round what each one shapes ----
AMBER = GOLD
def dial(p, col=BLUE):              # a ring of dots, lit up to its grip
    n = 40
    for i in range(n):
        t = -math.pi * 0.5 + 2 * math.pi * i / n
        p.dot(0.43 * math.cos(t), 0.43 * math.sin(t), 0.0095, mix(col, NIGHT, 0.1 if i <= n * 0.3 else 0.55))
    t = -math.pi * 0.5 + 2 * math.pi * 0.3
    p.dot(0.43 * math.cos(t), 0.43 * math.sin(t), 0.034, mix(col, WHITE, 0.55))

def oval(cx, cy, rx, ry):
    return lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1

def ship(p):
    dial(p)
    def hull(x, y):                          # from above, nose up: a slim body, swept wings, two engines
        a = abs(x)
        if -0.31 <= y <= 0.2 and a <= 0.022 + 0.055 * min(1, (y + 0.31) / 0.2):
            if -0.14 < y < -0.04 and a < 0.03: return AMBER
            return mix(WHITE, BLUE, min(0.75, a * 7 + 0.1))
        if 0.08 <= a <= 0.29 and -0.06 + a * 0.75 <= y <= 0.13 + a * 0.28: return mix(SKY, BLUE, min(1, a * 3.4))
        if 0.05 < a < 0.12 and 0.21 <= y < 0.29: return MINT
        return None
    p.fill(hull, 0.0335, 0.0145)

def character(p):
    dial(p, col=LILAC)
    head = oval(0, -0.215, 0.082, 0.095)
    def body(x, y):                          # broad shoulders, a waist, two legs
        a = abs(x)
        return -0.1 <= y <= 0.09 and a <= 0.145 - max(0, y + 0.04) * 0.45 or 0.09 < y <= 0.32 and 0.018 < a <= 0.1 or 0.145 < a < 0.2 and -0.06 < y < 0.13
    pads = lambda x, y: ((abs(x) - 0.175) / 0.08) ** 2 + ((y + 0.085) / 0.062) ** 2 <= 1
    def who(x, y):
        if head(x, y): return (190, 255, 235) if -0.245 < y < -0.19 else mix(SKY, BLUE, 0.35 + (y + 0.31) * 1.6)   # the visor
        if pads(x, y): return AMBER
        if body(x, y): return MINT if math.hypot(x, y + 0.02) < 0.04 else mix(BLUE, NIGHT, max(0, y * 1.5))
        return None
    p.fill(who, 0.034, 0.0148)

def galaxy(p):
    dial(p, col=LILAC)
    for i in range(3):                       # its middle
        p.ring(0, 0, i * 0.036, i * 0.036, max(1, i * 6), 0.017, mix(AMBER, WHITE, 0.6 - i * 0.2))
    for arm in range(2):                     # two arms that open wide
        for i in range(30):
            q, t = 0.095 + i * 0.0077, arm * math.pi + i * 0.135
            for j in (-1, 0, 1):
                r = q + j * 0.034
                p.dot(r * math.cos(t + j * 0.05), r * math.sin(t + j * 0.05), (0.0145 if j == 0 else 0.0095) * (1 - i / 75), mix(mix(WHITE, SKY, min(1, i / 9)), LILAC if arm else BLUE, i / 30 * (0.7 if j == 0 else 1)))

def system(p):
    dial(p)
    for q in (0.17, 0.255, 0.335):           # the orbits, seen a little from above
        p.ring(0, 0, q, q * 0.55, round(q * 120), 0.0062, BLUE, 190)
    for i in range(4):                       # the sun
        p.ring(0, 0, i * 0.03, i * 0.03, max(1, round(i * 6)), 0.0148, mix(WHITE, AMBER, i / 3))
    for q, t, r, col in ((0.17, 2.5, 0.032, SKY), (0.255, 0.45, 0.047, MINT), (0.335, 3.75, 0.056, ROSE)):   # the planets
        x, y = q * math.cos(t), q * 0.55 * math.sin(t)
        c, z = p.S / 2, p.k; p.d.ellipse([c + (x - r - 0.012) * z, c + (y - r - 0.012) * z, c + (x + r + 0.012) * z, c + (y + r + 0.012) * z], fill=NIGHT + (255,))
        k = 1 if r < 0.04 else 2
        for i in range(k + 1): p.ring(x, y, i * r * 0.8 / k, i * r * 0.8 / k, max(1, i * 6), r * 0.42 / k, mix(col, WHITE, 0.55 - i * 0.3))

def interior(p):
    dial(p)
    def chair(x, y):                         # the captain's chair, from the front: a high back with wings, thick arms, a foot
        a = abs(x)
        if -0.3 <= y < 0.04 and a <= (0.09 if y < -0.22 else 0.165 if y < -0.1 else 0.13):
            return MINT if 0.03 < a < 0.065 and -0.19 < y < 0.0 else mix(SKY, BLUE, 0.2 + a * 4)
        if 0.04 <= y < 0.13 and a <= 0.17: return mix(WHITE, SKY, 0.4 + a * 2)
        if 0.17 < a <= 0.26 and -0.03 <= y < 0.13: return AMBER if y < 0.0 else mix(BLUE, NIGHT, 0.1)
        if 0.13 <= y < 0.17 and a <= 0.21: return mix(BLUE, NIGHT, 0.3)
        if 0.17 <= y < 0.25 and a <= 0.045: return mix(BLUE, NIGHT, 0.2)
        if 0.25 <= y < 0.31 and a <= 0.14: return mix(SKY, BLUE, 0.6)
        return None
    p.fill(chair, 0.0335, 0.0145)

def scene(p):
    dial(p, col=ROSE)
    def talk(x, y):                          # two bubbles, each with its tail, and words in them
        for s, cy, col in ((-1, -0.115, SKY), (1, 0.105, ROSE)):
            X, Y = x - s * 0.055, y - cy
            if (abs(X) / 0.215) ** 4 + (abs(Y) / 0.098) ** 4 <= 1:
                return col if abs(Y) > 0.03 or abs(X) > 0.14 else WHITE
            tx = s * 0.17
            if 0.09 <= Y < 0.165 and abs(x - tx - s * (Y - 0.09) * 0.4) <= 0.05 - (Y - 0.09) * 0.6: return col
        return None
    p.fill(talk, 0.033, 0.0143)

def face(p):
    dial(p, col=MINT)
    for i in range(34):                      # the outline
        t = 2 * math.pi * i / 34; y = 0.285 * math.sin(t)
        p.dot((0.225 - max(0, y) * 0.22) * math.cos(t), y, 0.0145, mix(SKY, BLUE, i % 2 * 0.4))
    for s in (-1, 1):
        p.ring(s * 0.095, -0.05, 0.05, 0.028, 10, 0.0115, WHITE); p.dot(s * 0.095, -0.05, 0.018, MINT)
        for i in range(4): p.dot(s * (0.05 + i * 0.03), -0.125 - (0.014 if i in (1, 2) else 0), 0.0115, BLUE)
    for i in range(9):                       # the mouth
        x = (i - 4) * 0.026; p.dot(x, 0.135 - (x / 0.104) ** 2 * 0.028, 0.0135, ROSE)
    for x, y in ((-0.145, -0.05), (0.145, -0.05), (-0.115, 0.105), (0.115, 0.105), (0, 0.285)):   # the points to drag
        p.dot(x, y, 0.03, NIGHT); p.dot(x, y, 0.023, AMBER)

def lips(p):
    dial(p, col=ROSE)
    def upper(x): return -0.115 * (1 - (abs(x) / 0.285) ** 1.7) - 0.028 * math.exp(-((abs(x) - 0.075) / 0.05) ** 2) + 0.018 * math.exp(-(x / 0.03) ** 2)
    def mouth(x, y):
        a = abs(x)
        if a > 0.285: return None
        top, low, gap = upper(x), 0.17 * (1 - (a / 0.285) ** 2.2), 0.05 * (1 - (a / 0.23) ** 2) if a < 0.23 else 0
        if y < top or y > low: return None
        if abs(y - 0.005) < gap: return WHITE if y < -0.004 else (70, 24, 60)
        return mix(ROSE, WHITE, 0.45 if 0.07 < y < 0.11 and a < 0.12 else 0.0) if y > 0 else mix(ROSE, LILAC, 0.35)
    p.fill(mouth, 0.0315, 0.0138)

def films(p):
    dial(p, col=AMBER)
    def strip(x, y):                         # a piece of film with a play sign in it
        a, b = abs(x), abs(y)
        if a > 0.29 or b > 0.2: return None
        if b > 0.135: return WHITE if round((x + 0.29) / 0.033) % 3 == 1 and b < 0.185 else mix(BLUE, NIGHT, 0.35)
        if -0.085 <= x <= 0.12 and b <= 0.115 * (0.12 - x) / 0.205: return AMBER if x > -0.05 else mix(AMBER, WHITE, 0.45)
        return mix(SKY, BLUE, 0.35 + a * 2)
    p.fill(strip, 0.033, 0.0143)

def launcher(p):
    dial(p)
    def tiles(x, y):                         # four things to play, the lit one is on the stage
        for cx, cy, col in ((-0.145, -0.145, AMBER), (0.145, -0.145, ROSE), (-0.145, 0.145, MINT), (0.145, 0.145, SKY)):
            a, b = x - cx, y - cy
            if abs(a) > 0.122 or abs(b) > 0.122 or abs(a) + abs(b) > 0.215: continue
            if cx < 0 and cy < 0: return NIGHT if -0.045 <= a <= 0.07 and abs(b) <= 0.075 * (0.07 - a) / 0.115 else mix(AMBER, WHITE, 0.25)
            return mix(col, BLUE, 0.35)
        return None
    p.fill(tiles, 0.0315, 0.0138)

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for game, draw in (('brawl', brawl), ('race', race), ('relic', relic), ('ship', ship), ('character', character), ('galaxy', galaxy), ('system', system),
        ('interior', interior), ('scene', scene), ('face', face), ('lips', lips), ('films', films), ('../../store/src/main', store), ('../../launcher/src/main', launcher)):
    for name, m in dens.items():
        at = os.path.join(root, game, 'res', 'mipmap-' + name); os.makedirs(at, exist_ok=True)
        for file, size, disc in (('ic_launcher.png', 48, True), ('ic_launcher_foreground.png', 108, False)):
            p = Pen(int(size * m), disc); draw(p); p.done().save(os.path.join(at, file))
