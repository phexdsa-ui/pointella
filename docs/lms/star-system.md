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
| Belt | 0.46 to 0.58 R | two bands of rocks, a corridor between, three hives in the corridor |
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

- Sun, planets and moons are lit dot spheres, lit from the sun. The sun has
  dot flares; the ringed planet a band of lilac dots.
- Orbits are faint dotted rings; the belt has drifting dust dots over its
  rocks; the comet a dot tail pointing away from the sun.
- The minimap shows the sun, the belt as a faint ring and the planets as
  dots of their colour.

## Speed

40 people with 200 fleets crossing the system: about 0.5 ms a rules tick
headless. The belt re-marks about 3,000 path cells every 5 s.

## Next (Phex's roadmap)

1. Resources to gather and structures to build: one station, defence
   systems, warp portals.
2. Neighbour systems to discover; a galaxy with a safe start and more
   danger, rarer resources and battles toward its middle.
