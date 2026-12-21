# The chill opening scene

Phex: "in the meantime we plan some promo use for the lms chill mode", then "not a trailer only but an
ingame opening scene". The plan (with the promo pieces made from it) is the doc "Promo plan: Last Man
Standing chill mode".

The first time someone picks Chill on a device, a scene of about 46 seconds plays inside the game, in
their own galaxy and their own home system: what chill is, then their turn. It is `games/lms/opening.js`,
started from `games/lms/ui.js`.

## When it plays

- The first Chill game on a device: Start with Chill picked, the chill link (`?chill`, `?galaxy`), or a
  chill world of your own with no server. `localStorage` `lms.opening` keeps that it was seen (or skipped).
- From a tap: Start (and Replay) go full screen and the scene plays at once. On the chill link no tap came
  before it, so it waits behind a **Tap to begin** card (title, Chill, a primary pill): a tap anywhere but
  Skip goes full screen, wakes the sound and begins (Phex: "has to enter full screen mode first").
- Again from the guide: **Replay the opening**, under the guide in the menu, only in Chill.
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
- **The cast** are portraits of dots made from each character's front view (`games/lms/cast-dots.js`,
  colours kept in the file, so the app needs no picture; Bärchen is not in it yet). The mouth's dots part
  while a line is new.
- **The camera** eases from where it is to each beat's spot (on the galaxy map in its turned frame).

Choices made while building, for Phex to confirm: the words, who says what, the speakers' colours, the
beat lengths, the staged station going away at the end (no start gift), the slow-phone cut at 30 fps, no
sound yet.

## Tests

`tests/test-lms-opening.html`: the chill link's Tap to begin card (nothing moves behind it, the tap goes full
screen and begins); every chat line has its voice and the app carries the files; offline Chill and Start (plays at once, full screen, HUD hidden, only Skip, rules hold, a tap on
the map gives no order, the staged parts not in the rules, Skip brings everything back, seen once); Replay
in Chill only, none in a battle; the chill link's every beat in order on the right map; the slow-phone cut.
