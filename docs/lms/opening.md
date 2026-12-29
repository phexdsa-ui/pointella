# The chill opening scene

Phex: "in the meantime we plan some promo use for the lms chill mode", then "not a trailer only but an
ingame opening scene". The plan (with the promo pieces made from it) is the doc "Promo plan: Last Man
Standing chill mode".

The first time someone picks Chill on a device, a scene of about 46 seconds plays inside the game, in
their own galaxy and their own home system: what chill is, then their turn. It is `games/lms/opening.js`,
started from `games/lms/ui.js`.

## When it plays

Since the start is a repair ([repair-start.md](repair-start.md)) a new player gets that instead, and this scene plays only from **Replay**; what
follows about the first game holds for a test page with `?opening`.

- The first Chill game on a device: Play on the Chill tab, online or offline, or the chill link (`?chill`,
  `?galaxy`). `localStorage` `lms.opening` keeps that it was seen (or skipped).
- From a tap: Start (and Replay) go full screen and the scene plays at once. On the chill link no tap came
  before it, so it waits behind a **Tap to begin** card (title, Chill, a primary pill): a tap anywhere but
  Skip goes full screen, wakes the sound and begins (Phex: "has to enter full screen mode first").
- Again from **?** in the game: **Replay the opening**, under How to play, only in Chill.
- **Skip** (bottom right) ends it at any moment. A tap anywhere else does nothing: the scene takes every
  touch, so nobody gives a fleet an order or skips by accident.
- A slow phone (under 30 frames a second in its first 2 s) jumps to the last beat.
- Test pages (`?test`) leave it out unless they ask with `?opening`; `?opening=again` plays it also when it
  was seen (for recording it).

## The beats

| Beat | Where | What happens | Words | The chat | Length |
| --- | --- | --- | --- | --- | --- |
| galaxy | galaxy map | from the whole galaxy down to your island | 400 star systems / One of them is yours | | 7 s |
| home | galaxy map | the dive into your home system | its name | | 4 s |
| arrival | your system | a jump flash round your mothership, the camera comes close | | Marek: "Home system. Fuel's low, Commander." Nova: "Bring me ore and I'll build you a station." | 6 s |
| gather | your system | two drones fly between the nearest deposit and your mothership | Gather | Jade: "Drones are out. The belt is rich." | 5 s |
| build | your system | a convoy flies to a dotted site, a station stands there | Build | Nova: "Station's up. Told you." | 5 s |
| danger | your system | two pirates warp in at the edge and come for the station; your darts come out and they run | Pirates hunt the weak | Rook: "Contacts at the edge! Pirates!" Vesper: "They're after our station." Ivan: "Not today. Darts, go!" | 8 s |
| further | galaxy map | the core and its walls | Further in, it gets hard | Spike: "Further in, the monsters get big." Nyx: "So do the treasures." | 6 s |
| hand | your system | the camera settles on your mothership, the staged parts fade, the HUD comes back | Your turn | Marek: "The galaxy is yours, Commander." | 5 s |

Phex: "i think we need a scene too. showing off our characters. some chat. and like when pirates emerge":
the cast talks in a chat at the top, two lines at a time, the newest at the bottom, each with the
speaker's portrait in dots, the name in their colour and a mouth that moves while the line is new.
Phex: "tap the belt in the end makes no sense at all": there is no ask after the scene.

Without the galaxy (a chill world with no server) only the beats in your system play.

## How it works

- **Looks only.** The drones, convoy, station, pirates and fleet are drawn with the game's own drawing
  (`drawStructs`, `drawHaulers`, `drawPirates`, `drawDeposit`, `drawShip`, `burst`) from a made-up list,
  not put in the rules: nothing goes to a server, nothing stays in the world. They stand round your
  mothership: the nearest deposit (a made-up one when none is near), the site on the other side, the
  pirates from further out.
- **The rules** hold still while it plays offline; online the world goes on (the server does not wait).
- **The HUD** is hidden (`body[data-opening]`, also the galaxy's side board); the scene's layer
  (`#opening`) lies over the map and the galaxy, under the menus.
- **Voices** (Phex asked for real voices; [voices.md](../voices.md)): each chat line is said in its
  speaker's Kokoro voice, a small file made ahead of time; the portrait's mouth opens with its loudness.
  The lines live in `games/lms/opening-lines.js`, which the voice renderer reads too. The app carries the
  player and only these lines' files (the list in `android/lms/build.gradle.kts`, checked by the test page).
  `?voice=0` and the promo's held clock play it silent.
- **The cast** (until their 3D head is ready, see Live 3D) are portraits of dots made from each character's front view (`games/lms/cast-dots.js`,
  colours kept in the file, so the app needs no picture; Bärchen is not in it yet). The mouth's dots part
  while a line is new.
