# Thorn Shifter

A ship of the Thorn faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): black, grown, ember light.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone with Krea 2 Turbo, its red light then added with Qwen Image Edit 2511 |
| `thorn-shift.glb` | textured model from that one picture, about 299,000 faces, 2K texture |
| `thorn-shift-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A living alien warship grown like a giant black horned seed pod, a smooth closed chestnut-shaped hull tapering to a blunt bow: two thick curved shell halves folded over each other, the upper shell black and ribbed, the lower shell deep dark violet and smooth, one glowing ember red seam between them all the way round. Matte black horn and chitin with deep flowing grooves like ribbed ram horn, small blunt knobs along the ridges, thin deep veins of glowing ember red in the gaps. Perfectly symmetric left and right. Thick solid shapes, no thin spikes, no legs, no face, no eyes."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --ember 0.9` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   relief and shine kept, the hull blacker, the red light glowing; and the light copy for the highlights.
