# Regal destroyer

A ship of the Regal fleet: smooth white shells, polished gold, blue gems. Built by code in Blender since 2026-12-29 ([docs/blender.md](../../../../docs/blender.md)), after its picture; before that it was a model made from the picture.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone, then set on plain grey ground |
| `regal-destroyer.glb` | the ship: tiling plates with relief, shine and lights |
| `regal-destroyer-light.glb` | the light copy for the map's pictures and the fights |
| `regal-destroyer-low.glb` | the cut-down mesh the highlights sit on |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/textures_regal.py <tmp>
python3 tools/blender/regal.py <tmp> <tmp> regal-destroyer
python3 tools/blender/low.py <tmp>/regal-destroyer.blend hull:260,14000,.14,.05 <tmp>/regal-destroyer-light.glb 1024
node tools/blender/pack.mjs <tmp>/regal-destroyer.glb src/ships/models/regal-destroyer/regal-destroyer.glb
node tools/blender/pack.mjs <tmp>/regal-destroyer-light.glb src/ships/models/regal-destroyer/regal-destroyer-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/regal-destroyer-light-lines.glb src/ships/models/regal-destroyer/regal-destroyer-low.glb
node tools/model-kit/game.mjs src/ships/game 256 regal-destroyer
node tools/model-kit/game.mjs --high src/ships/game-high 1024 regal-destroyer
```
