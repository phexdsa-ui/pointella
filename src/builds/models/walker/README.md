# The Walker

A boss to come: a shell of plates on four legs, one eye, a tail with a sting, after the mock-up of the galaxy's titans. It steps on the spot. Built in Blender by script (Phex: "build them"). Nothing in the game uses it yet, so it has no light copy for the map.
How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `walker.glb` | the full model, 177 000 faces as drawn, 8.3 MB |
| `walker-low.glb` | the shapes whose edges glow in the highlights |

Its parts: `Body`, `Head`, `Tail`, and `Leg`, `Shin`, `Foot` four times each. What turns about what: `JOINTS` in `src/builds/alive.js`.

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_builds.py <tmp> 2048
python3 tools/blender/textures_titans.py <tmp>
python3 tools/blender/titans.py <tmp> <tmp> walker
python3 tools/blender/low.py <tmp>/walker.blend hull:260,14000,.2,.022 <tmp>/walker-light.glb 1024
node tools/blender/pack.mjs <tmp>/walker.glb src/builds/models/walker/walker.glb
node tools/blender/pack.mjs --lines <tmp>/walker-light-lines.glb src/builds/models/walker/walker-low.glb
```
