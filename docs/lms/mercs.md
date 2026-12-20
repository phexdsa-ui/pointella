# Mercs: hired wingmate bots in the chill galaxy (plan)

**Phex** (2026-12-20), asked whether chill should have bots: "that sounds
like a task of its own. called mercs. belongs in the aerie". This is the
plan; nothing is built. Everything not quoted from Phex is a **choice** made
while planning, for Phex to confirm or change.

Mock: [../mocks/lms/mercs.jpg](../mocks/lms/mercs.jpg) (page in the project
files, `lms/mercs/mock.html`).

![Mercs](../mocks/lms/mercs.jpg)

## The idea in one line

A merc is a bot mothership you hire at the **Aerie** for a while: it flies
with you, fights at your side and nothing else, and it exists only where you
are. The chill galaxy stays a world of people; a merc is a hired gun, never
a bot that roams, builds or holds systems on its own.

## Where you hire them: the Merc dock

- One of the Aerie's empty build plates ([wings.md](wings.md), "the Aerie")
  becomes the **Merc dock** (**choice**): a long pier off the great ring with
  six berths, a merc mothership moored at each, lit in its role's colour.
- Fly your mothership into the Aerie and tap the dock (or the merc disc
  in the 👤 ring while you are there): the **Merc** page opens on the right,
  as the 🏗 page does (a `.pt-panel` side board, upright: bottom half).
- **The roster**: six captains a day, two of each role (below), drawn from
  the day's seed, the same for the whole team (**choice**). Each has a name
  from a word list ("Old Brass", "Vesper", "Kettle", ...), a look and a rank.
- Hiring works **only at the dock** (Phex: "belongs in the aerie"). Your
  merc's orders, its clock and dismissing it work anywhere, from the disc.

## The three roles

