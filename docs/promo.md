# Promo, played live

Phex: "you think we can make something like a new promo video pipeline but
rendered from real assets in real time?", then "live player first".

`games/promo.html` plays a trailer for Last Man Standing made only of the real
pages, live: the story scene, a ship battle, a textured hero, a boss fight, the
game itself, then 400 motherships, between a title card and an end card. Nothing
is a mock-up or a recording, so the trailer always shows the current build.

## How it works

- **The shot list**, `games/promo/shots.js`: each shot is a page from `games/`
  with its URL, when it is ready, a setup run before the cut (in the game: run the
  rules ahead to a siege, or 20 s into a 100-a-team match), a camera move each
  frame (`tick`), the page's own controls to hide (`hide`) and the captions with
  their times. Cards (title, end) are drawn by the player.
- **The player**, `games/promo/player.js`: the shot on screen plays in a frame
  on top; the next one loads in a frame behind it (on screen, so it draws), is
  set up and waits. At the cut it fades in over 0.6 s and the old frame is taken
  away. A shot that is not ready in time keeps the one on screen playing (three
  blinking dots bottom right); one that fails or takes over 60 s is skipped.
- **The page clock**, `src/promo/clock.js`: a plain script every page in the
  promo loads first. With `?clock=hold` the page loads with its time stopped:
  frames still draw and loading goes on, but `performance.now()` and the time
  `requestAnimationFrame` hands over stand still until the player calls
  `__clock.go()` at the cut. So each shot starts at its own beginning, however
  long it waited. Without `?clock` it does nothing. `__clock.step(s)` moves a held
  clock on by exactly s seconds: that is for the frame-exact mp4 render, next.
- Setup work runs in slices (`sliced` in shots.js), because the pages share one
  thread with the player: a long run there would freeze the shot on screen.

## The short cut

Phex: "is it possible with that to texturized and with dot effects enhanced ships
+ talking models in a short sequence?" `?cut=short` (`SHORT` in shots.js, about
30 s): a short title, a ship battle up close (textured, with the glowing dot
highlights and the battle's dot effects), the warrior and then the mechanic
talking in the talking frame (`games/talk.html`, textured, with a mood), the story
scene where both talk while the fleets fight, and the end card.

The talking frame doesn't load the clock (`clock: false` on its shots): its talk
loops, so it doesn't matter where it starts. Choices made while building: anger
for the warrior and joy for the mechanic, 4.5 s each, and the story at 2.2x for 10 s.

## The parade

Phex: "when all are done plan a short scene where all pass through in the scene
recorder and make a video clip of 20mb max". `?cut=parade` (`PARADE` in
shots.js) is built from the lists, so a new ship or character joins by itself
(`paradeShots()`):

- One shot a fleet: the ships of `src/ships/ships.js` by their `set` (Gravity, Terran,
  alien, dice, Rim, the flagships one `look` at a time; else four at a time) fly past in a row in the story scene's
  fly-by (`?parade=<ship>,<ship>`), one behind the other, low to high, while two
  characters talk in the frames below: the next pair each fleet, textured ones
  first, and only characters whose face is measured (no `draftFace`).
- Then every character of `src/chars/cast/rigged.js` on its own on the rigged
  characters page, looking round, with its name.

Choices made while building: 5 s a fleet, 2.5 s a character, list order, about
40 s in all. The five new characters' faces are a first guess (`draftFace`), so
for now only the warrior and the mechanic talk; Phex: "faces next".

## Recording

`games/promo/record.mjs` turns a cut into an mp4:

    PW_MODULES=<folder>/node_modules node games/promo/record.mjs parade parade.mp4 --fps 30 --size 1280x720 --mb 20

It opens `games/promo.html?record`, where nothing plays by itself: each
`player.step(1/fps)` moves the film on exactly one frame (the page on screen by
its held clock, the cross-fade and the caption by the film's time) and the
script takes one picture. A shot still loading only makes the recording wait (up to 10 min: taking pictures shares the thread and slows loading; the first parade render on Phex's PC lost the alien fleet to the live 60 s limit).
So the clip is smooth however slow the machine; headless draws WebGL on the CPU,
about 2.5 s a frame here for the scene (heavy, so it goes to Phex's PC). Then
ffmpeg encodes in two passes at the bitrate that fills `--mb` (at most 6 Mbit/s). A picture may take up to 10 min (a fleet's first frame took longer than Playwright's default 30 s on Phex's PC). The parade took 67 min there: 1280 frames, 42.7 s, 17.3 MB.
The frames stay beside the mp4 for a look.
A recording adds `full=1` to every page, so all ships fly in their full models ([story-scene.md](story-scene.md), "Full models"); played live, a scene decides by itself.
The parade's nine-ship fleets then need a few GB of memory, two shots being loaded at once.

## Using it

- Tap: the controls come up (a row of dots, one a shot, the one playing lit;
  pause / play; again from the start), and go after 3 s. The first tap also asks
  for full screen (`?fs=0` not).
- `?cut=short` / `?cut=parade` play those cuts. `?shot=<id>` starts at that shot, `?only=<id>,<id>` plays just those, `?loop`
  plays again at the end.
- Upright or on its side: every page fits itself to the window (the story scene
  stays 16:9 inside it).
- For a video now: play it on the phone (real GPU, smooth) and record the screen.

## Choices made while building (Phex to confirm)

- The order and lengths (about 70 s), the captions' words, the seeds, the
  destroyer in amber against the next ship, the warrior swinging, "Last Man
  Standing" with "a Pointella game" and "Played live, nothing pre-made", the end
  card's link (`phexdsa-ui.github.io/pointella/lms`).
- The game's own HUD stays in the game shots (it is the real game); only its hint
  is hidden, and the caption sits under the top bar there (`capY`).
- The story scene plays at 1.5x so 20 s cover the standoff, the vault waking, the
  turn and the first blasts.

## Next

- Music under it, cuts on the beat.

Test: `tests/test-promo.html` (the clock, the player with made-up shots, the
real page with the title, the warrior and the end card, the shot list).
