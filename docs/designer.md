# The Character designer

`games/designer.html`, on the start page under Resources. A tool for Phex and Claude to set how a character's gear sits, how a
hand holds a thing, and to see where something goes through the body. It changes no rule of a game.

**Phex** (2026-12-26): "could we also solve the issues with weapons going through heads ... aka make our own full scale tool out
of it and an äquivalent for a ship designer?" The weapon fix came first ([gear.md](gear.md#never-through-the-head)), then this
page, then the ship designer ([ship-designer.md](ship-designer.md)). It started after the engine: "we better do it after the generalisation of the core is finished".
What is not in quotes is a **choice** made while building.

## What is there

| Tab | What you do |
| --- | --- |
| Outfit | Tap a piece on or off (the same outfit as on the Characters page). Keys to the Face tool, the Lip tool and the Characters page for the same character |
| Place | Drag the piece itself: **Move**, **Turn** or **Size**. Beside it the finger turns the picture, two fingers zoom. Sliders for small steps. **Close** looks at the piece or the whole body, **Stand** goes through the poses: stand, arms out, guard, strike, walk |
| Check | **Check all** plays all 96 moves and lists where something goes through, the deepest first. Tap one: the character stands still at the worst moment, a coral dot on the spot. **Play** and **Moment** go through the move, **Recorded** shows it without the help of `clear.js` |

- A pair of pads is set together: the right one is the mirror of the left.
- While a thing in the hand is dragged it is shown as it is held; let go, wrist and arm turn it clear of the body again.
- Undo, and Reset for the piece in hand. What is set stays on the device until it is in the file.
- **Save** or **Copy** gives one file with every character's settings: it goes in as `src/chars/gear/fits.js`. All pages, Brawl
  and Last Man Standing use it from then on, since `makePiece` puts every piece there. Then make the
  portraits again ([gear.md](gear.md)) when a commander's look changed.

## How it works

- `src/chars/gear/fit.js`: what a setting is (`move`, `turn`, `size` on top of the place `pieces.js` gives), its limits, the file.
- `outfit.refit(id, n)` in `wear.js` moves a worn piece at once, in any pose.
- `src/chars/gear/check.js`: the moves, one picture in 1/30 s. A thing in the hand is measured against the whole body and the
  ground; what is worn against the arms, and against the head where it stands beside it, beyond what already touches when the
  character just stands. 3 cm and more counts. The body is the simple solids of `clear.js`, so a few cm either way are normal.
  About 12 s for all moves on a computer without a graphics card; a phone is not measured yet.
- Centimetres: a character counts as 1.80 m tall.

## Not in it yet

- **Moves**: stop a move, drag a hand or foot, keep the change.
- **Look**: approve head, hair and clothes against the original picture.
- Jade (drawn in dots, his gear is made anew with every change), and the four raiders, who have no gear.
- Pieces against each other (a blade through a banner), hands and fingers.

Test: `tests/test-designer.html`; the layout: `tests/test-viewers.html`; what it costs: `tests/test-speed.html`.
