# Suppression network

Six pylons round a caged magenta sphere.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `network.glb` | the full model, 56 000 faces as drawn |
| `network-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `network-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> network
python3 tools/blender/low.py <tmp>/network.blend hull:260,14000,.3,.022 <tmp>/network-light.glb 1024
node tools/blender/pack.mjs <tmp>/network.glb src/builds/models/network/network.glb
node tools/blender/pack.mjs <tmp>/network-light.glb src/builds/models/network/network-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/network-light-lines.glb src/builds/models/network/network-low.glb
node tools/model-kit/game.mjs src/ships/game 512 network
```
