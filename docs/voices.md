# Voices

The characters talk with real voices (Phex: "real voices. are there free ones?", then "yes" to
Kokoro rendered ahead of time, one voice a character, small files the lip sync follows).

## How it works

- **Kokoro** ([Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache-2.0, voices
  included) speaks every line once, ahead of time, in each character's own voice. Nothing runs on
  the phone but playing a small file: no speech model in the page, no service, no cost.
- **The lines** are every line a character can say: the story scene's talk (`TALK`, `TALK_BOSS`,
  `TALK_CORE`, `TALK_STORY` in `src/story/scene.js`, with each ship count `{n}` it can get, 3 to 6
  flying past and 3 or 4 round a boss, and each monster's name `{boss}`) and the talking frame's
  (`TALK_LINES` in `src/chars/talk.js`) and the chill opening scene's chat (`games/lms/opening-lines.js`).
  `src/chars/voices/lines.js` lists them.
- **The files**: `src/chars/voices/<character>/<key>.ogg`, mono Ogg Opus at 20 kbit/s (about 8 KB
  a line), the silence at both ends cut to a little. The key is a hash of the line's words
  (`lineKey`, FNV-1a), so the page finds a line's file from its words alone.
  `src/chars/voices/index.js` (written by the renderer, never by hand) says which lines each
  character has a file for. About 120 lines × 9 characters, about 9 MB; the APK carries them too
  (it copies `src/**`).
- **Playing** (`src/chars/voice.js`, `createVoice`): a line's file is fetched and decoded when it
  is said (kept for the next time), played through Web Audio. Its loudness (`envelopeOf`, 50
  steps a second) and how much of it is said at each moment (`spokenOf`: pauses add nothing) come
  from the decoded sound itself, so nothing about their timing is stored.
- **The lip sync follows it** (`src/chars/talk.js`): the words type as the voice says
  them (how much is said × the line's length); the mouth takes the shape of the sound the
  recording says at that moment (`mouth`, see Mouth shapes below), the jaw a little wider on loud
  ones. Where a recording has no shapes yet, the older way holds (`level`): the letter on show gives the
  shape, the jaw opens with the loudness (a letter's jaw × (0.45 + 0.8 × loudness)), and in a pause
  (loudness under 0.08) the mouth rests. Without a voice file (a new line not rendered yet, a
  character without a voice, sound off) the line types at its own pace with the letters alone.
- **Sound starts on the first touch** (a browser only lets sound start from one): until then the
  lines type without it. The scene's first touch also goes full screen.

## Mouth shapes

Phex, asked whether the faces should be rigged better: "yes", to a mouth shape for each sound, timed
from the recordings, and faces that follow each line's mood.

- **Made ahead of time**, like the voices: `src/chars/voices/visemes.mjs` (with `visemes.py`) turns a
  line's words into their sounds (espeak-ng), finds when each one is said in its recording (a speech
  model that hears sounds, [wav2vec2-lv-60-espeak-cv-ft](https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft),
  Apache-2.0, held to the known sounds) and writes `src/chars/voices/<character>/mouth.json`:
  `"<line key>": ["<key of the recording>", "<shapes>"]`. About 14 KB a character; nothing runs on the phone.
- **The shapes** (`VISEMES` in `src/chars/visemes.js`), a letter and how many steps of 0.02 s it lasts
  (base 36): `A` ah, `E` eh, `I` ee, `O` oh, `U` oo and w, `M` lips shut (m, b, p), `F` f and v, `S` s and z,
  `C` sh, ch and j, `T` t, d, n, l and th, `K` k, g and h, `R` r, `_` a pause. `M4A5` is "ma".
- **Playing**: `line.mouth()` in `src/chars/voice.js` is the shape now, 0.045 s ahead of the sound (`LEAD`:
  a mouth shapes a sound before it is heard). Shapes glide into each other; m, b, p, f and v are held whole.
- **A new recording** of a line does not match its shapes any more (the first part of the entry is a hash of the
  file), so the loudness moves the mouth until `visemes.mjs` has run again. `tests/test-lips.html` fails until then.
- The Last Man Standing opening keeps the loudness mouth (`createVoice({ shapes: false })`): its small flat
  portraits only open and shut.

After `render.mjs`, run it (only new and changed recordings are done; about 1.5 min a character from nothing on 4 cores):

```
v/bin/pip install torch transformers phonemizer espeakng-loader numpy     # once, outside the repo
# once: config.json, vocab.json and pytorch_model.bin from huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft
node src/chars/voices/visemes.mjs --model <their folder> --python v/bin/python [--only <character>] [--again]
```

## The voices (a choice made while building, for Phex to listen to)

| Character | Name | Kokoro voice | Speed |
| --- | --- | --- | --- |
| warrior | Ivan | `am_fenrir` (deep) | 0.92 |
| mechanic | Nova | `af_heart` | 1.05 |
| green-man | Jade | `am_michael` | 1.0 |
| captain | Marek | `bf_emma` (British, the navy captain) | 0.97 |
| raider | Rook | `af_kore` | 1.0 |
| punk-man | Spike | `am_puck` | 1.08 |
| punk-woman | Nyx | `af_aoede` | 1.08 |
| femme-fatale | Vesper | `af_bella` (low, slow) | 0.9 |
| polar-bear | Bärchen | `bm_george` (deep, British, slow) | 0.88 |

`VOICES` in `src/chars/voice.js`. Bärchen's voice is there before his model: his lines are ready
when he joins `rigged.js` as `polar-bear`.

## Pages

- **Story scene** (`games/scene.html`): each line said by its speaker; a **Voice** disc in the top bar (three
  growing dots, dim when muted) mutes and unmutes; `?voice=0` starts muted. A tap while a line is said finishes it and stops the voice.
- **Talking frame** (`games/talk.html`): the character says each line in its voice; a **Voice**
  pill; `?voice=0`.
- **Last Man Standing's chill opening scene** ([lms/opening.md](lms/opening.md)): each chat line in its
  speaker's voice, the portrait's mouth by its loudness; sound starts with the Tap to begin card (or Start);
  `?voice=0`. The app carries only those lines' files.
- **Promo**: plays silent (the held clock, `src/promo/clock.js`, turns voices off; the talk shots
  ask `?voice=0`), since its pictures are stepped, not played.

## Making the files again

After a new or changed line, or a changed voice:

```
python -m venv v && v/bin/pip install kokoro-onnx soundfile        # once, outside the repo
# the two model files, once: kokoro-v1.0.onnx and voices-v1.0.bin from
# github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
node src/chars/voices/render.mjs --model <their folder> --python v/bin/python [--only <character>] [--again]
```

It speaks only the lines with no file yet (`--again`: all of a character's, after a voice change),
drops the files of lines no longer said and writes `index.js`. ffmpeg with libopus encodes. On a
cloud machine with 4 cores the whole cast took about an hour; a new line takes seconds.
`tests/test-voice.html` fails while a line has no file.

## Licences

Kokoro-82M: Apache-2.0 (the model and its voices). kokoro-onnx (the runner): MIT. espeak-ng
(turns words into sounds while rendering, GPL-3.0) runs only on the machine that renders; nothing
of it is in the repo or the app; the same holds for visemes.mjs, whose model (wav2vec2-lv-60-espeak-cv-ft) is Apache-2.0.
The voice files are our own output (THIRD_PARTY_NOTICES.md).
