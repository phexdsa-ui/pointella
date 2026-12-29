# The headquarters

Rift Breach's headquarters: stepped roofs, six towers, three triple guns, an amber dome, an aerial. Its shield is drawn by the game. Built in Blender by script (Phex on the Aerie:
"Yes, and do the others this way too"). How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `hq.glb` | the full model, 113 000 faces as drawn, 6.1 MB |
| `hq-light.glb` | 3 900 faces with one picture of its own (1024 px), baked from the full one |
| `hq-low.glb` | the shapes whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/hq.py <tmp> <tmp>/hq.glb
python3 tools/blender/low.py <tmp>/hq.blend tools/blender/hq_low.py <tmp>/hq-light.glb
node tools/blender/pack.mjs <tmp>/hq.glb src/builds/models/hq/hq.glb
node tools/blender/pack.mjs <tmp>/hq-light.glb src/builds/models/hq/hq-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/hq-light-lines.glb src/builds/models/hq/hq-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 hq
```
