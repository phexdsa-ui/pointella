# The concert's models

For the New Year's concert film ([docs/concert-film.md](../../../../docs/concert-film.md)). `-low`: the lighter one, for a phone.

| File | What | From |
| --- | --- | --- |
| `palace.glb` | the palace outside, its parts | Blender, `tools/blender/palace.py` |
| `room.glb` | the golden room, its parts | Blender, `tools/blender/room.py` |
| `caryatid.glb`, `muse.glb`, `muse2.glb` | who carries the balcony; who rests on the gables over the doors. Only shapes, the page makes them gold or white | Sogni from `source/`, then `pack.mjs --statue` |
| `musicians/<id>.glb`, `<id>-bones.glb` | `grey`, `dark`, `black`, `red`: four musicians in evening dress, and each one's skeleton | pictures from Sogni (`source/`), models and skeletons from Rodin, then `tools/model-kit/rodin-character.mjs --extra` |

## Make them again

`<nm>`: a `node_modules` with `@gltf-transform/core`, `/extensions`, `/functions`, `meshoptimizer`, `sharp`, `three`.

- Palace and room: `python3 tools/blender/room.py <out>.glb [low]`, then `PW_MODULES=<nm> node tools/blender/pack.mjs <out>.glb src/story/concert/models/room.glb 1024` (512 for the low one).
- A statue: a picture, Sogni's model of it (`sogni.mjs model … --pipeline high --faces 200000`), `pack.mjs --statue 26000 <in> caryatid.glb` (muses 30000; low: 3800 and 3600).
- A musician: Rodin Gen-2.5 Max, one million faces, from the one picture; its rigging, template `human`; then `rodin-character.mjs --extra 90000 2048 <rigged.glb> <id> <out> 0,3.95` and `--extra 12000 512`
  for the low one. Trousers for the women too: a long skirt tears when somebody sits.
