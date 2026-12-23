# Reef cruiser

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-cruiser.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-cruiser.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-cruiser-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A heavy alien battlecruiser grown from a great spiral shell: a giant ridged ammonite spiral of dark pewter and mother-of-pearl plates forms the stern, flowing forward into a long broad armoured bow of overlapping shell plates, gun turrets along the back, clusters of thick cannon barrels at the bow, aqua light glowing in the seams between the plates and in the centre of the spiral, thousands of tiny machine details. Heavy, ancient, powerful."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.27,"bright":0.3,"sheen":0.1,"sat":1}' --cut "x > 0.25 || (z > 0.105 && z < 0.17 && y < -0.076)"
```

A loose piece beside the hull was cut off (`--cut`).
