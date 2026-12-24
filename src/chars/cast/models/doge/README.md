# Doge

A humanoid Shiba Inu, the first customer of every day in Relic dealer (docs/relic.md). Phex: "can i have a humanoid doge
face dog who is the first customer in relic game?", then "He is a gamer and big investor": a headset round his neck, a
hoodie under an investor's blazer, a gold paw on a chain.

| File | What |
| --- | --- |
| `source/picture.jpg` | the picture he is made from (Sogni, 2026-12-23) |
| `source/prompt.txt` | the prompt for it |
| `views/` | front, left, back, right of the finished model (`left` faces screen-right); `face.json` the face lines for the dots |
| `doge-high.glb` | the shape for the dots, 1 million faces, no texture |
| `doge-low.glb` | 20 000 triangles, for the highlight lines |
| `doge.glb` | 40 000 triangles with the skeleton, 53 bones |
| `doge-tex.glb` | 340 000 triangles with the 4K colour and the headset's lights, all of them kept round the lips and the eyes |

## Steps

1. The picture: Z-Image Turbo on Sogni's slow network, 1152 x 1536, seed 3806652250. The first try was a toy with a big
   head; "seven and a half heads tall" and "normal human head size" made him one of the cast. Asked for with the mouth
   open a little, so the jaw opens without tearing.
2. Model on Hyper3D Rodin from that one picture, through its connector: Gen-2.5 Max, 1 million faces, colour with PBR.
   One try, nothing painted over.
3. Skeleton: Rodin's rigging on that model, template `human`.
4. The headset's rings: Rodin's separate emissive picture, with the grey of the ear cups taken out.
5. `node tools/model-kit/rodin-character.mjs <rigged.glb> doge <out> 0.02,3.41 .56,-.5,-.1,.62,.28,.56` made the four files.
6. Face points in `face.js` and the lines in `views/face.json` measured on a front view with a grid. `depth` 1.15: his
   muzzle is longer than Bärchen's. The lips' line runs over the tongue, so the tongue goes down with the jaw.

Known marks: the tongue shows in every mood, the angry one too; a few tiny gaps in the fur of his right cheek; a
grey strip of teeth when the mouth opens wide. No colour map (`paint.png`) yet, so he wears no gear and is no commander.
