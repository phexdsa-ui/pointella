# Last Man Standing: your star system in 3D

**Phex** (2026-12-30): "can we render the whole system so it becomes 3D visible?". At first only to look at ("the map stays 2D from usability. 3D is for viewing it"); since 2026-12-31 to
play in: "i would say all interactions. if one wants to flip back they can do it".

So the key **3D** is another way to draw the same map ([picture](../mocks/systems/system-3d-play.jpg)), and the same key goes back to the flat one, at the same place. Everything the flat map can do works in it: pick fleets, move, together,
attack, mine, the planet card, build and place, teleport, flags, a fight's ring, coordinates. A system you **Watch** is still only for looking.

| Part | Where |
| --- | --- |
| The page, its two ways (play, look), names, opening and closing | `games/lms/system-page.js`, `#sys3d` and `body[data-deep]` in `hud.css` |
| The map's marks over it | `overlay` in `games/lms/view.js`, with the picture's sums (`view.lens`, made in `system-3d.js`) |
| The picture | `games/lms/system-3d.js`, loaded with three.js the first time someone looks |
| Star, worlds, belts, comet, the sky | `games/lms/system-space.js`, `sky-dome.js`: the System designer's; `designOf` in `system-design.js` hands it the running system |
| Ships, buildings, monsters | `games/lms/ship-models.js`, the light models, shared with the 3D fight |
| Fingers and camera | `src/engine/map-view.js` ([../engine.md](../engine.md#moving-over-a-map)) |
| Tests | `tests/test-lms-system-3d.html`; a watched system in `tests/test-lms-built-online.html` |

## The key

Under Map, beside the minimap (choice: both are for looking round). Only where there is a star system, so not in a Match or in Rift Breach. In a very low window it stands
beside Map: under it, it would push the orders and the fleets down. It also works while you Watch another system: then it shows that one, to look at. While you play in 3D the key is lit.

## What you see

- Everything where the rules have it at that moment: motherships, fleets that are out, buildings and sites, convoys, pirates, monsters with their young, whales, what fleets mine, the Aerie, the Aerie Guard's patrols ([guard.md](guard.md)).
- Fights as a ring in the colours of the sides with shots in it, losses as flashes. The fight itself in 3D stays the View key's ([battles.md](battles.md)).
- From far away things are drawn larger than they are, or nobody would see them; a fleet is its flagship first and all its ships when you are near (`LONG`, `NEAR`; choice).
- What flies over a world flies in an arc above it, never through (choice). Whales dive under the floor and come up again (choice).
- Fleets at home are not shown: they are in their mothership (choice). A Wing hall is only its gold rings so far.
- At most 14 names, none over another: what you follow, you, your fights and fleets, your team, the worlds, then the others. A monster's name only when you are near.

## Playing in it

- **One code for the orders.** The picture lies under the map's canvas. That canvas keeps the fingers and the HUD is the map's, so a new order or key works in 3D by itself. Only the sums
  between screen and system change: code over the map asks `view.toScreen`, `toWorld` and `tapWorld`, never `view.cam` for a spot. Rings and ways lie on the floor as dots on the GPU.
- **A tap means the thing under the finger**, where it is drawn: a fleet flies over the floor, and from far away it is drawn larger. No thing there: the floor under the finger. When you place
  something (build, flag, teleport) it is always the floor (choice).
- **One camera.** The minimap, Station, Map, a place in the chat move the flat map's camera, and this one flies along; going back you are where you looked.
- One finger moves, two zoom, turn and tilt. Two quick taps don't fly nearer here: a second tap is the order (choice). While you drag a see-through station or a flag the view stands still.
- It opens over the spot the flat map shows, the same way up, and leans back (choice). It stays 3D when you jump to another system or look into the galaxy, the rooms or a fight (choice); it
  starts flat with the next start of the game (choice).

## Looking at a system you Watch

It starts over the spot the map shows and flies out to the whole system, tilted. A tap follows a ship, a fight, a monster or a world; then one finger turns round it. **System** shows all of it
again, the ✕ goes back (choices).

## Shadows

**Phex** (2026-12-31, on a picture where only a planet's own ring was dark): "shouldnt other objects also be in the shadow?". The eight largest planets and moons throw a round shadow away from
the star: on belts and their dust, moons, ships, buildings, monsters. It is worked out for each rock and ship (`SHADE` in `system-space.js`), not drawn into a shadow picture, so it costs a phone next to nothing.
Choices: it ends softly some way behind the planet; nothing goes fully black, and engines, lights and rings of dots stay bright, so your fleets can be read. The System designer has it too.

## Opened the safe way

As a fight's View ([battles.md](battles.md), "The freeze on View"): the map's pictures are put away first, the page's own comes on the screen after its third frame, and the app is told each
step for its report of a stop. A phone that can't do it says so and is back on the map.

## Speed

17 motherships, 57 fleets and 30 monsters: about 1 to 2 ms of our own code a frame on a computer without a graphics card. On a slow phone it draws fewer pixels by itself (`stage.judge`).
Not measured on a phone yet ([../gaps.md](../gaps.md)).
