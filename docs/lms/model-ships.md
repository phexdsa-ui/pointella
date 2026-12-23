# Last Man Standing: ships from the 3D models

Phex (2026-12-22): "can we plan to switch ingame ships to models?" Then, on
cards: one faction a team, and "Go straight to 3D" after a clip of a game
whose ships are seen from a slant and show other sides as they turn.

| Team | Faction | Mothership's model | Flagships' models |
| --- | --- | --- | --- |
| Mint | Gravity | `gravity-mothership` | `gravity-<flag>` |
| Rose | Terran | `mothership` | `flag-<flag>` |
| Amber | Dice | `dice-mothership` | `dice-<flag>` |
| Lilac | Alien | `alien-mothership` | `alien-<flag>` |

`<flag>`: shift, pierce, guard, jam, burst.

| Team | Dart | Lance | Ward |
| --- | --- | --- | --- |
| Mint | `gravity-dart` | `destroyer` | `cruiser` |
| Rose | `dart` | `slim-destroyer` | `heavy-cruiser` |
| Amber | `dice-dart` | `dice-destroyer` | `dice-cruiser` |
| Lilac | `alien-dart` | `alien-destroyer` | `alien-cruiser` |

Chill's convoys fly `hauler` in their team's colour, pirates `raider` in rose.

## How it works

- **Light models.** A whole model is about 295,000 triangles and 3 to 4 MB.
  `tools/model-kit/game.mjs` makes `src/ships/game/<id>.bin` (three meshes of
  16,000 to 38,000, about 5,000 and 1,200 triangles over the same corners) and
  `<id>.webp` (its texture, 1024 px): 0.4 to 1.2 MB a mothership. A flagship,
  never large on screen, gets about 6,000, 2,400 and 600 triangles and a
  512 px texture: about 0.2 MB, all twenty about 4.5 MB. A fleet's
  ship, the hauler and the raider get 2,400, 700 and 220 triangles and 256 px:
  under 0.1 MB each. All but the motherships load after those. The app downloads them once ([resources.md](../resources.md)).
  Redo them when a model changes.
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

Flagships:

- About 30 px long at normal zoom, twice what the fleet's place gave the dot
  hull, and further behind their Darts and Lances to keep clear of them.
- The bow follows the fleet's heading smoothly. A glow in the team colour lies
  under it; a little brighter than the big ships, to be read when small.
- Its modifier's dots (ring, beam, hex plates, waves, shards) play over it once
  you zoom in. At home a flagship stays a bright dot.

Fleets, convoys and pirates (choices made while building: sizes, zooms, the
wash and which ship flies as what):

- Darts, Lances and Wards are 3D from zoom 0.8 in, plain dots further out and
  at home. Their hulls are washed in the team colour, since at 10 to 30 px a
  hull's own colours do not tell teams apart.
- A convoy is three haulers in a line, a pirate one raider in its health ring,
  both from zoom 0.2 in. Drones stay dots in their resource's colour.

## Buildings

All sixteen kinds of Chill, from the models of [builds.md](../builds.md). Phex:
"anything else to turn into 3d?", then "yes" to the buildings. Choices made
while building:

- 3D from 9 px of radius up. A ring of dots and a glow in the team colour say
  whose it is; a hurt one shows its health dots instead of the ring. Level and
  store marks stay as they were; sites stay dotted outlines.
- Station and orbital dock turn slowly, a turret and a defence grid face what
  they last shot at. A grid's fire shows as dots now, like a turret's.
- The energy of portal, veil anchor, suppression network and ancient gate keeps
  its own colours; other lights take the team's.
- The station, the largest, gets a mothership's mesh and 1024 px (1.2 MB); the
  others about 15,000 triangles close up and 512 px (0.35 to 0.7 MB each, all
  about 8 MB): with a flagship's 6,000 they looked melted close up. Made with `game.mjs`, like the ships.

## Monsters and whales

`ship-art.js` draws them too, with two things a ship has not: they move (the
vertex shader bends the mesh, `movedGLSL`) and carry a second picture with fine
relief and shine (`<id>-relief.webp`). See [beasts.md](../beasts.md).

## Steps

1. Motherships. Phex on the phone: "looks fine".
2. Flagships, drawn bigger so they show at normal zoom.
3. Darts, Lances and Wards, on the map, in the setup and the guide.
4. Convoys and pirates in Chill.
5. The buildings.
6. Monsters and space whales ([beasts.md](../beasts.md)). Next, if Phex wants
   them: asteroids; planets and suns stay dots.

All built. Phex on going from 2 to 3: "just proceed".

Checked by `tests/test-lms-model-ships.html`.
