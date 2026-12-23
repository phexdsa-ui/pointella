# Relic mothership

A ship of the Relic faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): ancient bronze shells round dark machinery and lenses of light.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `relic-mothership.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/relic-mothership.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--full` |
| `relic-mothership-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A colossal majestic alien mothership: a very long broad bronze hull carried between two pairs of enormous curved armour shells, the front pair reaching forward past the prow, the rear pair sweeping back, a stepped armoured citadel on its back, a row of five big round glowing cyan lenses down the middle. Same ancient alien fleet: clean precise machine-made starship, not organic, shells built of many overlapping armour plates with crisp raised bevelled edges, engraved geometric lines, deep clean panel gaps. Polished antique bronze metal with sharp bright reflections, dark gunmetal machinery of crisp ribs and thick rings between the shells, round glowing cyan reactor lenses set in thick bronze rings. Mirror symmetric left and right, flat closed underside. Thick solid shapes, no wood grain, no smears, no legs, no fins pointing down, no guns, no thin parts."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/relic.mjs --modules <node_modules> raw.glb mothership src/ships/models/relic-mothership` ([docs/model-kit.md](../../../../docs/model-kit.md)):
   upright, nose to +z, bronze over gunmetal, relief and shine kept, its lamps built (where they are: `RELIC` at the top of that file),
   brought down to 300 000 faces and 2K; and the light copy for the highlights.
