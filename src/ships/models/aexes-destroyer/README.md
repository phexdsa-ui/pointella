# Aexes destroyer

A ship of the Aexes faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): red armour, black war paint, bare steel edges.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone, then put on a plain grey ground with the engines off by a second edit |
| `aexes-destroyer.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/aexes-destroyer.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 700000` |
| `aexes-destroyer-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A predatory alien assault destroyer with a long sharp keel like a curved sabre: one great downward-curving blade prow of polished steel, deep crimson lacquered armour scales overlapping along the back, four short scythe-shaped fins swept back around the stern, exposed blackened steel ribs and machinery along the flanks with molten orange light between them, fierce jagged black tribal war paint streaks running from nose to tail, long gun barrels under the hull, white-hot engines. Lean, vicious, fast."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --crimson --engines "0,0.01,0.018;0.05,-0.03,0.022;-0.052,-0.03,0.022"` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   brought down to 300 000 faces and 2K, relief and shine kept, its red and steel in the light of the rest of the fleet, engines lit; and the light copy for the highlights.
