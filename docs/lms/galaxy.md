# Last Man Standing: the chill galaxy

Step 3 of the chill roadmap: the chill world grows from one star system into
a galaxy of 440 systems (400 until the wilds). The full plan, with everything Phex decided, is the
Claude Doc "Chill galaxy plan". This page says what is built and repeats the
rules the code follows.

Code: `games/lms/galaxy.js` (the layout, no DOM; the server builds it too),
`games/lms/galaxy-view.js` (the view), a hook in `ui.js` (`?galaxy`), the 🌌
icon in `icons.js`; online (step 2): `games/lms/travel.js` (jump, carry,
system records), `server/lms/galaxy.js` (what the galaxy remembers), hooks in
`server/lms/match.js` and `games/lms/net.js`. Tests:
`tests/test-lms-galaxy.html`, `tests/test-lms-galaxy-3d.html`, `tests/test-lms-galaxy-online.html`,
`server/test/galaxy.test.js`.

Each rule is marked **Phex** or **choice** (filled in while building; Phex
has not confirmed it).

Shaping it by hand (systems, regions, lanes, names, stories): the [Galaxy designer](../galaxy-designer.md). It makes a file; the game does not read it yet.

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

1. **The galaxy and its view, offline** (built).
2. **Online**: a match per awake system, jumping, the galaxy on phones,
   discovery (built, below).
3. Zones: their dangers and rare resources (3a, built, below); the barriers
   (3b); the systems' star kinds and layouts in play.
4. The core: ancient structures, battles, the threat level and the vault.
5. Keeping it: sealed copies on phones.
6. Progression: the week-long upgrade path to level 15.

Steps 1 to 3b went out to players with the release of 2026-12-19 (the release pull
request from `main` to `live`, PR 247). `?galaxy` on the published page still plays on
main's dev server. Next: step 4, the core.

## The layout: four islands and a battle ring

