# Voices

The characters talk with real voices (Phex: "real voices. are there free ones?", then "yes" to
voices rendered ahead of time, one voice a character, small files the lip sync follows). The first
set (Kokoro, PR 364) was "sufficiant for starters but they got no emotion"; of the emotional ones
Phex picked Qwen3-TTS ("2nd is beautiful"), and of three ways to keep each character one person,
one acted take a mood ("3"). The comparisons: `/mnt/project-files/voices/emotion-compare.mp3`,
`qwen-steady-compare.mp3` (project files).

## How it works

- **Qwen3-TTS** ([Qwen/Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS), Apache-2.0; the
  1.7B VoiceDesign and Base models, safetensors from the official Hugging Face pages, no remote
  code) speaks every line once, ahead of time. Nothing runs on the phone but playing a small file.
- **A voice in words**: each character is described (`VOICES[id].desc` in `src/chars/voice.js`:
  age, voice, accent). Bärchen's is extra deep and growly (Phex: "got no deep bearish voice").
- **One acted take a mood** (`src/chars/voices/<id>/takes/<mood>.ogg`, kept in the repo): the
  voice design model says a mood sentence (`TAKES` in `qwen.py`) as the description and the mood
  ask (fury through clenched teeth, panic, laughter, grief, amazement, calm). The calm take is the
  character's voice; of three tries of each other mood, the one whose speaker embedding is closest
  to it is kept, so angry Ivan and calm Ivan are still Ivan.
