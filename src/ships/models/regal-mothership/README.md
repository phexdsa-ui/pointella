# Regal mothership

A ship of the Regal faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): pearl-white plates, polished gold, black slots.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from the first Crown's picture |
| `regal-mothership.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/regal-mothership.glb` | the full model, about 700,000 faces, 4K texture: step 3 with `--texture 4096 --faces 700000` |
| `regal-mothership-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. The picture laid back onto the model, on both sides, and its gold made metal ([docs/model-kit.md](../../../../docs/model-kit.md), "Laying the picture back on").
3. `tools/model-kit/finish.mjs --kind ship --gain 1 --maps --engines "-0.004,0.01,0.04;0.144,0.02,0.02;-0.178,0.02,0.02;0.061,0.085,0.02;-0.11,0.097,0.02;0.059,-0.073,0.02;-0.097,-0.077,0.02"`: upright, nose to +z, brought down to 300 000 faces and 2K,
   relief and metal kept; and the light copy for the highlights.

Drawn as "Crown". Its first picture had soft, flowing towers, and the model of it looked melted; this one is the same ship with hard plates and clean towers.
