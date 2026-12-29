# Warp portal

An upright gate with a swirl of light in it.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Z-Image Turbo (2026-12-22) |
| `portal.glb` | the full model, 27 000 faces as drawn |
| `portal-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `portal-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> portal
python3 tools/blender/low.py <tmp>/portal.blend hull:260,14000,.3,.022 <tmp>/portal-light.glb 1024
node tools/blender/pack.mjs <tmp>/portal.glb src/builds/models/portal/portal.glb
node tools/blender/pack.mjs <tmp>/portal-light.glb src/builds/models/portal/portal-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/portal-light-lines.glb src/builds/models/portal/portal-low.glb
node tools/model-kit/game.mjs src/ships/game 512 portal
```
