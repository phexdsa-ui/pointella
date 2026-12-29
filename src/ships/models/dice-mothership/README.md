# Dice mothership

A D20 core in rings of dice on gold trusses; Phex designed it.

Built by code in Blender after its design picture, since 2026-12-29. Phex: "buildings and dice ships. but see that the dices have soft edges".
Before that it was a Sogni model from the picture. How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `dice-mothership.glb` | the model, 251 000 faces as drawn |
| `dice-mothership-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from it: the map's and the fights' meshes come from this one |
| `dice-mothership-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_dice.py <tmp>
python3 tools/blender/dice.py <tmp> <tmp> dice-mothership
python3 tools/blender/low.py <tmp>/dice-mothership.blend hull:260,14000,.14,.05 <tmp>/dice-mothership-light.glb 1024
node tools/blender/pack.mjs <tmp>/dice-mothership.glb src/ships/models/dice-mothership/dice-mothership.glb
node tools/blender/pack.mjs <tmp>/dice-mothership-light.glb src/ships/models/dice-mothership/dice-mothership-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/dice-mothership-light-lines.glb src/ships/models/dice-mothership/dice-mothership-low.glb
node tools/model-kit/game.mjs src/ships/game 1024 dice-mothership
```
