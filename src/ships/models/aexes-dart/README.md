# Aexes dart

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone |
| `aexes-dart.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-dart.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-dart-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A small vicious alien strike fighter shaped like a thrown sickle: one compact dagger-shaped crimson body with a narrow dark canopy slit, exactly two wings, one left and one right, both flat and level, each a single big razor-edged crescent blade swept forward, one tall swept steel fin on the back, two oversized dark steel engines side by side at the stern, two short guns under the chin. Same alien war fleet style: layered glossy crimson lacquered armour plates with visible panel lines, polished bright bare-steel cutting edges, bold jagged black tribal war paint slashed across the red, dark gunmetal machinery, pipes and gun turrets in open trenches between the plates, a little molten orange light deep inside. Mirror symmetric left and right. Fast, brutal, expensive, extremely detailed science fiction concept art."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --cut "y < -0.085 && z < -0.27" --press -0.085 --engines "0.135,-0.001,0.025;-0.136,-0.001,0.025"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.

The first dart had four wings in an X and looked too much like a known film ship; this one has two.
