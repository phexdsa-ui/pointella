# The music that goes round while a player dances at the end of the New Year film: media/films/newyear-round.mp3 (docs/new-year-film.md).
#   python3 tools/film/round.py <party music, 120 beats a minute> media/films/newyear.mp3 <second the player's part starts> <out.mp3>      needs numpy and ffmpeg
# Sixteen bars (32 s) from second 80 of the music, as the film has it there, joined in 30 ms. The file has half a second of the round before and after it: an mp3
# begins with a little silence, and so the page can go round inside it (from 0.5 s to 32.5 s) without ever touching that.
import subprocess, sys
import numpy as np
SR, FROM, LONG, PAD, H = 44100, 80, 32, .5, .015
MUSIC, FILM, PLAY, OUT = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
load = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
m, film = load(MUSIC), load(FILM); a, n, h = FROM * SR, LONG * SR, int(H * SR); x = m[a:a + n].copy(); r = np.linspace(0, 1, 2 * h)[:, None]
seam = m[a - h:a + h] * r ** .5 + m[a + n - h:a + n + h] * (1 - r) ** .5; x[:h] = seam[h:]; x[-h:] = seam[:h]
part = film[int((PLAY + 1.5) * SR):int((PLAY + 5.5) * SR)]; same = x[int(1.5 * SR):int(5.5 * SR)]; x *= np.sqrt((part ** 2).mean() / (same ** 2).mean()); top = np.abs(x).max(); x = np.tanh(x * 1.05) if top > .95 else x
p = int(PAD * SR); x = np.concatenate([x[-p:], x, x[:p]])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', OUT], input=x.astype(np.float32).tobytes(), check=True)
print(f'{len(x) / SR:.1f} s, {20 * np.log10(np.sqrt((x ** 2).mean())):.1f} dB, was up to {top:.2f}')
