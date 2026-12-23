# Reef mothership

A ship of the Reef fleet ([docs/ships.md](../../../../docs/ships.md), "The fleet"): the Alien ships in a second look, sea creatures in dark pewter.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture (2026-12-23), made on Sogni from words alone; for the model it was put on a plain grey ground with the engines off by a second edit |
| `reef-mothership.glb` | textured model from that one picture, about 300,000 faces, 2K texture |
| `models-full/ships/reef-mothership.glb` | the full model, about 700,000 faces, 4K texture: step 2 with `--texture 4096 --faces 9999999` |
| `reef-mothership-low.glb` | the same mesh cut to about 20,000 faces, for the highlights |

The words: "Extreme wide shot, a distant alien space station ship floating alone in the middle of vast empty black space, seen whole, filling only half of the picture height. It has the outline of a jellyfish: on top a wide domed bell of thick iridescent aqua and violet glass between dark pewter ribs, the rim edged with short curved metal claws; below it a long tapering column of dark plated towers and docks that ends in one sharp point far below, tiny lit windows; six thick segmented metal arms hang in a ring around the column, shorter than it. Sunlight from the upper right, blue rim light, a few faint stars, epic science fiction concept art, extremely detailed, sharp focus, no planet, no text, no people."

## Steps

1. Model from the one grey picture: Pixal3D (`pixal3d_int8_i23d`), 700 000 faces, 4K texture.
2. `tools/model-kit/finish.mjs` ([docs/model-kit.md](../../../../docs/model-kit.md)): upright, nose to +z, brought down to 300 000 faces
   and 2K, relief and shine kept, the fleet's skin; and the light copy for the highlights. Its settings:

```
--maps --skin '{"mean":0.25,"sat":1,"sheen":0.15,"keep":"y > 0.2","rich":1.8}' --kind round
```

The glass bell is solid, not see-through.
