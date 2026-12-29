# Regal Jammer

A ship of the Regal fleet: smooth white shells, polished gold, blue gems. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from a sister ship's picture and words |
| `regal-jam.glb` | the ship: tiling plates with relief, shine and lights |
| `regal-jam-light.glb` | the light copy for the map's pictures and the fights |
| `regal-jam-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/regal.py <tmp> <tmp> regal-jam
python3 tools/blender/low.py <tmp>/regal-jam.blend hull:260,14000,.14,.05 <tmp>/regal-jam-light.glb 1024
node tools/blender/pack.mjs <tmp>/regal-jam.glb src/ships/models/regal-jam/regal-jam.glb
node tools/blender/pack.mjs <tmp>/regal-jam-light.glb src/ships/models/regal-jam/regal-jam-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/regal-jam-light-lines.glb src/ships/models/regal-jam/regal-jam-low.glb
node tools/model-kit/game.mjs src/ships/game 512 regal-jam
node tools/model-kit/game.mjs --high src/ships/game-high 1024 regal-jam
```
