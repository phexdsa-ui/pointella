# Space whale

A dark whale with long fins and lights along its side.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `whale.glb` | textured model from that one picture, about 300,000 faces, 2K texture, with its fine relief and shine |
| `whale-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 700,000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` with `--kind ship --gain 1.5 --maps --faces 300000 --texture 2048`; brightened 1.5 times.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 1024 whale`.
