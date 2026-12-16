# Last Man Standing: the chill world's economy

Roadmap step 2 on the star system ([star-system.md](star-system.md)):
resources to gather, structures to build, and pirates. It is built in three
pull requests; this page says what each holds and what is still to come.
Code so far: `games/lms/economy.js` (deposits, mining, the team banks, the
energy teleport; no DOM, the server runs it), `games/lms/eco-view.js`
(drawing the deposits, holds and the bank pills), small hooks in `rules.js`,
`view.js`, `ui.js` and `sync.js`. Tests: `tests/test-lms-economy.html`.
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
  circles it and fills its hold (a ship carries Dart 2, Lance 3, Ward 5 and
  gathers 0.25 a second; **choice**), then flies home by itself. A load of
  another kind is dropped when it starts on a new deposit.
- **One bank a team** (`g.banks[team]`; **Phex**: "shared bank yes"): docking
  at home unloads the hold into it. A team starts with 150 energy, no ore,
  ice or gas; energy tops out at 5,000 (**choice**). Each seated mothership
  adds 0.5 energy a second, so nobody is ever stuck (**choice**). A person
  taking or leaving a seat keeps the team's bank; what that seat's fleets
  carried is lost.
- **Teleport in chill**: no recharge timer (**Phex**). It costs energy from
  the team's bank: 30 + 10 per 1,000 units of distance + 10 per fleet along
  (**choice**), paid when it jumps. Too little: it is refused and says what
  it needs. Battle mode keeps its 90 s timer.
- The top bar shows the team's bank as four pills with a mood dot each:
  ore amber, ice sky, gas lilac, energy coral. Holds show as a ring round a
  fleet, a mining fleet as a thin beam to its deposit.
- Online: the deposits and banks are in `g.save`, the check sum adds the
  banks; `RULES_VERSION` 7, `VERSION` 7.6.

As built: [the ore asteroid being mined](../mocks/lms/economy-live.jpg).

## Step 2: build sites, convoys, structures (next)

- **Phex**: building waits for a convoy to deliver what it costs. **Choice**:
  hold the map to place a site (a dotted outline); a convoy of hauler ships
  leaves the station (or the mothership before there is one) with the cost
  from the bank and flies there; the site fills as it arrives.
- Structures: the station (one a team), solar arrays and a gas reactor
  (energy), turrets (help against monsters, later pirates), drills with
  drones that carry ore home by themselves, warp portal pairs (a jump costs
  the traveller a little energy), a shipyard.
- **Phex**: "things stay till destroyed".
- **Phex**: "overall limits based on an command and a logistics attribute".
  **Choice** (to confirm): *command* caps how many structures a team keeps
  (the station raises it); *logistics* caps how many convoys and drones fly
  at once (shipyards and the station raise it).

## Step 3: pirates (after)

- **Phex**: "pirate fleets - weak - easy to kill. but dangerous enough for
  drones and convoys". **Choice**: they come in from the edge, go for
  drones, convoys, drills and sites, never motherships, flee from real
  fleets, and drop what they carry when beaten. Turrets shoot them.
