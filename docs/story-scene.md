# Story scene (draft)

A first draft of the scene generator for the story mode (`games/scene.html`,
a card on the start page). Phex: "a small draft for a scene generator which
will be for the story mode. bottom left a frame and a person. same on the
right. inbetween the text they talk. and several of the ships we just render
flying on screen."

## What is on screen

Phex, after the first version: "make it wide screen (landscape) and the
inbetween needs to be scrollable text. bubbles aint suited for this. more
like the chat interface".

- **The stage** is 16:9, as big as the screen allows, everything inside it
  sized from its height. On an upright phone it stays a wide strip across the
  screen with a pill under it: "Turn the phone for the wide scene".
- **Bottom left and bottom right**: a frame each (3 wide by 4 high, 40% of
  the stage's height), with a rigged character in dots from
  `src/chars/cast/rigged.js`, head and shoulders, turned a little towards the
  middle. Their name sits in a small pill at the bottom of the frame.
- **Between them**: a chat log, a bit less high than the frames (80%) and
  level with their bottom, built like the game's chat panel
  (`games/lms/hud.css` `#chat`): a night panel, a line per thing said, the
  newest at the bottom and brighter. Phex: "no dots. just colorize the
  backgound in the speakers color. same do with their frame. text shall not
  have an intendation". Each line's background is tinted in the speaker's
  colour (left sky, right amber: a choice), their name in that colour, then
  the words, which wrap under the name with no indent. The frames are tinted
  in the same colours. The words come letter by letter with a blinking dot;
  the log follows the newest line and can be scrolled back (it stays where it
  was scrolled to). The one talking gets a glow in their colour round their
  frame, nods a little and moves the jaw; the other keeps still (an idle sway
  only).
- **Behind**: ships from `src/ships/ships.js` (now the frigate, the destroyer
  and the cruiser, textured with their glowing dot highlights; a new ship in
  the list joins the scenes by itself) flying across the sky between the top
  bar and the frames, both ways, at different depths, heights and speeds,
  banking a little; far stars.
- **Top**: New scene (another seed) and Auto (the next line comes by itself
  1.8 s after a line is done; on by default). A tap on the log, a frame or
  the sky finishes the line or gives the next one. After the last line the
  log empties and it starts again.

## The generator

`src/story/scene.js`, data only: `makeScene({ seed, cast, ships, left,
right, count })` gives the two people, the flights (ship, direction, and
depth, height, speed, start and bank from 0 to 1) and the lines, from a seed
(same seed, same scene). The talk is six turns (`TALK`), each one line picked
from a few; `{n}` is the number of ships. The page turns the numbers into
places on its screen. `games/scene.html?seed=&left=&right=&ships=` fixes any
of them.

Shared with the other pages: the character is built by
`src/chars/cast/build-rigged.js` (also the rigged characters page), with
`jaw: true` giving the chin and lower lip a jaw weight for the renderer's
`pose.jaw`; a ship by `src/ships/load-ship.js` (also the ships page), loaded
once and cloned for every flight.

Choices made while building, for Phex to confirm: 3 to 6 ships; the talk's
words (a crew seeing unknown warships arrive); frames 40% of the stage's
height; the side colours in the log; Auto on; the jaw as the only mouth
move (no lip shapes yet).

## Tests

`tests/test-scene.html` (Games group): the generator on its own (same seed,
two different people, ship counts and numbers, turns taking sides, fixed
people and count), then the page with simulated touches: the frames bottom
left and right of a 16:9 stage with the chat log between (lower than the
frames, lines and frames tinted by speaker, no dots, no indent), both people drawn
with a jaw, the line typed into the log with the speaker lit and talking, the
ships flying above the frames, tap to finish and to go on, the log scrolling
and scrolled back, Auto off and on, upright (the stage stays wide, the hint
to turn), New scene.

## Next (not built)

A scene list for the story itself (who, where, which ships, what is said),
lip shapes from the words, moods, backgrounds other than space, ships doing
more than flying past (an attack, a jump).
