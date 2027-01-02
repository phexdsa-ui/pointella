# Last Man Standing: the chill world's economy

Roadmap step 2 on the star system ([star-system.md](star-system.md)):
resources to gather, structures to build, and pirates. It is built in three
pull requests; this page says what each holds and what is still to come.
Code so far: `games/lms/economy.js` (deposits, mining, the banks, the
energy teleport) and `games/lms/build.js` (sites, convoys, structures,
limits), both without DOM so the server runs them; `games/lms/eco-view.js`
and `games/lms/build-view.js` (drawing; the build ring is in `skills-view.js`, its icons `st-*` in `icons.js`), `games/lms/gauges.js`
(the counters at the top);
small hooks in `rules.js`, `view.js`, `ui.js` and `sync.js`. Tests:
`tests/test-lms-economy.html`, `tests/test-lms-build.html`.
Battle mode has no economy.

Each rule is marked **Phex** or **choice** (filled in while building; Phex
has not confirmed it).

## What Phex asked for

- **Phex** (2026-12-15): "next we add resources to gather and structures to
  build (1 station, defense systems, warp portals, ...)".
- **Phex** (2026-12-16), of three directions (A a bank, B build sites,
  C drones; [mock](../mocks/lms/economy-directions.jpg)): "i go with C but a
  bit more. but to build you need to wait for a convoy to deliver resources.
  teleportation shouldnt be on a timer but needs energy. energy also has to
  be gathered or produced. and i want pirate fleets - weak - easy to kill.
  but dangerous enough for drones and convoys".
- **Phex**: "shared bank yes. and things stay till destroyed. but i guess we
  should introduce overall limits based on an command and a logistics
  attribute".
- **Phex**: "we definately need per player resources too. 10% of a players
  earnings go into team".

## Step 1: resources and energy (built)

- Four resources: **ore**, **ice**, **gas** and **energy** (**choice**:
  energy as the fourth resource, gathered like the others).
- **Deposits** (`g.deposits`) sit where the system puts them and ride it:
  3 rich ore asteroids on the corridor side of each belt band; ice on every
  moon and on the ice planet; gas in the ringed planet's ring; energy at four
  spots on the sun's corona edge and in the comet's tail (**choice**). Each
  holds an amount and fills again at its own pace (ore 400 at 2/s, ice 300
  at 1.5/s, gas 250 at 1/s, energy 300 at 3/s; **choice**).
- **Mining**: tap a deposit with fleets selected ("off to mine"). The fleet
  circles it and fills its hold (by a Lance's place in the fleet, so 40 Darts carry 40, 20 Lances 60, 10 Wards 100: 2, 3 and 5 a place; it
  gathers 0.25 a second; **choice**), then flies home by itself.
- **Sent to mine with a load** (Phex: "when sending to mine, dont fly there with fully loaded fleets"):
  a fleet with a full hold, or with a load of another kind, docks at home first, banks it, and then
  flies on to the deposit by itself. A part load of the same kind goes straight there (**choice**).
  (A load of another kind is no longer dropped.) Rules version 12.
- **A lair's monster guards its planet** (Phex picked on a card: "a monster attacks fleets that
  mine its planet; passing fleets stay safe"). A fleet that starts mining a deposit on the body a
  monster lives on (the wyrm at Frostling, the kraken on Big Peri's moon) is pulled into a fight with
  it at once (`monsterFight` with `guard`); its team chat says "The Star wyrm guards its planet: your
  fleet … has to fight it". Flying past or waiting next to it is safe. Beaten, the fleet flies home
  with its load and its ships come back whole, as in any monster fight. With the monster beaten its
  planet can be mined until it comes back (180 s). Hives in the belt and monsters in the open guard
  nothing. Rules version 13. Tests: `tests/test-lms-lair.html`, `tests/test-lms-economy.html`.
- **Two banks** (**Phex**): each player's own (`p.ore`, `p.ice`, `p.gas`,
  `p.energy`) and one shared by the team (`g.banks[team]`). Whatever a
  player earns (a docked hold, a drone's load, what their structures make,
  the energy trickle) goes 90% to them and 10% to the team (`eco.earn`).
  Everyone starts with 150 energy, no ore, ice or gas; energy tops out at
  2,000 for a player and 5,000 for a team (**choice**). Each seated
  mothership makes 0.5 energy a second, so nobody is ever stuck
  (**choice**). A person taking a seat starts with a fresh bank of their
  own; the team's stays; what that seat's fleets carried is lost.
- **Teleport in chill**: no recharge timer (**Phex**). It costs energy from
  your own bank: 30 + 10 per 1,000 units of distance + 10 per fleet along
  (**choice**), paid when it jumps. Too little: it is refused and says what
  it needs. Battle mode keeps its 90 s timer.
