# Jammer

A flagship of Last Man Standing (`jam` in `FLAGS`, `games/lms/rules.js`), Terran look: a radar dish as big as its bow, and a tall mast.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo |
| `flag-jam.glb` | textured model from that one picture, about 293 000 faces, 2K texture |
| `flag-jam-low.glb` | the same mesh cut to about 19 400 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, nose to +z (so `turn: 0`), colour texture only, brightened 1.25 times,
   a glowing disc added in each of its two engine nozzles, compressed.
3. Cut down for the highlights with meshoptimizer.
