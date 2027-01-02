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
- The page keeps the brand UI: night ground, tabs and keys with icons ([ui-patterns.md](ui-patterns.md), "A viewer page"), the face's blue on the
  key that is on, the speech bubble for what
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

Phex named them (2026-12-21), the names the pages show: Ivan (warrior), Nova (mechanic), Jade
(green-haired man), Marek (navy captain), Rook (raider), Spike (punk man), Nyx (punk woman),
Vesper (femme fatale), and Bärchen, the polar bear man (`polar-bear`); later Delinda (Delinda Sheridan, a friend's character Phex sent), Doge (`doge`) and Future (`future`), and the four space raiders Grimm, Echo, Viktor and Rivet. The folders keep their old ids.

| Name | Model | State |
| --- | --- | --- |
| Heroine | "Sci-fi female armor" by razzaaqfarhan69, CC BY 4.0 | In the app. |
| Hero | "Male Sitting Pose" by Imagigoo, CC BY 4.0 | In the app (arms lowered from the T-pose, his suit's own orange lights). Its material names another artist's "vanguard soldier"; Phex: "there are thausand vanguard soldiers..." and chose to add him with the credit (2026-12-18). If the original artist objects, he comes out. |

| Bärchen | Made with Tripo from Phex's picture (a polar bear man with a third mechanical arm folded over his shoulder) | In `models/polar-bear/`, like the five above, textured. `muzzle: true` in `rigged.js` (the resource checks expect a dark nose and allow face lines out to 0.7); his face rig reaches the muzzle with `depth` 0.75 in his marks (how far behind the nose tip the face goes; 0.32 for the others): he talks in the talking frame and the tour (Phex: "and why is the bear silent? 😅 got no deep bearish voice"). |
| Delinda | Delinda Sheridan, Phex: "she is a princess and psionic. rebelic daughter of the leader of an elite human faction". Made with Tripo from a picture Phex sent (a friend's character), its mouth redone on the Tripo website to part the lips | In `models/delinda/`, like the five above, textured; face lines measured, `jawWidth` 0.26 for the loose strands beside her face. Her voice is described in `src/chars/voice.js`; its files come from the voices render. |
| Warrior | Made with Hyper3D Rodin from Phex's picture (a blond barbarian in gold plates and fur, bare-chested, empty hands), hair, skin, eyes and boot lights painted by us; Tripo's model of him with cape, cross and gun was used until 2026-12-23 | Models: `warrior.glb` (rigged), `warrior-low.glb`, `warrior-high.glb` (1 million faces), `warrior-tex.glb`; views and face lines in `models/warrior/views/`. On the rigged characters page ("Models made with Rodin", below). |
| Doge | A humanoid Shiba Inu, gamer and investor (Phex: "a humanoid doge face dog", "He is a gamer and big investor"), Relic dealer's first customer. Picture by Sogni, model and skeleton by Hyper3D Rodin through its connector, nothing painted over | In `models/doge/`, like the mechanic; `muzzle: true`; `guest: true` keeps him out of Brawl's roster, which is two full rows without him. No gear and no commander yet (no colour map). |
| Future | The Aerie's queen, an AI (Phex: "her place as queen is fine"). A woman with a unicorn's horn in white and gold armour, a lighthouse on her belt. Body by Tripo from Phex's pictures, curls by Hyper3D Rodin, horn, circlet and earrings built by script | In `models/future/`, like the mechanic; The armour is her form for battles (Phex: "she will also be a targeting assistant in battles. just in her other form"); two more looks, **Peace** (the white suit, long open skirt) and **Queen** (her gown): "Future's other looks" below. `guest: true` keeps her out of Brawl for now, whose roster is full. `worn` in her own entry: curls that swing and jewels she always has on ("What swings"). No gear (no colour map). |
| Grimm, Echo, Viktor, Rivet | The space raiders (below): pictures by Sogni, models and skeletons by Hyper3D Rodin through its connector, eyes painted by us | In `models/<id>/` (`grimm`, `echo`, `viktor`, `rivet`), like the mechanic; `undead` and `guest` in `rigged.js`: grey skin, not in Brawl. |
| Mechanic | Made with Hyper3D Rodin from Phex's picture (a hangar mechanic, stood up in an A-pose with Tripo's image generation), her eyes painted by us; Tripo's model of her was used until 2026-12-23 | Models: `mechanic.glb` (rigged), `mechanic-low.glb`, `mechanic-high.glb` (1 million faces), `mechanic-tex.glb`; views and face lines in `models/mechanic/views/`. On the rigged characters page ("Models made with Rodin", below). |
| Captain, Raider, Punk man, Punk woman, Femme fatale | Made with Tripo from Phex's pictures with the face rules (step 0 below: A-pose, neutral face, lips slightly parted, a dot-ring badge of our own) | In `models/<id>/` (`captain`, `raider`, `punk-man`, `punk-woman`, `femme-fatale`): `<id>-high.glb` (about 1 million faces), `<id>-low.glb`, `<id>.glb` (rigged), `<id>-tex.glb` (Tripo's texture from the four views at 4K, shrunk like the mechanic's); views and face lines in `views/`. On the rigged characters page and the talking frame, textured. Face lines measured on a front render of each head with a grid in world units round the nose (nose = the nostrils' height, as on the mechanic); `marks` in `face.json` and `texFace` in `rigged.js` carry the chin and, where needed, `chinFade` 0 (the jaw ends at the chin) and `jawWidth` (the raider: her loose strands beside the face stay still). |
| Green-haired man | Made with Tripo from Phex's character sheet | Models only, not baked yet: in `models/green-man/`: `green-man.glb` (rigged, 78 bones), `green-man-high.glb` (no rig), about 100 000 faces; face lines in `views/face.json`. |

Models Phex sent that were left out: a uniform girl (an anime schoolgirl
look), an alien woman (Sketchfab Standard licence, not allowed in an open
repo), "Astro duke" (a flat picture on a plane, not a 3D model).

## Models made with Tripo

Phex: "maybe we should make a workflow folder for each model in the repo?".
Every model made with Tripo has one folder, `src/chars/cast/models/<name>/`
(ships: `src/ships/models/<name>/`):

| In the folder | What |
| --- | --- |
| `README.md` | its workflow: steps, Tripo settings, credits, dates, what went wrong |
| `source/` | Phex's original pictures or sheet, and the prompt if there was one (new characters start from `models/new-character-prompt.txt`) |
| `views/` | front, left, back, right (and `face.json` for a character) |
| `<name>-high.glb`, `<name>-low.glb`, `<name>.glb` | high poly, clean low poly, rigged |

Choice made while building: very large files go in shrunk for the site (a
texture at most 4K as JPEG, geometry compressed); the green-haired man's model
is `green-man-high.glb` (it was `green-man-base.glb`).

Phex's own pictures turned into 3D with Tripo (Studio account, 2026-12-20).
Phex asked for "nice reusable models" and a high-poly plus retopology
workflow. What worked:

0. **The picture: A-pose, a neutral face, lips slightly parted, the face clear.** Phex:
   "curious for easier animations. should i render future models with mouth
   open?", then "yes extend the workflow please". A new character's picture
   (made on the Tripo website with the character's first picture as the
   reference) shows the whole body in an A-pose, the face neutral and relaxed
   (no smile or frown: the moods come from the engine), the lips just parted
   with a gap of a few millimetres, the teeth together and the jaw relaxed.
   Tripo then builds the upper and lower lip as separate edges with a little
   dark between them, so the talking jaw opens them without tearing and they
   still look shut at rest. Not wide open: hard to close, the lips stretch and
   the face looks surprised. Phex then asked "anything else which should be
   normalised in the face for better useability?" and said yes to these:
   - eyes open, looking straight ahead, lids relaxed, irises clearly
     visible (so the engine can blink and look round);
   - brows relaxed and level (the moods raise or frown them);
   - the head straight and level, facing the camera;
   - even, flat light on the face, no strong shadows or highlights baked in
     (our light and highlight dots go on top);
   - hair clear of the face: nothing over the eyes, mouth or ears (the jaw
     and lids would drag it along);
   - nothing in front of the mouth or chin (no mask, scarf, collar or hand);
   - a clear neck and jaw line, the collar a little below the chin, so the
     jaw opens without pulling the gear.

   The prompt to start from is
   `src/chars/cast/models/new-character-prompt.txt`; the one used goes in the
   character's `source/prompt.txt`. The warrior, the mechanic and the
   green-haired man were made with closed lips, before this step.
1. **Four matching views first.** Tripo makes front, left, back and right
   views from one front picture; they go in `src/chars/cast/models/<name>/views/`.
   Hand-made or mirrored side views went wrong: the blue armour woman's head
   came out facing backwards. In Tripo's views "left" faces screen-right.
2. **Shape first, texture after.** The model is made without a texture
   (Tripo's textures made with the model smeared hair over the face); the
   dots take their colours from the four view pictures, projected onto the
   shape by which way each spot faces. Then the high poly gets its texture
   in a step of its own: Tripo's texture step from the four views, 4K,
   lighting taken off (about 20 to 40 credits), shrunk for the site (4K
   JPEG, simplified, compressed) to `<name>-tex.glb`, with its face's
   points in `face.js` ([the Face tool](#the-face-tool)). Phex asked for it on 2026-12-21 ("why have the characters no
   textures?"); every character since has one.
3. **High poly, then retopology** (the warrior): a detailed model (about
   1 million faces) and Tripo's smart low poly (about 10 000 quads) from it.
   The dots sit on the high poly; the highlight lines come from the low
   poly (a sculpt has sharp creases everywhere, so its lines light up all
   over); the rig goes on the low poly.
4. **Rig** with Tripo's auto-rig (biped). No animation is needed: the dot
   engine moves the face and breathing itself.
5. **Face lines by hand**, as for the heroine: measured on a depth scan of
   the head seen from the front (`views/green-man/face.json`: the nose tip
   and the lines in face units).

The engine core for these lives in `src/chars/skin.js`: colours from the
four views (`loadViews`, `viewColour`), each dot tied to the nearest vertex
of the rigged model and its bones (`bindToSkin`), moves as turns about world
axes on named bones (`poseBones`), and the dots where the posed skeleton puts
them (`skinDots`). `loadGlb` in `sample.js` reads Tripo's meshopt-compressed
files. A face lines file (`views/<name>/face.json`) holds the nose tip in
world units (a `null` depth means: where a ray from the front meets the
model), the lines and the irises in face units from the nose.

The moving dots were tried with a viewer kept outside the repo (on Phex's
PC: idle, look around, a swing, as clips); none of these models is baked
into the app yet.

### Models made with Rodin

Nova is the first (2026-12-23, Phex: "yes try it"). Against Tripo's model of the same picture: sharper
clothes and gear, shoulders that don't tear with the arms up, skin closer to the picture; worse eyes and solid lash strips.
Ivan is the second (Phex: "we could remake ivan"), in a new pose: his first model held a cross and a gun
under a cape, so he could not fight.
Doge is the third: made and rigged through Rodin's connector (`rodin_generate`, then `rodin_generate_rigging` with `human`), without the website.
The four space raiders are made the same way.

1. One A-pose picture, Gen-2.5 Max. On the website look at the colour before confirming it: confirming
   ends the free tries. Judge it in the PBR view. Look at the grey shape first: from Ivan's first picture
   Rodin made his nipples into metal pipes and his skin into bark, and no new colour mends a shape. What
   helped was the picture: plain smooth skin, flat light on the face, both eyes lit. Skeleton: "Human". Export GLB with PBR; "Shaded" has the light painted in and is no use here.
2. The eyes: look close up. Rodin paints them without regard to its own lids, so they may need painting again.
   Hair and skin came out too pale on Ivan and were toned to the picture. Rodin's file has no lights: his boot strips are an emissive texture of ours.
3. `node tools/model-kit/rodin-character.mjs <rigged.glb> <id> <out folder> <nose x,y> [<keep> [<rigged faces>]]` makes the four files (`<keep>`: where the lips and eyes lie on a muzzle; `<rigged faces>`: 40000, or 120000 when gear hangs beside a hand). What it takes care of:
   one unit high round the origin and facing +x, like Tripo's; our bone names; a bone over the hip
   (without it everything on the hip counts as stray); the rigged mesh's places not made small (the page reads them as they are, and searched for over a minute);
   one normal a place; a rigged mesh fine enough that gear beside a hand is not tied to its fingers (Echo's canister, `checkGearStays` in `tests/res-check.js`); all triangles kept round lips and eyes, else the corners of the mouth tear.
4. `made: 'Rodin'` in `rigged.js`, for the page's credit line. Then the face, as for any other character.

### The space raiders

Four undead raiders for story mode (2026-12-24). Phex: "you think we can get 4 raiders in that style for story mode?",
with pictures of another maker's undead survivor, who agreed when Phex asked; ours are designs of our own in that mood: torn
clothes, dead skin, red eyes. Then "do it on Rodin", and for the names "name roulette": drawn by chance.

| Name | Job | Colour |
| --- | --- | --- |
| Grimm | bruiser | yellow |
| Echo | scout | acid green |
| Viktor | gunner | red |
| Rivet | mechanic | violet |

Choices made while building, for Phex to confirm: the jobs and colours, the eyes that glow a little, and that they stay
out of Brawl and the fight page for now (`guest`: Brawl's roster is ten and Random, two full rows). They are on the
characters page, in the talking frame and the Face tool, and the story scene picks them like anyone else:
`games/scene.html?left=grimm&right=echo`. Their voices: [voices.md](voices.md). Each folder's README has the steps and the known marks.

### The rigged characters page

`games/rigged.html` (a card on the start page, "Rigged characters"): the
warrior and the green-haired man live in dots, Phex: "i assumed an engine
sample showing the character". A row of keys for who, tabs for the move (Idle, Look
around, Swing), keys for the look, the tour and the sound, laid out as the viewer page of [ui-patterns.md](ui-patterns.md); drag to turn, two fingers (or the wheel) zoom onto what is between them, up to the face, and move the picture while zoomed in; zoomed out the character is back in the middle, and the next one comes whole (choices). It builds the dots in the
browser when it opens: the high poly's dots coloured from the four views,
highlight lines from the clean mesh, the face lines, all tied to the rigged
model; then every frame poses the skeleton, moves the dots on the CPU
(`skinDots`) and hands them to the renderer (`draw.update`). The building is
`src/chars/cast/build-rigged.js` (`buildRigged`), shared with the story scene
([story-scene.md](story-scene.md)), which also gives the chin and lower lip a
jaw weight (`jaw: true`). While it builds, a row of 12 dots fills
with the step it is on (download, dots, highlight lines, face, skeleton);
Phex: "i think that loading needs a progressbar. not sure if it ever
finishes". A load that fails says so in coral, with the reason. The face
lines are laid by rays against only the triangles round the face (the
warrior's 1M-face sculpt took 13 s for them before; the whole warrior now
builds in about 3 s headless on Phex's PC). Choices made
while building: about 30 000 dots for him, 26 000 for the mechanic and 70 000 for the warrior; dark suits get a small lift so they still read as dots; the character keys stay one row and scroll sideways
(`?n=` changes the density), the warrior's gold made richer, hair as strands
on the whole head outside the face.

**Play all** (Phex: "can we make a characer playthrough. one after the other
in look around mode?"): a key at the bottom, or `?tour=1`. Each character in
the list's order looks around for 9 seconds after it has loaded (`?tourSecs=`;
the time is a choice made while building), its name big in Bungee over it,
then the next, round and round. Tapping Play all again, a move or a name stops it.
Each one says a line while it stands (Phex: "we can add voice acting (cycling
through lines) to the look around play through with lip sync?"): the talking
frame's lines in turn, one each, in its own voice (src/chars/voice.js), the
words under its name, the mouth opening with the voice's loudness
(src/chars/talk.js; the same face rig as the talking frame), a small nod. It
stays until the line is said (at least the 9 seconds). Without a voice file
or with `?voice=0` the mouth follows the words as they type. Sound is on from the start (Phex: "audio
should be by default active. and add a button to turn it off"): a Sound key
turns it off and on (`?voice=0` starts it off). A browser lets sound begin only
after a touch, so a tour opened by a link shows "Tap for sound" and no words yet; the first tap
anywhere starts the line, aloud (Phex counts words that start, reset and start again with the voice as a bug;
[voices.md](voices.md), "The words wait for the voice"). With Sound off they just type.

**A tapped name** (Phex: "when i click others they aint talking"): that character comes and says one line, the
next in the list, then the words go. Tapped again, it says the next one. A character that opens with the page is
quiet until it is tapped, and Sound off keeps it to the words and the mouth (choices).

### Textured

Phex textured the warrior's and the mechanic's high poly on the Tripo website
and asked: "both texturized and our highlights. but no dot-face pixelation on
the rest". A character whose entry in `rigged.js` names a `texture` is drawn
on the rigged characters page as its textured model, as it is, with only the
glowing highlight dots along its edges on top (`src/chars/cast/build-textured.js`,
three.js on its own canvas); the Textured pill switches to the dots and back,
`?look=dots` opens in dots.

- The textured model is tied to the rigged model's skeleton vertex by vertex
  (each vertex takes the bones of the nearest rigged vertex) and drawn as a
  skinned mesh, so it moves on the graphics chip. The highlights hang on
  the same skeleton and move there too (`highlightMaterial({ skin: true })`):
  Bärchen alone has 16 000 of them, and moving them on the CPU took nine tenths
  of Brawl's code time, enough to make a 120 Hz phone jump between 60 and 120 fps.
- In the story scene's frames too, talking (`buildTextured(…, { jaw: true })`:
  the chin and lower lip drop with `uJaw`, the same weights and drop as the
  dots'). The face's nose (`face.json`) is in the high model's frame, centred
  on its box; the builder carries it over onto the textured model's box as
  fitted (the export has another origin) and returns `frame`, the size of
  that frame against the dots' (a camera set for the dots scales by it).
- The website's export lies turned another way than the connector's: the
  builder tries the four quarter turns and keeps the one that lies nearest
  the rigged model.
- Choices made while building: Phex's files (85 MB and 51 MB) go in shrunk:
  the texture 4K as JPEG, the mesh simplified to about 340 000 triangles and
  compressed (`<name>-tex.glb`, 5.5 and 4.2 MB). No face lines in the textured
  look (the texture has the face), the highlights only below the head.

### Small models

For places with many people at once (first the station's crew, [interior-designer.md](interior-designer.md)): `models/<id>/<id>-small.glb`,
12000 triangles instead of 340000 and under 1 MB instead of 5. Who has one is the list `SMALL` in `rigged.js`; `buildTextured(scene, who,
{ small: true })` takes it, on the same skeleton with the same moves. Made by
`node src/chars/cast/bake-small.mjs --modules <node_modules> [id]`: run it again when a textured model changes. The four pirates have one too (`SMALL_TOO`: they are not of the crew), for their live shot and the intro ([intro.md](intro.md)). The large models' pictures lie in
thousands of scraps that fewer triangles would smear, so the small one gets a picture of its own, coloured from the large one's surface.

Someone who wears a coat or a cape on an ordinary day has a small model of that look: `bake-small.mjs <id>:<look>` (needs `PW_MODULES` too) puts the clothes on in a
browser without a window, lets them settle, and makes one piece of body and cloth, tied to the body's bones, with no swinging points of its own:
`models/<id>/<look>/small.glb`, about 0.9 MB (Vesper, Nyx, Ivan; Nova and Delinda in their party looks). Its picture sorts the triangles by piece and brightness first, because from afar a tile takes a little of those beside it: a white lining beside the blue outside drew white lines on the coat. `smallFiles(id)` in `rigged.js` says what such a place loads.

### Who wears what where

Phex (2027-01-02): "actually integrate the new models everywhere where they should be". `day: true` on a look in `rigged.js` makes it what someone wears on an
ordinary day, and `dayLook(id)` gives it. A new place that shows a character asks for that, never for a look by name.

| Who | Everywhere | For a celebration |
| --- | --- | --- |
| Vesper | long coat and ponytail | |
| Nyx | leather coat | |
| Ivan | skirt, cape, long hair | |
| Nova | work clothes | New Year coat and curls |
| Delinda | navy suit | ball gown |
| Jade | dots, on purpose | |
| the others | their one model | |

- Nova and Delinda: picked by Phex ("Parties only, work clothes on duty"). Vesper, Nyx and Ivan: a **choice** Phex was told, to confirm.
- The places: the ship's rooms (`src/station/people.js`), the chill opening, the Relic dealer, the talking frame, the story scenes, Brawl and the staged fight, the
  commander in the Hangar with the small portraits, the pirates' intro, and the Characters page, where they come up in it first. The parties and the concert dress their stars themselves; their guests, and on a phone their stars, come in `partyLook(id)` (`party: true` on a look, else the ordinary day's).
- **Gear** is measured on the body without the coat: with a piece or a colour on, someone comes in that one (`firstLook`, and `bare` in `gear.js`), and back when the last comes off.
- Still as before: the promo pictures. The concert's orchestra and guests wear evening dress, painted on by the shader.
- Future: her card in Last Man Standing shows the white suit (the ship's AI). Her armour (battles) and her gown (the Aerie's queen) wait for a place in the game where she appears.
- The portraits in dots (`games/lms/cast-dots.js`) of Vesper, Nyx and Ivan are drawn from these looks in 3D, 30 x 36 dots, each mouth read off a grid again.

### Cloth and hair for a phone

Ivan's and Future's cloth and hair were most of what the two cost near on Phex's phone (2027-01-02: 15 of 17 ms; Phex: "you dont think its
their cloth which is also too detailed?"). A look can name phone versions, `phone` in `rigged.js`, the same pieces as `worn` in the same order;
`buildTextured(scene, who, { look, phone: true })` puts those on. Ivan's cape look: 257 000 triangles, now 37 000; Future's gown look: 315 000, now 40 000
(and her jewels). Made by `node src/chars/cast/bake-worn.mjs --modules <node_modules> [piece]` (`PHONE` in it says which, how many triangles and how large a picture): it
takes triangles out, keeps the bones, weights and hanging points of the corners that stay, lays the surface out anew, and carries colour, shine and every fold of the full
surface into new pictures (the folds as a normal picture). Nyx's coat has an inside of its own, which came through the leather in such big triangles: its two sides are drawn apart by a hair (the last number in `PHONE`). Run it again when a full piece changes; `tests/res-check.js` holds the two against each other. The sleeves have no fine detail: fewer
triangles on the same pictures. The full ones stay for computers and for videos.

### Gear and colours

All of them can wear pieces and change colours on the rigged characters page (its **Outfit** key; textured look,
Jade in dots): [gear.md](gear.md).

### Shared moves

Phex: "how hard would it be making some universal applyable moves and make some characters
fight each other?" A move is made once and plays on every rigged character. `src/chars/moves/`:

| File | What |
| --- | --- |
| `clips.js` | the moves (made, never edited): idle, walk, guard, jab, cross, hook, kick, block, hitHead, hitBody, fly, fall, getUp |
| `bake.mjs` | makes `clips.js` from free motion clips (sources at its top; credits in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)) |
| `bones.js` | the 22 bones a move turns, the same names in every model |
| `play.js` | `createTrack` (moves one after the other, blended), `createActor` (puts a pose on one character), `SHOWS` (the keys of the page) |

- A clip keeps how far each bone is turned from one common pose (arms straight out to the
  sides), and the hips in leg lengths. `createActor` measures how a character's own rest pose
  differs from that, so a wide body and a slim one do the same move at their own size.
- The feet stand on the ground (the lower foot sets the height), a fallen body is lifted until
  it lies on the ground, the fingers curl to a fist, and a hand or a foot can be brought to a
  point (`reach`; the elbow or knee follows).
- On the rigged characters page the keys Walk, Punch, Kick, Block, Get hit and Fall play them
  (`?move=punch`), between Idle, Look around and Swing.
- `stiff: true` in `rigged.js` keeps a character out of them and greys its keys. Nobody has it now: it was
  for Ivan's first model (Phex: "Ivan has the arm problem"); his new one has free hands and no cape.
- `tidySkin` (`src/chars/skin.js`) mends the automatic skinning first: a pouch at the hip that
  hung on the hand, and points tied to the skeleton's root, take the bones of the nearest other
  point. Without it a punch pulled a long shred out of the hip.
- A new move: a line in `bake.mjs`, bake, and an entry in `SHOWS` if it gets a key.

### Smooth moves

Phex: "absolute smooth and realistic movements" (2026-12-29; the first step of the trial with Vesper, [gaps.md](gaps.md)).

- **Between recorded poses** a bone goes along a curve, not a straight line (`poseAt`, `play.js`). A recording has 30 poses a second, a
  phone shows 60 or 120.
- **Where a move goes round** some recordings jumped in their last pose (Walk's hips by 5 cm). `closed` spreads what is missing over
  the last 8 poses.
- **Another move does not cut in**: on the Characters page the body goes on with the swing it had and that dies away in about 0.4 s
  (`createFlow`, `src/chars/moves/flow.js`). Idle, Look around and Swing are turns on top of the living `idle` move (a choice), so a
  character stands a little turned and relaxed there; measure gear with `actor.home()`.
- **A foot that stands stays on its spot** until it is lifted, the knee follows (`flow.js`). A move shown on the spot carries `gone`, how far
  it would have walked, so the foot stands on that moving ground. Jog, the hurt walk and a few others still slide: their recorded way does not
  fit the speed of their feet.
- **The body's height never hops.** She stands on her lower foot, so her height comes from it, and with heels it jumped when one foot left and the
  other landed (Phex: "her whole body gets appruptly displaced"). `level` in `flow.js` lets it go over like a spring, for every character; a foot near the ground stays there.
- **Wrists and upper arms** turn along their length with two more bones each (`src/chars/twist.js`; `twist: true` in `rigged.js`), so a glove
  keeps its thickness. Only Vesper has it: hard arm guards like Nova's would wind up like cloth.

Brawl, the fights and the scenes have the curves and the closed rounds; the rest is on the Characters page only. Checks: `tests/test-flow.html`.

### What swings

Vesper's long coat and ponytail (the trial of 2026-12-29, Phex picked "The whole trial with Vesper"). The key **Long coat** on the Characters page,
or `?who=femme-fatale&coat=1`. A second look of a character is `looks` in `src/chars/cast/rigged.js`: its own body, skeleton and worn pieces, in
`models/<id>/<look>/`; the first look stays as it is, and gear is not offered with the coat (it is measured on the body without it).

- **Its own pieces.** A coat, hair or strap that is one mesh with the body can't move. Body, coat and hair are three models.
- **`tools/model-kit/dress.mjs`** puts them on: `node tools/model-kit/dress.mjs dress.json` (the settings are beside the models, about a minute). It takes the
  lining away, closes holes, pushes the coat out of the body, and makes rows of swinging points from the waist down.
- **A coat gathers, a skirt doesn't** (`press` in `swing-core.js`, set in `worn.js`): threads that withstood being pushed together made a board of the leather. In the fighting guard a lifted
  thigh pushed up its whole lower half, and it stood out in a knob at the back (Phex: "shouldnt the coat simply be less bulky especially at her backside?"). Lengthways they now give way; across they
  hold. A half that is thrown back and folded is as firm as before.
- **`src/chars/swing.js`** (the code is in `swing-core.js`; on another processor core: [engine.md](engine.md#what-runs-where)) moves those points (threads with a fixed length, held together like cloth, kept out of legs and trunk; about 1 ms a frame for
  the coat on a computer without a graphics card, not measured on a phone). Every point is a bone, so the graphics chip bends the cloth.
- **`src/chars/backstop.js`** is a stop behind the cloth (Phex: "top engines must have some serious cloth movement routine which avoids such colissions
  in the first place"). At rest each fitted point of the coat takes the spot of skin beneath it; in every pose the graphics chip compares the two and pushes
  a point that has sunk in back out. What hangs free only keeps out of the legs' round bars there, at every point and not only at the swinging lines: a skin stop
  on it tore the hem to rags. The numbers in `STOP` are choices, set with the green test and by eye. A material that draws the cloth otherwise asks
  `mesh.userData.stop.into(material)` for it.
- **`src/chars/arm-room.js`** keeps her arms out of the coat (Phex: "her arms swing through the coat"). The moves are recorded without one, so her hands
  sank into its wide hips, even in Idle. It knows how wide the coat is at every height, adds how far the swinging cloth is out right now, and turns an arm out
  at the shoulder by just what is missing (`ROOM`). An arm before or behind her is left alone. It runs with the cloth, after the pose: lay what a hand holds into it after
  that step (`give` in `src/story/concert/concert.js`), or it hangs beside the hand. The green test did not see this: it left her hands out and
  never held a sleeve against the coat. `arms()` in `tests/bleed.js` now counts forearms and hands that lie just behind the coat's outer side: over 97 moves
  47 177 pixels before, about 7 000 after (with the slimmer coat). Left: hip hop, a few kicks and falls.
  How far off the coat each arm hangs is a look's own setting, `arms` in `rigged.js` (Phex on Vesper: "right arm a bit more off").
- **Her ponytail stays behind her** (Phex: "her ponytail jumps in the front at many moves and passes through her head or shoulders"). Only her neck and back
  stopped it. Now `ROUND_HEAD` in `worn.js` has round bars for skull, collar and shoulders, and `behind` in `swing.js` is two walls that turn with her head and
  her chest: hair never gets before them. Wind from behind is cut for it, it bends less sharply, and when she is turned round between two pictures it hangs anew
  (it wound itself round her head in the run backwards). Over 97 moves it hung before her in about 40 % of the pictures, now in about 3 %.
- **`src/chars/worn.js`** puts the pieces on a built character and makes the wind of walking.
- **Pieces someone always wears**, without a second look: `worn` (and `bars`) in the character's own entry in `rigged.js`, files in its folder. Future's curls and
  her horn, circlet and earrings are such pieces. A piece that does not swing is made the same way with no rows of points: all of it hangs on the head.
  Her short skirt is made in three: `belt.glb` (belt and stiff plates, on hip and thighs), `skirt.glb` (the cloth in front and behind, swings) and `pleats.glb`
  (the cloth beside it, one edge swinging, the other fixed under the plates; no stop behind it, or the thigh pushes it out through the plates).

**Clothes in layers: Ivan's skirt and cape** (key **Cape**; he comes up in it by himself on the Characters page, `first` in `rigged.js`, Phex 2026-12-30: "yes"; `?coat=0` or a tap: his other look, which also shows when he has gear on, because gear only fits that one; he fights in it too ([brawl.md](brawl.md#ivans-skirt-and-cape)); the game, the scenes and the promo keep the other look; how he was made: [his README](../src/chars/cast/models/warrior/coat/README.md)).
Phex, on a coat that went through the skirt: "extremely overlapping", "it was more a cape than a coat".

- **`tools/model-kit/outfit.mjs`** puts on a skirt, a cape made of a sleeveless coat, and long hair. Each hangs on its own net of points.
- **`over`** in `swing.js`: a part worn over another one names it, and each of its points stays on the outer side of the other's nearest point, `gap` off it.
  The cape stays outside the skirt that way, waistband too. It gets a stop as well (hip and thighs, thicker than the skirt).
- **`bars`** of a look in `rigged.js`: the round bars of that body. Ivan's hair stood on end with Vesper's, whose head is another size.
- **His arms push the cape** (Phex: "his arm goes through the cape. cant we add one of those buffers that makes it move?"). The cape was made with armholes, and
  bars that push to the nearest side sent the cloth the wrong way once an elbow was through. Now a bar can say on which side of it the cloth belongs (`way` in `rigged.js`: behind the arm), also
  where the arm has already gone through.
  `tests/test-outfit.html` looks from the arms to the back while he walks.
- **The cape in one piece** (Phex: "there is something seriously wrong with his cape"). Cut from a sleeveless coat, it was open behind each arm, with its two upper corners standing up
  round the arms. `lay()` in `worn.js` puts them right when it is put on, model and net alike, without a new file: the edges lie flat behind the arms, and the back is drawn out over the holes.
  The stop for every point of the cape (`backstop.js`) now has the upper arms; `share` there keeps the lining under the leather. `open` in `swing.js` keeps two lines apart that have one
  between them, so no strip turns over and shows its gold inside. How wide it hangs at the shoulders is a choice. Look at such a piece alone and from behind before anything is measured on it.
- The buffers are seen and changed in the Character designer ([designer.md](designer.md#buffers)).
- `gun: true` on a look gives it the revolver (Vesper only); the key has the look's own `title`.
- Checks: `tests/test-outfit.html`.

**Future's other looks** (2026-12-31): Peace (`?who=future&coat=1`) and Queen (`?who=future&coat=gown`). READMEs in `models/future/coat/` and `gown/`. New for them:

- **A second look key.** `looks` may hold `gown` beside `coat`; the Characters page shows a key for each. A tap on the lit one brings the first look back.
- **Pieces shared between looks**: `../hair.glb` in a look's `worn` is the file in the character's own folder.
- **One head on several bodies**: `tools/model-kit/join-head.mjs` puts a finished head (face, eyes, lips) on another body and packs both pictures into one, so the
  face points stay true for every look.
- **`soft` leaves out skin that faces the other way** (`binding` in `src/chars/skin.js`): a flap of one inner thigh stayed with the other leg.
- **`below`** in a character's entry names worn pieces from the waist down: `buildTextured({ bust: true })` leaves them away where only head and shoulders show
  (the story scene; with her belt it loaded too long on GitHub's slow machines).
- `outfit.mjs`: `train`, for a skirt that lies on the floor.

**New Year looks: Nova, Delinda and Nyx** (2026-12-30, for the New Year film; Phex: "a few more AAA characters, give them full details"; bodies by Tripo,
clothes and hair by Rodin, Phex's split). Nova: blue satin coat and big curls (`?who=mechanic&coat=1`). Delinda: midnight blue ball gown and long hair
(`?who=delinda&coat=1`). Nyx: long black leather with a pink lining, sequin top (`?who=punk-woman&coat=1`). The look is a choice made while building. Each has a README in `models/<id>/coat/`. New for them:

- `dress.mjs`: `locks` (loose hair on a net of its own; `matt` takes off the shine), `armhole` and `patch`, and `lining: { own, back }` (a real lining that comes through takes the leather's
  colour from behind and lies deeper). `outfit.mjs`: `facing: 'z'` for Rodin's models,
  `single` (cloth drawn from one side), `bodice` (a tight top that stays when a bare arm goes up). Each is explained at the top of its tool.
- **`soft` of a look in `rigged.js`**: the fine body takes a blend of the light body's weights near each point (`bindToSkin` in `skin.js`). With the nearest
  one only, bare arms had cracks when raised. For bare skin on a fine model. Check: `tests/test-outfit.html`.

What went wrong, and what mends it:

| Seen | Cause | Mended by |
|---|---|---|
| The skirt flickers and jumps, after a kick even when he stands (Phex: "his skirt is flickering and jumping around like crazy") | Cloth on the wrong side of a leg was brought back at full strength, and a hair further out not at all: it was thrown to and fro | The rule comes in gradually, the further on the wrong side the more (`clear` in `swing.js`), and the threads between points push gently |
| After a kick in the air the skirt stays bunched up at his hips, for seconds | Coming down it was blown up over the thighs, folded inside out, and lay on them | With the legs down and most of the hem still up, the body lets the skirt through and it goes back to its own shape until it hangs again (`slide` in `swing.js`), about half a second |
| Her chest comes through when an arm goes up | the automatic rig ties the side of the bust to the upper arm | `armpit`: further from the arm's bone than the arm is thick, a point follows the spine |
| Body and cloth part at the shoulders | each had its own evened-out bone weights | the skeleton's weights are evened out once (`body-rigged.glb`), both use them |
| Seams of the suit open | the suit is panels that only lie side by side | points close together count as neighbours |
| The body in spikes under the coat | it was drawn in before it was tied to the bones | the depth is kept beside it (`_TUCK`), the page draws it in after the tying |
| A bustle at hips and back (Phex: "shouldnt the coat simply be less bulky especially at her backside?") | the generated coat stands off the hips, and the round bars for her thighs were thicker than her legs | `slim` takes it in from the waist down; the bars have her legs' real width (`BODY` in `worn.js`) |
| Jagged patches in smooth leather | a few big triangles between far bones | long edges are split |

#### The green test

Phex: "model rendered without any lightning or shadows in one bright color. run with the clothes through the test animations". The body in flat green, what is
worn in flat violet, its inside dark blue, loose hair in flat orange (Phex: "maybe hairs should have another distinguishable color"): green inside the violet is the body coming through, or a hole. The key **Green test** is on the Characters page and in
the [Character designer](designer.md) under Check; it plays every move, one after the other, and a tap on a move (in the designer: Play) stays there.
`src/chars/green.js` draws it; `tests/bleed.js` counts the pixels, and `tests/test-green.html` fails when they get many.

Over all 97 moves the coat's faults went down by four fifths from the first round to the fifth, the one with the stop (average pixels a move, two views). A coat that is not drawn counts as no fault: look that there is cloth. Left: the hip in deep
crouches, rolls and moves on the floor. The coat's top row gives way to a thigh that comes up (`giveWay` in `swing.js`), and hip and thigh are drawn in under it (`low`).

Her second head has its own points: `games/face.html?who=femme-fatale&look=coat`, and `tests/face-shots.mjs … --look=coat`. The Lip tool takes the same `&look=coat`.

**Blue patches in the folds** (Phex: "and can we fix that section?"): where a raised arm folds the coat, the bones turn its smooth normals away from
the eye, and those catch the blue rim light at full strength. `lined()` in `worn.js` leans such normals back to the eye and weakens the rim light on the coat (it
throws no shadow, so it shone into every fold), most on the inside. `tests/test-green.html` counts the blue pixels.

#### Gunslinger

Phex: "can we do such gunslinger moves?". The key **Gunslinger** (Vesper in her coat; `?coat=1&gun=1`): a swing of her hips and her hand throw the coat back
behind the holster (Phex: "she got to move the coat back with a swing of her hips"), the hand hovers over it, a fast draw, a shot from the hip with flash and smoke (`makeShot`) and a bang made on the spot (`fired` counts it, `src/story/thuds.js` plays it, off with the Sound key), three turns
on the trigger finger, three more flat over her open palm the other way round (`PALM`), back into the holster, a second swing of her hips that throws the coat closed, over and over.
Her hand opens the coat (Phex, on shapes worked out by hand: "it aint working. and now the hand is stuck at start. any idea how to approach that different?"):
it takes the front edge, sweeps it back behind the holster and lets go; there the edge stays tucked in till the second hip swing (Phex: "let it stay there
till end of the scene"), and the cloth folds by its own weight, lining out. `grip` in `swing.js` is the hand, `EDGE` in `gunplay.js` says where it takes hold
and where it tucks the edge in. The coat hangs on 250 points (Phex: "try 250 points but place them where needed"): 17 of its 25 lines on her right, closest at
the front edge, and there they begin above the belt (Phex, with dots drawn on a picture: "you need the points higher up"), so the fold starts there. Her hips stay turned out meanwhile (a choice),
and the gun still aims straight ahead. `src/chars/gun/gunplay.js` leads the right arm, the fingers and the gun on top of Idle, by a list of
moments (`KEYS`): a gun that changes between holster, fist and finger can't be recorded as one move. The times come from films of trick shooters (a draw 0.15 s, a
turn a third of one). The revolver is her Last Word ([gear.md](gear.md)); belt and holster are made by code, as in Phex's picture ("seriously there it should be"): the pouch hangs upright on the outside of her right thigh, a little ahead, the grip on top and to the back; a slim strap with two small buckles holds it on the belt, another with a buckle goes round her thigh. Both straps are skinned to her hip and thigh bone (`makeHolster`), so they bend with her. Where it hangs is `HIP`; places in `KEYS` that belong to her body and not to the holster go through `free`. It moves with
the leg and is under the closed coat (Phex: "it must be beneath the coat (get its own stopper) and the coat got to move nicely backwards up so she can pull"):
`stopper` in `swing.js` keeps the cloth outside of it, and lets go only while the coat flies back past it; under the closed coat the holster is also drawn a little further in, so its tip never shows through. In every other move she wears it (`step(null)`; Phex agreed to the plan): the pouch goes with her thigh, a run blows the coat back behind it and it falls closed again when she stops; when she walks off in the middle of the show, the gun goes back into the holster within 0.3 s. The green test and Play all put it away. The key **Walk up** (`?coat=1&walkup=1`) is one scene: she comes up along the path (`walkUp` in `load-more.js`, the path without the standing at both ends, begun so that it ends facing you), stops, and the show begins (a choice made while building). Faint copies of the gun over the way it just turned stand for the blur of a fast spin. Choices made while building: brown leather with light seams, the revolver a little smaller (1.6 instead of 1.9, so it fits her hand and the pouch), three turns. The shot has no sound. Open: walking with the holster.

#### The arms' space

Phex: "a general model shoulder (arm) modifier technique designers use". How many degrees further off the body a character's arms hang, left and right, in every
move: two sliders in the [Character designer](designer.md) under Check, kept as `arms` in `src/chars/gear/fits.js` and laid on by `createActor` (`play.js`, `space`).
A hanging arm turns by all of it, a level one by half, a raised one not at all. It is the fixed setting for wide bodies and gear; `arm-room.js` is the one that
looks where the coat is and turns no further than it must.

### The studio

The light on the Characters page for the textured look (`src/chars/studio.js`): soft lamps that leather and metal mirror, and one warm lamp that
throws shadows, so an arm darkens the coat behind it. The skeleton's plain mesh throws the shadow, since it has far fewer triangles than the textured
one. It costs 18 MB of graphics memory; a phone that is too slow and already draws fewer pixels goes without the shadow. How strong the lamps are is a
choice made while building.

A face stands in softer light than the body (`uClear` in `face-rig.js`, switched on by `dress`): no thrown shadow, a little less of the warm lamp, more light
from all round and a flatter normal map, all fading out at the face's border. In the body's light the lips got black edges and orange patches and the cheek a
ragged dark side (Phex, 2026-12-29: "guess Novas face (lips, mouth) are broken"). The four numbers were set by eye on Nova and looked at on all fourteen
characters. Pages with their own light (Face tool, Lip tool, films) are unchanged. `tests/test-flow.html` counts the black points round the mouth.

### More moves

90 moves from Hyper3D Rodin (2026-12-23) play on every character that is not `stiff`: standing and
sitting, walking and running, dances, fighting, falling, sport. On the rigged characters page they are
behind the key Moves: a tab a kind, its moves in a row that scrolls (`?move=salute`, `?more=1`).
Phex on using them: "use them and let those who want to use them bother hyper3d". They are not under
our MIT licence ([NOTICE.md](../NOTICE.md)).

| File in `src/chars/moves/` | What |
| --- | --- |
| `more.js`, `more.bin` | the list and the poses (made, never edited; 1.8 MB, fetched when first wanted) |
| `load-more.js` | `loadMore()`, then `poseAt`, `clip` and `createTrack` know them by their keys, for scenes too; `morePose` shows one over and over |
| `bake-more.mjs` | makes the two files; `PICK` in it says which ones, in which tab, under which name |
| `clips.py` | takes the moves out of Rodin's GLBs, as `bake-more.mjs` wants them |

- A move that goes somewhere is shown on the spot when it goes round or would leave the picture.
  One that ends elsewhere (a fall) stays there for a moment and goes back to its beginning.
- Fingers don't follow the source: they are a little curled, in Fight a fist.
- Choices made while building, for Phex to confirm: the tabs, the names, and leaving out the 21 gun
  moves, because nobody holds a gun yet, a second calm idle, and one that walks far out of the picture.
- Tests: `tests/test-moves-more.html`.

### Moves made from words

Starting, turning, running and stopping in one go: the free recordings never stand still, so these are made from words with NVIDIA's
Kimodo (Phex: "would Kamo help us for even better movements?", and yes on the card to building it). "Walk a path" is the first, in the
Walk tab of Moves (`?move=path`), for every character that is not `stiff`: stand, walk, a curve to the left, run, stop. The next round goes on
where the last one ended, facing the way it faced (`turn` in `made.js`), on the spot, while dots on the ground go by (`src/chars/ground.js`; a choice).

| File | What |
| --- | --- |
| `src/chars/moves/made.js`, `made.bin` | the list and the poses (made, never edited), in the form of `more.bin`; loaded with it |
| `tools/kimodo/to-moves.py` | turns Kimodo's output into both; the command is at its top |

The New Year party (Phex: "The party must feel alive. We need dancing") brought eleven more: down a ship's ramp (`rampDown`, and `rampWow`, amazed), five
dances (`disco`, `wild`, `hiphop`, `waving`, `jump`), `cheer`, `sulk` (Ivan, arms crossed, nearly dances), `fireworks` (points up), `highfive`. After the
folder in the command, `=as` leaves a take as Kimodo made it, `=dance` finds the liveliest stretch whose end fits its beginning and makes it go round.
`=wave` is `=dance` plus a swing of the raised arms and the body from side to side and a bounce in the knees, feet staying where they are: Kimodo holds
raised arms nearly still, or drops them. The first `waving` (Phex: "its definately problematic with all") hung its arms at the hips and took them up through
chest and coat; on Kimodo's thin body that looks fine, so look at a take on our characters.
A key must be new in `more.js` too: `made.js` wins over it without a word.

How one is made: build github.com/localai-org/kimodo.cpp (Release, without Vulkan; no graphics card needed), its models from LocalAI-io on
huggingface (Kimodo-SOMA-RP-v1.1, 1.1 GB, and the text part Q8, 8.1 GB; both stay out of the repo), then `kmd-generate <motion> <text>
--sequence 10 30 <seed> <out> <pictures> <words.txt> ...`, 30 pictures a second. Eleven seconds take about seven minutes on four cores. Learnt:
with 12 steps instead of 30 the body floats off the ground; each seed walks differently, so make a few and look at them on a character; it
goes faster than the words say. In a run it throws the head back (29 degrees up) and looks past the way it goes (Phex: "i am actually more worried
about where she looks"): `ahead()` in `to-moves.py` turns head and neck level and along the way, in a curve with the body.
It also runs with the hips 20 to 28 degrees beside its way: `straight()` turns the whole body into it over the footprints it had, a standing foot keeps one spot and
one direction, and she sits up to 3.5 cm lower where a leg would be too short.

**A walk of his own: Ivan** (`walk: 'proud'` in `rigged.js`). The shared Walk stoops and looks at the ground, his cape stood off his back like a board in it
and the skirt puffed up over the knee (Phex: "get the walk developed there"). His is made from "A tall strong king walks forward slowly and majestically, back
straight, shoulders wide, arms swinging relaxed at the sides.", seed 5, 165 poses, the best of three: longest steps, arms that swing, the calmest skirt (a choice).
`=round` behind the folder's name in `to-moves.py` cuts the two steps out of it that fit together best and lets them go round for ever.
The Walk key of the Characters page plays it on him, in both his looks, as soon as the moves are loaded (the shared one until then, or without a network); everyone else finds it
as "Proud walk" in the Walk tab of Moves. He also walks that way through the ship's rooms (`src/station/people.js`) and into the staged fight (`walk` of a fighter in `src/story/fight.js`); Brawl has no walk, only steps in the guard. Another character gets one the same way: a move
that goes round, and its key as `walk`. The cape hangs looser everywhere (`HANGS` in `worn.js`).

### A staged fight

`games/fight.html` (a card on the start page): two characters walk up, say a line each and fight
for about half a minute, then it can play again. It is staged, not played: the timeline is
`src/story/fight.js` (`makeFight(a, b)`; `createDuel(a, b)` for one written blow by blow, as in the [intro](intro.md)), the ground, sparks, dust and shadows
`src/story/arena.js`, the sound of the blows `src/story/thuds.js` (made on the spot, no files).

- Any two textured characters that are not `stiff` can be picked, left and right
  (`?a=punk-man&b=polar-bear`). Each blow is measured on the two bodies: the attacker steps in by
  just what the fist or the boot needs to land, further when a tall one hits a short one.
- Faces follow (moods, pain at a hit), lines are ones that have a voice already, health is a row
  of 12 dots each. Slow plays it at about a third, Highlights, Sound and Music ([music.md](music.md)) switch those, a tap on Again
  starts over. `?slow=1`, `?voice=0`, `?t=<seconds>&hold=1` (a still).
- Choices made while building, for Phex to confirm: Spike against Bärchen as the pair (Phex:
  "maybe use someone else than Ivan", said of his first model; he can be picked now), the left one is floored, gets up and wins with a kick; how
  tall each one stands (`SIZES`), the order of the blows, the lines, the slow last blow.
- A playable fighting game grows from these moves: [brawl.md](brawl.md). Left out here: cries of pain, Bärchen's third arm moving by itself.
- Tests: `tests/test-moves.html` (every move on every character, every pair's blows, the page).

### The talking frame (faces that talk)

`games/talk.html` (news on the start page, no card): one of the story
scene's frames on its own, the same 3:4 shape, tint and camera as the left
frame. Phex: "lets do the frame as seperate page and test. with the non dot
effect model to see. they move things at talking which shouldnt be moved".
Pills for who, then **Dots** (as in the scene), **Model** (the rigged model
itself, plain lit, no dots), **Moving parts** (what the jaw moves in coral,
what the head carries in sky, the rest dim; a key under the frame) and
**Talk** (talks as in the scene, the frame glows). Drag to turn round it.
`?who=&view=model&parts=1&talk=1`.

Since Phex's "mouths look still very odd" and "shouldnt we use our own engine
for moving parts?", the faces move with the dot face engine's own face rig
(`src/chars/face-rig.js`), not a box of jaw weights:

- **The jaw** is the engine's (`src/face/rig/jaw.js`): a hinge that turns the
  jaw (`FACE.jawAngle` 0.3 rad at full open), the lips parting at the mouth's
  seam, fading out at the corners, the cheeks and under the chin, nothing of
  the neck. The inside of the open mouth is dark (`FACE.dark`).
- **The mouth and brow shapes** are the engine's deformers
  (`src/face/rig/deformers/mouth.js`, `brows.js`): smile up/down, wide, round,
  lip press, upper lip raise, brows raised, inner brows up, furrow.
- **Where the face is**: the engine's map (u to the side, v from chin -1 to
  crown 1) is laid on the character through its marks: the mouth seam, the
  corners, the chin, the eyes, the brows (`faceOf`, read from the face lines
  file; the textured models give theirs in their `face.js`, set in
  [the Face tool](#the-face-tool)).
- **Dots**: `rigDots` moves the skinned dots (after `skinDots`). **Models**
  (plain and textured): `rigMesh` puts the shapes into the mesh as morph
  targets and turns the jaw in its shader.

`src/chars/talk.js` (`createTalker`), shared with the scene, drives them:

- **The sounds**: with a recorded voice, the shape of each sound at the moment it is said
  ([voices.md](voices.md#mouth-shapes)); else each letter as it is typed gives the mouth a shape (open
  vowels, round o/u/w, closed m/b/p, f/v on the lip, wide s/e/i), blended by
  a spring (small steps, so a slow frame cannot fly it open: a check for that).
- **The emotions** (Phex: "give them emotions during the talk"): each line
  has a mood, the engine's expressions (`src/plugins/presets.js`: neutral,
  joy, sadness, anger, surprise, fear), given by the line or guessed from
  its words (`moodOf`). The one talking shows it strongly, the one listening
  a little; it blends in over half a second. Pressed lips (anger) press only
  in the pauses, so an angry voice still opens its mouth, and m, b, p shut the lips in every mood.
  Phex: "talking and emotion at once is a bit ... strange". So while a sound is said the sounds lead the mouth: a mood
  keeps its brows, eyes and head whole, but only 40% of its smile and 25% of its other lip shapes (`TALK.moodMouth`);
  in a pause its mouth comes back over about 0.3 s, too slow to flap in the gap between two words. The shares are choices.
- **The eyes and the head** (`LIFE`): the lids widen (surprise, fear), narrow (anger, joy) or hang
  (sadness); everyone blinks and looks aside now and then, talking or not, as often as the mood has it (fear blinks a lot and its look
  darts, anger stares); the head is held by the mood (a sad one hangs, a surprised one lifts) and
  stirs. A stressed word lifts the brows (anger: draws them together) and nods the head.
- **The voice** ([voices.md](voices.md)): with a real voice (`level`, its loudness) the words type as it says them, the jaw opens with the loudness and the mouth rests in its pauses; without one, the letters alone move it.
- The head's turns and a small nod: `talkTurns`.

The talking frame has **Textured** (the textured model, where there is one), **Highlights** (in Textured: its glowing highlight dots on or off; Phex: "just the highlight ones", never the full dot field over the texture; they sit on the body's sharp edges, none on the head; the textured look is drawn through a real camera, as in the scene, since the dots size themselves by their depth from it: through the bare view matrix they swelled into a white wash behind the model),
**Close** (the face up close), the mood pills (tap a lit one again for each
line's own mood) and the line being said under the frame. **Parts**
shows the jaw in coral, the shapes in amber, the head in sky. `?mood=`,
`?close=1`, `?view=textured`.

**The lips and the mouth's inside** (`cutSeam`): when it loads, a model's mesh is cut along the line
where its lips meet (`seamLine` in the marks), so the mouth opens with clean lips. The strip
between them is dark (`FACE.dark`) with the upper teeth painted under the upper lip (`FACE.teeth`). Before,
the triangles across the line were only coloured dark, which left a ragged edge (and before that the
lips' texture stretched across the opening: a torn red slit on Phex's close-up of the mechanic).
Past the mouth's corners both sides of the cut move as one (Phex: "they all got those problems at the side of the mouth":
a dark slit ran out of each corner).
The lips' edges are smoothed while it runs (Phex: "shall we put a runtime effect on those to smoothen them?"; `SOFT`
in `face-rig.js`, the amounts are choices): the shader blurs the paint close to the cut, shades the edge softly into
the mouth's dark once it opens, and keeps the strip behind the lips. It touches only the mouth, not the whole picture.
`uniforms.uSoft` 0 switches the blur and the shade off.
The whole face's light is smoothed when it loads (`smoothShade`, `SHADE`; Phex: "it's not only the edges - probably all
cuts"): the models' paint is clean, but their coarse triangles have rough directions, which the light drew as cuts and
patches. Each direction becomes the mean of those round it, wider at the mouth than at the nose and the eyes (the widths
are choices: wider still washed out a shut mouth). Where the lips' cut ends, the next triangle takes the cut's last point,
so no hairline opens beside the mouth, and the paint is read inside each triangle only (`centroid`).

**The lids** (`lids`, `LIDS`): the models' eyes are painted on one skin, with no lid to lower. To shut
an eye the skin over it is drawn down to the lower lid and the eye pressed flat behind the line; wide,
narrow and the look to the side bend the same patch. Each eye's corners and lids are marks (`eyes`),
from the face lines for the dots and measured for the textured models.
`lidSkin` in the marks (the Face tool: Skin over the eye) says how much of the skin over an eye comes down with it; low brows need less, or a shut eye pulls them
along (Vesper's second head, 0.5).

**The eyes** (Phex: "it looks like he didnt get the eye treatment"): every generator smears the eyes, a new character always gets them painted again.
`tools/model-kit/eyes.mjs` does it, once the `eyes` marks in `face.js` are measured: each eye gets a finer spot of its own in a free corner of the texture (Ivan: about 100 dots
wide, 45 before), and on it a white, an iris, a pupil and a lash line that fit the lids. `node eyes.mjs in.glb out.glb face.js <nose x,y> [r,g,b of the iris]`, before the clothes are put on.
Lashes that are modelled (Nova's stand 0.03 over the lid) get dark with `x 0.03` after the iris, and the old eye's white beside the lids becomes skin.

Lashes that fan out beside the eye (Future) are found by their shape and painted dark too; the last number says how bright the skin is that covers left-over white:
0.5 for smoky eyes, 0.85 for plain skin.

**Shape and paint can disagree.** Tripo paints a face a little off its own shape: on Nova the line between the lips lay 0.027 too high, a second mouth once she
talks. So lids and lips are measured on the bare grey shape, not on the colours, and `tools/model-kit/lip-paint.mjs` moves the painted lips onto the modelled ones.
Delinda's mouth was even painted open, with teeth, on closed lips: its last height tells where the painted upper lip ends. It also takes blemishes off a face
(colour from the other side).

**Silver and gold.** Tripo's delighting turns silver white and gold a pale cream, close to skin. `tripo-gold.mjs in.glb out.glb <neck height> silver` makes bright grey below
the neck metal (sequins, boots) and leaves black cloth matt; `gold` in its place makes the cream gold again, also on a headband and a collar, never in the face.
Pieces can be added: `silver,leather` for glossy black, `sequins:0.62:3` paints sequins on white cloth between those heights (Nyx's top came out plain white),
`gold:27.5:32,pearl` for white and gold armour (Future: the two numbers are the hues between which gold begins, above skin and brown leather). The order for a Tripo body: `tripo-body.mjs`, `tripo-gold.mjs`, `lip-paint.mjs`, `eyes.mjs`.
Views Tripo draws itself are looked at before the shape is made: it gave Delinda a hair bun that her long hair could not have covered.
Then look at it with `tests/face-shots.mjs`: shut without white, half shut, aside, every mood. Marks moved afterwards: run it again on the file without eyes.

**Memory**: the shapes are kept for every point of a mesh, so a textured model's face is a mesh of its
own (`splitFace`), a small part of the body's points, on the same skeleton.

The first bug (PR 341): the box of jaw weights moved the neck, the collar
and the chest, and the lips stayed shut. The second: the textured models'
lips never opened and the chin stretched into streaks.

Choices made while building, for Phex to confirm: the jaw's turn (0.3 rad),
the shapes' strength (`FACE.gain` 1.6, the brows' `browGain` 0.75), the sounds tables (`VISEMES`, `SOUND`), the teeth,
how the eyes and the head live in each mood (`LIFE`), the mood words, the
moods' strengths (`TALK.moodTalk` 0.85, `moodListen` 0.45), the textured
models' marks.

### The Face tool

Phex: "emotion and face detail fixes could be made in a tool and a skill? would that ve useful?", then "yes" to the
tool first, tried on Nova and Bärchen. `games/face.html` (a card on the start page): a textured character's face up close.
It is a workshop ([ui-patterns.md](ui-patterns.md), "A workshop") since Phex's "that button stufd is horrible": discs at the bottom for
Eyes, Mouth, Moods, Face and Try it, pictures of the face itself on a shelf, and a ring with a dial of dots.

- **Eyes, Mouth, Face**: the points the face moves by, on the face seen straight on without perspective. Drag one (from
  beside it, so the finger does not cover it; the arrow keys move the last one by a hair). **Try it** shows this
  face in each shape (Shut, Open, Oo, Jaw, Brows ...), pictures taken of it as it is now; a tap holds the shape, so a point in the
  wrong place shows. Both alike: one eye's points for both, or each its own.
- **Moods**: a picture of this face in every mood. Tap a glowing dot on the brows, the eyes or the mouth: a ring with its parts, how
  much of each on the dial (the small dot outside it: as for everyone); the dot under the mouth is the whole mood's strength. Talk
  says that mood's lines with the settings as they are. Under Mouth, Try it, In talk: how far the jaw opens and the lips shape.
- **Undo**, and in the menu **Reset** (the saved face), **Copy, Save, Open**: the face as a studio file ([studio.md](studio.md),
  `src/chars/face-file.js`; kind `pointella-face`, `base.who` says whose). Open also reads a `face.js`, as the tool saved it before
  (read, never run), and refuses points that do not fit together. A page cannot write into the repo:
  `node tools/face-put.mjs <file>` writes it as `src/chars/cast/models/<id>/face.js`. Until then the changes are kept on the device.
- The file (`src/chars/face-tune.js` has its parts): `marks` (what `texFace` in `rigged.js` was), `moods`, `talk`; what is
  as for everyone is left out. Every page that talks reads it through `rigged.js` (`tune`): the talking frame, the
  scene, the fight, the characters page, the chill opening. The dots take the moods too; their points stay the face lines'.
- It also works in the studio, with the studio's tools: [studio.md](studio.md#a-face-in-it).
- **Pictures for a look by eye**: `node tests/face-shots.mjs <out> [ids]` draws the eyes and the mouth on a grid in the
  marks' own units (read the points off it), what each shape does, and every mood; `--face=<file>` tries a file.
- Choices made while building the workshop, for Phex to confirm: Moods is the big disc, the pictures are taken of the face itself, and
  the raiders have an icon in the menu (they have no portrait).
- What it cannot do: mend the model. A smeared texture or a badly shaped lid stays.
- Not in it: Jade (dots only), the noses (`face.json`), adding points to the lips' line.
- Choices made while building, for Phex to confirm: Nova's points measured again (each eye its own, the lips' corners on
  the painted line: her lids now shut over nearly all of the whites, no slit beside the open mouth), a smaller smile in joy (0.75);
  Bärchen's brows higher (0.74), his lips shaping at 0.6 ("oo" pulled his cheeks in).
- Nova's fear is Phex's own, set in the tool (Phex: "the fear expression is in general a bit harsh. think the applied one fits better"):
  strength 0.42, smile -1, jaw 0.86, eyes wide 1, lips pressed 1. The other eight have the same (Phex picked "Yes, all eight"
  from pictures of both); a new textured character starts with it too.
- Tests: `tests/test-face-tool.html`.

### Resource tests

Phex: "a seperate sub section for resources and with independent resource
tests ... just the core of the engine there when we modify something", then
"make it an all characters test there. step by step we add more". All
rigged characters are one list, `src/chars/cast/rigged.js`; adding one is
its files plus an entry there. The start page's Resources group checks every
entry: "All characters" (`tests/test-res-chars.html`, checks in
`tests/res-check.js`, files and engine core only: they load, the skeleton has
the bones the moves use, it stands upright about 10 units tall and faces +z,
the four views fit it, the face lines sit on its nose, dots tied to the
skeleton stay home at rest, follow a turned head and hips and come back) and
"Every character" (`tests/test-cast.html`: the Characters page and the talking frame, with touches:
textured and in dots, Idle, Look around, Swing, Punch, Fall, a drag, the face; `?who=<id>` for one).
What does not depend on the character is in "Rigged characters page" (`tests/test-rigged.html`).
