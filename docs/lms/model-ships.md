# Last Man Standing: ships from the 3D models

Phex (2026-12-22): "can we plan to switch ingame ships to models?" Then, on
cards: one faction a team, and "Go straight to 3D" after a clip of a game
whose ships are seen from a slant and show other sides as they turn.
Since 2026-12-23 each team has three fleets to choose from (below); this is
the one it flies until its player picks another.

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

## Three fleets a team

Phex (2026-12-23): "it's not fair but well ... lets give every color 3 to
select. some will be duplicate than". Which fleet goes to which team is a
choice for Phex to confirm, made by colour so a ship still reads as its team's:

| Team | Usual one | Also |
| --- | --- | --- |
| Mint | Gravity | Orb, Reef |
| Rose | Terran | Aexes, Thorn |
| Amber | Dice | Regal, Relic |
| Lilac | Alien | Dusk, Reef |

Eleven fleets for twelve places: Reef is there twice. The list is
`TEAM_FLEETS` in `games/lms/fleets.js`; moving a fleet is one word there.
Choices made while building:

- **Looks only.** Weapons, speed and hull are those of the ship's type.
- **Each player picks for themselves**, so one team can fly up to three fleets.
  Your mercs fly yours; bots fly the team's usual one.
- **Where:** the factions on the start screen ([start-screen.md](start-screen.md)), and your colour's three in the Hangar on the
  mothership, flagship and fleet tabs, any time in a game too. One pick a
  colour is kept on the phone (`lms.ships`). Hidden with `?ships=0`.
- **Online** the phone says its pick after every start (`ships`); the server
  checks that the team may fly it, keeps it only while you sit there, and tells
  the others (`ships` in `seat` and `start`). Watch shows the usual ones.
- **Loading:** a ship of the other seven fleets is fetched the first time it
  is to be drawn (about 2.5 MB a fleet, a mothership 0.6 to 1.4 MB of it); the
  usual one flies until it is there. The app downloads them one at a time too.
- **Team colour:** their flagships get a light wash of it (0.22; the usual ones
  none), since Orb, Regal and Relic show little of it by themselves.

Checked by `tests/test-lms-fleets.html` and `server/test/lms.test.js`.

## How it works

- **Light models.** A whole model is about 295,000 triangles and 3 to 4 MB.
  `tools/model-kit/game.mjs` makes `src/ships/game/<id>.bin` (three meshes of
  16,000 to 38,000, about 5,000 and 1,200 triangles over the same corners) and
  `<id>.webp` (its texture, 1024 px): 0.4 to 1.2 MB a mothership. A flagship,
  never large on screen, gets about 6,000, 2,400 and 600 triangles and a
  512 px texture: about 0.2 MB, all twenty about 4.5 MB. A fleet's
  ship, the hauler and the raider get 2,400, 700 and 220 triangles and 256 px:
  under 0.1 MB each. All but the motherships load after those. The app downloads them once ([resources.md](../resources.md)).
  Redo them when a model changes, also the finer ones of the simulator's Details slider (`game.mjs --high src/ships/game-high 1024 <ids>`:
  about 14,000, 5,000 and 1,400 triangles, 1024 px; [battles.md](battles.md#the-battle-simulator)).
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
  hull, in the middle of its ships ([rules.md](rules.md), "Where it flies"); far out it covers some of their dots.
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

## Buildings and ships built by code

`LIT_BUILDS` in `ship-art.js`: the ten buildings from `tools/blender/builds.py` have a relief and lights of their own, like the Aerie; their teal lines take the team's colour in the shader, violet and amber stay.
The Dice, Regal, Terran (but the heavy cruiser) and Gravity (but frigate, destroyer, cruiser) ships' meshes come from their light copies (`map` in `src/ships/ships.js`); `game.mjs` finds their engines by what burns orange, teal or ice blue and looks astern.

## The Aerie

Its station ([mercs.md](mercs.md)) is one model too, built in Blender ([blender.md](../blender.md)); 13,000 triangles and 1024 px,
0.9 MB. It is no building of a team, so it stands in `PLACES` (`ship-art.js`), with a relief and lights of its own like
a beast. Choices made while building: it stands still, its pier to the lower right, where the map writes MERC DOCK; the team
shows in the glow behind it and its ring of dots; 3D from 9 px of radius up. Until its model is there it is the dot station.

## Rift Breach

The rift anchor and the headquarters ([rift-breach.md](rift-breach.md)) are models from Blender too (`RIFT_PLACES` in
`ship-art.js`), 1,000 to 3,900 triangles. They are fetched the first time one is to be drawn (0.5 MB for all four anchors, which share one
picture, 0.6 MB for the headquarters); until then, and with `?ships=0`, they are the dot models of `rift-art.js`. An anchor shows its level:
shield masts and a dome of dots (1), a gun (2), the mending ring and a crane (3). The headquarters' shield stays dots over the model
(`dome` in `rift-view.js`): whole, or in pieces with rose dots when it is breached. Choices made while building: they stand still, the
team shows in the light round them and in their ring, and an anchor that is cut off shows it by its broken ring.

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
