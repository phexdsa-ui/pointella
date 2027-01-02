# Your command crew, its gear, ranks and flagships

Step 3 of the [roadmap](roadmap.md), its last part (Chill only). Rules: `games/lms/staff.js` (crew), `fittings.js`
(gear), `ranks.js`, `flagships.js`. Page: `staff-view.js`, `staff.css`, two tabs of the [profile](profile.md). Keys: `skills-view.js`. Tests:
`tests/test-lms-staff.html` (rules), `tests/test-lms-crew-page.html` (with touches). **Choice** marks what Phex has not confirmed.

The idea in one line, in Phex's words: "not direct stat bonus but outfitting points which will upgrade rooms or ships with gear [...] the
outfitting gives the stats". The commander's trees give points, points fit gear, gear gives the numbers.

## Who serves

- All eleven characters live aboard from the start (stories and talks go on as before, [crew.md](crew.md)). Phex: one simple mission each
  "to unlock their commanding skill". Ivan, Spike and Nyx are ready at once, repairing the ship is Nova's mission (**choice**); the other
  missions are `MISSIONS`, one at a time, in any order.
- One is **commander**, the others take the chairs of the bridge, which open at ship level 3, 6, 9 and 14.
- Everyone has a **level of their own**, by XP, never above the ship's. The commander gets all you earn, a seat half (**choice**). Who is
  more than two levels behind the ship learns faster, 25% for each level more (Phex's rule, the quarter is a choice).
- The ship takes about three months to level 15 (Phex: "3 sounds fine. we will add more levels after the alpha"): never build as if 15
  were the end.

## The trees

Three for each character, 3, 3 and 3 skills: War (crew level 4, 8, 12), Work (3, 7, 11), Travel (2, 6, 10). Each skill gives 2, 3 or 4
outfitting points for one place. From an outer skill two of the next line are open, from the middle one all three; no bonus for sticking.
Every place comes once in every line, so nine points, a full place, can always be walked straight down.

The last line, at crew level 15, is one of **two skills only this character has** (`UNIQUE`). The same two are what they bring in a seat,
the first from rank Proven, the second from Veteran (**choice**). No skill gives a fleet more and none takes away anybody's warning (Phex).

Picking again: free once a week for the whole crew together, sooner 400 Dot Coins, double for each one more in that week (the price is a
choice; Phex: "it got to be expensive"). Docked only.

| Who | The two skills |
| --- | --- |
| Nova | Big Torque: the mothership repairs itself in a fight · Spare parts: a beaten fleet starts again with a fifth of its ships |
| Ivan | Last stand: a fleet down to a tenth hits twice as hard · Duel: 10% stronger one against one |
| Marek | Clean retreat: no ships lost · Pincer: two fleets in one fight hit 5% harder |
| Rook | Farsight: the richest deposits and treasures are marked · Boarding: a beaten fleet leaves ore |
| Vesper | Last Word: a fallen fleet takes ships along · **Charm** |
| Jade | Failsafe: once a day a falling fleet is beamed home · Stray beam: one free teleport a day |
| Spike | **Loudmouth** · Encore: speed up twice in a row |
| Nyx | Keep Away: who attacks your mothership gets hurt · **Pull the plug** |
| Bärchen | **Third arm** · Honey barrel: ships near the mothership slowly heal |
| Delinda | Mindcrown: you see where enemy fleets go · Calm mind: monsters don't notice your miners |
| Doge | To the Moon: a quarter more Dot Coins in treasures · Diamond hands: once a day two treasures from a monster |

### The four you tap

Phex: "we got already placed for active combat skills. construction also has a button". So no button of their own:

| Skill | Key | Wait |
| --- | --- | --- |
| Charm: an enemy fleet holds its fire for 2 s | beside Fortify, and in a fight's keys | once a fight |
| Loudmouth: a monster turns to the fleet you choose | the same | 5 min |
| Pull the plug: an enemy fleet has no effect for 10 s | the same | 10 min |
| Third arm: the next two things you build need no logistics | ×2 on the build ring | 4 h |

One target: it goes there at once. More: the key waits for a tap on one, and a second tap on the key stops it. In a fight in 3D it goes to
the biggest fleet there. The [Overview](hud.md)'s tab Crew lists them with their waits, and when commander, gear and trees can change again.

Charm was 5 seconds in the plan. In bot fights one against one that left the winner 67% more ships, with 2 seconds 25%, and about
nothing with three fleets a side. Every other skill, and a ship full of the strongest gear, stays at 11% or less.

## Gear

Nine places (Darts, Lances, Wards, the mothership, bridge, hangar, refinery, engine room, observatory), three spots each, three pieces for
each spot: 81, for 1, 2 or 3 points. Rooms open with the ship's level. Phex on the numbers: "make them way smaller. add even levels to earn
on top after unlock. let them slowely grow".

| Costs | New | At level 10 | Needs |
| --- | --- | --- | --- |
| 1 point | 0.5% | 1.5% | |
| 2 points | 1% | 3% | rank Proven |
| 3 points | 1.5% | 4.5%, and takes 1% of something else | rank Veteran, and to be **found**: wardens, rare treasures |

- A piece grows while it is fitted, to level 10 in about three months. Found again: one level more. Command and logistics grow by whole ones.
- Everything for fights together stops at 15% (a safety limit, **choice**).
- Each commander keeps a set of their own; the levels belong to the pieces.
- It costs points only. Every number is in `GROW`, `WHOLE_AT`, `GEAR_NEED`.

## Changing it: dock, then wait

Phex: "switching be connected to a docking in the station", "i still want a cooldown". Your mothership docks at a station of your team in
this system, in a minute (key in the profile and on the station's page); a fight or a jump ends it. Then commander and seats change together,
once in 24 hours, and each place's gear once in 8 (times are a **choice**). Filling an empty spot or chair needs neither.

## Ranks

Rookie, Proven, Veteran, Elite, Legend: steel, mint, sky, lilac, amber, with one to five chevrons, because three of them are team colours
too. For the crew, each ship type and the mothership; cards take a soft fill of the colour ([mock-up](../mocks/lms/crew-ranks.jpg)).
Phex: every colour "needs to be connected to a find or a mission". The level (1, 4, 7, 10, 13) only opens a promotion:

| To | Crew | Ship types | Mothership | Flagships |
| --- | --- | --- | --- | --- |
| Proven | a talk | win 5 fights | build 3 | win 5 fights under it |
| Veteran | a mission of their own | their plans, from a pirate | an ancient ruin | a monster |
| Elite | find what they lost, in a treasure | 3 monsters | 20 jumps | its missing part, in a treasure |
| Legend | a Warden with them as commander | a Warden | a Warden with a teammate | a Warden |

Levels go on while a promotion is open. Finds are certain after a few tries. None needs a fight against players. What a rank opens: seat
skills and a quarter less waiting (Elite) for the crew; gear of 2 and 3 points, and half the price of the strongest (Elite), for ships and
rooms; command and logistics of your own ([own-things.md](own-things.md)) for the mothership. The deeds are a **choice**.

A Legend is gold on the map, for everybody: a golden trail behind a ship type's or a flagship's fleet, a golden shield dome.

## Flagships

Phex: "sounds good. but give it ranks based on level". The Gear tab has a second page for them. Each of the five has XP of its own, from the
fights it flies in, a level (never above the ship's) and a rank. What a rank brings (**choice**): each half a percent more damage for its
fleet, Proven an effect a tenth stronger, Veteran the choice of one of two ways, Elite that way stronger, Legend the golden trail.

| Flagship | One way (Veteran, Elite) | Or the other |
| --- | --- | --- |
| Bulwark | Fortress: takes 3%, 6% less on top | Light armour: 7% slower instead of 15%, then not at all |
| Jammer | Wide jam: a second fleet half of the time, then always | Long jam: 3 s, 5 s longer |
| Burster | Big blast: 5%, 10% more splash | Backfire: 10%, 20% of its damage also on the mothership its enemies defend |
| Shifter | Long shift: a quarter, half a second longer than the effect | First strike: strong against all for the first 1 s, 2 s |
| Piercer | Steel nose: 5%, 10% harder on its counter | Hull breaker: 10%, 20% harder on motherships |

The first pick works at once. The other way later needs the dock, and then 8 hours go by, as with a place's gear. A flagship's effect picked
up on the map stays the plain one.

In bot fights of equal fleets a Legend with its way, against a Rookie of the same kind, is worth at most about 10% more ships when it leads
all five fleets, and under 5% when it leads one. First strike (5 s in the draft) and Fortress (10%) were cut for that.

## One new part at a time

Each part is told of once, when it opens, in one line from Future (`staff-hints.js`), never over another hint or page.

## For who works on it

- Everything a player asks goes through one command, `g.crew(pid, m)`, cleaned by `cleanCrewAsk`. It is in the log, so every phone and the
  server agree; the state is `p.staff`, in save and load, and goes along with a jump (`travel.js`).
- `boonsOf(p)` is what it all gives, kept until something changes. Change `p.staff` only through `g.crew` or `g.staffXp`.
- A new character: a line each in `CREW`, `MISSIONS`, `UNIQUE` and `OWN` (`ranks.js`).
- Long words in other languages carry a soft hyphen, so a card breaks them in the right place.
