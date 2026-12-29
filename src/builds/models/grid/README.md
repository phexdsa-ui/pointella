# Defence grid

A bunker with a gun dome and a blue shield ring.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `grid.glb` | the full model, 29 000 faces as drawn |
| `grid-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `grid-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> grid
python3 tools/blender/low.py <tmp>/grid.blend hull:260,14000,.3,.022 <tmp>/grid-light.glb 1024
node tools/blender/pack.mjs <tmp>/grid.glb src/builds/models/grid/grid.glb
node tools/blender/pack.mjs <tmp>/grid-light.glb src/builds/models/grid/grid-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/grid-light-lines.glb src/builds/models/grid/grid-low.glb
node tools/model-kit/game.mjs src/ships/game 512 grid
```
