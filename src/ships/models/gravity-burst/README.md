# Gravity Burster

A flagship of Last Man Standing (`burst` in `FLAGS`, `games/lms/rules.js`), gravity look.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/cruiser/` (its three-quarter view) |
| `gravity-burst.glb` | textured model from that one picture, about 291 000 faces, 2K texture |
| `gravity-burst-low.glb` | the same mesh cut to about 19 200 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, its roll put right from its sisters (same picture angle), the bow moved back against the core it floated clear of, nose to +z (so `turn: 0`), colour texture only, brightness times 1.4,
   white parts made neutral so the team colour leaves them white, compressed. No glow added in the engines.
3. Cut down for the highlights with meshoptimizer.
