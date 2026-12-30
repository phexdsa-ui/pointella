# The model kit

From a picture to a ship, a building or a gear piece in the repo. Phex (2026-12-22), on a list of tools that would save
hand work: "sounds good. do it all". Before it, the scripts lay outside the repo and every engine, brightness and
direction was found and typed by hand.

| Tool | What |
| --- | --- |
| `tools/model-kit/sogni.mjs` | asks Sogni for a picture, a changed picture, or a model from a picture |
| `tools/model-kit/character.mjs` | a character model for yourself, in one go: picture or words in, 3D model out (below) |
| `tools/model-kit/finish.mjs` | the raw model stands up, nose to +z, only its colour, compressed, and the light copy for the highlights: about 3 s |
| `tools/model-kit/rodin-ship.mjs` | a ship from Hyper3D Rodin's website: light copy, highlights mesh and full model, its lights in the team's colour ([ships.md](ships.md), "Made with Rodin") |
| `tools/model-kit/hall.mjs` | the Wing halls' pieces from `tools/blender/hall.py`, made light: one small file each and two shared pictures ([lms/wings.md](lms/wings.md)) |
| `tools/model-kit/look.mjs` | one picture with every side of it, the back with a grid |
| `tools/model-kit/match.mjs` | brings a full model's colour to its light copy's and takes some of the metal's darkness away; `amber` for a core that came red |
| `tools/model-kit/tip.mjs` | paints everything ahead of a point as polished silver, for a steel spike that came black |
| `tools/model-kit/roll.mjs` | rolls a finished model about its long axis, for one whose mirror plane `finish.mjs` took wrong; prints which way it spreads |
| `tools/model-kit/relic.mjs` | finishes the Relic fleet's raw models: bronze over gunmetal, and lamps built as shapes of their own, for lights the generator tears or loses ([ships.md](ships.md)) |
| `tools/model-kit/spheres.mjs` | builds the Orb fleet's nine ships by code, no picture and no Sogni: for shapes made of balls, rings and rods ([ships.md](ships.md)); with `--design` it writes the finished models of a ship from the Ship designer ([ship-designer.md](ship-designer.md)) |
| `tools/model-kit/skin.mjs` | the Reef fleet's skin, used by `finish.mjs --skin`; test: `tests/test-model-kit.html` |
| `tools/model-kit/geometry.mjs` | the maths; test: `tests/test-model-kit.html` |
| `src/chars/gear/bake-piece.mjs` | the same step for a gear piece, which hangs on a body ([gear.md](gear.md)) |

Hard, repeating things are built in Blender instead: [blender.md](blender.md).

What each needs installed (outside the repo) and every option stands at its top.

## A character of your own

Phex (2026-12-22): "can i have a simple to use script to generate a sogni character model myself?" It also
works copied out of the repo (`character.mjs`, with `join.mjs` beside it for the sharp face); it needs only Node 22 or newer.

```
node tools/model-kit/character.mjs photo.jpg
node tools/model-kit/character.mjs "an old sea captain with a grey beard, long red coat"
```

It asks for the Sogni key (hidden, not saved; or `SOGNI_API_KEY`), makes two A-pose pictures and opens them. `1` or `2`
makes the model from that one, `r` makes two new ones, `m` changes the picture model, any other words are what to change, `q` stops. Then it checks
that the model is whole (a body, its colours) and opens it in the browser. You get the
`.glb` and `look.html`, a page to turn it around in (it needs the internet for its viewer), in `~/sogni-characters/`.

- `--change "…"`: what should differ from the picture. `--head`: only the head, with a far better face than on a whole
  body. `--as-is`: the picture is ready, straight to 3D. `--fast`, `--slow`, `--out <folder>`, `--help`: all of them,
  also shown before the first question when nothing is typed (Phex: "print it at no command option before asking questions").
