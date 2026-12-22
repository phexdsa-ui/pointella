# Gravity mothership

A ship of the Gravity fleet, made to match Phex's frigate, destroyer and cruiser.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/cruiser/` (its three-quarter view) |
| `gravity-mothership.glb` | textured model from that one picture, about 295 000 faces, 2K texture |
| `gravity-mothership-low.glb` | the same mesh cut to about 19 700 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, the light inside its gravity ring put back (the model lost it), nose to +z (so `turn: 0`), colour texture only, brightness times 1.1,
   white parts made neutral so the team colour leaves them white, compressed. No glow added in the engines.
3. Cut down for the highlights with meshoptimizer.
