# The Character designer

`games/designer.html`, on the start page under Resources. A tool for Phex and Claude to set how a character's gear sits, how a
hand holds a thing, and to see where something goes through the body. It changes no rule of a game.

**Phex** (2026-12-26): "could we also solve the issues with weapons going through heads ... aka make our own full scale tool out
of it and an äquivalent for a ship designer?" The weapon fix came first ([gear.md](gear.md#never-through-the-head)), then this
page, then the ship designer ([ship-designer.md](ship-designer.md)). It started after the engine: "we better do it after the generalisation of the core is finished".
What is not in quotes is a **choice** made while building.

## What is there

The character has the whole screen, and there are no rows of buttons (**Phex**, 2026-12-27, on those in the Ship designer: "that button
stufd is horrible"; on giving this page the same views: "yes"). How such a page is built: [ui-patterns.md](ui-patterns.md), "A workshop".

| Where | What you do |
| --- | --- |
| The body | A glowing dot marks each piece. Tap a piece: its **ring** opens. Beside it the finger turns the picture, two fingers zoom |
| The ring | **Move**, **Turn**, **Size**, **Others** (the shelf, for something else there), **Reset** (as the file has it), **Take off**. While the ring is open a drag on the piece itself moves it; under Turn it turns, under Size it grows and shrinks. For small steps slide along the dial of dots, one direction at a time |
| Worn | The **plan**: a card for each place, what is worn there and how it was changed, a line to where it sits. A free place opens the shelf |
| Add gear | The **shelf**: a picture of every piece, by where it is worn. Tap it on or off, or drag it onto the body (the same outfit as on the Characters page) |
| Stand | Goes through the poses: stand, arms out, guard, strike, walk |
| Close | A piece in hand is looked at from close, or the whole body stays |
| Check | **Check all** plays all 96 moves and lists where something goes through, the deepest first, each with a picture of its worst moment. Tap one: the character stands still there, a coral dot on the spot. **Play** and **Moment** go through the move, **Recorded** shows it without the help of `clear.js` **Green test** draws the body flat green and the gear flat violet (loose hair orange) and plays every move after the other ([characters.md](characters.md#the-green-test)). **Left arm** and **Right arm** hang the arms further off the body in every move ([characters.md](characters.md#the-arms-space)) **Speed** says how long this device takes for a picture of them ([below](#speed)) |
| Story | Who they are and their story, chapter by chapter ([below](#the-story)) |
| Menu | The characters with their pictures, Save, Open, Copy, and the Face tool, the Lip tool and the Characters page (Moves) for the same character |

- A pair of pads is set together: the right one is the mirror of the left.
- While a thing in the hand is dragged it is shown as it is held; let go, wrist and arm turn it clear of the body again.
- Undo takes back a setting, and putting on or taking off. What is set stays on the device until it is in the file.
- It also works in the studio, with the studio's tools: [studio.md](studio.md#a-character-in-it).
- **Save** or **Copy** gives a file for this character, the studio's ([studio.md](studio.md)): `pointella-character`, with `who` in `base`, and what
  they wear, the colours and how each piece sits under `character`. **Open** brings one back, for whichever character it is; Undo takes it
  off again. When others were changed too, the line at the bottom names them: each has a file of their own.
- `node tools/character-fits.mjs <file> [...]` puts how the pieces sit into `src/chars/gear/fits.js`. All pages, Brawl
  and Last Man Standing use it from then on, since `makePiece` puts every piece there. Then make the
  portraits again ([gear.md](gear.md)) when a commander's look changed.

## The story

Phex, 2027-01-02: "when you are touching the character designer. add a story tab too." Of three ways Phex picked "Write with the character, use in
scenes": a story is written here once; the scene editor takes chapters from it ([story-scene.md](story-scene.md#chapters-in-a-scene)), and a chapter
names the scene on this device that shows it. How it looks and works is a choice.

| Where | What you do |
| --- | --- |
| Who they are | Four lines: who, what they value, what they want to bring about, what they never do. Every chapter follows from them |
| A chapter | Its title, what Future says before it, and its lines. **+** adds one |
| A line | Write in it. Enter starts the next, Backspace in an empty one takes it out. The ear plays it, where it has a voice; the face is its mood: a tap opens the six moods, Earlier, Later, Take out |
| Copy for AI, Paste | Copies the story with the rules for a line; the answer comes back with its new lines marked: **Keep** or **Not this**. Nothing is sent from the page |
| As in the game | The story the game has; Undo brings yours back |

- The line at the top says what is missing, and what the game still needs: lines to record, texts to translate.
- It stays on the device and is in the character's file as `tale`, only when it differs from the game's.
- Jade has only his story here, beside his portrait. Delinda and Bärchen have none: Phex writes theirs.
- `node tools/story-put.mjs <file>` puts a story into the game's files and says what comes next (`--check` only looks): [lms/crew.md](lms/crew.md#a-new-teller-or-chapter).
- Code: `src/story/tale.js` (what a story is, its check, the words for an AI), `games/designer/tale.js` (the view), `ui/mood-face.js` (the faces, the scene editor's too).
- Test: `tests/test-designer-story.html`; into the game: `tests/tools-test.mjs`.

## Speed

Phex: "a test identifying detail render times would also be useful", "probably belongs to the character tool too". **Check**, then **Speed**: the character moves on for a few pictures and a panel says how long
one takes on this device, the processor's share, and what body, coat, cape, hair, gear and shadows each cost, the dearest first. Who has cloth is shown in it for that. **Steps of cloth** turns coral over five a
picture ([engine.md](engine.md), "What runs where"). It is `games/designer/speed.js` on `src/engine/costs.js`. Only the phone itself can say what a phone manages.

## Buffers

**Phex** (2026-12-30): "is there a view in the character designer where those buffers can be seen and edited?" The buffers are round
bars along the bones that push a cape or a coat aside ([characters.md](characters.md#what-swings)). **Check**, then **Buffers**; the key is there for who has such
clothes (Ivan's cape and skirt, Vesper's coat). The character comes in that look, without gear, and walks; every buffer is drawn over the body.

| Where | What you do |
| --- | --- |
| A buffer | Tap it: its ring opens, and it gets a dot at the edge of each end. Drag the buffer to another place, drag a dot for how thick that end is. The move stands still under the finger, the cloth goes on |
| The ring | **Thickness** (each end) and **Place** on the dial of dots, **Both sides** (lit: the other arm or leg changes with it, as in a mirror), **Turn off**, **Reset** (as the file has it) |
| Below | Whose buffers (Cape, Skirt, Hair), **Slow**, **Play**, and the next move |

Undo, Save, Open and Copy work as for gear: the changes stand in the character's file under `fits.bars`, only what differs from how it was made, and
`tools/character-fits.mjs` puts them into `fits.js`. Every page uses them from then on. Choices: both sides together at first; a new buffer
can't be added, only the ones there can be changed; the studio doesn't have this view yet.

## How it works

- `src/chars/bars.js`: a buffer's name, its changes and their limits; `worn.bars.set()` (`worn.js`) puts them on at once; when the finger lets go the stop at
  every point of the cloth (`backstop.js`) is made anew too. The view itself: `games/designer/buffers.js`.

- `src/chars/gear/fit.js`: what a setting is (`move`, `turn`, `size` on top of the place `pieces.js` gives), its limits; `fits-file.js`: the same
  without the 3D library, and the text of `fits.js`; `character-file.js`: a character's own file.
- `outfit.refit(id, n)` in `wear.js` moves a worn piece at once, in any pose.
- `src/chars/gear/check.js`: the moves, one picture in 1/30 s. A thing in the hand is measured against the whole body and the
  ground; what is worn against the arms, and against the head where it stands beside it, beyond what already touches when the
  character just stands. 3 cm and more counts. The body is the simple solids of `clear.js`, so a few cm either way are normal.
  About 12 s for all moves on a computer without a graphics card; a phone is not measured yet.
- The shelf's pictures are taken of the pieces themselves (`outfit.piece(id)` in `wear.js`, `createPictures` in `ui/workshop.js`), one a frame, only
  for the place that is open; until then the piece's dot icon stands there.
- Centimetres: a character counts as 1.80 m tall.

## Not in it yet

- **Moves**: stop a move, drag a hand or foot, keep the change.
- **Look**: approve head, hair and clothes against the original picture.
- Jade (drawn in dots, his gear is made anew with every change), and the four raiders, who have no gear.
- Pieces against each other (a blade through a banner), hands and fingers.

Test: `tests/test-designer.html`, the buffers `tests/test-buffers.html`; the layout: `tests/test-viewers-tools.html`; what it costs: `tests/test-speed.html`.
