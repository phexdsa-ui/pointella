# Reef Piercer

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-pierce.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-pierce.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-pierce-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A long alien ram ship built like a spear: the front half of the ship is one enormous straight pointed spike, a spirally twisted lance of pale mother-of-pearl and polished steel, sticking far out ahead of a closed blunt armoured bow with no mouth; behind it a streamlined hull of overlapping dark pewter armour plates with an iridescent violet sheen, two swept-back side fins, a crescent tail fin with glowing aqua engines, a ring of aqua dots on the flank, exposed machinery along the belly. Sharp, fast, noble."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.27,"sat":1}'
```
