# Dusk cruiser

A ship of the Dusk faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): dark steel, sickle wings, violet light.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `dusk-cruiser.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/dusk-cruiser.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `dusk-cruiser-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A heavy alien cruiser: a wide shield-shaped armoured hull like a broad blade, two short massive crescent wings hugging the sides of the hull closely, a double row of violet lights down the spine. Same alien fleet style: dark gunmetal overlapping plates with clean polished silver edges, no rust, curved scythe-blade shapes, a few clean glowing violet seams between the plates, round glowing violet lights. Mirror symmetric left and right, flat closed smooth underside. Thick solid shapes, no legs, no fins pointing down, no guns, no windows, no thin parts."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --violet 0.75,1.3,0.07,3` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, the hull dark steel, the violet light glowing; and the light copy for the highlights.
