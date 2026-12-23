# Monsters and space whales

Phex (2026-12-23): "monsters and spacewhales next. high quality ones". Six
monsters and three whales as textured 3D models, made with Sogni
([model-kit.md](model-kit.md)), that move.

- **Page**: `games/beasts.html`. One key each, Move, Highlights, Turn (or drag),
  Play all. `?beast=<id>`, `?tour=1`.
- **List**: `src/beasts/beasts.js` (`BEASTS`). A new one is its folder
  `src/beasts/models/<id>/` (README.md with its steps, `source/picture.jpg`,
  `<id>.glb`, `<id>-low.glb`) plus an entry; the page and its test read the list.
- **Quality**: about 300,000 faces and a 2048 px texture with fine relief and
  shine (5 to 10 MB each) on the page. The map's light versions have about
  20,000 to 38,000, 6,000 and 1,500 faces, 1024 px and the relief: 0.7 to
  1.4 MB each, all nine about 11 MB, downloaded once.

| Who | Look | How it moves |
| --- | --- | --- |
| Kraken | horned shell, eight clawed arms | arms sway |
| Void maw | spiked body round one wide mouth | breathes |
| Star wyrm | scaled dragon, curled round its treasure | sways |
| Hive queen | striped, horned head | breathes |
| Crystal spider | body and legs of crystal | legs stir |
| Watcher | one great eye, small ones on stalks | stalks sway |
| Whale calf | round, spots of light | tail and fins beat |
| Space whale | dark, long fins, lights along its side | tail and fins beat |
| Elder whale | crystals growing on its back | tail and fins beat, slowly |

They have no bones: `movedGLSL` bends the mesh in the vertex shader, the same
code on the page and on the map.

## On Last Man Standing's map

- `drawMonster` (`games/lms/monsters.js`) draws the model once it is loaded, else
  the dots as before (also with `?ships=0`). A monster turns smoothly towards
  the fleet it fights. Its health ring, treasure, name and attack are as before.
- **Whales** (`games/lms/whales.js`) swim round the sun in every Chill system: a
  mother with her calf, and in about one system in three an elder, further out.
  Where they are comes from the system and the game's clock alone, so every
  player sees them in the same place and nothing is saved or sent. Rings of dots
  in front of them are their song.
- Whales are to look at: no rule knows them. Feeding them for treasure stands in
  the galaxy plan ([lms/galaxy.md](lms/galaxy.md)) and is a later step.

Choices made while building, for Phex to confirm: every look, the sizes, the
curled wyrm, whales in every system and how many.

Checked by `tests/test-beasts.html`.