**Phex** (2026-12-19, on a picture of four team galaxies round a middle): "my
problem is, it doesnt make sense when the teams cant fight. bit more
seperation and later on clear battle zones inbetween like our online battle
map". Phex picked **"B: Four islands, a battle ring"** on a card and gave the
mock a 👍 ([mock](https://claude.ai/artifact/1pLQMCYNEtd5Z2HD1mqMpV)). This
replaces the four spiral arms of step 1 (`LAYOUT` 2 in `galaxy.js`; a sealed
copy of the arms is not taken). The zones keep their ids, so the rules of
steps 3 and 4 still hold:

| Zone id | Name | Systems | Where |
| --- | --- | --- | --- |
| `rim` | Home side | 120 (30 an island) | the half of each island away from the middle; safe, no pirates |
| `outer` | Gate side | 140 (35 an island) | the half of each island towards the middle |
| `inner` | Battle zone | 100 (25 a zone) | four zones, each between two neighbouring islands |
| `wild` | Wilds | 40 (10 a team) | each team's own danger zone on its direct way in, between its island's tip and its door |
| `core` | Core | 40 | the middle: the Heart, eight landings (4 doors, 4 from the battle zones), the ruin field |

- **Islands** (**choice**: their sizes and places): one per team, centred on
  the diagonals at 0.66 from the middle, 0.26 across. Every island is **the
  same island, only turned** (places, stars, layouts, specials, lanes), so
  every team is as far from everything: home to the Heart is 16 lanes
  through a battle zone, 18 through its own wilds, to a battle zone 10
  (galaxy 1). Each team's **home** is at its
  island's far end.
- **Per team** (Phex asked "how many systems per team?"): own island 65 (30
  home side, 35 gate side), its own wilds 10, its two battle zones 50 (25
  each, each shared with that neighbour), the core 40 (shared by all four).
  440 in all (**Phex** picked "Added, 440 in all" for the wilds).
- **The wilds** (**Phex**: "a small endangered but non battle zone between
  island and center so people can get the same as in the battle zones. but
  less rewarding"; `LAYOUT` 4): 10 systems a team on its direct way in, past
  the Warden at the tip and before the door. Only its own team gets in (the
  border, like the island). Monsters and pirates as in a battle zone, but 1
  crystal instead of 2 and no prize systems (**choice**). The vault breaks
  them too (below). A quick way through: each end has a lane to the system
  nearest the middle (**choice**): the tip to the door is 4 lanes.
- **The Aeries** (`LAYOUT` 5, [wings.md](wings.md) "the Aerie", built with
  Mercs: **Phex** picked "Mercs bring the Aerie"): one a team, one lane
  "south" of its home (beyond it, away from the middle, outside the island;
  **choice**: 0.065 past home), named "The Aerie", a blue giant. Ids 440 to
  443, so the 440 before keep their ids, names and seeds; 444 in all.
  Known to its team from the start (with the home). Calm (**choice**): no
  monsters, no pirates, no rare deposits. Another team's Aerie is behind
  its border like the rest of its island. In your own Aerie the rules set
  `g.dock` to your team: mercs are rented there ([mercs.md](mercs.md)).
- **The Wing hall places** (`LAYOUT` 6, [wings.md](wings.md) step 3a, from
  **Phex**'s sketch: "red the top 3. rest behind ... south of blue will be
  a dynamic one"): 15 places a team (`gal.halls[team]`, `s.hall` = 1 to 15)
  and an own-hall system a team (`gal.owns[team]`, `s.own`, one lane to the
  Aerie): 508 systems, ids 444 on, so the 444 before keep theirs. Calm, found
  from the start, yellow suns with one big planet (**choice**).
- **The four fairs** (`LAYOUT` 7, [fairs.md](fairs.md)): eight systems each
  behind the battle zones, 540 systems, ids 508 on. Only the free ferry goes there.
- **What the vault breaks** at threat 10 (**Phex**, card: "Core + all 4
  battle zones", plus the wilds): everything built in the core, the four
  battle zones and the four wilds, 180 systems. The islands are never
  touched. Not built yet (step 4c).
- **Natural scattering** (**Phex**: "the circles look dumb. a bit of a
  natural scattering", `LAYOUT` 3): islands, battle zones and the core are
  scattered in lumpy outlines (`gal.shapes`, `shapeAt`; a few waves round
  the centre, **choice**), thicker in the middle and thinning out at the
  edge (distance x rand^0.625, **choice**). A battle zone is drawn out along
  the line between its two islands. The map draws each border along its
  outline, no circles. Every island keeps the same outline (fair).
- **The direct way in** (**Phex**: "also a direct entry to the center would
  be nice"): each island has a **third gate at its tip**, towards the middle,
  with a lane into **its wilds** and on to **its own door**, a landing in the core. It is a
  Warden gate, and the door a rift landing with an ancient gate and a
  bastion like the others: the way still crosses the Warden line and the
  rift. The core is built as **one quarter turned four times** (a door, a
  battle zone's landing, 7 ruin systems) so every door and landing is as
  far from the Heart; three more ruin systems sit on lanes between two
  systems equally far from the Heart, so no way gets shorter (**choice**).
- **The walls on an island**: the **ion veil** runs across its middle
  (home side to gate side); its **two gates** (gate side, one towards each
  neighbouring battle zone) are where the **Warden line** is crossed.
- **Battle zones**: four, at 0.56 from the middle between the islands, the
  same zone four times. Each joins the two islands beside it (one lane from
  each island's gate) and has a **landing** in the core over the **gravity
  rift**. Each has **two prize systems** (amber dots going round; **choice**:
  two, and what holding one gives comes with the battles). They play as the
  old inner arms (pirates 2x, monsters 1.5x, crystal).
- **Safe islands** (Phex's pick, the mock: "No enemy can jump onto your
  island"): no jump into another team's island, ever, once the exploration
  phase ends (`border()` in `walls.js`; the jump is refused with "That is
  another team's island: meet them in a battle zone"). Leaving is free.
  While exploring only the Warden line stops anyone.
- **Looks** (**choice**, from the mock): each island's dust in its team's
  colour and its own way (Mint dust lanes, Rose nebula clumps, Amber a bar,
  Lilac oval fields), its border dots along its outline in the team's colour, the veil across it, the Warden line as rings round its three gates, the rift dots along the core's outline.
- **The map turns** so **your team's island is at the bottom** (**Phex**:
  "can the galaxy be turned so your team is always in focus"). Upright with
  the side board open, the map's middle moves up so your island stays in
  sight above the board.
- **Battles** (step 4b, `games/lms/war.js`; **Phex** picked "4b: battles in
  the battle zones" after seeing these numbers):
  - **Where**: people fight each other in the 4 battle zones and the core
    (140 systems), with battle mode's fleet fights; the islands and the
    wilds stay without fights between people.
  - **Lost ships** (**Phex**, card: "Back home after 10 minutes"): ships
    lost to another team in a battle zone come back to the reserve 10
    minutes later, wherever their person is by then (a jump takes the time
    left along); in the core they are gone for good (**Phex** earlier).
  - **A beaten mothership** (by another team, in a battle zone or the
    core) goes home to its island, whole again, with its bank and the ships
    on their way home ("Your mothership was beaten: back home to your
    island").
  - **Prize systems** (2 a battle zone, 8 in all): a team alone there (its
    motherships, no other team's) for **3 minutes** takes it; it stays
    theirs until another team does the same; while two teams are there the
    clock stops. Each prize held gives the team **+10% mining** in every
    system (`g.mineBoost`, set by the server's logged `prizes` command for
    every copy at once). Each team borders 2 battle zones: up to 4 prizes,
    +40% (**choice**).
  - **War score** per team: **+1 an hour** for each prize held, **+5** for
    each enemy mothership beaten in a battle zone, **×2 in the core**
    (**choice**). On the galaxy board for every team, prizes ringed in
    their holder's colour; kept in the galaxy copies. It resets when the
    vault wakes (step 4c, not built).
  - Not built: scheduled clashes, what a battle zone's landing adds.

- **Lanes** (**Phex**: lanes plus portals; **choice**: how they are laid):
  the shortest lanes that keep every system reachable, then each system's
  nearest neighbours, 2 to 5 lanes a system. Lanes cross the rift only at
  the landings, two from each. `gal.path(a, b)` gives the fewest lanes
  between two systems. Since the islands: inside an island and a battle zone
  as before, an island's two gates to its battle zones, each battle zone two
  lanes to its landing; no lane between two islands.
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

## In 3D

Phex, 2026-12-30, on [your system in 3D](system-3d.md): "i think the same should be done with the map. but maybe just add it to the existing view toggle
button". So **3D** is the fourth step of the **Grid** key ([picture](../mocks/galaxy/galaxy-3d.jpg)). As there, "the map stays 2D from usability. 3D is for viewing it".

- **The picture** is the [Galaxy designer's](../galaxy-designer.md) own, in the look you picked (above) with the things in the void (`games/galaxy-designer/scene.js`,
  `deep.js`): from afar stars and lanes, close by every system with its star and planets. `games/lms/galaxy-3d.js` puts it on the map, loaded with
  three.js the first time someone looks. A ring of dots shows where you are, mint ones where people are. Your island is at the bottom, as on the flat map.
- **It only looks**: a tap goes closer, first into the region, then to a system; nothing is picked, no card opens, Route and Jump rest. One finger moves,
  two turn, tilt and zoom. Galaxy shows all of it, Home flies to your home.
- **What you have not discovered** is not there, nor is another team's own hall; lanes only run between two systems you know.
- **It opens like a fight's View** ([battles.md](battles.md), "The freeze on View"): the flat map's pictures go first, its own shows after the third frame,
  and the app is told each step. A phone that cannot is back on the flat map with a line that says so.
- **Choices**: it starts over the spot the flat map showed and leans back; leaving it, the flat map looks at the same place; the galaxy map opens flat
  again next time; a system picked from elsewhere (the search, a mail) shows flat, with its card.
- Tests: `tests/test-lms-galaxy-3d.html`. Not tried on a phone yet.

## Neon and Realistic

Phex, 2026-12-30, on a picture of the map: "that arent the suns we had as last state or?", then "neon and realistic. make a setup switch". So the
map has the [Galaxy designer's](../galaxy-designer.md) two looks ([picture](../mocks/galaxy/neon-realistic.jpg)):

- **Neon**: black glass worlds with dots and lines of light, light running along the planets' ways and the lanes, a sky built of dots.
- **Realistic**: burning suns with their light, planets with day and night, air, clouds and rings, thin ways, nebulae behind it all.

**The switch** is in your window's Settings, "Galaxy map" ([hud.md](hud.md#your-own-window)); the map changes at once and the device keeps it
(`lms.gallook`). It starts with Neon (**choice**, it fits the dot suns inside the systems). The system's card and the map in 3D have the same look.

- Only looks: sectors, borders, marks, names, taps and what is hidden are the same in both. A system you have not discovered is not drawn.
- A planet has the surface it has inside its system: the same kind, colour and seed (`system-looks.js`).
- From afar a star is a point of light; from a few pixels on it is a ball. In "Stars" the points are smaller from afar, or an island would be one light (**choices**).
- `GALAXY_LOOKS` and `drawReal` in `galaxy-view.js` say what is where; `world-gl.js` draws it on the map's GPU canvas (`{ dots: false }`, its uniform `uNeon`),
  with the same budget of pixels as on the system's map ([performance.md](performance.md)); the sky is `sky-gl.js`.
- The card's small picture is drawn on the map's own graphics canvas before the frame and fetched some frames later (`aside` in `gl-dots.js`), some 15 times a second:
  no second canvas with its own shaders, and the phone never waits for it.
- Until the shaders are made, and where there is no GPU (`?gl=0`), the map shows its older dots.
- Test: `tests/test-lms-galaxy-looks.html`. Not tried on a phone yet.

## The tactical map

Phex, 2026-12-28, on the Galaxy designer's [tactical map](../galaxy-designer.md): "and in game this is the default galaxy map but the grid also can be
switched off". So the galaxy map is that map: each of the 17 regions a sector with a border of light in its team's colour (a battle zone goes from one
team's to the other's), its letter, how many systems it has, a dot for each special place you know, and a fine border round every system.

- **Grid** beside the galaxy's other buttons takes away one thing a tap: sectors and every system's border ("Grid", as it starts), sectors only
  ("Sectors"), the stars alone as the map was before ("Stars"), then the galaxy in 3D ("3D", below), and round again. The device keeps the flat ones
  (`lms.galgrid`). A step for the sectors alone is a **choice**.
- **Every tap goes one step closer** (Phex, 2026-12-29: "it does select planets instead of zooming in the zone", then "touches should zoom in and not
  select"): from afar into the region, in there into its sector, then to the system, and only there its card opens (**choice**: the card with the last step,
  or there would be no way to Route and Jump). Near enough already, by pinch or wheel, the steps before are left out.
  **Nothing is selected while the map is not deeper than a whole region** (Phex: "if the zoom is not deeper than the zone zone dont select systems please.
  think i mentioned selection often enough"): not by a tap, not when the map opens, and a selected system is let go on the way out (`tooFar` in
  `galaxy-view.js`). In a sector its neighbours are still in view: a tap on one of
  them goes there first and selects nothing (Phex: "when i am zoomed it once to an island sector it does select planets instead of zooming in
  sections"), also after zooming in with two fingers. Only so close that a few systems fill the screen does a tap on any of them open it (**choice**). A tap on a
  system's ground is a tap on the system; a tap beside the map closes the card. The same with "Stars". The region is cut into its own sectors, A to G on an island, and the
  rest steps back. Zooming in does the same. **Galaxy** goes back out. Every one of the 13 zones shows its sectors' letters
  while you see it whole, also the small ones between the islands (Phex: "there are just some islands without a sector. which feels odd"). There is no small map: Phex took the minimap off the galaxy map (**choice**).
- **The system card upright** (Phex, with a picture: "in upright the system frame is messed up"): the system's picture with the little galaxy in its corner,
  the name, number and kind beside it, the numbers over the whole width under both, only as tall as it has to be. With a lot to say the picture gets smaller,
  and on the smallest phones the card scrolls (**choices**).
- Online the number says how many of them you know: "12/80" (**choice**). A prize's dot has its holder's colour.
- All that was there stays: walls, lanes, people, "You", the side board. The islands' own border dots and dust are drawn in "Stars" only; the rift
  runs along the core's sector. In the sectors a star is a small light, as in the designer, and grows to its
  size as you come close, so every system's border can be seen (Phex, 2026-12-29: "somewhere the map adjustment from the galaxy designer got lost"). From near no name lies on another one: come closer for the rest (**choices**).
- **Between the buttons** (Phex, with two pictures of the phone: "i think ingame this needs a bit of a tuning"): the whole galaxy lies in the largest
  free room of the screen (`games/lms/galaxy-room.js`): under no counter, button, text or card, and it moves over softly when a card opens. Upright the card
  stands over the places, only as tall as it has to be. A name that is too long gets smaller (it lost its last
  letter; choice). The map's keys stand at the lower left, the places and System at the bottom right ([hud.md](hud.md#every-side-has-its-job)). The version, how many systems you know and the
  connection are short lines at the bottom left. `tests/test-lms-hud.html` holds it at eleven sizes.
- **Calm from afar** (**choices**): a region where you know nothing shows its letter without "0/80"; the veils, the gates' rings, empty hall places and the picked system's
  name (it is on the card) are drawn from near only.
- It changes nothing in the rules or on the server. `games/lms/galaxy-tactical.js` draws it, as lines and fills made once (no pictures, no blur, see below);
  a frame takes no longer than the dust did. `galaxy-sectors.js` says what belongs where, for the designer too.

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
  the game goes on but none of it is drawn, and its map is hidden. A
  resize (a phone's address bar) redraws at once: a blank frame after each
  resize also flickered.
- **Drawn on the GPU** (2026-12-29). It flickered once more, now with the sectors: Phex, with a recording: "something flickers.
  after switching to another app and back its fine". Its stills show grounds, borders and glows in a wrong place, or missing, for a
  single frame: the phone's browser mixes up the shapes of its own 2D drawing. So the map's dots go through `gl-dots.js` like the
  system's map, and its sectors through `games/lms/galaxy-gl.js` (every shape made once, kept on the GPU), on a canvas under the 2D
  one, which keeps only the texts. The look is the same. When the phone takes the GPU away (another app in front) the map makes a new
  canvas; only when that fails five times within seconds it draws in 2D as before; so does `?gl=0`. The card's little galaxy is drawn without the GPU.
  On Phex's phone: "no flicker"
  (2026-12-29). Tests: `tests/test-lms-galaxy-gl.html`.
- The other
  homes are ringed in their teams' colours, specials have a ring of amber
  dots.
- **The game's own HUD stays** (Phex: "we want a consistant HUD just switch
  buttons"): the galaxy takes the map's place under it. The top bar,
  the buttons on the left (🌌 with them) and the chat stay; only
  the skills switch to four galaxy buttons: home, the whole galaxy, Route
  (the lanes from home to the picked system) and Jump there (plays it).
  The fleets on the right hide while the galaxy is open (**choice**: they
  steer the system you are in). There is **no card** (Phex: "the card
  telling me my home system is utterly ugly and useless"). Later Phex
  (2026-12-19): "put details on a side board with a system preview": only
  the picked system's name stays on the map; the rest is on a side board.
- **The side board follows the built page's sideboard** (Phex: "that one
  should also follow the sideboard logic we just make for structures.
  first of all the minimap makes no sense in the galaxy view. second its
  lots of text and no serious info with visuals"; [built.md](built.md)):
  - The **minimap hides** while the galaxy is open; the board takes its
    corner. The version line stands at the bottom left ("Between the buttons" above).
  - On top a **preview** of the system across the board, drawn with the
    map's own dots. Beside the name a **little galaxy** (the four zones'
    rings, the system's ring lit, the system in its star's colour, you in
    mint) instead of words on where it lies. Under the name **one short
    line**: star, zone, special, landing.
  - Then **pictures and numbers** (dot icons, words only in each one's
    title): lanes from home (or ⌂ / you when it is here), people there,
    monsters (`×2 +25%`: as tough, how many more), pirates (`×2 +1`: how
    often, how many more a raid; on the rim the pirate crossed out), the
    deposits the zone adds as coloured resource icons (`+2`). A row for a
    gate: the wall's picture and name, and what opens it (the veil
    anchor, the Warden, the ancient gate) or an arrow when it is open for
    your team. A row for ruins: each ancient structure with how many, and
    the crystal and antimatter all their repairs cost.
  - **On its side** at the right, from the top (under the counters where
    they reach over) to the skills, 300 px wide. **Upright it stands in the
    bottom half**, right over the chat, across the screen: the preview on the left, the rest beside
    it (the built page's rule).
  - New dot icons for it, under their keys from [../icons.md](../icons.md):
    `monster`, `pirates`, `gate` (**choice**: drawn in one colour for now,
    until the icon list's drawings come in). It is part of the galaxy view, not the HUD. 🌌 goes back to
    the game.
- The Compass stays while the galaxy is open ([hud.md](hud.md#the-compass)): System and, where your ship's key was, ⌂ Home, which is Inside while your home system is in focus. There is
  one key for home, not two (Phex: "the your mothership button is redundant or?").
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

## Inside a system: the same as on the map

Phex (2026-12-19): "map and system content should match. aka generate some
matching inners". `games/lms/system-plan.js` (`planOf(s)`) makes one plan
per system from its seed, star and layout; the galaxy map draws it
(`galaxy-view.js`) and the world is built from it (`buildSystem(R, rand,
plan, name)` in `system.js`). Rules 17.

- **The star** by kind (`STAR_KIND`, sizes **choice**): yellow sun, red
  dwarf (smaller, rose), blue giant (bigger, sky), twin suns (two round each
  other), pulsar (small, two turning beams), black hole (a dark heart with a
  turning disc; the Heart's). The minimap's sun takes its colour.
- **Planets** in the plan's order, colour, orbit, rings and moons, named
  after the system ("Terlo I", "Terlo II"…). Sizes and laps from the plan
  (**choice**: lap grows with the orbit, some turn the other way).
- **Belts**: every system has a main belt (the world's two turning bands
  with gaps; **choice**: where the layout had none, the plan now adds a thin
  one, so the map shows it too); a double belt or rubble adds rings of loose
  rocks where the map draws them.
- **Every planet has a way of its own** (**Phex**, 2026-12-28: "yes fix systems", after 416 of the 508 had planets flying through each
  other or a belt). `makeRoom` in `system-plan.js` puts them into the free rings between the star's corona, the belts and the edge's
  rocks, as near to where they were as fits (**choices**: number, order and moons stay, moons and rings keep clear where there is
  room, and in 1 system of 20, mostly crowded ones, the planets get up to 40% smaller). Belts, rocks and lairs stay as they were. Rules 36.
- **A nebula** (and the Heart) draws its cloud over the system.
- **Monsters' homes** on what the system has (**choice**): the kraken on
  the biggest planet's first moon (else on the planet), the wyrm at the
  outermost other planet, a cache by the innermost, fortify and mod items on
  the moons left, the belt's hives as before. Crystal goes on planets with
  no lair first. A system with no planets (the Heart) has its crystal by the
  star; one with no moons or ringed planet has no ice or gas there.
- With no galaxy (plain chill offline) the world is the old one: Cinder,
  Verdant, Big Peri, Frostling.

## Online (step 2)

- **Phex**: one lockstep match per awake system, which sleeps after it
  empties and keeps a record of its changes; a logged `jump` command; travel
  C (lanes, crystal portals later); the galaxy kept as copies on phones.
- **Phex** (2026-12-18): "for now the server is in "exploration phase".
  meaning players can teleport anywhere as they like for free". So the
  server starts with **explore on**: a jump goes to any system you know and costs
  nothing (since 2027-01-02 the unknown ones have to be discovered, below). With `EXPLORE=0` (server env) jumps go one lane only and cost
  energy: 20 plus 600 per galaxy unit of the lane, 33 to 134 (**choice**).
  Every start message says which, so the page and the server agree.
- **How you get in**: the page with `?galaxy` and a server joins the galaxy
  at once (`{ t: 'galaxy' }`). With no server (`?test`) it stays offline as
  in step 1.
- **The galaxy is chill mode** (Phex, card 2026-12-19: "Galaxy on for
  chill"): Play on the start screen's Chill tab
  ([start-screen.md](start-screen.md)) and the `?chill` link (👤's share link)
  go there, in the app too. Offline it is a galaxy of your own. The faction
  picked on the start screen says which island is yours. The released game and the app play the
  galaxy on the live server; main's preview page (the site outside `/lms/`)
  on the dev server, with main's code (`galaxyServer`, **choice**). The
  server's old one-world chill match is still there but nothing leads to it.
- **Where you land**: the system you were last in, else your island's home. A
  newcomer joins the team with the fewest people in the galaxy (**choice**)
  and keeps it in every system (one arm per team, **Phex**; since the islands layout: one island per team).
- **A system is a chill match** (`match.js`, `sys` its id): the star system
  from its seed, no bots, seats come and go, the same 10-a-team map as the
  chill world. The chill world itself stays as it was.
- **Jump** (`g.jump(pid, system)`, `travel.js`): a rules command, logged
  like the others, so every phone sees you leave. Your mothership and fleets
  go whole (fleets out are called home), your own bank and treasures come
  along (the seat in the next system takes them: `g.seat(pid, name, carry)`),
  no timer, nothing charges (**choice**). The server moves your seat to that
  system's match and wakes it if it slept. 🌌, pick a system, **Jump there**.
- **Sleep**: a system with nobody in it for 60 s (`EMPTY_S`) sleeps. Its
  **record** holds only what changed from its seed: the clock, structures
  and convoys, team banks, how full each deposit is (about half a KB).
  Monsters, pirates and items come fresh from the seed when it wakes, the
  first raid at least 90 s later (**choice**). The clock stops while it
  sleeps (**choice**). People who left keep their own bank in the galaxy's
  list of people, for when they come back.
- **Awake at once**: at most 24 systems (`MAX_AWAKE`, **choice**: each runs
  its whole world every tick); a jump into a 25th is refused ("The galaxy is
  busy"), and you stay where you are.
- **The galaxy view online**: turned so your island is at the bottom (your home ringed), "You"
  at the system you are in, lanes counted from there, and a **mint ring of
  dots with a number** round every system with people in it (**choice**:
  mint). Jump there is off for the system you are in.
- **Kept on phones** (**Phex**: "keep the galaxy as copies on phones"):
  every 20 s two phones get a sealed copy of the whole galaxy (records,
  awake systems as they are now, where everybody is and their banks), all
  phones get one when the server is told to stop. The phone keeps it in
  localStorage (`lms.galaxy.<host>`). A phone that holds a newer copy than
  its server knows (a server that restarted knows nothing) is asked for it;
  newer records win, awake systems keep their own. A phone cannot read or
  change it (sealed with `SEAL_KEY`, as the match copies). Awake systems
  also go on through the match takeover of `lms-render.md`.
- **While the server does not answer** (Phex, on a pill "Can't reach the
  server, trying again" coming back every 2 s: "that needs a better
  solution"): no pill. A dotted amber ring turns round 🌌, and the galaxy map
  says "Offline · waking the galaxy server · 0:23" on a night pill (after two
  minutes: "does not answer, still trying"). Retries back off: 2, 4, 8, then
  every 15 s (a free server takes about a minute to wake). You play your
  home offline meanwhile and go online by yourself when it answers
  (**choice**: what you did offline stays offline). Battles and the Online
  tab keep their messages.
- **Your map is your own** (Phex, 2027-01-02: "scanning should be personal. I actually wouldnt even show systems which are not discovered
  personally. and latet on discover will become to relic hunt"). Before that a system found by one was found for the whole team. Online:
  - **What you know from the start** (**choice**): your home, your Aerie, your team's Wing hall places and own-hall system (the teleporter and
    the jump to a hall reach them) and the four fairs (the ferry goes there). Nothing else is on the map: no star, no lane, no grey dot,
    in every look and in 3D.
  - **Ways into the dark**: from each system you know, every lane that leads on is drawn half way, fading, with a small ring at its end. A tap
    on the ring picks it: "Unknown system", no name, no zone, and what it costs (**choice**: the looks and the words).
  - **Discovering** the next system is the jump there. It takes **4 exploration points** ([profile.md](profile.md)), also while exploring; a
    system you know is free to jump to, from anywhere. Only along a lane from a system you know: no jump into the void, and none to a friend
    or an event in a system you do not know (Phex: "3b - no" to free flights there).
  - The start's first jump, with the ship just repaired, takes no points (**choice**).
  - The 🏗 page shows a teammate's system you do not know by its number, never its name; so do places in chats and mails.
  - The server keeps it for each person (`gx.people`: `known`, a list of systems beside the ones from the start), in the galaxy's copies too.
    A page cannot say what it knows: the server looks it up. Offline everything shows. Old copies' team lists are not taken over.
- Server env: `GALAXY_SEED` (default 1, 0: no galaxy), `EXPLORE=0`.
- Messages: VERSION 11.11, RULES_VERSION 11 (discovery: 12.12). New: `galaxy`, `jump` (a cmd),
  `where` (people per system), `galcopy`, `want` with `galaxy`, `found`
  (a new system of yours, to you alone), `lit` (a beacon, to everyone), and `found`, `opened`, `lit` in a galaxy start (yours). Since rules 51, messages .50, a jump carries
  `{ fresh, lit }`, set by the server: it takes the points.

## Zones in play (step 3a)

Code: `games/lms/zones.js` (`playOf(system)`, `dangerOf`), hooks in `rules.js`
(monsters), `pirates.js` (raids), `economy.js` (deposits). Tests:
`tests/test-lms-zones.html`. RULES_VERSION 14.

- **Phex's plan**: rim safe, no pirates; outer arms as today's chill world;
  inner arms pirates 2x, monsters 1.5x, crystal; core antimatter (battles
  there are step 4). The numbers below are **choice**.

| Zone | Monsters | Pirate raids | Rare deposits |
| --- | --- | --- | --- |
| Rim | as chill | none | none |
| Gate side (outer) | as chill | as chill | none |
| Battle zone (inner) | 1.5x tough and hard-hitting | 2x as often | 2 crystal |
| Core | 2x, and a quarter more of them | 2x, one pirate more each | 2 crystal, 2 antimatter |

- **Specials** (**choice**): pirate haven: raids twice as often again, one
  pirate more; monster nest: half as many monsters again; ship graveyard:
  three more ore deposits (salvage) in the outer reaches; comet storm: two
  more ice deposits and one of energy on the comet; ancient ruin: a crystal
  cache, even out on the rim; wormhole: nothing yet (a free way out comes
  with the portals).
- **Crystal** (mint) rides the planets, **antimatter** (rose) sits close to
  the sun inside its corona. They are mined like the rest (a tenth to the
  team), fill again slowly (crystal 120, 0.3 a second; antimatter 60, 0.15),
  and come along on a jump. They pay for the core's ancient repairs (step 4a).
  Their counters at the top show once you hold some (`gauges.js`).
- The galaxy map says what a picked system holds, in amber under its lanes
  line: "safe: no pirates", "monsters 1.5x · pirates 2x · crystal".
- Offline (`?galaxy` with no server), your home and Jump there also play the
  system's zone.
- The systems' star kind and layout don't change the world yet (**choice**:
  later).

## The walls (step 3b)

`games/lms/walls.js`, the server's `server/lms/galaxy.js` (`gx.opened`,
`gx.shut`) and `match.js` (`openings`). Phex: "barriers between zones.
serious barriers", and latecomers must get in: "people who come later may
need help from those who are inside already".

- Three walls, outermost first: the **ion veil** (rim to gate side), the
  **Warden line** (outer to inner) and the **gravity rift** (inner to core).
  A wall stops only the way **in**; out is always free. The veil and the
  rift open **per team**, and once open they stay open for every teammate, newcomers too. The Warden line opens **per person** (below).
- Phex (card, 2026-12-19): **"Walls off while exploring"**. While the server
  is in the exploration phase (`EXPLORE`, on for now) only the Warden line stops you;
  the walls show on the map and their openings can already be made. With
  `EXPLORE=0` a jump through a wall your team hasn't opened is refused with
  "The ion veil is shut for your team: build a veil anchor in a gate system
  on the rim".
- **Gate systems** (`gateOf`): a rim system with a lane to the gate side is
  a veil gate, an outer system with a lane to a battle zone a Warden gate,
  the eight landings are the rift's. With the islands every island has
  its veil gates (5 in galaxy 1) and 3 Warden gates (its two gates toward the
  battle zones and its tip, the direct way in), the same on all four; every home reaches a veil gate along
  the rim.
- **The veil anchor**: a new structure, only in a veil gate, one per team
  and system; 300 ore, 120 ice, 60 gas, 200 energy (**choice**), hp 800,
  brought by a convoy like the rest. Built, it opens the ion veil for its
  team. On the build ring it shows only in a veil gate (sky disc, ⚑ icon).
- **The Warden**: each Warden gate has one, a watcher six times as tough as
  the zone's (**choice**: the plan's guardian boss, no model of its own yet).
  Phex, 2027-01-02: "a player also must not be able to pass without having defeated one". So beaten, it opens the Warden line, at every
  gate and for good, for **each player whose fleets fought it** (**choice**: fighting along counts, not only the last shot), not for
  teammates who were not there. It stands in the exploration phase too. It comes back after **a day** (Phex: "yes"; before, 3 days). The win is
  kept in the game (`g.wardenWins`: `{ T, who }`), the server writes it to those people (`gx.people`: `warden`).
  A Wing hall place out in the wilds is reached by everyone; the way on from there is behind the walls (**choice**).
- **The rift** opens at a repaired ancient gate at a landing (step 4a,
  below). A landing sits on the rift's outer bank (**choice**): you reach it
  without crossing the rift, and the rift stops the way on into the core.
- The map: a wall your team opened is drawn in calm mint (**choice**); a
  picked gate system says, in sky under its zone line, "Ion veil gate ·
  build a veil anchor here", "Warden line gate · beat its Warden", "Gravity
  rift gate · repair its ancient gate", or "… · open for your
  team". The Team chat says "<name> opened the ion veil for your team".
- Not built yet from the plan: the Team help ask at a shut crossing, the
  mentor treasure and escorts across teams; walls closing again.
- Rules 15.

## The core: ancient structures (step 4a)

`games/lms/ancients.js`, four new kinds in `build.js`, the server's
`openings` in `match.js`. Phex: "the core needs ancient technology
structures to repair", "ancient tech should effect the battle and the loot".
Phex said "yes core" on 2026-12-19.

- **The ruins** (`ruinsOf`): each landing holds an **ancient gate** and an
  **ancient bastion**; the ruin field holds 4 **forges**, 3 **beacons** and 6
  more **bastions**, placed from the galaxy's seed. The Heart has none yet
  (it comes with the vault). In a system they lie out in the open as broken
  rings of grey dots with a dim mark of their kind.
- **Repairing**: from the build ring, touching a ruin; the ring shows only
  the ruins this system holds. You pay (**choice**: you, not the team bank),
  a convoy brings it like a build, then the repair takes its time on the
  system's clock (dots round it fill in your team's colour). One team per
  ruin. Ancient structures don't take command (**choice**).

| | Cost (all **choices**) | Repair | What it does |
|---|---|---|---|
| Ancient gate | 400 ore, 60 crystal, 30 antimatter, 300 energy | 6 h | opens the gravity rift for your team |
| Ancient forge | 300 ore, 40 crystal, 20 antimatter | 2 h | 0.05 antimatter a second to the team bank |
| Ancient beacon | 200 ore, 50 crystal, 200 energy | 1 h | lights the core: discovering its systems takes your team no points |
| Ancient bastion | 500 ore, 200 ice, 30 crystal | 2 h | guns: 20 a second at monsters and pirates within 1400 |

- The plan had the gate take 3 to 4 days; the system's clock stops while
  it sleeps, so I took 6 h (**choice**, for Phex to confirm).
- The galaxy map says, in lilac, "Ruins: ancient gate, ancient bastion ·
  repair them with crystal and antimatter".
- Not built yet: battles between teams in the core (ships lost for good,
  enemies breaking structures back, the +5% damage / +10% loot edges, relic
  parts and relic ships), pirate fortresses, the Heart, the threat level and
  the vault (steps 4b, 4c). Pirates can already break a repair site.
- Rules 16.

## Later steps: what the plan holds

The plan doc holds the details; in short:

- **Barriers**: built in step 3b (above) but the rift's ancient gate (3 to
  4 days to repair, step 4) and a closed crossing's Team help ask.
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
