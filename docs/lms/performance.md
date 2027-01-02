# Last Man Standing at 400 motherships: performance

From the performance review of 2026-12-15, with what has been done since.
The floor for "smooth" is Phex's own phone, a recent high-end Android;
low-end phones should still hold 30 fps.

## Decision

**Stay on the web.** The slowdown came from three fixable loops, not from
HTML. Fix those, then move drawing to WebGL2 instancing and the rules to a
worker. Only if a phone still fails after that: port the rules to WASM, and
only then think of an engine (Godot 4 as its own APK in the modular
launcher). Multiplayer at 400 players is a server problem, not a phone one.

## What was measured (PR 151, before the fixes)

| Run | 4 a team (16 motherships) | 100 a team (400 motherships, 2,000 fleets) |
| --- | --- | --- |
| Rules + bots in Node, ms per 60 fps frame | 0.06 | 5.0 average, 27.5 worst |
| Whole page, headless Chromium 412×915, median frame | 16.7 ms (55 fps) | 633 ms (about 1.6 fps) |

Where the time went at 100 a team:

| Share | Where | Why | Fix |
| --- | --- | --- | --- |
| 40% | `playfield.wake()` | every moving fleet looped all ~7,600 ground dots | look up dots by grid cell; skip off-screen fleets |
| 41% | Canvas 2D drawing | one `arc()` per dot, buckets rebuilt each frame, a gradient per lit dot | WebGL2 instanced draw; shading in the shader |
| ~7% | `playfield.step()` | every ground dot sprang every frame | step only awake dots near the camera |
| rest | rules: `move`, `engage`, `findPath`, GC | rules ticked 60×/s; grids rebuilt as Maps; A* on a 360,000-cell grid | fixed tick; typed-array grids; path budget |

## Done (PR 152)

- Rules at a **fixed 20 Hz** with interpolated drawing (`ui.js`
  `drawBetween`). (The review suggested 10 Hz; 20 Hz is the step the tests
  use. The online server plan asks for 10 Hz: settle it there.)
- Playfield bucket index (wake looks up only nearby dots); far events skip
  the field.
- A* budget: at most `RULES.pathBudget` (12) searches a tick, the rest wait.
- Bots on a grid; rocks drawn as cached sprites.
- Result: 100 a team went from **633 ms to 16.7 ms a frame** headless.

## The open chat (PR 175)

Phex: "chat open slows down extreme". Every chat line with a place carries a
🎯 dot icon, and the icon loop (`ui/icons.js`) redrew every icon 15
times a second, each with a layout read. 80 lines open took a frame from
17 ms to 96 ms (headless). Now an IntersectionObserver keeps the icons on
screen, and only those are drawn: hidden ones and lines scrolled out of the
list stay still. With 80 lines open a frame is back to 17 ms. Checked by
`test-lms-online` ("a long chat").

## The HUD's dot icons (2026-12-20)

The icons on keys, tabs and in text (`icons.js`) took about 700 fills and 200
gradients a frame in chill, more than the whole map's ground, and the moving
ones were read back from a canvas (`getImageData`) 15 times a second forever.
Now a moving icon has its loop length and its frames are read once; an icon's
dots of one colour go in one fill, the light running round in eighths, each
glow two see-through discs instead of a gradient (choice: the edges a little
less see-through, so overlapping dots look as dense as before). Headless,
4x slowed CPU: 238 → 302 frames in 6 s in chill, 127 → 162 in a 25-a-team
battle. Checked by `test-lms-icons` ("drawing is cheap").

## Dots in batches (2026-12-20)

Motherships, planets and the sun drew every dot with its own fill and its own
colour string. Now `looks.js` collects them between `dotsBegin()` and
`dotsEnd(g)` and draws each colour as one path and one fill, the glints last.
To let dots share a colour, the light is taken in 32 steps and the
see-through in eighths (choice: before and after pictures look the same).
A mothership draws back to front in three depth bands, one batch each.
Fills a frame (headless, 412×915): 1,920 → 1,022 in a 25-a-team battle,
813 → 291 in chill; at a 4x slowed CPU 4 to 6% more frames. Checked by
`test-lms-batch`. With the dots on the GPU (below) this counts for the 2D
way (`?gl=0`, no WebGL2) and still means fewer fills for the GPU's stand-in.

