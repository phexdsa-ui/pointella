# Orb Shifter

A ship of the Orb faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): two crossed rings round a small ball.

| File | What |
| --- | --- |
| `orb-shift.glb` | the model, with 2K colour, relief and metal textures |
| `orb-shift-low.glb` | a plain version with few faces, for the highlights |

No source picture: it is built by code. To make it again, or after a change in the script:

`node tools/model-kit/spheres.mjs --modules <node_modules> src/ships/models orb-shift`

The look follows [the picture Phex said yes to](../../../../docs/mocks/ships/orb-look.jpg).
