# Echo

A lean undead space raider with short silver hair in an acid-green flight jacket, the crew's scout. One of the four space raiders for story mode (docs/characters.md,
"The space raiders"). Phex: "you think we can get 4 raiders in that style for story mode?"; the name was drawn by chance
(Phex: "name roulette").

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture this model is made from (Sogni, 2026-12-24) |
| `source/prompt.txt` | the prompt for it |
| `views/` | front, left, back, right of the finished model (`left` faces screen-right); `face.json` the face lines for the dots |
| `echo-high.glb` | the shape for the dots, 1 million faces, no texture |
| `echo-low.glb` | 20 000 triangles, for the highlight lines |
| `echo.glb` | 120 000 triangles with the skeleton |
| `echo-tex.glb` | 340 000 triangles with the 4K colour and the glow of the eyes, all of them kept round the lips and the eyes |
| `face.js` | the face's points |

## Steps

1. The picture: Z-Image Turbo on Sogni's slow network, 1152 x 1536.
2. Model on Hyper3D Rodin from that one picture, through its connector: Gen-2.5 Max, 1 million faces, colour with PBR. One
   try. Skeleton: Rodin's rigging on that model, template `human`.
3. The eyes painted again by us: Rodin's were a blur. A clean red iris and pupil inside the lids of the shape, and the same
   iris in the emissive texture, so the eyes glow a little.
4. `node tools/model-kit/rodin-character.mjs <rigged.glb> echo <out> 0,3.99 .27,-.33,-.08,.36,.1,.32 120000` made the
   four files.
5. Face points in `face.js` measured on a front view with a grid, looked at with `tests/face-shots.mjs`.

An oxygen canister hangs a finger's width from her right hand. With the usual 40 000 rigged triangles its dots took the
thumb's bones and a dark strip stretched between glove and canister when the arm went up; with 120 000 it stays on her
thigh (`checkGearStays` in `tests/res-check.js`).

Known marks: a stick-like fold between her brows. No voice yet (`unvoiced`), no colour map (`paint.png`), so no gear and no
commander, and not in Brawl (`guest`).
