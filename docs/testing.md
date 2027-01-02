# Tests: where they run

How to write a test page is in [CLAUDE.md](../CLAUDE.md) ("Tests are a must"). This is how the pages run.

## On GitHub

`.github/workflows/browser-tests.yml` runs the pages in headless Chromium:

- **A pull request** runs the pages its changed files reach. A change to the runner or its workflow runs every page.
  Each machine's download of the repo gets 5 minutes and three tries, because it sometimes hangs (so in every workflow; `check-lists.mjs` says).
- **Every night** at 01:17 UTC every page runs on `main`, so a failure nobody touched shows by morning. A red night is
  fixed or written into [gaps.md](gaps.md) before the next release.
- **By hand**: Actions, "Browser tests", Run workflow (the whole suite on any branch), for example before a release.

The pages are shared out over up to 16 machines (`tests/shares.mjs`), about eight minutes of pages each, by how long each page really takes
there (`tests/times.json`, seconds). They were shared out by their limits until 2026-12-28: one machine then worked an hour and another was
done in twelve minutes. Sixteen, because GitHub gives the account 20 jobs at once for all pull requests together. *Choices made while building.*
The check to wait for is **Browser tests**, which is green only when
every share is. The list of failed pages and their lines is on the run's summary page.

A page that fails runs once more, alone, at the end of its share. When it passes then, it counts as *flaky*: the check
stays green and the summary names it. One that is flaky often gets a line in gaps.md and a fix.

### Long pages

A page of more than about five minutes makes everybody wait for it. It runs there in parts, side by side: `parts: 3` in its `tests.js` entry, and
in the page `if (mine(1)) { ... }` round each block of checks that needs nothing from the other blocks, or `share(list)` for a list to go
through (`tests/parts.js`). Opened without `?part=1/3`, on the phone or a computer, it runs whole.

### By character

Checks that go through every character are in one page, `tests/test-cast.html`, and its parts share out the characters (Phex: "character tests
shouldnt be split by test but by character to only load it once"). It opens each page once for a character and does everything there: the
Characters page textured, then in dots; the talking frame in dots, as the plain model, textured and close up. A new check for every character
goes in there, not in a page with a loop of its own. `?who=mechanic,captain` does only those. Still with loops of their own, because they load
the model alone, with no page: `test-moves`, `test-moves-more`, `test-gear-clear`, `test-res-chars`.

The same for the tools: `test-viewers-tools` loads each tool once and opens its views by their keys (`views` in `tests/viewer-layout.js`).
Its pictures are drawn with few pixels (`px=0.3`): without a graphics card drawing them took longer than loading the page.

### Longest first

A machine runs its longest page first, and the longest pages are given out first (`shareOf`; Phex: "order is also relevant. longest first").
That is only as good as `tests/times.json`: on 2026-12-29 the green test counted 100 s and took over ten minutes, so its machine worked
nearly half an hour while others were done in ten minutes.

The times: a new page counts a third of its limit until it has one. Now and then, and after splitting a page, put them in from the job logs of
a run of every page: `node tests/shares.mjs --times <log> ...`.

### Which pages

`tests/affected.mjs` picks the pages: it follows the quoted file paths in each test page, and in the files those name.
The start page's lists and the games hub's (`games/list.js`) only link to pages, so those are not followed.
It would rather run a page too many. Try it: `echo games/dice.html | node tests/affected.mjs`; `--self-test` checks it.
A file loaded by a path put together at run time from parts it can't see is missed. So a pull request also runs the pages that loaded a changed
file in an earlier run (the notes of "Kept passes" below; `node tests/kept.mjs loads`); what both miss, the night run covers.

The machines have no graphics card, so every page gets three times its limit (`SLOW`), and they are no phone: speed, touch feel, sound and everything Android stay for a phone.

### Kept passes

On a pull request a page keeps its pass, and is not run again, while every file it loaded is still the same, byte for byte (Phex: "ok",
2026-12-30). `tests/kept.mjs` does it:

- `tests/run-all.mjs` serves the files, so it knows what a page really loaded, also what it asked for and did not find. It writes that down for
  each page; a machine uploads its notes when it ends, also when a newer commit stops it.
- The next run reads the notes of the branch's last ten runs and main's last three. Its summary page says how many pieces and minutes keep
  their pass, and lists them with the commit each passed on.
- A page that failed, or needed its second try, keeps no older pass: it runs until it passes at once. A pass is kept for 7 days at most.
- A changed runner, workflow (it names the browser's and libraries' versions) or limit in `tests.js` keeps nothing.
- What is left is spread over as many machines as all of it would have had, at least four minutes each, so the run is done sooner.

**Every page, whatever was kept:** the night run, and Actions, "Browser tests", Run workflow on any branch. **Off for all pull requests, with no
commit:** the repo's Settings, Secrets and variables, Actions, Variables, a new one `KEEP_PASSES` with the value `off`.

Before it was switched on it was only counted, in 68 runs from 2026-12-30 to 31: 2,546 of 10,386 pieces could have been kept, a fifth of the time.
Six of them failed when they ran all the same, two of these twice: the Google sign-in test was too slow on a busy machine, and the crew's talk
bubble lay on a name only now and then, a real bug. The commits under test had caused neither, but a kept pass would have hidden both until a full run.
*Choices made while building.*

## On a computer

`PW_MODULES=<folder>/node_modules node tests/run-all.mjs [pages at once] [part of a name]`; the setup and the options
(`SHOW_OUT`, `NOTES`, `KEPT`, `PAGES`, `SHARD`, `RERUN`, `SLOW`) are at the top of the file. It serves the repo on `http://localhost:<port>/`,
because audio worklets need a real server on a secure address.

## On the phone

**Run all** on the start page runs the test pages one after another.

### The phone check

`tests/phone.html` (the start page's **Phone check** key beside Run all) is for what no test page can judge: how fast,
sharp, loud and handy it is on a real phone. It opens one thing at a time, says what to try, counts its frames a second
meanwhile and asks OK, Problem (with a note) or Later. The answers stay on the phone; the report at the end is text to
copy into the chat. `?check=<id>` starts at one of them.

- The list is `tests/phone-checks.js`. Something merged that nobody has seen on a phone gets a line in
  [gaps.md](gaps.md) and, when it is worth a look, an entry there. Its `gap` is how that line starts.
- Phex said OK: take the line out of gaps.md (or the part that is settled) **and** the entry out of the list.
  `node tests/check-lists.mjs` fails on an entry whose line is gone.
- A Problem becomes a fix, with the report's numbers.
