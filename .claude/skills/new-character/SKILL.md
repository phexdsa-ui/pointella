---
name: "new-character"
description: "Add a character to Pointella or fix one's face: picture rules, Tripo models, face points, moods, voice, mouth shapes, tests. Use for a new character or a wrong eye, lid, mouth or mood."
---

# A Pointella character, from picture to talking face

Repo: phexdsa-ui/pointella. The docs are the truth, this is the order. Read first: `CLAUDE.md`, `docs/characters.md` ("Models made with Tripo", "The talking frame", "The Face tool"), `docs/voices.md`.

Only a face to fix? Go straight to step 4.

## 1. The picture

- Start from `src/chars/cast/models/new-character-prompt.txt`: A-pose, neutral face, lips slightly parted, hair off the face, nothing before the mouth, whole body.
- Check it before spending credits: closed lips tear when the jaw opens; strands over eyes or mouth smear.
- Say what it will cost in Tripo credits (about 100 to 130 a character) before starting.

## 2. The models

- Four views, high poly without texture, smart low poly, biped rig, then the texture as its own step. Settings: docs/characters.md, or the README of the newest character.
- Folder `src/chars/cast/models/<id>/`: README.md (steps, credits, what went wrong), `source/`, `views/`, the models.
- `views/face.json`: the nose and the face lines for the dots, measured on a front render.

## 3. The entry

In `src/chars/cast/rigged.js`: the entry, and an import of its `face.js`. To begin, copy a similar character's `face.js` (a muzzle: polar-bear, which also needs `depth`).

## 4. The face

Never type points in blind. Look, change, look again:

```
PW_MODULES=<folder>/node_modules node tests/face-shots.mjs <out> <id>
```

1. `<id>-measure.jpg` has both eyes and the mouth on a grid in the points' own units. Read the numbers off it.
   - **Lips** (`seamLine`): on the dark line where the lips meet, the outer two exactly in the painted corners. A few hundredths off gives a slit beside the open mouth.
   - **Upper lid**: the lower edge of the lashes, not their top.
   - **Lower lid**: under all of the white, else white shows when the eye is shut.
   - **Two eyes**: Tripo's faces are not even. Measure each one; use one mirrored eye only when both really match.
   - **chin, eye, brow**: heights. `jawWidth` smaller when hair hangs beside the face; `chinFade` 0 when the neck moves along.
2. Write them to `face.js`, run again, and look at `<id>-points.jpg`: shut (no white), open (clean corners), oo (cheeks not pulled in), jaw (neck still).
3. **Paint the eyes, for every new character**: the generators smear them. Once the `eyes` points are right, run `tools/model-kit/eyes.mjs` (docs/characters.md, "The eyes"; its header says what it needs beside it; it came with PR 658):
   ```
   node eyes.mjs <in.glb> <out.glb> <face.js> <nose x,y> [r,g,b of the iris] [z]
   ```
   - The nose is the one in `views/face.json`. The iris colour comes from the character's picture. Add `z` when the model faces +z (Tripo's face +x; `z` is not tried yet).
   - It works on the textured model, before any clothes are put on. Keep the file without painted eyes: if the points move later, run it again on that one.
   - Take the pictures again: iris and pupil clear in both eyes, no white when shut, half shut and aside clean, not brighter than in the character's picture.
4. `<id>-moods.jpg`: each mood readable and none a grimace. Set only what is wrong: `moods: { joy: { smile: 0.75 } }`, a whole mood's `strength`, `talk: { jaw, lips }`.
5. If a change makes it worse (a jagged lid), go back to the numbers before. Points cannot mend a smeared texture or a badly shaped lid: smeared eyes get step 3, for anything else say so, and fix the model.

Phex can do the same by hand in the Face tool (`games/face.html`). Settings they send (Save or Copy) go in as `models/<id>/face.js`: check that it holds only `export default` and data, then take the pictures.

## 5. Voice and mouth shapes

- Describe the voice in `VOICES` (`src/chars/voice.js`), then `render.mjs`, then `visemes.mjs`: commands and setup in docs/voices.md. About half an hour a character on a cloud machine.
- A new line needs a mood in `src/chars/voices/moods.js`.
- Any recording made again needs `visemes.mjs` again.

## 6. Tests, docs, pull request

- Run with `tests/run-all.mjs`: test-res-chars, test-cast (`tests/test-cast.html?who=<id>` in a browser: just the new one), test-face-tool, test-lips, test-talk, test-rigged, test-voice; two or three at once on 4 cores. Then `node tests/check-lists.mjs`.
- A character the chill opening shows also needs its files in `android/lms/build.gradle.kts`.
- Docs: the character's row in docs/characters.md, its README, what is left in docs/gaps.md, a news line in `home.js`.
- Show Phex a before and after picture. Say what was not tried on a phone.
