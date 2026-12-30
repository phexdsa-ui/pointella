# App updates: check, bubble, restart

The standard every Pointella APK follows (Pointella, Pointella Dice,
Pointella Tower, Last Man Standing, Pointella Battle, the mini-games' apps, and any new one).

Phex 2026-12-16: "pointella main app supports auto restart after update.
that shall be like update check standard for all APKs."

## What every APK does

1. **Check**: quietly looks for a newer build of its own GitHub release
   (`ReleaseCheck`, "versionCode N" in the release notes). No network, no word.
2. **Bubble**: a newer build shows the update speech bubble
   (`src/app/update-notice.js`, `ui/update-bubble.css`); in the standalone
   apps through `games/dice-update.js`.
3. **Update in the app**: a tap downloads the APK into Android's installer
   (`SelfUpdate.install`), each step goes to the bubble's dots and the face's
   scan (`src/app/update-scan.js`). Android asks once to allow installing.
   When only pages and scripts changed, the app downloads just those and starts
   on them, with no install ([resources.md](resources.md), "Pages and scripts").
4. **Restart**: after the install the app opens again by itself.

An update brings the APK only. The big files (3D models, music, the voice
filter) are not in it and stay on the phone when they did not change
([resources.md](resources.md)).

## How the restart works

- Just before Android takes the APK, the app sets a flag
  (Pointella: `Prefs.restartAfterUpdate`; the others:
  `SelfUpdate.restartAfterUpdate`, prefs file `self-update`). A failed or
  cancelled install clears it (`Done`).
- After the install Android sends `MY_PACKAGE_REPLACED` to the new build.
  With the flag set, the app opens its launcher screen again
  (Pointella: `Updater$Restarter`, which brings back the floater;
  the others: `SelfUpdate$Restarter`). An update made another way
  (a browser download, adb) leaves the app closed.
- `SelfUpdate$Restarter` is in the shell's manifest, so every app built on
  `android/shell` gets it without a line of its own.
- Android 10 and newer let an app open a screen from the background only in
  some cases. Pointella may (it draws over other apps). The standalone apps
  usually may not, so they also post a note "<app> is updated to build N.
  Tap to open it." which opens the app; the app takes the note away when it
  opens. On Android 13+ the first update tap asks to allow notes for this
  (asked once; the update goes on either way). *Choice made while building:
  a note rather than asking the standalone apps to draw over other apps.*

## A new APK

Build it on the shell (`implementation(project(":shell"))`) and update with
`SelfUpdate.run` (as `DiceActivity` does). `RestartAfterUpdateTest` (JVM)
fails when an app in `android/settings.gradle.kts` has no restart.

## Tests

- `SelfUpdateTest`: when the app comes back, the note's words.
- `RestartAfterUpdateTest`: every app module restarts after its update.
- `UpdaterTest`, `tests/test-update.html`, `tests/test-dice-update.html`:
  the check and the bubble.

## When an app stops

Phex 2026-12-30, on View in Last Man Standing: "it froze and i got a button to close it after some time". Nothing told us why, so:

- `LastStop` (shell) reads Android's own record of why the app stopped (Android 11 and newer): a freeze with what each thread was at, a crash,
  a kill while it was in front. Closed by hand, updated or put away in the background is not told.
- The page tells the app what it is at (`Android.doing`, now the steps of View in `games/lms/fight-page.js`); Android keeps that with the record.
- Last Man Standing offers it at the next start (`games/lms/last-stop.js`): Share opens the share sheet, Not now puts it away. Once for each
  stop, and nothing is sent by itself (choice).
- The page's own process may end while the app goes on: the app opens its page again (before, Android closed the whole app). Twice within
  30 s: it closes.

Tests: `LastStopTest` (which stops, what of the trace), `tests/test-lms-last-stop.html` (the panel, the steps). The record itself only a phone has.

## The app that moved

The Pointella app is built in [pointella-floater](https://github.com/phexdsa-ui/pointella-floater) since 2026-12-28 (Phex: "yes head out", and
"works" after trying it on the phone). An installed one still asks this repo's release `app`, so that release holds the app from there, with its
number (15000 and up; the last from here was 114xx). It installs as a normal update and asks its own repo from then on.
`android/tools/moved-app.sh` does it once. Don't delete that release, or `packs` and `res`: apps not updated yet ask for them.
