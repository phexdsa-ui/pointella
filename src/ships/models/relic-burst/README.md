# Relic Burster

A ship of the Relic faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): ancient bronze shells round dark machinery and lenses of light.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `relic-burst.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/relic-burst.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--full` |
| `relic-burst-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A majestic ancient alien battleship starship like a closed metal flower bud flying point first: four broad curved bronze armour shells, one on top, one below, one on each side, their tips swept forward beyond the hull, between them a slim armoured hull with a chain of three round glowing cyan reactor lenses set in thick bronze rings, a stepped engine block behind. Clean precise machine-made starship, not organic: every shell is built of many overlapping armour plates with crisp raised bevelled edges, thin engraved geometric line patterns, deep clean panel gaps, small rivets and vents. Mirror-polished antique bronze and gold-bronze metal with sharp bright reflections, dark gunmetal inner machinery made of crisp ribs, rings and pistons, small cyan light slits along the plate seams. Mirror symmetric left and right. Thick solid shapes, no wood grain, no smears, no roots, no legs, no thin parts."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/relic.mjs --modules <node_modules> raw.glb burst src/ships/models/relic-burst` ([docs/model-kit.md](../../../../docs/model-kit.md)):
   upright, nose to +z, bronze over gunmetal, relief and shine kept, its lamps built (where they are: `RELIC` at the top of that file),
   brought down to 300 000 faces and 2K; and the light copy for the highlights.
