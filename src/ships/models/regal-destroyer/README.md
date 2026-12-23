# Regal destroyer

A ship of the Regal faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): pearl-white plates, polished gold, black slots.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone, then set on plain grey ground |
| `regal-destroyer.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/regal-destroyer.glb` | the full model, about 700,000 faces, 4K texture: step 3 with `--texture 4096 --faces 700000` |
| `regal-destroyer-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. The picture laid back onto the model, on both sides, and its gold made metal ([docs/model-kit.md](../../../../docs/model-kit.md), "Laying the picture back on").
3. `tools/model-kit/finish.mjs --kind ship --gain 1 --maps --engines "0.083,0,0.027;-0.096,-0.002,0.027"`: upright, nose to +z, brought down to 300 000 faces and 2K,
   relief and metal kept; and the light copy for the highlights.

Drawn as "Glaive", the first of the fleet: the others were made from its picture, so the plates and the gold match.
