# Pointella

The games, characters, ships and designers round a face drawn as dots (WebGL2, plain ES modules, no build step), and
their Android apps (android/) and iPad app (ios/), which show the same pages in WebViews. The floating head (overlay.html), the singer, their
mini-games and the Pointella app live in phexdsa-ui/pointella-floater; copies shared with it: [docs/gaps.md](docs/gaps.md).

## Skills and tools: look here first

Before a job, load its skill (`.claude/skills/<name>/SKILL.md`: the Skill tool, or read the file) and use the tool that is there instead of
writing one. How to call a tool stands at its top. Here in full, because after a compaction this file is all that is read again.
`node tests/check-lists.mjs` fails for a skill or script that is missing here: a new one gets its line, a one-off script stays out of the repo.

| Skill | For |
| --- | --- |
| `new-character` | a new character, or a wrong eye, lid, mouth or mood |
| `sogni-model` | a ship, building or gear piece from a picture |
| `scene-directing` | a scene, intro or trailer |
| `pointella-release` | main to live, notes, GitHub, Discord |
| `youtube-upload` | a video on Phex's channel |

The repo's text of a skill is the one that counts; it changes by pull request. The one in Phex's account only points here.

- **Every clone, once**: `node tools/names.mjs setup` ([docs/names.md](docs/names.md)).
- **Checks**: `tests/check-lists.mjs`, `run-all.mjs` (test pages), `affected.mjs` (which pages a change touches), `shares.mjs`, `kept.mjs` (passes a commit keeps), `texts.mjs` (the game's languages),
  `names-test.mjs`, `tools-test.mjs`, `studio-start.mjs`, `pool-compare.mjs` (battle maths).
- **Look by eye**: `tests/face-shots.mjs` (faces), `hud-shots.mjs` (the game's HUD), `tools/model-kit/look.mjs` (models), `tools/film/film.mjs stills`.
- **3D models** (`tools/model-kit/`, [docs/model-kit.md](docs/model-kit.md)): `sogni.mjs` (picture, model), `sogni-clips.mjs` (video, music), `finish.mjs` (into
  the repo's form; its maths `geometry.mjs`), `game.mjs` (light for the map), `hall.mjs` (a Wing hall's pieces), `match.mjs`, `roll.mjs`, `tip.mjs`, `skin.mjs`, `relic.mjs`, `spheres.mjs` (fixes and
  looks of a fleet), `rodin-ship.mjs`, `rodin-character.mjs`, `character.mjs`, `join.mjs` (people), `eyes.mjs` (clean eyes), `lip-paint.mjs` (painted lips onto the modelled),
  `dress.mjs`, `outfit.mjs` (coat, hair, layers that swing), `join-head.mjs` (a done head on another body), `tripo-body.mjs`, `tripo-gold.mjs`, `tripo-hair.mjs`, `tone.mjs`, `slim.mjs` (a Tripo body made ready). By script in Blender: `tools/blender/` (the concert film's: `palace.py`, `room.py`; [docs/blender.md](docs/blender.md)).
- **Characters**: `tools/face-put.mjs`, `tools/character-fits.mjs` (what the Face tool and the Character designer saved), `tools/story-put.mjs` (a story written there), `src/chars/cast/bake.mjs`, `bake-small.mjs`, `bake-worn.mjs` (cloth and hair for a phone),
  `src/chars/gear/bake-piece.mjs`, `bake-paint.mjs`, `portraits.mjs`, moves `src/chars/moves/bake.mjs`, `bake-more.mjs`, `clips.py`, `tools/kimodo/to-moves.py` (moves made from words), `tools/brawl-art.mjs`, `games/bake-dice-head.mjs`.
- **Voices** (`src/chars/voices/`, [docs/voices.md](docs/voices.md)): `render.mjs` (runs `qwen.py`), `visemes.mjs` (runs `visemes.py`), `fix-mouth.mjs`.
- **Films and sound**: `tools/film/film.mjs` (our films as video, stills), `score.py` (their sound), `newyear-score.py` (the New Year film's), `concert-score.py` (the concert's, from notes), `round.py` (its music that goes round), `logo-sound.py`, `tests/logo-film.mjs`, `games/promo/record.mjs`
  (promo), `tools/battle-film/film.mjs`, `shots.mjs`, `cut.py` (fights), `media/sounds/make.py` (effects), `tools/music/loop.py`, `seam.py`, `media/music/cut.py` (music).
- **Pictures**: `tools/cards/make.sh` (all models and fleet cards: `render.mjs`, `crop.py`, `collage.mjs`, `fleet-cards.mjs`), `tools/youtube/thumbs.mjs`; YouTube `upload.py`, `test-upload.py`, `tools/junk-sheet.mjs` (the junk of Last Man Standing).
- **What a designer saved**: `tools/ship-check.mjs`, `tools/station/check.mjs`, `tools/studio/check-galaxy.mjs`, `check-system.mjs`, `check-scene.mjs`, `check-battle.mjs`, `check-character.mjs`, `check-face.mjs`, `check-film.mjs`, `put-sky.mjs` (a system's sky, to players), `tools/shots-put.mjs` (cameras), `tools/battle-many.mjs` (who wins how
  often). The studio on the PC: `tools/studio/start.mjs` (runs `terminal.py`).
- **Apps** (`android/tools/`): `check-web.mjs`, `game-apps.mjs`, `res-bundles.mjs`, `split-res.mjs`, `web-set.mjs`, `sign-sets.mjs`, `upload-res.sh`, `fetch-vendor.sh`, `moved-app.sh`, `launcher-phone.mjs` (Pointella Launcher in an emulated phone),
  icons `dice-icon.py`, `game-icons.py`, `lms-icon.py`, `sim-icon.py`.
- **iPad app** (`ios/`, [docs/ipad-app.md](docs/ipad-app.md)): `ios/tools/home.mjs` (its own page and the list of games), `test-packs.mjs` (packs for its tests).
- **Site and server**, run by GitHub: `tests/stamp-site.mjs`, `res-list.mjs`, `off-site.mjs`, `server/live-site.sh`, `vps-deploy.sh`, `vps-setup.sh`, `discord-deploy.sh`, `translate-check.mjs`.

## Tests are a must for new features

Every new feature, and every change to how a feature behaves, comes with
tests in the same pull request. No tests, no merge.

- A test page lives in `tests/` (`tests/test-<name>.html`) and gets an entry
  at the TOP of `tests.js` (newest first). Long pages set `limit` there.
- The page writes its checks to `<pre id="out">`: one line per check,
  `ok   ...` or `FAIL ...`, while running it starts with "running", and it ends
  with `N checks, all passed` (or `N checks, K FAILED`). The start page's
  Run / Run all judge it from that.
- Test what the person does, not only the functions: tap, hold and drag with
  simulated touches (`tests/test-touch.js`: `tap`, `drag`, `until`,
  `keepStorage`). Put a page back the way it was (localStorage,
  elements added) when it is done.
- Android-only parts: test the page's side with a fake `window.Android`
  that records calls (see `tests/test-dice-app.html`). Plain Java logic that
  needs no phone (parsing, maths, version checks) gets a JVM unit test.
  What only a real phone can show (overlay window, Shizuku, permissions,
  screen capture), say so in the pull request, with how it was checked.
- A bug fix gets a check that fails without the fix.
- Run the new page and the pages it touches before merging, and say in the
  pull request what ran where (headless, phone, the index's Run all).
- Headless runs: Playwright with `page.route` serving the repo from disk
  (with byte ranges for audio), and `cdn.jsdelivr.net/npm` mapped to a local
  npm install of the same versions (three@0.170.0, cannon-es@0.20.0). A
  frame under test must stay on screen: offscreen frames stop rAF (on the
  phone also for frames of the same page) and an IntersectionObserver sees
  nothing there. Pin it (`position: fixed`), not below a growing `#out`.
  `tests/run-all.mjs` does all of that for every page in `tests.js`:
  `PW_MODULES=<folder>/node_modules node tests/run-all.mjs [pages at once] [name]`
  (setup at its top; the npm install stays outside the repo).
- GitHub runs the pages a pull request touches (not those that passed with the same files), and every page each night on
  main ([docs/testing.md](docs/testing.md)): wait for its **Browser tests**
  check before merging. The whole suite before a release: run that workflow by
  hand instead of on a computer.
- Heavy jobs (the whole suite, Last Man Standing load tests and long bot runs,
  video renders, APK builds) run on Phex's PC: many CPU cores, no real GPU.
  GPU work does not go there.
  Refuse its `requestFullscreen` in the test: headless Chromium grants it
  and the frame then covers the screen, which hides a frame left off it;
  the start page's runner frame allows no fullscreen.
- Phex runs Run all on the phone in a Firefox-style browser: avoid
  WebKit-only checks. Timing checks on heavy pages (dice ring, catch flick)
  can flake under load: rerun them alone before calling them broken.
- Last Man Standing's HUD ([docs/lms/hud.md](docs/lms/hud.md)): a change to
  anything over the map runs `tests/test-lms-hud.html` (twelve sizes, five
  states: no overlaps, on screen, tap sizes). A new HUD part gets a line in
  `HUD_PARTS` in `games/lms/hud.js`. `tests/hud-shots.mjs` makes pictures of
  every state for a look by eye.
- A full screen (or nearly) view in Last Man Standing: the map under it is not drawn, the match goes on (Phex). It gets a line in
  `games/lms/covers.js` ([docs/ui-patterns.md](docs/ui-patterns.md#a-view-over-the-whole-map)); `tests/check-lists.mjs` fails without.
- Viewer pages (ships, characters, talking frame, Face tool, the designers) and the start page: controls
  never overlap (Phex: "overlaps like those are a nogo"). They use the layout in
  `ui/viewer.css` ([docs/ui-patterns.md](docs/ui-patterns.md), "A viewer page");
  a change to one runs `tests/test-viewers.html` (tools: `tests/test-viewers-tools.html`), a new one gets a line there.
- Every page has a full screen key ([docs/ui-patterns.md](docs/ui-patterns.md), "Full screen"; Phex: "a standard feature for all views"):
  a viewer page gets it by itself, others use `ui/fullscreen.js`; `tests/check-lists.mjs` fails without.
- Last Man Standing's map draws its dots on the GPU (`#mapgl`, under `#map`;
  [docs/lms/performance.md](docs/lms/performance.md)). A test that reads the
  map's pixels loads `lms.html?...&gl=0`, so they are on the 2D canvas;
  `tests/test-lms-gl.html` checks the GPU side.
- Rigged characters are one list, `src/chars/cast/rigged.js` (Phex: "make it
  an all characters test there. step by step we add more"): a new one is its
  folder `src/chars/cast/models/<id>/` (README.md with its workflow, `source/` with
  the original pictures and prompt; a new character's picture starts from
  `src/chars/cast/models/new-character-prompt.txt`: A-pose, neutral face, lips
  slightly parted, `views/`, its models, `face.js`: its face's points and moods, set in the Face tool
  `games/face.html` and never typed in blind, looked at with `tests/face-shots.mjs`) plus an entry there. The
  Resources group checks every entry with no page change: `tests/test-res-chars.html`
  (files and engine core only, checks in `tests/res-check.js`) and
  `tests/test-cast.html` (the Characters page and the talking frame, with touches; `?who=<id>` for one). A change to a character or
  to `src/chars/sample.js`, `skin.js` or `render.js` runs both. A check that goes through every character goes in there, so each is
  loaded once (Phex; [docs/testing.md](docs/testing.md#by-character)).
- Every new or changed text of Last Man Standing goes through `txt` / `txn` and comes in all its languages in the same pull request
  ([docs/lms/languages.md](docs/lms/languages.md)): `node tests/texts.mjs` says what is missing, `tests/check-lists.mjs` fails until it is there.
- The dice table's tests are five pages (`test-dice`, `-readers`, `-tower`,
  `-ring`, `-dots`); a new dice check goes in the page of its subject.

## Look

All UI (pages, games, native Android screens) follows the brand
design in [docs/brand.md](docs/brand.md): night ground, the face's blue as the
only glow of the controls, mood dots, Fredoka + Bungee, discs and pills, dots
instead of lines. Those rules are for the UI (controls, panels, menus); art,
game worlds, effects and pictures keep their own colours and light. Use the tokens and `.pt-*` classes in `ui/brand.css` (same values for
JS in `ui/brand.js`) instead of new colours. Read it before styling anything.
When Phex says "Pointella style", that is brand.md plus the pieces each
project built on it: the table "Where Pointella style lives, per project" in
brand.md says where they are. A new project's pieces get a row there.
A tool's options never stand in rows of buttons (Phex: "that button stufd is
horrible"): tools go on a ring round the thing in hand, what can be added on a
shelf of pictures, what is there on a plan. That is a workshop, `ui/workshop.js`
(docs/ui-patterns.md, "A workshop"); a new tool page starts from it. The studio (`games/studio.html`, [docs/studio.md](docs/studio.md)) is the exception:
Phex wants "clear working tools presented as toolbars" there, the same nine for every piece. A tool joins it through `window.studioTool`.
How the controls are built and how to add one (the layers, the shapes:
disc, ring round a spot, pill, panel, tab, key; `games/lms/ring.js`,
which side a button belongs to): [docs/ui-patterns.md](docs/ui-patterns.md). Build a new control
from those before inventing another way. In the game, icons come from the one
list, [docs/icons.md](docs/icons.md), by key: coloured dot icons on controls,
tabs and in text, no emoji; resources in any text show icon + colour.

## Conventions

- Only "Phex" may appear as a name in files, commits, branch names and pull
  requests: never another name or nickname, never a local home path,
  never a real person's details. A hook and GitHub check it ([docs/names.md](docs/names.md)).
- Samples, mock-ups and screenshots never name other companies' games, apps
  or brands ("this game", "the helper app").
- Pull requests: Phex's standing word is "just merge them when they are
  done". A finished pull request whose tests pass may be merged without a
  review; if the tools refuse the merge, ask Phex to say merge.
- `tests.js`, `home.js`, `docs/gaps.md` and `docs/README.md` merge by keeping
  both sides (`.gitattributes`): `git merge origin/main` on your branch, then
  `node tests/check-lists.mjs`, which names a line that ended up in twice
  (both sides changed it, or one took it out: keep the newer) and an open gap
  that landed under Solved.
- App WebViews must never navigate away from appassets: links out go through
  `WebAssets.openOutside`. (WebSockets are not navigation.)
- Big files (models, music) are not in the APKs: `android/tools/res-bundles.mjs`
  names them, the app downloads each once by its hash, the site loads them with
  `keepFetch` ([docs/resources.md](docs/resources.md)). Never delete files from
  the release `res` or the ones after it (`res-2` ...: GitHub allows 1000 files in each).
- The mini-games' and tools' apps (`android/games`, [docs/game-apps.md](docs/game-apps.md)): a page that loads a new kind of file by a name built at run
  time gets it in `android/tools/game-apps.mjs`; imports, style sheets and fonts are found by themselves.
- Every game, film and tool is in the iPad app and in Pointella Launcher (`android/launcher`, [docs/launcher.md](docs/launcher.md)) through one list, `ios/packs.json`:
  a new one gets its line there.
- All our apps share their big files through Pointella Assets when it is installed (`android/store`, [docs/assets-app.md](docs/assets-app.md)): a big file
  is read only through `WebAssets.open`, never from `files/res` by name.
- Every APK updates the same way ([docs/app-updates.md](docs/app-updates.md)):
  quiet check, update bubble, update in the app, and it opens again by itself
  after the install. A new APK builds on `android/shell` and `SelfUpdate`;
  `RestartAfterUpdateTest` fails when an app has no restart.
- A new or changed line a character says (the scene's talk, `TALK_LINES`, the opening's chat): give
  it a mood in `LINE_MOODS` (`src/chars/voices/moods.js`) and run `node src/chars/voices/render.mjs` so it
  has its voices and their mouth shapes ([docs/voices.md](docs/voices.md));
  `tests/test-voice.html` fails until it does. Every voice file needs its mouth
  shapes (Phex: "creating a shapes file is mandatory in our pipeline"):
  `render.mjs` makes them in the same run, and `tests/check-lists.mjs` (the
  GitHub check) fails on a voice file without current ones.
  Shapes fixed in the Lip tool (`games/lips.html`) go in with `node src/chars/voices/fix-mouth.mjs <file>`, never typed in.
- A new page with a 3D view starts on the engine, `createStage` in `src/engine/stage.js`
  ([docs/engine.md](docs/engine.md)), not on its own `WebGLRenderer`. `src/engine/` imports nothing from `games/` or `ui/`.
- What moves in large numbers moves on the GPU ([docs/engine.md](docs/engine.md), "What runs where"; Phex: "ensure such things are rendered in gpu"): dots, sparks,
  crowds, cloth and hair as drawn. The processor only turns bones and swings a cloth's few hundred guide points: five small steps a picture at most, no run-up while it plays live. Live, that can go to other cores (`src/chars/swing-far.js`).
  A new scene or outfit is timed by detail (`src/engine/costs.js`, `tests/test-film-speed.html`) before it goes to a phone.
- A fragment shader that measures in pixels says `precision highp float`: with `mediump` a wide glow is a flat square on a phone, and only there
  ([docs/engine.md](docs/engine.md), "A phone counts less exactly than a computer").
- Pages load `test-errors.js` as a plain script first, so errors show on a
  phone without a console.
- A page that plays in the promo (`games/promo/shots.js`) loads
  `src/promo/clock.js` right after `test-errors.js`, before its code: the
  player holds its clock until the cut ([docs/promo.md](docs/promo.md)).

## Last Man Standing: live and main

Players get the game, its server and its app from the `live` branch only
([docs/lms-render.md](docs/lms-render.md)). Merge work to `main` as usual; a
release is a pull request from `main` to `live`, merged by Phex. Never commit
to `live` directly. In `games/lms/`: randomness in the rules only from
`g.rand`, new game state goes into `g.save` / `g.load`, and a rules change
raises `RULES_VERSION` (a changed message: the second number in `sync.js`).

## File layout

- The root keeps only the entry pages (`index.html`, `404.html`: old addresses of what moved), the start page lists (`home.js`, `tests.js`),
  `test-errors.js`, `version.js` and the licence files. New JS goes in a
  folder: `src/` (face engine), `ui/` (shared controls), `games/`, `tests/`.
- What more than one page or game uses lives in `src/` or `ui/`, never inside one game: `src/` and `ui/` import nothing from
  `games/` (`tests/check-lists.mjs` names the few old ones that still do; that list only gets shorter).
- The APK build copies every `**/*.js` and `**/*.html`, so a new folder
  needs no build change. Moving a file the app uses: also update the include
  list in its app's `build.gradle.kts` and the paths trigger in
  `.github/workflows/android-overlay.yml`. A new import in `games/dice.html`
  must be added to the dice apps' include list (`android/dice/`);
  `tests/check-lists.mjs` fails otherwise.
- GitHub allows the site 1 GB: the Pages build leaves the newer ship fleets' models and `models-full/` (full-quality models) in the repo and
  pages load them from there ([docs/resources.md](docs/resources.md), "Left in the repo"). The game and the apps never load those.
- A character (`src/chars/cast/`) changes only through its `<name>.def.js`:
  bake it again with `node src/chars/cast/bake.mjs <name> --three <dir>`
  ([docs/characters.md](docs/characters.md)); never edit the baked file.
- The published site stamps every relative code URL with its build
  (`?v=<build>`, [docs/fresh-files.md](docs/fresh-files.md)): import code by a
  literal relative path (or a template ending in `.js`), never the same file
  both by such a path and by a URL built at run time.
- `tests.js` and `home.js` about strings are single-quoted: escape `'`.
  Run `node tests/check-lists.mjs` before pushing a list edit (one stray
  quote emptied the start page once).
- Code is MIT. The Pointella and former Dot Face names, icons, thumbs, face
  art and the mock-ups in `docs/mocks/` are reserved: list new identity art
  in `NOTICE.md`.

## Design docs: keep them growing

Read the doc for the part you touch before changing it. The index is
[docs/README.md](docs/README.md): brand, rings, playfield, dice table,
mini-games, Last Man Standing (rules, performance, online server), the
mock-ups, and [docs/gaps.md](docs/gaps.md), the open leftovers.

The docs are part of the work, like tests. Every pull request keeps them
true, in the same pull request:

- **A change to how something looks or behaves**: update its doc in
  `docs/`. A rule or choice Phex gives goes in with Phex's words where they
  are short; a choice made while building is marked as one, so Phex can
  confirm it.
- **A new feature, game or screen**: add a doc for it (or a section in the
  nearest one) and list it in `docs/README.md`.
- **A mock-up Phex picks from**: add it to `docs/mocks/<subject>/` as a
  scaled JPEG, list it in `docs/mocks/README.md`, and link it from the doc.
- **A rule that holds for the whole repo** (how to test, build, name, lay
  out files): add it to this file.
- **Something left open** (not tried on a phone, waiting on Phex, a flaky
  check, a known bug): add it to `docs/gaps.md`; remove the line in the
  pull request that closes it.
- **Release notes** ([docs/release-notes.md](docs/release-notes.md)) and the Solved
  part of `docs/gaps.md` are written in one go before a release (Phex's
  documentation agent); other pull requests leave them alone.
- Say in the pull request which docs changed, or why none needed to.
