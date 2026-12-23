# Reef dart

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-dart.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-dart.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-dart-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A small agile alien strike fighter inspired by a manta ray: broad thin crescent wings curving down at the tips, plated in dark pewter metal with an iridescent violet sheen, a low smooth armoured body with one wide aqua glowing visor at the bow, rows of glowing aqua gill slits on both sides, two small upright fins, twin short engines at the stern, one long thick segmented tail, fine panel lines and rivets everywhere, clearly a metal machine. Elegant, quick."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.25,"sat":0.3,"aqua":0.1,"lit":0.42,"bright":0.5,"spot":"(Math.abs(x + 0.005) < 0.052 && y > -0.048 && y < -0.003 && z > 0.2 && z < 0.285) || (Math.hypot(x - 0.0702, y - 0.0089, z - 0.2077) < 0.027 && Math.abs((x - 0.0702) * 0.485 + (y - 0.0089) * 0.775 + (z - 0.2077) * 0.405) < 0.004) || (Math.hypot(x + 0.0634, y - 0.0152, z - 0.1922) < 0.027 && Math.abs((x + 0.0634) * 0.515 + (y - 0.0152) * -0.786 + (z - 0.1922) * -0.344) < 0.004)"}' --bend "z < -0.2 && y > -0.03 - 0.0 && x < 0.44 * (z + 0.22) + 0.024 ? [x - Math.min(0, 0.44 * (z + 0.22)), y, z] : [x, y, z]" --cut "y < -0.14"
```

Its tail came out bent and was straightened (`--bend`).
