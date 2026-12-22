# Gravity dart

A ship of the Gravity fleet, made to match Phex's frigate, destroyer and cruiser.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/cruiser/` (its three-quarter view) |
| `gravity-dart.glb` | textured model from that one picture, about 299 000 faces, 2K texture |
| `gravity-dart-low.glb` | the same mesh cut to about 19 800 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, nose to +z (so `turn: 0`), colour texture only, brightness times 0.95,
   white parts made neutral so the team colour leaves them white, compressed. A glowing disc added in its engine nozzle.
3. Cut down for the highlights with meshoptimizer.
