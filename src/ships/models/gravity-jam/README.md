# Gravity Jammer

A ship of the Gravity fleet: dark green armour, ice blue rings. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/cruiser/` (its three-quarter view) |
| `gravity-jam.glb` | the ship: tiling plates with relief, shine and lights |
| `gravity-jam-light.glb` | the light copy for the map's pictures and the fights |
| `gravity-jam-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/gravity.py <tmp> <tmp> gravity-jam
python3 tools/blender/low.py <tmp>/gravity-jam.blend hull:260,14000,.14,.05 <tmp>/gravity-jam-light.glb 1024
node tools/blender/pack.mjs <tmp>/gravity-jam.glb src/ships/models/gravity-jam/gravity-jam.glb
node tools/blender/pack.mjs <tmp>/gravity-jam-light.glb src/ships/models/gravity-jam/gravity-jam-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/gravity-jam-light-lines.glb src/ships/models/gravity-jam/gravity-jam-low.glb
node tools/model-kit/game.mjs src/ships/game 512 gravity-jam
node tools/model-kit/game.mjs --high src/ships/game-high 1024 gravity-jam
```
