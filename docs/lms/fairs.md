# The four fairs

Amusement sectors in Last Man Standing's Chill galaxy. Phex: "i want 4 indepent factions with their own sectors, at the edges of the map, one each
between the player teams", "they offer amusement. thats where the minigames are hosted. they have "fun" planets and systems but there will come
more". Phex picked "One attraction each" and said "go" to the plan's other suggestions. This is step 2 of the four factions; step 1 was [the Depot](depot.md).

| Fair | Between | What you play there | Host | Its own systems |
| --- | --- | --- | --- | --- |
| **Arena** | Mint, Rose | [Brawl](../brawl.md) | Bärchen | The Glove, The Bell, The Trophy |
| **Racing** | Rose, Amber | [Gate Racer](../gate-racer.md) | Nyx | The Rim (blue), Whale Road (turquoise), The Maw (red) |
| **Market** | Amber, Lilac | [Relic dealer](../relic.md) | Ivan | The Lucky Coin, The Crate, Rubber Duck |
| **Stadium** | Lilac, Mint | [the dice table](../dice-table.md) | Vesper | The Big Die, Disco Ball, The Doughnut |

*The names, looks, icons and what stands where are choices made while building: Phex picks from pictures.* All of it is one list, `FAIRS` in
`games/lms/fairs.js`.

## Rules

- **Eight systems each** (`LAYOUT` 7, 540 in all, ids 508 on), behind the battle zones at the edge. The first is the hub with the station, three have
  a thing of the fair's own, four a toy (balloon, lolly, ice cream, carousel) and are free for more.
- **Found from the start** by every team: they stand on everyone's map (choice).
- **Calm**: no fights, no monsters, no pirates, and nobody builds (`playOf` in `zones.js`, `spot()` in `build.js`).
- **The ferry** (`ferryOf` in `travel.js`): free from an Aerie to any system of any fair, between fairs, and home to your own Aerie. No lane leads
  there, so there is no other way and nobody can shut it.
- **Nothing is lost**: a galaxy kept from before (`LAYOUT` 6, on the server's disk or on a phone) is taken over with its buildings, banks,
  people and finds (`TAKES` in `galaxy.js`), because the first 508 systems keep their numbers. A new layout that keeps the numbers adds itself there.
- Numbers ([coordinates.md](coordinates.md)): `FA`, `FR`, `FM`, `FS`, each 00 (the hub) to 07.

## On the screen

- **On the map** a fair's border is a string of coloured lights that run round it (`drawBulbs`), like at a fairground; in 3D and in the Galaxy
  designer too. A fair has no team's colour.
- **In the system** its station or thing stands where a Wing's hall stands, in dots, as a building does (`fair-art.js`), also in the
  [3D view](system-3d.md).
- **The disc** that is the Aerie's in your Aerie is the fair's at a fair. It opens the board (`fair-view.js`): the host with a line, the game, the
  ferry, the way home. A tap on the station opens it too.
- **The Aerie's board** has the ferry's row in place of its Brawl row, a key to each fair. Brawl is at the Arena now.
- **A game** opens full screen over the map (`fair-doors.js`, the page with `?in=lms`): you stay online, its close key leads back to the board.

## A game or a thing more

- A game: an entry in its fair's `games`, its page in `PAGES` in `fair-doors.js`. The page shows a close key with `?in=lms` and posts
  `{ <id>: 'leave' }` to its parent. For the app: the page's files (`android/lms/build.gradle.kts`, [game-apps.md](../game-apps.md)).
- A thing to look at: its dots in `M` in `fair-art.js`, its place in `places`.

## Later

In the plan's order: the race for real ("yes i want that racing game being visible for real. each color a system and the fleets jumping"), the market
(needs Dot Coins, [roadmap.md](roadmap.md)), the arena online, Rift Breach to watch ("maybe we can even host rift there to watch").

Tests: `tests/test-lms-fairs.html` (touches, a real galaxy on a made-up socket), `server/test/fairs.test.js` (where they lie, the ferry, the
takeover of an older galaxy).