Each role is one ship type for all five fleets, so a merc is easy to read
and has a clear weak spot (the same counter triangle as everyone's fleets).

| Role | Fleets | Colour on the dock | What it does |
|---|---|---|---|
| **Bulwark** | 5 × Wards ◎ | mint | Stays by your mothership. Takes on whatever comes at you or at your structures within 900: pirates, a monster that turns on you. |
| **Hunter** | 5 × Lances ⟰ | coral | Joins every fight you start: your monster hunts and boss fights (it counts as one more attacker, not as the boss's family). |
| **Outrider** | 5 × Darts ➶ | sky | Ranges up to 1,800 round you: goes first for pirates and raiders near your haulers, convoys and structures, then for monsters you fight. |

Each merc's flagship is fixed by its captain (shown on the card); you don't
set its fleets.

## Ranks, contract and price

All numbers are **choices**, sized against what a structure costs (a station
is 150 ore and 50 ice; a veil anchor 300 ore, 120 ice, 60 gas, 200 energy).

| Rank | Strength | Price per hour | Needs |
|---|---|---|---|
| **Rookie** | 5 fleets at 60% of a full fleet, hull 60% | ore 120, energy 80 | nothing |
| **Veteran** | as strong as a person's mothership | ore 240, energy 160, gas 40 | nothing |
| **Ace** | Veteran + hull 150%, fleets refill twice as fast | ore 360, energy 240, gas 60, crystal 10 | your Wing at level 3 |

- **Contract**: 1 h, 3 h or 8 h, paid up front from **your own bank** (not
  the team's). 3 h costs 2.5 hours' price, 8 h costs 6.
- **The clock counts only play time**: it runs while you are online in a
  system with your merc; it stops while you are offline, in a hall scene, or
  while the merc is beaten.
- **Dismiss** any time from the disc: half of the unused time comes back to
  your bank.
- Lost ships refill from the merc's own reserve, at the normal rate, free.
- The rank shows as amber chevron dots on its band: 1 rookie, 2 veteran,
  3 ace (with a gold band).

## Limits

- **One merc a person** (**choice**; the coordinator's draft said "one
  wingmate bot per person"). Open: a second one at a higher Wing level.
- **Only in the chill galaxy**: home, the island, the wilds, battle zones and
  the core. Not in Battle or Rift Breach matches (they have their own bots)
  and not in events from the Aerie's event board (the merc waits at the dock).
- **Only where you are**: a merc takes a seat on your team in the system you
  are in, and leaves it when you do. A sleeping system stays asleep: mercs
  never wake one and never stay behind.
- **Never takes a person's place**: the chill world adds a seat when all are
  taken (`g.addSeat`), so a merc never blocks a person. A merc's seat does
  not count when a newcomer is put on the team with the fewest people.
- **Never** builds, mines, hauls, repairs ruins, opens gates, finds systems,
  holds a prize or counts for the war score (**choice**). It doesn't carry
  treasures; what it kills drops loot for you as if you had.

## What it does in play

- **The merc disc** (draft icon `merc`, in your ring while you have one): the merc's card
  (role, rank, clock, its fleets) and three stances:
  - **With me** (default): follows your mothership at 300 and acts by its role.
  - **Hold here**: stays where you tap (your station, a build site) and
    guards it, within its role's range.
  - **Aid now**: every free fleet into your mothership's current fight at
    once (what the tester's **Call bot aid** does for team bots; it then works
    in chill with your merc).
  - **Dismiss** (with half the unused time back).
- **Jumps**: when you jump, your merc jumps with you and appears 3 s after
  you land.
- **Offline**: when you leave the galaxy, your merc flies back to the Merc
  dock and waits; the clock stops. Next time you come online it rejoins you.
- **Beaten**: it limps back to the dock, is out for 10 minutes (clock
  stopped), then teleports back to your side by itself. In the core too: its
  losses are its own, nothing of yours is lost with it.
- **Battle zones and the core**: it comes along and fights only enemy fleets
  that attack you, your merc or your structures (defending, never taking).
  This is the first open question below.
- **Seen by everyone**: other players see a merc as a mothership in your
  team's colour (Phex's Wings rule: the team colour stays the main colour)
  with a **contract band** round it (steel dots with amber ticks), a name
  label "Old Brass · Phex's Hunter", and, when it is further than 600 from
  you, a dotted tether of fading dots toward you.

## Tester tools

- In a chill world of your own (offline) there is no Aerie: the Tester tab
  gets **Hire a test merc** (pick role and rank, no price, no clock), so the
  merc's brain can be tried alone. **Call bot aid** counts your merc too.

## How it would be built (after Phex's go)

1. **Rules and brain, offline**: `games/lms/mercs.js` (`MERC` numbers,
   roles, ranks, prices, the contract clock), a merc brain in `bots.js`
   (stances, role ranges, follow), the seat (`p.merc` = owner) in `rules.js`
   chill seats, the band, chevrons and tether in `looks.js` / `view.js`, the
   merc disc and card, the tester's Hire a test merc. Tests:
   `tests/test-lms-mercs.html` (seats and leaves with you, never builds or
   mines or holds a prize, each stance by taps, Aid now, clock stops offline,
   beaten = out 10 min).
2. **Online**: the server runs the merc brain for merc seats in chill (the
   server already runs `createBots` for battle matches), the contract kept
   with the person (`gx.people`, carried on a jump and while offline), lobby
   message `merc` (hire, stance, dismiss; `sync.js` second number up),
   paid from the person's bank as a logged rules command (`RULES_VERSION`
   up). Tests: `server/test/mercs.test.js`, `tests/test-lms-mercs-online.html`.
3. **The Merc dock in the Aerie**: the dock as a 3D dot model on one of the
   Aerie's plates, the Merc page (roster, rank, contract, price, Hire). Needs
   the Aerie system in the galaxy, which is Wings step 3 (`LAYOUT` 5). If
   Mercs go first, this step brings the Aerie system with its dock and
   Wings step 3 adds the teleporter and halls to it (open question 4).

## Open questions for Phex

1. **Battle zones and the core**: mercs defend only (my pick), fight like a
   person, or stay out of them?
2. **How many**: one a person (my pick), or a second from a higher Wing level?
3. **Price**: resources from your own bank per hour of play (my pick), or a
   Wing bank / treasure-dust price?
4. **Order**: build the Aerie system with the Merc dock now (my pick), or
   wait for Wings step 3 and hire from home until then?
