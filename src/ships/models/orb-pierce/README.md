# Orb Piercer

A ship of the Orb faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): one long steel spike through a small ball.

| File | What |
| --- | --- |
| `orb-pierce.glb` | the model, with 2K colour, relief and metal textures |
| `orb-pierce-low.glb` | a plain version with few faces, for the highlights |

No source picture: it is built by code. To make it again, or after a change in the script:

`node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models orb-pierce`

The look follows [the picture Phex said yes to](../../../../docs/mocks/ships/orb-look.jpg).
