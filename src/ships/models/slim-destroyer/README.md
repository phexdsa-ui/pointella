# Slim destroyer

A ship of the Terran fleet: worn graphite plates, teal lines. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `slim-destroyer.glb` | the ship: tiling plates with relief, shine and lights |
| `slim-destroyer-light.glb` | the light copy for the map's pictures and the fights |
| `slim-destroyer-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/terran.py <tmp> <tmp> slim-destroyer
python3 tools/blender/low.py <tmp>/slim-destroyer.blend hull:260,14000,.14,.05 <tmp>/slim-destroyer-light.glb 1024
node tools/blender/pack.mjs <tmp>/slim-destroyer.glb src/ships/models/slim-destroyer/slim-destroyer.glb
node tools/blender/pack.mjs <tmp>/slim-destroyer-light.glb src/ships/models/slim-destroyer/slim-destroyer-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/slim-destroyer-light-lines.glb src/ships/models/slim-destroyer/slim-destroyer-low.glb
node tools/model-kit/game.mjs src/ships/game 256 slim-destroyer
node tools/model-kit/game.mjs --high src/ships/game-high 1024 slim-destroyer
```
