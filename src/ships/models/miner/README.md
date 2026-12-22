# Mining ship

Two drill arms, an open hopper full of ore. The first picture stood on legs with its drills down; both were changed.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo and Qwen Image Edit 2511 |
| `miner.glb` | textured model from that one picture, about 290 000 faces, 2K texture |
| `miner-low.glb` | the same mesh cut to about 20 000 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, nose to +z (so `turn: 0`), colour texture only, brightened 1.6 times,
   a glowing disc added in each engine nozzle, compressed.
3. Cut down for the highlights with meshoptimizer.
