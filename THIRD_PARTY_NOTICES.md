# Third-party notices

Pointella bundles no third-party code. It bundles two fonts (see Fonts below).
The webcam plugin and the voice splitter with their libraries live in
phexdsa-ui/pointella-floater, with their own notices there.

## Voices

The characters' voices (`src/chars/voices/`, docs/voices.md) are spoken by a speech model
ahead of time; the files are its output. Nothing of the model is in the repo or the app.

| What | Version | From | License |
| --- | --- | --- | --- |
| Qwen3-TTS, by the Qwen team, Alibaba Cloud (`qwen-tts`; Qwen3-TTS-12Hz-1.7B-VoiceDesign and -Base) | 0.1.1 | pypi.org, huggingface.co/Qwen | Apache-2.0 |
| wav2vec2-lv-60-espeak-cv-ft, by Facebook AI (used while baking only: finds the sounds in the voice files, none of it is shipped) | ae45363 | huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft | Apache-2.0 |

## 3D models

The characters (`src/chars/`, docs/characters.md) are made from these
models: turned into dots, with lines and a rig added. The baked dots
(`src/chars/cast/<name>.js`) are adaptations under the same licence.

| What | Author | From | License |
| --- | --- | --- | --- |
| Sci-fi female armor (`src/chars/cast/models/heroine.glb`) | razzaaqfarhan69 | https://sketchfab.com/3d-models/sci-fi-female-armor-15b8a4e822624801ba4019fd00814450 | CC BY 4.0 |
| Male Sitting Pose (`src/chars/cast/models/hero.glb`) | Imagigoo | https://sketchfab.com/3d-models/male-sitting-pose-ca26a65ccbef41b2acf15258099ca859 | CC BY 4.0 |

CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

## Motion

The shared moves (`src/chars/moves/clips.js`, docs/characters.md) are made from these motion
clips, turned into another form.

| What | Author | From | License |
| --- | --- | --- | --- |
| KinemIQ free game animations; motion from the Universal Animation Library (all moves but the two below) | KinemIQ, Quaternius | https://huggingface.co/datasets/Kinemiq/free-game-animations | CC0 1.0 |
| CMU Graphics Lab Motion Capture Database, clips 135_07 (kick) and 13_17 (block) | Carnegie Mellon University | http://mocap.cs.cmu.edu, as GLB from https://huggingface.co/datasets/codepawl/cmu-mocap-glb | free to copy, modify and redistribute (https://mocap.cs.cmu.edu/faqs.php) |

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with
funding from NSF EIA-0196217.

The moves behind the Moves key of the rigged characters page (`src/chars/moves/more.bin`,
`more.js`) come from Hyper3D Rodin (https://hyper3d.ai), exported by Phex with a paid plan and
turned into the same form. They are part of our characters, not a pack of their own, and the MIT
licence of this repository does not cover them: whoever wants to reuse them asks Hyper3D.

The moves in `src/chars/moves/made.bin` and `made.js` were made from words with Kimodo-SOMA-RP-v1.1 by NVIDIA
(https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1.1, NVIDIA Open Model License), run with kimodo.cpp
(https://github.com/localai-org/kimodo.cpp). Neither the model nor that program is part of this repository.

## In the Android app (APK)

For the dice table (`games/dice.html`), in the dice app,
so it works offline (`android/tools/fetch-vendor.sh`; the page loads them
from cdn.jsdelivr.net in a browser). Each keeps its LICENSE file next to it
in the APK:

| What | Version | From | License |
| --- | --- | --- | --- |
| three.js (`three`: build, examples/jsm geometries, math, environments) | 0.170.0 | npm | MIT |
| cannon-es (`cannon-es`) | 0.20.0 | npm | MIT |
| xterm.js (`@xterm/xterm`, `@xterm/addon-fit`), kept in `tools/studio/xterm/` with its license: the studio's console, on the PC only | 6.0.0, 0.11.0 | npm | MIT |

## Fonts

The mini-games (`games/kit.js`) use two fonts kept in `media/fonts/`, each
with its license file next to it. Both are under the SIL Open Font License 1.1
(https://openfontlicense.org), from github.com/google/fonts:

| Font | File | Copyright |
| --- | --- | --- |
| Bungee | `Bungee-Regular.ttf` | 2023 The Bungee Project Authors |
| Fredoka | `Fredoka.ttf` (variable) | 2016 The Fredoka Project Authors |

Last Man Standing's languages (`docs/lms/languages.md`) add letters those two do not have, under the same license, cut down to
the letters they are for (from the `@fontsource` packages on npm):

| Font | Files | For | Copyright |
| --- | --- | --- | --- |
| Baloo 2 | `Baloo2-*.woff2` | Polish, Vietnamese | 2019 The Baloo 2 Project Authors |
| Nunito | `Nunito-cyrillic.woff2` | Russian | 2014 The Nunito Project Authors |
| Rubik Mono One | `RubikMonoOne-cyrillic.woff2` | Russian titles and numbers | 2015 The Rubik Project Authors |
| Jua | `Jua-korean.woff2` | Korean | 2018 The Jua Project Authors |

## Data taken into the repository

The sample recording in `media/` has its own notes in
[media/LICENSE.md](media/LICENSE.md).
