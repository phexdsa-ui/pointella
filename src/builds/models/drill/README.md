# Drill

A lattice tower on a platform, bolted to an asteroid with ore veins.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Z-Image Turbo (2026-12-22) |
| `drill.glb` | the full model, 105 000 faces as drawn |
| `drill-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `drill-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> drill
python3 tools/blender/low.py <tmp>/drill.blend hull:260,14000,.3,.022 <tmp>/drill-light.glb 1024
node tools/blender/pack.mjs <tmp>/drill.glb src/builds/models/drill/drill.glb
node tools/blender/pack.mjs <tmp>/drill-light.glb src/builds/models/drill/drill-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/drill-light-lines.glb src/builds/models/drill/drill-low.glb
node tools/model-kit/game.mjs src/ships/game 512 drill
```
