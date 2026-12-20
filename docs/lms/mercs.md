# Mercs: hired wingmate bots in the chill galaxy (plan)

**Phex** (2026-12-20), asked whether chill should have bots: "that sounds
like a task of its own. called mercs. belongs in the aerie". This is the
plan; nothing is built. Everything not quoted from Phex is a **choice** made
while planning, for Phex to confirm or change.

Mock: [../mocks/lms/mercs.jpg](../mocks/lms/mercs.jpg) (page in the project
files, `lms/mercs/mock.html`).

![Mercs](../mocks/lms/mercs.jpg)

## Phex's answers (2026-12-20)

**Phex**: "price is own resources. i see up to 3 mercs. but we got to talk
about their uses. i kinda think they shouldnt be pre specialised but simply
asaignable to tasks. though their use time should be limited in form of
having no simple ship regeneration. you call them for a mission, they leave
after (or get destroyed) and are 10 minutes gone to recover".

So the first draft (three fixed roles, a contract by the hour, a merc that
follows you all the time) is replaced by **crews you call for missions**.
The mock still shows the first draft; it is redrawn once the uses are
settled.

## The idea in one line

A merc is a hired crew: a bot mothership with fleets that you **call for one
mission**. It comes, does that task, and leaves when it is done or beaten;
then it is **10 minutes gone** to recover (Phex). It never regrows ships on
its own, so what it loses, you pay for. The chill galaxy stays a world of
people: a merc only exists while it is on your mission.

## Where you hire them: the Merc dock

- One of the Aerie's empty build plates ([wings.md](wings.md), "the Aerie")
  becomes the **Merc dock** (**choice**): a long pier off the great ring with
  six berths, a merc mothership moored at each.
- **Up to 3 crews** a person (Phex: "i see up to 3 mercs").
- **The roster**: six captains a day, drawn from the day's seed, the same for
  the whole team (**choice**). Each has a name from a word list ("Old Brass",
  "Vesper", "Kettle", ...) and a look. **No roles** (Phex: "shouldnt be pre
  specialised"): any crew takes any mission.
- Hiring works **only at the dock** (Phex: "belongs in the aerie"): a crew,
  once hired, is yours and can be called from anywhere in the chill galaxy.
  Hiring one costs ore 300, energy 200 (**choice**), from your own bank
  (Phex: "price is own resources"). Letting a crew go frees the slot (no
  refund).

## Calling a crew: a mission

From the merc disc, pick a crew, a **mission** and its target, and the
**ships** it brings (the five fleets' types, as in the setup; each mission
suggests a mix, **choice**). The crew teleports in by you (or by the target,
for a guard) and starts.

Missions (**choice**, the list Phex wants to talk about):

| Mission | Target | What it does | Ends when |
|---|---|---|---|
| **Hunt** | a monster or a lair | attacks it, with you or alone | it is dead |
| **Guard** | a spot, a structure, a build site | stays and fights whatever comes within 900 | 5 minutes are up |
| **Escort** | you, or a hauler or convoy of yours | flies with it and fights what attacks it | it arrives, or 5 minutes |
| **Break the raid** | a pirate raid in your system | goes for the raiders before they reach your things | the raid is over |
| **Aid** | your mothership's current fight | every fleet into that fight at once | the fight ends |

- A crew on a mission fights only by that mission: it never builds, mines,
  hauls, repairs ruins, opens gates, finds systems, holds a prize or counts
  for the war score (**choice**). What it kills drops loot for you.
- **Leaving** (Phex: "they leave after"): when the mission ends, the crew
  warps out to the dock. You can call it off early from the disc.
- **Beaten** (Phex: "or get destroyed"): its mothership is beaten or its last
  ship is gone; it limps back to the dock.
- **Recovery** (Phex: "10 minutes gone to recover"): after any mission, done
  or beaten, the crew is gone 10 minutes before it can be called again.
- **Several at once**: your three crews can be on three missions at the same
  time, each with its own clock.
- **You leave**: if you jump away or go offline, your crews end their
  missions and warp out (a sleeping system stays asleep).

## Ships and price: no regeneration

Phex: "having no simple ship regeneration".

- A crew's ships are only what you give it. Lost ships are gone; ships that
  come back stay with the crew for the next call (**choice**).
- **Calling** costs only the ships the crew is missing to the load you pick,
  from your own bank (**choice**): per ship ore 2 × its value, energy 1 ×
  its value (Darts 1, Lances 2, Wards 3: a full load of 100 Lances from empty
  costs ore 400, energy 200). So a crew that comes back whole is free to call
  again; one that lost everything costs a full load.
- Up to 5 fleets of 20 ships (a person's full fleets), **choice**.
- **Experience** (**choice**): a crew grows with missions done: amber
  chevron dots on its band at 5, 15 and 40 missions, each +10% hull; at the
  third it gets a flagship you pick.

## Limits

- **Up to 3 crews** a person (Phex).
- **Only in the chill galaxy**: home, the island, the wilds, battle zones and
  the core (battle zones: open question below). Not in Battle or Rift Breach
  matches (they have their own bots) and not in events from the Aerie's
  event board.
- **Only where you are**: a crew takes a seat on your team in your system for
  its mission and leaves it after. A merc's seat never blocks a person (the
  chill world adds a seat when all are taken, `g.addSeat`) and does not count
  when a newcomer is put on the team with the fewest people.

## How it looks

- Other players see a crew as a mothership in your team's colour (Phex's
  Wings rule: the team colour stays the main colour) with a **contract
  band** round it (steel dots with amber ticks), its chevrons, and a label
  "Old Brass · Phex's crew". When it is further than 600 from you, a dotted
  tether of fading dots points toward you.
