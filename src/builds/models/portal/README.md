# Warp portal

An upright gate with a swirl of light in it.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Z-Image Turbo (2026-12-22) |
| `portal.glb` | textured model from that one picture, about 259 000 faces, 2K texture |
| `portal-low.glb` | the same mesh cut to about 19 500 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, the swirl to +z, colour texture only, brightened 1.1 times, compressed. The model had a closed back behind the swirl; those faces are cut away, so it is open from behind.
3. Cut down for the highlights with meshoptimizer.
