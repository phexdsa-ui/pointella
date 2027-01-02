// The big files each app takes out of its APK and downloads once, when they are
// first needed (docs/resources.md). split-res.mjs reads this at build time.
//
//   app     the Gradle module (android/<app>)
//   id      the bundle's name
//   title   said in a note while it downloads ("Getting the voice filter, 26 MB, once");
//           empty: no note (Last Man Standing's opening has its own loading bar)
//   each    true: only the file asked for; else the first file asked for brings
//           the rest of the bundle along in the background
//   files   which files, from the app's web folder: * inside a folder, ** any folders
//
// Scripts and pages come another way (docs/resources.md, "Pages and scripts").
import { GAME_APPS, darts } from './game-apps.mjs';
import { CREW_STORIES } from '../../src/story/crew-stories.js';
import { callLines } from '../../src/story/future-calls.js';
import { voiceUrl } from '../../src/chars/voice.js';

// what the crew tell in their stories and Future says of them (docs/lms/crew.md): 4 MB in some 300 files
const told = [...Object.entries(CREW_STORIES).flatMap(([id, all]) => all.flatMap((c) => c.lines.map((l) => voiceUrl(id, l, '')))), ...callLines('future').map((l) => voiceUrl('future', l, ''))];

export const BUNDLES = {
  lms: [
    // the Hangar's commander: only what is looked at (those the opening does not have, and the gear)
    { id: 'commander', title: '', each: true, files: ['src/chars/gear/models/*.glb', 'src/chars/cast/models/*/paint.png', ...['delinda', 'polar-bear', 'green-man', 'doge'].map((id) => `src/chars/cast/models/${id}/*.glb`)] },
    // our films (docs/opening-film.md): who and what only they show, when one is watched; and the crew of your mothership's rooms, once those are opened
    { id: 'films', title: '', each: true, files: ['media/films/*.mp3', 'src/builds/models/station/*.glb', 'src/chars/cast/models/*/*-small.glb', 'src/chars/cast/models/*/coat/small.glb', ...['grimm', 'echo', 'viktor', 'rivet'].map((id) => `src/chars/cast/models/${id}/*.glb`)] },
    { id: 'capes', title: '', each: true, files: ['src/chars/cast/models/*/coat/*.glb', 'src/chars/cast/models/*/gown/*.glb'] }, // the crew's coats and capes: small in your mothership's rooms, whole where one of them stands close by
    { id: 'characters', title: '', files: ['src/chars/cast/models/*/*.glb'] },
    { id: 'racers', title: '', each: true, files: darts.filter((id) => !['dart', 'alien-dart'].includes(id)).map((id) => `src/ships/models/${id}/*.glb`) }, // Gate Racer at its fair, only the ship you fly (the opening has the other two)
    { id: 'ships', title: '', files: ['src/ships/models/*/*.glb'] },
    // the fleets a player can pick besides each team's usual one (games/lms/fleets.js): only the ships that are drawn
    { id: 'map-fleets', title: '', each: true, files: ['orb', 'reef', 'aexes', 'thorn', 'regal', 'relic', 'dusk'].map((id) => `src/ships/game/${id}-*`) },
    { id: 'fine-ships', title: '', each: true, files: ['src/ships/game-high/*'] }, // the battle simulator's the Details slider, only the factions in the fight
    { id: 'map-ships', title: '', files: ['src/ships/game/*'] }, // dots until they are here
    { id: 'halls', title: '', each: true, files: ['src/builds/hall/*'] }, // the Wing halls' pieces, only those looked at
    { id: 'stories', title: '', files: told }, // the first line anybody says brings the rest along; until a voice is here its words are read
    { id: 'music', title: '', files: ['media/music/*.mp3'] },
  ],
  // the battle simulator: all its ships come with the first one, so it plays offline from then on (its page says how far)
  sim: [
    { id: 'ships', title: '', files: ['src/ships/game/*'] },
    { id: 'fine-ships', title: '', each: true, files: ['src/ships/game-high/*'] }, // the Details slider, only the factions in the fight
  ],
  // the mini-games' and tools' own apps (android/games)
  ...Object.fromEntries(Object.entries(GAME_APPS).map(([id, A]) => [id, A.bundles])),
};
