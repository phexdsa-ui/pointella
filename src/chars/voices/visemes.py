# When each sound of a line is said (visemes.mjs runs it, docs/voices.md "Mouth shapes"): the line's
# words -> their sounds (espeak-ng) -> where each one is in the recording (a speech model that hears
# sounds, facebook/wav2vec2-lv-60-espeak-cv-ft, Apache-2.0, held to the known sounds: forced
# alignment) -> the mouth's shapes in steps of STEP seconds.
#   python -I visemes.py <model folder> <job.json> <out.json>     (job: [{ file, text, lang }])
import json, subprocess, sys
import numpy as np, torch, espeakng_loader
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper
from phonemizer.separator import Separator
from transformers import Wav2Vec2ForCTC

RATE, STEP = 16000, 0.02
EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())

# a sound's mouth (the letters of VISEMES in ../visemes.js); two letters: a sound that glides from one to the other
SHAPE = {}
for shape, sounds in {
    'A': 'ɑː ɑ a aː æ ʌ ɐ ɒ', 'E': 'ɛ e eː ə ɚ ɜ ɜː əl', 'I': 'iː i ɪ ᵻ j', 'O': 'ɔ ɔː o oː', 'U': 'uː u ʊ w',
    'M': 'm b p', 'F': 'f v', 'S': 's z', 'C': 'ʃ ʒ tʃ dʒ', 'T': 't d n l θ ð ɾ n̩ ʔ', 'K': 'k ɡ ŋ h x', 'R': 'ɹ r',
    'AI': 'aɪ', 'AU': 'aʊ', 'OU': 'oʊ əʊ', 'EI': 'eɪ', 'OI': 'ɔɪ', 'AR': 'ɑːɹ', 'OR': 'ɔːɹ oːɹ', 'ER': 'ɛɹ', 'IR': 'ɪɹ iə', 'UR': 'ʊɹ', 'AE': 'aɪɚ aɪə',
}.items():
    for s in sounds.split(): SHAPE[s] = shape


backends = {}


def sounds_of(text, lang, vocab):
    if lang not in backends: backends[lang] = EspeakBackend(lang, language_switch='remove-flags')
    said = backends[lang].phonemize([text], separator=Separator(phone=' ', word='|', syllable=''), strip=True)[0].replace('|', ' ').split()
    out = []
    for s in said:
        if s in vocab and s in SHAPE: out.append(s); continue
        i = 0
        while i < len(s):  # a sound the model does not know whole: its known parts
            for n in range(len(s) - i, 0, -1):
                if s[i:i + n] in vocab and s[i:i + n] in SHAPE: out.append(s[i:i + n]); i += n; break
            else: i += 1
    return out


def align(logp, ids):  # Viterbi over blank, id0, blank, id1, ...: the frames each id is heard in
    n, m = len(logp), 2 * len(ids) + 1
    lab = np.zeros(m, int); lab[1::2] = ids
    best = np.full(m, -1e9); best[0] = logp[0, 0]; best[1] = logp[0, lab[1]]
    came = np.zeros((n, m), np.int8)
    skip = np.zeros(m, bool); skip[3::2] = lab[3::2] != lab[1:-2:2]
    for t in range(1, n):
        a = best; b = np.r_[-1e9, best[:-1]]; c = np.where(skip, np.r_[-1e9, -1e9, best[:-2]], -1e9)
        k = np.argmax(np.stack([a, b, c]), 0); came[t] = k
        best = np.choose(k, [a, b, c]) + logp[t, lab]
    s = m - 1 if best[-1] >= best[-2] else m - 2
    score = best[s] / n; path = np.zeros(n, int)
    for t in range(n - 1, -1, -1): path[t] = s; s -= int(came[t, s])
    return path, score


def shapes_of(logp, ids, names, wav, score_out):
    path, score = align(logp, ids); score_out.append(float(score))
    dur = len(wav) / RATE; per = dur / len(logp)
    peak = []
    for i in range(len(ids)):
        f = np.flatnonzero(path == 2 * i + 1); peak.append((f[0] * 0.65 + f[-1] * 0.35 + 0.5) * per)
    # loudness, to find the pauses between words
    n = max(1, int(np.ceil(dur / STEP))); hop = int(RATE * STEP)
    rms = np.array([np.sqrt(np.mean(wav[i * hop:(i + 1) * hop] ** 2)) if i * hop < len(wav) else 0 for i in range(n)])
    quiet = rms < 0.04 * np.percentile(rms, 95)
    marks = [''] * n
    for i, s in enumerate(names):
        a = (peak[i - 1] + peak[i]) / 2 if i else max(0, peak[i] - 0.08)
        b = (peak[i] + peak[i + 1]) / 2 if i + 1 < len(ids) else min(dur, peak[i] + 0.3)
        a, b = max(a, peak[i] - 0.16), min(b, peak[i] + 0.4)
        S = SHAPE[s]; mid = a + (b - a) * (0.6 if len(S) == 2 else 1)
        i0, i1 = int(round(a / STEP)), max(int(round(a / STEP)) + 1, int(round(b / STEP)))
        for k in range(i0, min(n, i1)): marks[k] = S[0] if k * STEP < mid or len(S) == 1 else S[1]
    out = []
    for k in range(n):
        # a run of three quiet steps or more is a pause (shorter: the stop inside a sound, as in "t"); lips shut for m, b, p stay shut
        pause = any(quiet[max(0, j):j + 3].all() and j + 3 <= n for j in range(max(0, k - 2), k + 1)) if quiet[k] else False
        out.append('_' if not marks[k] or (pause and marks[k] != 'M') else marks[k])
    text, i = '', 0
    while i < n:
        j = i
        while j < n and out[j] == out[i] and j - i < 35: j += 1
        text += out[i] + np.base_repr(j - i, 36).lower(); i = j
    return text


def main():
    folder, job, dest = sys.argv[1:4]
    vocab = json.load(open(f'{folder}/vocab.json', encoding='utf-8')); jobs = json.load(open(job, encoding='utf-8'))
    model = Wav2Vec2ForCTC.from_pretrained(folder).eval()
    done, scores = {}, []
    for n, it in enumerate(jobs):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', it['file'], '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
        wav = np.frombuffer(raw, np.float32); names = sounds_of(it['text'], it['lang'], vocab)
        x = (wav - wav.mean()) / (wav.std() + 1e-7)
        with torch.inference_mode(): logp = torch.log_softmax(model(torch.from_numpy(x.copy())[None]).logits[0], -1).numpy()
        ids = [vocab[s] for s in names]
        if len(logp) < len(ids) + 2: print('too short:', it['file'], file=sys.stderr); continue
        done[it['file']] = shapes_of(logp, ids, names, wav, scores)
        if scores[-1] < -1.5: print(f'unsure ({scores[-1]:.2f}): {it["file"]} {it["text"]}', file=sys.stderr)
        if n % 50 == 49: print(f'{n + 1} of {len(jobs)}', flush=True)
    json.dump(done, open(dest, 'w'))
    print(f'{len(done)} lines, how sure (0 is best): mean {np.mean(scores):.2f}, worst {np.min(scores):.2f}')


main()
