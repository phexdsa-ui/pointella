# Speaks the characters' lines with Qwen3-TTS (docs/voices.md), for render.mjs:
#   python qwen.py <job.json>
# job.json: { "characters": [{ "id", "desc", "takes" (folder), "out" (folder), "lines": [{ "text", "mood", "file" }] }] }
# For each character: one acted take a mood (Phex: "3", one take per mood), designed from its description
# (Qwen3-TTS-12Hz-1.7B-VoiceDesign); the calm one is the neutral take, and of three takes of each other mood
# the one whose voice is closest to it (the speaker embedding) is kept, so the character stays one person.
# Takes already in the folder are used as they are. Then every line is said in the voice and manner of its
# mood's take (Qwen3-TTS-12Hz-1.7B-Base, voice clone), a few at once, and written as Ogg Opus.
# Weights: safetensors from the official Qwen pages on Hugging Face; no remote code.
import gc, json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

torch.set_num_threads(os.cpu_count() or 4)
BATCH = 3  # 6 and 12 ran out of 16 GB with a take as the prompt
TAKES = {  # mood: (what the take says, how)
    'neutral': ("I have flown these lanes for years. I have seen good days and bad ones, and I am still here. Keep your eyes open and stay close.", "Calm, warm and natural, with some life in it."),
    'anger': ("I told you to hold the line, and you ran. Do that again and you are done.", "Cold, barely held-back fury, through clenched teeth."),
    'fear': ("They are everywhere, I can't see a way out, we have to go, now, go!", "Panic, out of breath, voice cracking, shouting."),
    'joy': ("Ha! Did you see that? Right through the middle, what a shot, I love this crew!", "A burst of laughter and real delight."),
    'sadness': ("They were good people. We should have been there. I'm sorry, I'm so sorry.", "Quiet, heavy with grief, voice almost breaking."),
    'surprise': ("Wait, what is that? That can't be right. Look, look at the scanner!", "Sudden amazement, rising pitch, wide-eyed disbelief."),
}
ENCODE = ['-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,adelay=40,apad=pad_dur=0.12',
          '-ac', '1', '-c:a', 'libopus', '-b:a', '20k', '-application', 'voip']

def ogg(samples, rate, path, args):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, samples, rate)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, *args, path], check=True)

job = json.load(open(sys.argv[1]))
chars = job['characters']
need = [(c, m) for c in chars for m in TAKES if not os.path.exists(os.path.join(c['takes'], f'{m}.ogg'))]
work = tempfile.mkdtemp()
if need:  # the takes' tries, one model at a time (both together do not fit in 16 GB)
    design = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign', device_map='cpu', dtype=torch.float32)
    for c, mood in need:
        text, how = TAKES[mood]
        for seed in range(1 if mood == 'neutral' else 3):
            torch.manual_seed(100 + seed)
            w, sr = design.generate_voice_design(text=text, language='English', instruct=f"Voice: {c['desc']} Delivery: {how}")
            sf.write(os.path.join(work, f"{c['id']}-{mood}-{seed}.wav"), w[0], sr)
        print(f"tries {c['id']} {mood}", flush=True)
    del design; gc.collect()
base = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cpu', dtype=torch.float32)
def voice(path):
    v = np.asarray(base.create_voice_clone_prompt(ref_audio=path, x_vector_only_mode=True)[0].ref_spk_embedding, dtype=np.float32).ravel()
    return v / np.linalg.norm(v)
for c in chars:  # keep the try whose voice is closest to the calm take: the character stays one person
    os.makedirs(c['takes'], exist_ok=True)
    for mood in TAKES:
        path = os.path.join(c['takes'], f'{mood}.ogg')
        if os.path.exists(path): continue
        tries = sorted(f for f in os.listdir(work) if f.startswith(f"{c['id']}-{mood}-"))
        calm = None if mood == 'neutral' else voice(os.path.join(c['takes'], 'neutral.ogg'))
        best = max(tries, key=lambda f: 0 if calm is None else float(voice(os.path.join(work, f)) @ calm))
        w, sr = sf.read(os.path.join(work, best))
        ogg(w, sr, path, ['-ac', '1', '-c:a', 'libopus', '-b:a', '48k'])
        print(f"take {c['id']} {mood} ({best})", flush=True)
n, total = 0, sum(len(c['lines']) for c in chars)
for c in chars:
    os.makedirs(c['out'], exist_ok=True)
    for mood in TAKES:
        todo = [l for l in c['lines'] if l['mood'] == mood]
        if not todo: continue
        prompt = base.create_voice_clone_prompt(ref_audio=os.path.join(c['takes'], f'{mood}.ogg'), ref_text=TAKES[mood][0])
        for i in range(0, len(todo), BATCH):
            part = todo[i:i + BATCH]
            ws, sr = base.generate_voice_clone(text=[l['text'] for l in part], language=['English'] * len(part), voice_clone_prompt=prompt * len(part))
            for l, w in zip(part, ws):
                ogg(w, sr, os.path.join(c['out'], l['file'] + '.ogg'), ENCODE); n += 1
            print(f"{n}/{total} {c['id']} {mood}", flush=True)
            gc.collect()
