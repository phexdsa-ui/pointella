# Veil anchor

An obelisk with a white orb and three floating blue rings.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `anchor.glb` | textured model from that one picture, about 287,000 faces, 2K texture |
| `anchor-low.glb` | the same mesh cut to about 19,900 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs` with `--kind round` and `--cut "z < -0.21 && y < -0.2"` (a loose bottle behind it); brightened 1 times.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 512 anchor`.