## Covered views (2026-12-20)

While the galaxy or the 🏗 page covers the screen, the map under it is not
drawn: the loop in `ui.js` skips `view.frame`. The planet card's change split
that chain once, so the hidden map was drawn again behind both, and the map
skipped a frame four times a second while the card was open. At a 4x slowed
CPU (headless, about a phone) the galaxy went from 67 to 80 frames in 6 s
with the fix. Checked by `test-lms-planet` ("drawing the map under the card").

## Dots on the GPU (2026-12-20)

Phex: "ok do a webgl2 dot renderer". The map was about 60% of a frame in a
25-a-team battle (with nothing drawn on it the page ran 2.6x faster). Most of
that is dots, so the map's dots now go to the GPU (`games/lms/gl-dots.js`):

- The drawing code is unchanged. It draws on a stand-in for its 2D context
  (`gd.wrap(ctx)`). A filled path made only of whole circles in a plain
  colour, or a glow (a radial gradient from a colour to clear, round one
  circle), becomes dots in one list, in the order they came. `gd.end()` draws
  the list as one instanced WebGL2 draw on `#mapgl`, a canvas under `#map`.
- Everything else (text, strokes, part circles, other shapes and gradients,
  pictures) goes on to the 2D canvas, which is cleared see-through each
  frame. So it shows over all dots (choice: the map's text, rings and rock
  pictures were on top or under nothing anyway; screenshots match).
- **Say `precision highp float` in a shader that measures in pixels.** With `mediump` a phone counts in 16 bits
  and can't square more than 255: each glow wider than that (a monster's, close in) was a flat square on Phex's
  phone ("i see those squares around things"), and a computer never shows it. `test-lms-gl` ("wide glows on a phone")
  puts that limit in. An effect of `fx-gl.js` has to have faded out before its rectangle ends; `test-monster-fx` looks at every one.
  More: [engine.md](../engine.md#a-phone-counts-less-exactly-than-a-computer).
- The stand-in keeps fillStyle, globalAlpha and the transform itself. Reading
  or setting fillStyle on a real 2D context parses a colour each time, and
  that cost more than the dots saved.
- The 3D motherships ([model-ships.md](model-ships.md)) are drawn here too: all of a
  frame's ships on one smooth-edged sheet first, then each laid in its place among the
  dots. The list is cut there, so each one on screen adds a few draws. With sixteen
  motherships in view (headless, CPU slowed 4x) a map frame takes 13 to 15 ms of CPU
  instead of 65 to 74 with the dot spheres; a phone's graphics side is not measured. With their eighty
  flagships out too (16 motherships, 80 fleets close together) it takes 18 ms at normal
  zoom instead of 42, 56 instead of 176 at 0.85 and 203 instead of 238 close in, where
  the fleets' own dot ships are most of it.
- `?gl=0` draws everything on 2D as before. So does a phone without WebGL2,
  and the map goes back to 2D if the GPU context is lost.
- The main map, Watch (`watch-view.js`: a `.wv-gl` canvas under its map) and the
  🏗 page's turning model (`built-view.js`: `.bv-artgl` under it; `drawStruct` sends
  each dot with `glGlow`) use it (Phex: "do 2 & 3", 2026-12-23). The galaxy, the 🏗
  page's small map and its rows' still pictures (drawn once) stay on 2D; `?gl=0`
  puts all of them on 2D.

Measured on Phex's PC with its Intel GPU on (`--use-angle=gl`, CPU slowed
4x). A 25-a-team battle went from 258 to 295 frames in 6 s, and its p95
frame from 50 to 33 ms. Zoomed in it went from 294 to 323. Chill is at the
60 fps cap either way. Without a GPU (plain headless, SwiftShader) it is
slower, so the tests check what it draws, not its speed. Checked by
`test-lms-gl`.

## Rift Breach at every zoom (2026-12-20)

Phex: "can you check it still for optimisation in different zoom stages and code?". Measured headless at
412×915, CPU slowed 4x, `?gl=0`, 10 a team after a minute of play. "Draw" is `view.frame` alone, the
median of 30 (the browser still has to paint what it draws, so whole frames are longer):

