# Station

Your team's base: a tower with a wheel of lights round it.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Z-Image Turbo (2026-12-22) |
| `station.glb` | the full model, 34 000 faces as drawn |
| `station-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `station-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> station
python3 tools/blender/low.py <tmp>/station.blend hull:260,14000,.3,.022 <tmp>/station-light.glb 1024
node tools/blender/pack.mjs <tmp>/station.glb src/builds/models/station/station.glb
node tools/blender/pack.mjs <tmp>/station-light.glb src/builds/models/station/station-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/station-light-lines.glb src/builds/models/station/station-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 station
```
