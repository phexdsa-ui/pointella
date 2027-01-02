# What you build: your own, worn down, repaired

Step 3 of the [roadmap](roadmap.md), its second part (Chill only). Rules: `games/lms/build.js` (`OWN`, `DECAY`), `ranks.js`.
On the map: `build-view.js`. The page: `built-view.js` ([built.md](built.md)). The server: `server/lms/galaxy.js`, `match.js`.
Tests: `tests/test-lms-own-things.html`, `server/test/own-things.test.js`. Numbers marked **choice** are for Phex to confirm.

## Limits of your own

Phex, 2027-01-02: "i am kinda not happy with players limited due to the team in mining. they need own things to build too".

| | Counts on | Command | Logistics |
| --- | --- | --- | --- |
| Drill, solar array, gas reactor, turret | **your own**, in the whole galaxy | 3, one more with every rank | 2, one more with every rank, one for a station and for each shipyard of your team in that system |
| Station, shipyard, portal, what stands on planets, the veil anchor | **your team's**, in each system | as before ([economy.md](economy.md)) | as before |

- A rank is a ship level: 1, 4, 7, 10 and 13 (`RANK_AT`, a list that can grow). The numbers are a **choice**.
- Your convoys and drones count on the limits of what they fly for. Repaired ancient ones and the first solar array of the start count on none.
- Up to **three players** have a drill on one deposit, one each (Phex: yes). They share what is in it.
- What stood before this stays, also over the limit.
- Online the server counts what you have in other systems (`setFar`, every 5 s and when you arrive; no phone can send it).

## Everything wears down

Phex: "structures decay and need to be repaird". From full to nothing (agreed by Phex): your own in 2, 3 or 4 days at level 1, 2 or 3,
the team's in 7 days. It goes on in real time, also while a system sleeps. Repaired ancient ones and the first solar array stay as they are.

| Health | On the map | What it does |
| --- | --- | --- |
| over half | a green ring of dots, from 97% down | works as always |
| under half | amber ring, dimmer, a few sparks, "Half speed" | half the energy, digging and damage |
| under a quarter | coral ring that blinks, sparks, "Save it, keep it" (yours: "Repair it") | the same, and a teammate can take it over |
| being repaired | blue ring, dots running round, the seconds | |
| nothing | | falls apart, its place is free |

Phex: "those decay levels and the readyness need to be clearly visualised" ([mock-up](../mocks/lms/decay.jpg)). The sign stands only under
what is your team's, and close enough to see. A tap on it opens the structure's page (**choice**). The same over the system in 3D.

## Repair, and who keeps it

- Repair is as it was: 20 seconds, up to half of what was paid, by the damage, by anyone in the team.
- Phex: "make it health related so in combat zones repairing an attacked structure is worth it", "25% is right". **Under a quarter** of its
  health, a teammate who repairs it owns it from then on, if they have a free place of their own. Else, and above a quarter, it stays the
  owner's and the helper earns points for the ship's level: 0.4 of what the repair cost (**choice**).
- The team's structures never change hands, and no enemy can take one.
- **Repair all** (the wrench with a number on the Built page): everything of yours under 95%, in every system, the worst first, as far
  as your bank pays. Here it takes the 20 seconds, in a sleeping system it is whole at once. Offline: the system you are in.

## The mail

For who is not in that system: below half its health, again under 6 hours before it is gone (**choice**), when it fell apart, and when a
teammate saved it. Each is said once; several lines gather in one mail. Cards with keys and lists come with the mail part of the plan.

## For who works on it

- Health goes down in `b.tick` (awake) and in `gx.wear` (asleep; a record keeps `wore`, up to when it has). A record from before this starts
  on the day it is first read, so nothing is gone at once.
- "Under attack" on the Built page means: more health lost than wear explains.
- `payMend`, `mendFree`, `setFar` are commands only the server gives; they are in the log, so every copy of a game agrees.
