# Gate Racer

A race through gates and rifts, with our ships seen from behind. Phex picked it from a list of ideas
(2026-12-23: "galaxy racing game through rifts and gates?", then "relic dealer and gate racer").

Built so far: **one course to try** (`games/race.html`): six ships, three laps, about a minute and a half to two minutes.
Everything below except the idea is a choice made while building, for Phex to confirm.

## How it plays

- **Steering**: slide a thumb anywhere. The ship goes as far as the thumb slides, wherever it landed; lifting and
  landing again moves nothing. On a computer the arrow keys or WASD.
- **It flies by itself.** There is no throttle and no brake: speed comes from flying well.
- **Gates** push the ship, more through the middle ("Clean"). Each gate in a row adds a link (five dots under the
  speed), and each link makes the ship faster for good. A missed gate takes two links.
- **Rocks** halve the speed and take all links. Beside a gate there may be one, on the clean line from gate to gate never.
- **Rifts** lead to another track that is a shorter way: the Whale road (whales alongside, few rocks) and the Maw (narrow
  gates, many rocks, a corkscrew, the kraken). A row of coloured dots leads from the gate before to the rift. The way back is a rift, too.
- **Curves** push the ship out, the edge of the field brakes it, close behind another ship its wake pulls.
- **Rivals**: Nyx, Spike, Ivan, Nova and Bärchen, each with their own aim, speed and taste for rifts. They fly by the
  same rules; far from you they hurry or hold back a little. **Each win makes them a step faster**, five steps.
- You start last on the grid.
- **Ships**: the dart of each of the eleven fleets, Orb first (Phex said about Brawl: "make sure all ships, especially Orb
  are in (must be a default)"), in six colours. Looks only: all fly alike. Rivals never fly your fleet or your colour.

## Files

| File in `games/race/` | What |
| --- | --- |
| `course.js` | the course: curves, gates, rocks, rifts. `RIM_RUN` is the plan of the first one; another course is another plan |
| `rules.js` | 60 ticks a second, no picture; `RULE` has every number. The same seed and steering give the same race |
| `crew.js` | the computer's pilots, the colours, the ships there are |
| `meet.js` | the race for everybody, on the server and on a phone |
| `view.js` | the picture; `PLACES`: how each place looks and what stands along it |
| `../../src/ships/pieces.js` (shared with our films) | the battle map's light models ([lms/model-ships.md](lms/model-ships.md)) as three.js meshes |
| `sound.js` | engine, gates, rocks and rifts, made on the spot |

- Places across the track are x to the right and y up, inside an ellipse. The track may turn about itself (`rolls`), the
  camera turns with it, so steering stays the same.
- Rivals and everything along the way are light models (a ship 50 to 120 KB). Your own ship starts as one, and is
  swapped for the ships page's model (1 to 10 MB) when that has come, with its highlight dots in your colour (Phex: "player dots disappear after loading"); `?hero=0` leaves it out.
- The music is the `rift` loop ([music.md](music.md)). The page keeps your ship, colour, best time and the rivals' step on the
  device (`pointella.race`).
- `?fleet=`, `?colour=`, `?laps=`, `?seed=`, `?px=1` (fewer pixels, and fixed), `?voice=0`, `?music=0`, `?auto=1` (it flies by itself).
- It runs on our engine ([engine.md](engine.md)): fewer pixels on a phone too slow for a race, and the race stands while the phone has taken
  the graphics memory away, then goes on.
- The frames a second are top left (`ui/fps.js`). Hidden, the page waits and says so.
- Tests: `tests/test-race.html`. How it feels and how fast it is, only a phone can say.

## Later, if wanted

More courses, a ghost of your best race, weapons.

## In the game

It is at the Racing fair in Last Man Standing. `?in=lms` gives the page a close key (not while you race) that leads back there.
`&meet=1` is the race for everybody: other people in the other ships, seen in the galaxy ([lms/fairs.md](lms/fairs.md#the-race-for-real)). `rules.js` has
`people`, `seat` and racers flown elsewhere (`far`, `put`, `pack`) for it.

## Its app

It is an Android app of its own too, Pointella Racer: [game-apps.md](game-apps.md).
