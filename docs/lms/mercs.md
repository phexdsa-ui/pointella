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

Then: "you raised the price quite a bit... i was fine with the hourly
rental model, just with breaks".

So the first draft's three fixed roles and the merc that follows you all the
time are gone; its **hourly rent** stays, and inside the rent a crew is
**called for missions with breaks** between them.
The mock shows this plan (the first draft's mock is in the project files,
`lms/mercs/mock-first-draft.html`).

## The idea in one line

A merc is a crew you **rent by the hour**: a bot mothership with fleets that
you **call for one mission** at a time. It comes, does that task, and leaves
when it is done or beaten; then it is **10 minutes gone** to recover (Phex).
It doesn't regrow ships during a mission. The chill galaxy stays a world of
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
  Rent is paid up front from your own bank (Phex: "price is own
  resources"), see "Rent" below.

## Calling a crew: a mission

From the merc disc, pick a crew, a **mission** and its target, and the
**ships** it brings (the five fleets' types, as in the setup; each mission
suggests a mix, **choice**). The crew teleports in by you (or by the target,
for a guard) and starts.

Missions (**Phex**: "the mission lists are fine, except of the time which
makes no sense. they do their job and cost time. you can send them home at
any time"):

| Mission | Target | What it does | Ends when |
|---|---|---|---|
| **Hunt** | a monster or a lair | attacks it, with you or alone | it is dead |
| **Guard** | a spot, a structure, a build site | stays and fights whatever comes within 900 | you send it home |
| **Escort** | you, or a hauler or convoy of yours | flies with it and fights what attacks it | it arrives, or you send it home |
| **Break the raid** | a pirate raid in your system | goes for the raiders before they reach your things | the raid is over |
| **Aid** | your mothership's current fight | every fleet into that fight at once | the fight ends |

- A crew on a mission fights only by that mission: it never builds, mines,
  hauls, repairs ruins, opens gates, finds systems, holds a prize or counts
  for the war score (**choice**). What it kills drops loot for you.
- **Leaving** (Phex: "they leave after"): when the mission ends, the crew
  warps out to the dock. You can **send it home** any time from the disc
  (Phex). No mission has a time limit: the rented hours are its cost.
- **Beaten** (Phex: "or get destroyed"): its mothership is beaten or its last
  ship is gone; it limps back to the dock.
- **Recovery** (Phex: "10 minutes gone to recover"): after any mission, done
  or beaten, the crew is gone 10 minutes before it can be called again.
- **Several at once**: your three crews can be on three missions at the same
  time, each with its own clock.
- **You leave**: if you jump away or go offline, your crews end their
  missions and warp out (a sleeping system stays asleep).

## Rent, ships and breaks

Phex: "i was fine with the hourly rental model, just with breaks" and
"having no simple ship regeneration".

| Rank | Strength | Rent an hour |
|---|---|---|
| **Rookie** | 5 fleets at 60% of a full fleet, hull 60% | ore 120, energy 80 |
| **Veteran** | as strong as a person's mothership (5 fleets of 20) | ore 240, energy 160, gas 40 |
| **Ace** | Veteran + hull 150% | ore 360, energy 240, gas 60, crystal 10 (your Wing at level 3) |

- The first draft's prices (**choice**). Rent 1 h, 3 h or 8 h; 3 h costs 2.5
  hours, 8 h costs 6. Nothing else is paid: no hire fee, no price per call.
- **The clock** counts play time: it runs while you are online in the chill
  galaxy, breaks included (**choice**: a break is part of what you rent, so
  the breaks are what limits its use), and stops while you are offline.
- **Ships**: a crew comes to each mission with full fleets of the types you
  pick. During a mission lost ships are gone, nothing regrows (Phex); the
  10-minute break fills it up again.
- **Dismiss** a crew any time: half of the unused time comes back.
- Rank chevrons (amber dots) on its band: 1 rookie, 2 veteran, 3 ace with a
  gold band.

## Limits

- **Up to 3 crews** a person (Phex).
- **Only in the chill galaxy, outside the battle zones and the core**
  (**Phex**: "no i dont think that they belong in any battle zones"): home,
  the island and the wilds. A crew can't be called there, and one on an
  escort warps home when you cross into a battle zone or the core. Not in Battle or Rift Breach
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

## Later: battle aid mercs

**Phex**: "maybe later we can add battle aid mercs. but thats a different
tier of guys". Not planned yet: a separate, higher tier of mercs for battle
zones and the core. These crews stay out of them.

## Tester tools

- In a chill world of your own (offline) there is no Aerie: the Tester tab
  gets **Hire a test merc** (no price, no recovery wait), so the
  merc's brain can be tried alone. **Call bot aid** counts your crews too (as an Aid mission).

## How it is built (Phex: "go", 2026-12-20)

1. **Rules and brain, offline** (**built**): `games/lms/mercs.js`
   (`MERC` numbers, missions, rent, ranks, the clock, breaks, the roster of
   the day `rosterOf`, and the crews' brain). The brain is part of the
   rules (**choice**): it gives orders with `g.send` like a person, once a
   second, so every copy of the game agrees without extra messages and the
   server needs no bot for it. Commands `g.rentMerc`, `g.callMerc`,
   `g.mercHome`, `g.dismissMerc`; a merc's seat is `p.merc = { owner, crew }`
   (no reserve, nothing regrows), a free merc seat `{ owner: -1 }` waits as
   an empty seat and goes back to people when one needs it. A merc's
   treasure and pirate loot go to its renter; it never counts for holding a
   prize. Saved in `g.save` / `g.load`; `RULES_VERSION` 26. Drawn in
   `view.js`: the contract band (steel dots, six amber ticks; amber for an
   Ace), the rank chevrons over it, "Kettle · your crew" under it, a tether
   of fading dots toward its renter past 600. The Mercs page
   (`games/lms/merc-view.js`), opened by the merc disc round your frame:
   each crew with its chevrons, rank, rent left, what it does now; a ready
   crew's five mission keys, Send home, Dismiss (tap twice). The tester's
   **Hire a test merc** (a free Veteran for an hour) and Call bot aid
   (your ready crews come on Aid).
   - **Targets for now** (**choice**, no picking on the map yet): Hunt the
     monster your fleets fight, else the nearest; Guard your team's
     station, else where your mothership is; Escort you; Break the raid and
     Aid need a raid or a fight of yours. A key that can't go now is dimmed
     and says why.
   - **Each mission's ships** (**choice**): Hunt mostly Lances, Guard mostly
     Wards, Escort Darts and Wards, Raid Darts, Aid a mix.
   - Chill monsters are made for groups: a lone crew rarely beats one alone
     (it gets beaten and takes its break). With you it helps.
   - Fixed on the way (a bug fix): a seat added when a chill world grows
     could not send its fleets (their ids were unknown to the rules).
   - Tests: `tests/test-lms-mercs.html` (renting, the five missions, no
     regrowth, the break, Send home, the clock, dismiss, battle zones, save
     and load, the page by taps).
   - Your frame's discs: since the name bar redesign they stand in a column
     under the frame, a second column once the first reaches the chat line.
2. **Online** (**built**): `rentMerc`, `callMerc`, `mercHome` and
   `dismissMerc` are rules commands like `send` (`sync.js` checks them,
   `VERSION` .20): the server logs them and every phone plays them. The
   crews' brain needs no server bot: it is part of the rules and runs on
   the server and every phone alike, so it uses the rules' own `send`,
   `addSeat` and `unseat` (handed over in `rules.js` before the server or a
   phone wraps them), never the logged ones.
   - **What a phone may not say**: a free test crew (only the Tester tab,
     offline), a captain's name not on the list, its own Wing level (the
     server puts it in: `wings.levelOf`, an Ace needs level 3).
   - **Your crews go with you** (**choice**: in the carry, `travel.js`
     `carryOf(p, T, g)`): a jump, going offline, a sealed copy of the
     galaxy. A crew on a mission warps out when you leave and its break
     starts; the rent and the break keep what is left; in the next system
     they get new ids (`g.seat` → `g.merc.arrive`, `g.unseat` →
     `g.merc.gone`). A carry from the network is checked (`cleanCarry`: 3
     at most, ranks and looks from the lists, 8 hours at most).
   - Tests: `server/test/mercs.test.js` (renting only in your Aerie, what a
     phone may not say, a mission on server and phone alike with nothing
     sent twice, crews through a jump, offline and a copy, the carry
     checked), `tests/test-lms-mercs-online.html` (the page with the real
     server code: into your Aerie, rent, Escort from the Mercs page, Send
     home, jump home with the crew).
3. **The Merc dock in the Aerie**: the dock as a 3D dot model on one of the
   Aerie's plates, the hiring page (roster, price, Hire). **Phex** chose
   that Mercs bring the Aerie; Wings step 3 adds the teleporter and halls
   to it. **Built: the Aerie system** (`LAYOUT` 5, [galaxy.md](galaxy.md)
   "The Aeries"): one a team, one lane south of home, calm, known from the
   start; in your own Aerie `g.dock` is your team and `g.rentMerc` works
   there only (`RULES_VERSION` 27). Tests: `tests/test-lms-galaxy.html`,
   the Aerie section of `tests/test-lms-mercs.html`,
   `server/test/galaxy.test.js`.
   **Built: the station and the Dock tab** (`RULES_VERSION` 28):
   - In your Aerie the rules put its great ring station out in the open
     (`g.station = { kind: 'aerie', team, x, y, r: 520 }`, from the seed).
     `games/lms/aerie-art.js` draws it as a dot model like the structures:
     a turning ring on spokes round a short spire with a blue core, five
     dark empty build plates on the ring (for Wings and later), and the
     Merc dock as a pier off the ring with six berths, a small mothership
     at each; "MERC DOCK" under it in Bungee (**choice**: the looks).
   - A tap on the station opens the Mercs page on its **Dock** tab (a tap
     on its middle even with fleets picked, **choice**, so fleets can
     still be sent round it). The Mercs page has two tabs in your Aerie:
     Dock and Mine (3/3).
   - The Dock: the day's six captains as cards (their mothership drawn in
     your team's colour; one already yours is dimmed), Rank (Rookie,
     Veteran, Ace with "lv 3": a tap without the Wing level says why),
     Hours (1, 3, 8), the price in resource colours, and "Rent Kettle ·
     3 h". Rent pays from your bank and shows your crews. A poor bank,
     3 crews or a captain already yours turn Rent off and say why.
     The roster: `rosterOf(galaxy seed × 4 + team, day)` on the phone
     (**choice**: the server does not check that a name is on today's
     roster, only that it is a captain's name).
   - Landscape phone: captains left (3 × 2), options and Rent right;
     narrow: one column that scrolls.
   - Tests: the Dock section of `tests/test-lms-mercs.html` (no Dock at
     home, the station in your Aerie, a tap on it opens the Dock, six
     captains, the Ace locked, price and Rent by taps, the captain taken,
     a poor bank).

## Open questions for Phex

1. ~~Price~~: **Phex**: own resources, hourly rent.
2. ~~How many~~: **Phex**: up to 3.
3. ~~The missions~~: **Phex**: the list is fine, no time limits, send home
   any time.
4. ~~Price model~~: **Phex**: the hourly rent of the first draft, with
   breaks (above).
5. ~~Battle zones and the core~~: **Phex**: mercs don't belong there.
6. ~~Order~~: **Phex** (card): Mercs bring the Aerie system with the Merc
   dock; Wings step 3 adds the teleporter and halls to it.

## The hot link to the dock

Phex: "mercs menu should get a hot link to the place". Away from your Merc dock the Mercs page has a
**Dock** key in its top row (the `merc-dock` dot icon): in your own Aerie the camera flies to the station
and the page turns to its Dock tab; anywhere else you jump to your Aerie (the galaxy's Visit / Jump, as
from the galaxy map) and, once there, the same. At the dock the key goes (the Dock tab is the place).
Tests: the Aerie section of `tests/test-lms-mercs.html`.
