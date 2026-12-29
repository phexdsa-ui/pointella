# The Aerie

Your team's harbour: a ring on eight spokes round a tall spire, six landing pads, the Merc dock as a pier with six
berths, and the teleporter's gate opposite. Built in Blender by script (Phex on the spire as a trial: "try it", then
"Yes, and do the others this way too"). How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `aerie.glb` | the full model: eight parts used 36 times, 637 000 faces as drawn, tiling 2K textures, 12.6 MB |
| `aerie-light.glb` | 13 230 faces with one picture of its own (1024 px), baked from the full one; the map's copy is made from it |
| `aerie-low.glb` | the shapes whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/station.py <tmp> <tmp>/station.glb            # also station.blend
python3 tools/blender/low.py <tmp>/station.blend tools/blender/station_low.py <tmp>/aerie-light.glb
node tools/blender/pack.mjs <tmp>/station.glb src/builds/models/aerie/aerie.glb
node tools/blender/pack.mjs <tmp>/aerie-light.glb src/builds/models/aerie/aerie-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/aerie-light-lines.glb src/builds/models/aerie/aerie-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 aerie
```
