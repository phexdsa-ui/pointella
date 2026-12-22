# The model kit

From a picture to a ship, a building or a gear piece in the repo. Phex (2026-12-22), on a list of tools that would save
hand work: "sounds good. do it all". Before it, the scripts lay outside the repo and every engine, brightness and
direction was found and typed by hand.

| Tool | What |
| --- | --- |
| `tools/model-kit/sogni.mjs` | asks Sogni for a picture, a changed picture, or a model from a picture |
| `tools/model-kit/finish.mjs` | the raw model stands up, nose to +z, only its colour, compressed, and the light copy for the highlights: about 3 s |
| `tools/model-kit/look.mjs` | one picture with every side of it, the back with a grid |
| `tools/model-kit/geometry.mjs` | the maths; test: `tests/test-model-kit.html` |
| `src/chars/gear/bake-piece.mjs` | the same step for a gear piece, which hangs on a body ([gear.md](gear.md)) |

What each needs installed (outside the repo) and every option stands at its top.

## The steps

1. **The picture.** One object, three-quarter view from slightly above, nose to the lower left, plain light ground, no
   flames, no text, no people (`sogni.mjs picture` adds that). Say how the engines look from the front ("closed armoured
   caps"), else they get glowing discs that face forward. A sister of a ship we have: `sogni.mjs edit` from its
   `source/picture.jpg`. Look at it before going on: a model is only as good as its picture.
2. **The model.** `sogni.mjs model picture.png raw.glb`, 1 to 4 minutes. One picture works better than four views.
3. **Finish.** `finish.mjs --modules … raw.glb src/ships/models/<id>/<id> --kind ship --picture picture.png`.
   Kind: `ship`; `front` for a thing that stands and has a left and a right (turret, gate); `round` for one that has
   none (station). Read what it says: `notes` name what it was unsure of, `ends.says` is the entry's `front`.
4. **Look.** `look.mjs out.jpg src/ships/models/<id>/<id>.glb`. Wrong way round: `--flip`. Too dark or too bright:
   `--gain`. White steel in the team colour: `--white`. A loose part or a made-up back: `--cut`. Dark engines: read
   their middles off the back view, `--engines "x,y;x,y" --r <radius>`.
5. **Light, for the game** (a mothership so far). `game.mjs src/ships/game 1024 <id>`: its light version for Last
   Man Standing's map ([lms/model-ships.md](lms/model-ships.md)). Redo it whenever that ship's model changes.
6. **In.** Delete `<id>.kit.json`. A `README.md` in the folder (its steps and the settings used), an entry with `turn: 0` in
   `src/ships/ships.js` or `src/builds/builds.js`, the doc ([ships.md](ships.md), [builds.md](builds.md)), `NOTICE.md`,
   news in `home.js`. The page and its test read the list by themselves.

## What was tried

All 21 raw models from 2026-12-22 whose files were kept (3 Rim ships, 15 flagships, station, turret, portal) come out
upright with the nose or the front ahead, with no option but the kind, the alien Piercer too, which was turned by hand
before. The six compared side by side with the ones in the repo match them.

- **Brightness** `auto` is a choice: it lifts a dark texture towards one mean light, 1 to 1.7 times. It is a
  start, not a verdict: the alien Piercer got 1.0 and was 1.5 by eye. The ships in the repo keep theirs.
- **The engines' places** are still read by eye, on purpose: a hole in the back is not always an engine.
- `sogni.mjs` is the one part not run against the service since it moved into the repo (the key was not in that session).
