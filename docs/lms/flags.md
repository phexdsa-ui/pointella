# Last Man Standing: flags on the map

Phex: "we need flags (positional marker) of different kinds" ([roadmap](roadmap.md), feature 3). Picked from the mock-ups
[flags](../mocks/lms/flags.jpg), [rally](../mocks/lms/flags-rally.jpg) and [together](../mocks/lms/flags-together.jpg): "Build it all" (2026-12-29).
In the code a flag on the map is a *mark*; `FLAGS` are the flagships.

| What | Where |
| --- | --- |
| The rules: who plants what, how long, who takes it down | `games/lms/marks.js` (`MARK` holds the numbers) |
| Drawing, the ring, the see-through flag, an event's time | `games/lms/marks-view.js` |
| Messages `plant`, `unplant`, `claim` | `games/lms/sync.js` |
| Tests | `server/test/flags.test.js`, `tests/test-lms-flags.html` |

## The kinds

| Flag | Colour | Who sees it | How long | Where |
| --- | --- | --- | --- | --- |
| My flag | mint | only you, on this phone | until you take it down; in a battle until it ends | anywhere |
| Event | amber | your team, only in Chill | until half an hour after its start, three a team | anywhere |
| Teleport here | sky | your team | 10 min, nine a team | anywhere |
| Primary target | red | your team | 3 min, one a team: a new one takes its place | on an enemy, a monster or a pirate; moves along |
| Defend | blue | your team | 5 min, three a team | on a station or structure of the team (moves along), or anywhere |

Phex: "defense is usually associated with a blue flag". The other colours, all times and numbers are **choices**.

