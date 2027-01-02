# The Pointella studio

`games/studio.html`, on the start page under Resources: one program to shape the world by hand, with Claude beside you. **Phex** (2026-12-29):
"the focus is a PC tool which has a claude console, a preview and clear working tools presented as toolbars. the mobile resolutions will join the
smaller tools and hopefully result also in a clear interconnected picture with one style of editing". The idea behind it (Phex, on a call,
2026-12-27, written down from speech): an AI supported studio with the human in the loop, so people can cross-check, adjust and extend what AI
created, and give it a human touch. Phex said "go" to [the mock-up](mocks/studio/pc-mock.jpg), beginning with the station's rooms
([as built](mocks/studio/built-1.jpg)). What is not in quotes below is a **choice** made while building.

## What is where

| Part | |
| --- | --- |
| Toolbar at the left | Nine tools, the same for every piece: Pick (V), Move (G), Turn (R), Size (S), Paint (P), Add (A), Double (D), Remove (Del), Story (T) |
| World | Every kind of piece; the open one unfolds into its places and things. Coral or amber: something to look at. Lilac: new from Claude, nobody looked yet |
| Bar over the preview | What only this piece has. The station: which interior, its level, the crew, the shield, start over. The galaxy: which one, its style, all four sides, lanes, grow, as it was, inside. A star system: which one, its galaxy, time, nebula, ring, other way, fix. A ship: which one to start from, the team, both sides, fly, fight, the rival. A scene: its kind, play, say it, voice, keep, not this, a new one. A battle: fight, again, slow, join, details, effects, many, other rivals. A character: who, pose or move, play, check all, recorded, green test, as in the file, their face. A face: who, a shape to hold, talk, voice, both alike, as in the file, its character |
| Preview | The tool itself, live. A tap takes a thing, a drag does what the tool in hand says, beside the thing it turns the view. Under it: turn round, from above, the whole |
| Values | Place, turn, size, level and colour of what is picked, its story, and what the check finds. A room or the whole ship has colours and a story too |
| Shelf | Comes with Add: pictures by kind, tap or drag one in |
| Claude | The console, below or at the side, or folded |

- Ctrl+Z takes a step back, Ctrl+S saves the file, Esc lets go. "Only the preview" clears the rest away.
- On a phone: the picture, the toolbar under it, and World, Values and Claude as sheets from below. On its side the sheets come at the right.
- Toolbars are this page's exception to "no rows of keys" ([ui-patterns.md](ui-patterns.md)): Phex asked for them here, on a PC with a mouse and keys.
- The studio works on the same kept piece as the Interior designer, which stays a page and an app of its own.

**All eight tools are in it**: the galaxy, the star system, the station, the ship, the character, the face, the scene and the battle. Since 2026-12-31 the films too.

## The galaxy in it

The [Galaxy designer](galaxy-designer.md) with the same nine tools. The world has its 17 regions and the void; an open region shows its systems.

| Tool | On a system | On a region | On a thing in the void |
| --- | --- | --- | --- |
| Move | carries it | carries it with all its systems (not the core) | carries it |
| Turn, Size | rest: a system has neither | a drag round it, or outward | the same |
| Paint | the brush is a list: a star, an inside or a special place | | the brush is a colour |
| Double | a new one just like it beside it, a lane between | | one more beside it |
| Remove | a new one goes; one the game made stays, and it says why | | goes |

- **All four** on (as it starts): a change goes on every team's side. Names, stories and the void belong to one place.
- **Lanes**: tap another system to join the two or cut the lane. **Grow**: draw a line, new systems come along it. A tool or Esc ends both.
- **Inside** opens the picked system in the star system tool, in the studio, out of this galaxy.
- Lilac marks what Claude changed until somebody picks it, a lane at both its ends.
- Claude writes ideas in words, by the systems' names, and `check-galaxy.mjs --take` puts them into the piece or a mock-up.
- A mock-up or a change that grew from another of the eight galaxies is refused, with a sentence that says so.

## A star system in it

The [System designer](system-designer.md) with the same nine tools. The world has the star, the planets with their moons and what sits on them, the belts, the
comet and what lies in the open.

| Tool | |
| --- | --- |
| Move | a planet onto another way round, a thing onto a planet, a moon, a belt, the comet |
| Turn | a planet, a moon or a thing goes round on the way it has; the comet's way and a loose belt's lean turn |
| Size | the star, a planet, a moon, the comet; a belt gets wider |
| Paint | the brush is a list: a world, a star, what a belt or the comet is made of, a thing. It says so when it does not fit |
| Double, Remove | a planet with its moons gets the nearest free way. The star, the main belt and the comet stay |

