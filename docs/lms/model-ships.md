# Last Man Standing: ships from the 3D models

Phex (2026-12-22): "can we plan to switch ingame ships to models?" Then, on
cards: one faction a team, and "Go straight to 3D" after a clip of a game
whose ships are seen from a slant and show other sides as they turn.

| Team | Faction | Mothership's model |
| --- | --- | --- |
| Mint | Gravity | `gravity-mothership` |
| Rose | Terran | `mothership` |
| Amber | Dice | `dice-mothership` |
| Lilac | Alien | `alien-mothership` |

## How it works

- **Light models.** A whole model is about 295,000 triangles and 3 to 4 MB.
  `tools/model-kit/game.mjs` makes `src/ships/game/<id>.bin` (three meshes of
  16,000 to 38,000, about 5,000 and 1,200 triangles over the same corners) and
  `<id>.webp` (its texture, 1024 px): 0.4 to 1.2 MB a mothership. The app
  downloads them once ([resources.md](../resources.md)). Redo them when a model changes.
- **Drawing.** `games/lms/ship-art.js` draws them with plain WebGL2, no 3D
  library. The mesh goes by the size on screen. All of a frame's ships go on
  one sheet with smooth edges; `games/lms/gl-dots.js` (`glShip`) then lays each
  in its place among the map's dots, so what is drawn later stays on top.
- **The map stays flat.** Only the ships are seen from a slant (`TILT`), so
  distances, rings and taps are as before.
- **2D canvases** (ask pills, the guide, the Merc dock, the Hangar, Watch,
  `?gl=0`) get the same ship as a picture (`shipPicture`).
- **Dots as before** until the models are loaded, when one does not load, on
  a phone without WebGL2 and with `?ships=0`.

## How one looks (choices)

- The hull is 3 times the old sphere's radius long, lit from the upper left.
- It keeps its own colours; its engines and bright bluish lights glow in the
  team colour. A ring of dots in the team colour lies round it, the far half
  behind the ship; the ring's left is the hull's arc.
- It turns towards the fleet sent last and leans into the turn. Only the
  look: no rule knows about it, and each phone works it out for itself.
- Beaten: grey with glowing cracks, a broken ring, embers; burning: a fire.
- In the menus it turns slowly to show itself.

## Steps

1. Motherships. Built; Phex checks them on the phone before the next step.
2. Flagships, drawn bigger so they show at normal zoom.
3. Darts, Lances and Wards, on the map, in the setup and the guide. Dots until
   you zoom in.
4. Convoys and pirates in Chill.

Checked by `tests/test-lms-model-ships.html`.
