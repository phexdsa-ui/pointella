# Reef Jammer

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-jam.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-jam.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-jam-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "An alien electronic warfare ship inspired by a scallop: a long low armoured hull of dark pewter plates with an iridescent violet sheen, carrying on its back one gigantic open fan-shaped scallop shell standing upright like a radar dish, ribbed mother-of-pearl inside with a glowing aqua pearl held at its centre on a thick metal arm, two tall antenna masts behind it, swept side fins, engines at the stern, a ring of aqua dots on the flank, tiny lit windows and exposed machinery. Strange, watchful."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.28,"sat":0.8,"sheen":0.18,"lit":0.12,"bright":0.62,"aqua":0.12,"keep":"y > 0.12 && Math.abs(x) < 0.15 && z > -0.24"}' --engines "0.045,-0.021;-0.052,-0.021" --r 0.03
```

The scallop keeps the colours of its picture. The two lit engines are discs in its nozzles.
