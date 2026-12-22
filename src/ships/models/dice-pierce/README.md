# Dice Piercer

A flagship of Last Man Standing (`pierce` in `FLAGS`, `games/lms/rules.js`), dice look.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/dice-destroyer/` |
| `dice-pierce.glb` | textured model from that one picture, about 299 000 faces, 2K texture |
| `dice-pierce-low.glb` | the same mesh cut to about 20 000 faces, for the highlights |

## Steps (Sogni, 2026-12-22)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. Levelled by its mirror plane, nose to +z (so `turn: 0`), colour texture only, brightened 1.3 times,
   white parts made neutral so the team colour leaves them white, compressed. No glow added in the engines.
3. Cut down for the highlights with meshoptimizer.
