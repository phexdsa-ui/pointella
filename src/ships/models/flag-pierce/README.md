# Piercer

A flagship of Last Man Standing (`pierce` in `FLAGS`, `games/lms/rules.js`), Terran look: a needle with a white steel tip.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo |
| `flag-pierce.glb` | textured model from that one picture, about 287 000 faces, 2K texture |
| `flag-pierce-low.glb` | the same mesh cut to about 19 700 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, nose to +z (so `turn: 0`), colour texture only, brightened 1.4 times,
   a glowing disc added in each of its three engine nozzles, compressed. A loose pod floating beside the hull is cut away, and the white steel made neutral, so the team colour (which looks for bright, bluish spots) leaves it white.
3. Cut down for the highlights with meshoptimizer.
