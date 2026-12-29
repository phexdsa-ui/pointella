# The Ship designer

`games/ship-designer.html`, on the start page under Resources. A tool for Phex and Claude to build a ship from parts, shape and
paint it, and see it fly and fight. It changes no rule of a game, and no ship a player has.

**Phex** (2026-12-26): "make our own full scale tool out of it and an äquivalent for a ship designer?", then the order "Fix, then
characters, then ships". It is the twin of the [Character designer](designer.md). What is not in quotes is a **choice** made while building.

The first faction is **Orb**, the grey spheres: the only fleet built by code, so its ships really come apart. Every other fleet's
ship is one closed shape from a picture. Phex judges the look before another faction gets parts.

**Phex** (2026-12-27), after trying it: "ship designer is nice. but it needs some structure and the info of use parts. also probably the
limitation how large it can get needs a recenter function". So the parts are sorted by kind, **Parts** shows what is on the
ship, two fingers move the picture and **Centre** brings the whole ship back, and a ship may have 40 parts instead of 24.

Then, on the rows of keys it had: "i kinda think we need another view to show such options. that button stufd is horrible. any idea?"
Of three mock-ups ([picture](mocks/ships/ship-designer-views.jpg)) Phex picked all three together: a ring of tools round the part (A), a shelf
with pictures (B) and a plan of the ship (C). So **no rows of buttons in this tool**: a new option gets a place on the ring, the shelf or the plan.

In the [studio](studio.md#a-ship-in-it) it has the studio's toolbars instead (`?in=studio`, `games/studio/ship.js`).

## What is there

The ship has the whole screen. Five discs at the bottom: Parts, Paint, **Add a part**, Centre, Test; Menu (or Back) and Undo in the corners.

| View | What you do |
| --- | --- |
| The ring | Tap a part of the ship: its tools stand round it. **Swap**, **Size**, **Turn**, **Both sides**, **Take off**. Size (Size with all it carries; Wide, High, Long for this part alone) and Turn (Nod, Swing, Roll, Out) stand on a dial of dots: slide a finger along it, the top is as it always is. Drag the part itself to carry it to another spot. Tap beside the ship and the ring goes; it steps aside while the picture turns |
| The shelf (Add a part) | Pictures of the parts by kind: Engines, Hulls, Guns, Wings, Extras, and how many are on the ship. Lift one off and let go near a glowing dot, or tap it: it goes to the spot picked, else where such a part belongs. Tapping a glowing dot on the ship opens the shelf for that spot |
| The plan (Parts) | The ship from above, a card for every part with its picture, place and size, and a line of dots to where it sits. Tap a card for that part's ring, a glowing dot to fill it |
| Paint | Plates, Belly, Metal, Stripes and Lights as swatches; slide a finger over the field of colours, and set how strong it is. The lights shine in the team colour until they get their own |
| Test | **Fly** runs the engines, **Fight** sets it against a ship of another fleet (tap **Rival** for the next one), the weapon disc goes through Darts, Lances and Wards |
| Menu | The ships to start from, with pictures as you changed them; the ship's name; Save, Open, Copy, Reset |

- At the top: how many of the 40 parts are used, and how long, wide and high the ship is (a Ball is 2 wide).
- One finger turns the picture, two zoom and move it (on a computer the wheel and the right mouse button). By itself the whole ship always
  fits, however large it gets; moved, the picture keeps its place and size while parts come and go, until **Centre**. It can't leave the ship.
- Twelve ships to start from. Nine are the Orb fleet's own put together from parts (near them, not the exact shapes
  the game flies), **Heron**, **Warden** and **Kite** show what else the parts can do.
- 20 parts. Hulls: Ball, Open city, Bowl, Burst ball, Keel, Hoop. Round a hull or a gun: Ring, Plates. On a spot: Long gun, Spike,
  Fork, Rod engine, Big drive, Cone engine, Wing, Side engine, Side ball, Bridge, Turret, Dish. A hull can sit on another one. At most 40 parts, eight deep; a part from a fifth to five times its size, stretched up to four times.
- A changed ship stays on the device under the one it came from; Reset goes back, Undo takes a step.
- **Save** (or **Copy**) gives the ship as a small file, **Open** brings one back, also on another device. It is the studio's file
  ([studio.md](studio.md)), `pointella-ship`: `base` says which ship it was started from (`template`), `ship` holds the weapon, the paint and
  the parts. Its `id` stays when the name changes, once it was saved. Files from before that (all keys side by side) open too.

## The check

After every change the page looks for parts that **can't be seen** (92% or more of the surface is inside others) and parts that **stick in** one
they don't sit on (30% or more). The plan says it in coral on the part's card, the line at the bottom when a part is put on or a ship is
opened. It is advice: nothing is refused, some ships want it so. The two limits are a **choice**; the twelve ships to start from come out clean.
For files: `node tools/ship-check.mjs <file> [...]`; `--brief` prints the parts, their spots and the limits.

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
- `src/ships/parts/check.js`: each part as a small grid of cells that are inside it, made once; 160 points on every other part are looked up in it.
  An open bowl counts as empty. About 0.2 s the first time for all parts, then under a thousandth of a second a ship.
- `src/ships/parts/file.js`: the file, for the page and the tools.
- `src/ships/parts/paint.js`: a colour takes the place of an area's own and keeps its seams and dirt; the same sum in the page and in the tool.
- The ring is `.pt-ring` with `ui/ring.js` ([ui-patterns.md](ui-patterns.md)). The pictures of parts and ships are taken by the page itself, one a frame, so a new part
  needs none.
- A new part: its shape in `more-shapes.js` (growing along +z from its foot, the stern at +x), a line in `PARTS` (with its `kind` and `about`) and in `LIKES`.

## Not in it yet

- Parts of other fleets, and changing their finished ships (a colour, a stretch, a part put on).
- A colour for one part alone, own words on the hull.
- Weapons that fire from their own barrels: in a fight the shots come from the bow, as with every ship.

Test: `tests/test-ship-designer.html`; the layout: `tests/test-viewers-tools.html`; what it costs: `tests/test-speed.html`.