| Zoom | Draw before | Draw after | Whole frame before | after |
| --- | --- | --- | --- | --- |
| The whole band (fit) | 18.3 ms | 12.5 ms (25 a team: 8.4) | 79 ms | 65 ms |
| A column (z 0.08) | 10.5 ms | 6.1 ms | 43 ms | 36 ms |
| An anchor (z 0.25) | 21.6 ms | 12.9 ms | 104 ms | 45 ms |
| Close up on an anchor (z 0.8) | 74.8 ms | 14.8 ms | 34 to 78 ms | 37 ms |

What it was, and what changed:

- **The 3D anchor and HQ models** drew every dot as its own picture every frame (about 2,000 an
  anchor). Now `drawStructPic` (`struct-art.js`) keeps each model as a picture, drawn again at most
  10 times a second at sizes in steps of 15%, and every copy on the map is one `drawImage`. Anchors of
  the same level and colour share it, so they turn together (choice). On the way a bug went: a cut off
  anchor's model was meant to be half see-through but was drawn at full light (each dot set its own
  see-through); now it is.
- **The ground** was a playfield over the square round the band, two thirds of it off the map and
  stepped every frame. Now it covers the band only (20,000 → 6,200 dots).
- **Far out** the ground's resting dots are thinned when they would sit closer than 3.2 px: every 2nd,
  then every 4th row and column, a little bigger (lit or moved ones always show). Battle's map gets
  this too.
- **Far rocks** (the ridges are hundreds), a teleport's gathering dots and its countdown ring, and the
  **front strip**'s dots are one path and one fill a colour, not one each (the strip: 230 → 20 fills a
  frame).
- The rules and bots are cheap: 0.21 ms a tick at 10 a team, 0.45 ms at 25 (Battle 25: 0.64 ms), so
  nothing changed there.

Checked by `test-lms-rift-view` ("cheap at every zoom") and `test-lms-rift-play` (the front
strip's fills).

## The HUD's icons, a kept picture (2026-12-20)

Phex: "yes" to making the HUD's dot icons cheaper. Every icon on screen drew all its dots and glows 15
times a second for the light running round its edge, and read its size from the layout each time
(about 1,000 dots a frame on the icon canvases). Now each icon is a kept picture of everything but
the light (`baseOf` in `icons.js`: per icon, size, dim, sign and shape frame, the newest 400 kept),
and each tick draws that picture and over it only the edge dots the light is on now
(`drawIcon(..., part)`: `'base'`, `'run'`). Sizes come from a ResizeObserver. Icon dots a frame:
about 975 → 150. Frames in 5 s, headless 412×915, CPU slowed 4x, `?gl=0`:

| | whole band | column | anchor | close up |
| --- | --- | --- | --- | --- |
| Rift Breach, 10 a team | 85 → 114 | 98 → 143 | 75 → 135 | 123 → 162 |
| Battle, 25 a team | 29 → 32 | 43 → 52 | 59 → 83 | 87 → 117 |

(Frames vary run to run by about 15%.) The glow under a lit dot is drawn twice now, a little brighter
where the light is (choice: base and light together look like the whole icon, checked within 6 of 255
on average). Battle's whole map far out is still slow (about 11,000 dots and its minimap's 300 fills
a frame); that would be next. Checked by `test-lms-icons` ("drawing is cheap").

## The ground far out (2026-12-20)