- `--pipeline <name>`: the quality, one name for all settings (Phex: "make quality parameters a set for different purposes with
  a single pipeline name"). The sets are `PIPELINES` in `character.mjs`; another purpose is another entry there. `sogni.mjs`
  takes the same names for ships and buildings.

  | | `default` (when nothing is said) | `high` |
  | --- | --- | --- |
  | For | the game | renders, close-ups |
  | Picture model | `qwen` / `zimage` | `qwen-best` / `zimage` (a choice: `zimage-best` spread the arms too wide and left smears round the figure) |
  | Triangles | 300 000 | 700 000 |
  | Colour / normal / shadow texture | 2048 / 1024 / 512 | 4096 / 2048 / 1024 |
  | Face | the body's own | the head's picture, large, laid onto the face |
  | File | about 20 MB | about 65 MB |

  On a whole body `high` gives natural skin where `default` turned it red (same picture, 2026-12-22); the eyes stay unclear on
  both, only a head of its own makes them right. A `--model` typed beside it wins.
- `--views`: four sides instead of one (Phex: "sogni has also 4 views"). After you pick the picture it makes the left, back and right
  side from it and opens them; `left`, `back` or `right` with a few words makes that one again, Enter goes on, `s` takes only the
  front. The model comes from `pixal3d_multiview_int8_i23d`, which only the fast network has (Sogni's
  count of machines on 2026-12-23: 7 there, none on the slow one). So only that one job goes to the
  fast network. When its share is used up, the pictures stay, and `--continue <folder>` builds the model from them later. With
  `--slow` the run stops after the pictures, and `--continue <folder> --slow` takes the front picture alone. Left and right are the
  person's own, as Sogni wants them: swapped, the model stands turned round. The four have to match in hair, clothes, pose and
  size. Not with `--head`. Such a run keeps the content filter on and does not take `db-krea` (a choice made while building). On
  ships several views were clearly worse than one; on a character it is not tried yet, nor whether the sharp face lands as well
  on such a model.
- `--model <name>`: which of Sogni's picture models, `--models` lists them (Phex: "can i select the model?"); `m` at the
  question changes it on the way. Only ones that both networks have and that are not Spark-only at Sogni. From a picture: `qwen` (usual),
  `qwen-best`, `krea`, `flux`, `db-krea` (Dark Beast KREA 2, added by Phex); from words: `zimage` (usual), `zimage-best`, `krea`, `qwen`, `flux`, `db-krea`. The 3D step has no
  choice: only Pixal3D makes models there. Which one is best for characters is not compared yet.
- Always on the subscription, never Spark, and on the slow network (Phex, 2026-12-23: "what doesn't need fastnet shall use
  slownet except told otherwise"). `--fast` tells it otherwise; when the fast one refuses (its share for the day is used up),
  it goes on with the slow one by itself.
- Sogni's content filter is off (`disableNSFWFilter`, Phex's choice), but on for all jobs of a run that makes a sharp head
  (`--pipeline high`) or four views, and a `db-krea` body gets no sharp head (a choice made while building).
- Jobs on the slow network sometimes hang while a new one takes a minute or two (seen 2026-12-22). So each picture is a job
  of its own, a silent job gets another beside it after 4 minutes (2 on the fast network), and with one picture in, the
  other has a minute and a half more. After 25 minutes with nothing it gives up.
- The arms are asked for in words that fit the model (real runs, 2026-12-22): "45 degrees" gives the A-pose with `qwen` from
  a picture and `zimage`, but `krea` from words raised both arms to the camera. "Hanging down" is right for `krea` (three of
  three), but `zimage` then put the hands on the hips. Look at the arms before picking: a bad pose makes a bad model.
- Words give a realistic person; name a look ("cartoon", "anime style") for another. A picture keeps its own style.
- What to expect: no skeleton, so it stands but does not move or talk; the back is made up from the front; chrome tends
  to turn white; small emblems smear. A character for the game's cast still goes the way in
  [characters.md](characters.md).

### A sharp face on the body

Phex (2026-12-22), on the blurry eyes: "you said you want to do highres head on top". `--pipeline high` does it: after you pick
the picture it cuts the head out of it (`cropHead`), makes two close-ups from that, you pick one (`s` skips it), and that
picture itself is laid onto the front of the model's face. `join.mjs` does that in plain Node in about ten seconds:

1. **Look at the model as its picture did** (`through`, `CAMERA`): Sogni builds the model for a camera about 1.7 figures in
   front of its middle, so a face, being nearer, stands higher in the picture than the model's face does from straight ahead.
2. **Stand the model in the picture it was made from** (`stand`), by its outline; its own eyes and mouth may correct that a little.
3. **Find the photo's eyes, nose and mouth in that picture** (`match`). Both are sharp, so this is sure: the same face came
   out at .01 to .43 unlike, another one at .71 and more. Over `FITS` (.6) nothing is laid on, the body keeps its own face.
4. **Give the front of the head a picture of its own** (`join`): the photo in the middle, the body's own colours towards the
   sides, below the chin wherever clothes start (bare skin on both goes on), and on everything behind. Only the lids are moved (6).
5. **Carry its colours round the head** (`recolour`): Sogni can paint hair in the colour of skin, which showed as a pink rim
   and a pink back on Phex's character. Every spot down to the shoulders changes as the photo changed the spots like it: near
   it, as far back, of the same colour. The body's own strands and shadows stay, so the back is plainer than the front.
6. **Press the lids flat** (`eyesIn`, `calmEyes`), before the photo goes on. Sogni makes eyelids as thick rolls, and a sharp eye
   on a roll looks broken (Phex: "that eye lids is your doing?"). The eyes are found in the photo by a plain pattern of a face;
   round them everything finer than a lid is smoothed, each point moving along the picture's line of sight so the photo still
   fits. Nose and mouth keep their shape. Under a visor or dark glasses no eyes are found and nothing moves.

Below the chin the body's own colour stays only where it reaches the picture's edge, as clothes do: a pale spot in the middle of
the neck is a flaw and is covered.

By hand, also with files from earlier runs and without Sogni: `node tools/model-kit/join.mjs body.glb head.png out.glb`. It
takes the `picture-….png` beside the body whose outline fits (or a fourth name) and writes `out.html` to look at.

The first way (PR 430) made the head a second 3D model, cut the body's head off and set it on. Phex (2026-12-23): "severing
head off and reattaching isn't working well", and of the skin and eyes "definitely didn't come from the original rendered heads
quality". A bare neck showed the cut, long hair left pieces, and Sogni's 3D step itself turns the skin red and the eyes
blurry, on the head model too. The photo keeps both, and it needs one 3D job less.

Tried on three models (captain, woman, man with a visor). Weak spots: from the side and behind the hair has the right colour but no strands from the photo; hair below the shoulders keeps its colour; the
shape under the photo stays soft; under a visor's edge old colours can stay. All pictures must be `.png`.

At first the photo was placed by comparing it with the model's own blurred face from straight ahead. Those three came out
right, Phex's next character did not (2026-12-23, "the gap is gone ... but"): eyes, nose and mouth sat too low, with ragged
patches at the brows. Spots as light as the photo's ground (grey eyes, a shine on the skin) were also taken for ground; now
only what reaches the photo's edge is ground (`cutOut`).

Choices made while building: two pictures a round, a stop to look before the 3D step, the folder.

## The steps

1. **The picture.** One object, three-quarter view from slightly above, nose to the lower left, plain light ground, no
   flames, no text, no people (`sogni.mjs picture` adds that). Say how the engines look from the front ("closed armoured
   caps"), else they get glowing discs that face forward. A sister of a ship we have: `sogni.mjs edit` from its
   `source/picture.jpg`. Look at it before going on: a model is only as good as its picture.
2. **The model.** `sogni.mjs model picture.png raw.glb`, 1 to 4 minutes (`--pipeline high` for a render). One picture works better than four views.
3. **Finish.** `finish.mjs --modules … raw.glb src/ships/models/<id>/<id> --kind ship --picture picture.png`.
   Kind: `ship`; `front` for a thing that stands and has a left and a right (turret, gate); `round` for one that has
   none (station). Read what it says: `notes` name what it was unsure of, `ends.says` is the entry's `front`.
4. **Look.** `look.mjs out.jpg src/ships/models/<id>/<id>.glb`. Wrong way round: `--flip`. Too dark or too bright:
   `--gain`. White steel in the team colour: `--white`. A black hull with red light in its gaps (the Thorn ships): `--ember 0.62`; light that spilled over the hull in the picture: `--ember 0.62,110`. Dark steel with violet light
   (the Dusk ships): `--violet 1.1,1.2`, its settings at the top of the file. Red armour with bare steel (the Aexes ships): `--crimson`, which brings the red and the steel of every ship to the same light. Dark pewter with a violet and teal sheen, pearl and aqua lights
   (the Reef ships): `--skin '{"mean":0.25}'`, its settings in `skin.mjs`; it gives every ship of a fleet one look whatever shade Sogni gave it. Sideways although the program says it stands: `--turn`; a crooked tail: `--bend`;
   lopsided: `--mirror -0.03` keeps one side and doubles it. Legs or a tail the generator made up: `--press -0.055` flattens what is under that height and leaves no hole.
   `--maps` keeps the relief and the metal that Sogni delivers beside the colour (6 to 10 MB instead of 4): the page then shows real depth and shine
   (`mirror` in `src/ships/load-ship.js`; polished metal that looks dull there: [ships.md](ships.md), "What metal mirrors"). Phex called a model without them "general low quality"; new ships use it. The high pipeline
   (700 000 faces, 4096 texture) hardly showed on a ship once the maps were in, so `finish.mjs` brings such a model down to 300 000 and 2048. A loose part or a made-up back: `--cut`. Dark engines: read
   their middles off the back view, `--engines "x,y;x,y" --r <radius>`, or `"x,y,r;x,y,r"` when they differ in size.
   High quality (monsters and whales, Phex: "high quality ones"): the high pipeline's model, then `--maps` (keeps relief
   and metal), `--faces 300000 --texture 2048`. Something seen from above whose front should look up: `--tip <degrees>`.
5. **Light, for the game** (any ship it flies). `game.mjs src/ships/game 1024 <id>`, a flagship with 512, a small ship with 256: its light version for Last
   Man Standing's map ([lms/model-ships.md](lms/model-ships.md)). Redo it whenever that ship's model changes. A beast finished with `--ember` keeps its glow there: what shines by itself goes in the see-through part of `<id>-relief.webp`.
6. **In.** Delete `<id>.kit.json`. A `README.md` in the folder (its steps and the settings used), an entry with `turn: 0` in
   `src/ships/ships.js` or `src/builds/builds.js`, the doc ([ships.md](ships.md), [builds.md](builds.md)), `NOTICE.md`,
   news in `home.js`. The page and its test read the list by themselves.

## Laying the picture back on

A model's texture is softer than its picture: up close the borders between two colours are ragged and fine panel lines are gone
(Phex on the first Regal ship: "fear they are too low quality"). For the Regal ships the picture went back onto the model before `finish.mjs`:

1. **The camera.** Pixal3D leaves the model turned as its picture saw it, so only a small fit is needed: the model drawn from there
   is compared with the picture by kind of colour (white, gold, black, ground), not by the colours themselves.
2. **A small bend.** The picture is bent a few pixels (optical flow, smoothed) so its edges lie on the model's. Large shifts are not trusted.
3. **Bake.** What the camera sees goes into the texture (4096), and the same picture mirrored onto the far side through the model's
   mirror plane. What neither sees, the back and the underside, keeps the model's own colours.
4. **Metal.** What is gold in the picture becomes metal, white and black do not. Half metal looks like chrome, so it is one or the other.

It needs a model that is the same left and right. A soft, flowing picture gives a melted model that no texture saves: make the picture
again. Editing one good ship's crisp picture into its sister gave clean, matching models every time. The scripts (Python with OpenCV, and a
browser for the bake) lie in the project's files, not in the repo yet ([gaps.md](gaps.md)).

