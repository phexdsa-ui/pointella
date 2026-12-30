# The rift anchor

Rift Breach's anchor: a crystal in three claws on an eight-sided plate. Each level adds parts: shield masts (1), a gun (2), the
mending ring and a crane (3). Built in Blender by script (Phex on the Aerie:
"Yes, and do the others this way too"). How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `rift-anchor.glb` | the full model, 53 000 faces as drawn, 5.8 MB |
| `rift-anchor-light.glb` | 2 000 faces with one picture of its own (1024 px), baked from the full one |
| `rift-anchor-low.glb` | the shapes whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/anchor.py <tmp> <tmp>/rift-anchor.glb 3
python3 tools/blender/low.py <tmp>/rift-anchor.blend tools/blender/anchor_low.py <tmp>/rift-anchor-light.glb
node tools/blender/pack.mjs <tmp>/rift-anchor.glb src/builds/models/rift-anchor/rift-anchor.glb
node tools/blender/pack.mjs <tmp>/rift-anchor-light.glb src/builds/models/rift-anchor/rift-anchor-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/rift-anchor-light-lines.glb src/builds/models/rift-anchor/rift-anchor-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 rift-anchor-0 rift-anchor-1 rift-anchor-2 rift-anchor-3
```
