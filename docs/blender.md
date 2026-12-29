# Built in Blender

Hard, repeating things (stations, gates, bases) are built in Blender by script instead of being guessed from a picture.
Phex: "how about us doing this in blender? would that be too much work?", "try it", and after the whole Aerie "Yes, and do
the others this way too". Sogni's and Rodin's Aerie went soft close up; this one has true edges, lit windows, and its file is
smaller (12.6 MB against 84 and 93), because one part is used many times. For creatures and characters the generators stay.

`pip install bpy` (5.3.1, Python 3.13) is all of Blender it needs; no window, no graphics card. All of it lies in `tools/blender/`:

| Script | What |
| --- | --- |
| `textures.py` | tiling pictures by numbers: worn pale plates, chipped navy paint, dark works with rows of lit windows, the blue core |
| `kit.py` | the pieces: `slab` (a plate with chamfered edges on any surface), `cover` / `panels` (rows of worn plates), `lathe`, `tube`, `mast`, `dish`, `crane`, `lamp`; `take()` closes a part, `finish()` bakes the shade in the corners into its point colours and writes the `.blend` and the `.glb` |
| `spire.py`, `station.py` | the Aerie: its spire, then ring, spokes, pier, berths, pads and gate, and where each stands |
| `low.py` | its light copy: plain shapes, one picture baked from the full parts (colour, light, relief, shine) |
| `pack.mjs` | packs a model for the repo; `--lines`: only its shape |

The steps with their commands: [the Aerie's README](../src/builds/models/aerie/README.md). All of it takes about two minutes.

- **A new building**: a script like `station.py` on the same `kit.py` and the same textures, so they belong together; then its
  light copy like `low.py`. Its entry in `src/builds/builds.js` has `map` (the light copy) and `same: true`.
- One texture tile is about 0.75 units of a part (`K`), the same on all parts, so plates are equally fine everywhere.
- Parts repeat: two ring sections make the ring. Faces cost where they are drawn, not in the file.
- A face twice with the same points is thrown out by Blender: `finish()` stops with "broken faces".
- In `low.py` a patch must face outwards, else it bakes dark.
