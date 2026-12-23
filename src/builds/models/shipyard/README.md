# Shipyard

An open dock under three arches, a ship half built, a yellow crane.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `shipyard.glb` | textured model from that one picture, about 282,000 faces, 2K texture |
| `shipyard-low.glb` | the same mesh cut to about 19,400 faces, for the highlights |

## Steps (Sogni, 2026-12-23)

1. Model from the one picture: Pixal3D (`pixal3d_int8_i23d`), shape resolution 1536, 300 000 faces, 2K texture.
2. `tools/model-kit/finish.mjs` with `--kind front` and `--cut "y < -0.155" --white` (a made-up part under the floor; the ship stays grey in a team); brightened 1.47 times.
3. Light version for Last Man Standing's map: `tools/model-kit/game.mjs src/ships/game 512 shipyard`.
