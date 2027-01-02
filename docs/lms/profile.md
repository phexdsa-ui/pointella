# Points, badges, power and your profile

Step 3 of the [roadmap](roadmap.md), its first part (Chill only). Rules: `games/lms/points.js`. Page: `games/lms/points-view.js` (the
counters), `games/lms/profile.js` (the page). Test: `tests/test-lms-profile.html`, and two checks in `server/test/galaxy.test.js`.

## The counters under the clock

Phex, 2027-01-02: "under the clock but all going down". One column: Dot Coins, mission, exploration and team points
([mock-up](../mocks/lms/points-down.jpg)). Only where four rows find no room (on its side with the browser's bar) they stand two by two.
A tap opens the profile's Points tab. They are not there while the ship is still broken, while you watch another system, in battles and in Rift Breach. Upright, the line
that tells something for a moment lies over them: they fade meanwhile. While Future's card waits for your answer
(who wants to talk, [crew.md](crew.md)) they make room for it, whichever way the phone is held.

| Points | Where from | What for |
| --- | --- | --- |
| Dot Coins | opening a treasure: 10 common, 25 rare, 60 epic, 150 legendary, none for junk; 3 to 15 for a piece of junk Ivan sells ([market.md](market.md)) | the market, later |
| Mission | 24 to begin with, full at 48, one comes back every 60 minutes | missions for points ([missions.md](missions.md)) |
| Exploration | the same | discovering a system: 4 ([galaxy.md](galaxy.md), "Your map is your own"), scanning a planet or a moon: 2 ([planets.md](planets.md#scanning-built-rules-version-52)) |
| Team | events of the day, roadmap step 4 | later |

The numbers 24, 48 and 60 minutes are Phex's. The coins of a treasure are a choice for Phex to confirm. Points come back while you are
away too: the server keeps when you left (`gx.carryIn`), a phone offline keeps its own in `lms.points`.

**To give or take some**, only the server can: `match.g.grant(pid, kind, n)`, with a minus to take. It never goes below 0 and says
`{ ok: false }` then. It is a logged command, so every phone has it at the same moment; from a phone it is refused (`cleanArgs`).

## Badges

They show what you did and give no advantage (choice). Eleven, five levels each; they count from the day this is live.

| Badge | Counts |
| --- | --- |
| Monster hunter, Pirate bane | monsters, pirates: everyone who fought |
| Ace, Giant slayer | ships and motherships of other players |
| Miner | resources brought home |
| Treasure finder | treasures opened |
| Builder, Restorer | built or raised, ancient ruins repaired |
| Traveller, Pathfinder | jumps, systems found |
| Rally leader | rallies with somebody along |

You pick up to three for others to see; they stand on your commander's card when somebody taps your mothership. Names, levels and the
number are choices for Phex to confirm. A new badge is one entry in `BADGES` and where it counts in `deedsOf`.

## Power

One number to compare before a fight: every ship you have, 200 a ship level, 60 for each structure of yours that stands, and your gear:
30 for each point of what is fitted, 6 more a point for every level it grew. It is on the profile and on a plate on your frame's lower edge, as your level is on its corner (Phex was "not so happy" with it lying on the picture). The formula is a choice.

## The profile page

A card in [your own window](hud.md#your-own-window), or a tap on the counters. Phex: "the wing icon and name need to be prominent in the
profile", so the Wing has a banner in its crest's colour ([mock-up](../mocks/lms/profile-wing.jpg)); a tap on it opens the Wing page.
Tabs: Gear, Crew ([crew-gear.md](crew-gear.md)), Badges, Power, Points. Every size is checked in English and Russian, the two tabs of the crew
in English and German. On a narrow screen only the open tab shows its word.
