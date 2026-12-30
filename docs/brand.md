# Pointella brand design

How Pointella looks, for every page, the floater, the games and the app's
native screens. Agreed with Phex on 2026-12-10. The values live in
[`ui/brand.css`](../ui/brand.css) (custom properties, fonts, the `.pt-*`
classes) and [`ui/brand.js`](../ui/brand.js) (the same numbers for canvas,
WebGL and tests). Change a value in both; `tests/test-brand.html` checks
that they match.

The boards Phex picked from are in [mocks/](mocks/README.md#brand).

**Pointella is round, lit from inside, made of dots, on a night-blue ground.**
Every control should look like it could be one of the face's own dots.

## Principles

1. **The face leads.** The UI is night and quiet, so the blue dots are the
   brightest thing on screen. Nothing else glows in dot blue unless it is "on".

   **What this rule covers: the UI, not the content.** The blue glow, the
   quiet night and the mood-dot rules are for controls and chrome: buttons,
   rings, menus, panels, toasts, bars, page frames. What a page *shows* keeps
   its own colours and its own light: a sun shines red or gold, monsters,
   fleets, dice, game worlds, the faces in pictures and clips (also tinted or
   cycling through colours), art and mock-ups. Don't ask Phex whether art may
   glow in another colour, and don't strip colour from content to fit this
   page. (Phex 2026-12-17, after being asked if the sun could shine red and
   after the projects page's colour-cycling faces were turned blue: the line
   was read too widely.)
2. **Everything you tap is round, except tabs and keys.** Use discs and
   pills. Only surfaces you read (panels, dialogs, cards) have corners, and
   those are big (`--radius-lg`). Where a page picks between views or offers
   actions on a thing, use **tabs** and **keys** (below), not pills. (Phex
   2026-12-19: "high quality buttons and no pills but serious tab design",
   then "yes in brand".)
3. **Dots, not lines.** Dividers are rows of dots (`.pt-dotline`), drag grips
   are dot grids (`.pt-grip`), and the focus ring is dotted. Don't use solid
   rules or square checkboxes.
4. **Light, not shadow.** On night, the active thing glows (`--glow-dot`).
   A drop shadow (`--lift`) only separates a floating piece from the app
   below it.
5. **Small over other apps.** Anything floating over a game takes as little
   room as it can and can be dragged away.
6. **Icons and numbers, not words.** A control shows a coloured icon from
   [icons.md](icons.md) and a number; sentences go in a sideboard or panel
   you open. (Phex 2026-12-19: "lesser texts. icons. numbers only".)

## Voice

When the face talks, it speaks in the first person ("I learned where the
switch is"). When the app talks, it says it plainly ("Recipe saved"). Keep
sentences short. Buttons start with a verb ("Save recipe", "Not now") and
use sentence case. Use one emoji per thing, as its icon, never as
decoration in a sentence. The only name in the app is Pointella.
Samples, mock-ups, previews and screenshots never name other companies'
games, apps or brands: write "this game" or "the helper app" instead.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--night-900` | `#05070f` | The deepest ground: full-screen pages, behind the face on the start page. |
| `--night-800` | `#0a0e1f` | Default ground for panels, the Setup screen, dialogs and toasts (at 92% over other apps). |
| `--night-700` | `#121a33` | Raised surface inside a panel: list rows, cards, the inner ring of the menu. |
| `--night-600` | `#1b2647` | Fill of disc buttons and chips; pressed rows. |
| `--rim` | `#2a3d6b` | Decorative hairlines and dividers only (not enough contrast to mark a control). |
| `--rim-strong` | `#5878b8` | The 1.5px rim of disc buttons, pills and inputs: 4.4:1 on night-800. |
| `--ink` | `#eaf0ff` | Text and icons on any night surface (16.8:1 on night-800). |
| `--ink-muted` | `#9fb0d4` | Secondary text, captions, labels under discs (8.8:1 on night-800). |
| `--dot` | `#408cff` | The face's own blue. Primary fills, the active disc, focus ring, progress. Text on it is on-dot. |
| `--dot-soft` | `#8fbaff` | Links and highlighted text on night (9.7:1). |
| `--on-dot` | `#04122b` | Text on a dot fill (5.7:1). |
| `--paper` | `#f4f8ff` | The speech bubble: when the face itself talks. Only there. |
| `--paper-ink` | `#0b1626` | Text and the 2px outline of the speech bubble (17:1 on paper). |
| `--mood-rose` | `#ff4fa3` | Mood dot: happy/love; game highlights (your row on a leaderboard). |
| `--mood-coral` | `#ff7b54` | Mood dot: excited; middle of the games gradient. |
| `--mood-amber` | `#ffd166` | Mood dot: playful; also the warning colour. |
| `--mood-mint` | `#5ef0a0` | Mood dot: calm; also the success colour. |
| `--mood-sky` | `#4fd1ff` | Mood dot: curious; listening and live states. |
| `--mood-peri` | `#7b8cff` | Mood dot: dreamy; cool end of the games gradient. |
| `--mood-lilac` | `#b388eb` | Mood dot: surprised; secondary game accent. |
| `--bad` | `#ff6b6b` | Errors and destructive actions only. Always with words, never colour alone. |

- **Contrast:** `ink`, `ink-muted` and `dot-soft` pass 4.5:1 on every night
  surface. `rim` is too faint to mark a control: rims of things you tap use
  `rim-strong`.
- **The mood dots** are the only bright colours in the UI. Use them as dots
  (chips, toasts, the icon), never as large fills. Content (art, game
  worlds, effects) is not limited to them.
- **The games gradient** (`--game-gradient`, amber to coral to rose to
  periwinkle) is only for games and celebrations: game titles, the Play
  button, a new best score. Never use it on tools or settings. Under dark
  text (Play, Start, badges) use `--game-fill`: amber to coral to rose,
  without the periwinkle end, so the text reads the same across the whole
  pill (Phex 2026-12-17, from a contrast sheet: option A). Gradient text
  (titles) keeps the full gradient.
- **Errors** use `bad`, always with words.

## Type

- **Fredoka** (300 to 700, `--font-text`) for everything people read and
  tap. It is round like the dots. It replaces `system-ui`.
- **Bungee** (`--font-display`) for game titles, scores, counters and small
  uppercase tags (`LEADERBOARD`, `SETUP`). Never for sentences.
- Last Man Standing in Polish, Vietnamese, Russian and Korean puts other round fonts under these two names, for letters they do not
  have ([lms/languages.md](lms/languages.md), "Letters"; my choice). Styles keep naming only these two.
- Both are OFL, in `media/fonts/`. On Android, copy them to `res/font/`.

| Style | Font | Size / line | Weight | Use |
| --- | --- | --- | --- | --- |
| display-xl | Bungee | 44 / 1.05 | 400 | game titles, once per screen |
| display-num | Bungee | 22 / 1 | 400 | scores, counters, the teach pill's count |
| display-tag | Bungee | 13 / 1.2, +1px | 400 | small section tags |
| title | Fredoka | 20 / 1.25 | 600 | panel and dialog titles |
| body | Fredoka | 16 / 1.4 | 400 | everything people read |
| label | Fredoka | 14 / 1.2 | 500 | disc labels, buttons, chips |
| caption | Fredoka | 12 / 1.3 | 400 | meta text, in `ink-muted` |

## Shapes and sizes

- Spacing steps: 4, 8, 12, 16, 24 and 32 px (`--space-1` to `--space-8`).
- Radius: `--radius-sm` 10 (inputs), `--radius-md` 16 (rows, cards),
  `--radius-lg` 24 (panels, dialogs), `--radius-round` (pills, discs, toasts,
  chips).
- Tap targets are never under 40 px. A disc is 56 px, 96 px as a ring item
  with a label, and 40 px in bars and pills. A pill is 44 px high, or 52 px
  for a game's Play button.
- Rims are 1.5 px `rim-strong` on controls, and 1 px `rim` on panels.

## Components (classes in ui/brand.css)

| Piece | Class | Rules |
| --- | --- | --- |
| Disc | `.pt-disc` (`.big`, `.sm`, `.on`) | The ring-menu button and every icon button. When on, it gets the dot fill and glow. |
| Button | `.pt-btn` (`.primary`, `.danger`, `.game`) | A pill. Use primary once per view, quiet for the rest, `.game` only in games. |
| Switch | `.pt-switch` (`.on`) | A dot that travels in a pill. |
| Mood dot / chip | `.pt-mood`, `.pt-chip` | Set `color` to a mood token. The dot takes that colour and glows. |
| Teach pill | `.pt-pill` + `.pt-grip` + `.pt-count` + `.pt-disc.sm` | Game mode teaching: drag it by the dotted grip. The count is in Bungee and opens the explanation in a panel. |
| Toast | `.pt-toast` + `.pt-mood` | A night pill with a mood dot, for the app's news. Never use Android's grey system toast. |
| Speech bubble | `.pt-bubble` (`ui/speech-bubble.js`) | Paper with a 2px ink outline and a tail pointing to the face. Only the face talks in bubbles. |
| Panel | `.pt-panel` | Night glass: teach explanations, sheets, the guide. |
| Dialog | `.pt-panel` + pills | An emoji, a title, one sentence, and at most two pills. |
| Setup row | `.pt-row` | An emoji, a title, one line of `ink-muted`, and a switch or a status on the right. |
| Divider | `.pt-dotline` | A row of dots. |
| Tag | `.pt-tag` (`.pt-grad` in games) | Small Bungee caps. |
| Tab | `.pt-tabs` + `.pt-tab` (`.on`) | Side by side over a `--rim-strong` rule, top corners cut (9 px), an icon and a count in a small box. The open tab is taller, lighter (night-600 into night-700), joins the panel under it, and a row of glowing blue dots runs along its top edge. `.stack`: the icon over the word, where there is little width. |
| Key | `.pt-key` (`.main`, `.danger`) | 14 px corners (12 px when 40 px square), lit top edge, darker bottom lip, `--rim-strong` rim, a coloured icon and a number (its cost or effect). The main key is filled in the face's blue and glows; a switch that is on (`.on`) is lit in blue with a blue rim; a key that destroys has a red rim. 62 px high in an action row, 42 px elsewhere. |
| Icon | `dotIcon`, `ti`, `res`, `iconText` (`ui/icons.js`) | In the game only from [icons.md](icons.md), by key: two to four coloured parts drawn in dots, on controls, tabs and inline in text. Resources in any text: icon + number in the resource colour. No emoji or glyphs. |

The whole set is shown live in the design system page "Pointella brand
design" (Phex's claude.ai artifacts).

## Android (native parts)

Native screens use the same tokens: colours as `pt_night_800`, `pt_dot` and
so on in `res/values/colors.xml`, and a theme with window and dialog
backgrounds in `night-800`, `colorAccent` in `dot`, text in `ink` and
`ink-muted`, and Fredoka as the font. Dialogs use a layout that matches
**Dialog**. Teach panels become the **Teach pill**.

In code: `Brand.java` has the colours (checked against `ui/brand.js` by
`BrandTest`), the Fredoka and Bungee typefaces, and `round()`, `panel()`,
`disc()`, `button()` and `body()`. Every message goes through
`Toasts.show(ctx, text)`. It shows the **Toast** pill (`BrandToast`) with a
mood dot picked from the words (`Toasts.mood`: an error gets `bad`, a
request or warning gets amber, news gets mint). Without the draw-over-apps
permission it falls back to Android's toast. Don't call `Toast.makeText`
directly. The Setup screen (`MainActivity`) is built from these pieces:
Bungee title and tags, rows on `night-700`, pill start button, and dot-blue
switches and sliders.

## Where Pointella style lives, per project

"Pointella style" means this page plus the pieces each project built on it.
When Phex asks for something in Pointella style, start from the closest piece
below and reuse it; how the controls are put together is in
[ui-patterns.md](ui-patterns.md).

| Project | Its Pointella-style pieces | Where |
| --- | --- | --- |
| All pages | Tokens, fonts, `.pt-*` classes (disc, pill, chip, toast, panel, bubble, switch, row, dot line) | `ui/brand.css`, `ui/brand.js` |
| Floater | The ring menu round the face on a halo of drifting dots | `overlay.html`, [rings.md](rings.md) |
| Singer over apps | The same ring and halo, small face, song card | `ui/float-ring.js` |
| Rings steered from the middle | Modes inside, choices outside, tap / hold the middle, the hint pill | `ui/center-rings.js` |
| Speech and update bubbles | The paper bubble with a tail, "new build" bubble | `ui/speech-bubble.js`, `ui/update-bubble.css`, `games/dice-update.js` |
| Viewer pages (ships, characters, talking frame) | Top, stage and dock that never overlap, keys and tabs with icons | `ui/viewer.css`, `ui/viewer.js`, [ui-patterns.md](ui-patterns.md) |
| Ship designer, Character designer, Galaxy designer, Interior designer, System designer, scene editor, Face tool | A workshop: tools on a ring round a part with a dial of dots, a shelf of pictures, a plan with cards; no rows of keys | `ui/workshop.css`, `ui/workshop.js`, `ui/ring.js`, `.pt-ring`, [ui-patterns.md](ui-patterns.md), [ship-designer.md](ship-designer.md), [designer.md](designer.md), [galaxy-designer.md](galaxy-designer.md), [interior-designer.md](interior-designer.md), [system-designer.md](system-designer.md) |
| The studio | Toolbars of dot icons in groups with a row of dots between, a tree, values, a console, all on night ground; the tool in hand is the only blue | `games/studio/studio.css`, `games/studio/studio.js`, [studio.md](studio.md) |
| Start page | Tabs with icons, tiles, news grid, test tabs, Run states | `index.html`, `home.js`, [start-page.md](start-page.md) |
| Mini-games | The shared game bar, stats that pop, the full-screen card, the leaderboard, the games gradient | `games/kit.js`, [mini-games.md](https://github.com/phexdsa-ui/pointella-floater/blob/main/docs/mini-games.md) (Pool keeps its own) |
| Dot ground | A field of dots that reacts to what happens on it | `games/playfield.js`, [playfield.md](playfield.md) |
| Dice table | Workshop and add/remove rings, dot themes, the tower head | `games/dice.html` (`#ringIn`, `#ringOut`), [dice-table.md](dice-table.md) |
| Last Man Standing | Dot icons ("Constellation", `dotIcon`), rings round a spot on the map, every side of the screen its job, gauge rings for counters, avatar frame and your own window, chat as one line that opens a panel from the left | `ui/icons.js`, `ring.js`, `gauges.js`, `chat.js`, `hud.css`, [lms/hud.md](lms/hud.md), [ui-patterns.md](ui-patterns.md) |
| Last Man Standing's logo | Four blocks of letters in the team colours with their glows, the last man in a ring of dots; its film. No gradient over the name | `games/lms/logo.js`, [lms/logo.md](lms/logo.md) |
| IG event helper | A page on the brand | `ig/event.html` |
| Android app | Colours, type, discs, toasts, the Setup screen | `Brand.java`, `BrandToast.java`, `Toasts` (above) |
| Projects site (other repo, `phexdsa-ui.github.io`) | The projects overview page: the start page's tabs and tiles, its Resources and News read from `home.js` | that repo |
| Icons (Last Man Standing) | The game's one icon list: key, colours, use, in text and tabs too | [icons.md](icons.md), `ui/icons.js` |
| Tabs and keys | Cut-corner tabs with a lit dot edge, keys with icon and number (first on the 🏗 page) | [lms/built.md](lms/built.md), mock in [mocks/lms/built-overview.jpg](mocks/lms/built-overview.jpg) |
| Promo | Title and end cards (the game's logo, or a Bungee title in the games gradient, on the dot field), the caption pill with a blue dot, shot dots | `games/promo.html`, [promo.md](promo.md) |
| Mock-ups | The boards Phex picked from, per subject | [mocks/README.md](mocks/README.md) |

A new project with its own Pointella-style pieces gets a row here in the same
pull request.

## Checklist for new UI

- Link `ui/brand.css` (or call `addBrandStyle()`) and use its variables and
  classes. Don't add new hex colours to a page.
- Use Fredoka for text and Bungee only for titles, numbers and tags.
- Everything tappable is a disc or a pill, at least 40 px; picking a view is
  tabs, actions on a thing are keys.
- Icons come from [icons.md](icons.md); a control shows icon and number, not
  a sentence.
- Use dots instead of lines. Keep one primary per view. Use the gradient
  only in games.
- Over another app: keep it small, make it draggable, and use `--lift`.
- Look first for a piece that already exists (the table above) and reuse it.
