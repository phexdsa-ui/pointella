# Mothership

A ship of the Terran fleet: worn graphite plates, teal lines. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `mothership.glb` | the ship: tiling plates with relief, shine and lights |
| `mothership-light.glb` | the light copy for the map's pictures and the fights |
| `mothership-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/terran.py <tmp> <tmp> mothership
python3 tools/blender/low.py <tmp>/mothership.blend hull:260,14000,.14,.05 <tmp>/mothership-light.glb 1024
node tools/blender/pack.mjs <tmp>/mothership.glb src/ships/models/mothership/mothership.glb
node tools/blender/pack.mjs <tmp>/mothership-light.glb src/ships/models/mothership/mothership-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/mothership-light-lines.glb src/ships/models/mothership/mothership-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 mothership
```
