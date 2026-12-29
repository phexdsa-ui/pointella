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
- A tap on a flag's **cloth** opens its ring: fly there or attack with the picked fleets, take the place, take it down. The ground under it stays
  the map's, so fleets can be sent there as always.
- You take down your own. One whose planter has left, or is beaten, anyone in the team can (**choice**).
- A time that runs out races down in hundredths ([hud.md](hud.md#the-time-of-day)).
- A teammate's new flag is a line in the chat with the way there; all of the team's are in the Overview and, small, on the minimap.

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
