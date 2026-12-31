# Built in Blender

Hard, repeating things (stations, gates, bases) are built in Blender by script instead of being guessed from a picture.
Phex: "how about us doing this in blender? would that be too much work?", "try it", and after the whole Aerie "Yes, and do
the others this way too". Sogni's and Rodin's Aerie went soft close up; this one has true edges, lit windows, and its file is
smaller (12.6 MB against 84 and 93), because one part is used many times. For creatures and characters the generators stay.

`pip install bpy` (5.3.1, Python 3.13) is all of Blender it needs; no window, no graphics card. All of it lies in `tools/blender/`:

| Script | What |
| --- | --- |
| `textures.py` | tiling pictures by numbers: worn pale plates, chipped navy paint, dark works with rows of lit windows, the blue core, gold, and its clouds in rose, amber and lilac |
| `kit.py` | the pieces: `slab` (a plate with chamfered edges on any surface), `cover` / `panels` (rows of worn plates), `lathe`, `tube`, `mast`, `dish`, `crane`, `lamp`; `take()` closes a part, `finish()` bakes the shade in the corners into its point colours and writes the `.blend` and the `.glb` |
| `spire.py`, `station.py` | the Aerie: its spire, then ring, spokes, pier, berths, pads and gate, and where each stands |
| `vault.py`, `anchor.py`, `hq.py` | the Vault, the rift anchor by level, the headquarters |
| `dicekit.py`, `textures_dice.py`, `dice.py` | dice with soft rolled edges (`rolled`, `die`), raised plates (`plate`), turned pieces (`rod`), brass lattices, nozzles; the Dice fleet's nine ships ([ships.md](ships.md)) |
| `shipkit.py`, `terran.py` | plated warships (hulls by cross-sections, hatches, vents, guns, lamps); the Terran fleet but its heavy cruiser ([ships.md](ships.md)) |
| `smoothkit.py`, `textures_regal.py`, `regal.py`, `gravity.py` | smooth hulls (`Body`, `blade`, `fang`, `bulb`, `claw_`) with polished edges; the nine Regal and seven Gravity ships |
| `builds.py`, `textures_builds.py` | the ten plain buildings ([builds.md](builds.md)): dark steel (`TINT`, `WEAR`), `TEAL` lines of light, solar cells, rock, the portal's swirl |
| `hall.py`, `textures_hall.py` | a Wing hall's 23 pieces ([lms/wings.md](lms/wings.md), "The pieces in 3D"): gears, truss, books, trees, tentacles; what a Wing paints is a material of its own; made light by `tools/model-kit/hall.mjs`, not `low.py` |
| `titans.py`, `textures_titans.py` | the Dice colossus, the Walker and the pirate nest ([builds.md](builds.md)): armour from any set of corners (`armour`), joints, pistons, bellows, curved shields (`blade`); one side built, the other mirrored (`flipped`) |
| `palace.py`, `room.py` | the concert film's palace and golden room ([concert-film.md](concert-film.md)): a kit of its own for old buildings (Corinthian columns, arched windows, balustrades, scrolls, shells); `low` builds the light one from the same script |
| `low.py` | a light copy: plain shapes, one picture baked from the full parts (colour, light, relief, shine); every part stays a node |
| `station_low.py`, `vault_low.py`, `anchor_low.py`, `hq_low.py` | those plain shapes |
| `pack.mjs` | packs a model for the repo; `--lines`: only its shape; `--statue <triangles>`: a figure without a picture, one unit high |

The steps with their commands: [the Aerie's README](../src/builds/models/aerie/README.md). All of it takes about two minutes.

- **A new building**: a script like `station.py` on the same `kit.py` and the same textures, so they belong together; then its
  light copy's shapes like `hq_low.py`, for `low.py`. Its entry in `src/builds/builds.js` has `map` (the light copy) and `same: true`.
- One texture tile is about 0.75 units of a part (`K`), the same on all parts, so plates are equally fine everywhere.
- Parts repeat: two ring sections make the ring. Faces cost where they are drawn, not in the file.
- A face twice with the same points is thrown out by Blender: `finish()` stops with "broken faces".
- What moves is a part of its own: the Vault's plates (`Plate-0` to `Plate-19`, in the order of three.js's icosahedron), the crystal, guns, aerial. The joint of a titan's limb is its part's own middle; `src/builds/alive.js` turns it.
- A part used many times is one shape in many places; `tools/model-kit/game.mjs` puts each there for the map.
- `low.py` with `hull:<voxels across>,<triangles>,<smallest piece whose edges glow>,<rim>` needs no shapes by hand: a voxel shell round the whole model, its inside cut away, thinned, its picture
  baked from the full one; the highlights come from the large pieces, their soft rims pulled to one edge. About 15 seconds a building; three minutes for the Dice mothership. Thin aerials can get lost. A bowl (a jammer's dish) must be one closed, turned shell, else its hollow is filled up.
- In `low.py` a patch must face outwards, else it bakes dark.
