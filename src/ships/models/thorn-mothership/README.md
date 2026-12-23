# Thorn mothership

A ship of the Thorn faction ([docs/ships.md](../../../../docs/ships.md), "The fleet"): black, grown, ember light.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone with Krea 2 Turbo, its red light then added with Qwen Image Edit 2511 |
| `thorn-mothership.glb` | textured model from that one picture, about 299,000 faces, 2K texture |
| `thorn-mothership-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A living alien warship grown like a giant black horned seed pod, a colossal mothership: a very wide domed ridged body, two enormous thick horns sweeping round the front like a closing ring, two more massive thick horns sweeping back from the sides, a deep round crater in the middle of its back glowing ember red. Matte black horn and chitin with deep flowing grooves like ribbed ram horn, small blunt knobs along the ridges, thin deep veins of glowing ember red in the gaps. Perfectly symmetric left and right. Thick solid shapes, no thin spikes, no legs, no face, no eyes."

## Steps

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs --kind ship --maps --ember 0.95` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z,
   relief and shine kept, the hull blacker, the red light glowing; and the light copy for the highlights.
