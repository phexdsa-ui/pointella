# The engine

Our own engine on WebGL2, grown out of the pages we have. Phex, 2026-12-24: "i kinda tend to professionalize and become
our own engine. and yes looking for such ideas to do ourself", then "sounds good. lets build a core library". Before that
Godot was tried (its plan and measurements: a Claude Doc of that day) and left: our problems are faces, lips and moves,
and those need our own tools.

three.js stays underneath for drawing models. The engine is what every page had written again for itself, once and tested.

## What is there

| File in `src/engine/` | What | From where |
| --- | --- | --- |
| `stage.js` | the 3D view: starts three.js, fits its element, runs the frames, fewer pixels on a slow phone, the picture back after lost graphics memory | new |
| `pace.js` | when a slow phone gets fewer pixels | Brawl |
| `once.js` | places and skeletons worked out once a picture, however often it is drawn in it | the New Year film |
| `loader.js` | the row of dots while a page loads, and a breath so the page can paint | Brawl |
| `slice.js` | long work in pieces, so the picture keeps moving meanwhile | the station's crew |
| `surroundings.js` | what polished things mirror, drawn once and drawn anew after lost memory | Gate Racer, the ships page |
| `orbit.js` | one thing looked at from all sides: a finger turns it, two zoom (and move the picture, where the page says how: `onSlide`), the wheel, turning by itself, the camera so far off that it is whole | the ships page |
| `lights.js` | the light our models are looked at in: `things` (ships, buildings, monsters), `people` and `faces` | the ships page, the characters page, the Lip tool |
| `meter.js` | what a page costs the graphics card, counted ("What a page costs") | new |
| `point-out.js` | a camera that points at a place: flies there, stays while a ring marks it, flies back; only the timing and the ring, for a flat map and a 3D scene | the start of Last Man Standing, the story scene |
| `film.js` | the film look: soft behind the focus, glow, developed like film ("The film look") | new |
| `program.js` | starts a program for the graphics card from its two shaders, for code that draws with WebGL2 itself; quiet while the graphics memory is gone | the map, the galaxy, the face's dots |
| `squeeze.js` | pictures that stay compressed on the graphics card ("Compressed pictures") | new |
| `version.js` | the engine's version | new |

```js
const view = createStage({ canvas, host, onSize, onFrame, onBack });
view.scene.add(...);
view.start();          // onFrame(now, gap) every frame: move things, then view.draw()
```

The whole list of options is at the top of `stage.js`. It imports nothing from `games/` or `ui/`, and stays that way: games and
tools build on it, never the other way round.

## Speed control

A page says which frames count, `view.judge(gap)`: not while loading, in a menu or in slow motion. A phone that stays under 45
frames a second for 1.5 s draws a fifth fewer pixels each way, again and again until it is fast enough, down to 0.8 a dot of the
screen (`least`). `?px=` on a page keeps them fixed. With `rise: true` (the films' page) the pixels come back after three seconds
without a slow picture; when that was too much, the next try waits twice as long. A new size empties the canvas, so the stage draws its last scene again at once:
no empty frame flashes up.

Fewer pixels help only a slow graphics card. A page that says how long its own code took, `view.judge(gap, work)`, keeps its pixels when that is more than 70 % of the frame, and with `rise` gets them back. The films' page does:
Phex's phone stood at 0.8, the least, while the processor was the limit.

The films' page never goes under 1.3 (`least`): 0.8 looked blurred on Phex's phone ("sharpness 0.8 is bad or?"). In the New Year film's dance it took 40 ms a picture at 2.0 and 23 at 0.8, so about half of the graphics card's time goes with the
pixels there. Tried and taken out again: giving pixels back when fewer of them did not help. That takes three seconds to see and a film cuts sooner, so it compared one shot with another and stayed at 2.0 with 25 pictures a second.

**60 and 120 are not always ours.** A phone with an adaptive screen goes from 120 to 60 Hz when nobody touches it, and back at a
touch. In the frame counter everything doubles at once then: 8.5 to 17 ms a frame, and the code's time too (the processor probably
slows down with the screen). Phex saw it in Brawl, "basically all doubles", and a touch brought 120 back (2026-12-25). Nothing to
repair, and a web page can't ask for 120 Hz. It is a real slowdown when it stays at 60 under the finger.

