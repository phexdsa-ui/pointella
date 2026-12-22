# Hauler

A cargo ship for the supply convoys: a trial of Sogni's 3D generator, waiting for Phex's verdict.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo and Qwen Image Edit 2511 |
| `hauler.glb` | textured model from that one picture, about 290 000 faces, 2K texture |
| `hauler-low.glb` | the same mesh cut to about 19 000 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
   Four views (`pixal3d_multiview_int8_i23d`) came out worse.
2. Levelled by its mirror plane, nose to +z (so `turn: 0`), colour texture only, brightened 1.7 times,
   a glowing disc added in each engine nozzle, compressed.
3. Cut down for the highlights with meshoptimizer.
