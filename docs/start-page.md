# The start page

`index.html` is what a visitor sees first at the Pages site. It is data
driven: `home.js` holds the featured cards and News, `tests.js` the test
pages and the Visuals cards (entries with a `card`). Looks follow
[brand.md](brand.md).

## From top to bottom

- **Menu**: Pointella with the build line under it, then Start, News,
  Visuals, Tests. Hidden while a page is open fullscreen inside the start
  page; the slim tab on the left edge (›) brings it back, ✕ closes the page,
  ↗ opens it on its own.
- **One line on what Pointella is** (`#tagline`), above the featured cards:
  "Pointella is a face made of dots. It follows your face, sings along with
  music and floats over the other apps on your Android phone." (choice made
  while building, from a design review Phex passed on; Phex can reword it.)
- **Featured**: the demo video, the APK, Mini games, Dice games, Sing along.
- **News**: newest first, the first `NEWS_SHOWN` shown, the rest behind
  "Older news". Add a line to `home.js` when shipping something visible.
- **Visuals**: cards with a square thumb from `thumbs/`.
- **Tests**: one row per page, grouped, the newest three on top. The intro
  says what the page is for and what Run does. Notes for people adding pages
  (where entries go) stay in `tests.js` and `CLAUDE.md`, not on the page.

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