- **My flag** is a kept place ([coordinates.md](coordinates.md)): Keep on a spot's card plants one, a name given there stands over it.
- **Event**: "per event, with a timer activateable before the event launches", "starts in is usually starts at - it can be a countdown shown too".
  You pick what it is (`MARK_EVENTS`; the roadmap's own events join that list), the day and the time, in quarters of an hour, up to 7 days
  ahead. The flag says your time, UTC and the countdown; at the start everyone of the team in that system gets a word on the screen. The
  start goes over the wire as a time of day and the server counts the seconds, so a phone with a wrong clock ends no flag early. A system that
  sleeps keeps its event flags.
- **Teleport here** ("+ player number") reads as numbered places: tap one and take it, then Teleport puts the see-through station there. The flag
  shows who has it, else "free". One place a player. When its owner has landed there, it goes.
- **Primary target** and **Defend** go when what they stand on is gone.

## Planting and tapping

- The **Flag** key among the Actions, or on a spot's card (hold the map), opens one ring with all kinds. Then a see-through flag: drag it, or tap
  where it goes, and "Plant it". A target or Defend snaps onto the nearest thing it can stand on.
- A tap on a flag, its cloth or its foot, opens its ring. **The second tap does what the flag is for** (Phex: "if i tap a flag its default action
  should be clear matching the flag"), the big disc of the ring: Rally joins, Primary target attacks, Defend sends fleets there, Teleport here
  takes the place, then teleports; My flag and Event fly there. With no fleet picked, Rally, Primary target and Defend take all free ones, the
  others ask for one (**choice**). The ring also has take it down, for your own.
- You take down your own. One whose planter has left, or is beaten, anyone in the team can (**choice**).
- A time that runs out races down in hundredths ([hud.md](hud.md#the-time-of-day)).
- A teammate's new flag is a line in the chat with the way there; all flags you see are in the Overview and, small, on the minimap.

## Who set them, and how many

Phex (2026-12-30): "flags need to be available in the overview in categories who set them. and i guess there must be a limit".

**In the Overview** ([hud.md](hud.md#the-overview)) they are four groups in a battle (**choice**; in Chill [by Wing](#by-wing)), each row with its time and Go:

| Group | What | At its right |
| --- | --- | --- |
| Your flags | what you planted for the team | how many of your five |
| Rally leaders' flags | from teammates with the badge, the name before each | |
| Your team's flags | from everyone else in the team, the name before each | |
| Only you see these | My flags of this system or battle; they count nowhere as running | how many of this phone's 30, in all systems |

**The limits** (**choice**; `MARK` and `MARK_EACH` in `marks.js`), at once:

| | Event | Teleport here | Primary target | Defend | Rally | Together |
| --- | --- | --- | --- | --- | --- | --- |
| One player | 1 | 5 | 1 | 2 | 1 | 5 |
| The team | 3 | 9 | 1 | 3 | 2 | |

A flag that ends or is taken down makes room at once. At the limit the ring says so when you pick the kind, before anything is dragged. Of My flags
the phone keeps 30, and the 31st is refused: before, the oldest went without a word.

## By Wing

Phex (2026-12-30): "flags should also be split upon "wing" (thats "you" and wing member flags) anf team. the team is huge and needs to be
collapsed inside per wing. also a personal favorite partner wing should be selectable and be pinned at the top". In Chill, so where there are
Wings, Flags has two tabs of its own instead of the four groups; a battle outside the galaxy keeps the four.

- **Wing**: You (with the count of your five), your Wing's (its tag, each with the name of who set it), and Only you.
- **Team**: everyone else, one fold for each Wing with a flag here: its crest, tag (with the faction's letter, [wings.md](wings.md)) and name, the kinds of its flags while shut, how many. The one
  with the most comes first, those without a tag last (**choice**; everyone without a Wing is in the Fledglings, [wings.md](wings.md#the-games-own-two-wings)). All are shut until you tap them; one alone is open (**choice**). A rally
  leader has the badge behind the name, and a rally stands first in its group (**choice**).
- **The partner Wing**: the star beside a fold, or in the Wing page's list, pins that Wing: it stands at the top of Team, open, also while it has
  no flag. One at a time (**choice**); the star again unpins it. It is yours alone, kept on this phone (`games/lms/partner.js`), follows the
  Wing's new name, and is not shown once that Wing is gone or its name is hidden. The other Wing hears nothing of it (**choice**).

Tests: `tests/test-lms-flags-wings.html`.

## Many players

Phex (2026-12-30): "how would flags look like if there are many players". Tried with 30 in a team, 20 of them (100 fleets) in one rally, and all 18
flags a team can have. Everything here is a **choice**:

- **Flags of one kind that stand close** (`NEAR`, 58 px between their feet) are one flag with their number at its corner; Teleport here also says
  how many are free. A tap goes near enough to see each; when they stand on one spot it takes one of them. The flag in hand is always itself.
- **Words only where there is room** (`roomFor`): the more pressing flag speaks first (Rally, Primary target, Defend, Event, Teleport here, My
  flag). One without room for all keeps its time, a rally its players and fleets, else only the cloth.
- **A rally of more than ten fleets from afar** (`CROWD` in `rally-view.js`): only your own keep their lilac rings, and one large ring goes round
  all that are in their place.
- **In the Overview** a group's teleport places are one row, "9 teleport places, 3 free", with the time of the first that ends; Go shows them all.
  The tab still counts each.

## Together: your own formation flight

Phex: "Own formation flight - just for yourself so your fleets don't scatter. Enable/Disable and as move order on the ring. same rule for
breaking formation". `games/lms/formation.js`; tests `server/test/formation.test.js`, `tests/test-lms-together.html`.

- **The switch** Together stands beside Speed, Home and All, lit mint when on: then every order to two or more fleets is flown in formation. The
  phone remembers it. **The key** Together on the move ring is for one order.
- **The wedge**: the Ward in front, Lances behind it, Darts on the wings (**choice**). Its middle flies round the rocks at the slowest fleet's
  speed; the others catch up, and it waits for them a little (12 s at most, **choice**), so a fleet that cannot come holds nobody up.
- At a spot of the map they stop in the wedge. At an enemy they let go 560 units before it and arrive at the same speed.
- **Breaking it**: any order to fleets in a formation, the same target again too, takes them out of it, at full speed. The one after that forms
  again when the switch is on. Speed on all of them speeds the whole wedge up.
- Home is always each at its own speed (**choice**).

## Rally: one attack of many players

Phex: "formation rally points for battles - lasting only for some time. players joining a rally flag will form fleets moving in formation. a
player with a rally badge can issue an attack. all will see it. fleets will start moving in 5s or when all have clicked - and fly at same
speed. any 2nd attack command on the same target or a move / attack on another will let that player break formation and fly at full speed".
`games/lms/rally.js` (rules), `rally-view.js` (the bar and the map); tests `server/test/rally.test.js`, `tests/test-lms-rally.html`.

1. **The flag**: Flag, Rally, on any spot. Anyone in the team plants it, it stands 10 minutes, two a team (**choice**).
2. **Join**: a double tap on the flag, or picked fleets sent to within 200 units of it (**choice**): then only these. Your free fleets fly to your own place there: every player a wedge of five, the wedges side by side.
   One rally a player. "Send the rest" brings fleets that were busy. An order of your own before the start takes those fleets out again.
   They are not idle there (Phex: "the fleets are at place in the rally. that is not idle. needs to be visualised at the fleets and at the flag
   (number of players + fleets)"): their discs, the Overview and the 3D fight's list say "Flying to the rally" and "At the rally" with the
   rally's flag; on the map a lilac half ring runs round a fleet on its way and closes, with a tick, in its place. Under the flag's time stand the
   players and the fleets, "7 / 10" while three still fly.
3. **The bar** under the orders: how long the flag stands, how many are in. A tap opens who is in, the leader first by their badge, who is
   still on the way, and Leave.
4. **The order**: in the rally, a leader's tap on an enemy, a monster or a pirate has Rally attack on top of the ring (no fleets need to be
   picked) and Only me beside it. The whole team sees a red way of dots, a ring on the target, the count and a line in the chat.
5. **The start**: after 5 s, or at once when everyone in it has tapped Go. Whoever ordered it has Stop instead (**choice**). A target that is
   gone calls it off; the flag stands on. When it starts the flag is gone.
6. **The flight**: one formation at the slowest fleet's speed; the bar has the time and **Break away**. Any order of your own does the same.

### The rally leader's badge

Phex: "that's a badge which has to be earned in game later. testers can have it now, players get it only if they set a flag for this flag".

- Testers have it ([testers.md](testers.md)), online and in a game of their own.
- Anyone else: the server's `LEADERS`, a list of names with their numbers or public ids (`LEADERS=Ann #4821,Bob #1234`). On the players'
  server that is a line in the service's settings file ([lms-vps.md](../lms-vps.md)) and a restart. No phone can give it to itself.
- Earning it in the game comes later; `g.leader(pid, on)` is the one place that sets it.

Bots of your team in a battle join a person's rally when it is near (three at most) and are ready at once (**choice**), so it can be tried alone.
