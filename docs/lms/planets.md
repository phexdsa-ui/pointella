# Last Man Standing: planets you can take (draft)

**Status: a draft for Phex to check. Nothing here is built yet**, except the
lair guard (first section). Every number and most rules are **choices** made
while drafting, marked as such, for Phex to confirm or change.

Mock: [Planet card mock](https://claude.ai/artifact/GMYqaxrn5Fq2yZXCnXk8nj)
(three states: guarded, guard beaten, held by your team).

## What Phex asked for

- Picked on a card (2026-12-18): a monster attacks fleets that **mine** its
  planet (its lair); passing fleets stay safe.
- **Phex**: "i guess we need to make planets upgradeable. in general i wish
  to be able to select the planet. when its guards are dead a supression
  network should be buildable. obviously it shall cost something".

## Lair guards (built, rules version 13)

See [economy.md](economy.md) (Step 1, "A lair's monster guards its planet").
A fleet that starts mining a deposit on the body a live monster sits on (the
wyrm at Frostling, the kraken on Big Peri's moon) is pulled into a fight with
it. Waiting next to it or flying past is safe. Tests: `tests/test-lms-lair.html`.

## Selecting a planet (built: step 1, the card)

Built (`games/lms/planet-card.js`, hooked in `aim.js` `tapMap`; test
`tests/test-lms-planet.html`):

- With **no fleet selected**, a tap on a planet or moon selects it: a turning
  ring of the face's blue dots round it, and **the planet card**. A tap on
  another switches, a tap on the same one, on empty map, or ✕ shuts it. With
  a fleet selected a tap aims and sends as before. The sun, the comet and the
  belt are not selectable.
- The card (a panel in the bottom left, right of what you do, over the
  chat line; the same place upright and on its side, **choice**): the body's
  colour, its name, the planet icon; its guard by name with its health as a
  row of rose dots, or the clock and when it is back (m:ss) once beaten; its
  deposits as coloured icons with amount / most; and two keys with the number
  of your fleets at home: **Fight** (the guard, only while it is up) and
  **Mine** (the fullest deposit there). Both send every fleet at home
  (**choice**, like Defend on the 🏗 page).
- The card may lie over the HUD, like the open chat (`OVER` in `hud.js`).
- With your team holding it, the card has a row of three upgrade keys (step 3).

## Scanning (built, rules version 52)

Phex, 2027-01-02: "scanning should be personal". `games/lms/scan.js`, the card's **Scan** key; tests `server/test/scan.test.js`,
`tests/test-lms-planet.html`.

- Any planet or moon, **once for each and each player**, for **2 exploration points** ([profile.md](profile.md)). It needs no fleet and no
  beaten guard. The sun, a comet and the belts have no Scan.
- It always brings something (shares are **choices**): half the time 80 of a resource that lies there, else 15 crystal (15%), a piece of junk
  for Ivan (15%), an old star chart worth 4 exploration points (10%), or a treasure (10%). And 30 points for your ship's level.
- A line of light runs over the planet; the card and the hint say what it was. Scanned, the card shows a tick in place of the key.
- The find comes from the game's own chance, so server and phones agree. The server keeps what you scanned (`gx.people`: `scans`, a list for
  each system), also in the galaxy's copies; without a server the phone does (`lms.scans`).

## Suppression network (built: step 2, rules version 25)

Built (`network` in `STRUCT`, `games/lms/build.js`; the card's **Build network**
key; tests `tests/test-lms-network.html`, `tests/test-lms-planet.html`):

- Only on a planet or moon **whose guard is beaten** (**Phex**), one each, and
  only where a guard lives (**choice**: a planet with no lair has nothing to
  suppress). Not on the build ring: the planet card's key builds it.
- **The team bank pays** (**Phex**, card 2026-12-20): 200 ore, 80 ice, 40 gas,
  150 energy (**choice**). Its power, 0.3 energy a second, also comes from
  the team bank. Repair and take down go through the team bank too.
- It sits on the side of the planet you tapped, riding it, brought by a
  convoy, and counts against command.
- **The race**: if the guard wakes before the convoy lands, the site is lost
  and half the cost goes back to the team bank.
- Standing and powered, **the guard stays down for good** (**Phex**, 2026-12-20:
  "ok" to question 1) and your team **holds** the planet
  (`b.held(k)`). With no team energy it goes **dark** (the Team chat says
  so) and the guard wakes 30 s later; destroyed, the guard is back within
  30 s, at full health (`NETWORK.wake`).
- On the map: a turning ring of blue dots round the planet and sparks along
  the link to the pylons; dim and still while dark. On the card: your team's
  mark, its health and power (or a warning when dark). On the 🏗 page: its
  3D model (six lattice pylons, arcs between their tips, the caged core in
  three turning rings), health and the team energy it takes. It has no
  levels (the planet upgrades have).

## Planet upgrades (built: step 3)

Built (`rig`, `dock`, `grid` in `STRUCT`, `games/lms/build.js`; tests
`tests/test-lms-planet-ups.html`, `tests/test-lms-planet.html`):

- Only on a planet **your team holds** (its network stands), one of each. On
  the planet card, a key each with its level (or + when not built) and what
  the next costs; a tap builds it or raises it a level with a convoy, like
  every structure ([levels.md](levels.md): 1.5× then 2.5× the cost). **The
  team bank pays** (**Phex**). They sit round the planet, a quarter turn
  apart from the network, riding it, and count against command (**choice**).
- **They work only while your team holds the planet** (**choice**): a dark
  network still holds it; a fallen one stops them until it stands again.

| Upgrade | Level 1 | Level 2 | Level 3 | Level 1 cost |
| --- | --- | --- | --- | --- |
| Deep mining rig | its planet's deposits hold ×1.5 and fill again ×1.5 as fast | ×2 / ×2 | ×3 / ×2.5 | 120 ore, 40 ice |
| Orbital dock | your team's fleets full at a deposit there unload at the dock and mine on | lost ships come back at the dock | a warp portal too (to your team's portals) | 120 ore, 40 ice, 20 gas |
| Defence grid | shoots pirates near it (900, like a turret; more with levels) | the network takes a third less damage (as +50% health) | fights its planet's guard if it wakes | 100 ore, 30 gas, 60 energy |

