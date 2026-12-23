# Orb mothership

A ship of the Orb faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the ball broken open at the bow, with a lit city on a deck at belt height.

| File | What |
| --- | --- |
| `orb-mothership.glb` | the model, with 2K colour, relief and metal textures |
| `orb-mothership-low.glb` | a plain version with few faces, for the highlights |

No source picture: it is built by code. To make it again, or after a change in the script:

`node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models orb-mothership`

The look follows [the picture Phex said yes to](../../../../docs/mocks/ships/orb-look.jpg).