## Clips and music

`sogni-clips.mjs` sends video clips (from a first picture) and music to Sogni and fetches them later; the jobs stand in a file, its top says how. Moved here
2026-12-29 from the scripts of the battle video and the parade, put together into one; run with a made-up Sogni only (`tests/tools-test.mjs`), not yet for real.

## What was tried

All 21 raw models from 2026-12-22 whose files were kept (3 Rim ships, 15 flagships, station, turret, portal) come out
upright with the nose or the front ahead, with no option but the kind, the alien Piercer too, which was turned by hand
before. The six compared side by side with the ones in the repo match them.

- **Brightness** `auto` is a choice: it lifts a dark texture towards one mean light, 1 to 1.7 times. It is a
  start, not a verdict: the alien Piercer got 1.0 and was 1.5 by eye. The ships in the repo keep theirs.
- **The engines' places** are still read by eye, on purpose: a hole in the back is not always an engine.
- **The slow network** (2026-12-23, twelve buildings): when the fast one's daily share is used up, `sogni.mjs`'s own
  picture models hung for minutes there; `krea2_turbo_fp8_scaled` (8 steps) made a picture in 10 to 80 s from the same words,
  and `pixal3d_int8_i23d` a model in 4 to 10 minutes. Say what a thing is not: "gas tanks" came out as camping-gas
  bottles, a "warship hull" as a sea ship, "bronze cannons" as muzzle loaders.
- **One name at Sogni** (2026-12-23): a program that signs in with a new `appId` each run uses up the address's names for
  the day ("Too many app-ids for this address", 4061) and then nothing connects until 00:00 UTC. Both programs keep one
  (`appId` in `character.mjs`); a second one at the same time gets another with `SOGNI_APP_ID=<name>`, always the same.
- **The queue is the account's** (2026-12-23): with several programs at once it fills up ("maximum queued jobs reached",
  4079) and a new job shows as failed at once. Nothing is wrong with it: send it again later, one at a time.
- `sogni.mjs` is the one part not run against the service since it moved into the repo (the key was not in that session).
