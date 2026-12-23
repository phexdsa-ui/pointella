# Aexes mothership

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone, then put on a plain grey ground with the engines off by a second edit |
| `aexes-mothership.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-mothership.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-mothership-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A colossal alien war mothership like a flying iron citadel: a long wedge-shaped hull of overlapping deep crimson armour plates stacked in steep layers, a towering jagged command fortress of blackened steel at the rear with tall swept-back horned fins, rows of heavy cannon batteries, one gigantic open furnace core burning molten orange in the flank behind steel ribs, huge angular black tribal war paint across the bow, polished steel ram prow, thousands of tiny lit windows, white-hot engines. Majestic, menacing, enormous."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --engines "0,0.028,0.026"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.
