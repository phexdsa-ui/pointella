# Grimm

A huge bald undead space raider with a grey beard in a hazard-yellow salvage vest, the crew's bruiser. One of the four space raiders for story mode (docs/characters.md,
"The space raiders"). Phex: "you think we can get 4 raiders in that style for story mode?"; the name was drawn by chance
(Phex: "name roulette").

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture this model is made from (Sogni, 2026-12-24) |
| `source/prompt.txt` | the prompt for it |
| `views/` | front, left, back, right of the finished model (`left` faces screen-right); `face.json` the face lines for the dots |
| `grimm-high.glb` | the shape for the dots, 1 million faces, no texture |
| `grimm-low.glb` | 20 000 triangles, for the highlight lines |
| `grimm.glb` | 120 000 triangles with the skeleton |
| `grimm-tex.glb` | 340 000 triangles with the 4K colour and the glow of the eyes, all of them kept round the lips and the eyes |
| `face.js` | the face's points |

## Steps

1. The picture: Z-Image Turbo on Sogni's slow network, 1152 x 1536.
2. Model on Hyper3D Rodin from that one picture, through its connector: Gen-2.5 Max, 1 million faces, colour with PBR. One
   try. Skeleton: Rodin's rigging on that model, template `human`.
3. The eyes painted again by us: Rodin's were a blur. A clean red iris and pupil inside the lids of the shape, and the same
   iris in the emissive texture, so the eyes glow a little.
4. `node tools/model-kit/rodin-character.mjs <rigged.glb> grimm <out> 0,4.06 .27,-.33,-.08,.36,.1,.32 120000` made the
   four files.
5. Face points in `face.js` measured on a front view with a grid, looked at with `tests/face-shots.mjs`.

His lips were shut in the picture, which tears when the jaw opens: a small dark gap was painted between them before
Rodin saw it.

Known marks: the neck ring is stiff, so his chin comes close to it when he looks down. No voice yet (`unvoiced`), no colour map (`paint.png`), so no gear and no
commander, and not in Brawl (`guest`).
