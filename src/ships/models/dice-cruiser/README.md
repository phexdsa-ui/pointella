# Dice cruiser

A chain of dice from a D12 bridge back to four engine blocks.

Built by code in Blender after its design picture, since 2026-12-29. Phex: "buildings and dice ships. but see that the dices have soft edges".
Before that it was a Sogni model from the picture. How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `dice-cruiser.glb` | the model, 256 000 faces as drawn |
| `dice-cruiser-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from it: the map's and the fights' meshes come from this one |
| `dice-cruiser-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_dice.py <tmp>
python3 tools/blender/dice.py <tmp> <tmp> dice-cruiser
python3 tools/blender/low.py <tmp>/dice-cruiser.blend hull:260,14000,.14,.05 <tmp>/dice-cruiser-light.glb 1024
node tools/blender/pack.mjs <tmp>/dice-cruiser.glb src/ships/models/dice-cruiser/dice-cruiser.glb
node tools/blender/pack.mjs <tmp>/dice-cruiser-light.glb src/ships/models/dice-cruiser/dice-cruiser-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/dice-cruiser-light-lines.glb src/ships/models/dice-cruiser/dice-cruiser-low.glb
node tools/model-kit/game.mjs src/ships/game 256 dice-cruiser
node tools/model-kit/game.mjs --high src/ships/game-high 1024 dice-cruiser
```
