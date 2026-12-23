# Third-party notices

Pointella bundles no third-party code. It bundles two fonts (see Fonts below). The webcam plugin
(`src/plugins/facetrack.js`) and the voice splitter (`src/audio/split.js`)
load these at runtime, from their own hosts:

| What | Version | From | License |
| --- | --- | --- | --- |
| MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) | 1.3.0 | cdn.jsdelivr.net | Apache-2.0 |
| Face Landmarker model (`face_landmarker.task`) | float16/1 | storage.googleapis.com | Apache-2.0 |
| ONNX Runtime Web (`onnxruntime-web`) | 1.31.1 | cdn.jsdelivr.net | MIT |
| Demucs Web (`demucs-web`), by timcsy | 1.0.2 | cdn.jsdelivr.net | MIT |
| HTDemucs model, ONNX export (`htdemucs_embedded.onnx`) | main | huggingface.co/timcsy/demucs-web-onnx | Demucs by Meta, MIT; see the model page |

Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0

Copyright for MediaPipe: Google LLC. Demucs: Meta Platforms, Inc.
MIT License: https://opensource.org/license/mit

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

## In the Android app (APK)

The APK build (`.github/workflows/android-overlay.yml`) also bundles, for
Listen's AI voice filter (`VoiceModel.java`):

| What | Version | From | License |
| --- | --- | --- | --- |
| ONNX Runtime for Android (`onnxruntime-android`) | 1.20.0 | Maven Central | MIT |
| Spleeter 2-stem vocals model, by Deezer | 2stems | github.com/deezer/spleeter | MIT |
| Its 8-bit ONNX export (`sherpa-onnx-spleeter-2stems-int8`), by k2-fsa | source-separation-models | github.com/k2-fsa/sherpa-onnx releases | Apache-2.0 |

For Tools › Switch account (`GameTools.java`):

| What | Version | From | License |
| --- | --- | --- | --- |
| Shizuku API (`dev.rikka.shizuku:api`, `:provider`), by RikkaApps | 13.1.5 | Maven Central | Apache-2.0 |

The build makes the model take short windows (`android/tools/free-frames.py`);
the weights are not changed.

For the dice table (`games/dice.html`), in both Pointella and the dice app,
so it works offline (`android/tools/fetch-vendor.sh`; the page loads them
from cdn.jsdelivr.net in a browser). Each keeps its LICENSE file next to it
in the APK:

| What | Version | From | License |
| --- | --- | --- | --- |
| three.js (`three`: build, examples/jsm geometries, math, environments) | 0.170.0 | npm | MIT |
| cannon-es (`cannon-es`) | 0.20.0 | npm | MIT |

## Fonts

The mini-games (`games/kit.js`) use two fonts kept in `media/fonts/`, each
with its license file next to it. Both are under the SIL Open Font License 1.1
(https://openfontlicense.org), from github.com/google/fonts:

| Font | File | Copyright |
| --- | --- | --- |
| Bungee | `Bungee-Regular.ttf` | 2023 The Bungee Project Authors |
| Fredoka | `Fredoka.ttf` (variable) | 2016 The Fredoka Project Authors |

## Data taken into the repository

`src/face/person/canonical.js` holds a table of 39 vertex positions taken
from MediaPipe's canonical face model (`canonical_face_model.obj`, MediaPipe
Face Mesh, Copyright Google LLC, Apache-2.0). The person face uses it as the
average human face.

The sample recording in `media/` has its own notes in
[media/LICENSE.md](media/LICENSE.md).
