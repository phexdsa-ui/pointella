# Characters in dots

Full characters (head and shoulders, hair, armour, glowing tech), a heroine
and a hero, drawn as lit
dots, that blink, look round, talk and take moods. Page:
[games/characters.html](../games/characters.html). Code: `src/chars/`. Tests:
[tests/test-chars.html](../tests/test-chars.html).

## What Phex asked for

- 2026-12-17: "real hot and tough looking man and woman with the dotface
  engine", then sci-fi heroine portraits as the reference (hair, armour,
  suits, glowing tech).
- No picture turned into dots: "we cant do B. got to enhance A. sorry but no
  real hair. hair got to be shaders too. lights".
- "i need 3D models in the end ... maybe even get some templates". Phex
  picked the models (Sketchfab, CC BY) and will add credits "when i like what
  you did" (the credit is already on the page and in
  [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)).
- "draw lines for highlighs as with the dot faces", "really strong dot lines
  in the face ... like the pointella faces mouth, brows", "enhance the body
  with such highlights".
- "we can make those talk and animate them? aka write a dot engine for
  characters?" Then "yes".

## How it looks

- Every surface is dots, lit by a key light that slowly sweeps, a coloured
  rim light and a little specular.
- Hair is dots too, lit as strands (anisotropic, like real hair shine),
  never a picture.
- The model's own lights (emissive map) glow.
- **Strong lines**, as on the Pointella face: brows, eyelids, nose, mouth in
  the face's blue; the armour's long sharp edges as blue dot lines; the
  hair's lock edges as soft gold lines. Short scraps of edge are dropped
  (choice: under 2 world units on the heroine), and her sculpted armour's
  zigzag edges are smoothed.
- The page keeps the brand UI: night ground, pills, the face's blue on the
  primary button, a mood dot on the Mood pill, the speech bubble for what
  she says.

## How it moves

Characters run on the same core and face parameters as the dot face
(`src/face/params.js`), so the same commands drive them:

| Command | What it does |
| --- | --- |
| `expression:set` / `mix` / `mood` | Moods from the same presets as the face (`src/plugins/presets.js`). |
| `lipsync:mic` / `lipsync:play` | The mouth follows your voice or a song, as on the face. |
| `life:say { text }` | Talks: the jaw opens and shuts in syllables (about 2 a second, gliding on a soft spring; Phex: the first, snappier mouth "looks too hasty"), the brows lift a little, the head nods. A word takes 0.45 s when there is no voice. |
| `life:hush`, `life:still` | Stop talking; hold still (no blinks, no idle moves). |

On its own (src/chars/life.js) a character blinks every 2 to 5 s, drifts its
head and moves its eyes now and then. Say uses the phone's own voice
(speech synthesis) when it has one, with a higher pitch for the heroine
(choice); without one only the mouth moves.

The rig needs no skeleton: every dot carries four weights (jaw, lids, brows
and mouth corners, head), set at bake time from the face's place on the
model. The head turns round a point in the neck; the jaw drops the skin
under the mouth and the lower lip line; the upper lids close down to the
lower ones; irises fade when the eyes shut and follow the gaze; a smile
lifts the mouth line's corners; breathing lifts everything a little.

## How a character is made

1. A model (GLB) in `src/chars/cast/models/` and a definition
   `src/chars/cast/<name>.def.js`: the nose tip and the face's lines,
   measured on the model's front view (world units, the model x10), which
   part is skin, hair or armour, the lights, the lines it says.
2. `node src/chars/cast/bake.mjs <name> --three <node_modules/three>`
   samples it in headless Chromium and writes `src/chars/cast/<name>.js`:
   every dot in 17 bytes (`src/chars/pack.js`), about 230 000 dots and 5 MB
   for the heroine at density 1100 (choice: the phone's look without the
   load time of the full 1600).
3. The app loads only the baked file: no three.js, no model, no sampling.
   What hides what is drawn from the dots themselves (a first pass of bigger
   invisible discs, pushed back from the eye), so no mesh is shipped.

## The cast

| Name | Model | State |
| --- | --- | --- |
| Heroine | "Sci-fi female armor" by razzaaqfarhan69, CC BY 4.0 | In the app. |
| Hero | "Male Sitting Pose" by Imagigoo, CC BY 4.0 | In the app (arms lowered from the T-pose, his suit's own orange lights). Its material names another artist's "vanguard soldier"; Phex: "there are thausand vanguard soldiers..." and chose to add him with the credit (2026-12-18). If the original artist objects, he comes out. |

Models Phex sent that were left out: a uniform girl (an anime schoolgirl
look), an alien woman (Sketchfab Standard licence, not allowed in an open
repo), "Astro duke" (a flat picture on a plane, not a 3D model).
