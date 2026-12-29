# The logo

Phex, 2026-12-23: "make me a last man standing logo based on the 4 team colors and their glows. get rid of the actual
multicolor line", and "with serious animation for the video, possible replayable on the webpage as effect".

![The logo](../mocks/lms/logo.jpg)

Code: `games/lms/logo.js`. Its own page: `games/logo.html` (full screen, a tap plays it again).

## The picture

Choices made while building, for Phex to confirm:

- **Four blocks, one a team, no gradient across them**: LAST in Mint, MAN in Rose, STAN in Amber, DING in Lilac, in the
  places the teams have on the start screen. Each glows in its own colour. The colours come from `TEAMS` in `rules.js`.
- **The last man** stands white between LAST and MAN, in a ring of dots in the four colours.
- Bungee, lit from above, the lower half breaking up into dots; a pale edge inside each letter.
- Two layouts: `stack` (two lines, the logo proper) and `line` (one line, where there is no height).

## The film

![The film](../mocks/lms/logo-film.jpg)

5.9 seconds: four fleets spiral in from the corners, shooting at each other, and clash (1.5 s). The sparks fly out and
become the letters. The teams go dark one after the other (from 3.0 s). The last man lights up alone (4.1 s), and his
light brings all four back.

Every frame is a pure function of its second (`logo.draw(g, { t })`), so the live film, a still and a recording are the
same pictures. Canvas 2D, no shaders: it works on every phone the game works on.

## On the start screen

- The logo stands where the coloured words were: two lines upright, one line on screens under 740 px high and on its side.
- **A tap plays the film over the whole page**; at the end the logo flies to its place. A tap on the logo while it plays
  ends it. Touches go through it, so Play works at once; it stops when a game starts.
- **By itself it plays once a visit**, when the opening film does not come ([opening-film.md](../opening-film.md)), after the loading screen (**choice**; [start-screen.md](start-screen.md), "Loading
  first"), and not when someone went on without waiting: it would stutter. Not with reduced motion, not in the promo
  player, not on test pages. `?logo` plays it every time.
- While it plays the map, the minimap and the stage behind it stand still. A phone that still draws it slower than 26 ms a
  frame gets it a little softer (`SHARP`: 1.5, 1, 0.7 px a CSS px). `readyLogo()` makes its pictures ahead.
- The promo's title and end cards show the still logo (`logo: true` in `games/promo/shots.js`).

## For a video

`tests/logo-film.mjs` writes the film as pictures, any size and frame rate; `--alpha` without the ground, to lay it over
another film; `--at 6` one still. Its sound: `tools/film/logo-sound.py`. The rendered files are in the project files, `lms/logo/`.

## Tests

`tests/test-lms-logo.html`: the colours and glows, the film's beats, the start screen at three sizes with touches, the page.
