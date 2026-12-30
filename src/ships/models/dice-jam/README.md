# Dice Jammer

A flagship of Last Man Standing (`jam` in `FLAGS`, `games/lms/rules.js`), dice look.

Built by code in Blender after its design picture, since 2026-12-29. Phex: "buildings and dice ships. but see that the dices have soft edges".
Before that it was a Sogni model from the picture. How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Z-Image Turbo |
| `dice-jam.glb` | the model, 47 000 faces as drawn |
| `dice-jam-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from it: the map's and the fights' meshes come from this one |
| `dice-jam-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_dice.py <tmp>
python3 tools/blender/dice.py <tmp> <tmp> dice-jam
python3 tools/blender/low.py <tmp>/dice-jam.blend hull:260,14000,.14,.05 <tmp>/dice-jam-light.glb 1024
node tools/blender/pack.mjs <tmp>/dice-jam.glb src/ships/models/dice-jam/dice-jam.glb
node tools/blender/pack.mjs <tmp>/dice-jam-light.glb src/ships/models/dice-jam/dice-jam-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/dice-jam-light-lines.glb src/ships/models/dice-jam/dice-jam-low.glb
node tools/model-kit/game.mjs src/ships/game 512 dice-jam
node tools/model-kit/game.mjs --high src/ships/game-high 1024 dice-jam
```
