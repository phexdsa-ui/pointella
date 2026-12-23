# Hive queen

"The Crowned Growth": a hill of flesh and glowing eggs with a horned head and scythe claws. Phex picked her from two pictures on
2026-12-23, in place of a striped queen ("more like a biomass").

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni (2026-12-23) |
| `hive.glb` | textured model from that one picture, about 300,000 faces, 2K texture, with its fine relief and shine |
| `hive-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 700,000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` with `--kind front --maps --tip 30 --ember 0.95,90`: leaned back so her head shows from above, the eggs
   lifted to a glow.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 1024 hive`.
