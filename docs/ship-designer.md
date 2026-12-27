# The Ship designer

`games/ship-designer.html`, on the start page under Resources. A tool for Phex and Claude to build a ship from parts, shape and
paint it, and see it fly and fight. It changes no rule of a game, and no ship a player has.

**Phex** (2026-12-26): "make our own full scale tool out of it and an äquivalent for a ship designer?", then the order "Fix, then
characters, then ships". It is the twin of the [Character designer](designer.md). What is not in quotes is a **choice** made while building.

The first faction is **Orb**, the grey spheres: the only fleet built by code, so its ships really come apart. Every other fleet's
ship is one closed shape from a picture. Phex judges the look before another faction gets parts.

**Phex** (2026-12-27), after trying it: "ship designer is nice. but it needs some structure and the info of use parts. also probably the
limitation how large it can get needs a recenter function". So the parts are sorted by kind, the **Parts** tab lists what is on the
ship, two fingers move the picture and **Centre** brings the whole ship back, and a ship may have 40 parts instead of 24.

## What is there

| Tab | What you do |
| --- | --- |
| Build | The parts by kind: Hulls, Engines, Guns, Wings, Extras; a number on a part's key says how many are on the ship. Tap a glowing spot, then a part: it goes there. With no spot picked it goes where such a part belongs (wings at the sides, engines at the stern). Tap a part of the ship to take it in hand, drag it to another spot. **Both sides** mirrors it, **Swap** puts another part in its place, **Take off** takes it and what sits on it |
| Parts | Everything on the ship as a list: each part stepped in under the one it sits on, with its place and size. Tap a row to take that part in hand (a ring of dots shows it in the picture, a line says what it is). **Zoom in** goes close to it, **Swap** and **Take off** as in Build |
| Shape | The part in hand: **Size** (with all it carries), **Wide**, **High**, **Long** (this part alone), and under **Turn**: Nod, Swing, Roll and how far it stands **Out** |
| Paint | Plates, Belly, Metal, Stripes and Lights, each with Colour, Strength and Brightness. The lights shine in the team colour until they get their own |
| Test | **Fly** runs the engines, **Fight** sets it against a ship of another fleet (tap **Rival** for the next one), the weapon key goes through Darts, Lances and Wards |

- Over the picture: how many of the 40 parts are used, and how long, wide and high the ship is (a Ball is 2 wide).
- One finger turns the picture, two zoom and move it (on a computer the wheel and the right mouse button). By itself the whole ship always
  fits, however large it gets; moved, the picture keeps its place and size while parts come and go, until **Centre**. It can't leave the ship.
- The row on top: twelve ships to start from. Nine are the Orb fleet's own put together from parts (near them, not the exact shapes
  the game flies), **Heron**, **Warden** and **Kite** show what else the parts can do.
- 20 parts. Hulls: Ball, Open city, Bowl, Burst ball, Keel, Hoop. Round a hull or a gun: Ring, Plates. On a spot: Long gun, Spike,
  Fork, Rod engine, Big drive, Cone engine, Wing, Side engine, Side ball, Bridge, Turret, Dish. A hull can sit on another one. At most 40 parts, eight deep; a part from a fifth to five times its size, stretched up to four times.
- A changed ship stays on the device under the one it came from; Reset goes back, Undo takes a step.
- **Save** (or **Copy**) gives the ship as a small file, **Open** brings one back, also on another device.

## From the file to a ship in the game

```
node tools/model-kit/spheres.mjs --modules <node_modules> --design <file> <out> <id>          the light copy and its highlight lines
FULL=1 node tools/model-kit/spheres.mjs --modules <node_modules> --design <file> <out-full> <id>   the full model, 4K
```

It prints the `front` for the entry. Then as for any ship ([ships.md](ships.md)): the files in `src/ships/models/<id>/` with a
README and the design file in `source/`, an entry in `src/ships/ships.js` (`code: true`, `turn: 0`), the full one in
`models-full/ships/`, and `tools/model-kit/game.mjs` for the small battle-map copy. It takes seconds; tried with a painted Heron
(31,000 faces, 1.4 MB; 73 KB for the battle map), which looked the same on the ships page as in the designer.

## How it works

- `src/ships/parts/shapes.js`: the Orb fleet's shapes, moved out of `spheres.mjs` (which still writes the nine ships byte for byte as before);
  `more-shapes.js`: the parts that fleet did not have. All share one texture, so a new part needs no picture.
- `src/ships/parts/parts.js`: what each part is, its spots, what a ship's file may hold (`tidyShip`) and where everything stands
  (`layout`). The page and the tool both build from it, so the finished ship is the one on the screen.
- `src/ships/parts/paint.js`: a colour takes the place of an area's own and keeps its seams and dirt; the same sum in the page and in the tool.
- A new part: its shape in `more-shapes.js` (growing along +z from its foot, the stern at +x), a line in `PARTS` (with its `kind` and `about`) and in `LIKES`.

## Not in it yet

- Parts of other fleets, and changing their finished ships (a colour, a stretch, a part put on).
- A colour for one part alone, own words on the hull.
- Weapons that fire from their own barrels: in a fight the shots come from the bow, as with every ship.

Test: `tests/test-ship-designer.html`; the layout: `tests/test-viewers.html`; what it costs: `tests/test-speed.html`.
