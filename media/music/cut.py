#!/usr/bin/env python3
# A loop (made with an exact repeat, docs/music.md) to the mp3 the game plays:
#   python3 media/music/cut.py loop.flac media/music/<name>.mp3
# An mp3 adds a little silence at both ends, so the file holds LEAD s from the loop's end before it and TAIL s from
# its start after it: the game (src/audio/music.js) goes round from LEAD to LEAD + the printed length, inside the sound.
# The loudness is one gain for the whole loop (-16 LUFS), never a moving one, so both ends stay equal.
import json, subprocess, sys
LEAD, TAIL, LUFS = 0.25, 0.25, -16
src, out = sys.argv[1:3]
run = lambda *a: subprocess.run(['ffmpeg', '-hide_banner', *a], capture_output=True, text=True, check=True).stderr
secs = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True, check=True).stdout)
m = run('-i', src, '-af', 'loudnorm=print_format=json', '-f', 'null', '-')
gain = LUFS - float(json.loads(m[m.rindex('{'):m.rindex('}') + 1])['input_i'])
f = (f'[0]asplit=3[a][b][c];[a]atrim=start={secs - LEAD},asetpts=PTS-STARTPTS[a1];[c]atrim=end={TAIL},asetpts=PTS-STARTPTS[c1];'
     f'[a1][b][c1]concat=n=3:v=0:a=1,volume={gain}dB[o]')
run('-y', '-i', src, '-filter_complex', f, '-map', '[o]', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '128k', out)
print(f'{out}: loop {secs:.6f} s, gain {gain:.1f} dB')
