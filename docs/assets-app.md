# Pointella Assets: one store for all our apps

Phex, 2026-12-26: "do the apps share the same doenload store?", then "cant we have simply an asset app?" Android gives every app a private
folder, so the same model was downloaded and kept once per app. Pointella Assets keeps each big file once, and our other apps read it from there.

| Apps on the phone (2026-12-26) | Each on its own | With Pointella Assets |
| --- | --- | --- |
| Brawl, Racer, Relic Dealer | 230 MB | 167 MB |
| those, Battle and Last Man Standing | 439 MB | 242 MB |

**It is optional.** Without it every app downloads and keeps its own files, as before ([resources.md](resources.md)), so somebody who wants
one game installs one app. *Choice made while building.*

## How it works

- **The app**: `android/store`, id `com.phex.pointella.assets`, release `assets`, `pointella-assets.apk`. It updates like the others
  ([app-updates.md](app-updates.md)).
- **An app needs a big file** (`ResFiles.get`): its own copy if it has one, else Pointella Assets, which downloads it first when it does not have it
  (`AssetsProvider`, `ResStore`), else its own download. So the first game brings a file, and the next one finds it.
- **Moving in**: when an app opens (`ResFiles.share`) it says which files it needs and hands over the ones it still has. A file leaves the app
  only once it is in the store. Nothing is downloaded again.
- **Gone again**: Pointella Assets removed, stopped or not allowed to start: the app goes on by itself and downloads what it needs. It has to be
  online for that once.
- **What goes**: an app that is no longer on the phone is forgotten. A file no app needs is deleted a week after it was last read, or
  at once with Remove on the page. *The week is a choice made while building.*
- **The page** (`games/assets.html`): what is kept, how much of it each app uses, what that saves, what no app needs.

## Safety

- It answers only apps signed with our key, and our apps ask only an app signed with it. Both sides check the signature themselves; an
  Android permission would depend on which app was installed first. That key is public ([resources.md](resources.md), "The key"), so this is a
  fence, not a lock. What counts is the next point.
- Every file is named by its SHA-256. The store checks what it downloads or takes over, and each app checks what it gets once more, once
  while it runs. Wrong bytes are never used: the app then downloads its own.
- It downloads only from our release `res` and the ones that follow it when it is full ([resources.md](resources.md)).
- The apps hold it by Android's "unstable" kind of connection (`SharedRes`): with the usual kind a game would be closed when Pointella Assets updates.

## A new app

One built on `android/shell` uses it by itself, when its big files are in `res-bundles.mjs`.

## Tests

- `ResFilesTest` (JVM): the app's side: read from the store, hand over, no room there, gone in the middle, wrong bytes.
- `ResStoreTest` (JVM): the store's side: one download for all, wrong bytes, what stays and what goes.
- `tests/test-assets-app.html`: the page. `tests/check-lists.mjs`: both sides use the same names.
- Only a phone shows two real apps talking to each other: `tests/phone-checks.js`, "One store for all apps".
