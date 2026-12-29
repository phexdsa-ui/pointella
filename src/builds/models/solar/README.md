# Solar array

A square mast with an amber lamp, two big panels.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `solar.glb` | the full model, 17 000 faces as drawn |
| `solar-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `solar-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> solar
python3 tools/blender/low.py <tmp>/solar.blend hull:260,14000,.3,.022 <tmp>/solar-light.glb 1024
node tools/blender/pack.mjs <tmp>/solar.glb src/builds/models/solar/solar.glb
node tools/blender/pack.mjs <tmp>/solar-light.glb src/builds/models/solar/solar-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/solar-light-lines.glb src/builds/models/solar/solar-low.glb
node tools/model-kit/game.mjs src/ships/game 512 solar
```
