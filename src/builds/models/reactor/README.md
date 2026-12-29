# Gas reactor

A reactor ring round a chimney, four lilac gas spheres.

Built by code in Blender after its design picture, since 2026-12-29 (Phex: "buildings and dice ships"); before that a Sogni model from the picture.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture made on Sogni with Krea 2 Turbo (2026-12-23) |
| `reactor.glb` | the full model, 38 000 faces as drawn |
| `reactor-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from the full one: the map's meshes come from it |
| `reactor-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp>
python3 tools/blender/builds.py <tmp> <tmp> reactor
python3 tools/blender/low.py <tmp>/reactor.blend hull:260,14000,.3,.022 <tmp>/reactor-light.glb 1024
node tools/blender/pack.mjs <tmp>/reactor.glb src/builds/models/reactor/reactor.glb
node tools/blender/pack.mjs <tmp>/reactor-light.glb src/builds/models/reactor/reactor-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/reactor-light-lines.glb src/builds/models/reactor/reactor-low.glb
node tools/model-kit/game.mjs src/ships/game 512 reactor
```
