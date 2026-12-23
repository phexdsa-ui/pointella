# Orb destroyer

A ship of the Orb faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): a small ball behind a long gun of rods that runs through a ring.

| File | What |
| --- | --- |
| `orb-destroyer.glb` | the model, with 2K colour, relief and metal textures |
| `orb-destroyer-low.glb` | a plain version with few faces, for the highlights |

No source picture: it is built by code. To make it again, or after a change in the script:

`node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models orb-destroyer`

The look follows [the picture Phex said yes to](../../../../docs/mocks/ships/orb-look.jpg).
