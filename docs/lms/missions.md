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

Later: small talk of the crew that changes with what you did that day (Phex: "yes"), so talking stays fresh when all stories are told.
