# Jammer

A ship of the Terran fleet: worn graphite plates, teal lines. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo |
| `flag-jam.glb` | the ship: tiling plates with relief, shine and lights |
| `flag-jam-light.glb` | the light copy for the map's pictures and the fights |
| `flag-jam-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/terran.py <tmp> <tmp> flag-jam
python3 tools/blender/low.py <tmp>/flag-jam.blend hull:260,14000,.14,.05 <tmp>/flag-jam-light.glb 1024
node tools/blender/pack.mjs <tmp>/flag-jam.glb src/ships/models/flag-jam/flag-jam.glb
node tools/blender/pack.mjs <tmp>/flag-jam-light.glb src/ships/models/flag-jam/flag-jam-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/flag-jam-light-lines.glb src/ships/models/flag-jam/flag-jam-low.glb
node tools/model-kit/game.mjs src/ships/game 512 flag-jam
node tools/model-kit/game.mjs --high src/ships/game-high 1024 flag-jam
```
