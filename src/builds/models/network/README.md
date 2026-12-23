# Suppression network

Six pylons round a caged magenta sphere.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `network.glb` | textured model from that one picture, about 298,000 faces, 2K texture |
| `network-low.glb` | the same mesh cut to about 19,400 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs` with `--kind round`; brightened 1.21 times.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 512 network`.
