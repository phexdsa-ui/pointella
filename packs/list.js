// The packs in this repo: add-ons Pointella downloads on their own
// (Settings › Packs in the floater), one folder each, packs/<id>/ with a
// pack.json. The workflow zips every folder listed here into the "packs"
// release with a catalog (packs.json); a browser loads them straight from
// here, as if every pack were installed. Data only.
//
// pack.json:
//   id       the folder's name, also the game's name (overlay.html ?game=<id>)
//   title, icon, about   what the Packs and Games rings show
//   version  a whole number; the app offers an update when the zip changes
//   bridge   the floater's bridge level it needs (src/app/packs.js BRIDGE);
//            an older app shows the pack but won't install it
//   kind     "game": a mini-game module the floater starts like its own
//   entry    the file to import, export: the create function in it
//   board    its leaderboard name (games/kit.js), needs: what it uses
// A pack's files import the app's own with paths from packs/<id>/
// ('../../games/kit.js'): installed packs are served at the same place.

export const PACK_IDS = ['herd'];
