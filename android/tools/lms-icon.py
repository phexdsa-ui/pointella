# Draws the Last Man Standing app icon (android/lms/src/main/res/mipmap-*):
#   python3 tools/lms-icon.py lms/src/main/res
# A mothership as a lit sphere of the face's blue dots, a dotted orbit, and a
# fleet of three dots in each team's colour flying in on it. Dots, no lines.
import math, os, sys
from PIL import Image, ImageDraw
root = sys.argv[1]
BLUE, NIGHT = (64, 140, 255), (10, 14, 31)
TEAM = [(94, 240, 160), (255, 79, 163), (255, 209, 102), (179, 136, 235)]

def dot(d, x, y, r, col, a=255):
    d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))

def scene(N, disc):
    S = N * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    if disc:
        d.ellipse([0, 0, S - 1, S - 1], fill=NIGHT + (255,))
    k = 1.0 if disc else 0.72          # the adaptive foreground keeps to the middle
    # the mothership: dots on a sphere, lit from the top left
    R = S * 0.17 * k
    n = 140
    for i in range(n):
        y = 1 - 2 * (i + 0.5) / n
        rr = math.sqrt(1 - y * y)
        a = i * 2.39996
        x, z = math.cos(a) * rr, math.sin(a) * rr
        if z < -0.15:
            continue
        light = max(0.25, min(1, 0.55 + 0.45 * (-x * 0.5 - y * 0.6 + z * 0.6)))
        col = tuple(int(v * light + 255 * max(0, light - 0.85) * 2) for v in BLUE)
        col = tuple(min(255, v) for v in col)
        dot(d, c + x * R, c + y * R, S * 0.011 * k * (0.7 + 0.5 * z), col)
    # the orbit, dotted
    O = S * 0.31 * k
    for i in range(36):
        a = 2 * math.pi * i / 36
        dot(d, c + O * math.cos(a), c + O * math.sin(a), S * 0.006 * k, BLUE, 150)
    # four fleets, one per team, flying in: three dots in a dart
    F = S * 0.42 * k
    for t, col in enumerate(TEAM):
        a = math.radians(-135 + 90 * t)
        fx, fy = c + F * math.cos(a), c + F * math.sin(a)
        ux, uy = -math.cos(a), -math.sin(a)        # towards the middle
        px, py = -uy, ux
        s = S * 0.035 * k
        for (f, side) in [(1.0, 0), (-0.6, 1), (-0.6, -1)]:
            dot(d, fx + ux * s * f + px * s * side * 0.9, fy + uy * s * f + py * s * side * 0.9, S * 0.017 * k, col)
    return im.resize((N, N), Image.LANCZOS)

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for name, m in dens.items():
    dd = os.path.join(root, 'mipmap-' + name); os.makedirs(dd, exist_ok=True)
    scene(int(48 * m), True).save(os.path.join(dd, 'ic_launcher.png'))
    scene(int(108 * m), False).save(os.path.join(dd, 'ic_launcher_foreground.png'))
