# Draws the dice app icon (android/dice/src/main/res/mipmap-*): python3 tools/dice-icon.py dice/src/main/res
import math, os, sys
from PIL import Image, ImageDraw
root = sys.argv[1]
def die(size, body, kind, angle):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = S * 0.2
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=body)
    if kind == 'cross':
        w = S * 0.16
        c = S / 2
        for a in (45, -45):
            t = math.radians(a); L = S * 0.30
            dx, dy = math.cos(t) * L, math.sin(t) * L
            d.line([(c - dx, c - dy), (c + dx, c + dy)], fill=(255, 84, 160, 255), width=int(w))
    else:
        pr = S * 0.085
        for (x, y) in [(.28, .28), (.72, .28), (.5, .5), (.28, .72), (.72, .72)]:
            d.ellipse([x * S - pr, y * S - pr, x * S + pr, y * S + pr], fill=(255, 255, 255, 255))
    im = im.rotate(angle, resample=Image.BICUBIC, expand=True)
    return im.resize((im.width // 4, im.height // 4), Image.LANCZOS)

def scene(N, disc):
    S = N * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    if disc:
        d.ellipse([0, 0, S - 1, S - 1], fill=(10, 14, 31, 255))
    R = S * (0.40 if disc else 0.30)
    for i in range(28):
        a = 2 * math.pi * i / 28
        x, y = c + R * math.cos(a), c + R * math.sin(a)
        pr = S * 0.012 * (1.3 if i % 4 == 0 else 1)
        d.ellipse([x - pr, y - pr, x + pr, y + pr], fill=(64, 140, 255, 255))
    im = im.resize((N, N), Image.LANCZOS)
    k = 0.62 if disc else 0.46
    a = die(int(N * k * 0.52), (246, 246, 248, 255), 'cross', 12)
    b = die(int(N * k * 0.52), (27, 27, 30, 255), 'pips', -14)
    # rim on the black die so it reads on the night ground
    im.alpha_composite(b, (int(N * 0.5 - b.width * 0.08), int(N * 0.5 - b.height * 0.62)))
    im.alpha_composite(a, (int(N * 0.5 - a.width * 0.92), int(N * 0.5 - a.height * 0.38)))
    return im

dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for k, m in dens.items():
    dd = os.path.join(root, 'mipmap-' + k); os.makedirs(dd, exist_ok=True)
    scene(int(48 * m), True).save(os.path.join(dd, 'ic_launcher.png'))
    fg = scene(int(108 * m), False)
    fg.save(os.path.join(dd, 'ic_launcher_foreground.png'))

