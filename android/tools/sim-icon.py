# Draws the battle simulator's app icon (android/sim/src/main/res/mipmap-*):
#   python3 android/tools/sim-icon.py android/sim/src/main/res
# The sign the map puts on a fight, two crossed blades, in dots: one in Mint, one in Rose, and a
# hit in gold where they meet, with a dotted ring round them. Dots, no lines.
import math, os, sys
from PIL import Image, ImageDraw
root = sys.argv[1]
BLUE, NIGHT, GOLD = (64, 140, 255), (10, 14, 31), (255, 209, 102)
MINT, ROSE = (94, 240, 160), (255, 79, 163)

def dot(d, x, y, r, col, a=255):
    d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))

def mix(a, b, k):
    return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))

def scene(N, disc):
    S = N * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    if disc:
        d.ellipse([0, 0, S - 1, S - 1], fill=NIGHT + (255,))
    k = S * (1.0 if disc else 0.68)          # the adaptive foreground keeps to the middle
    for i in range(40):
        a = 2 * math.pi * i / 40
        dot(d, c + 0.42 * k * math.cos(a), c + 0.42 * k * math.sin(a), 0.007 * k, BLUE, 170)
    step = 0.041 * k
    for side, col in ((-1, MINT), (1, ROSE)):
        ux, uy = side * math.sqrt(0.5), -math.sqrt(0.5)      # towards the tip, up and outwards
        px, py = -uy, ux
        def put(along, across, r, shade):
            dot(d, c + ux * along * step + px * across * step, c + uy * along * step + py * across * step + 0.012 * k, r * k, shade)
        for i in range(-3, 10):                              # the blade: three rows, one at the tip
            for j in ((0,) if i == 9 else (-1, 0, 1)):
                put(i, j * 0.95, 0.0175, mix(col, (255, 255, 255), 0.55) if j == 0 else mix(col, NIGHT, 0.12 if j * side < 0 else 0.35))
        for j in range(-3, 4):                               # the guard
            put(-4.1, j * 0.98, 0.0185, mix(col, NIGHT, 0.1))
        for i in range(3):                                   # the grip and its knob
            put(-5.2 - i, 0, 0.0175, mix(col, NIGHT, 0.45))
        put(-8.3, 0, 0.024, col)
    for ring, n, r in ((0, 1, 0.03), (0.052, 8, 0.012), (0.085, 8, 0.008)):   # the hit
        for i in range(n):
            a = 2 * math.pi * (i + (0.5 if ring > 0.06 else 0)) / n
            dot(d, c + ring * k * math.cos(a), c + 0.012 * k + ring * k * math.sin(a), r * k, GOLD if ring else (255, 250, 225))
    return im.resize((N, N), Image.LANCZOS)

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for name, m in dens.items():
    dd = os.path.join(root, 'mipmap-' + name); os.makedirs(dd, exist_ok=True)
    scene(int(48 * m), True).save(os.path.join(dd, 'ic_launcher.png'))
    scene(int(108 * m), False).save(os.path.join(dd, 'ic_launcher_foreground.png'))
