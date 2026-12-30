# Last Man Standing: your star system in 3D

**Phex** (2026-12-30): "can we render the whole system so it becomes 3D visible?", then "the map stays 2D from usability. 3D is for viewing it. also in game".

So the map stays flat, and every order is given there. The key **3D** opens the same system, live, to look at ([picture](../mocks/systems/system-3d.jpg)). Nothing in it gives an order.

| Part | Where |
| --- | --- |
| The page: title, keys, names, opening and closing | `games/lms/system-page.js`, `#sys3d` in `hud.css` (the look of a fight's View) |
| The picture | `games/lms/system-3d.js`, loaded with three.js the first time someone looks |
| Star, worlds, belts, comet, the sky | `games/lms/system-space.js`, `sky-dome.js`: the System designer's; `designOf` in `system-design.js` hands it the running system |
| Ships, buildings, monsters | `games/lms/ship-models.js`, the light models, shared with the 3D fight |
| Fingers and camera | `src/engine/map-view.js` ([../engine.md](../engine.md#moving-over-a-map)) |
| Tests | `tests/test-lms-system-3d.html`; a watched system in `tests/test-lms-built-online.html` |

## The key

Under Map, beside the minimap (choice: both are for looking round). Only where there is a star system, so not in a Match or in Rift Breach. In a very low window it stands
beside Map: under it, it would push the orders and the fleets down. It also works while you Watch another system: then it shows that one.

## What you see

- Everything where the rules have it at that moment: motherships, fleets that are out, buildings and sites, convoys, pirates, monsters with their young, whales, what fleets mine, the Aerie, the Aerie Guard's patrols ([guard.md](guard.md)).
- Fights as a ring in the colours of the sides with shots in it, losses as flashes. The fight itself in 3D stays the View key's ([battles.md](battles.md)).
- From far away things are drawn larger than they are, or nobody would see them; a fleet is its flagship first and all its ships when you are near (`LONG`, `NEAR`; choice).
- What flies over a world flies in an arc above it, never through (choice). Whales dive under the floor and come up again (choice).
- Fleets at home are not shown: they are in their mothership (choice). A Wing hall is only its gold rings so far.
- At most 14 names, none over another: what you follow, you, your fights and fleets, your team, the worlds, then the others. A monster's name only when you are near.

## Moving

It starts over the spot the map shows and flies out to the whole system, tilted. One finger moves, two zoom, turn and tilt, two taps fly nearer. A tap follows a ship, a fight, a monster or a
world; then one finger turns round it. **System** shows all of it again, **Station** of the Compass flies to your mothership in 3D, **Galaxy** leaves for the galaxy map, the ✕ goes back to the
map, which is where it was (choices).

## Opened the safe way

As a fight's View ([battles.md](battles.md), "The freeze on View"): the map's pictures are put away first, the page's own comes on the screen after its third frame, and the app is told each
step for its report of a stop. A phone that can't do it says so and is back on the map.

## Speed

17 motherships, 57 fleets and 30 monsters: about 1 to 2 ms of our own code a frame on a computer without a graphics card. On a slow phone it draws fewer pixels by itself (`stage.judge`).
Not measured on a phone yet ([../gaps.md](../gaps.md)).