- **System** over the picture takes a name or a number. **Galaxy** goes to where the system lies, **Inside** there comes back.
- **Fix** moves what is picked to the nearest free place, when the check knows one. **Time** stands still, or runs 60 or 600 times as fast.
- The arrow keys move what is picked, as in the tool itself. The rest of its form (gaps, lean, tail, a round's minutes) are values at the right.
- A file from another system is refused when it comes from Claude; Open takes it and goes there.
- `tools/studio/check-system.mjs` prints the check for Claude, `--brief` the rules and the form.

## A ship in it

The [Ship designer](ship-designer.md) with the same nine tools. The world has its parts, each under the one it sits on.

| Tool | |
| --- | --- |
| Pick | a part, or a glowing dot: a free spot, which opens the shelf for it |
| Move | a part with all it carries to another spot. The hull, and what goes round a part, stay |
| Turn | a drag round the part turns it on the one of its three axes that looks most at you; all three are values |
| Size | a part with all it carries; wide, high and long alone are values |
| Paint | the brush is a colour. A ship has one paint: a tap on a plate gives it to all plates |
| Double, Remove | a part with all it carries, on the next free spot it likes. A ring goes round once more, larger. The hull stays |

- With nothing in hand the values are the ship's: name, weapon, the five paints. A part can become another one, or sit on another free spot, from a list.
- **Fly** and **Fight** show it at work; taking a part, or Move, Turn and Size, end that.
- A part keeps a `story`, and `by` when it came from the studio. Lilac marks a part Claude put in or changed until somebody picks it, not a new paint or name.
- `node tools/ship-check.mjs --brief` tells Claude the parts, their spots and the limits; without `--brief` it checks a file.

## A scene in it

The [scene editor](story-scene.md#the-editor) with the same nine tools. The picture and the script stay in the preview, side by side or one above the
other: writing is done in the script itself. The world has the two people, what they say and what flies behind them.

| Tool | On a line | On a ship behind them |
| --- | --- | --- |
| Move | carries it up or down by its face; in a battle story the moments stay and the words change places | a drag in the picture |
| Turn, Size | rest | a drag its other way turns it round; outward brings it nearer (in a boss fight: further from the monster) |
| Paint | the brush is a mood: a tap on a line gives it | |
| Double, Remove | yes | yes; the two fleets of a core boss and a battle story keep their places, only which ship it is changes |

- The shelf has a line for each of the two, the people (drag one to a side), the chapters of their stories ([story-scene.md](story-scene.md#chapters-in-a-scene)), the monsters of a boss fight and every fleet's ships.
- A line has its words, who says it, its mood, and in a battle story its second, as values too. The story is always the scene's.
- **Keep** makes a line of Claude's yours, **Not this** puts back what was there. Lilac marks a line of Claude's until somebody picks it.
- `tools/studio/check-scene.mjs` prints the check for Claude, `--brief` who the two are, how they sound and the rules for a line.

## A battle in it

The [battle simulator](lms/battles.md#the-battle-simulator) with the same nine tools. The preview has the slots of its sides, or the fight in 3D. All of this is a choice.

| Tool | On a side |
| --- | --- |
| Move | dropped on another side they change places; the first is yours |
| Turn | a drag sideways goes through the three fleets of its colour |
| Size | a drag up brings more fleets, down fewer |
| Paint | the brush is a fleet, what flies, or a flagship. A fleet in another side's colour: that side gets this one's |
| Double | another side just as strong, in a free colour |
| Remove | takes it out; two always stay |

- The shelf has the fleets by colour, what flies and the flagships. The last two go to the side in hand, or to all of them when none is.
- The battle's values: its name, fleets on each side, hit points, ships in a fleet, the maths, who comes late. A name of its own stays; without one it is called after its sides.
- **Fight** starts it, **The sides** goes back. A change made meanwhile waits for **Again**. The cameras are in the bar under the picture.
- **Many** says how even it is. Claude is told that too, and "not even" stands in the checks until the battle is changed. Also a check: three times
  as many fleets as another side, and 1,200 fleets or more (slow on a phone).
- `node tools/studio/check-battle.mjs <file>` tells Claude the same and fights it 60 times, `--brief` what a side can be.

## A character in it

The [Character designer](designer.md) with the same nine tools. The world has who it is and each piece they wear. All of this is a choice.

| Tool | On a piece of gear |
| --- | --- |
| Move, Turn, Size | a drag on the piece in hand; beside it the picture turns. A pair of shoulder pads moves together |
| Paint | the brush is a suit or a glow: a tap gives it to the whole of them |
| Add | the shelf by place (head, shoulders, back, hand, beside). One piece a place: what was there comes off |
| Double | rests: there is one piece in a place |
| Remove | takes it off |

- With nothing in hand the values are the person's: suit, glow, how far the arms hang off, and in a move the moment. A piece's are in centimetres and degrees.
- **Check all** plays every move; what goes through the body stands in the checks. A tap on one shows it in that move. Claude is told them too.
- **Their story** in the bar opens the [story](designer.md#the-story) beside them. What is missing in it stands in the checks; lines Claude changed are marked, to keep or not. Jade's is only in the Character designer itself.
- `node tools/studio/check-character.mjs <file>` tells Claude what can't be worn or set and what the story lacks, `--brief <who>` what one can wear, `--tale <who>` the story and its rules.

## A face in it

The [Face tool](characters.md#the-face-tool) with the same nine tools. The world has eyes, mouth, lines and moods; the open one shows its points, or the six moods. All of this is a choice.

| Tool | On a point | In a mood |
| --- | --- | --- |
| Move | carries it | turns the head |
| Turn | sideways: the whole eye, or the lips, tilt round their middle | turns the head |
| Size | up: the whole eye, or the lips, get larger | on a glowing dot: that part gets stronger |
| Paint | only "As in the file" | this mood as for everyone, as in the file, or like somebody else's |
| Double | the other eye gets the same | rests |
| Remove | rests: a face keeps its points | that part, or the whole mood, is as for everyone again |

- **Add** opens the shelf with pictures of this very face, in every mood and held in every shape to try, so a wrong point shows.
- Points that do not fit together stand in the checks, and the face stays as it was until they do. A file or mock-up with such points is refused.
- **Character** and **Face** in the two bars go from one to the other, the same person.
- `node tools/studio/check-face.mjs <file>` tells Claude what does not fit, `--brief` the form and what each mood is for everyone.

## A film in it

Our [films](films.md) with the same nine tools (Phex, 2026-12-31: "i want it as tool in the studio"). A film's shots stand in code and their lengths in its sound, so they are not made or
cut here. What a person gives is what they see: this shot is good, this one not, that camera should come nearer. Claude reads it and changes the film. All of this is a choice.

| Tool | On the picture |
| --- | --- |
| Pick | a tap plays and pauses, a drag looks round for a moment |
| Move | a drag sideways goes through the film |
| Turn, Size | turn this shot's camera, bring it nearer; it stays so |
| Paint | gives the shot a mark: Good, Look again, Make it new |
| Story | a note for the shot, or for the whole film |
| Remove | takes the shot's mark, note and camera away |
| Add, Double | rest |

- The world has all films; the open one shows its shots with their time. A film is loaded when somebody first wants it: a shot tapped, Play, Dance.
- The bar: which film, Play, Dance (the end of the New Year film), Before, Next, From the start, Lighter characters.
- The file (`pointella-film`, `src/story/film-file.js`) has for each shot `at`, `is`, `mark`, `note` and `turn`. `is` says what the shot showed, so a list that changed since is noticed.
- `turn` is a value of a shot in `src/story/shots.js` too (sideways, up or down, nearer): put in there, everybody sees it.
- `node tools/studio/check-film.mjs <file>` tells Claude what is left to do, with the lines to put in; `--brief <film>` prints its shots.

## On the PC

```
node tools/studio/start.mjs        [--port 4173] [--no-open] [-- more for Claude Code]
```

It shows an address and opens it. It needs Node and python3 (Linux or macOS; Windows has no such terminal yet) and Claude Code; nothing else to install.

- **The console is the real, unchanged Claude Code**, running in this folder. You sign in to it yourself with your own subscription, and it counts
  against your plan like in any terminal. The studio never sees the sign-in. `ANTHROPIC_API_KEY` is kept from it, so nothing is billed as paid calls.
- **It knows the standards**: it starts in the repo, so it reads `CLAUDE.md` and the docs that names, and `tools/studio/claude.md` tells it how the studio
  works. It asks before it acts, as Claude Code always does.
- **It knows what you mean by "this"**: with each message goes a line about what is open, what is picked and what the check says (a hook of Claude Code that reads `.studio/now.txt`).
- **The piece is a file**, `.studio/piece.json`. You change something: it is written there. Claude changes it: the preview shows it, one step back undoes it.
  When both do at the same moment, Claude's comes in first and yours is one step back.
- **Mock-ups first**: when you look for an idea, Claude writes two or three whole pieces to `.studio/mock-ups/`. They stand as A, B, C over the preview,
  you look at each in the picture itself, and take one or put them away.
- Only this computer can reach it (127.0.0.1), only with the key in the address, and no other website. `.studio/` is not in git.

On the site there is no console: the panel says how to start one, and has Copy and Paste for working with Claude elsewhere.

| File | |
| --- | --- |
| `games/studio.html`, `games/studio/studio.js`, `studio.css` | The frame |
| `games/studio/bridge.js` | Its line to the program |
| `games/studio/interior.js`, `galaxy.js`, `system.js`, `ship.js`, `scene.js`, `battle.js`, `character.js`, `face.js`, `film.js` | How each tool moved in |
| `tools/studio/start.mjs`, `terminal.py`, `claude.md` | The program, the terminal, what Claude is told |
| `tools/studio/xterm/` | xterm.js, the terminal on the page (MIT) |

`tests/test-studio.html` uses all of it with a made-up program, `tests/test-studio-galaxy.html`, `test-studio-system.html`, `test-studio-ship.html`, `test-studio-scene.html`, `test-studio-battle.html`, `test-studio-character.html`, `test-studio-face.html` and `test-studio-film.html` the others in it, `tests/studio-start.mjs` checks the program with a made-up Claude, and
`tests/test-viewers-tools.html` that nothing overlaps.

## How a tool moves in

Its page opened with `?in=studio` puts its own keys away and offers `window.studioTool`. What that must have is written at the top of
`games/studio/interior.js`: the tree, what is picked with its values, the tools, the shelf, the bar's options, the checks, the file. Then
a line in the list in `studio.js`. The frame knows nothing about stations or galaxies, so nothing in it changes for the next one.

# The file and the desk

What the tools share, in the studio and on their own.
What is written here about the file is a **choice** the tools share.
The star system tool is the [System designer](system-designer.md). Each tool is an Android app of its own too: [game-apps.md](game-apps.md#the-tools).

## The file

`src/studio/file.js` writes and reads it, on the page and in Node. One flat JSON object:

```json
{ "kind": "pointella-interior", "form": 1, "id": "home", "title": "Home", "story": "…", "base": {}, "interior": {} }
```

| Key | |
| --- | --- |
| `kind` | `pointella-galaxy`, `pointella-system`, `pointella-interior`, `pointella-ship`, `pointella-character`, `pointella-face`, `pointella-scene`, `pointella-battle`, `pointella-film` or `pointella-shots` |
| `form` | The version of this format. A tool refuses a newer one |
| `id` | A slug that never changes, also when the title does. Files point to each other by it (a system in a galaxy: `"inside": "<id>"`) |
| `title`, `story` | What people read. The story is free text |
| `base` | What it grew from, each tool its own: a galaxy `{ seed, layout }`, a system `{ galaxy, seed, layout, system }`, an interior `{ from }`, a ship `{ template }`, a character and a face `{ who }`, a scene `{ seed }`, a film `{ film }`; a battle and camera samples have none |
| the tool's name | The content: the whole thing, or only the changes against what is generated, as each tool says in its own doc |
| `by` | On a change, if known: `person` or `ai` |

- Keys a tool does not know are kept, so no tool deletes another one's work.
- Each tool has a `tidy…` (what can't be is left out) and a `check…` that returns a list of findings, `finding(how, what, at)`: `wrong` or
  `look`, a sentence, and where. The page shows them, and a Node script prints the same ones for an AI or a test.
- The [Ship designer](ship-designer.md) (`pointella-ship`) and the [Character designer](designer.md) (`pointella-character`) save the same kind of file, and so does the
  [scene editor](story-scene.md) (`pointella-scene`).
- The [Face tool](characters.md#the-face-tool) too (`pointella-face`); `node tools/face-put.mjs <file>` puts a face in.
- So do the [battle simulator](lms/battles.md#the-battle-simulator)'s setups (`pointella-battle`) and its [camera samples](lms/battles.md#camera-samples) (`pointella-shots`; `node tools/shots-put.mjs <file>` puts them in).
- The [Interior designer](interior-designer.md) was the first.

## The desk

What every tool does the same way is in `ui/desk.js`; a tool writes none of it again:

| | |
| --- | --- |
| `createUndos(60)` | the steps to take back, the oldest forgotten |
| `recall(key, {})`, `store(key, what)` | what is kept on the device; an empty one leaves nothing behind |
| `saveText(name, text)`, `onFile(input, take)`, `fileError(name, error)` | files out and in, and the line for a wrong one |
| `copyText(text)`, `CANT_COPY` | copying, and what to say when the browser refuses |

What a step or a kept thing holds is the tool's own. The keys on the device stayed as they were, so work kept before is still there.
`tests/test-desk.html` checks it, each tool's own page the rest.