- The rig works for everyone who mines there (**Phex**, 2026-12-20: "ok" to
  question 2, others may mine a held planet).
- Health 300 / 400 / 400, ×1.5 and ×2 with levels; the grid's damage and
  range grow with levels like a turret's (**choices**).
- 3D models on the 🏗 page (one each, not yet growing with the level, the
  mock's level looks are for later): the rig a lattice derrick with a
  turning drill, a silo and a belt; the dock a turning ring on spokes with
  running lights and three ships; the grid twin barrels on a hex foot with a
  radar ring.


The draft as it was:

- A tap on a planet or moon **with no fleet selected** selects it: a turning
  ring of dots round the body, and the **planet card** (a bottom sheet on an
  upright phone, beside the map on its side). With fleets selected, a double
  tap still sends them, as now. A tap on empty map closes the card.
  (**Choice**: the card is a new HUD part, so it goes in `HUD_PARTS` and
  `test-lms-hud.html` once built, with the HUD thread.)
- The card shows: name, kind, lap; the **guard** (its health as a row of
  dots, or "back in 2:40" when beaten); the **deposits** on it (amount, max,
  fill rate); who **holds** it; and what you can do there:
  - guarded: Fight the guard, Mine anyway;
  - guard beaten: Build network (with its cost);
  - held by your team: the network's health and power, and the upgrades.
- The sun, the comet and belt rocks are not selectable (**choice**).

## Suppression network (the draft as it was)

- **Buildable only while the planet's guard is beaten** (**Phex**). One per
  planet. It is a structure like the others (`build.js`): a site on the
  planet's orbit that rides it, brought by a convoy, counts against command.
- Cost (**choice**): 200 ore, 80 ice, 40 gas, 150 energy, paid from the
  **team bank** (**Phex**).
- **Race** (**choice**): the convoy has to land before the guard comes back
  (180 s). If the guard returns first, the site is lost and half the cost
  comes back.
- While it stands **and has power**, the guard stays down (drawn caged in a
  ring of blue dots) and the planet is **held** by the builder's team.
  Power (**choice**): 0.3 energy a second from the team bank. At zero
  energy it goes dark and the guard wakes after 30 s.
- Health 500 (**choice**). Pirates go for it like any structure. Destroyed:
  the planet is wild again and the guard comes back at full health after
  30 s.

## Planet upgrades (the draft as it was)

Only on a planet your team holds. Each is built from the card like a
structure (convoy, then it stands), three levels, each level about double
the last (**choices**):

| Upgrade | Level 1 | Level 2 | Level 3 | Level 1 cost |
| --- | --- | --- | --- | --- |
| Deep mining | deposits ×1.5 full and fill ×1.5 | ×2 / ×2 | ×3 / ×2.5 | 120 ore, 40 ice |
| Orbital dock | fleets unload at the planet, no flight home | docked fleets refill ships here | a warp portal of its own | 120 ore, 40 ice, 20 gas |
| Defence grid | shoots pirates near the planet | network +50% health | turrets help against a waking guard | 100 ore, 30 gas, 60 energy |

## How the structures look (draft)

**Phex** (on the first mock): "more pep. serious designs for structures". The second mock draws each one
as dot machinery in its own colours, growing with its level (all **choices**):

- **Suppression network**: six pylons round the planet, lattice spires on a hex foot with a crackling
  tip; running arcs of dots join the tips, a cable runs to the guard, held in three turning rings
  that zap it when it stirs. Dark without power.
- **Deep mining rig**: a lattice derrick with a turning drill, ice riding a belt up to a silo;
  level 2 a second derrick, level 3 a space elevator to orbit.
- **Orbital dock**: a turning ring with spokes and running lights, ships docking; level 2 an inner
  ring of fuel tanks, level 3 a warp ring above it.
- **Defence grid**: hex-footed twin-barrel turrets that track raiders and fire; level 2 a shield
  dome, level 3 a third turret.

## Open questions for Phex

1. Does the network hold the guard down **for good** (while powered), or
   only weaken it (it comes back weaker)? The draft says for good.
2. May **other teams** still mine a planet your team holds? The draft says
   yes, they mine in peace too; only you can upgrade it.
3. Should the **belt hives** guard their stretch of the belt as well, or do
   only planets and moons have guards?
4. Does the team bank or the builder pay for the network and the upgrades?
   **Phex** (2026-12-20, card): **the team bank pays** (also the network's
   power). Normal structures stay paid by who builds them.

Questions 1 to 3: **Phex** (2026-12-20) said "ok" to the picks: 1. the
network holds the guard down for good while it has power; 2. other teams
may still mine a held planet; 3. the belt hives guard nothing, only planets
and moons have guards.

Structure levels, which the upgrades' three levels follow, are built:
[levels.md](levels.md).

## Building it (when Phex says go)

Rules in `games/lms/build.js` (a `network` structure, `upgrade` command),
`rules.js` (the guard stays down while a powered network stands), a new
`RULES_VERSION` and sync message; the card in the HUD (with the HUD thread);
tests in a page of its own and the HUD layout check.
