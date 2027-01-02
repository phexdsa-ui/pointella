# Big files: downloaded once

3D models, music, songs, the voice filter and the face tracking are not in the
APKs. An app downloads a file when it is first needed, keeps it, and after an
update downloads only what changed.

Phex 2026-12-22: "shall we create a resource bundle which gets only downloaded
once and extended if the hash doesnt match?" The Pointella app had grown to
359 MB, and every update downloaded all of it again.

## What is where

| App | In the APK | Downloaded once, when first needed |
| --- | --- | --- |
| Last Man Standing | the whole game, the opening's voices | the opening's characters and ships, the ships on the map (dots until then), the ships of the other fleets a player can pick, one at a time when drawn, the music, the voices of the crew's [stories](lms/crew.md) (bundle `stories`, 4 MB, with the first line said); Gate Racer's ships (bundle `racers`), when it is opened at its [fair](lms/fairs.md); the commander's characters and gear, one at a time, when looked at |
| Pointella Battle (the battle simulator) | its pages, the game's rules and the 3D view | the ships of all twelve factions (27 MB), all at the first start |
| Pointella Brawl, Pointella Racer, Relic Dealer ([game-apps.md](game-apps.md)) | their page and scripts, small pictures, Relic Dealer's voices | everything else, at the first start: 110, 79 and 58 MB |
| The eight tools ([game-apps.md](game-apps.md#the-tools)) | their page and scripts, small pictures, the voices they play | what they show, most of it one character or ship at a time |
| Dice, Tower | everything (1.4 MB) | nothing |

- So the floater, the dice and a match work offline right after installing.
  Offline before its first download, the opening shows its characters in dots
  and its 2D ships, a match has no music, and Listen uses its light filter.
- Voices stay in the APK: the opening's ten are about 10 KB each, and a line
  should not wait. Not those of the crew's stories: with them the app passed its 30 MB. One that is not there within 4 seconds is
  only read. *Choices made while building.*
- The Pointella app leaves out the characters, their voices and the game's
  music: none of its pages uses them.

## How it works

- **The list.** The build (`android/tools/split-res.mjs`) takes the files named
  in `android/tools/res-bundles.mjs` out of the app's web folder and writes
  `res-list.json` into the APK: for each path its SHA-256, size and bundle.
- **The store.** The workflow puts each file into the GitHub release `res`,
  named by its hash (`android/tools/upload-res.sh`; `res` is full since 2026-12-29, new files go into `res-2`, below), before the APK goes out,
  and stops if one is missing. The same content has the same name in every
  build, so nothing is uploaded or downloaded twice.
- **The app.** `WebAssets.open` looks in the APK, then in the list
  (`ResFiles.java`). A page or `VoiceModel` just reads its file and need not
  know. The first read downloads it into `files/res/<hash>`; the rest of its
  bundle follows in the background (`each: true`: only the file asked for).
- **Pointella Assets** ([assets-app.md](assets-app.md)): with that app on the phone the files are kept there, once for all our apps; without it everything
  here is as described.
- **After an update** the app opens with the new list: files it does not name
  are deleted; on Wi-Fi the changed files of bundles in use come at once,
  otherwise when they are needed. *Choice made while building.*
- **What the person sees.** The opening has its loading bar. The voice filter
  and the face tracking say "Getting the voice filter, 26 MB, only this once",
  or that it needs the internet once. Meanwhile Listen uses the light filter.
- **Safety.** The list is inside the APK, so the release can only give the
  bytes that build was made with. Anything else is refused and not kept.

## The site

GitHub Pages gives every file a new date with each build, so browsers fetched
every model again. The Pages workflow writes `res.json` (`tests/res-list.mjs`:
all models and music with their hashes, for the site and for `/lms/`), and
`src/res/keep.js` keeps a file under its hash in the browser's own store. Load
a new kind of big file with `keepFetch(url)` instead of `fetch(url)`. In the
apps, on a local copy and when anything is missing it is `steadyFetch` alone (below).

### The assets site

Phex (2026-12-28): "wouldnt pointella-files fit to pointella-assets". Most models and all music are not in the site itself but on the site
of the repo [pointella-assets](https://github.com/phexdsa-ui/pointella-assets), each once under its hash. The site and the released game in
`/lms/` had the same 284 MB twice before. Both sites have the same address up to the folder, so the browser needs no permission.

- That repo's workflow reads the files from `main` and `live` here, every hour, and publishes them. Nothing to do for a new model.
- The Pages workflow here asks for its list (`tests/off-site.mjs`), leaves out what is there and names it in `res.json` (`assets`).
  A model it does not have yet stays in the site until a later build.
- `keepFetch` gets such a file from there; when that fails, from the repo's main branch.
- **So a big file is loaded with `keepFetch` only**: its own address on the published site answers 404.
- A release older than this keeps its own files in `/lms/`. *Choices made while building.*

### A connection that drops

Phex, on 5G (2026-12-24, Bärchen's small picture in Brawl): "it did load now. but means the loading is flawed". Nothing asked twice for a
file, so one dropped connection left a hole. Now (the waits and the number of tries are choices):

- **Files a page fetches** (models, ships, moves, textures): `src/res/steady.js`. A failed, cut off or refused (5xx) one is asked for again after
  1 and 4 seconds. Use `steadyFetch(url)`, or `steady(() => ...)` for a picture; `keepFetch` has it built in.
- **Pictures in the page** (`<img>`): `test-errors.js` asks again the same way, and reports one only when that fails too.
- **The page's own script**: a browser never asks for a dropped module twice, so the page loads once more by itself, when the site answers, at
  most once in half a minute.
- **A file the site does not have** (404) is reported at once, as before. Voices are not asked for again: the words wait at most 4 seconds.

### Left in the repo

GitHub allows a site 1 GB. With the released game's copy in `/lms/` ours was at 1,001 MB on 2026-12-23, with four more ship fleets of 60 to
90 MB on their way. So the Pages workflow takes some models out of what it publishes (`tests/off-site.mjs`, 704 MB after it), and pages on the
site load them from the repo's main branch (`REPO` in `src/res/keep.js`), kept in the browser under their hash like the rest:

- the light copies of the ships `offSite()` in `src/ships/ships.js` names: Thorn, Dusk, Orb, Aexes and by itself every fleet added later. The older
  fleets (Gravity, Terran, alien, dice, Rim) stay on the site: the game's opening flies some of them;
- `src/ships/game-high/`: the finer ships of the 3D fight, for its Details slider ([lms/battles.md](lms/battles.md#the-battle-simulator)); the apps get
  each from the release `res` when it is first asked for (the bundle `fine-ships`);
- the big models of the monsters and the buildings (`src/beasts/models/`, `src/builds/models/`), since 2026-12-28, when the site had grown to
  1,069 MB: only their own pages show those; the map's light ones stay;
- everything in `models-full/`: full-quality models ([ships.md](ships.md), "Light copies and full models").

The released game in `/lms/` loads the light ships of its map (`src/*/game/`) and four big models, the ships of its opening. The other
models of ships, buildings and monsters and the finer ships are left out of that copy; it asks the repo for the finer ones like the site does.

A new fleet has nothing to do for it. The files lie in the repo as before, so tests, a local copy and the apps read them from disk. The
workflow prints the site's size and warns from 900 MB. *Choices made while building.*

## Adding files

- A new model or track for an app: add it to that app's `copyWeb` list. When it
  fits a pattern in `res-bundles.mjs` it is downloaded once; otherwise add one.
  `tests/check-lists.mjs` fails when a Last Man Standing model or track stays
  in the APK.
- Never delete files from the release `res` or the ones after it by hand: an app that was not
  updated yet still asks for its own.
- GitHub allows 1000 files in a release, and `res` reached that on 2026-12-29. From 980 the upload goes on in `res-2`, then `res-3` and
  `res-4`, each made when it is needed; the app asks them in the same order and goes on only when one says "not there"
  (`TAGS` in `ResFiles.java`, `tags` in `upload-res.sh`: `tests/tools-test.mjs` checks that they match). An app from before this change
  knows only `res`; new pages do not reach it, because they fit only their own Android part ("Pages and scripts"). An older
  Pointella Assets cannot get a file from `res-2` either: the game then downloads it itself.

## Pages and scripts

Phex 2026-12-22: "should the starting page itself become a bundle downloader for
rhe scripts and pages?", then "good. follow up plan" and "just continue". An
update that changed only pages and scripts is one download of 1 to 2 MB with no
install; a change to the Android part still needs the new APK. Same bubble, same
tap: the app takes the set when it fits, else the APK.

**What a build makes** (`android/tools/web-set.mjs`, for Pointella, Last Man
Standing and Pointella Battle; the dice apps are 1.4 MB and stay as they are, *choice made while
building*). Beside the APK in the same release:

| File | What it is |
| --- | --- |
| `web-<app>.json` | the list: build, `native`, the bundle's hash, every file with its hash and size |
| `web-<app>.json.sig` | the list's signature |
| `web-<app>.bin` | the files one after another, gzipped |

- `native` is a hash of the app's Java, manifest and build files. A set fits
  only an APK with the same one.
- Files over 1 MB are not in the bundle (`stay`). The APK must have the same
  bytes, else it is the APK's turn.
- The set has its own `res-list.json`, so a changed model still comes from `res`.

**The three rules** (`WebSet.java`):

1. **All or nothing.** The set is unpacked beside the one in use and every file
   checked. Only then `state.json` names it, and all open pages load again. A
   file the set does not list is "not found", even when the APK has one, so old
   and new never mix.
2. **A way back.** The APK keeps its own pages. The start page's last line is
   `window.__started = true`. If a new set has not said so after 40 seconds on
   screen, or in three starts, it is dropped, the app says so and is back on its
   own pages. That build is not offered again; the next one is. Once a set has
   started it is trusted. *Times and counts chosen while building.*
3. **Signed.** The list's signature is checked with the public key in
   `WebSet.java` before the list is read. An older build is never taken
   (but for a branch somebody asked to try: that only has to be newer than the APK).

An APK that is as new as the set, or has another Android part, wins over it.

**A preview APK** takes the updates of its own branch's preview release first, as
long as that has something newer than the phone; else the regular ones. So a
second push to a branch can be tried on the phone as a set, also when main has
built since (on 2026-12-22 main's whole app replaced a preview that way).

**A branch in the regular app**: the films' app can take a branch's set without a preview APK, and go back ([films.md](films.md#a-film-from-a-branch)).

**Trying it on a phone**: run the Android APK workflow by hand on the branch with
`try_update`. Its APK is numbered 20 builds ahead of main's, so it installs
whatever main builds meanwhile, and the same release already holds its set, one
build newer. So one install and one tap show the whole way. The phone takes
regular builds again once main has passed that number.

The iPad app takes the same sets as its packs ([ipad-app.md](ipad-app.md)).

## The key

`WEB_SIGN_KEY` (GitHub › Settings › Secrets and variables › Actions) is an EC
P-256 private key in PEM form. `android/tools/sign-sets.mjs` signs the sets and
the packs' catalog (`packs.json.sig`) with it; `KEY` in `WebSet.java` is its
public half. The private key is nowhere else: not in the repo, not in a chat.

- **No secret**: the build warns, publishes no sets and leaves the packs'
  release alone. The apps then update by APK.
- **A new key**: `openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8
  -topk8 -nocrypt` makes one, `openssl pkey -pubout -outform DER | base64 -w0`
  prints the public half for `KEY`. Apps with the old key refuse the new sets and
  take the next APK, which brings the new key.

The APKs themselves are signed with the public debug key, as before: the
signature here guards what is downloaded as code without Android's installer.

## Tests

- `ResFilesTest` (JVM): one download, only changed files after an update, wrong
  bytes refused, offline and back, byte ranges, cleaning up.
- `tests/test-keep.html`: the site's side.
- `tests/check-lists.mjs`: the split, and that no model stays in the APK.
- `WebSetTest` (JVM): signature, fit, broken and cut-off sets, the way back.
- `tests/check-lists.mjs` also: the set's build step, signing, and that the start
  pages end with `window.__started`. `tests/test-web-set.html`: that they get there.
