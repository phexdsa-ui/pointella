# The four fairs

Amusement sectors in Last Man Standing's Chill galaxy. Phex: "i want 4 indepent factions with their own sectors, at the edges of the map, one each
between the player teams", "they offer amusement. thats where the minigames are hosted. they have "fun" planets and systems but there will come
more". Phex picked "One attraction each" and said "go" to the plan's other suggestions. This is step 2 of the four factions; step 1 was [the Depot](depot.md).

| Fair | Between | What you play there | Host | Its own systems |
| --- | --- | --- | --- | --- |
| **Arena** | Mint, Rose | [Brawl](../brawl.md) | Bärchen | The Glove, The Bell, The Trophy |
| **Racing** | Rose, Amber | [Gate Racer](../gate-racer.md) | Nyx | The Rim (blue), Whale Road (turquoise), The Maw (red) |
| **Market** | Amber, Lilac | [Relic dealer](../relic.md) | Ivan | The Lucky Coin, The Crate, Rubber Duck |
| **Stadium** | Lilac, Mint | [Rift Breach](rift-breach.md) to watch, [the dice table](../dice-table.md) | Vesper | The Big Die, Disco Ball, The Doughnut |

Phex saw the names, hosts and looks in pictures on 2026-12-31: "fine". All of it is one list, `FAIRS` in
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

## The race for real

Phex: "yes i want that racing game being visible for real. each color a system and the fleets jumping", and "go" to the plan's step 3. Everything below
that Phex did not say is a choice.

- **One race for everybody, every five minutes** by the clock (`EVERY` in `games/race/meet.js`), three laps, about a minute and a half. Up to six people
  fly; the computer's pilots take the empty places, so it also runs with nobody in it. More than six: the rest have a place in the one after.
- **Each part of the track is a system of the Racing fair**: the Rim goes round its star and starts in the big gate, Whale Road and the Maw pass theirs
  and lead through the gate half way. A rift is a jump between two of them. The two side parts are shortcuts, so not every racer passes through them.
- **In a system** its course is a dotted line in its colour with gates and rifts, and each racer is a small fleet: its Dart and four that fly along, in
  the racer's colour, with the name. A ring of light opens where one jumps, at both ends. In the 3D view, too. Near the star stands the lap
  and who leads, or when the next race starts.
- **On the galaxy map** each racer is a light that runs round in its system, and a row of lights between two systems when it jumps. Not in the map's 3D step.
- **Racing's board**: Fly (the next race), Watch (the ferry to each of the three), Practise alone (the race as it was), the week's five best times.
- **Flying**: Gate Racer's page with `&meet=1`. You pick ship and colour and wait for the clock; a colour that is taken becomes another one. Eight seconds
  before the start all stand on the grid, people last. No pause: with the phone asleep or the line lost for three seconds the computer flies your ship until you are
  back. A race the computer helped in counts for no best time. Your own steps of the rivals stay with practice; here they always fly at their best.
- **The week's best times**: five people, each their best, from Monday (UTC), kept on the server's disk.

How it works: each phone flies its own ship and says eight times a second where it is; the server flies the computer's pilots, by the same rules, and sends all
six places ten times a second to who flies and twice a second to who looks (the fair's systems and the open galaxy map; nobody else gets anything). It runs
beside the galaxy's rules: nothing of it is in a match's state. A report that no ship could make (faster than the best flight, a lap too many) is not taken.

| File | What |
| --- | --- |
| `games/race/meet.js` | the race for everybody (server), and the follower of it (phones) |
| `games/race/crew.js` | the pilots, colours and ships |
| `games/lms/race-live.js` | the course laid into the systems, the fleets on it, the lights on the galaxy map |
| `games/lms/race-host.js` | when this phone listens, the board's rows, the door to the page |

With no server (Chill offline) the same race of the clock runs on the phone. Messages: `race` in `server/lms/match.js` and `net.js`.

## The Arena online

Brawl against people ([brawl.md](../brawl.md#online) has the fight itself). Step 5 of the plan. Choices:

- **The Arena's board** (`games/lms/arena-host.js`): the Brawl cup on Sundays ([brawl.md](../brawl.md#the-cup)), Fight somebody (and who waits), Watch with up to four running fights, a key each with names and rounds, the
  week's most wins, and Brawl against the computer as before. With no server only the last one.
- You can only fight and watch at the Arena; the ferry goes there. The phone hears who waits and fights only while it is in that fair.
- Nobody in the rest of the galaxy is told that somebody waits.

## Rift Breach to watch

Phex: "maybe we can even host rift there to watch", and "go" to it as the plan's last step. The 30 seconds were in the plan; the rest are choices.

- **The Stadium's board** (`games/lms/stand-host.js`): up to four running matches with who plays, anchors and minutes left, a key to watch each, then the
  house match. A match stands on it from half a minute after its start to its end, while somebody plays in it or looks on. A room with a code never does: who plays by a code plays among friends.
- **Everything is 30 seconds old** (`LATE_S` in `server/lms/stand.js`), the numbers on the board too (they change every 15 seconds), so nobody can tell a
  player where the enemy is. The bar says so.
- **The house match**: two computer teams of five, so there is always something to see. It begins when the first one looks on, is one for all who come, is
  shown as it happens, and is gone a minute after the last one left. Nobody can play in it.
- **The view** is the [Watch of the Built page](built.md) over your map: you stay at the Stadium. The bar has the anchors of both teams, the clock and, at the
  end, the winner. The camera goes where most ships fight until you move it; the key with the swords lets it follow again. The minimap is the band; a
  tap looks there. ✕, or the end of the match, leads back to the board. Two fingers zoom, here and in every watched system.
- **Who looks on is nobody**: no seat, no team, no commands. At most 40 in one match (`LOOKERS`).

How it works: every 15 seconds the server keeps what a match was (`KEY_S`) and its ticks since. A phone gets the newest of these that is old enough, then the
ticks as they become old enough, and plays them as a player's phone does. Nothing of it is in the match's own state. Messages: `stand` in
`server/lms/match.js` and `net.js`. With no server (Chill offline) only the dice table is there.

## Later

A race cup for Sunday's festival. The Market has its own page: [market.md](market.md).

Tests: `tests/test-lms-fairs.html` (touches, a real galaxy on a made-up socket), `server/test/fairs.test.js` (where they lie, the ferry, the
takeover of an older galaxy), `tests/test-lms-race.html` and
`server/test/race.test.js` (the race for real), `tests/test-lms-arena.html` and `server/test/brawl.test.js` (the Arena online), `tests/test-lms-cup.html` and `server/test/cup.test.js` (the Brawl cup), `tests/test-lms-stand.html` and `server/test/stand.test.js` (Rift Breach to watch).
