# Orb cruiser

A ship of the Orb faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the whole, closed ball with belt and rods.

| File | What |
| --- | --- |
| `orb-cruiser.glb` | the model, with 2K colour, relief and metal textures |
| `orb-cruiser-low.glb` | a plain version with few faces, for the highlights |

No source picture: it is built by code. To make it again, or after a change in the script:

`node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models orb-cruiser`

The look follows [the picture Phex said yes to](../../../../docs/mocks/ships/orb-look.jpg).
