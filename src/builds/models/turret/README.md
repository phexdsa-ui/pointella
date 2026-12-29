# Turret

A gun head on a wide armoured plate, two long barrels.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Z-Image Turbo (2026-12-22) |
| `turret.glb` | the full model, 16 000 faces as drawn |
| `turret-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `turret-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> turret
python3 tools/blender/low.py <tmp>/turret.blend hull:260,14000,.3,.022 <tmp>/turret-light.glb 1024
node tools/blender/pack.mjs <tmp>/turret.glb src/builds/models/turret/turret.glb
node tools/blender/pack.mjs <tmp>/turret-light.glb src/builds/models/turret/turret-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/turret-light-lines.glb src/builds/models/turret/turret-low.glb
node tools/model-kit/game.mjs src/ships/game 512 turret
```
