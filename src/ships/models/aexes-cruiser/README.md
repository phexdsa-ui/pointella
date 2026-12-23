# Aexes cruiser

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone, then put on a plain grey ground with the engines off by a second edit |
| `aexes-cruiser.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-cruiser.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-cruiser-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A sleek savage alien battlecruiser seen from above: one long slim needle-nosed central hull of crimson armour and blackened steel that reaches far ahead, and behind its middle two enormous crescent axe-blade wings spreading wide to the left and right with their tips swept backwards, layered glossy crimson lacquered armour plates with polished bare-steel cutting edges, bold jagged black zigzag tribal war paint slashed across the wings and nose, thousands of tiny machine details, pipes and gun turrets in the open trenches between the plates, molten orange furnace light glowing between the ribs, white-hot engines at the stern. One single nose, nothing beside the nose. Fast, brutal, predatory."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --engines "0.064,-0.003,0.024;-0.065,-0.003,0.024"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.

Two thin fins stand out below the hull.
