# Pointella for iPad: one app, the games as packs

Phex, 2027-01-01: "can we do the same modular pavkaging and extending system as we started on android? having a core app and make the rest
simply signed extensions. bypassing a 3 limit of alt-store that way?", then "yes" to a core app with Last Man Standing as its first pack.

AltStore with a free Apple ID allows three apps, and each stops after seven days unless it is renewed. So the iPad gets one app, `ios/`,
which Apple's system signs and renews. The games are packs inside it: as many as we like, and a new or changed one needs no install.

## What is where

| Part | What it is | How it gets there |
| --- | --- | --- |
| The core app | Swift, no library of others: the page with all games, the pack manager, the game on the whole screen | `pointella-ipad.ipa` in the release `ipad`, installed with AltStore |
| The list of games | `ios/packs.json`, signed | in the app, and a newer one from the release `ipad` |
| A pack | the signed set of pages and scripts that the game's Android app publishes ([resources.md](resources.md), "Pages and scripts") | the game's own release (`lms`) |
| Big files | models and music under their hash | the releases `res`, `res-2` ..., each once, when first needed |

So there is **one pack for both**: a release of Last Man Standing (main to live) brings its Android app and the iPad the same new pages.
Nothing is built twice. *Choice made while building.*

## How a pack is taken

`ios/Pointella/PackSet.swift` and `PackStore.swift`, the same rules as `WebSet.java`:

1. **Signed.** The list's signature is checked with our key before the list is read. Anything else is refused. The key is the Android apps' one
   ([resources.md](resources.md), "The key"); `tests/check-lists.mjs` compares the two.
2. **All or nothing.** The bundle is unpacked beside the pack in use, and every file is checked by its hash. Only then the pack changes.
3. **A way back.** A new build whose page does not say `window.__started` in 40 seconds, or in three starts, gives way to the one before and is
   not offered again. Once it has started it is trusted.

- **Files over 1 MB** are in the Android app, not in its set. The iPad gets them with the pack: three.js from its public address, the rest from the
  repo's `live` branch. Their hashes are in the signed list, so it does not matter who hands them out.
- **Each pack has its own address**, `pointella://lms/...`, so its saved games and settings are its own. Remove takes the files; the saved game stays.
- A pack holds only what a web page can hold. What needs code of the iPad's own belongs into the core app.

## In the app

- The page (`games/ipad.html`): a card a game with Get, Play, Update, Remove, and a word when a newer core app is out.
- **Back to all games**: swipe in from the left edge, then tap All games. An iPad has no back key. *Choice made while building.*
- The games ask for `window.Android`, the bridge's name on phones. Here it has `openOutside` (a page of the web over the game, for the Google
  sign-in too), `share`, `close` and `signInLink`. Photos come through the page's own field. Chat is translated by the server only.
- The app also runs on an iPhone. Nobody asked for that; it costs nothing.

**Online** the game's server lets pages in by where they come from. `pointella://lms` is on its list (`server/lms/main.js`) since 2027-01-01, so
the iPad plays online from the first release after that day. Before it, only offline.

## Onto the iPad

AltStore's own guide: <https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows> (and its page for a Mac). In short:

1. On a Windows PC or a Mac, install AltServer **1.8.8 or newer**. Apple changed its sign-in on 2026-12-25, and older ones fail with error -20970.
2. Connect the iPad by cable, trust the computer, and let AltServer install AltStore (2.3.5 or newer) on it. It asks for an Apple ID; a second one made only for
   this keeps the main one out of it.
3. On the iPad: Settings, General, VPN & Device Management: trust that Apple ID. Then Settings, Privacy & Security: turn on Developer Mode.
4. In Safari on the iPad, download `pointella-ipad.ipa` from the release `ipad`.
5. AltStore, My Apps, the + at the top, pick the file.
6. Once a week AltStore renews it while AltServer runs on the same Wi-Fi. After seven days without that the app does not open until it is renewed; the games in it stay.

The file is not signed by us: AltStore signs it with the Apple ID of whoever installs it. No name is in it.

On Linux there is only an unofficial AltServer. It gets the Apple ID's password, and we have not checked it.

## Adding a game

A line in `ios/packs.json`: `id` (its address, never changed later), `app` and `release` (its web set's name and release, as in
`android/tools/game-apps.mjs`), `page`, `branch` (where its files over 1 MB lie), `art`. With `core` it asks for a build of this app. Merged
to `main` it reaches every iPad, with no new app. Try it in the simulator first: a page may ask for something only Android's bridge has.

## Building

`.github/workflows/ios.yml` runs on one of GitHub's Macs: an Intel one with iPadOS 26, because jobs for the newer ones (`xcode-27`, iPadOS 27) were thrown away in the queue
on 2027-01-01. Started by hand it can ask for another (`mac`). It runs the tests, then the app gets and starts the released Last Man Standing in a 13-inch iPad
Pro simulator. `main` publishes the release `ipad`, a branch a preview `preview-ipad-<branch>` with pictures of the simulator. There is no Mac here, so
`ios/Pointella.xcodeproj` is written by hand: a new Swift file in the folder is found by itself.

## The App Store and TestFlight

Not now: both need Apple's paid developer account, which shows its holder's name. Apple's rules for games loaded inside an app are to be read first.

## Tests

- `ios/PointellaTests` (in the simulator): signature, broken packs, big files once, the way back, byte ranges, a pack running in a real web view (modules,
  worker, storage, WebGL2), the name the server sees. `ios/tools/test-packs.mjs` makes its packs with the tools that make the real ones.
- `tests/test-ipad.html`: the page, with touches. `tests/check-lists.mjs`: both sides agree on key, releases and names. `server/test/lms.test.js`: the server lets it in.
- Only a real iPad shows installing, renewing, speed, sound and the edge swipe: [gaps.md](gaps.md) says what was tried.
