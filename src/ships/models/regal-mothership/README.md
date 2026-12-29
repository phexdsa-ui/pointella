# Regal mothership

A ship of the Regal fleet: smooth white shells, polished gold, blue gems. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from the first Crown's picture |
| `regal-mothership.glb` | the ship: tiling plates with relief, shine and lights |
| `regal-mothership-light.glb` | the light copy for the map's pictures and the fights |
| `regal-mothership-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/regal.py <tmp> <tmp> regal-mothership
python3 tools/blender/low.py <tmp>/regal-mothership.blend hull:260,14000,.14,.05 <tmp>/regal-mothership-light.glb 1024
node tools/blender/pack.mjs <tmp>/regal-mothership.glb src/ships/models/regal-mothership/regal-mothership.glb
node tools/blender/pack.mjs <tmp>/regal-mothership-light.glb src/ships/models/regal-mothership/regal-mothership-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/regal-mothership-light-lines.glb src/ships/models/regal-mothership/regal-mothership-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 regal-mothership
```
