# Last Man Standing: the chill world's star system

The chill world's map is a star system: a sun in the middle, planets and
moons on orbits, a comet, and an asteroid belt that turns. Code:
`games/lms/system.js` (the layout and the orbits, no DOM, the server runs
it), `games/lms/stars.js` (drawing), small hooks in `rules.js` (`sys`, the
`ride` step, `beltMoved`), `view.js` (`drawSystem`) and `ui.js` (the
minimap). Tests: `tests/test-lms-stars.html`. Battle mode keeps its old map. The galaxy
of these systems: [galaxy.md](galaxy.md).

Each rule is marked **Phex** or **choice** (filled in while building; Phex
has not confirmed it).

## What Phex asked for

- **Phex** (2026-12-15): "make chill modes map a star system with sun,
  planets, asteroids, a belt". Of three directions (still, slow orbits,
  everything moves) Phex picked **C, everything moves**.
- **Phex**: "fights may happen one day", "\"real\" sun colors are fine": the
  sun glows amber and coral, the one glow on the map that is not the face's
  blue.
- **Phex**, the roadmap: "for starters we build a system. next we add
  resources to gather and structures to build (1 station, defense systems,
  warp portals, ...). next we add neighbor systems to discover and plan a
  galaxy with safe starting area and close to the middle of the galaxy
  zones getting more dangerous, rare resources and allowing battles".

Mock-ups: [the three directions](../mocks/lms/star-system-directions.jpg)
(the page: artifact "Chill mode star system"), and the game as built:
[the whole system](../mocks/lms/star-system-live.jpg),
[the ringed planet with the kraken on its moon](../mocks/lms/star-system-giant.jpg).

## Layout (choice)