Phex on the phone, 25 a team zoomed out: "both lag hard", with and without
`?gl=0`. The profile (PC, CPU slowed 4x) said why: 40% of the time went to
the ground's springs (`playfield.step`). Far out every battle and kill is on
screen, each sends a ripple, and while any ripple runs every one of the
~8,800 ground dots is stepped against every ripple. Now, with the ground's
dots under 8 px apart on screen (`GROUND_FX_PX` in `view.js`), battles,
kills, streams, cracks and wakes leave the ground still (choice: at that
size a ripple is a shimmer of 1 px dots). Zoomed all the way out at 25 a team
it went from 135 to 341 frames in 6 s on the GPU dots, and from 112 to 240 on
`?gl=0`. Checked by `test-lms-gl` ("far out a battle leaves the ground
still").

## The frame meter (?fps)

Add `?fps` to the game's address (`games/lms.html?mode=rift&fps`) for a small
touch field top left (`ui/fps.js`): the frames a second (Phex: "a small touchfield in the top left corner.
expandable to the detail version"). A tap opens the details, twice a second:

- `58 fps · 17 ms (95% 24)`: frames a second, the time between frames
  (median, and the slowest 5% are slower than the number in brackets).
- `rules · hud · icons · map · mini`: ms a frame for the rules and bots, the HUD's
  numbers, its dot icons (their own loop, `iconTime`), the map (`view.frame`, the GPU draw included) and the minimap.
  When these add up to much less than the frame time, the rest is the
  browser's own work: painting and the page.
- `gpu on · 9,200 dots · <GPU>`: the map's GPU dots and the GPU's name
  (`gpu off` with `?gl=0` or no WebGL2).

- `build 497`, last: the site's build these files are from (`local copy` in the app or a copy of the repo), to see
  whether a change is there yet.
- `map: rift 3.1 · ms 2.0 · rocks 1.2`: the map's five biggest parts, ms a
  frame on average (`view.parts`, timed only while the details are open): `ground` (events,
  wakes, the ground's springs), `field`, `system`, `rift` (Rift Breach's band,
  anchors, HQs), `rocks`, `items` (deposits, structures, bonuses, monsters),
  `battles`, `ms` (motherships), `jumps`, `fleets`, `chill` (cargo, convoys,
  pirates), `marks`, `gpu` (the GPU draw).
- `slowest 228 ms: rift 210 · ...`: the slowest frame of the half second and
  its parts, so a spike that the average hides shows its cause (Phex: "there
  is some hidden expensive draw": the same view took 13 ms and 228 ms).

Brawl has the same field, always on.

A screenshot of the details on a phone says where the time goes there.

## Rift Breach's models on the GPU (2026-12-21)

Phex's frame meter on the phone (Adreno 650), Rift Breach close in: 4 to 5
fps, `map 204` to `212` ms a frame, everything else about 1 ms. On the PC
(landscape, CPU slowed 4x) most of it was `drawImage` in `struct-art.js`:
each anchor and HQ picture was painted again 10 times a second, with one
`drawImage` of a soft sprite for each of its ~2,000 dots, 'lighter' on top.

Now, on the GPU dots, `drawStructPic` sends every dot of the model straight
to the GPU (`glGlow` in `gl-dots.js`: a soft dot with a white heart, added on
like 'lighter': premultiplied colour with alpha 0). There is no picture, and
the model turns every frame instead of 10 times a second (choice). On plain
2D (`?gl=0`) it stays a kept picture. At a 6x slowed CPU, close in on an
anchor: 112 → 259 frames in 6 s (p95 117 → 33 ms). Screenshots match.
Checked by `test-lms-gl` ("models on the GPU").

## Rocks on the GPU (2026-12-21)

Phex: "seriously the rocks are heavy". The meter on the phone said so:
`rocks 120` to `130` ms a frame in Rift Breach's ridges, every frame, not a
spike. Each rock was a kept picture (`stamp`, one `OffscreenCanvas` per rock
and size), drawn with `drawImage`. That is cheap on the PC (rocks about 1 ms)
but on the phone about 100 pictures made on another canvas cost 120 ms.

On the GPU dots a rock's ~400 lit dots now go straight to the GPU
(`rockDots` in `looks.js`, `glDot` in `gl-dots.js`). They are worked out once
per rock: rocks don't turn. On the PC that is slower than the pictures (rocks
6.6 ms at a 6x slowed CPU, about 80 rocks on screen), so the phone's meter
decides. Fewer dots on small rocks looked blotchy, so every dot is kept.
`?gl=0` keeps the pictures. Checked by `test-lms-gl` ("rocks on the GPU").

## Real worlds on the GPU (2026-12-28)

The star system's bodies ([star-system.md](star-system.md), "Look") are worked out for every pixel they cover, so what they cost is their size on
the screen, not their number (`games/lms/world-gl.js`):

- **A budget of pixels a frame**, 900,000 at most (choice). Over it the worlds are drawn on a smaller sheet and laid over the map; dots, rocks,
  ships and text stay sharp. Frames slower than 25 ms (the middle one of 1.2 s) lower it to 0.6, down to 120,000; if that did not help, something
  else is slow and it goes back up for a minute.
- **Rocks** are hundreds, many over each other. Their broken faces are worked out once, for 24 looks, into one picture; a frame only lights them.
- The shaders are made in the background; until then the map shows its older dots.

Headless they draw without an error at two pixels a dot; a phone's speed is not measured. Checked by `test-lms-worlds`.

## The space behind a system (2026-12-30)

The clouds ([star-system.md](star-system.md#the-space-behind-it)) are far too much work for every frame. `games/lms/sky-gl.js` paints them once into a picture of 2048 x 2048 dots, in 64 strips, one a frame,
and fades it in. After that a frame costs one look into that picture for every pixel, plus the stars. It takes 16 MB on the graphics card. `?fps` with and without `?sky=off` shows what it costs; a phone's speed is not measured.

## The start screen (2026-12-31)

Phex, on the phone: "why is the FPS so low there?" (52). The page's own code took about 2 ms a frame; the work was the graphics side's. Frames a
second headless on a computer without a graphics card (Chill, Aexes, 412×740 at 2.625 dots a pixel, so far below a phone's; only the shares count):

| | Before | After |
| --- | --- | --- |
| The start screen as it is | 13 | 25 |
| without the map behind it | 29 | |
| without the map and the panel's blur | 36 | 32 (blur off, the map still) |
| without the fleet picture | 18 | 60 (the cap) |

- **The map behind the panel**, sky and planets over the whole screen, was drawn every frame although the panel covers all but a rim. Now it is
  drawn until all of it is there (ships, planets, sky), then its picture stays (choice: the stars in the rim stand still) until
  something changes it: `behindStill` in `ui.js`. The same behind every
  view that covers the map, the match going on ([ui-patterns.md](../ui-patterns.md#a-view-over-the-whole-map)).
- **The five fleets' rows** were drawn while scrolled out of sight. Now only in sight (`outOfSight` in `setup-view.js`).
- Left: the panel's blur of what is behind it, worked out anew each frame, and the fleet picture itself.

A phone's speed after it is not measured. Checked by `test-lms-start` ("what nobody sees is not drawn").

## Huge battles (2026-12-26)

**Phex**'s phone, the simulator with 4 x 300 fleets (24,700 ships): 6 fps, the rules 141 of 167 ms a frame, the 3D code 32. In `fight()` every
fleet looked through all the others for its target, 1,200 x 1,200 times a step. The answer is the same for a whole team and type (nobody loses
ships before all have picked), so it is looked up once each: 46 ms a step became 1.6 (Node, cloud), 5.3 became 0.85 with 4 x 100. The results are
the same to the last ship (compared with the old rules at 4 x 1, 5, 30, 100 and 300 fleets), so `RULES_VERSION` stays. Not measured on the phone yet.

## Next, if the phone stutters

1. WebGL2 instanced renderer for ground, fleets, motherships and effects;
   Canvas 2D only for text.
2. Rules and bots in a Web Worker, positions shared through a typed array.
3. Flat typed-array spatial grids, no allocation per tick (no GC pauses).
4. Sleep idle fleets; resolve far battles as stacks; staggered bot thinking
   (every 0.5–2 s); level of detail by zoom.
5. Decide on a phone: mid-range at 60 fps and low-end at 30 → stay web.
   Otherwise WASM rules first, Godot after.

## Options compared

| Option | Verdict |
| --- | --- |
| Optimised web (WebGL2, worker, typed arrays) | Chosen: enough speed, low effort, keeps the look, the tests and the artifact |
| Web + WASM rules (Rust or C++) | Next step if needed; breaks the no-build rule for that folder |
| WebGPU | Similar to WebGL2 for this; new on Android WebView |
| Native Android | Fast, but two code bases and no web play-test |
| Godot 4 | Best fallback (MultiMesh); full port, rules want C# or C++ |
| Unity | Heavy runtime and licence for a dot game |
| Bevy (Rust ECS) | Good fit, least mature on Android |

## Multiplayer in one paragraph

One authoritative server runs the same `rules.js`; phones send orders and
get orders, events and a keyframe every few seconds (about 2 KB/s a phone),
not positions (about 240 KB/s). No lockstep: one slow phone would stall
everyone, and `Math.sin` is not guaranteed equal across devices. Details in
[online-server.md](online-server.md).
