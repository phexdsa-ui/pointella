# Shipyard

An open dock under three arches, a ship half built, a yellow crane.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `shipyard.glb` | the full model, 17 000 faces as drawn |
| `shipyard-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `shipyard-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> shipyard
python3 tools/blender/low.py <tmp>/shipyard.blend hull:260,14000,.3,.022 <tmp>/shipyard-light.glb 1024
node tools/blender/pack.mjs <tmp>/shipyard.glb src/builds/models/shipyard/shipyard.glb
node tools/blender/pack.mjs <tmp>/shipyard-light.glb src/builds/models/shipyard/shipyard-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/shipyard-light-lines.glb src/builds/models/shipyard/shipyard-low.glb
node tools/model-kit/game.mjs src/ships/game 512 shipyard
```
