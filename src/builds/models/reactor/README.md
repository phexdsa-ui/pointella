# Gas reactor

A reactor ring round a chimney, four lilac gas spheres.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `reactor.glb` | textured model from that one picture, about 274,000 faces, 2K texture |
| `reactor-low.glb` | the same mesh cut to about 19,600 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs` with `--kind round` and `--cut "y < -0.12"` (a made-up pot under the platform); brightened 1.45 times.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 512 reactor`.
