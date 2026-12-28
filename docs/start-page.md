# The start page

`index.html` is what a visitor sees first at the Pages site. It is data
driven: `home.js` holds the cards and News, `tests.js` the test pages and
the face's cards (entries with a `card`). Looks follow [brand.md](brand.md).

Phex (2026-12-21): "i think the order on pointella is confusing wrong.
probably got to start with a resources section and some news grid. And maybe
restructure the test views with the new game style for tabs and use icons for
the more modern ones. overlaps like those are a nogo". Before that the page
was one long list of featured cards, then News, Visuals and Tests.

## From top to bottom

- **Head**: Pointella with the build line under it, and one line on what
  Pointella is (`#tagline`; Phex can reword it). A start page from an old
  cached copy shows **Old files · reload** beside the name
  ([fresh-files.md](fresh-files.md)).
- **The tabs** (`#nav`, the game's `.pt-tab`, each with its icon) stay at the
  top while the page scrolls: Resources, News, Games, Watch, Face, Tests. The
  section in view is lit. On a narrow screen the icon stands over the word.
  They are hidden while a page is open fullscreen inside the start page; the
  slim tab on the left edge (›) brings them back, ✕ closes the page, ↗ opens
  it on its own.
- **Resources**: what the games are made from, as a grid of tiles (Characters,
  Ships, Faces that talk, Story scene, Staged fight, Characters in dots, the promo played
  live). Characters and Ships have a **Play all** key that starts their tour
  (`tour` in `home.js`; Phex: "link the playall ones there"), on the projects
  site too. A tool with an app of its own ([game-apps.md](game-apps.md#the-tools)) has a **Get the app** key there (`apks`).
- **News**: a grid of cards with a picture, newest first and biggest. The
  first `NEWS_SHOWN` are cards, the rest a list behind "Older news". Add an
  entry to `home.js` when shipping something visible: `title` (a few words),
  `text`, and `pic` when its page has no card of its own.
- **Games**: Last Man Standing over the whole row, Dice, Tower, the mini-games, Relic dealer,
  Gate Racer and Brawl (the feel test, last). A game's button is Play, its Android app a key beside it
  (`apks`). Dice and Tower are two fixed entries, each with its own app: Dice
  opens Crosses & pips (`games/dice.html?game=s1`), Tower the tower preset
  (`?game=tw1`), never the last game played. Phex: "i want the one to launch
  the dice game and the other to launch a tower preset". A page opened with
  `?game=` takes its name from the card with that exact file. A card with
  `icon` (Tower) shows that app's icon on its picture, as on the phone's home
  screen (Phex: "can we use that for the pages?").
- **Watch**: the battle film over the whole row (Phex, 2026-12-23: "on the github main page as news + the video"; its card plays
  a 12 s loop without sound, `clip`, because the film is 20 MB; News opens it with sound in `games/battle-film.html`), the promo picture (kind `image`, shown whole, 9:16; a tap opens
  the full-size file; made from real frames of the pages), the plans clip and
  the demo clip (kind `video`; `wide: true` = landscape, the whole row).
- **Face**: the floating app, Sing along, then the face's cards from
  `tests.js`.
- **Tests**: Run all, the **Phone check** beside it ([testing.md](testing.md#the-phone-check)), and Run all's summary, then a row of tabs (`TABS` in
  `tests.js`: one subject each) and that subject's rows, so the list is never
  the whole hundred at once. **Run these N** runs the open tab only; Run all
  opens the tab of the page it is running. The last tab opened is kept
  (`pointella-tests-tab` in localStorage). The newest three rows carry a "new"
  tag; an about shows two lines, a tap shows the rest.

The names and the order after News, the subjects of the test tabs, and the
pictures of the tiles (cut from the promo picture and the pages) are choices
made while building. The projects site (phexdsa-ui.github.io) has the same
tabs and reads its Resources, its News and the games without an Android app
from this site's `home.js`, so an entry here shows in both (Phex: "place the
mini games on both the pages"). The games with an app have their own cards there.

## Run and its states

Run checks a page in a hidden frame. While it runs, its button reads
"Running…" and waits, and the row is lit in the face's blue with a
"running" pill. Then the row shows a pill in a word, with its mood colour:
**passed** (mint), **failing** (red) or **to look at** (no pass/fail line),
the page's last summary line and the time it ran. The result is an
`aria-live` region, and every Run button is named "Run <page>"; ✕, ↗ and ›
have names too. Run all runs every page in turn and ends with a report.

Checked by `tests/test-start.html` (and `test-lists`, `test-brand`,
`test-runner` for the lists, the look and the judging). `test-viewers`
measures the page at six screen sizes: no control on another, none cut off.

## From the design review (2026-12-17)

A review made from the page's text only listed five points. Applied: the
tagline, the authors' note moved off the page, names and states for Run and
the symbols. Left out because they were wrong (the review saw no pictures
and no script output): News is filled from `home.js`, and the Visuals
cards already have thumbnails.

A second review (2026-12-17, looked at in a browser) led to: a folded
test list (now the tabs), one row per page, the Games group, the game cards with their
apps, and News up to date. Kept on purpose: the build line under the name
(Phex asked for it in PR 58) and Sing along's `tests/` address (moving the
file touches the app's include list).

## What moved to pointella-floater

The floating head, the singer, their mini-games, the packs and the Pointella app live in [pointella-floater](https://github.com/phexdsa-ui/pointella-floater) since
2026-12-28 (Phex: "yes head out"). Here **The face** has two cards that lead there (`url` and `repo` in `home.js`), and the games
hub links the head's mini-games there (`games/list.js`). An old address, such as `overlay.html`, goes to the same page there through `404.html`.
The parts of the face that the characters use stay here too: [gaps.md](gaps.md), "Smaller leftovers".
