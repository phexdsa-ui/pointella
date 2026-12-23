# Reef Burster

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-burst.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-burst.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-burst-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "An alien siege warship inspired by a sea urchin: a round armoured hull of dark pewter shell plates with an iridescent violet sheen, cracked open on top around a huge blazing molten amber core, about sixteen long thick straight conical spines of pale mother-of-pearl and steel pointing out in all directions, a short armoured wedge bow with cannons, engines at the stern, rings of glowing aqua dots between the plates, exposed machinery and tiny lit windows. Dangerous, about to explode."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.26,"sat":0.9,"sheen":0.2,"keep":"y > 0.1 && Math.hypot(x, z) < 0.1"}' --engines "-0.005,-0.035,0.024;0.114,-0.048,0.016;-0.114,-0.05,0.016"
```

The three lit engines are discs on the floors of its nozzles.
