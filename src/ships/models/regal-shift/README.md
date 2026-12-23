# Regal Shifter

A ship of the Regal faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): pearl-white plates, polished gold, black slots.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from a sister ship's picture and words |
| `regal-shift.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/regal-shift.glb` | the full model, about 700,000 faces, 4K texture: step 3 with `--texture 4096 --faces 700000` |
| `regal-shift-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. The picture laid back onto the model, on both sides, and its gold made metal ([docs/model-kit.md](../../../../docs/model-kit.md), "Laying the picture back on").
3. `tools/model-kit/finish.mjs --kind ship --gain 1 --maps --cut "x<-0.2&&y<-0.025"`: upright, nose to +z, brought down to 300 000 faces and 2K,
   relief and metal kept; and the light copy for the highlights.

No nozzles at the stern: its blue crystal is the light, and stays blue in every team. A stray shard under one wing is cut off.
