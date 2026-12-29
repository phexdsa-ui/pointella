# Dice Shifter

A flagship of Last Man Standing (`shift` in `FLAGS`, `games/lms/rules.js`), dice look.

Built by code in Blender after its design picture, since 2026-12-29. Phex: "buildings and dice ships. but see that the dices have soft edges".
Before that it was a Sogni model from the picture. How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/dice-dart/` |
| `dice-shift.glb` | the model, 51 000 faces as drawn |
| `dice-shift-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from it: the map's and the fights' meshes come from this one |
| `dice-shift-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_dice.py <tmp>
python3 tools/blender/dice.py <tmp> <tmp> dice-shift
python3 tools/blender/low.py <tmp>/dice-shift.blend hull:260,14000,.14,.05 <tmp>/dice-shift-light.glb 1024
node tools/blender/pack.mjs <tmp>/dice-shift.glb src/ships/models/dice-shift/dice-shift.glb
node tools/blender/pack.mjs <tmp>/dice-shift-light.glb src/ships/models/dice-shift/dice-shift-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/dice-shift-light-lines.glb src/ships/models/dice-shift/dice-shift-low.glb
node tools/model-kit/game.mjs src/ships/game 512 dice-shift
node tools/model-kit/game.mjs --high src/ships/game-high 1024 dice-shift
```
