# The New Year's concert (docs/concert-film.md): the notes, played by an orchestra of samples in a hall made here, and the times the film goes by.
#   python3 tools/film/concert-score.py <work folder> [--film cut.json] [--voices]     needs numpy, scipy, mido, ffmpeg, fluidsynth and the free sound font MuseScore_General (Ubuntu: musescore-general-soundfont, MIT)
#        writes src/story/concert/notes.js (when who plays, every beat; the picture goes by it), <work>/concert.wav and media/films/concert.mp3
#        --film: `film.mjs info concert cut.json`: what is said (`lines`) and the fireworks (`booms`) are laid in too, so run it once without, then with
# The notes are written out here by hand from the two old pieces, both free of rights: "An der schoenen blauen Donau" (Johann Strauss the son, 1867, waltz 1 and its opening, shortened)
# and the "Radetzky-Marsch" (Johann Strauss the father, 1848, its first part). No recording of anybody is used.
import json, os, subprocess, sys
import numpy as np, mido
from scipy.signal import butter, sosfilt, fftconvolve
ROOT = os.path.dirname(os.path.abspath(__file__)) + '/../../'; WORK = sys.argv[1]; FILM = json.load(open(sys.argv[sys.argv.index('--film') + 1])) if '--film' in sys.argv else None
FONT = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; SR = 48000; rng = np.random.default_rng(2027); os.makedirs(WORK, exist_ok=True)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def P(n): return NOTE[n[0]] + (1 if '#' in n else -1 if 'b' in n else 0) + 12 * (int(n[-1]) + 1)
# who sits there: instrument (General MIDI, from 0), left to right (-1 to 1), how far back (0 to 1), loudness
WHO = {'violin1': (48, -.65, .15, 1.), 'violin1b': (40, -.6, .1, .5), 'violin2': (48, -.35, .3, .8), 'viola': (48, .25, .3, .8), 'cello': (42, .55, .2, 1.), 'cello2': (48, .5, .25, .8), 'bass': (43, .8, .45, 1.1), 'pizz': (45, .7, .4, 1.), 'tremolo': (44, -.4, .25, .8),
  'harp': (46, -.8, .5, .9), 'flute': (73, -.12, .5, .8), 'piccolo': (72, -.1, .5, .45), 'oboe': (68, .08, .5, .7), 'clarinet': (71, -.1, .6, .8), 'bassoon': (70, .12, .6, .8), 'horn': (60, -.35, .75, .95), 'trumpet': (56, .3, .8, .62), 'trombone': (57, .5, .8, .6), 'timpani': (47, .1, .95, 1.), 'drums': ('kit', .25, .95, .8)}
ON = {k: [] for k in WHO}   # [start, end, pitch, loudness 0..1]
def play(who, t, d, p, v=.6, short=1.):
    for w in who.split():
        for q in (p if isinstance(p, (list, tuple)) else [p]): ON[w].append((t, max(.05, d * short), P(q) if isinstance(q, str) else q, v))
up = lambda n, k=12: P(n) + k

# ================ 0  the orchestra tunes: an oboe gives the A, everybody takes it, and it gets quiet
TUNE, HUSH = 2.2, 10.2
play('oboe', TUNE, 5.2, 'A4', .5)
for w, t, d, ps in (('violin1b', 3.6, 3.4, ('A4',)), ('violin1', 3.9, 5.2, ('A4', 'E5')), ('violin2', 4.3, 4.9, ('D4', 'A4')), ('viola', 4.6, 4.4, ('A3', 'D4')), ('cello', 4.9, 4.2, ('D3', 'A3')), ('cello2', 5.2, 4., ('A2', 'D3')), ('bass', 5.4, 3.6, ('A1', 'D2')), ('horn', 5.6, 2.2, ('A3',)), ('clarinet', 5.9, 1.9, ('A4',)), ('bassoon', 6.2, 2., ('A2',)), ('trumpet', 6.4, 1.3, ('A4',))):
    for p in ps: play(w, t + rng.random() * .3, d, p, .34)
