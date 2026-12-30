# Gravity mothership

A ship of the Gravity fleet: dark green armour, ice blue rings. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/cruiser/` (its three-quarter view) |
| `gravity-mothership.glb` | the ship: tiling plates with relief, shine and lights |
| `gravity-mothership-light.glb` | the light copy for the map's pictures and the fights |
| `gravity-mothership-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/gravity.py <tmp> <tmp> gravity-mothership
python3 tools/blender/low.py <tmp>/gravity-mothership.blend hull:260,14000,.14,.05 <tmp>/gravity-mothership-light.glb 1024
node tools/blender/pack.mjs <tmp>/gravity-mothership.glb src/ships/models/gravity-mothership/gravity-mothership.glb
node tools/blender/pack.mjs <tmp>/gravity-mothership-light.glb src/ships/models/gravity-mothership/gravity-mothership-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/gravity-mothership-light-lines.glb src/ships/models/gravity-mothership/gravity-mothership-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 gravity-mothership
```
