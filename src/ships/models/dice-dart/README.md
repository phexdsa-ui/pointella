# Dice dart

A D4 body, point forward, with two cube engines on gold struts (the picture without numbers).

Built by code in Blender after its design picture, since 2026-12-29. Phex: "buildings and dice ships. but see that the dices have soft edges".
Before that it was a Sogni model from the picture. How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21), made on the Tripo website |
| `dice-dart.glb` | the model, 34 000 faces as drawn |
| `dice-dart-light.glb` | about 14 000 faces with one picture of its own (1024 px), baked from it: the map's and the fights' meshes come from this one |
| `dice-dart-low.glb` | the large pieces, whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/textures_dice.py <tmp>
python3 tools/blender/dice.py <tmp> <tmp> dice-dart
python3 tools/blender/low.py <tmp>/dice-dart.blend hull:260,14000,.14,.05 <tmp>/dice-dart-light.glb 1024
node tools/blender/pack.mjs <tmp>/dice-dart.glb src/ships/models/dice-dart/dice-dart.glb
node tools/blender/pack.mjs <tmp>/dice-dart-light.glb src/ships/models/dice-dart/dice-dart-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/dice-dart-light-lines.glb src/ships/models/dice-dart/dice-dart-low.glb
node tools/model-kit/game.mjs src/ships/game 256 dice-dart
node tools/model-kit/game.mjs --high src/ships/game-high 1024 dice-dart
```
