# The Dice colossus

A boss to come: a giant of dice round a burning core, after the mock-up of the galaxy's titans. It looks round and stirs its arms. Built in Blender by script (Phex: "build them"). Nothing in the game uses it yet, so it has no light copy for the map.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `colossus.glb` | the full model, 137 000 faces as drawn, 9.5 MB |
| `colossus-low.glb` | the shapes whose edges glow in the highlights |

Its parts: `Body`, `Hips`, `Head`, and `Shoulder`, `Forearm`, `Hand`, `Thigh`, `Shin`, `Foot`, each `-L` and `-R`. What turns about what: `JOINTS` in `src/builds/alive.js`.

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp> 2048
python3 tools/blender/textures_titans.py <tmp>
python3 tools/blender/titans.py <tmp> <tmp> colossus
python3 tools/blender/low.py <tmp>/colossus.blend hull:260,14000,.2,.022 <tmp>/colossus-light.glb 1024
node tools/blender/pack.mjs <tmp>/colossus.glb src/builds/models/colossus/colossus.glb
node tools/blender/pack.mjs --lines <tmp>/colossus-light-lines.glb src/builds/models/colossus/colossus-low.glb
```
