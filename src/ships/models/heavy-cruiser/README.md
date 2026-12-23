# Heavy cruiser

The heavy cruiser with scale armour and stacked turrets.

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `heavy-cruiser.glb` | the light copy: 300 000 faces, 2K colour, metal and relief |
| `heavy-cruiser-low.glb` | about 20 000 faces, no texture, for the highlights |
| `models-full/ships/heavy-cruiser.glb` | the full model: 700 000 faces, 4K |

## Steps

1. Model from the one picture on Hyper3D Rodin's website, by Phex (2026-12-23): Gen-2.5 Max, 1 million faces,
   material High, PBR temperature 7, export GLB 4K with PBR.
2. `tools/model-kit/rodin-ship.mjs`: the three files, the lights painted into the colour.

Known marks: the gun barrels are a little wobbly close up, some dots of the ring run together.
The model before it was made with Tripo from the same picture (2026-12-21); it is in the git history, and
its light copy still flies on Last Man Standing's map (`src/ships/game/heavy-cruiser.*`).
