# Last Man Standing: events

Phex: "a mail / event system with friends, blacklist, ...", then "Yes, the rest of the plan". The numbers and rules
below are the plan's suggestions Phex took with that; what was added while building is marked as a **choice**.

| What | Where |
| --- | --- |
| Rules, answers, the start | `server/lms/events.js` (`EVENTS` holds the numbers) |
| Messages | `calendar` in `server/lms/match.js`, `net.calendar` in `games/lms/net.js` |
| Events for everybody | `games/lms/calendar.js`, `EVENTS` |
| The page | `games/lms/event-list.js`, a tab of the People page (`people-view.js`) |
| Tests | `server/test/events.test.js`, `tests/test-lms-events.html` |

The Aerie's board ([wings.md](wings.md), step 5) is something else: matches open right now. An event is a date.

## Three kinds

- **For everybody**: written in `EVENTS` and out with a release, like the news ([mail.md](mail.md)). `at` and `end` with
  `Date.UTC`, whose months count from 0. The list is empty until Phex wants one.
- **For the Wing**: its founder and stewards make them on the page: a name, a time, a place ("C25 512:488", or Here for
  the place you look at) and a few words. From 5 minutes to 60 days ahead, ten at a time, an hour long (**choices**).
  "Every week" opens next week's as soon as one is over, and everybody answers anew. The maker counts as coming. To change one, cancel it and make it anew (**choice**).
- **The Wing ranking**, every Monday at 00:00 UTC, stands there by itself.

## What it does

- Every event shows the time in the phone's own time zone and a countdown by the server's clock, then "on now". Its
  place is a key that takes you there ([coordinates.md](coordinates.md)).
- **Yes, Maybe, No**, changed as often as you like. The Wing sees who comes by name; an event for everybody shows only
  the numbers. The tab's count and the Mail disc's dot say how many wait for your answer.
- **Half an hour before**, those who said Yes or Maybe get a mail and the pill (**choice**).
- **When it starts**, those who said Yes get a mail and, while playing, a pill over the map. A server that slept through
  the start by more than 15 minutes calls nobody (**choice**).
- **Invite** brings a friend to an event, by mail, also from another Wing or team. Friends only, 20 an hour (**choice**).
- **Cancel** (founder, stewards) takes a second tap and writes to whoever said Yes or Maybe.
- **Joining a match** still goes through the Aerie: an event with `aerie: true` has a key that takes you there.
- A Wing event by someone you blocked does not show ([friends.md](friends.md)).
- An event goes from the server when it is over, with its answers. Delete my data takes a person's answers and the
  events they made along.
