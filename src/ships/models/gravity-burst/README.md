# Gravity Burster

A ship of the Gravity fleet: dark green armour, ice blue rings. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/cruiser/` (its three-quarter view) |
| `gravity-burst.glb` | the ship: tiling plates with relief, shine and lights |
| `gravity-burst-light.glb` | the light copy for the map's pictures and the fights |
| `gravity-burst-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/gravity.py <tmp> <tmp> gravity-burst
python3 tools/blender/low.py <tmp>/gravity-burst.blend hull:260,14000,.14,.05 <tmp>/gravity-burst-light.glb 1024
node tools/blender/pack.mjs <tmp>/gravity-burst.glb src/ships/models/gravity-burst/gravity-burst.glb
node tools/blender/pack.mjs <tmp>/gravity-burst-light.glb src/ships/models/gravity-burst/gravity-burst-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/gravity-burst-light-lines.glb src/ships/models/gravity-burst/gravity-burst-low.glb
node tools/model-kit/game.mjs src/ships/game 512 gravity-burst
node tools/model-kit/game.mjs --high src/ships/game-high 1024 gravity-burst
```
