# Ivan with skirt and cape

His second look ([what swings](../../../../../../docs/characters.md#what-swings)), a test of Tripo's H3.5 model: the character in separate pieces. Made 2026-12-29.

1. Pictures: the body without skirt and cape, and the hair, made for this; the long skirt and the coat are Phex's own pictures.
2. Four models with Tripo H3.5: body (4K colour, skeleton), skirt, coat, hair. About 320 to 345 credits, an estimate with every try in it; Phex allowed 350.
3. Made light: `tripo-body.mjs` the body, `slim.mjs` the clothes, `tripo-hair.mjs` takes the hair off its white stand, `tone.mjs` gives it his own hair's tone.
4. `tripo-gold.mjs`: Tripo gave colour only, so gold becomes metal and leather a little glossy by its colour.
   Then `eyes.mjs`: the eyes were a blur (Phex: "it looks like he didnt get the eye treatment"); clean grey blue ones, fitted to his lids.
5. `node tools/model-kit/outfit.mjs outfit.json` (`<work>` is the folder with the light models): `body.glb`, `body-rigged.glb`, `skirt.glb`, `cape.glb`, `hair.glb`.
   The coat over the skirt went through it everywhere, and Phex: "it was more a cape than a coat". So the coat is laid out flat to a cape: its back, with its
   own gold border along both edges, on a net of its own at the shoulders. No new model. Phex: "it's fine".
6. The green test through all 97 moves, then the settings and the bars (`ivanBars` in `rigged.js`) again.

`body-low.glb` gives the highlight lines, `views/face.json` the nose, `face.js` the face's points, measured on this head.

Known marks: fur comes through the cape at the waist in six wild moves (run and jump, jump, joy, falling back, martelo, kip-up); one smooth piece of hair with
fewer strands than his first look has; 18 MB against 7 MB.
