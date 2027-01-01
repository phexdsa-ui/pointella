# UI patterns: how the controls are built, and how to add one

Phex asked (2026-12-18): "launch a reviewer who optimizes the UI elements
structure and writes it in an .md how to extend it based on actual patterns".
This is that guide. It describes what the code does now, mostly in Last Man
Standing's HUD (`games/lms/`) and the shared controls in `ui/`, so a new control
can be built the same way. The look itself (colours, type, shapes) is in
[brand.md](brand.md); the HUD's layout rules and test are in
[lms/hud.md](lms/hud.md); the ring menus of the floater, the singer and the dice
are in [rings.md](rings.md).

## The layers

Every control is split the same way. Keep to it when adding one.

| Layer | Where | Holds |
| --- | --- | --- |
| Tokens and brand classes | `ui/brand.css` (`--dot`, `--night-800`, `.pt-disc`, `.pt-chip`, `.pt-toast` ...), the same values for JS in `ui/brand.js` (`BRAND.color`, `MOODS`) | Colours, fonts, sizes, the basic controls. No page-specific placing. |
| Markup | The page (`games/lms.html`: `#hud`, `#avatar`, `#cams`, `#skills`, `#compass`, `#chat`, `#fring`, `#bring` ...) | The elements that are always there, as empty boxes or plain buttons with a text glyph. |
| Look and place | The page's own CSS (`games/lms/hud.css`) | Where each part sits (the HUD grid), its size, its states. Only `var(--token)` colours, no new hex values for controls. |
| Behaviour | A module with a `create...()` factory (`createHud`, `createGauges`, `createChat`, `createGuide`, `createCenterNav`, `createFloatRing`) | It gets its elements passed in, returns a small API (`set`, `place`, `fit`, `toggle`, `open`, `close`), and keeps its own state. |
| Game glue | `games/lms/ui.js` and its parts: `fleet-bar.js` (sidebar and fleet ring), `skills-view.js` (skills, build ring), `asks-view.js` (help asks, Overview), `aim.js` (what a tap on the map means), `setup-view.js` (the start screen's choices), `minimap.js` (minimap, alarm edge) | Wires the game's state to the modules: reads `g`, calls the APIs, handles taps. A part gets `ui`: what the page shares, always as it is now (`ui.g`, `ui.ME`, `ui.view`). A name a part needs from the page gets a line in `ui` in `ui.js`. |
| Checks | `tests/test-<name>.html`, and for the HUD `hudAudit()` + `HUD_PARTS` | What a person does (taps, holds, drags), and the layout rules. |

**Rule of thumb:** when a control grows more than one function's worth of code
in `ui.js`, or a second place needs it, it moves into its own module with a
`create...()` factory and its own test page (the chat, the counters and the HUD
went that way; the rings did in this pull request).

## The shapes

Phex's brand says everything you tap is a disc or a pill, and dots instead of
lines. In the code that comes out as five shapes, plus tabs and keys (6 and 7)
since Phex's "serious tab design" (2026-12-19). Pick one of these before
making a new one.

### 1. A disc (`.pt-disc`)

The basic button. The brand's default is 56 px; inside the game the HUD sets
its own size per place (`#skills .pt-disc` and `#cams .pt-disc` 44 px, a little less on a phone, the
corner 56 px, beside the frame and the minimap 34 px, the fleets 48 px, the fleet ring 46 px, the build ring 50 px).
Anything you tap in the HUD is at least 30 px (the HUD test checks it).

- **Icon:** a dot icon, not a text glyph: `dotIcon(button, 'home')`
  (`ui/icons.js`). Write the glyph in the markup (`⌂`) so the page reads
  before the module runs; `dotIcon` replaces it. Calling `dotIcon` again with
  the same key does nothing, so an update loop may call it every frame.
- **States are classes and attributes, never inline colours:** `.on` (lit, the
  blue glow), `disabled` (dim; its dot icon dims by itself), `.used`, `.live`,
  `data-state` (the fleets), `.short` / `.nope` / `.wait` (the build ring).
  The CSS says what each looks like.
- **A colour of its own** (a structure's kind, a resource) goes in a custom
  property on the element (`--k` on the build discs, `--c` on the counters),
  and the CSS uses `var(--k, var(--dot))`. Colours that mean something live in
  one table in JS (`KIND_COLOUR` in `build-view.js`, `GAUGE_COLOUR` in
  `gauges.js`) built from `BRAND.color`.
- **A small word under it** in the HUD (Phex: "need a small font description
  beneath game icons"): `discLabel(button, 'Shield')` from `games/lms/hud.js`, one
  short word, about 45 px wide at most; leave 12 px under the disc for it
  ([lms/hud.md](lms/hud.md)). Not where Phex said "no text" (the counters, the
  build ring's middle). Longer words go to the hint pill (below) or the `title`.

### 2. A place on the screen: which side

Every side of the game's screen has one job ([lms/hud.md](lms/hud.md#every-side-has-its-job)): what you do at the lower left, your fleets
down the right edge, where you go at the bottom right, you at the top left, looking round at the top right. A new disc goes into
that side's box (`#skills`, `#orders`, `#cams`, `#compass`, `#sideTop`) and `hud.js` finds its spot. (Discs on an arc
round the minimap and the frame, `.lms-arc`, went with that plan.)

### 3. A ring of discs round a spot on the map (`.lms-ring`, `games/lms/ring.js`)

The fleet's ring (with its outer ring of ship types) and the build ring. A box
with class `lms-ring` that has no size; its middle sits on the spot. `ring.js`
does the rest:

```js
import { ringDisc, addHalo, keepOn, drawHalo, FLEET_HALO } from './ring.js';
box.replaceChildren(); addHalo(box);
items.forEach((it, i) => { const b = ringDisc(i, items.length); b.dataset.id = it.id; box.append(b); });
// every frame while open:
keepOn(box, view.toScreen(x, y), { all: R + 34, right: 70 });   // round the spot, kept on the screen
drawHalo(box.querySelector('.halo'), t, FLEET_HALO);           // the dark disc with drifting dots
```

The first disc is at the top, the rest clockwise, evenly spaced; `ringDisc`
gives each its pop-in delay. The ring's sizes are CSS on the box:

```css
#fring { --R: 66px; --R2: 128px; --s: 46px; --S: 212px; --ring-bg: rgba(27, 38, 71, .94); }
```

`--R` the ring, `--R2` the outer ring (discs with class `outer`), `--s` a disc,
`--S` the halo (the halo look's `S` must match it), `--ring-bg` the discs'
fill. A middle disc (the build ring's) is placed by its own rule. A new halo
look is a new frozen object beside `FLEET_HALO` and `BUILD_HALO`; something
drawn on the halo under the dots goes in `under(x, S)` (the build ring's
outline of the picked structure).

The floater, the singer and the dice table have their own rings
(`overlay.html`, `ui/float-ring.js`, `games/dice.html`) steered from the
middle with `ui/center-rings.js`: see [rings.md](rings.md). They are sized
in `vw` round the face, not round a spot on a map, so they don't use
`ring.js` (**choice**).

A ring of a few discs with words, whose discs change while it is open: `createAimRing(box)` in `games/lms/aim-ring.js` (the move
ring and the one under the see-through station; its discs stand at the angles given, the first choice on top and lit).

Outside the game it is `.pt-ring` in `brand.css` with `ui/ring.js` (the game's `ring.js` adds only its places and halos): the
[Ship designer](ship-designer.md)'s tools round a part, with a dial of dots inside the ring for "how much". The arc stays in the game until a second page needs it
(Phex picked "Keep them in the game for now", 2026-12-18; the second page came 2026-12-27).

**Many options for one thing** (Phex on rows of keys under a picture: "that button stufd is horrible"): not rows of keys, but a ring round the thing,
a shelf of pictures for what can be added, and a plan for what is there. That is **a workshop**, below.

**A workshop** (`ui/workshop.css` on `viewer.css`, `ui/workshop.js`): one thing has the whole screen; the [Ship designer](ship-designer.md),
the [Character designer](designer.md), the [Interior designer](interior-designer.md), the [System designer](system-designer.md) and the [scene editor](story-scene.md) (its ring stands round the speaker of a line) are built so, the [Galaxy designer](galaxy-designer.md) too (its ring stands round a system or a region's card), and the next tool starts from them.

| Piece | What it is | From |
| --- | --- | --- |
| `#head`, `#bar` | Menu or Back, the name and one line of numbers, Undo; below up to five discs with a word each, the main one larger | `disc()` |
| Ring | Tap a part: its tools stand round it. "How much" is a dial of dots inside the ring, its top is "as it always is" | `createTools()` |
| Shelf | Pictures by kind in a sheet that comes only when asked for; tap, or lift one off and drag it over | `tile()`, `createLift()`, `createPictures()` |
| Colours | A field of dots to slide a finger over, and Strength | `createColours()` |
| Plan | A card for every part with a picture and its state, a line of dots to where it sits; free places are cards too | `tile('card', …)`, `cardLine()` |

**The studio** ([studio.md](studio.md)) is the exception, by Phex's word (2026-12-29): "clear working tools presented as toolbars". There the same nine tools stand in a bar at the left
(a phone: under the picture), the piece's own options over the preview, and numbers at the right. The tools on their own stay workshops.

In a workshop a new option goes on one of these, never in a row of keys. `tests/test-viewers-tools.html` checks each view and each ring on six sizes.

### 4. A pill (`.pt-chip`, `.pt-toast`, `.pt-btn`)

Words that belong to a control: the
top bar's teams, the hint (`#hint.pt-toast`: a mood dot and one short line,
`hint(text, ms)` in `ui.js`). The hint is where a control says what just
happened or what to do next, so the controls themselves stay without words.

### 5. A panel (night glass, `--radius-lg` or 18 px)

Only for things you read: the open chat, the menu. Phex has said no cards over
the scene (the build bar became the ring), so
reach for a ring first. Two panels Phex picked from mock-ups since: the Overview from the left edge and your own window
([lms/hud.md](lms/hud.md#your-own-window)); they lie over a veil (`.lms-veil`), a tap on it closes them.

### 6. Tabs (`.pt-tabs` + `.pt-tab`, `ui/brand.css`)

For picking between views of one panel: Mine / Team, filters, a picker of
kinds. Never pills for this. Shape and states in [brand.md](brand.md)
(Components); first use: the game's menu tabs (`games/lms.html`), the mock in [lms/built.md](lms/built.md). The icon goes in with `data-ic` and `dotIcons(root)`; keep the word in a `<span>` (a bare text node is taken by the icon).

### 7. Keys (`.pt-key`, `ui/brand.css`)

For actions on one thing (repair, defend, upgrade, take down, watch, jump):
a solid key with a coloured icon from [icons.md](icons.md) and a number for
its cost or effect. One main key per row; a destroying key has a red rim.

Where a row has little width, tabs stand with the icon over the word
(`.pt-tabs.stack`), instead of cutting the word. On a viewer page a long
word gets the wider tab there (`ui/viewer.css`). More tabs than fit (the ships page's
fleets): `.vw-tabs` and `pickRow`, the row scrolls sideways and fades where it goes on. A key that switches something
is lit while it is on (`.pt-key.on`, with `aria-pressed`).

### 8. A viewer page (`ui/viewer.css`, `ui/viewer.js`)

For a page that shows one thing with controls round it: ships, buildings, characters,
the talking frame. Phex sent a picture of the ships page with the colour pills
lying under the row of buttons: "overlaps like those are a nogo". The rows were
placed by hand from the bottom edge, so one that wrapped ran into the next.
Now nothing is placed by hand:

- `.vw` is a column of three boxes that share the screen: `.vw-top` (what to
  look at: tabs, a `.vw-pick` row of keys), `.vw-stage` (the canvas, takes what
  is left), `.vw-dock` (what to do with it). A row that wraps makes its box
  taller and the stage smaller. On a phone on its side the controls are a
  column at the right.
- Controls are keys and tabs with icons: `viewKey(word, icon, ...)` in code, or
  `<button class="pt-key" data-ic="turn"><span>Turn</span></button>` and
  `dressKeys(root)`. `lit(el, on)` shows a key as on.
- The canvas takes its size from `onStage(el, size)`, never from the window.
- Words over the picture go in one column, `.vw-over`.
- How much of something: `.vw-sliders`, a `<label>` each with a word, its number (`<b>`) and a range input. In a workshop it is the ring's dial (below).
- Add the page to the list in `tests/test-viewers.html` (a tool: `tests/test-viewers-tools.html`): it measures every
  control at six sizes (small phone to desktop, and a phone on its side): none
  on another, none cut off, none off the screen, big enough to tap.

The story scene keeps its own full-screen layout, with the same keys, and is in
that test too.

### 8a. A page of models (`ui/model-page.js`)

For models shown one at a time, with Play all: `createModelPage` loads them, turns the one on show and runs the shared keys (Highlights, Turn,
Play all). The page says only what is in its list, how a thing is dressed (`make`) and how it moves (`onFrame`). Monsters and Buildings are
made so. Ships has a tour and battles of its own and takes the look (`.vw-sky`, `.vw-name`) and `teamKeys` from there. `tests/test-beasts.html`,
`test-builds.html` and `test-ships.html` check them.

### 8b. A window

A window of the game (Aerie, Wing, People, Mercs, Hall, Hangar, what you built, a commander's card, watching, the fight) starts with
`createWindow` in `ui/window.js`: it is hidden, keeps its touches away from the map, draws its icons, and has the pieces every window
needs: rows, keys, texts, icons, one line of message and tabs. How it looks stays in its own classes. A new window starts there too.
Fixed words go through the text table and come in every language ([languages](lms/languages.md)); names and what people write go in with `text` or `tag`, which
never translate and never read HTML.

### 8b. A level track (`ui/level-track.js`, styles in `ui/workshop.css`)

For levels, in place of a slider (Phex 2026-12-28: "that bar doesnt look really LMS"): the number in a ring of dots like the game's
[counters](lms/hud.md), under it one stop a level on a gentle arc. What is reached is lit; over a stop hangs a picture of what opens there.
No panel behind it. The page's own `<input type="range">` stays over the stops, see-through and 60 px high, so a finger, keys and a screen reader
all work. First used in the [Interior designer](interior-designer.md). The look is a choice made while building.

### 9. Full screen

A standard feature of every page (Phex 2026-12-27: "full screen should be a standard feature for all views. web sites not being able going
fullscreen are annoying"). `ui/fullscreen.js` does it; the key is `full` from [icons.md](icons.md), lit while it is on, not there in
our apps (full screen already) or where the browser has none. Where it sits (**choices**):

- A viewer page: at the right end of its first row. `ui/viewer.js` puts it there by itself, unless the page has its own (`data-ic="full"`). A workshop: the last disc of its head, from there too. It looks whether one is there first: right after a new build an old page can run the file twice ([fresh-files.md](fresh-files.md)), and Phex saw two keys.
- A mini-game: in the game bar and on the card between games (`games/kit.js`); the bar's key goes where a small phone has no room for it beside the stats. The dice table: in its header.
- A page of ours in a frame over the game (the rooms, Brawl, the simulator): its key takes the whole game full screen, so the Compass over it stays.
- A page with no controls at the top: `fullCorner()`, a small disc in the corner (the logo, the list of games).
- The start page: beside its name and in the bar over an open page. Begun there, it stays from page to page; opened by its own link, a page
  ends it when it goes to the next one (browsers do that).

`tests/check-lists.mjs` fails on a page in `games/` without a key, `tests/test-fullscreen.html` taps each one.

### 10. Nothing to select

A long press on an iPad marks words, pictures and whole rooms blue, with two handles (Phex's photo from inside the mothership, 2027-01-01).
So the body of every page in `games/` has `-webkit-user-select: none; user-select: none; -webkit-touch-callout: none`: a viewer page from
`ui/viewer.css`, others in their own style, **with** the `-webkit-` form, the only one an iPad knows. A page over the game in a frame needs its
own, the game's does not reach into it. Fields, codes and what other people wrote say `text` again. Pages that are for reading or copying are
listed in `tests/check-lists.mjs`, which fails on any other page without it.

## Placing a new HUD part

1. Put its element in `games/lms.html`, inside `#hud` if it can sit in the
   grid (`grid-template-areas` in `hud.css`: top, left, msg, asks, right, low,
   chat), outside it if it floats over the map (the rings, ✸, the tracks).
2. Style it in `games/lms/hud.css`, next to its neighbours, with a comment
   that names what it is and Phex's words when there are any.
3. If CSS can't place it (it must line up with another part), do it in
   `createHud().place()` in `hud.js`; `place()` runs on every resize.
4. Add a line to `HUD_PARTS` in `hud.js` (a name and a selector). Then
   `tests/test-lms-hud.html` checks it against every other part at eleven
   sizes and five states: no overlap, on screen, big enough to tap. An
   allowed overlap goes in `LAP`; a part that may lie over the rest in `OVER`.
5. Look at it: `tests/hud-shots.mjs` writes pictures of every size and state.

## A view over the whole map

Phex, 2026-12-31: "why is the game even drawn when we are in a practically full screen menu?" and "there will be more (nearly) fullscreen
views who shall work that way". So while a view covers the map, or nearly, the map is not drawn: its last picture stays and the match goes on.

- A new full screen view gets a line in `COVERS` in `games/lms/covers.js`; `tests/check-lists.mjs` fails until it stands in one of the lists there.
- A window that fills the screen only on a phone goes in `NEARLY`: it counts while it fills three quarters of the screen (choice).
- It opens and closes by `hidden`. What it needs every frame it draws in its own loop.
- The Overview and the chat are drawers at the side: the map beside them goes on.

## Behaviour that repeats

- **Build once, update every frame cheaply.** A control's elements are made
  when it opens (`openRing`, `openBuild`) and its `update...()` only changes
  classes, text and custom properties. Guard anything costly: `innerHTML` only
  when the text changed (`c.dataset.h !== h` in `updateBuild`), a canvas
  resized only when its size changed.
- **A tap elsewhere closes it.** One `pointerdown` listener on `document`
  checks `contains(e.target)` (the chat, in the capture phase, so it closes before the map takes the touch). A
  control's own taps call `e.stopPropagation()` so the map doesn't take them.
- **A mode the whole page changes into** is an attribute on `<body>`
  (`data-mode="chill"`, `data-galaxy`), and the CSS hides or shows parts by it.
  Don't toggle `hidden` on many elements for a mode.
- **Only on-screen icons draw.** Dot icons are canvases; `icons.js` draws only
  the ones an `IntersectionObserver` sees, each 15 times a second, a few a frame (Phex: "chat open
  slows down extreme" was eighty icons redrawn every frame). The ring halos
  are drawn only while their ring is open. A new animated canvas should skip
  itself when it can't be seen.
- **Test hooks:** `?test` gives `window.__lms` (the game, the view, `openRing`,
  `hudAudit` ...). Add what a new control's test needs there rather than
  reaching into the DOM for state.

## Testing a new control

As [CLAUDE.md](../CLAUDE.md) says: a test page that taps it like a person
(`tests/test-touch.js`: `tap`, `drag`, `until`). For a control on the HUD also
its line in `HUD_PARTS`. `tests/test-lms-ring.html` is a small example: the
module on its own first, then the page with touches, then `hudAudit`.

## What this review changed (PR 238)

- `games/lms/ring.js`: the fleet ring and the build ring had the same
  placing, halo and keep-on-screen code twice in `ui.js`; now both use it.
  The halos are drawn exactly as before (the test compares them pixel for
  pixel with a copy of the old code).
- `hud.css`: `.lms-ring` (one rule for both rings, sizes as custom
  properties) and `.lms-arc` (one rule for the three arcs, gone since). Every disc sits
  where it sat before (measured at three sizes before and after).
- `dotIcon` with the same key again does nothing, so the update loops lost
  their `if (b.dataset.icon !== key)` guards.

Left as they are (**choice**): the halo looks of the two rings differ a little
(the build ring's is lighter, so the spot shows through); the floater's and
singer's halos are their own code (see above). `ui.js` was split later (2026-12-29): six parts moved out, the online
part, the galaxy, the windows and the start stay in it, because they change the same state.
