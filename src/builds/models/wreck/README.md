# Wrecked ship

A heavy cruiser that lost its last fight.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Qwen Image Edit 2511 from the picture of our own heavy cruiser (`src/ships/models/heavy-cruiser/`) (2026-12-22) |
| `wreck.glb` | textured model from that one picture, about 295 000 faces, 2K texture |
| `wreck-low.glb` | the same mesh cut to about 19 500 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, nose to +z, colour texture only, brightened 1.3 times, compressed. No engine glow: its engines are dead.
3. Cut down for the highlights with meshoptimizer.