Sizes are for the chill world on the server (it starts with 10 seats a team, radius
7,590; added seats don't change the map) and scale with the map. The layout comes from `g.rand`: the same seed
gives the same system.

| Body | Where | What it holds |
| --- | --- | --- |
| Sun | the middle | its core (radius 520) is a wall; its corona (1,150) a no-teleport ring |
| Cinder | 0.23 R, lap 14 min | a modifier item on its sunward side |
| Verdant | 0.35 R, lap 24 min | a moon (lap 3 min) with a fortify item |
| Belt | 0.46 to 0.58 R | two bands of rocks, a corridor between, three hives in the corridor; in the galaxy one of ten shapes (below) |
| Big Peri, ringed | 0.70 R, lap 60 min | moons: a kraken's lair (lap 5 min), a modifier item (lap 8 min) |
| Frostling | 0.86 R, lap 90 min | a wyrm guards it; a moon |
| Comet | ellipse 0.23 to 0.93 R, lap 40 min | a modifier item on board |
| Edge rocks | near the rim | a thin scattered ring |

- Every planet has a no-teleport ring that moves with it.
- The rest of chill mode's monsters and loose items lie in the open, as
  before. Motherships and loose items never start in the corona or the
  belt; a planet may pass over a mothership (the orbits fill most of the
  map, so no spot is clear of them all).
- Fleets fly over planets, moons and the comet: they are not walls. The
  sun's core and the belt's rocks are.

## The turning belt (choice)

- Two bands, each one ring of big overlapping rocks: the inner band has 4
  gaps and laps in 2 h, the outer band has 3 gaps and laps in 3 h. With 4
  and 3 gaps, some inner gap is always within 15° of an outer one, and the
  corridor between the bands joins any two, so **there is always a way
  through**. Where two gaps line up, a straight lane opens, then closes.
- In the rules the rocks move in **steps of 5 s** (`STEP_S`, under one
  path-grid cell): at each step the rock grid and the belt's path-grid cells
  are marked again, a fleet a rock stepped onto is pushed out to the band's
  nearer side, and a flying fleet whose path now crosses a rock searches a
  new one (within the path budget). The view slides the rocks smoothly.
- The hives ride with the inner band; fleets fighting them circle along.

## Online: same everywhere (choice)

- Everything that moves is a formula of the game clock `g.T`: nothing new is
  sent, and the layout needs no save (rebuilt from the seed like rocks and
  rings). `g.load` puts the system back at the loaded clock.
- Riders carry `on` (a body) and `off`, or `belt` (`{ b, a, d }`), in
  `g.bonuses` and `g.monsters`, which are saved.
- The sines are `sin` and `cos` from `system.js`, made of + and × only:
  `Math.sin` may differ in the last bit between the server's Node and a
  phone's browser. Turns use the clock modulo the lap, so a world days old
  keeps small numbers.
- `RULES_VERSION` was raised for the new map.

## Look (choice)

- **Real worlds out of dots** (2026-12-28). Phex picked this look for the System designer ("B", [its picture](../mocks/systems/planets-suns.jpg)),
  asked "where are the dot planets and suns?" and said "yes" to bringing them, the belts and the comet onto the game's map
  ([before and after](../mocks/lms/star-system-worlds.jpg)). Land, sea, bands, lava, rings and a star's light are made of dots, lit from the star.
  A generated system's planet has the same surface here and in the tool.
- What the bodies look like is one list for both, `games/lms/system-looks.js`; `games/lms/world-gl.js` draws them on the map's GPU canvas
  ([performance.md](performance.md), "Real worlds on the GPU").
- The belt's rocks are lit, broken stone at the size the rules have, so what looks like a wall is one. Between them drift up to 900 small rocks
  that are only to look at; the gaps stay free of them (choice).
- The comet is a core of ice with a gas tail straight from the star and a dust tail that bends behind it.
- Orbits are faint dotted rings.
- `?gl=0`, a phone without WebGL2 and the first moment until the shaders are made: the older look, lit dot spheres with flares.
- The galaxy map's small system pictures and How to play keep the older look.
- The minimap shows the sun, the belt as a faint ring and the planets as
  dots of their colour.

## The shape of a belt

**Phex** (2026-12-31): "you can give them some variety. they all are double rings at the moment or?" and "there are no real rules. you are allowed to be creative".
Every system of the galaxy has one of ten shapes for its main belt ([picture](../mocks/lms/star-system-belt-shapes.jpg)), all of them choices:

| Shape | What it is | The way through |
| --- | --- | --- |
| Double ring | the two bands above | gaps, and the corridor |
| Thick ring | one heavy wall | five gates |
| Triple ring | three thin rings, each at its own speed | gaps in each, two corridors |
| Spiral | three or four arms from the inside to the outside | between two arms |
| Wave | one ring that swings in and out | four gaps |
| Loose field | single rocks, large and small, no wall | anywhere |
| Clumps | heaps with open space between; always in a ship graveyard, more loose fields in a rubble system | between the heaps |
| Braid | two strands that cross, with eyes between | every second eye |
| Crescent | heavy on one side, thins out to nothing on the other | gates, and the open side |
| Necklace | small rings of rocks, each with two doors | between the rings |

- `games/lms/belt-shapes.js` makes them: `shapeFor` picks one by the system's seed (`planOf(s).shape`), `layBelt` lays its rocks, the three lairs and the six ores. The rules build their walls from it, so a changed number
  there is a rules change (`RULES_VERSION`; 45 brought the shapes); `tests/test-lms-belt-shapes.html` holds them fast. No `Math.sin` in it, as for all the rules.
- All stay within the double ring's room (430 to each side of the middle at the reference size), so planets, starts and what players built outside keep clear of rocks. All else in a system stays where it was, and every ore keeps its number, so what a sleeping system kept still fits.
- Where a rock steps onto a fleet, the fleet goes to the nearest free spot in or out.
- The map, the minimap, 3D, both galaxy maps and the System designer draw it from the same rocks. A chill world without a galaxy keeps the double ring.

## What a belt is made of

**Phex** (2026-12-31): "where are the changed asteroids? are they in systems?", then "yes. populate the galaxy with the new belts...". The kinds were made for the
[System designer](../system-designer.md) ([picture](../mocks/lms/star-system-belts.jpg)). Looks only: what a belt is made of moves no rock, and no rule knows of it.

- `madeFor` in `games/lms/system-looks.js` says it from the system's seed, star, place and zone, so it is the same for everybody on every visit. It is in the system's plan (`planOf(s).made`).
  `tests/test-lms-belts.html` holds it fast: never change its numbers, or players get other belts.
- Which goes where is a **choice**: **ice** far out and by weak stars, always in a frozen system; **ember** near hot stars, always in a molten one; **wrecks** more the more fighting there is, always in a
  ship graveyard; **crystal** only where there is crystal to mine; **dust** mostly in a nebula; **stone** and **iron** anywhere. Belts beside each other differ. The rocks near the edge stay stone.
- The comet's way carries one of four comets (ice, fire, green, broken) or an asteroid (stone, iron, crystal) and is called so. A team's home and a comet storm always have a comet with a tail, as the guide speaks of it (choice).
- Of the 508 systems: ice 106, stone 99, ember 95, iron 84, dust 59, wreck 33, crystal 32 as the main belt.
- It shows on the map, in 3D, on the minimap, on the galaxy map (colour of the ring, and the belt's name on the system's card) and in the Galaxy designer. `?gl=0` has the colours, not the shapes.
- A chill world without a galaxy keeps stone and ice. New parts of the galaxy get theirs by themselves: a zone `madeFor` does not know counts as a quiet one.

## The space behind it

**Phex** (2026-12-30): "textures. something worth a space game", "or star dust clouds", then of five shown "All 5 and more to be designed. A system obviously keeps its assigned one".

- Ten kinds ([picture](../mocks/systems/skies.jpg)), coloured by the system's star. A system's sky comes from its seed (`skyFor` in `games/lms/system-looks.js`), so it is the same for everybody on every visit,
  and the System designer shows the same one. `tests/test-lms-sky.html` holds the assignment fast. Looks only: no rule knows of it.
- It lies far behind: it moves a quarter as far as the map and grows less than the map does in a zoom (choice).
- A sky shaped by hand comes in through `games/lms/own-skies.js` ([system-designer.md](../system-designer.md#the-space-behind-it)).
- `?sky=<kind>` shows another one, `?sky=off` none (to compare the speed). Without the GPU map (`?gl=0`) there is none. Only star systems have one, not the Match or Rift maps.

The whole system in 3D, to play in: [system-3d.md](system-3d.md).

## Speed

40 people with 200 fleets crossing the system: about 0.5 ms a rules tick
headless. The belt re-marks about 3,000 path cells every 5 s.

## Next (Phex's roadmap)

1. Resources to gather and structures to build: one station, defence
   systems, warp portals.
2. Neighbour systems to discover; a galaxy with a safe start and more
   danger, rarer resources and battles toward its middle.
