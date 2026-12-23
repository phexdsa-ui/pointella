# Aexes Burster

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `aexes-burst.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-burst.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-burst-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A savage alien flagship shaped like a spiked mace: a big round armoured head of crimson plates cracked open with molten orange furnace light shining out between them, a crown of eight short thick steel spikes round the head, behind it a strong dark steel shaft hull with two swept crimson blade fins and heavy engines. Same alien war fleet style: layered glossy crimson lacquered armour plates with visible panel lines, polished bright bare-steel cutting edges, bold jagged black tribal war paint slashed across the red, dark gunmetal machinery, pipes and gun turrets in open trenches between the plates, a little molten orange light deep inside. Mirror symmetric left and right. Fast, brutal, expensive, extremely detailed science fiction concept art."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --engines "0.075,0.022,0.027;-0.065,0.022,0.027"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.
