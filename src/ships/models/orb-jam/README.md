# Orb Jammer

A ship of the Orb faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): half a ball, open to the front like a bowl, a sender on a mast in it.

| File | What |
| --- | --- |
| `orb-jam.glb` | the model, with 2K colour, relief and metal textures |
| `orb-jam-low.glb` | a plain version with few faces, for the highlights |

No source picture: it is built by code. To make it again, or after a change in the script:

`node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models orb-jam`

The look follows [the picture Phex said yes to](../../../../docs/mocks/ships/orb-look.jpg).
