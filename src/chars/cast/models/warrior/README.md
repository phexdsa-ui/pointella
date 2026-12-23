# Warrior

Ivan, a blond barbarian in gold plates and spotted fur.

| File | What |
| --- | --- |
| `source/picture.png` | Phex's first picture (2026-12-20): with cape, cross and gun |
| `source/a-pose.jpg` | the A-pose picture his model is made from, by Phex with an image generator from the first one (2026-12-23; a smaller copy) |
| `source/prompt.txt` | the prompts for it |
| `views/` | front, left, back, right of the finished model (`left` faces screen-right); `face.json` the face lines for the dots |
| `warrior-high.glb` | the shape for the dots, 1 million faces, no texture |
| `warrior-low.glb` | 20 000 triangles, for the highlight lines |
| `warrior.glb` | 40 000 triangles with the skeleton, 53 bones |
| `warrior-tex.glb` | 340 000 triangles with the 4K colour and the lights, all of them kept round the lips and the eyes |

## Steps

1. Phex: "we could remake ivan". His first model, made with Tripo from `picture.png` (2026-12-20, in the git
   history), held a cross and a gun under a cape, so his arms could not move.
2. The new picture took four rounds: A-pose without cape and weapons; shorter fur and parted lips; plain smooth
   skin, because Rodin had turned his nipples into metal pipes and his skin into bark (he stays bare-chested,
   Phex: "he is a barbarian"); flat light on the face, both eyes blue.
3. Model from that one picture on Hyper3D Rodin's website: Gen-2.5 Max, triangles, 1 million faces, not symmetric;
   colour High; skeleton "Human".
4. Painted by us into the colour: golden hair and warm skin (both came out too pale), both halves of the face
   alike, blue eyes fitted to the lids, fingers in the skin's colour. The amber strips on his boots are an
   emissive texture of ours; Rodin's file had none.
5. `tools/model-kit/rodin-character.mjs` made the four files.
6. Face points in `face.js` and the dots' lines in `views/face.json` measured on it.

Known marks: the frown and the narrow eyes are in the shape, so he looks grim in every mood; a light streak on
his jaw; the front panel follows the thighs.