## Lost graphics memory

A phone may take a page's graphics memory away, mostly while another app is in front. Without help the picture stays black.

- The frames stop, so a game stands still; the time away is in no frame.
- A second view on the same page (`quiet`) says nothing, so there is one note at most.
- After 0.4 s a note says "The picture is coming back…"; after 6 s it offers **Load again** (times and words are choices made while building).
- When the memory is back, three.js sends models and textures again by itself, and the engine sets the clear colour again, which three.js forgets. What a page once **drew into a texture**
  (surroundings from `PMREMGenerator`, a shadow drawn once) is empty then: the page draws it again in `onBack`. For what polished things mirror, `createSurroundings(stage)` does it: `get(name, scene, blur)` for the
  texture, `again()` in `onBack`. Brawl has none, Gate Racer's own ship, the ships page and Relic dealer do.

`tests/test-engine.html` takes the memory away with `WEBGL_lose_context`, in a small scene and in a fight, and compares the pictures.

## Looking at one thing

`const orbit = createOrbit(canvas)`, then every frame `orbit.spin(dt)` (it turns by itself, not under a finger) and `orbit.place(view.cam, size)`:
the camera goes round the middle, far enough that a thing `size` long is whole in the picture, upright or on its side. How near and far the zoom
goes is the page's (`nearest`, `farthest`). The ships, monsters and buildings pages use it, so two fingers zoom on all three; the character
and ship designers build on it too. `low` and `high` limit the tilt, `onZoom` tells where the fingers are: the characters page (Phex 2026-12-27: "that view
has no zoom function") keeps what is between them in its place, so a pinch on the face goes to the face.

## Moving over a map

`const view = createMapView(canvas, { reach })` (`src/engine/map-view.js`; `also` lets the fingers of an element over it move it too, `view.lean(pitch)` tilts), then every frame `view.place(cam, size, { dt })` and the world at minus `view.seen`: a flat world moved
like a map, with the fingers of Last Man Standing's 3D fights ([lms/battles.md](lms/battles.md), "You steer"). One moves, two zoom, turn and tilt, two taps fly there. `view.go` and
`view.whole` fly by themselves, `view.ground(x, y)` is the spot under a finger. `tap: (x, y) => ...` gets a tap, `round: () => true` makes one finger turn and tilt (while something is
followed). The System designer and the game's system in 3D ([lms/system-3d.md](lms/system-3d.md)) use it; the fights still have their own, which also follow fleets.

What the fingers mean is `mapFingers(canvas, to)` in `src/engine/map-fingers.js`: it only tells (pan, zoom, twist, tilt, orbit, glide, tap,
double tap), the camera is the page's own. The 3D fights use it with `games/lms/fight-camera.js`, which also makes the shots, follows a
fleet and flies to the end; `createMapView` uses it for the studio's maps. A page with a map in 3D takes one of the two.

## Light

`light(scene, 'things')`, `'people'` (a whole character) or `'faces'`, so a thing looks the same on every page. The numbers are the ships page's, the characters page's and the talking frame's.
A page with a mood of its own (Brawl, Gate Racer) keeps its own lights.

## Glow and a mirror floor

For a dark scene that shines (first the [Interior designer](interior-designer.md)); a page takes them or not.

- `createGlow(stage)` in `src/engine/glow.js`: what is brighter than `from` spreads softly. `glow.draw()` in place of `stage.draw()`.
- `createMirror(stage, { height, part })` in `src/engine/mirror.js`: the scene seen from under a flat floor, at half the size, as a picture the
  floor's own material reads (`uniforms`). It draws the scene a second time: only where it is seen near, else `mirror.off()`.

## The film look

For a scene that should look filmed (first the pirates' live shot, [story-scene.md](story-scene.md), "A shot like the film's"): `createFilm(stage, { focus, ... })` in
`src/engine/film.js`, then `film.draw()` in place of `stage.draw()`. What lies behind the focus goes soft, with lamps as discs of light; bright things glow; highlights roll off
and lose colour, corners darken, a little grain. The options are at the top of the file. Not together with `createGlow`: it has its own glow, which picks light softly from all pixels.

- Soft picture and glow are worked out at half the size and less: 15 small steps a frame. The scene itself is drawn once.
- **Edges** are smoothed once more on the finished picture (`SMOOTH` in `film.js`; Phex, 2026-12-31: "looks a bit sharp in edges ... it needs smoothening"). The four samples a pixel has are mixed as bright light, before
  highlights roll off, so beside a lamp an edge was a stair again. The grain comes after it.
- Only what is behind the focus goes soft, not what is in front of it.
- A page calls `stage.judge` before it draws, and draws in `onSize`: a new size empties the canvas, and `stage` cannot draw a film by itself.
- A material that writes colours as the eye sees them (the mouth's inside in `src/chars/face-rig.js`) shines in a picture of light: turn them into light first (`seen()` there).

## Nothing flickers

Phex, 2026-12-28, on the Interior designer's whole ship: "the central view is flickering". Three faults, and what a page does about each:

- **Surfaces that take turns in front.** From 200 away with the near plane at 0.1, things less than 0.03 apart have no fixed order.
  `clearNear(cam, round)` in `orbit.js`, after the camera is placed: all there is lies within `round` of the middle, so the near plane moves up to it.
  Lines and dots on a surface: the surface's material gets `polygonOffset`.
- **A glow that flashes.** The library's own pass looked at one spot in every 4 x 4 pixels, and took its light whole or not at all. `glow.js` has its own
  now: all 16 count, one very bright pixel only a little, and light comes in softly.
- **Patterns finer than a pixel.** A shader's dots or seams grow fewer or fainter with `fwidth` before they get that small (`deck()` in `src/station/view.js`).
- **One broken pixel.** A shader that divides by nothing gives a pixel that is no number, and a glow spreads it into a black block for one frame (the concert
  film's first look at the palace). `film.js` leaves such pixels out before the glow (`tests/test-engine.html`, "a broken pixel stays one pixel").

To look for flicker, turn the view by a hair a frame and compare the light in small blocks over three frames: moving things change evenly, flicker jumps
(`tests/test-interior-designer.html`, "a picture that does not flicker").

## Worlds

`worldLight({ dots })` in `src/engine/worlds.js` is the shader for suns, planets, moons and black holes: each is one square that faces the eye, and the ball in it is worked out for every
dot of the screen, so it is round at any size and all of them are one draw call. Plain it is the real thing (with `uNeon` at 1 black glass), with `dots` the real thing built out of dots.
What the vertex shader hands it is at the top of the file. The squares have no depth: sort them, the farthest first. The Galaxy designer, the System designer and the game's map (`games/lms/world-gl.js`, WebGL2 without three.js) use it.

## Space behind it all

`SPACE` in `src/engine/space.js` is the shader for clouds, dust and far stars behind a scene: `space(p, kind, a, b, form)` gives the light in a direction `p`, `SPACES` names the ten kinds. It needs `NOISE` of `worlds.js`.
It is heavy: paint it once into a picture and show that, as `games/lms/sky-gl.js` (flat, WebGL2 without three.js) and `games/lms/sky-dome.js` (a dome, three.js) do.

## Loading

`createLoader({ dots, msg })` gives `step(0.4, 'The ships')`. The look of the dots is still each page's own CSS.

**Loading while it runs** (Phex, 2026-12-28, on the Interior designer: "it just stutters at start a bit (probably loading something)"). What arrives while
the picture is up must not hold it up:

- Long work is a generator that says `yield` now and then; `await inSlices(work, 6)` in `src/engine/slice.js` does about 6 ms of it a frame (a third of the frame's time where
  frames are slow anyway), `createSlices(6)` several works out of the same 6 ms, `inOne(work)` all at once. `buildTextured(…, { gentle: 6 })` puts a character together that way (`tidying`, `binding`, `edging` are the pieces of `tidySkin`, `bindToSkin`, `edgeLines`).
- `await glow.warm(objects)` makes the shaders of something new ready before it is shown.
- The first picture takes longest: draw it before the loading row goes.

## What a page costs

`stage.cost` says what the last frame asked of the graphics card and what lies in its memory (`meter.js`): draw calls, triangles, dots,
bytes sent, MB of pictures and models. It counts and does not time, so the numbers are the same on every machine.

`tests/test-speed.html` opens every 3D page and holds them against `tests/speed-limits.js`, a fifth more allowed. It is part of the
browser tests, so a change that makes a page dearer turns its pull request red. Then: make it cheaper, or put the new number into the
file and say in the pull request why it is worth it. `?table` prints the numbers as they are, `?only=ships,dice` just some pages.
Script time is only a rough guard, since GitHub's machines are slow and uneven. How smooth a page is, only a phone shows.

### A phone counts less exactly than a computer

Phex, 2027-01-02, with a spider on a flat green square: "i see those squares around things occassionally". Found and fixed in PR 754.

- **What it was.** The shader for the map's dots and glows said `precision mediump float`. A phone works that out in 16 bits, where nothing is above 65504: past about 255 px a
  squared distance stops growing. So a glow wider than that never faded out and filled its whole square, only close in, only on a phone. A computer uses 32 bits for `mediump` too.
- **The rule.** A fragment shader that measures in pixels (or in anything that can pass 255) says `precision highp float`. `mediump` is fine where all of it stays small, as `gl_PointCoord`
  from -1 to 1 (`src/chars/render.js`, `games/lms/hall-models.js`).
- **The other way to get a square**: an effect that still shines where its rectangle ends. It has to have faded out before that (`boxOf` in `games/lms/fx-gl.js`).
- **Seeing it on a computer**: put the limit into the shader, `length(v)` becomes `sqrt(min(dot(v, v), 65504.0))`. `tests/test-lms-gl.html` ("wide glows on a phone") does that;
  `tests/test-monster-fx.html` looks at the edges of every effect.

### What runs where

Phex, 2026-12-31, about the New Year film on a phone: "its horrible slow. like 1 frame every 3 seconds", and "ensure such things are rendered in gpu".

| On the graphics card | On the processor |
| --- | --- |
| Every triangle and dot, bent by its bones; the guests (one model, 230 places); sparks, confetti, beams (a shader works out where each is from the time) | The bones of a pose, the 200 to 350 guide points of a character's cloth and hair (`src/chars/swing.js`; live in the film on other cores), who stands where |

- The guide points stay on the processor: each depends on its neighbours, there are few of them, and four small steps take 2 to 4 ms.
- **Cloth works on plain numbers** (`src/chars/swing.js`): Ivan and Future ask 32 000 times a picture whether a point has gone into a limb. Points and limbs lie in number arrays in there, and a point that can't reach a
  limb before the next look round isn't asked. A third less time, the result the same to the last digit (compared over the whole film; `askAll` in `test-new-year-smooth.html` keeps it so).
- **Every place once a picture** (`src/engine/once.js`): a mirror floor and the picture draw the same scene, and three.js worked out every bone and sent every skeleton anew for each. `settle(scene)` does it once and leaves out
  what is hidden; `oncePerPicture(root)` does it for the skeletons.
- **A crowd's bones once a picture, not once a corner**: a small picture with a row for each guest, drawn first (`bend` in `src/story/party/crowd.js`); a corner then takes 12 numbers' places from it instead of up to 64 from the picture of all
  dances. The same picture to the eye.
- **What is the same for every corner is worked out before the shader**: where a leg's bar begins and ends under the cloth (`ends` in `src/chars/backstop.js`) was worked out anew in each of a quarter of a million corners, 32 looks at the bones and 16
  products of matrices. Now once a drawing, on the processor. And in a shader a point goes through one matrix after the other, never matrix by matrix.
- **A small canvas is written as numbers**, not as four thousand `fillRect`: the rings on the stage's screen took 2 ms a picture, now 0.1.
- **The small models have three corners of their own for each triangle** (36 000 for 12 000 triangles; their pictures are cut that way), so they cost as much as a model three times as fine. In the floor's mirror they
  are drawn as simply as the guests. Their pictures packed anew would save the same again in the picture itself; not done.
- Together, eight heavy shots on a phone's setting: 15.0 to 10.8 ms of processor a picture in a headless browser (2026-12-31). A phone is slower by itself, and a quicker picture also needs fewer steps of cloth.
- **Cloth keeps to five small steps a picture.** The film took 90: it told `fit()` a character's size in every picture, and that hung the cloth anew each time (78 ms instead of 8).
  `fit()` now does nothing when nothing changed.
- **A bone's turn is written once, and without its angles.** three.js works out `.rotation` (three angles) each time a `.quaternion` changes, and a cloth point's bone was turned four times a picture. The turn is worked out beside the bone, and
  `turnsOnly(bones)` (`src/engine/once.js`) stops the angles for a skeleton nobody asks for them. A seventh less for cloth, to the last digit the same.
- **A late picture must not make the next one late.** The film ran the cloth up for over a second after every jump, the sound went on meanwhile, so it jumped again, for ever. Played live there is no run-up (`party.quick`).
- **A cut costs nothing.** Phex: "there are massive FPS losses at scene changes". Cloth that comes to a new place hangs anew, up to 90 small steps for each dressed character in one picture. Every shot is now drawn once before the film
  starts (`party.warm`), how the cloth hangs there is kept (`keep()` in `src/chars/swing.js`), and at the cut it is put there without a step (`rest(kept)`): 62 to 4 ms a cut in a headless browser.
- **Further away, cloth takes turns** (where the page swings it itself): whoever stands nearer than 17 units, and Ivan, swings in every picture, of the others one a picture (`later` in `party.js`). Whoever is smaller
  than a fifth of the picture (`TINY`), Ivan too, takes turns and swings at half the speed, which is half the small steps: in the wide shots with the fireworks cloth was still half of the processor's work. A choice made while building. Only live.
- **On Phex's phone** (2026-12-31, before the last two): 33 to 80 pictures a second instead of 21, sharpness 1.6 to 2.0 instead of 0.8, the processor still the limit (11 to 27 ms). After that the cloth went to other cores (next point).
- **Cloth on another core** (`src/chars/swing-far.js`; Phex: "actually the rebuild for multi core usage would be nice"). Played live, the film's dressed characters have their cloth and hair worked out in web workers, one for each, three at most
  and never all of the phone's cores. The page poses the bones and says where they are; the worker (`swing-worker.js`) makes the same steps with the same code (`swing-core.js`), and its answer is drawn with the next picture. All shots,
  headless: 9.8 to 6.6 ms a picture on the page's own core.
  - The cloth is one picture late against the legs, but rides with the bone it hangs on. For the same poses it is the same to the last digit (`test-new-year-smooth.html`).
  - At a cut the kept bones (`keep()`) are put in place in the same picture; an answer still on its way from before the cut is thrown away.
  - A core that is behind gets no heap of poses: the next one makes up the time. No answer for a second, an error, or a browser without workers: the page swings the cloth itself, as before, with the turns below. Until the workers have loaded too.
  - There is no memory shared between the cores: that needs headers which GitHub's site cannot send. Each picture sends about 4 kB there and 40 kB back, handed over, not copied.
  - A worker has no import map, so the code in it is given three.js (`makeSwing(THREE)`), and the page tells it the address.
  - Not for a hand that holds the cloth (`grip`) or a coat thrown back (`sweep`). Brawl and the other pages still swing on the page; Brawl would be the next to gain. The film's `?cores=0` turns it off, `?fps=1` says how many are at work.
- **Lean light for a phone** (`lean` of `createFilm` and `createMirror`; "Lighter characters"): the film look's picture holds light in 11 bits a colour (`R11F_G11F_B10F`, 4 bytes for 8) and two samples a pixel for four. A phone's graphics chip works
  tile by tile in a small memory of its own; what does not fit takes more rounds. The last step smooths edges anyway. Beside the old picture, sharpness 1.5: no pixel more than 25 of 255 apart, 2 on average, which is the grain. The blur's 27 places in its disc are
  numbers in the shader now, not a sine and cosine each for every pixel. What a phone gains is not measured yet; `tests/test-film-speed.html` says there what the pixels cost.
- **A shader's `pow` never gets less than nothing**: `pow(1.0 - v, ...)` at an edge, where v can come out a hair over 1, is no number on some graphics cards, and bloom makes a black and white dotted line of it (a laser sheet's far edge). Write `pow(max(0.0, 1.0 - v), ...)`.
- **Further away, fewer triangles** (`src/engine/coarser.js`): `addSteps(mesh, [0.045, 0.09])` joins up a model's corners anew at load, for two coarser ways to draw it, without another file. The coarser one is taken when its
  cells are about a dot of the screen wide; shadows and the floor's mirror always take the coarsest. Smaller triangles nobody sees, they only glitter.
- **Measured wrong, twice**: a page that waits for a test (`?still=1`) takes another way than one that plays, and an average over a shot says nothing about its first picture. Measure what plays, and each cut by itself.
- **A thing tied to a bone** (a hat, a stick) gets its place from the skeleton's binding (`boneInverses`), where the body's corners are too, not from where the bones stand in the scene: a model can be put up beside its bones.
- A mirror floor draws the scene twice, and three.js the shadows with it: the film's mirror takes the shadows of the picture before (`shadowMap.autoUpdate` in `party.js`).
- Of sparks and the like only what is in the air is handed over (`setDrawRange` in `src/story/party/fireworks.js`): 35 000 to 220 000 instead of 770 000.
- **Whom the camera does not see is left out** (`unseen` in `src/story/party/party.js`): three.js tells it for things that stand still, not for a skinned model that says `frustumCulled = false`. Of five dressed
  characters two or none are often enough; cloth hangs anew when they come into the picture. Only live: a video is drawn with everybody.
- **Time it by detail** with `src/engine/costs.js`: a picture until the card has really finished it, then without the characters, the guests, the mirror, the shadows, and what is missing is what each costs.
  `tests/test-film-speed.html` does it for the New Year film (Phex: "a test identifying detail render times would also be useful"); open it on the phone, a computer without a graphics card says nothing about it.
  `?fps=1` on `games/film.html` shows pictures a second and the processor's share while it plays.
- A phone that never gets the whole model: `thin(mesh, cell)` keeps only the coarser one, and `halve(root)` (`squeeze.js`) drops the largest size of its 4096 pictures; both before it is first drawn (Future in the New Year film).

## Compressed pictures

`squeeze(model)` and `pack(texture)` in `squeeze.js`: a model's pictures stay compressed on the graphics card, at a quarter of the
memory. The story scene's pictures went from 783 MB to 209 MB, Bärchen's from 93 to 26, a talking face's from 145 to 45.

- The files stay the small JPEG and WebP ones, so downloads do not grow. The graphics card packs each picture once, on arrival.
- Phones get ASTC 4 x 4, PCs BC7. A card that knows neither keeps the plain picture.
- Each block of 4 x 4 pixels keeps two colours and how much of each every pixel has. Colours and bumps look the same to the eye;
  rough and metal, which share one picture, lose the most.
- Call it before anything copies the model's materials, and after everything that reads pixels from its pictures.
  Whoever reads them later (some tests, the gear's paint baking) loads with `{ plain: true }`.
- Not packed: gear (Jade's dots read its pixels), see-through pictures, those under 128 px, and the battle map's own pictures.
- `?squeeze=off` in a page's address shows it with plain pictures, to compare.

## Seeded random

`seeded(seed)` in `src/core/rng.js` is the one row of numbers behind the game's rules, the galaxy, the tracks, the simulator, the ships
built by code and the story scenes. Its numbers never change: saved galaxies and running matches are made with them
(`tests/test-rng.html`). `createRng(seed)` gives the same numbers with ranges, picks and forks. Four older places count
differently and stay as they are, because what they make would change: `games/lms/mercs.js`, `games/lms/hall.js`,
`games/head-shapes.js` and `src/story/intro/kit.js`.

## Dots on a flat canvas

`src/core/paint2d.js` has what everything drawn as dots needs: colours (`hex`, `mix`, `rgba`), `dotP`, `dot`, `glow`, points on a ball
(`fib`) and `H`, a rough number that is always the same for the same dot. The map's worlds, monsters, buildings and signs use it; a new
sign (a flag, a formation) starts from it instead of its own copy. Monsters keep their own `mix`, `dot` and `glow`: they round and
hold a smallest size.

## Which pages are on it

| Page | |
| --- | --- |
| Brawl | on it (first, since Phex knows how it feels) |
| Lip tool | on it, from its first day ([voices.md](voices.md), "Fixed by hand") |
| Rigged characters | on it. The dots have a canvas and memory of their own: they take the view's frames and size, and a character in dots is built again when that memory is back |
| Gate Racer | on it. A slow phone gets fewer pixels only while a race runs; paused, it is drawn again after a turn of the phone or lost memory |
| Ships | on it. The full model keeps all its pixels, as it is there to be looked at closely (a choice made while building); Battle and Play all wait while the memory is gone |
| Relic dealer | on it. A customer's patience waits while the memory is gone; only the frames of a deal count for the speed control |
| Monsters, buildings | on it. Play all does not count the time the memory is gone |
| Face tool | on it. The face is drawn only when something changed; the points' canvas is as sharp as the picture. Only Moods, where it moves, counts for the speed control |
| Character designer ([designer.md](designer.md)) | on it since its first day, with `createOrbit`. Its check of all moves does not count for the speed control |
| Ship designer ([ship-designer.md](ship-designer.md)) | on it since its first day, with `createOrbit` and `createSurroundings` |
| Galaxy designer ([galaxy-designer.md](galaxy-designer.md)) | on it since its first day. Dots moved on the graphics card; in Realistic and Neon a sky baked into a cube, and suns and planets as balls worked out in the shader, one draw call; Tactical is one small picture of who has which piece, its borders worked out in the shader |
| Interior designer ([interior-designer.md](interior-designer.md)) | on it since its first day, with `createOrbit` and `createSurroundings` |
| System designer ([system-designer.md](system-designer.md)) | on it since its first day, with `createMapView` since 2026-12-28. The whole system is seven draw calls |
| Talking frame | on it, with its three looks; the dots as on the characters page |
| Staged fight | on it. The fight waits while the memory is gone |
| Gear view (the Hangar's commander tab, `src/chars/gear/stage.js`) | on it, Jade's dots too; no portrait is taken while the memory is gone |
| The pirates' intro ([intro.md](intro.md)) | on it since its first day, with `createFilm` and `createSurroundings`; two sets on one stage |
| The pirates' live shot ([story-scene.md](story-scene.md)) | on it since its first day, with `createFilm` and `createSurroundings` |
| Story scene | on it: the ships' view runs the frames, the two people's views follow its pixels. The scene stands still while the memory is gone |
| The opening (`games/lms/opening-3d.js`) | on it, drawn by the opening's own frames. While the memory is gone it goes on with the flat ships, as on a phone without WebGL2 |
| Dice table | on it, with its still pictures and the workshop's die as views of their own. The table draws only when something moves; only rolling dice count for the speed control. Dice in the air wait while the memory is gone |
| Last Man Standing's map and the face in dots | their own WebGL2, no three.js; they already handle lost memory. Only the speed control could be shared |

What still needs a look on a real phone is in one place: the start page's **Phone check**, "Back from another app", a line for each page on the engine (`tests/phone-checks.js`).

A new page with a 3D view starts on `createStage`, not on its own `WebGLRenderer`.

## Versions

`ENGINE_VERSION` in `version.js`. Under 1.0 while pages move over: the middle number goes up when a page may have to change with
it, the last when none has to. All pages live in this repo and move in the same pull request, so there is only ever one version in use.

## Next

Agreed with Phex: the packer for the 3D battles of Last Man Standing, if their memory is ever a problem on a phone.
