# The Vault

The core's boss: a twenty-sided die the size of a moon. Its plates swing out; inside turn a gold cage and a rose crystal round the
white core. The story scene (`games/scene.html`, `src/story/vault.js` `wear`) uses the light copy. Built in Blender by script (Phex on the Aerie:
"Yes, and do the others this way too"). How: [docs/blender.md](../../../../docs/blender.md).

| File | What |
| --- | --- |
| `source/picture.jpg` | the design picture (Sogni, 2026-12-29) |
| `vault.glb` | the full model, 213 000 faces as drawn, 6.8 MB |
| `vault-light.glb` | 3 500 faces with one picture of its own (1024 px), baked from the full one |
| `vault-low.glb` | the shapes whose edges glow in the highlights |

## Steps

```
python3 tools/blender/textures.py <tmp>
python3 tools/blender/vault.py <tmp> <tmp>/vault.glb
python3 tools/blender/low.py <tmp>/vault.blend tools/blender/vault_low.py <tmp>/vault-light.glb
node tools/blender/pack.mjs <tmp>/vault.glb src/builds/models/vault/vault.glb
node tools/blender/pack.mjs <tmp>/vault-light.glb src/builds/models/vault/vault-light.glb 1024
node tools/blender/pack.mjs --lines <tmp>/vault-light-lines.glb src/builds/models/vault/vault-low.glb
```
