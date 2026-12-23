# Aexes Piercer

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `aexes-pierce.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-pierce.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-pierce-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A savage alien flagship with a knight's jousting lance for a bow: the front two thirds are one long round solid cone of polished bright bare steel with spiral grooves, tapering to one needle-sharp point. Behind the cone a flared round steel collar with a ring of short crimson blades, then a short stout crimson armoured engine block with two swept-back crimson blade fins, one left, one right. Same alien war fleet style: layered glossy crimson lacquered armour plates with visible panel lines, polished bright bare-steel cutting edges, bold jagged black tribal war paint slashed across the red, dark gunmetal machinery, pipes and gun turrets in open trenches between the plates, a little molten orange light deep inside. Mirror symmetric left and right. Fast, brutal, expensive, extremely detailed science fiction concept art."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --engines "0.24,-0.024,0.024;-0.24,-0.024,0.024;-0.003,-0.042,0.026;-0.003,0.024,0.02"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.

The third picture: the first two had a split nose.
