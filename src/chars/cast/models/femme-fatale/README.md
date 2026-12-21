# Femme fatale

The femme fatale in crimson. One of the first five made with the face rules (docs/characters.md,
"Models made with Tripo", step 0: A-pose, a neutral face, lips slightly parted).

| File | What |
| --- | --- |
| `source/picture.jpg` | Phex's picture (2026-12-21): Phex made her picture on the Tripo website; redone with a short jacket instead of the long coat (a long coat tears when the legs move), the dot-ring badge and lips parted |
| `views/` | front, left, back, right made by Tripo from the picture (`left` faces screen-right); `face.json` the face lines |
| `femme-fatale-high.glb` | high poly, about 1 million faces, no texture: the dots sit on it |
| `femme-fatale-low.glb` | Tripo's smart low poly, about 10 000 quads: the highlight lines come from it |
| `femme-fatale.glb` | the low poly rigged, biped |

## Steps (Tripo connector, 2026-12-21)

1. Four views from the picture (multiview image generation).
2. Model from the four views: HD v3.5, geometry detailed, no texture, face limit 1 000 000.
3. Smart low poly, quads, 10 000 faces, no bake.
4. Rig, biped (Tripo's skeleton).
5. Face lines: choice made while building, the mechanic's lines with this face's nose
   height (measured on a front and side render of the high poly's head with a height
   grid) and skin colour (from the picture's cheek). To tune on the talking frame
   (games/talk.html).

About 100 credits.
