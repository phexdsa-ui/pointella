# The pirate nest

For the Pirate Hunt (docs/lms/roadmap.md): halls of patched hulls, cranes and guns on a rock. The cranes and guns turn. Built in Blender by script (Phex: "build them"). Nothing in the game uses it yet, so it has no light copy for the map.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `nest.glb` | the full model, 121 000 faces as drawn, 9.6 MB |
| `nest-low.glb` | the shapes whose edges glow in the highlights |

Its parts: `Rock`, `Halls`, `Works`, six `Gun`, two `Crane` and their `Foot`. What turns about what: `JOINTS` in `src/builds/alive.js`.

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp> 2048
python3 tools/blender/textures_titans.py <tmp>
python3 tools/blender/titans.py <tmp> <tmp> nest
python3 tools/blender/low.py <tmp>/nest.blend hull:260,14000,.2,.022 <tmp>/nest-light.glb 1024
node tools/blender/pack.mjs <tmp>/nest.glb src/builds/models/nest/nest.glb
node tools/blender/pack.mjs --lines <tmp>/nest-light-lines.glb src/builds/models/nest/nest-low.glb
```
