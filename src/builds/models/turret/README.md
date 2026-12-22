# Turret

A gun head on a wide armoured plate, two long barrels.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Z-Image Turbo (2026-12-22) |
| `turret.glb` | textured model from that one picture, about 299 000 faces, 2K texture |
| `turret-low.glb` | the same mesh cut to about 19 700 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, the barrels to +z, colour texture only, brightened 1.3 times, compressed.
3. Cut down for the highlights with meshoptimizer.
