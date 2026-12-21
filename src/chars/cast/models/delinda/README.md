# Delinda

Delinda Sheridan, a princess and psionic: the rebellious daughter of the leader of an elite
human faction (Phex). A navy and teal suit with gold trim; a friend's character, sent by Phex. Made with the face rules (docs/characters.md, step 0).

| File | What |
| --- | --- |
| `source/first-picture.jpg` | the picture as sent (lips closed) |
| `source/picture.jpg` | Phex's redo on the Tripo website with the mouth-only prompt (lips parted) |
| `views/` | front, left, back, right made by Tripo from the picture (`left` faces screen-right); `face.json` the face lines |
| `delinda-high.glb` | high poly, about 1 million faces, no texture: the dots sit on it |
| `delinda-low.glb` | Tripo's smart low poly, about 10 000 quads: the highlight lines come from it |
| `delinda.glb` | the low poly rigged, biped |
| `delinda-tex.glb` | the high poly textured by Tripo from the four views at 4K, shrunk |

## Steps (Tripo connector, 2026-12-21)

1. Four views from the picture (multiview image generation).
2. Model from the four views: HD v3.5, geometry detailed, no texture, face limit 1 000 000.
3. Smart low poly, quads, 10 000 faces, no bake.
4. Rig, biped (Tripo's skeleton).
5. Texture: Tripo's texture step on the high poly from the four views, 4K, lighting taken off.
6. Face lines measured on a front render of the head with a grid round the nose (the
   nostrils' height); in `marks` the chin, `chinFade` 0 and `jawWidth` 0.26 (the loose strands
   beside her face stay still when she talks).

About 130 credits. Her voice (src/chars/voice.js) is described there; its files come from
src/chars/voices/render.mjs.
