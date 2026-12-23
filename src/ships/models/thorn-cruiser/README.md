# Thorn cruiser

A ship of the Thorn faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): black, grown, ember light.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone with Krea 2 Turbo |
| `thorn-cruiser.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `thorn-cruiser-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A living alien warship shaped like a giant black horned seed pod: a compact wrinkled wedge-shaped body with a sharp ridge down its middle, two massive thick horns sweeping out to the sides and curving forward like bull horns, two shorter thick thorns pointing back, a row of small blunt knobs along the ridge, matte black horn and chitin with fine grooves, thin veins of glowing ember red running along the base of the horns. Thick solid shapes, no thin spikes, no legs, no face, no eyes."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs --kind ship --ember 0.62` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   the hull blacker, the red light brighter; and the light copy for the highlights.
