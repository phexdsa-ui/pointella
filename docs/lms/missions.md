# Last Man Standing: missions

Planned with Phex on 2027-01-02, built in steps. Chill only. Everything here is a **choice** unless it has Phex's words.

## Daily missions (built)

Phex: "i always hated hard caps for daily missions. they should start from the first login and last 24 hours. at 00:00 the next set can arive.
so players arent forced to finish the first set before 00:00".

- A **set** starts with your first login of a day and lasts 24 hours. From 00:00 UTC the next one runs beside it. What you do counts for the
  older set first, and what is over goes to the next.
- **Five tasks:** feed 2 whales ([whales.md](whales.md)), bring home 300 resources, talk to someone aboard ([crew.md](crew.md); a story heard again
  counts), and two drawn of: beat 3 pirates, scan a planet ([planets.md](planets.md)), build or repair something, visit a fair, help a teammate (join a
  rally, or repair something of theirs).
- **Rewards come at once**, nothing to collect: any three bring 30 Dot Coins, all five a treasure and 20 more.
- **Where:** the Overview's first tab, Missions. It opens there until you pick a tab, or on Fleets when some are out. Missions are not in the number of
  what runs.
- Rules: `games/lms/missions.js` (the same for server and phone). The server keeps each player's sets (`gx.people`: `missions`) and gives by
  `g.grant`; without a server the phone does (`games/lms/missions-host.js`, `lms.missions`). Tests: `server/test/missions.test.js`,
  `tests/test-lms-missions.html`.

## Missions for points (built)

Phex: "maybe we need also a daily elite and a weekly legendary mission"; "paying is right. i want people to pay in or join to help"; and about
strength: "get your team organised. most are barriers meant to be beaten". So the level alone says how strong a monster is, never who takes part.

| | Cost | For the payers | Level | Meant for |
| --- | --- | --- | --- | --- |
| Simple, one a day | 4 mission points | 1 treasure, 60 XP | 3 + 0.6 a ship level | one player |
| Hard, two a day | 8 | 2 treasures, 120 XP | 6 above that | two |
| Elite, one a day | 12 | 1 epic treasure for sure, 200 XP | 16 above | about three |
| Legendary, one a week | 24 | 1 legendary treasure for sure, 600 XP | 30 | five or more |

- The day's four are open for 24 hours, like the set beside them; the legend for seven days from your first login of the week (Monday 00:00 UTC). It is
  the same monster for everybody.
- **Calling:** whoever starts one pays, and its monster comes to the system they are in, near their mothership. Not at a fair or the Aerie, six at
  most in one system. Paid once, it can be called again, or brought along to another system unless somebody is fighting it.
- **Helping:** teammates fight along for free and get the monster's normal treasure, as always. Who pays in too gets the same reward as the one who
  started it, also when they are not there at the end: it waits for their next login.
- **Wounds:** the legend keeps them between tries. The others heal like every monster.
- **Where:** the Missions page (`games/lms/missions-view.js`), from "All missions" in the Overview; called monsters stand in the Overview with a Go key
  and have a ring and their name on the map. A key with a price asks once more before it takes the points.
- **Strength** (`strengthOf`): measured with new players without gear, all five fleets sent once. Level 4 and 8 fall to one, level 10 only just does not
  fall to one and does to two (25 s), level 18 to two (32 to 52 s) or three (20 to 32 s), level 26 to four; five take about 40% of the level 30 legend in one go.
- Rules: `games/lms/jobs.js` (`g.job`, `g.jobOff`; no phone may send them, only the server calls them). Tests: `server/test/jobs.test.js`,
  `tests/test-lms-missions.html`.

Later: missions against pirates come with the Pirate Hunt, a weekly card after the progress missions.

Later: small talk of the crew that changes with what you did that day (Phex: "yes"), so talking stays fresh when all stories are told.
