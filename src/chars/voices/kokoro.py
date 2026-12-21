# Speaks lines with Kokoro (docs/voices.md), for render.mjs: python kokoro.py <model dir> <job.json> <out dir>
# job.json: [{ "voice", "speed", "lang", "text", "file" }]; writes <out dir>/<file>.wav (24 kHz mono).
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

model, job, out = sys.argv[1:4]
k = Kokoro(os.path.join(model, 'kokoro-v1.0.onnx'), os.path.join(model, 'voices-v1.0.bin'))
items = json.load(open(job))
for i, it in enumerate(items):
    samples, rate = k.create(it['text'], voice=it['voice'], speed=it['speed'], lang=it['lang'])
    sf.write(os.path.join(out, it['file'] + '.wav'), samples, rate)
    print(f"{i + 1}/{len(items)} {it['file']}", flush=True)
