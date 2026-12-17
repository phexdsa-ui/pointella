# Draws the Pointella Tower app icon (android/dice/src/tower/res/mipmap-*):
#   python3 tools/tower-icon.py dice/src/tower/res
# The tower head: a Pointella head made of the face's blue dots, dice for
# eyes, and a die tumbling out of its open mouth, in the dice icon's ring of
# blue dots on the night ground. Dots, no lines.
import math, os, random, sys
from PIL import Image, ImageDraw
root = sys.argv[1]
BLUE, NIGHT, WHITE = (64, 140, 255), (10, 14, 31), (246, 246, 248)
MOOD = [(94, 240, 160), (255, 79, 163), (255, 209, 102), (179, 136, 235)]

def dot(d, x, y, r, col, a=255):
    d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))

def die(size, pips, angle):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 0.22, fill=WHITE + (255,))
    pr = S * 0.10
    spots = {2: [(.3, .3), (.7, .7)],
             3: [(.27, .27), (.5, .5), (.73, .73)],
             5: [(.27, .27), (.73, .27), (.5, .5), (.27, .73), (.73, .73)]}[pips]
    for (x, y) in spots:
        dot(d, x * S, y * S, pr, (27, 27, 30))
    im = im.rotate(angle, resample=Image.BICUBIC, expand=True)
    return im.resize((max(1, im.width // 4), max(1, im.height // 4)), Image.LANCZOS)

def scene(N, disc):
    S = N * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    if disc:
        d.ellipse([0, 0, S - 1, S - 1], fill=NIGHT + (255,))
    k = 1.0 if disc else 0.70          # the adaptive foreground keeps to the middle
    # the ring of the dice icon (same 28 dots), so the two read as one family
    R = S * 0.42 * k
    for i in range(28):
        a = 2 * math.pi * i / 28
        dot(d, c + R * math.cos(a), c + R * math.sin(a), S * 0.012 * k * (1.3 if i % 4 == 0 else 1), BLUE)
    # the head: an egg of blue dots, brighter to the top left, white along the jaw
    hx, hy = c, c - S * 0.035 * k
    W, H = S * 0.25 * k, S * 0.33 * k
    rnd = random.Random(7)
    n = 520
    for i in range(n):
        r = math.sqrt((i + 0.5) / n)
        a = i * 2.39996
        u, v = r * math.cos(a), r * math.sin(a)
        w = W * (1 - 0.18 * max(0, v))            # narrower at the chin
        x, y = hx + u * w, hy + v * H
        light = max(0.35, min(1.0, 0.75 - 0.35 * u - 0.30 * v))
        col = tuple(min(255, int(b * light + 60 * max(0, light - 0.8) * 4)) for b in BLUE)
        if r > 0.88 and v > 0.45:
            col = (215, 235, 255)
        if rnd.random() < 0.025:
            col = rnd.choice(MOOD)
        dot(d, x, y, S * 0.0085 * k * (0.8 + 0.4 * rnd.random()), col)
    # open mouth (night) with a dotted white lip
    mx, my = hx, hy + H * 0.52
    mw, mh = W * 0.42, H * 0.17
    d.ellipse([mx - mw, my - mh, mx + mw, my + mh], fill=NIGHT + (255,))
    for i in range(18):
        a = 2 * math.pi * i / 18
        dot(d, mx + mw * 1.08 * math.cos(a), my + mh * 1.15 * math.sin(a), S * 0.008 * k, WHITE)
    im = im.resize((N, N), Image.LANCZOS)
    # dice in the eye sockets
    e = die(int(N * 0.10 * k), 3, 10)
    f = die(int(N * 0.10 * k), 5, -12)
    ey = hy / 4 - H / 4 * 0.12
    im.alpha_composite(e, (int(hx / 4 - W / 4 * 0.48 - e.width / 2), int(ey - e.height / 2)))
    im.alpha_composite(f, (int(hx / 4 + W / 4 * 0.48 - f.width / 2), int(ey - f.height / 2)))
    # and one tumbling out of the mouth
    g = die(int(N * 0.17 * k), 2, 24)
    im.alpha_composite(g, (int(mx / 4 + W / 4 * 0.30 - g.width / 2), int(my / 4 + H / 4 * 0.28 - g.height / 2)))
    return im

if __name__ == '__main__':
    dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for name, m in dens.items():
        dd = os.path.join(root, 'mipmap-' + name); os.makedirs(dd, exist_ok=True)
        scene(int(48 * m), True).save(os.path.join(dd, 'ic_launcher.png'))
        scene(int(108 * m), False).save(os.path.join(dd, 'ic_launcher_foreground.png'))
