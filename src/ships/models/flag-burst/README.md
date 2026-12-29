# Burster

A ship of the Terran fleet: worn graphite plates, teal lines. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo |
| `flag-burst.glb` | the ship: tiling plates with relief, shine and lights |
| `flag-burst-light.glb` | the light copy for the map's pictures and the fights |
| `flag-burst-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/terran.py <tmp> <tmp> flag-burst
python3 tools/blender/low.py <tmp>/flag-burst.blend hull:260,14000,.14,.05 <tmp>/flag-burst-light.glb 1024
node tools/blender/pack.mjs <tmp>/flag-burst.glb src/ships/models/flag-burst/flag-burst.glb
node tools/blender/pack.mjs <tmp>/flag-burst-light.glb src/ships/models/flag-burst/flag-burst-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/flag-burst-light-lines.glb src/ships/models/flag-burst/flag-burst-low.glb
node tools/model-kit/game.mjs src/ships/game 512 flag-burst
node tools/model-kit/game.mjs --high src/ships/game-high 1024 flag-burst
```
