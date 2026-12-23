# Aexes Jammer

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `aexes-jam.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-jam.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-jam-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A savage alien flagship that is a flying war drum: a compact crimson wedge hull carrying one very large round dark steel drum dish tilted on its back, with concentric steel rings and a glowing molten orange centre, three thick curved steel horns standing round the dish, two short swept-back blade wings. Same alien war fleet style: layered glossy crimson lacquered armour plates with visible panel lines, polished bright bare-steel cutting edges, bold jagged black tribal war paint slashed across the red, dark gunmetal machinery, pipes and gun turrets in open trenches between the plates, a little molten orange light deep inside. Mirror symmetric left and right. Fast, brutal, expensive, extremely detailed science fiction concept art."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --press -0.065 --engines "0.04,-0.025,0.02;-0.045,-0.025,0.02;0,0.03,0.024"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.

A bucket the generator made up underneath is pressed flat.
