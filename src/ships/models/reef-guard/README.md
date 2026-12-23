# Reef Bulwark

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-guard.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-guard.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-guard-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A massive alien armoured siege ship inspired by a trilobite: a long broad low hull under nine huge overlapping arched shell plates of dark pewter with mother-of-pearl edges, layered like roof armour from bow to stern, a wide shield-shaped bow plate, stubby side fins, twin heavy cannons slung under each flank, a row of glowing aqua dots between the plates, thousands of tiny machine details. Indestructible, heavy."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.17,"sat":0.8,"sheen":0.3,"seams":"y > -0.01"}' --turn "[0.53 * y - 0.85 * z, 0.85 * y + 0.53 * z, x]" --mirror -0.03
```

It came out on its side and lopsided: turned (`--turn`), and one half doubled (`--mirror`).
