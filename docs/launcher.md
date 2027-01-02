# Pointella Launcher: all our games in one Android app

Phex, 2027-01-02, about the iPad's start screen: "can we have the same for android too. pointella launcher?"

One app, `android/launcher` (`com.phex.pointella.launcher`, release `launcher`, `pointella-launcher.apk`), with every game, film and tool.
Each is downloaded when somebody wants it, and a new one appears without a new app.

## What it shares with the iPad

Nothing is made twice ([ipad-app.md](ipad-app.md) tells how each works and how to add a game):

- **The start screen**: `games/ipad.html`, "Stage". On Android it asks through `window.Core` (the top of the page says what).
- **The list**: `ios/packs.json`.
- **The packs**: the signed sets that our single apps publish ([resources.md](resources.md), "Pages and scripts"), checked with the same key and hashes.
  `PackStore.java` keeps them by the iPad's rules: all or nothing, and a build that does not start gives way to the one before.

## What is Android's own

- **A game's screen** (`PackActivity`) is the one of the single apps (`ToolActivity` in `android/shell`): Save, Copy, Paste, sideways films. Back leads to the start screen.
- **Each pack has its own address**, `<id>.appassets.androidplatform.net`, so its saves are its own. Last Man Standing has the address of its own app,
  because its server lets in only that one. So it plays online at once. *Choice made while building.*
- **The single apps stay.** Android keeps each app's data apart: dice sets and saves of a single app are not in the launcher. In Last Man Standing
  the Google sign-in brings the player over. *Choice made while building.*
- **Big files** come from Pointella Assets when it is installed ([assets-app.md](assets-app.md)).
- **The floating head** is not in it: it needs permissions of its own and stays in the Pointella app.
- **Films on a branch** play only in the films' own app.

## Updates

- **The start screen and the list** are the launcher's own signed set (`web-launcher`). A newer one is taken when nobody looks and nothing downloads.
- **A pack**: the page shows that an update is out, one tap gets it.
- **The app itself**, only when its Android part changed: the row "A newer Pointella app is out", Update, and Android asks ([app-updates.md](app-updates.md)).

## Tests

- `tests/test-ipad.html`, section "on Android": the page with a made-up `window.Core`, and its layout at phone sizes.
- `PackStoreTest` (plain Java): signature, hashes, all or nothing, the way back, removing.
- `android/tools/launcher-phone.mjs`: GitHub starts the app in an emulated phone when a branch touches it (job `phone` in `android-overlay.yml`). It gets five packs from their
  real releases, starts each, goes back with the phone's key, and plays one without internet. Brawl is not among them: without a graphics card its fighters took the emulated phone down. Its pictures are in the run's artifact `launcher-phone`.