- On the target: the mission's icon and its clock, in your team's colour.
- **The merc disc** (draft icon `merc`): your three crews as three discs
  (ready, on a mission with its clock, or recovering with the 10-minute
  ring), then mission, target and ships, then **Call**.

## Tester tools

- In a chill world of your own (offline) there is no Aerie: the Tester tab
  gets **Hire a test merc** (no price, no recovery wait), so the
  merc's brain can be tried alone. **Call bot aid** counts your crews too (as an Aid mission).

## How it would be built (after Phex's go)

1. **Rules and brain, offline**: `games/lms/mercs.js` (`MERC` numbers,
   missions, the ships' price, recovery), a mission brain in `bots.js`
   (hunt, guard, escort, raid, aid; leave when done), the seat (`p.merc` =
   owner, no reserve, no replenish) in `rules.js` chill seats, the band,
   chevrons and tether in `looks.js` / `view.js`, the merc disc, the
   tester's Hire a test merc. Tests: `tests/test-lms-mercs.html` (each
   mission by taps, ends and leaves, no new ships, 10-minute recovery, three
   crews at once, never builds or mines or holds a prize).
2. **Online**: the server runs the mission brain for merc seats in chill
   (it already runs `createBots` for battle matches), the crews kept with
   the person (`gx.people`: ships, missions done, recovering until), lobby
   message `merc` (hire, call, call off; `sync.js` second number up), paid
   from the person's bank as a logged rules command (`RULES_VERSION` up).
   Tests: `server/test/mercs.test.js`, `tests/test-lms-mercs-online.html`.
3. **The Merc dock in the Aerie**: the dock as a 3D dot model on one of the
   Aerie's plates, the hiring page (roster, price, Hire). Needs the Aerie
   system in the galaxy, which is Wings step 3 (`LAYOUT` 5). If Mercs go
   first, this step brings the Aerie system with its dock and Wings step 3
   adds the teleporter and halls to it (open question 4).

## Open questions for Phex

1. ~~Price~~: **Phex**: own resources.
2. ~~How many~~: **Phex**: up to 3.
3. **The missions**: Hunt, Guard, Escort, Break the raid, Aid (above): the
   right list? Anything to add (e.g. clear a lair's guards before you mine,
   take a prize in a battle zone)?
4. **Ships**: you pay to refill what a crew lost, ships that come back stay
   (my pick), or every call pays a full new load?
5. **Battle zones and the core**: crews only defend there (my pick), take
   missions like anywhere, or stay out?
6. **Order**: build the Aerie system with the Merc dock now (my pick), or
   wait for Wings step 3?