- **Every line in its mood's voice**: the clone model says each line from its mood's take (the
  take's voice and manner), three lines at once (more ran out of 16 GB of memory). A line's mood is `moodOf(text)` in
  `src/chars/talk.js`: given by hand for every line the cast says now (`LINE_MOODS` in
  `src/chars/voices/moods.js`, a choice made
  while building; `{n}` and `{boss}` stand for any number and name), else guessed from its words.
  The face shows the same mood, so voice and face agree.
- **The lines** are every line a character can say: the story scene's talk (`TALK`, `TALK_BOSS`,
  `TALK_CORE`, `TALK_STORY` in `src/story/scene.js`, with each ship count `{n}`, 3 to 6 flying
  past and 3 or 4 round a boss, and each monster's name `{boss}`), the talking frame's
  (`TALK_LINES` in `src/chars/talk.js`) and the chill opening's chat (`games/lms/opening-lines.js`).
  `src/chars/voices/lines.js` lists them. What only one character says (Relic dealer, `games/relic/words.js`; the pirates' live shot, `src/story/pirate-lines.js`; the intro, `src/story/intro/cut.js`; the crew's stories, `src/story/crew-stories.js`; Future's word on who wants to talk, `src/story/future-calls.js`) is
  spoken by that one alone: `spokenLines({ who })`.
- **The files**: `src/chars/voices/<character>/<key>.ogg`, mono Ogg Opus at 20 kbit/s (about 8 KB
  a line), the silence at both ends cut to a little. The key is a hash of the line's words
  (`lineKey`, FNV-1a), so the page finds a line's file from its words alone.
  `src/chars/voices/index.js` (written by the renderer, never by hand) says which lines each
  character has a file for. About 130 lines × 9 characters, about 9 MB; the APK carries them too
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
- **Mandatory** (Phex: "creating a shapes file is mandatory in our pipeline"): `render.mjs` runs `visemes.mjs`
  itself at the end, and `tests/check-lists.mjs` (the GitHub check on every push and pull request, about half a
  second for all files) fails on any voice file without its shapes, or with shapes from an older recording.
- The Last Man Standing opening keeps the loudness mouth (`createVoice({ shapes: false })`): its small flat
  portraits only open and shut.

`render.mjs` runs it (only new and changed recordings are done; about 1.5 min a character from nothing on 4 cores).
Alone, after recordings changed some other way:

```
v/bin/pip install torch transformers phonemizer espeakng-loader numpy     # once, outside the repo
# once: config.json, vocab.json and pytorch_model.bin from huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft
node src/chars/voices/visemes.mjs --model <their folder> --python v/bin/python [--only <character>] [--again]
```

### Fixed by hand

Phex: "solutions for problems like faces, the face adjustment, the lip adjustment, need tools". The **Lip tool**, `games/lips.html`
(a card on the start page): a character's recorded line under the face that says it.

- **The strip**: a block for each sound, as wide as it lasts, with the loudness in it; the sound under the middle line is the one on the
  face. Drag the strip, tap a block, or tap the whole line above it. The colour says what the mouth does: open amber, wide mint, round lilac,
  shut coral, lip at the teeth rose, tongue blue.
- **Another shape** from the keys; **longer or shorter** by the two dots under the block; **Split** and **Remove**. A line always stays as
  long as its recording: what one sound gets, its neighbours give.
- **Play** the line, **Here** only what is round this sound, **Slow** at half speed (the voice keeps its pitch). While it plays the mouth is
  `LEAD` ahead, as in the games; while it stands it shows exactly what lies under the middle.
- **Undo, Reset** (this line as in the file), **Copy, Save**: all fixed lines of this character, `<character>-lips.json`. Until then they are kept
  on the device; a dot in the list marks them.
- **Into the games**: `node src/chars/voices/fix-mouth.mjs <file>` puts them into the character's `mouth.json`, as entries with a third part,
  `"hand"`. A line recorded again since is left out and named. `visemes.mjs` keeps entries made by hand, with `--again` too, for as long as the
  recording is the same.
- The changes themselves (`src/chars/lip-edit.js`) know nothing of the page. Test: `tests/test-lip-tool.html`.
- Not in it: Jade (dots only), new shapes, how strong a shape is on a face (that is the Face tool, under Mouth), moods.
- Choices made while building, for Phex to confirm: the sounds' words on the keys, the colours, half speed, 0.35 s before and after for Here.

## The voices (a choice made while building, for Phex to listen to)

`VOICES` in `src/chars/voice.js`: Ivan (warrior, very deep gravelly bass, Eastern European), Nova
(mechanic, bright husky mezzo), Jade (green-haired man, easy baritone), Marek (navy captain,
firm British alto), Rook (raider, smoky alto, Scottish), Spike (punk man, raspy tenor, London),
Nyx (punk woman, sharp and sarcastic), Vesper (femme fatale, sultry contralto, French), Bärchen
(polar-bear, booming growly bass, German), Doge (light, soft tenor, innocent and very sure of himself), Delinda (rebellious psionic princess, refined mezzo with a
defiant edge, written from Phex's story: "she is a princess and psionic. rebelic daughter of the leader of an
elite human faction").

Future (2026-12-31): clear, warm and calm, with a quiet strength that can turn firm, a light British accent.

The four space raiders (2026-12-24, [characters.md](characters.md)), each with a rasp for the undead: Grimm (very low, hollow, slow and dry,
Scandinavian), Echo (cool, breathy and quick, American), Viktor (thin, hoarse and mocking, Russian), Rivet (deep, cracked and
blunt, Northern English).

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

After a new or changed line, a changed mood or description:

```
python -m venv v && v/bin/pip install torch qwen-tts soundfile transformers phonemizer espeakng-loader numpy   # once, outside the repo
# once: the wav2vec2 model folder, as in "Mouth shapes"
HF_HUB_DISABLE_XET=1 node src/chars/voices/render.mjs --python v/bin/python --model <wav2vec2 folder> [--only <character>] [--again] [--new-takes]
```

It speaks only the lines with no file yet, from the kept takes (`--again`: all lines again;
`--new-takes`: new takes too, after a description change), drops the files of lines no longer
said and writes `index.js`, then makes the new recordings' mouth shapes (`visemes.mjs`). The models (about 9 GB) download from Hugging Face on the first run;
16 GB of memory holds one at a time, so the takes' tries come first, then the lines. ffmpeg with
libopus encodes. On a cloud machine with 4 cores: about 25 s a take's try, 1 h for the takes of
the whole cast and about 3.5 h for its lines (about 5 lines a minute); a new line takes seconds. `tests/test-voice.html`
fails while a line or a take has no file.

## Licences

Qwen3-TTS (the code, `qwen-tts` on PyPI, and the models): Apache-2.0. Nothing of it is in the
repo or the app; the voice files and takes are its output (THIRD_PARTY_NOTICES.md).
The first recordings (PR 364) were by Kokoro-82M (Apache-2.0); none of them are left.
visemes.mjs's model (wav2vec2-lv-60-espeak-cv-ft, Apache-2.0) and espeak-ng (GPL-3.0) run only
on the machine that bakes; nothing of them is in the repo or the app.

## The words wait for the voice

Phex: "would you count the text starting, being reset, starting again with voice as a bug?" Yes: a line's words start
once. On the Characters page, the talking frame, the Face tool and the story scene nothing is typed until the voice
file is there, and the mouth rests meanwhile. When it fails to load the words go at once, without it. When it takes longer than `VOICE_WAIT`
(4 seconds, a choice; `src/chars/voice.js`) they go too, and a voice that comes later is dropped. In the story scene the lines have
fixed moments, so they wait a second at most (`STORY_WAIT`, a choice made while building), and each line loads the
next one's voice ahead (`voice.prepare`). Test:
`tests/test-voice-wait.html`, with a file that takes 1.5 s and one that comes too late.
