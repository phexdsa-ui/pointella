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
| Pointella | all pages and scripts, the faces, the singer's first song | the voice filter (Listen, 26 MB), the face tracking (Me, 19 MB), the two library songs (one at a time) |
| Last Man Standing | the whole game, the opening's voices | the opening's characters and ships, the music |
| Dice, Tower | everything (1.4 MB) | nothing |

- So the floater, the dice and a match work offline right after installing.
  Offline before its first download, the opening shows its characters in dots
  and its 2D ships, a match has no music, and Listen uses its light filter.
- Voices stay in the APK: the opening's ten are about 10 KB each, and a line
  should not wait. *Choice made while building.*
- The Pointella app leaves out the characters, their voices and the game's
  music: none of its pages uses them.

## How it works

- **The list.** The build (`android/tools/split-res.mjs`) takes the files named
  in `android/tools/res-bundles.mjs` out of the app's web folder and writes
  `res-list.json` into the APK: for each path its SHA-256, size and bundle.
- **The store.** The workflow puts each file into the GitHub release `res`,
  named by its hash (`android/tools/upload-res.sh`), before the APK goes out,
  and stops if one is missing. The same content has the same name in every
  build, so nothing is uploaded or downloaded twice.
- **The app.** `WebAssets.open` looks in the APK, then in the list
  (`ResFiles.java`). A page or `VoiceModel` just reads its file and need not
  know. The first read downloads it into `files/res/<hash>`; the rest of its
  bundle follows in the background (`each: true`: only the file asked for).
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
apps, on a local copy and when anything is missing it is a plain fetch.

## Adding files

- A new model or track for an app: add it to that app's `copyWeb` list. When it
  fits a pattern in `res-bundles.mjs` it is downloaded once; otherwise add one.
  `tests/check-lists.mjs` fails when a Last Man Standing model or track stays
  in the APK.
- Never delete files from the release `res` by hand: an app that was not
  updated yet still asks for its own. GitHub allows 1000 files in a release;
  the upload warns from 900.

## Next: pages and scripts (follow-up, not built)

Phex 2026-12-22: "should the starting page itself become a bundle downloader for
rhe scripts and pages?", then "good. follow up plan". It starts once the big
files have worked on Phex's phone. Most app updates would then be small
downloads with no install; only changes to the Android part need a new APK.

Rules for it:

1. **All or nothing.** A new set of pages and scripts is used only when every
   file has arrived and matches its hash; then the whole set is switched at
   once. Half old, half new scripts would break the game.
2. **A way back.** The built-in pages stay in the APK. If a downloaded set does
   not start, the app returns to them.
3. **Signed.** Scripts run as code, and their list would come from the web, not
   from the APK. The app checks a signature on that list before it reads it.
   The packs' catalog needs the same.

What is ready for it: files are kept by hash, so a set is only another list
over the same store. The list has a version (`v`) and each file its bundle.
`split-res.mjs` refuses scripts and pages until these rules are built.

## Tests

- `ResFilesTest` (JVM): one download, only changed files after an update, wrong
  bytes refused, offline and back, byte ranges, cleaning up.
- `tests/test-keep.html`: the site's side.
- `tests/check-lists.mjs`: the split, and that no model stays in the APK.
