# Shifter

A ship of the Terran fleet: worn graphite plates, teal lines. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo |
| `flag-shift.glb` | the ship: tiling plates with relief, shine and lights |
| `flag-shift-light.glb` | the light copy for the map's pictures and the fights |
| `flag-shift-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/terran.py <tmp> <tmp> flag-shift
python3 tools/blender/low.py <tmp>/flag-shift.blend hull:260,14000,.14,.05 <tmp>/flag-shift-light.glb 1024
node tools/blender/pack.mjs <tmp>/flag-shift.glb src/ships/models/flag-shift/flag-shift.glb
node tools/blender/pack.mjs <tmp>/flag-shift-light.glb src/ships/models/flag-shift/flag-shift-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/flag-shift-light-lines.glb src/ships/models/flag-shift/flag-shift-low.glb
node tools/model-kit/game.mjs src/ships/game 512 flag-shift
node tools/model-kit/game.mjs --high src/ships/game-high 1024 flag-shift
```
