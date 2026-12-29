# Dice Bulwark

A flagship of Last Man Standing (`guard` in `FLAGS`, `games/lms/rules.js`), dice look.

Built by code in Blender after its design picture, since 2026-12-29. Phex: "buildings and dice ships. but see that the dices have soft edges".
Before that it was a Sogni model from the picture. How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-22), made on Sogni with Qwen Image Edit 2511 from the picture of our own `src/ships/models/dice-cruiser/` |
| `dice-guard.glb` | the model, 175 000 faces as drawn |
| `dice-guard-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from it: the map's and the fights' meshes come from this one |
| `dice-guard-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_dice.py <tmp>
python3 tools/blender/dice.py <tmp> <tmp> dice-guard
python3 tools/blender/low.py <tmp>/dice-guard.blend hull:260,14000,.14,.05 <tmp>/dice-guard-light.glb 1024
node tools/blender/pack.mjs <tmp>/dice-guard.glb src/ships/models/dice-guard/dice-guard.glb
node tools/blender/pack.mjs <tmp>/dice-guard-light.glb src/ships/models/dice-guard/dice-guard-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/dice-guard-light-lines.glb src/ships/models/dice-guard/dice-guard-low.glb
node tools/model-kit/game.mjs src/ships/game 512 dice-guard
node tools/model-kit/game.mjs --high src/ships/game-high 1024 dice-guard
```
