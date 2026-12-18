# Last Man Standing: the chill galaxy

Step 3 of the chill roadmap: the chill world grows from one star system into
a galaxy of 400 systems. The full plan, with everything Phex decided, is the
Claude Doc "Chill galaxy plan". This page says what is built and repeats the
rules the code follows.

Code: `games/lms/galaxy.js` (the layout, no DOM; the server will build it
too), `games/lms/galaxy-view.js` (the view), a hook in `ui.js` (`?galaxy`),
the 🌌 icon in `icons.js`. Tests: `tests/test-lms-galaxy.html`.

Each rule is marked **Phex** or **choice** (filled in while building; Phex
has not confirmed it).

## What Phex asked for

- **Phex** (2026-12-17): "think chill mode has to expand now", "yes plan the
  galaxy. lets say ... 400 systems with spiral arms?"
- **Phex**: travel is **C, lanes plus portals** ("sounds good"); **one arm per
  team**; the zone sizes "yes"; keep the galaxy as copies on phones for now.
- **Phex**: "barriers between zones. serious barriers", and they must let
  latecomers get help: "people who come later may need help from those who
  are inside already".
- **Phex**: "the core needs ancient technology structures to repair"; "the
  core itself needs to encourage battles"; a boss that is "a threat which
  will destroy everything built in the core and the closest sector"; a
  threat level "which destroys things at 10 and can be zeroed by defeating
  it". The boss is **the vault** ("the vault is the boss"), with helpers 1 to
  5 and all six guard and swarm models ("yes all").
- **Phex**: "i hope you plan some variety for systems"; no player names on
  systems ("problematic. like player names can be").

Mock-ups: [the galaxy plan](../mocks/lms/galaxy-plan.jpg),
[the titans](../mocks/lms/galaxy-titans.jpg) (Phex: the vault),
[guards and swarms](../mocks/lms/galaxy-guards-swarm.jpg) (Phex: "yes all"),
and step 1 as built: [the galaxy view](../mocks/lms/galaxy-live.jpg).

## Build order

1. **The galaxy and its view, offline** (this step, built).
2. Online: a match per awake system, jumping along lanes, discovery.
3. Zones: the barriers, rare resources, the systems' variety in play.
4. The core: ancient structures, battles, the threat level and the vault.
5. Keeping it: sealed copies on phones.
6. Progression: the week-long upgrade path to level 15.

## The layout (step 1)

| Zone | Systems | Distance from the middle (rim = 1) |
| --- | --- | --- |
| Core | 40 | 0 to 0.17 |
| Inner arms | 100 | 0.22 to 0.45 |
| Outer arms | 140 | 0.49 to 0.71 |
| Rim | 120 | 0.75 to 1 |

- **Phex**: 400 systems, four spiral arms, one arm per team. **choice**: the
  arms wind about one and a half turns (`armAngle`); outside the core each
  zone puts a quarter of its systems on each arm, scattered across it.
- **choice**: the core is the Heart in the middle (a black hole), a
  **landing** where each arm meets the core, and 35 systems of ruin field.
- **choice**: each team's **home** is the rim system nearest its own arm's
  tip (never a special one).
- **choice**: the walls between zones are drawn as rings: the **ion veil**
  (rim and outer arms, 0.73), the **Warden line** (outer and inner, 0.47),
  the **gravity rift** (inner arms and core, 0.195). What they stop comes in
  step 3.
- **Lanes** (**Phex**: lanes plus portals; **choice**: how they are laid):
  the shortest lanes that keep every system reachable, then each system's
  nearest neighbours, 2 to 5 lanes a system. Lanes cross the rift only at
  the landings, two from each. `gal.path(a, b)` gives the fewest lanes
  between two systems (home to the Heart is about 50).
- **Names** (**Phex**: no player names): made up from syllables, all
  different, from the seed.
- **Variety** (**Phex**: "some variety"; **choice**: the tables and weights
  in `galaxy.js`): a star (yellow, red dwarf, blue giant, twin suns, pulsar,
  black hole), a layout (classic, crowded, lonely giant, rubble, double
  belt, nebula, frozen, molten) and about 1 in 10 a special (pirate haven,
  monster nest, ship graveyard, wormhole, comet storm, ancient ruin), wilder
  toward the core, no pirate haven on the rim. Step 1 shows them on the
  view only: the systems themselves take them on in step 3.
- Each system has its own **seed**: it is today's star system built from
  that seed.
- **Same everywhere**: `buildGalaxy(seed)` uses its own 32-bit generator and
  only + × / and `sqrt` (and the + × `sin`/`cos` of `system.js`), so the
  server's Node and a phone build the same galaxy. It takes about 30 ms.

## The view (step 1, behind `?galaxy`)

- `games/lms.html?galaxy` (or `?galaxy=<seed>`, default 1) opens the galaxy
  over the game, your home picked and lit in your team's colour. There is
  no start screen: your home system already runs as a chill world behind it
  (Phex found the start screen covering 🌌: "i cant hit the galaxy button").
