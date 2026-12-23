# Release notes

What changes for players, in plain words, newest first. A release is a merge
from `main` to `live` ([lms-render.md](lms-render.md)) and brings Last Man
Standing: the game on the web, its server and its app. The Pointella site and
the Pointella app follow `main` by themselves, so their news is listed apart.

## 2026-12-23, PR 464

Since the release of the evening before (PR 414). Same rules, so running
matches go on. The game and the server talk in new messages: **reload the page
once**, or take the app's update.

**Last Man Standing**

- **The map in 3D.** Every ship is a real model: motherships, flagships, your
  fleets, convoys and pirates. A mothership turns towards the fleet it sent
  last. From far away, small ships stay dots (PRs 419, 425, 431).
- **Buildings in 3D.** All sixteen you can meet in Chill, with a ring in the
  colour of their team. Stations turn slowly, turrets face what they shot at
  (PRs 432, 435).
- **Monsters that live.** The kraken climbs out of a torn hole, the spider
  stands on glowing rifts, the hive queen is a hill of flesh and eggs. They
  attack with real fire, webs, beams and swarms, and turn to the fleet they
  fight (PRs 440, 450).
- **Space whales.** In Chill a whale and her calf swim round the sun, and in
  some systems an elder too. They are there to be looked at (PR 440).
- **Pick your ships.** Each team colour has three fleets to choose from, in the
  setup under "Your ships" and in the Hangar, also during a game. It changes
  the look only, and online the others see your choice (PR 461).

  | Team | Usual | Also |
  | --- | --- | --- |
  | Mint | Gravity | Orb, Reef |
  | Rose | Terran | Aexes, Thorn |
  | Amber | Dice | Regal, Relic |
  | Lilac | Alien | Dusk, Reef |

- **Your commander.** The shirt under your frame opens the Hangar: pick one of
  the ten characters, dress them and choose their colours. "In my frame" makes
  them your picture, and the others see them, too (PRs 433, 438, 445).
- **Gear to earn**, in the online galaxy. Pieces fall out of treasures or cost
  10 dust. Each character also has a piece of their own: win a monster fight
  with them as your commander. The Wing banner is yours while you are in a Wing
  (PR 445).
- **Nova and Ivan have new models.** Ivan put down his cross and his gun and has
  his hands free (PRs 459, 462).
- **Clearer icons on the map** for gems, orbs and what a flagship does
  (PR 434).
- **The app uses the whole screen**, also beside the camera hole, and no button
  lies under it (PR 412). With the keyboard open the chat keeps its text field
  and the newest line in view (PR 420).
- **Updates without an install.** This update still installs as usual. After it,
  an update that changes only pages and scripts is a small download, about
  1.6 MB, and the pages load again by themselves (PR 415).

The new models are downloaded once, when they are first needed: about 30 MB for
the map, and 2 to 3 MB for each of the seven newer fleets someone flies. Until
they are there you see dots.

**On the site** (it follows `main`, no release needed)

- Ships: seven new fleets of nine ships each: Thorn (black and grown), Dusk
  (dark steel, violet light), Orb (grey spheres), Aexes (red war paint), Relic
  (old bronze), Reef (sea creatures) and Regal (white and gold)
  (PRs 439, 442, 448, 449, 453).
- Ships: a **Full 4K** key shows most of them in full quality, and two fingers
  zoom (PRs 451, 455, 456).
- Monsters and whales have a page of their own (PR 440), and the buildings page
  has twelve more (PR 435).
- Characters: 90 more moves, from waves to dances, behind the Moves key
  (PR 460). A character you tap says a line (PR 416), and everyone can dress up,
  with 22 pieces to choose from (PR 433).
- When someone speaks, the words wait for the voice and start once (PR 418).

**The Pointella app** gets small updates without an install, too (PR 415).

## 2026-12-22, PR 414

Since the release that morning (PR 390). Same rules, same messages: running
matches go on and nobody has to reload.

**Last Man Standing**

- **Music.** A cosy loop in Chill, a heavy one while your fleet fights a
  monster there, a tense one in Rift Breach. Battle has none yet. It starts
  with your first touch and gets quieter when someone talks. The note beside
  Start, or beside Back to the game, switches it off (PR 391).
- **Better faces in the Chill opening.** Nova's eyes close properly and her
  smile is smaller (PR 396). While someone talks, the words lead the mouth and
  the mood stays in the brows, eyes and head (PR 400). Fear looks softer on
  everyone (PRs 400, 403).
- **A smoother Chill opening.** The characters and ships are made ready while it
  loads, so it no longer stops at someone's first line or a ship's first
  flight, and it changes places through a short moment of dark (PR 411).
- **Your buildings fill the screen.** The Buildings page lies over the whole
  game, with its title and a ✕; on a phone held sideways its list was a narrow
  strip before (PR 408).
- **All fleets with a double tap.** Double tap a fleet you have already selected
  to select them all, and again to go back to that one (PR 409).
- **The right letters on the web.** The web page shows the game's own fonts
  again. This one needed no release: it is there already (PR 401).
- **A small app that downloads the big things once.** The app is about 1.6 MB,
  from 43. The opening's characters, ships and the music (about 51 MB) come the
  first time they are needed and stay on the phone; an update brings only what
  changed. Before that first download, offline, the opening shows its
  characters in dots and a match has no music. The web page keeps them in the
  browser, too (PR 405).

**On the site** (it follows `main`, no release needed)

- Ships: ten more flagships in alien and dice looks and five Terran ones, a
  hauler, a mining ship and a pirate raider, and a fourth faction, Gravity:
  the first three ships with a mothership, a dart and five flagships of their
  own (PRs 392, 395, 398, 404).
- Buildings: a new page with a station, a turret, a warp portal, a drill and a
  wrecked ship (PR 394).
- Characters: Spike, Nova and Bärchen can wear a visor, a jetpack or a guitar
  amp, in six colour schemes (PR 393).
- Face tool: drag a character's eyes, lips and chin into place, and set how
  strong each mood is (PR 396).
- The staged fight has punk rock under it (PR 391).
- Dice table: after Save in the workshop the ring comes back, however long the
  throw takes (PR 399).

**The Pointella app** is much smaller: 44 MB, from 359. It downloads the voice
filter for Listen (26 MB), the face tracking for Me (19 MB) and the library's
songs once, when you first use them (PRs 402, 405).

## 2026-12-22, PR 390 (that morning)

- **Your frame's buttons work in the app**: photo, picture and share. The Mercs
  page has a key that takes you to the dock, and full-screen pages show their
  titles (PR 382).
- **New voices** for every line of the cast, with matching mouths (PRs 388, 389).
- On the site: Delinda Sheridan joins the cast (PR 383), the characters share
  their moves, and two of them fight (PR 387), a tidier start page (PRs 381, 384).

Earlier releases have no notes here; the start page's news has them by day.
