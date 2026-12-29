# Cards

`games/cards.html`: every model on a card, as pictures. Phex asked for them on the start page (2026-12-23): "can i have the models
cards and the faction cards (3x3) on the github main page as news". Both are News entries, so they show on the projects site too.

- **A fleet's card**: its nine ships, 3 x 3, each with its name and role, in the fleet's colour: Regal, Aexes, Dusk, Relic, Thorn, Reef,
  Orb, Gravity, Terran, Alien and Dice. Rim has only three ships and no card of its own. `?card=<fleet>`.
- **All models**: one long picture with all 163, by kind; it scrolls. `?card=all`.
- **Keys** (choices made while building): Back and Next go round (the arrow keys too), See it big opens the full picture, In 3D
  opens the ships page with that fleet's mothership. The layout is the viewer page of [ui-patterns.md](ui-patterns.md).

The pictures are `media/cards/<fleet>.jpg` (2100 px wide), `all-models.jpg` (3600 px) and `all-models-card.jpg` (1500 px, the one the page
shows). They are drawn from the models once, not live: a new or changed model shows on them only when they are made again, and a new
fleet needs its line in `CARDS` in the page. Drawn 2026-12-23, with the new Heavy cruiser, Ivan and Nova.

## Making them again

`PW_MODULES=<folder>/node_modules sh tools/cards/make.sh <pictures folder> <out folder>`, about seven minutes, no graphics card. It reads the repo's lists, so new
models come along; it draws only pictures that are not there yet, so delete a changed model's. Words on the cards: `words.json`, a model's angle: `views.json`,
the light of the seven fleets with full models: `fleets.json`. It prints the words that did not fit. Then copy into `media/cards/`. Tried 2026-12-29: 178 models.

Checked by `tests/test-cards.html` and, for overlaps, `tests/test-viewers.html`.
