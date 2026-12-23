# Reef destroyer

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-destroyer.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-destroyer.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-destroyer-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "A slender alien assault destroyer inspired by a squid: a long streamlined torpedo-shaped hull of dark pewter armour plates with an iridescent violet sheen, two broad triangular stabiliser fins at the stern, a glowing ring of aqua dots like an eye on each flank, the bow splitting into six thick segmented armoured prongs that close around one glowing aqua lance emitter, exposed machinery between the plates. Lean, fast, predatory."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.24,"sat":0.5,"aqua":0.45,"lit":0.3,"bright":0.5}' --cut "x > 0.25"
```

A loose piece beside the hull was cut off (`--cut`).
