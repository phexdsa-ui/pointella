# The start page

`index.html` is what a visitor sees first at the Pages site. It is data
driven: `home.js` holds the featured cards and News, `tests.js` the test
pages and the Visuals cards (entries with a `card`). Looks follow
[brand.md](brand.md).

## From top to bottom

- **Menu**: Pointella with the build line under it, then Start, News,
  Visuals, Tests. A start page from an old cached copy shows **Old files ·
  reload** beside the name ([fresh-files.md](fresh-files.md)). Hidden while a page is open fullscreen inside the start
  page; the slim tab on the left edge (›) brings it back, ✕ closes the page,
  ↗ opens it on its own.
- **One line on what Pointella is** (`#tagline`), above the featured cards:
  "Pointella is a face made of dots. It follows your face, sings along with
  music and floats over the other apps on your Android phone." (choice made
  while building, from a design review Phex passed on; Phex can reword it.)
- **Featured**: first the promo picture of the new assets ("New today",
  `media/promo/new-assets.jpg`, 2160x3840 (9:16, Phex 2026-12-21: the extended
  version with all new ships and the cast by name), with a 1080x1920 copy shown in the
  card): a card of kind `image` shows a picture whole at its own shape, two
  rows tall, and a tap ("See it big") opens the full-size file. Phex asked to
  publish it on the front page (2026-12-21); putting it first is a choice made
  while building. It is made from real frames of the pages (the story scene,
  the ships page and its battle, the rigged characters page; the mechanic
  live there), rendered headless with their clocks stepped, laid out in the
  brand. Then the demo video, the floater APK, then the games: Last Man
  Standing, its plans clip, Pointella Dice, Pointella Tower, Characters in
  dots, Mini games, then Sing along. The plans clip ("In the works",
  `media/demo/lms-plans.mp4`, Phex's clip of the heroes and the chill galaxy
  mock-ups, scaled to 960x540) is a video card with `wide: true`: landscape,
  so it takes the whole row at 16:9 instead of two rows of a column. A video
  card's small word is its `tag` (default "Demo video"). (Placement right
  after Last Man Standing, and the Characters card with a thumb cut from the
  clip, are choices made while building, 2026-12-18.) A
  game card says what it is (its `tag`, e.g. "Fleet game"), its button is
  Play, and its Android app sits under it as a pill (`apks` in `home.js`).
  (Choice made while building, from Phex's "do it" on the second design
  review.) Dice and Tower are two fixed entries, each with its own app:
  Dice opens Crosses & pips (`games/dice.html?game=s1`), Tower the tower
  preset (`?game=tw1`), never the last game played. Phex: "i want the one
  to launch the dice game and the other to launch a tower preset". A page
  opened with `?game=` takes its name from the card with that exact file.
  A card with `icon` (Tower) shows that app's icon on its picture, bottom
  left, as on the phone's home screen (Phex: "can we use that for the
  pages?"; placement a choice made while building).
- **News**: newest first, the first `NEWS_SHOWN` shown, the rest behind
  "Older news". Add a line to `home.js` when shipping something visible.
- **Visuals**: cards with a square thumb from `thumbs/`.
- **Tests**: the intro, Run all and its summary stay in sight; the rows are
  folded under "Show the N test pages" (a `<details>`). Whoever opened it
  gets it open next time (`pointella-tests-open` in localStorage), and Run
  all opens it to follow the running page. Each page has one row, in its
  group (Games first: the mini-games, dice and Last Man Standing); the
  newest three carry a "new" tag. A row's about shows two lines; a tap on it
  shows the rest. Notes for people adding pages (where entries go) stay in
  `tests.js` and `CLAUDE.md`, not on the page.

## Run and its states

Run checks a page in a hidden frame. While it runs, its button reads
"Running…" and waits, and the row is lit in the face's blue with a
"running" pill. Then the row shows a pill in a word, with its mood colour:
**passed** (mint), **failing** (red) or **to look at** (no pass/fail line),
the page's last summary line and the time it ran. The result is an
`aria-live` region, and every Run button is named "Run <page>"; ✕, ↗ and ›
have names too. Run all runs every page in turn and ends with a report.

Checked by `tests/test-start.html` (and `test-lists`, `test-brand`,
`test-runner` for the lists, the look and the judging).

## From the design review (2026-12-17)

A review made from the page's text only listed five points. Applied: the
tagline, the authors' note moved off the page, names and states for Run and
the symbols. Left out because they were wrong (the review saw no pictures
and no script output): News is filled from `home.js`, and the Visuals
cards already have thumbnails.

A second review (2026-12-17, looked at in a browser) led to: the folded
test list, one row per page, the Games group, the game cards with their
apps, and News up to date. Kept on purpose: the build line under the name
(Phex asked for it in PR 58) and Sing along's `tests/` address (moving the
file touches the app's include list).