- **The counters at the top** are gauge rings (Phex: "no texts. using the
  colors for the primary numbers? alliance values beneath - both right side
  aligned ... something pointella style"; Phex picked B from
  [the mock](https://claude.ai/artifact/TWgTRfG99PWRQ6jnAnnpb5)): ships,
  treasures, ore (amber), ice (sky), gas (lilac), energy (coral). Each is a
  ring of dots round a dot icon, your number in its colour beside it, your
  team's small under it, both right-aligned; no words (a long press shows
  the name). The ring fills: ships toward the next 40, treasures always full,
  a resource with your share of your team's bank (**choice**). They sit
  between the avatar frame and the minimap (Phex: "make sure it fits between
  avatar and map and scales in size. it may wrap in two lines but not more.
  and when wrapping it doesnt get more space, it gets smaller animated"):
  one line or two, the block scales down with a transition instead of
  growing. One line wins while it keeps at least 3/4 size (**choice**; Phex's
  phone showed energy alone on a second line). The lines never wrap by
  themselves, and the block is measured again once the font has loaded. In a narrow room the numbers go under the ring (**choice**), which
  lets them stay bigger. In a battle only the ships show, under the clock and
  the teams.
- Holds show as a ring round a
  fleet, a mining fleet as a thin beam to its deposit.
- Online: the deposits and banks are in `g.save`, the check sum adds the
  banks; `RULES_VERSION` 7, `VERSION` 7.6 (8 and 8.7 with step 2).

As built: [the ore asteroid being mined](../mocks/lms/economy-live.jpg).

## Step 2: build sites, convoys, structures (built)

- **Phex**: "to build you need to wait for a convoy to deliver resources".
  **The build ring** (Phex picked C from [the mock](https://claude.ai/artifact/LKVCtiAPPQsQVrho54T7g5):
  "got to be a touch, spawn ring, show preview, select on the ring. confirm to build by pressing the
  element in the mid"): 🛠, then touch the map. The camera centres on that spot (Phex: "you can simple
  recenter on a build click") and a ring of the seven structures opens round it, each a dot-icon disc
  with its cost as coloured dots under it (Phex: "resource + red costs what we miss / green costs if all
  is fine"): all there, every number green; else what you have in its resource's colour, what you miss
  red, the disc dim. Every disc wears its own state for this spot: ⊘ where it can't go, ⏳ while every
  convoy is out (Phex: "the forbidden signs are not shown": before, only the middle had them). A pick lights it,
  shows it in the middle and its outline on the spot (red where it can't go).
  **Its range of effect** (Phex: "when placing mines and turrets alike, its necessary to see their range
  of effect"; `reachOf` / `drawPlan` in `build-view.js`): a turret's and a bastion's fire range (the same
  900 and 1400 the monster fight and `pirates.js` use), a drill's mining reach (400: how far its deposit
  may be) show round the spot as a ring of dots in the kind's colour over a faint disc, coral where it
  can't go; a drill also draws a line of dots to the deposit it would take, a bastion's sits on its ruin.
  Your team's others of that kind show theirs too, dimmer, to see how they cover together. The hint says
  the number ("fire range 900"). If the range doesn't fit, the camera zooms out round the spot (never in).
  Kinds without a range (station, solar, reactor, portal, shipyard, anchor, gate, forge, beacon) show none.
  Choices made while building, for Phex to confirm: the dimmer rings of your own others, the auto zoom out.
  The middle has no text
  (Phex: "no text in the center"); it has four states:
  - **go**: pressing it builds;
  - **short** (coral rim): you can't pay;
  - **not allowed** (a dot ⊘ sign over it, Phex: "not allowed sign over it if not possible"): the spot
    (edge, rocks or sun, a no-teleport ring, too close to a structure or a mothership, a drill with no
    deposit, one where you have a drill, or one with three) or command full; the station disc carries the sign on the ring
    itself once your team has one;
  - **wait** (an amber hourglass): every convoy and drone is out (logistics full). Choice made while
    building: wait is its own sign, since it clears by itself.
  The sign is drawn into the structure's own icon canvas (`dotSign` in `icons.js`), the icon dimmed
  under ⊘ (Phex: "the forbidden signs are flickering. guess icons need to be rendered joined"); a
  separate sign canvas shown and hidden on its own missed frames.
  A tap on a disc, or on a middle that can't build, says why in the hint. A touch elsewhere on the map
  moves the spot there, 🛠 stays on and the pick stays (Phex 2026-12-19: "keep the build button selected
  and move the building spot when clicking elsewhere and add an abort button at bottom"); ✕ under the ring
  (kept on the screen with it) stops building, and so does 🛠 again. A touch on another control folds it
  away and does nothing else (Phex, before: "when clicking elsewhere it doesnt collapse and gets displaced
  due to scrolling"). A drag or pinch of the map folds the ring so it never slides off its spot, but 🛠
  stays on and the pick stays: the next touch opens it there (**choice**). (It replaced the bar of text pills.) Then the site goes
  down as a dotted outline and is paid at once; a convoy of three haulers leaves the
  team's station (or your mothership before there is one) and flies
  straight to it (haulers thread their way through rocks; **choice**). The
  structure stands when it arrives.
- Who pays (**choice**): you pay for what you build; the station is the
  team's, so the team bank pays it.
- The seven kinds (`STRUCT` in `build.js`; costs and numbers are
  **choices**):
  - **Station** (150 ore, 50 ice): one a team; +4 command, +2 logistics;
    convoys start here and drones dock here.
  - **Solar array** (60 ore, 10 ice): 1.5 energy a second.
  - **Gas reactor** (80 ore, 20 gas): burns 0.5 of your gas a second for 3
    energy.
  - **Turret** (80 ore, 20 ice): hits a monster within 900 that your team's
    fleets are fighting, 8 a second (pirates come in step 3).
  - **Drill** (70 ore): next to an ore, ice or gas deposit, one a deposit,
    it may sit on its asteroid and rides it round. It digs 1 a second into a
    store of 40; each 20 its drone flies home and the load is your earnings.
  - **Warp portal** (100 ore, 40 gas): send fleets to it (tap it) and they
    come out at your team's next portal, for 10 of your energy; with one
    portal they wait there.
  - **Shipyard** (150 ore, 40 ice, 20 gas): +2 logistics.
- Where (**choice**): not on the sun, rocks or in a no-teleport ring, not
  within 260 of a mothership, with room between structures, not past the
  edge.
- **Phex**: "things stay till destroyed": a structure stays when its
  builder leaves; what it makes still goes to them. Only pirates (step 3)
  will destroy things.
- Since 2027-01-02 drills, solar arrays, reactors and turrets count on each player's **own** limits, everything wears down, and three
  players can drill one deposit: [own-things.md](own-things.md). The limits below are the team's.
- **Phex**: "overall limits based on an command and a logistics attribute".
  **Choice** (to confirm): **command** caps how many structures a team keeps,
  sites included (3, +4 with the station); **logistics** caps how many
  convoys and drones fly at once (2, +2 with the station, +2 a shipyard). A
  drill whose drone can't fly waits.
- Online: the `build` command (kind, x, y), a `portal` target; structures
  and haulers in `g.save` and the check sum. `RULES_VERSION` 8, `VERSION` 8.7.

As built: [the build ring](../mocks/lms/build-ring.jpg) (before it, [the build bar](../mocks/lms/economy-build.jpg)),
[a station and a solar array](../mocks/lms/economy-built.jpg).

## Step 3: pirates (built)

- **Phex**: "i want pirate fleets - weak - easy to kill. but dangerous enough
  for drones and convoys". Code: `games/lms/pirates.js` (no DOM), drawn in
  `build-view.js`. Tests: `tests/test-lms-pirates.html`. Numbers are
  **choices** (`PIRATE`).
- A raid (2 pirates) comes in from the edge about every 2.5 minutes, the
  first after 90 s, and only while there is something to raid; at most 4
  pirates are out. Where they come from is drawn by `g.rand`.
- They go for the nearest convoy, drone or structure (sites too), never
  motherships or fleets. They are faster than convoys and drones (180), stop
  at it and circle it as they shoot (5 a second). A convoy or drone takes
  25: a lost convoy takes its site and load with it, a lost drone its load.
  A structure loses health (shown as an arc of dots) and goes at none.
  Pirates are the only thing that destroys a structure.
- Weak (40 health): fleets within 220 shoot them without stopping what they
  do (20 darts beat one in 4 s); tap a pirate to send fleets after it. A
  fleet within 450 makes them run, slower (125): darts catch them, lances
  and wards don't. Turrets (within 900, 8 a second) and seated motherships
  (within 500, 6 a second) shoot them too.
- A beaten pirate drops 30 ore for whoever beat it (a tenth to the team).
  After 5 minutes they fly back to the edge and are gone.
- The chat (Team tab) says when pirates come, when they destroy your team's
  convoys, drones or structures, when you beat one, and when a structure
  stands. Pirates show as rose diamonds on the minimap.
- Online: pirates and the next raid's time in `g.save` and the check sum, a
  `pirate` target; `RULES_VERSION` 9, `VERSION` 9.8.

As built: [two pirates on a solar array](../mocks/lms/economy-pirates.jpg).