- **Jump there** plays the picked system as a chill world of your own, from
  its seed (**choice**: offline in step 1; jumping online is step 2).
- Glows are three see-through discs, never pictures drawn in: small glow
  canvases drawn with drawImage tore into big blobs every couple of seconds
  in the phone's Firefox (Phex's recording, "you see the flickering?"). It
  still flickered after that ("i did. still flickering"), so the dots are
  batched: each colour and see-through step (0.1) is one path and one fill,
  in three layers (under, bodies, on top), a few hundred fills a frame
  instead of thousands, and no garbage per frame. While the galaxy is open
  the game goes on but only its minimap is drawn, and its map is hidden. A
  resize (a phone's address bar) redraws at once: a blank frame after each
  resize also flickered. The other
  homes are ringed in their teams' colours, specials have a ring of amber
  dots.
- **The game's own HUD stays** (Phex: "we want a consistant HUD just switch
  buttons"): the galaxy takes the map's place under it. The top bar,
  minimap, the buttons on the left (🌌 with them) and the chat stay; only
  the skills switch to four galaxy buttons: home, the whole galaxy, Route
  (the lanes from home to the picked system) and Jump there (plays it).
  The fleets on the right hide while the galaxy is open (**choice**: they
  steer the system you are in). There is **no card** (Phex: "the card
  telling me my home system is utterly ugly and useless"): the picked
  system's name, star, layout, zone and lanes from home are written on the
  map under it. 🌌 or a tap on the minimap goes back to the game.
- 🛰 hides while the galaxy is open: ⌂ at the bottom takes you home (Phex: "the your mothership button is
  redundant or?").
- 🌌 **toggles and says which way** (Phex: "the galaxy button has to toggle.
  clearly recognizeable. different symbol. different color for insystem
  view and galaxy map"): in a system it shows the galaxy's spiral in lilac;
  on the galaxy map a star system (sun, orbit, planet) in amber, ringed
  amber and pressed (**choice**: the colours).
- Drag to look round, pinch or the wheel to zoom, up to 20x; names show
  when zoomed in, tap a system to pick it.
- **More detail the closer you look** (Phex: "the systems are very simple.
  we can do something nice? using a bit more dots and effects?", "getting
  more detailed when zooming in"). Far out each star has a glow, a hot spot
  and a corona of twinkling dots; by kind: twin suns turn round each
  other, a blue giant flares now and then, a pulsar sweeps two beams, a
  black hole is a dark heart in a turning disc, a red dwarf flickers.
  Closer in come the orbits, planets (with a night side, some ringed, some
  with moons), belts and nebulas, by the system's layout, and the
  specials' marks (wormhole swirl, comets with tails, pulsing nest, pirate
  ring, wrecks, ruin blocks). These looks come from each system's seed and
  only show the layout: the real worlds are built in a later step
  (**choice**). Tiny dots are drawn as squares so the phone keeps up.
- Without `?galaxy` nothing changes for players. The published
  `games/lms.html` sends players on to the released game under `/lms/`, but
  keeps `?galaxy` on main's page (`server/live-site.sh`), so
  https://phexdsa-ui.github.io/pointella/games/lms.html?galaxy is the preview
  of main's galaxy (it was sent on to the released game, which has none).

## Later steps: what the plan holds

The plan doc holds the details; in short:

- **Barriers** (step 3): the ion veil opens when a veil anchor is built at
  an arm's gate system (about a day); four **Wardens**, bosses that open the
  line for everyone who fought them and come back after 3 days; the rift
  opens at a repaired ancient gate (3 to 4 days). Walls only block the way
  in, openings count for newcomers, a closed crossing gives a Team help ask.
- **The scout ship**: fast, unarmed, not held by barriers, scans planets
  (each player once per planet in the galaxy; in the core the first scanner
  takes the find, back after each vault cycle), finds become artifact
  fragments in the laboratory. **The keel** (level 11): normal pace in the
  core for your mothership's system; the scout's keel burns energy outside it.
- **The core**: ancient structures to repair (gates, forges, beacons,
  bastions, the Heart) that boost battle and loot; ships lost there are gone
  for good. A **threat level** 0 to 10 rises over 1 to 2 weeks; at 10 the
  vault wakes, a truce starts, it breaks the core and the nearest sector,
  and beating it sets the threat to 0.
- **The vault**: a D20 whose faces open, a D12 and a D8 inside, a white core.
  It rolls itself (beam, shield, clockworks, pull); clockworks rebuild,
  build cog forges and gear walls; four anchor pylons heal it; three armour
  layers. Guards: **Lancer** (charges), **Grinder** (bites and grinds),
  **Clamp** (pins a mothership: no jump, no keel). Swarms that merge into a
  giant if left alone: **cogs** (a giant wheel), **shards** (a spiked star),
  **spindles** (a drill). Roles and timings are **choice**.
- **Whales**, the companion whale and its song language, the space opera
  layer (story, dailies, weeklies, codex, seasons, events, trading), the
  upgrade path to level 15, rooms, captains and crew: see the plan doc.