- **Live 3D** (Phex asked "so we get chill mode opening scene with the new models?" and picked "Live 3D in
  the game" over pre-rendered clips): `games/lms/opening-3d.js`. The cast's textured models talk in the chat's
  frames, with the face rig and the voice's mouth shapes and loudness (`build-textured.js`, `talk.js`, as in
  the story scene), framed on the head, a little turned. The new ships fly in place of the 2D ones: the convoy
  is a cruiser, the pirates an alien destroyer and an alien dart, your fleet seven darts in your team's colour
  (`SHIPS_3D`; choices), seen from straight above, slightly banked. Ships and heads share one WebGL canvas
  (`.op-3d`) over the stage and the chat, under the start card and Skip: the ships first, then each chat line's
  head in its portrait's spot (scissored; the line's panel hides the ships behind it; the older line's head
  darkened like its panel). No copy back from the graphics chip: drawing a WebGL canvas into a 2D one each
  frame stalled the phone.
- **Smooth on a phone** (Phex, after trying it on the phone: "some stuttering, switches nit smooth"). Measured
  headless, frame by frame: the long stalls (up to about 1 s) came at each speaker's first line and each ship's
  first flight, when the graphics chip built that model's shaders and took its textures. Now each model is
  readied while the start card loads (`warm`: shaders compiled, textures sent, the scene's ships made from
  `o3.plan`), and the first frames in the scene are like the rest. A switch between the galaxy map and your
  system goes through a moment of dark (`OPENING.cut`: 0.35 s before, 0.45 s after; choice), which also hides
  the work the switch itself takes; the chat stays lit.
  three.js and the models load only when the scene plays, and all of them before it begins (Phex: "can we do
  a full asset loading bar so it aint laging after starting?"): the start card shows a bar of dots lit as they
  load, with what loads now; one after another in the order the beats need them (`loadOrder`: a beat's ships,
  then its speakers). A tap meanwhile (full screen, sound) begins it once loaded; from Start or Replay it
  begins by itself then. After `OPENING.loadMax` (90 s, choice) it begins with what is ready. Before that a model is drawn in 2D; a phone without WebGL2, a model that fails
  and Jade keep the dots (no textured model; Phex: "Teleporter ran out of energy when materializing him. He is
  in a permanent state of failsafe recovery") and the 2D ships; a slow phone drops it all. The scene's end
  frees the models (graphics memory back to the game); Replay loads them again. About 2 s of work per head on
  a fast computer, all of it done on the start card, so the scene does not stutter for it.
  The app carries the code and three.js with its glTF loader (`android/tools/fetch-vendor.sh`); the seven
  speakers' models and the four ships (about 49 MB) download once, the first time the scene loads, and stay
  ([resources.md](../resources.md)). `?cast3d=0` leaves the 3D out; a test page loads it only with
  `?cast3d=1`.
- **The dot portraits' mouths** sit where each face's lips are (`MOUTHS` in `cast-dots.js`, read off the
  portraits blown up on a grid; Phex: "the 2D dot portraits mouthes are completely off" when one box served
  all).
- **The camera** eases from where it is to each beat's spot (on the galaxy map in its turned frame).

Choices made while building, for Phex to confirm: the words, who says what, the speakers' colours, the
beat lengths, the staged station going away at the end (no start gift), the slow-phone cut at 30 fps. The
Chill music plays under it, quieter for the voices ([../music.md](../music.md)).

## Tests

`tests/test-lms-opening.html`: the chill link's Tap to begin card (nothing moves behind it, the tap goes full
screen and begins); every chat line has its voice and the app carries the files; offline Chill and Start (plays at once, full screen, HUD hidden, only Skip, rules hold, a tap on
the map gives no order, the staged parts not in the rules, Skip brings everything back, seen once); Replay
in Chill only, none in a battle; the chill link's every beat in order on the right map; the slow-phone cut.

`tests/test-lms-opening-3d.html` (heavy: downloads about 45 MB of models): every model readied while loading;
the head drawn in its portrait's spot on the one canvas; the dark at a switch; the load order; the start card's
bar of dots filling, a tap meanwhile waiting for it, the scene beginning once all is loaded, Replay doing the
same without a tap; the captain's head in 3D in his chat frame and moving, Jade in dots; the convoy, the pirates and the
fleet in 3D, none over the galaxy; Skip frees it all; no 3D on a test page without `?cast3d=1`; the dot
portraits' mouths below the nose; the app carries the code, the models, the ships and three.js.
