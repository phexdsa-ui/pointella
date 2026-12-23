# Ancient bastion

A round stone fort with two bronze twin guns.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `bastion.glb` | textured model from that one picture, about 296,000 faces, 2K texture |
| `bastion-low.glb` | the same mesh cut to about 19,800 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs` with `--kind front`; brightened 1.58 times.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 512 bastion`.