for k in range(7): play('flute', 6.1 + k * .11, .1, up('A4', [0, 2, 4, 5, 7, 9, 11][k]), .33)
for k in range(6): play('clarinet', 7.2 + k * .13, .13, up('D4', [0, 4, 7, 12, 7, 4][k]), .3)
for k in range(5): play('violin1b', 7.4 + k * .16, .14, up('G4', [0, 4, 7, 12, 16][k]), .3)
play('timpani', 7.9, .5, 'A2', .25)
# Future tries her harp: up and down over the tuning, and the last string rings into the silence
for k in range(15): play('harp', 7.75 + k * .105 + .0012 * k * k, 1.4, up('A2', (0, 5, 9, 12)[k % 4] + 12 * (k // 4)), .5 + .02 * k)
play('harp', 9.75, 2.4, ('A3', 'D4', 'A5'), .62)

# ================ clocks: a piece's beats in seconds
class Clock:
    def __init__(s, at, lens): s.t = [at]; [s.t.append(s.t[-1] + x) for x in lens]
    def __call__(s, b): i = min(max(0, int(np.floor(b))), len(s.t) - 2); return s.t[i] + (b - i) * (s.t[i + 1] - s.t[i])
# ================ 1  the opening, in A: trembling strings, a horn calls, the winds answer
INTRO = 13.2; NI = 27; pace = [60 / 104] * 21 + [60 / 112] * 3 + [60 / 100, 60 / 88, 60 / 74]; I = Clock(INTRO, pace)
def call(b, notes, ans, chord, who='horn'):
    for k, n in enumerate(notes): play(who, I(b + k), I(b + k + 1) - I(b + k), n, .58 + .05 * k, 1.02)
    play(who, I(b + 3), I(b + 4.6) - I(b + 3), notes[-1], .6)
    for k, n in ans: play('flute clarinet oboe', I(b + k), .2, n, .42)
    for a in range(0, 6): play('tremolo', I(b + a), I(b + a + 1) - I(b + a), chord, .34 + .03 * a)
for b, notes, ans, chord in ((0, ('A3', 'C#4', 'E4'), ((5, 'E5'), (6, 'E5'), (8, 'C#5'), (9, 'C#5')), ('A4', 'C#5', 'E5')), (9, ('A3', 'C#4', 'E4'), ((5, 'E5'), (6, 'E5'), (8, 'D5'), (9, 'D5')), ('A4', 'D5', 'E5'))):
    call(b, notes, ans, chord)
    for a in range(6, 9): play('tremolo', I(b + a), I(b + a + 1) - I(b + a), chord, .5 - .04 * (a - 6))
play('cello2 bass', I(0), I(8.5) - I(0), 'A2', .3); play('cello2 bass', I(9), I(17.5) - I(9), 'G#2', .32)
for k, n in enumerate(('E4', 'G4', 'A4')): play('horn', I(18 + k), I(19 + k) - I(18 + k), n, .6)
for a in range(18, 24): play('tremolo', I(a), I(a + 1) - I(a), ('A4', 'C#5', 'G5'), .42 + .05 * (a - 18))
play('horn', I(21), I(23.5) - I(21), 'G4', .62); play('cello2 bass', I(18), I(24) - I(18), 'A2', .36)
for k, n in enumerate(('A4', 'B4', 'C#5', 'D5', 'E5', 'F#5')): play('violin1 flute', I(21 + k / 2), .22, up(n), .5 + .04 * k)
play('violin1 violin2 viola', I(24), .25, ('G5', 'C#5', 'E4'), .55)
for k, n in enumerate(('A2', 'F#2', 'D2')): play('pizz bass', I(24 + k), .35, n, .55)

# ================ 2  the waltz, in D. Bars of three, and as in Vienna the second beat comes a little early. It starts lazily and finds its pace
W0 = I(NI)
MEL = [('D4', 'F#4', 'A4'), ('A4', None, 'A5'), ('A5', None, 'F#5'), ('F#5', None, 'D4'), ('D4', 'F#4', 'A4'), ('A4', None, 'A5'), ('A5', None, 'G5'), ('G5', None, 'C#4'), ('C#4', 'E4', 'B4'), ('B4', None, 'B5'), ('B5', None, 'G5'), ('G5', None, 'C#4'), ('C#4', 'E4', 'B4'), ('B4', None, 'B5'), ('B5', None, 'F#5'), ('F#5', None, 'D4'),
       ('D4', 'F#4', 'A4'), ('D5', None, 'D6'), ('D6', None, 'A5'), ('A5', None, 'D4'), ('D4', 'F#4', 'A4'), ('D5', None, 'D6'), ('D6', None, 'B5'), ('B5', None, 'E4'), ('E4', 'G4', 'B4'), ('B4', '-', '-'), ('B4', 'G#4', 'A4'), ('F#5', '-', '-'), ('F#5', 'D5', 'F#4'), ('F#4', '-', 'E4'), ('B4', '-', 'A4'), ('D4', None, None)]
CH = {'D': ('D3', 'A2', ('F#4', 'A4', 'D4')), 'A': ('A2', 'E3', ('E4', 'G4', 'C#4')), 'G': ('G2', 'D3', ('D4', 'G4', 'B3')), 'Em': ('E3', 'B2', ('E4', 'G4', 'B3')), 'E': ('E3', 'B2', ('D4', 'G#4', 'B3')), 'D/A': ('A2', 'A2', ('F#4', 'A4', 'D4'))}
HARM = ['D'] * 7 + ['A'] * 8 + ['D'] * 8 + ['G', 'Em', 'Em', 'E', 'D/A', 'D/A', 'A', 'A', 'D']
LILT = (.30, .355, .345)
def bars(t, secs):   # the times of every beat of these bars
    out = []
    for s in secs: out += [t, t + s * LILT[0], t + s * (LILT[0] + LILT[1])]; t += s
    return out + [t]
def waltz(at, first, last, grand, T):   # bars first..last (from 0), T: their beats
    for i in range(first, last + 1):
        b = (i - first) * 3; t = lambda k: T[b + k] if k < 3 else T[min(len(T) - 1, b + 3)]; low, alt, up3 = CH[HARM[i]]; hot = .1 * (i % 16) / 16
        v = (.86 if grand else .5 if i < 16 else .6) + hot
        play('bass pizz' if not grand else 'bass pizz', t(0), .42, low if i % 2 == 0 else alt, v * .82)
        if grand: play('trombone', t(0), .3, low, .45); play('timpani', t(0), .3, 'D3' if HARM[i][0] == 'D' else 'A2', .4 + hot)
        for k in (1, 2):
            play('violin2 viola', t(k), .2, up3, v * .56); play('horn' if grand or i > 15 else 'bassoon', t(k), .16, up3[:2], v * .42)
            if grand: ON['drums'].append((t(k), .1, 38, .16))
        for k in range(6): play('harp', t(k // 2) + (t(k // 2 + 1) - t(k // 2)) * (k % 2) / 2, .5, [P(low) + 12, P(up3[2]), P(up3[0]), P(up3[1]), P(up3[2]) + 12, P(up3[0]) + 12][k], v * .6)
        m = MEL[i]
        for k in range(3):
            n = m[k]
            if n in (None, '-'): continue
            e = k + 1
            while e < 3 and m[e] == '-': e += 1
            d = t(e) - t(k); high = P(n) >= P('F#5') and i < 25
            if high and not (i in (3, 7, 11, 15, 19, 23) and k == 0 and False): # the answer: light and short
                play('flute oboe' + (' piccolo violin1' if grand else ' violin1b'), t(k), .17, up(n, 0), v * .78); play('clarinet violin1', t(k), .17, up(n, -12), v * .5)
                if grand: play('trumpet', t(k), .15, up(n, -12), .5)
            else:
                if k == 0 and i % 4 == 1 and i < 25: d = t(2) - t(0) - .05
                play('cello' if not grand else 'cello cello2 horn', t(k), d, n, v, 1.04); play('horn' if i % 8 > 3 or grand else 'cello2', t(k), d, n, v * .72, 1.04)
                if grand or i >= 24: play('violin1 violin1b', t(k), d, up(n), v * (.95 if grand else .8), 1.03)
                if grand: play('violin2 flute', t(k), d, up(n, 24 if P(n) < 74 else 12), v * .7, 1.03); play('trumpet', t(k), d, up(n, 0 if P(n) > 66 else 12), .5)
                elif i >= 16: play('viola violin1', t(k), d, up(n), v * .55, 1.03)
secs = [1.42, 1.36, 1.26, 1.22, 1.18, 1.14, 1.11, 1.10] + [1.08] * 8 + [1.07] * 6 + [1.09, 1.12, 1.18, 1.26, 1.62]
A1 = bars(W0, secs); waltz(W0, 0, 26, False, A1); play('cello', A1[0] - .42, .4, 'D4', .45); STOP = A1[-1]
# ---- everything waits for one note. A string note hangs on, thinner and thinner
play('violin1', STOP, 2.6, 'A5', .16)
DING = STOP + 7.6; BELL = DING + 1.5; GO = DING + 4.2
# the harp sweeps up into the waltz
for k in range(26): play('harp', GO - 1.25 + 1.2 * (k / 26) ** .85, 1.6, up('A2', (0, 2, 4, 5, 7, 9, 10)[k % 7] + 12 * (k // 7)), .5 + .016 * k)
fin = [1.75, 1.35, 1.12, 1.12, 1.06]; F1 = bars(GO, fin); waltz(GO, 27, 31, True, F1)
R1 = bars(F1[-1], [1.06] * 10 + [1.1, 1.12, 1.5, 1.3, 1.25, 1.4]); waltz(F1[-1], 16, 31, True, R1); play('cello horn violin1', F1[-1] - .33, .3, 'D4', .7)
END1 = R1[-1]
for t, d in ((END1 - 1.4, .22), (END1 - .9, .22), (END1 - .42, 1.5)): # the last chords
    play('violin1 violin1b', t, d, ('D5', 'F#5', 'D6'), .92); play('violin2 viola', t, d, ('A4', 'D5'), .8); play('cello cello2', t, d, ('D3', 'A3'), .85); play('bass', t, d, 'D2', .95); play('trumpet', t, d, ('D5', 'F#5'), .62); play('horn trombone', t, d, ('D3', 'F#3', 'A3'), .6); play('flute piccolo', t, d, 'D6', .7); play('timpani', t, .4, 'D2', .8); ON['drums'].append((t, 1, 49, .5))
WEND = END1 - .42
def triangle(t, v): ON['drums'].append((t, 1.5, 81, v))
for T in (F1, R1):
    for b in range(0, len(T) - 1, 3): triangle(T[b], .4)
for t in (GO, F1[-1], R1[24], R1[33]): ON['drums'].append((t, 2, 49, .62)); ON['drums'].append((t, 1, 36, .6))

# ================ 3  the march, in D. Drums first, then all; the hall claps, softly the first time, with all its might the second
Q = 60 / 111; MARCH = WEND + 6.4; M = lambda b: MARCH + b * Q
def snare(b, v, roll=False): 
    if roll: [ON['drums'].append((M(b) + k * Q / 8, .08, 38, v * (.5 + .5 * k / 8))) for k in range(8)]
    else: ON['drums'].append((M(b), .1, 38, v))
for bar in range(2): [snare(bar * 4 + x, v) for x, v in ((0, .6), (.5, .35), (.75, .4), (1, .55), (1.5, .35), (1.75, .4), (2, .6), (2.25, .35), (2.5, .4), (2.75, .4), (3, .6), (3.5, .42))]
def tune(b, notes, v, who, oct=0):   # notes: (name, length in beats)
    for n, d in notes:
        if n: play(who, M(b), d * Q, up(n, oct), v, .82 if d < .6 else .95)
        b += d
    return b
FAN = [('D5', 1), ('D5', .5), ('D5', .5), ('D5', 1), ('D5', .5), ('D5', .5), ('F#5', .5), ('E5', .5), ('D5', .5), ('C#5', .5), ('B4', .5), ('A#4', .25), ('B4', .25), ('C#5', .25), ('D5', .25), ('E5', .5)]
b0 = 8; tune(b0, FAN, .8, 'violin1 violin1b'); tune(b0, FAN, .6, 'trumpet'); tune(b0, FAN, .7, 'violin2 viola cello2', -12); tune(b0, FAN, .7, 'cello trombone', -24); tune(b0, FAN, .5, 'flute piccolo', 12); tune(b0, FAN, .7, 'bass', -36)
s, e = .25, .5; g = lambda a: [(a, e), ('F#5', s), ('E#5' if False else 'F5', s)]
PH1 = g('F#5') + g('F#5') + [('F#5', e), ('E5', e), ('D5', e), ('F#5', s), ('F5', s)]; PH2 = g('F#5') + g('F#5') + [('F#5', e), ('B5', e), ('A5', e), ('A5', s), ('F#5', s)]
PH3 = [('G5', e), ('B5', e), ('A5', e), ('A5', s), ('E5', s), ('F#5', e), ('B5', e), ('A5', e), ('A5', s), ('F#5', s)]; PH4 = [('E5', e), ('C#6', e), ('D5', e), ('B5', e), ('C#5', e), ('A5', s), ('G#5', s), ('A5', s), ('B5', s), ('A5', s), ('G5', s)]
PH5 = [('G#5', e), ('F#6', e), ('E6', 1), ('F#5', e), ('E6', e), ('D6', 1)]; PH6 = [('C#6', e), ('B5', e), ('A5', s), ('G5', s), ('F#5', s), ('E5', s), ('D5', e), ('D5', e), ('D5', 1)]
MAR = PH1 + PH2 + PH3 + PH4 + PH1 + PH2 + PH5 + PH6; HM = ['D'] * 8 + ['A', 'A', 'D', 'D', 'A', 'E', 'A', 'A'] + ['D'] * 8 + ['E', 'A', 'D', 'D', 'A', 'A', 'D', 'D']
CLAPS = []
def march(b, loud):
    v = .9 if loud else .52; tune(b - .5, [('F#5', s), ('F5', s)], v, 'violin1'); tune(b, MAR, v, 'violin1 violin1b'); tune(b, MAR, v * .75, 'violin2', -12); tune(b, MAR, v * .55, 'flute clarinet', 0)
    if loud: tune(b, MAR, .55, 'trumpet', 0); tune(b, MAR, .5, 'piccolo', 12); tune(b, MAR, .75, 'cello viola', -12)
    for i, h in enumerate(HM):
        low, alt, tri = CH[h]; play('bass cello2', M(b + i), .2, P(low if i % 2 == 0 else alt) - 12 * (P(low) > 45), v * .85); play('viola horn' + (' trombone' if loud else ' bassoon'), M(b + i + .5), .13, tri, v * .5)
        if loud: play('timpani', M(b + i), .2, 'D3' if h == 'D' else 'A2', .45); ON['drums'].append((M(b + i), .3, 36, .55))
        if loud and i % 4 == 0: ON['drums'].append((M(b + i), 1.2, 49, .42))
        for x, q in ((0, .4), (.5, .26), (.75, .3)): snare(b + i + x, q * (1 if loud else .45))
        CLAPS.append((M(b + i), 1. if loud else .3))
        if loud: triangle(M(b + i), .5)
march(16, False); march(48, True)
for bb in (80, 81, 82): play('violin1 violin2 viola flute piccolo', M(bb), .25 if bb < 82 else 1.7, ('D5', 'F#5', 'A5', 'D6'), .95); play('trumpet horn trombone', M(bb), .25 if bb < 82 else 1.7, ('D4', 'F#4', 'A4'), .7); play('cello cello2', M(bb), .25 if bb < 82 else 1.7, ('D3', 'A3'), .9); play('bass', M(bb), .25 if bb < 82 else 1.7, 'D2', .95); play('timpani', M(bb), .4, 'D2', .9); ON['drums'].append((M(bb), 1.6, 49, .75)); ON['drums'].append((M(bb), .5, 36, .8))
MEND = M(82); END = MEND + 19.5
if FILM: END = FILM['secs']

# ================ for the picture: when who plays. Notes that follow each other closely are one stroke each
SECT = {'violin1': 'violin1 violin1b', 'violin2': 'violin2', 'viola': 'viola', 'cello': 'cello', 'bass': 'bass', 'flute': 'flute', 'oboe': 'oboe', 'clarinet': 'clarinet', 'bassoon': 'bassoon', 'horn': 'horn', 'trumpet': 'trumpet', 'trombone': 'trombone', 'timpani': 'timpani', 'harp': 'harp', 'tremolo': 'tremolo'}
N = {}
for k, ws in SECT.items():
    L = sorted((round(t, 3), round(t + d, 3)) for w in ws.split() for t, d, *_ in ON[w]); out = []
    for a, z in L:
        if out and a - out[-1][0] < .06: out[-1][1] = max(out[-1][1], z)
        else: out.append([a, z])
    N[k] = [x for a, z in out for x in (a, round(z - a, 3))]
N['snare'] = [x for t, *_ in sorted(e for e in ON['drums'] if e[2] == 38) for x in (round(t, 3), .1)]
rd = lambda L: [round(float(x), 3) for x in L]
data = {'marks': {k: round(float(v), 3) for k, v in dict(tune=TUNE, hush=HUSH, intro=INTRO, waltz=W0, stop=STOP, ding=DING, bell=BELL, go=GO, last=WEND, march=MARCH, soft=M(16), loud=M(48), mend=MEND).items()}, 'intro': rd(I.t), 'waltz1': rd(A1), 'waltz2': rd(F1 + R1[1:]), 'march': [round(float(MARCH), 3), round(Q, 5), 82], 'notes': N, 'strings': [x for t, _, p, _ in sorted(ON['harp']) for x in (round(float(t), 3), int(p))]}
os.makedirs(ROOT + 'src/story/concert', exist_ok=True)
open(ROOT + 'src/story/concert/notes.js', 'w').write('// Made by tools/film/concert-score.py, never by hand: when who plays in the concert film, in its seconds.\n// marks; intro, waltz1, waltz2: the time of every beat; march: [first beat, a beat\'s length, beats]; notes: a section\'s notes as start, length, start, length, ...; strings: the harp\'s, as start, pitch, ...\nexport default ' + json.dumps(data, separators=(',', ':')) + ';\n')
print({k: v for k, v in data['marks'].items()}, 'end', round(END, 2))
if '--notes' in sys.argv: sys.exit()

# ================ the sound: each section by itself through the sound font, then placed in the hall
NS = int((END + .02) * SR); T = lambda s: np.arange(int(s * SR)) / SR
def stem(k):
    prog, *_ = WHO[k]; f = f'{WORK}/{k}'; mid = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mid.tracks.append(tr); ch = 9 if prog == 'kit' else 0; ev = []
    copies = 2 if k in ('violin1', 'violin2', 'viola', 'cello2', 'tremolo') else 1
    for c in range(copies):
        cc = ch if copies == 1 else c; ev += [(0, 0, mido.Message('program_change', channel=cc, program=48 if prog == 'kit' else prog)), (0, 0, mido.Message('pitchwheel', channel=cc, pitch=[0, 260][c])), (0, 0, mido.Message('control_change', channel=cc, control=7, value=110))]
        for t, d, p, v in ON[k]:
            t = max(0, t + (0 if prog == 'kit' else rng.normal(0, .006)) + c * .011); lead = .045 if prog in (48, 44) and d > .3 else .02 if prog in (48, 42, 60) else 0; vel = int(np.clip(28 + v * 92 + rng.normal(0, 3), 8, 127)); ev += [(max(0, t - lead), 2, mido.Message('note_on', channel=cc, note=int(p), velocity=vel)), (max(0, t - lead) + d, 1, mido.Message('note_off', channel=cc, note=int(p)))]
    ev.sort(key=lambda x: (x[0], x[1])); last = 0
    for t, _, m in ev: k0 = int(round(t * 1920)); tr.append(m.copy(time=k0 - last)); last = k0   # 120 a minute: 1920 ticks a second
    mid.save(f + '.mid'); return subprocess.Popen(['fluidsynth', '-ni', '-q', '-g', '0.5', '-r', str(SR), '-R', '0', '-C', '0', '-O', 'float', '-T', 'wav', '-F', f + '.wav', FONT, f + '.mid'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def load(f, ch=1): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-'], capture_output=True, check=True).stdout, np.float32); return x.reshape(-1, ch).astype(float) if ch > 1 else x.astype(float)
def band(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(order, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x
dry = np.zeros((NS, 2)); wet = np.zeros((NS, 2))
def add(x, t, g=1., pan=0., far=.3, late=0.):
    i = int((t + late) * SR); x = np.asarray(x, float)
    if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.41
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, NS - i)]; dry[i:i + len(x)] += x * g * (1 - .55 * far); wet[i:i + len(x)] += x * g * (.35 + .75 * far)
names = [k for k in WHO if ON[k]]
for i in range(0, len(names), 4): [p.wait() for p in [stem(k) for k in names[i:i + 4]]]
for k in names:
    x = load(f'{WORK}/{k}.wav', 2).mean(1); _, pan, far, g = WHO[k]; print(f'{k:9s} peak {np.abs(x).max():.2f} rms {np.sqrt((x ** 2).mean()):.4f}')
    if k in ('violin1', 'violin2', 'tremolo', 'viola'): x = band(x, 160, 11500, 1)
    add(x, 0, g * 2.3, pan * .8, far, far * .012)
# ---- made here: Ivan's one note, the bell, hands, a hall full of people
def ding(s=5.5, f0=1): t = T(s); return sum(a * np.sin(2 * np.pi * f * f0 * t + i) * np.exp(-t * d) for i, (f, a, d) in enumerate(((2960, .5, .75), (4710, .55, .9), (6420, .4, 1.3), (8130, .25, 1.8), (9870, .2, 2.4), (1480, .12, 1.2)))) * np.minimum(1, t / .0008) * (1 + .04 * np.sin(2 * np.pi * 5.1 * t))
add(ding(), DING, .34, .15, .75)
def bell(s=9.): t = T(s); f = 152; return sum(a * np.sin(2 * np.pi * f * r * t * (1 + (i % 2) * .0012)) * np.exp(-t * d) for i, (r, a, d) in enumerate(((.5, .8, .28), (1, .7, .4), (1.19, .6, .5), (1.5, .35, .7), (2, .5, .8), (2.52, .25, 1.2), (3.01, .2, 1.6), (4.1, .16, 2.4)))) * np.minimum(1, t / .003) + band(rng.standard_normal(len(t)), 800, 3000) * np.exp(-t * 30) * .3
for k in range(3): add(bell(), BELL + k * 3.4, (.2, .11, .08)[k], -.2, 1.)
def hands(n, spread, s=.5):   # n pairs of hands about together
    out = np.zeros((int(s * SR), 2)); 
    for _ in range(n): i = int(np.clip(rng.normal(.12, spread), 0, s - .06) * SR); c = band(rng.standard_normal(1600), rng.uniform(500, 900), rng.uniform(1800, 4200), 1) * np.exp(-np.arange(1600) / rng.uniform(140, 420)); p = rng.random(); a = rng.uniform(.4, 1); out[i:i + 1600, 0] += c * a * (1 - p) ** .5; out[i:i + 1600, 1] += c * a * p ** .5
    return out / np.sqrt(n)
soft = [hands(36, .02) for _ in range(6)]; loud = [hands(130, .022) for _ in range(6)]
for i, (t, v) in enumerate(CLAPS): add((loud if v > .5 else soft)[i % 6], t - .12, .42 if v > .5 else .17, 0, .45)
def applause(s, up=.4, down=1.5):
    out = np.zeros((int(s * SR), 2)); g = [hands(24, .13, .5) for _ in range(12)]
    for i in range(int(s / .05)): a = int(i * .05 * SR); x = g[rng.integers(12)][:len(out) - a]; out[a:a + len(x)] += x
    return out * np.interp(T(s), [0, up, s - down, s], [0, 1, .8, 0])[:len(out), None]
def cheer(s, people=60):
    out = np.zeros((int(s * SR), 2)); t = T(s)
    for k in range(people):
        f0 = rng.choice([rng.uniform(130, 230), rng.uniform(240, 430)]); a = rng.uniform(0, s * .4); l = rng.uniform(.6, 1.8); e = np.clip((t - a) / .1, 0, 1) * np.clip((a + l - t) / .4, 0, 1); gl = f0 * (1 + .16 * np.sin(np.pi * np.clip((t - a) / l, 0, 1))); x = (2 * ((np.cumsum(gl) / SR) % 1) - 1) * e
        y = sum(sosfilt(butter(1, [f - w, f + w], 'band', fs=SR, output='sos'), x) * q for f, w, q in ((730, 90, 1), (1150, 110, .7), (2500, 160, .35))); p = rng.random(); out[:, 0] += y * p; out[:, 1] += y * (1 - p)
    return out / (np.abs(out).max() + 1e-9)
add(applause(4.6), WEND + 1., .24, 0, .5); add(cheer(3.2), WEND + 1.1, .12, 0, .7)
add(applause(END - MEND - 9, .3, 4), MEND + .9, .3, 0, .5); add(cheer(5.), MEND + 1., .24, 0, .7); add(cheer(4.), MEND + 3.6, .16, 0, .7)
murmur = band(sum(np.roll(cheer(12., 50), i * 40000, 0) for i in range(2)), 150, 900); add(murmur * np.interp(T(12.), [0, 1.5, 7, 9.6, 12], [0, .9, .8, .1, 0])[:, None], 0, .05, 0, .8)
def cough(): t = T(.5); return band(rng.standard_normal(len(t)), 250, 1500) * (np.exp(-((t - .06) / .035) ** 2) + .8 * np.exp(-((t - .27) / .05) ** 2))
add(cough(), HUSH + 1.1, .16, .6, .9)
def boom(p=1., s=2.6): t = T(s); return np.tanh((np.sin(2 * np.pi * np.cumsum(36 + 60 * np.exp(-t * 14)) / SR) * np.exp(-t * 2.4) * 1.2 + band(rng.standard_normal(len(t)), 80, 1200) * np.exp(-t * 9) * 1.4) * p)
def crackle(s=1.3, n=60):
    x = np.zeros(int(s * SR)); 
    for _ in range(n): k = int(rng.beta(1.6, 2.4) * (len(x) - 700)); x[k:k + 500] += rng.standard_normal(500) * np.exp(-np.arange(500) / 60) * rng.uniform(.2, 1)
    return band(x, 1800)
for b in (FILM or {}).get('booms') or []: q = b['t'] > MEND - 1; add(boom(.7, 2.), b['t'] + .05, (.2 if q else .11) * b['power'], np.clip(b['x'] / 300, -.8, .8), .9); add(crackle(), b['t'] + .6, .05, np.clip(b['x'] / 300, -.8, .8), .9)
# space, before the hall is there
q = T(9.); r = band(rng.standard_normal((len(q), 2)), 30, 160); r /= np.abs(r).max(); add(r * np.interp(q, [0, 1.5, 5, 9], [0, 1, .6, 0])[:, None], 0, .07, 0, .5)
whale = lambda f, s: np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.sin(np.pi * T(s) / s) ** 2 + .01 * np.sin(2 * np.pi * 4 * T(s)))) / SR) * np.sin(np.pi * T(s) / s) ** .8
for a, f, s_, g_ in ((.9, 175, 2.6, .15), (3.1, 300, 1.7, .06), (END - 13.5, 170, 2.8, .14), (END - 11, 290, 1.7, .07)): add(whale(f, s_), a, g_, rng.uniform(-.5, .5), 1.)
said = []
if FILM:
    for sh in FILM['shots']:
        for l in sh.get('lines') or []: d, url, *_ = FILM['voices'][l[2]]; said.append((sh['from'] + l[0], d)); v = load(ROOT + url); add(band(v / np.abs(v).max(), 90), sh['from'] + l[0], 1.05, 0, .12)
    if FILM['shots'][-1].get('logo') and '--logo' in sys.argv: v = load(sys.argv[sys.argv.index('--logo') + 1], 2)[int(3.95 * SR):]; v *= np.minimum(1, np.arange(len(v)) / (.12 * SR))[:, None]; add(v, FILM['shots'][-1]['from'] + 3.35, .5, 0, 0)
# ---- the hall: first echoes from its walls, then two seconds of gold and wood
ir = np.zeros((int(2.6 * SR), 2)); t = T(2.6)
for c in range(2):
    n = rng.standard_normal(len(t)); ir[:, c] = band(n, 120, 900) * np.exp(-t * 3.0) + band(n, 900, 4200) * np.exp(-t * 3.7) * .8 + band(n, 4200, 9000) * np.exp(-t * 6.5) * .5; ir[:int(.018 * SR), c] = 0; ir[:, c] *= np.minimum(1, t / .05)
    for d, a in ((.019, .5), (.027, .42), (.035, .36), (.046, .3), (.061, .25)): ir[int((d + c * .0031 + rng.random() * .002) * SR), c] += a * 6
ir /= np.sqrt((ir ** 2).sum(0)); tail = np.stack([fftconvolve(wet[:, k], ir[:, k])[:NS] for k in range(2)], 1)
duck = np.ones(NS); tt = np.arange(NS) / SR
for a, l in said: duck *= 1 - .62 * np.interp(tt, [a - .2, a, a + l, a + l + .4], [0, 1, 1, 0])
mix = (dry + tail * .95) ; mix *= np.interp(tt, [0, .4, END - 1.3, END], [0, 1, 1, 0])[:, None]
env = np.sqrt(sosfilt(butter(1, 4, 'low', fs=SR, output='sos'), (mix ** 2).mean(1)).clip(1e-9)); top = np.percentile(env, 97); gain = np.minimum(1, top * .8 / env) ** .45 * np.clip(top * .30 / env, 1, 4) ** .3; mix *= gain[:, None]; mix /= np.percentile(np.abs(mix), 99.95); mix = np.tanh(mix * .95) * .93
import wave
w = wave.open(f'{WORK}/concert.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
os.makedirs(ROOT + 'media/films', exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{WORK}/concert.wav', '-c:a', 'libmp3lame', '-b:a', '192k', '-write_xing', '0', ROOT + 'media/films/concert.mp3'], check=True)
for a in range(0, int(END), 5): x = mix[a * SR:(a + 5) * SR]; print(f'{a:4d} s  {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6):6.1f} dB')
