// All ships of the ships page, one entry each (docs/ships.md). Adding a ship:
// its folder models/<id>/ (README.md, source/, views/ with front, left, right
// and, where there is one, back .jpg, its models), then an entry here; the ships page and its test pick it up.
//   model   the textured model drawn as it is
//   lines   the clean mesh the glowing dot highlights come from
//   full    there is a full model too (about 700,000 faces, 4K texture): models-full/ships/<id>.glb, this many MB
//   again   its full model was made anew from the same picture, so its shape differs a little from the light copy
//   angle, minLen: how sharp and long an edge must be to get a line
//   weapon  its weapon in a battle (src/ships/battle.js WEAPONS): Last Man Standing's
//           fleet type it stands for (darts, lance, ward)
//   turn    how far the model turns about up so its nose points to +z (default pi/2: Tripo's
//           "front" was the tail); a ship made from one three-quarter picture lies another way
//   set     its fleet: 'gravity' (Phex's first three and what was made to match), 'terran', 'alien', 'dice', 'thorn' (black living ships), 'dusk' (dark steel sickle wings, violet light), 'orb' (grey spheres), 'aexes' (red armour, black war paint), 'reef' (sea creatures in dark pewter: the Alien ships' second look), 'regal' (pearl white and gold), 'relic' (ancient bronze shells round light), 'rim' (the Rim's working ships and pirates) or 'flagship' (the promo's parade flies a set past together)
//   flag    the flagship it is (FLAGS in games/lms/rules.js); its key shows that one's icon, not its weapon's
//   look    a flagship's faction: 'terran', 'alien', 'dice', 'gravity', 'thorn', 'dusk', 'orb', 'aexes', 'reef', 'regal' or 'relic' (the parade flies each look on its own)
//   sogni   made with Sogni though its set was not (the line under the tabs says how a ship was made)
//   rodin   made with Hyper3D Rodin (tools/model-kit/rodin-ship.mjs)
//   code    built by code, no service (tools/model-kit/spheres.mjs; the dice ones in Blender, tools/blender/dice.py)
//   map     its light copy with one picture, which the map's and the fights' meshes are made from (tools/blender/low.py; game.mjs)
//   same    its lines stand where the model does: not fitted to it by their height
//   front   what its front looks like, for the ships test: 'narrow' (default, a pointed nose), 'wide'
//           (a jaw or prongs ahead of a thin tail) or 'round' (about as wide at both ends: a mothership)
import { repoRoot } from '../res/keep.js';

export const SHIPS = {
  frigate: { title: 'Frigate', set: 'gravity', weapon: 'darts', model: 'frigate.glb', lines: 'frigate-low.glb', angle: 0.7, minLen: 1.2 },
  destroyer: { title: 'Destroyer (Lances)', set: 'gravity', weapon: 'lance', model: 'destroyer.glb', lines: 'destroyer-low.glb', angle: 0.7, minLen: 1.2 },
  cruiser: { title: 'Cruiser (Ward)', set: 'gravity', weapon: 'ward', model: 'cruiser.glb', lines: 'cruiser-low.glb', angle: 0.7, minLen: 1.2 },
  'gravity-mothership': { title: 'Gravity mothership', set: 'gravity', weapon: 'ward', model: 'gravity-mothership.glb', lines: 'gravity-mothership-low.glb', map: 'gravity-mothership-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, front: 'wide', turn: 0 },
  'gravity-dart': { title: 'Gravity dart', set: 'gravity', weapon: 'darts', model: 'gravity-dart.glb', lines: 'gravity-dart-low.glb', map: 'gravity-dart-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  mothership: { title: 'Mothership', set: 'terran', weapon: 'ward', model: 'mothership.glb', lines: 'mothership-low.glb', map: 'mothership-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, front: 'round', turn: 0 },
  'heavy-cruiser': { title: 'Heavy cruiser', set: 'terran', rodin: true, weapon: 'ward', model: 'heavy-cruiser.glb', full: 11, lines: 'heavy-cruiser-low.glb', angle: 1.1, minLen: 2.4, turn: 0 },
  'slim-destroyer': { title: 'Slim destroyer', set: 'terran', weapon: 'lance', model: 'slim-destroyer.glb', lines: 'slim-destroyer-low.glb', map: 'slim-destroyer-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  dart: { title: 'Dart', set: 'terran', weapon: 'darts', model: 'dart.glb', lines: 'dart-low.glb', map: 'dart-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'alien-mothership': { title: 'Hive seed', set: 'alien', weapon: 'ward', model: 'alien-mothership.glb', lines: 'alien-mothership-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'alien-cruiser': { title: 'Alien cruiser', set: 'alien', weapon: 'ward', model: 'alien-cruiser.glb', lines: 'alien-cruiser-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'alien-destroyer': { title: 'Alien destroyer', set: 'alien', weapon: 'lance', model: 'alien-destroyer.glb', lines: 'alien-destroyer-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'alien-dart': { title: 'Alien dart', set: 'alien', weapon: 'darts', model: 'alien-dart.glb', lines: 'alien-dart-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'dice-mothership': { title: 'Dice mothership', set: 'dice', weapon: 'ward', model: 'dice-mothership.glb', lines: 'dice-mothership-low.glb', map: 'dice-mothership-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, front: 'round', turn: 0 },
  'dice-cruiser': { title: 'Dice cruiser', set: 'dice', weapon: 'ward', model: 'dice-cruiser.glb', lines: 'dice-cruiser-low.glb', map: 'dice-cruiser-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'dice-destroyer': { title: 'Dice destroyer', set: 'dice', weapon: 'lance', model: 'dice-destroyer.glb', lines: 'dice-destroyer-low.glb', map: 'dice-destroyer-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'dice-dart': { title: 'Dice dart', set: 'dice', weapon: 'darts', model: 'dice-dart.glb', lines: 'dice-dart-low.glb', map: 'dice-dart-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'thorn-mothership': { title: 'Thorn mothership', set: 'thorn', sogni: true, weapon: 'ward', model: 'thorn-mothership.glb', full: 11, again: true, lines: 'thorn-mothership-low.glb', angle: 1, minLen: 1.7, front: 'wide', turn: 0 },
  'thorn-cruiser': { title: 'Thorn cruiser', set: 'thorn', sogni: true, weapon: 'ward', model: 'thorn-cruiser.glb', full: 11, again: true, lines: 'thorn-cruiser-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'thorn-destroyer': { title: 'Thorn destroyer', set: 'thorn', sogni: true, weapon: 'lance', model: 'thorn-destroyer.glb', full: 12, again: true, lines: 'thorn-destroyer-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'thorn-dart': { title: 'Thorn dart', set: 'thorn', sogni: true, weapon: 'darts', model: 'thorn-dart.glb', full: 12, again: true, lines: 'thorn-dart-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-mothership': { title: 'Dusk mothership', set: 'dusk', sogni: true, weapon: 'ward', model: 'dusk-mothership.glb', full: 18, lines: 'dusk-mothership-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-cruiser': { title: 'Dusk cruiser', set: 'dusk', sogni: true, weapon: 'ward', model: 'dusk-cruiser.glb', full: 18, lines: 'dusk-cruiser-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-destroyer': { title: 'Dusk destroyer', set: 'dusk', sogni: true, weapon: 'lance', model: 'dusk-destroyer.glb', full: 15, lines: 'dusk-destroyer-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-dart': { title: 'Dusk dart', set: 'dusk', sogni: true, weapon: 'darts', model: 'dusk-dart.glb', full: 17, lines: 'dusk-dart-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'orb-mothership': { title: 'Orb mothership', set: 'orb', code: true, weapon: 'ward', model: 'orb-mothership.glb', full: 3, lines: 'orb-mothership-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'orb-cruiser': { title: 'Orb cruiser', set: 'orb', code: true, weapon: 'ward', model: 'orb-cruiser.glb', full: 3, lines: 'orb-cruiser-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'orb-destroyer': { title: 'Orb destroyer', set: 'orb', code: true, weapon: 'lance', model: 'orb-destroyer.glb', full: 3, lines: 'orb-destroyer-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'orb-dart': { title: 'Orb dart', set: 'orb', code: true, weapon: 'darts', model: 'orb-dart.glb', full: 2, lines: 'orb-dart-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'aexes-mothership': { title: 'Aexes mothership', set: 'aexes', sogni: true, weapon: 'ward', model: 'aexes-mothership.glb', full: 17, lines: 'aexes-mothership-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'aexes-cruiser': { title: 'Aexes cruiser', set: 'aexes', sogni: true, weapon: 'ward', model: 'aexes-cruiser.glb', full: 16, lines: 'aexes-cruiser-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'aexes-destroyer': { title: 'Aexes destroyer', set: 'aexes', sogni: true, weapon: 'lance', model: 'aexes-destroyer.glb', full: 15, lines: 'aexes-destroyer-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'aexes-dart': { title: 'Aexes dart', set: 'aexes', sogni: true, weapon: 'darts', model: 'aexes-dart.glb', full: 18, lines: 'aexes-dart-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'reef-mothership': { title: 'Reef mothership', set: 'reef', sogni: true, weapon: 'ward', model: 'reef-mothership.glb', full: 15, lines: 'reef-mothership-low.glb', angle: 1.1, minLen: 2, front: 'round', turn: 0 },
  'reef-cruiser': { title: 'Reef cruiser', set: 'reef', sogni: true, weapon: 'ward', model: 'reef-cruiser.glb', full: 16, lines: 'reef-cruiser-low.glb', angle: 1.1, minLen: 2, front: 'round', turn: 0 },
  'reef-destroyer': { title: 'Reef destroyer', set: 'reef', sogni: true, weapon: 'lance', model: 'reef-destroyer.glb', full: 14, lines: 'reef-destroyer-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'reef-dart': { title: 'Reef dart', set: 'reef', sogni: true, weapon: 'darts', model: 'reef-dart.glb', full: 12, lines: 'reef-dart-low.glb', angle: 1.1, minLen: 2, front: 'wide', turn: 0 },
  'regal-mothership': { title: 'Regal mothership', set: 'regal', weapon: 'ward', model: 'regal-mothership.glb', lines: 'regal-mothership-low.glb', map: 'regal-mothership-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-cruiser': { title: 'Regal cruiser', set: 'regal', weapon: 'ward', model: 'regal-cruiser.glb', lines: 'regal-cruiser-low.glb', map: 'regal-cruiser-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-destroyer': { title: 'Regal destroyer', set: 'regal', weapon: 'lance', model: 'regal-destroyer.glb', lines: 'regal-destroyer-low.glb', map: 'regal-destroyer-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-dart': { title: 'Regal dart', set: 'regal', weapon: 'darts', model: 'regal-dart.glb', lines: 'regal-dart-low.glb', map: 'regal-dart-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'relic-mothership': { title: 'Relic mothership', set: 'relic', sogni: true, weapon: 'ward', model: 'relic-mothership.glb', full: 20, lines: 'relic-mothership-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'relic-cruiser': { title: 'Relic cruiser', set: 'relic', sogni: true, weapon: 'ward', model: 'relic-cruiser.glb', full: 19, lines: 'relic-cruiser-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'relic-destroyer': { title: 'Relic destroyer', set: 'relic', sogni: true, weapon: 'lance', model: 'relic-destroyer.glb', full: 19, lines: 'relic-destroyer-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'relic-dart': { title: 'Relic dart', set: 'relic', sogni: true, weapon: 'darts', model: 'relic-dart.glb', full: 21, lines: 'relic-dart-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  hauler: { title: 'Hauler', set: 'rim', weapon: 'ward', model: 'hauler.glb', lines: 'hauler-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  miner: { title: 'Mining ship', set: 'rim', weapon: 'lance', model: 'miner.glb', lines: 'miner-low.glb', angle: 0.7, minLen: 1.2, front: 'round', turn: 0 },
  raider: { title: 'Pirate raider', set: 'rim', weapon: 'darts', model: 'raider.glb', lines: 'raider-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'flag-shift': { title: 'Shifter', set: 'flagship', look: 'terran', flag: 'shift', weapon: 'darts', model: 'flag-shift.glb', lines: 'flag-shift-low.glb', map: 'flag-shift-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'flag-pierce': { title: 'Piercer', set: 'flagship', look: 'terran', flag: 'pierce', weapon: 'lance', model: 'flag-pierce.glb', lines: 'flag-pierce-low.glb', map: 'flag-pierce-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'flag-guard': { title: 'Bulwark', set: 'flagship', look: 'terran', flag: 'guard', weapon: 'ward', model: 'flag-guard.glb', lines: 'flag-guard-low.glb', map: 'flag-guard-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'flag-jam': { title: 'Jammer', set: 'flagship', look: 'terran', flag: 'jam', weapon: 'ward', model: 'flag-jam.glb', lines: 'flag-jam-low.glb', map: 'flag-jam-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'flag-burst': { title: 'Burster', set: 'flagship', look: 'terran', flag: 'burst', weapon: 'darts', model: 'flag-burst.glb', lines: 'flag-burst-low.glb', map: 'flag-burst-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'alien-shift': { title: 'Alien Shifter', set: 'flagship', look: 'alien', flag: 'shift', weapon: 'darts', model: 'alien-shift.glb', full: 12, again: true, lines: 'alien-shift-low.glb', angle: 0.7, minLen: 1.2, front: 'round', turn: 0 },
  'alien-pierce': { title: 'Alien Piercer', set: 'flagship', look: 'alien', flag: 'pierce', weapon: 'lance', model: 'alien-pierce.glb', full: 10, again: true, lines: 'alien-pierce-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'alien-guard': { title: 'Alien Bulwark', set: 'flagship', look: 'alien', flag: 'guard', weapon: 'ward', model: 'alien-guard.glb', full: 15, again: true, lines: 'alien-guard-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'alien-jam': { title: 'Alien Jammer', set: 'flagship', look: 'alien', flag: 'jam', weapon: 'ward', model: 'alien-jam.glb', full: 12, again: true, lines: 'alien-jam-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'alien-burst': { title: 'Alien Burster', set: 'flagship', look: 'alien', flag: 'burst', weapon: 'darts', model: 'alien-burst.glb', full: 11, again: true, lines: 'alien-burst-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'dice-shift': { title: 'Dice Shifter', set: 'flagship', look: 'dice', flag: 'shift', weapon: 'darts', model: 'dice-shift.glb', lines: 'dice-shift-low.glb', map: 'dice-shift-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'dice-pierce': { title: 'Dice Piercer', set: 'flagship', look: 'dice', flag: 'pierce', weapon: 'lance', model: 'dice-pierce.glb', lines: 'dice-pierce-low.glb', map: 'dice-pierce-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'dice-guard': { title: 'Dice Bulwark', set: 'flagship', look: 'dice', flag: 'guard', weapon: 'ward', model: 'dice-guard.glb', lines: 'dice-guard-low.glb', map: 'dice-guard-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'dice-jam': { title: 'Dice Jammer', set: 'flagship', look: 'dice', flag: 'jam', weapon: 'ward', model: 'dice-jam.glb', lines: 'dice-jam-low.glb', map: 'dice-jam-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'dice-burst': { title: 'Dice Burster', set: 'flagship', look: 'dice', flag: 'burst', weapon: 'darts', model: 'dice-burst.glb', lines: 'dice-burst-low.glb', map: 'dice-burst-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'gravity-shift': { title: 'Gravity Shifter', set: 'flagship', look: 'gravity', flag: 'shift', weapon: 'darts', model: 'gravity-shift.glb', lines: 'gravity-shift-low.glb', map: 'gravity-shift-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'gravity-pierce': { title: 'Gravity Piercer', set: 'flagship', look: 'gravity', flag: 'pierce', weapon: 'lance', model: 'gravity-pierce.glb', lines: 'gravity-pierce-low.glb', map: 'gravity-pierce-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'gravity-guard': { title: 'Gravity Bulwark', set: 'flagship', look: 'gravity', flag: 'guard', weapon: 'ward', model: 'gravity-guard.glb', lines: 'gravity-guard-low.glb', map: 'gravity-guard-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'gravity-jam': { title: 'Gravity Jammer', set: 'flagship', look: 'gravity', flag: 'jam', weapon: 'ward', model: 'gravity-jam.glb', lines: 'gravity-jam-low.glb', map: 'gravity-jam-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'gravity-burst': { title: 'Gravity Burster', set: 'flagship', look: 'gravity', flag: 'burst', weapon: 'darts', model: 'gravity-burst.glb', lines: 'gravity-burst-low.glb', map: 'gravity-burst-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'thorn-shift': { title: 'Thorn Shifter', set: 'flagship', look: 'thorn', flag: 'shift', weapon: 'darts', model: 'thorn-shift.glb', full: 13, again: true, lines: 'thorn-shift-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'thorn-pierce': { title: 'Thorn Piercer', set: 'flagship', look: 'thorn', flag: 'pierce', weapon: 'lance', model: 'thorn-pierce.glb', full: 13, again: true, lines: 'thorn-pierce-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'thorn-guard': { title: 'Thorn Bulwark', set: 'flagship', look: 'thorn', flag: 'guard', weapon: 'ward', model: 'thorn-guard.glb', full: 15, again: true, lines: 'thorn-guard-low.glb', angle: 1, minLen: 1.7, front: 'wide', turn: 0 },
  'thorn-jam': { title: 'Thorn Jammer', set: 'flagship', look: 'thorn', flag: 'jam', weapon: 'ward', model: 'thorn-jam.glb', full: 13, again: true, lines: 'thorn-jam-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'thorn-burst': { title: 'Thorn Burster', set: 'flagship', look: 'thorn', flag: 'burst', weapon: 'darts', model: 'thorn-burst.glb', full: 14, again: true, lines: 'thorn-burst-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-shift': { title: 'Dusk Shifter', set: 'flagship', look: 'dusk', flag: 'shift', weapon: 'darts', model: 'dusk-shift.glb', full: 17, lines: 'dusk-shift-low.glb', angle: 1, minLen: 1.7, front: 'wide', turn: 0 },
  'dusk-pierce': { title: 'Dusk Piercer', set: 'flagship', look: 'dusk', flag: 'pierce', weapon: 'lance', model: 'dusk-pierce.glb', full: 14, lines: 'dusk-pierce-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-guard': { title: 'Dusk Bulwark', set: 'flagship', look: 'dusk', flag: 'guard', weapon: 'ward', model: 'dusk-guard.glb', full: 19, lines: 'dusk-guard-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-jam': { title: 'Dusk Jammer', set: 'flagship', look: 'dusk', flag: 'jam', weapon: 'ward', model: 'dusk-jam.glb', full: 15, lines: 'dusk-jam-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'dusk-burst': { title: 'Dusk Burster', set: 'flagship', look: 'dusk', flag: 'burst', weapon: 'darts', model: 'dusk-burst.glb', full: 16, lines: 'dusk-burst-low.glb', angle: 1, minLen: 1.7, turn: 0 },
  'orb-shift': { title: 'Orb Shifter', set: 'flagship', look: 'orb', flag: 'shift', code: true, weapon: 'darts', model: 'orb-shift.glb', full: 3, lines: 'orb-shift-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'orb-pierce': { title: 'Orb Piercer', set: 'flagship', look: 'orb', flag: 'pierce', code: true, weapon: 'lance', model: 'orb-pierce.glb', full: 3, lines: 'orb-pierce-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'orb-guard': { title: 'Orb Bulwark', set: 'flagship', look: 'orb', flag: 'guard', code: true, weapon: 'ward', model: 'orb-guard.glb', full: 3, lines: 'orb-guard-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'orb-jam': { title: 'Orb Jammer', set: 'flagship', look: 'orb', flag: 'jam', code: true, weapon: 'ward', model: 'orb-jam.glb', full: 3, lines: 'orb-jam-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  'orb-burst': { title: 'Orb Burster', set: 'flagship', look: 'orb', flag: 'burst', code: true, weapon: 'darts', model: 'orb-burst.glb', full: 2, lines: 'orb-burst-low.glb', angle: 0.7, minLen: 1.2, front: 'wide', turn: 0 },
  'aexes-shift': { title: 'Aexes Shifter', set: 'flagship', look: 'aexes', flag: 'shift', weapon: 'darts', model: 'aexes-shift.glb', full: 18, lines: 'aexes-shift-low.glb', angle: 1.1, minLen: 2, front: 'wide', turn: 0 },
  'aexes-pierce': { title: 'Aexes Piercer', set: 'flagship', look: 'aexes', flag: 'pierce', weapon: 'lance', model: 'aexes-pierce.glb', full: 19, lines: 'aexes-pierce-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'aexes-guard': { title: 'Aexes Bulwark', set: 'flagship', look: 'aexes', flag: 'guard', weapon: 'ward', model: 'aexes-guard.glb', full: 19, lines: 'aexes-guard-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'aexes-jam': { title: 'Aexes Jammer', set: 'flagship', look: 'aexes', flag: 'jam', weapon: 'ward', model: 'aexes-jam.glb', full: 18, lines: 'aexes-jam-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'aexes-burst': { title: 'Aexes Burster', set: 'flagship', look: 'aexes', flag: 'burst', weapon: 'darts', model: 'aexes-burst.glb', full: 18, lines: 'aexes-burst-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'reef-shift': { title: 'Reef Shifter', set: 'flagship', look: 'reef', flag: 'shift', weapon: 'darts', model: 'reef-shift.glb', full: 14, lines: 'reef-shift-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'reef-pierce': { title: 'Reef Piercer', set: 'flagship', look: 'reef', flag: 'pierce', weapon: 'lance', model: 'reef-pierce.glb', full: 14, lines: 'reef-pierce-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'reef-guard': { title: 'Reef Bulwark', set: 'flagship', look: 'reef', flag: 'guard', weapon: 'ward', model: 'reef-guard.glb', full: 16, lines: 'reef-guard-low.glb', angle: 1.1, minLen: 2, front: 'wide', turn: 0 },
  'reef-jam': { title: 'Reef Jammer', set: 'flagship', look: 'reef', flag: 'jam', weapon: 'ward', model: 'reef-jam.glb', full: 13, lines: 'reef-jam-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'reef-burst': { title: 'Reef Burster', set: 'flagship', look: 'reef', flag: 'burst', weapon: 'darts', model: 'reef-burst.glb', full: 16, lines: 'reef-burst-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'regal-shift': { title: 'Regal Shifter', set: 'flagship', look: 'regal', flag: 'shift', weapon: 'darts', model: 'regal-shift.glb', lines: 'regal-shift-low.glb', map: 'regal-shift-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-pierce': { title: 'Regal Piercer', set: 'flagship', look: 'regal', flag: 'pierce', weapon: 'lance', model: 'regal-pierce.glb', lines: 'regal-pierce-low.glb', map: 'regal-pierce-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-guard': { title: 'Regal Bulwark', set: 'flagship', look: 'regal', flag: 'guard', weapon: 'ward', model: 'regal-guard.glb', lines: 'regal-guard-low.glb', map: 'regal-guard-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-jam': { title: 'Regal Jammer', set: 'flagship', look: 'regal', flag: 'jam', weapon: 'ward', model: 'regal-jam.glb', lines: 'regal-jam-low.glb', map: 'regal-jam-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'regal-burst': { title: 'Regal Burster', set: 'flagship', look: 'regal', flag: 'burst', weapon: 'darts', model: 'regal-burst.glb', lines: 'regal-burst-low.glb', map: 'regal-burst-light.glb', same: true, code: true, angle: 0.9, minLen: 3.5, turn: 0 },
  'relic-shift': { title: 'Relic Shifter', set: 'flagship', look: 'relic', flag: 'shift', weapon: 'darts', model: 'relic-shift.glb', full: 17, lines: 'relic-shift-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'relic-pierce': { title: 'Relic Piercer', set: 'flagship', look: 'relic', flag: 'pierce', weapon: 'lance', model: 'relic-pierce.glb', full: 19, lines: 'relic-pierce-low.glb', angle: 1.1, minLen: 2, turn: 0 },
  'relic-guard': { title: 'Relic Bulwark', set: 'flagship', look: 'relic', flag: 'guard', weapon: 'ward', model: 'relic-guard.glb', full: 18, lines: 'relic-guard-low.glb', angle: 1.1, minLen: 2, front: 'round', turn: 0 },
  'relic-jam': { title: 'Relic Jammer', set: 'flagship', look: 'relic', flag: 'jam', weapon: 'ward', model: 'relic-jam.glb', full: 19, lines: 'relic-jam-low.glb', angle: 1.1, minLen: 2, front: 'wide', turn: 0 },
  'relic-burst': { title: 'Relic Burster', set: 'flagship', look: 'relic', flag: 'burst', weapon: 'darts', model: 'relic-burst.glb', full: 19, lines: 'relic-burst-low.glb', angle: 1.1, minLen: 2, turn: 0 },
};

// Which ships' models are part of the published site: these fleets only (the game's opening flies some of them). It may
// hold 1 GB and is close, so every other fleet's models, a new one's by itself, and all full models are taken out of it by
// tests/off-site.mjs, and a page there loads them straight from the repo (repoRoot). A local copy has them on disk.
const ON_SITE = ['gravity', 'terran', 'alien', 'dice', 'rim'];
export const offSite = (id) => !ON_SITE.includes(SHIPS[id].set === 'flagship' ? SHIPS[id].look : SHIPS[id].set);

// Fleets of polished metal: how strongly a ship mirrors the studio's light strips (studio.js). The others mirror a plain room.
const SHINE = { relic: 1.6 };
export const shineOf = (id) => SHINE[SHIPS[id].look ?? SHIPS[id].set] ?? 0;

// Where a ship's files are, from a page one folder deep (games/, tests/).
export const shipFiles = (id, base = '../') => {
  const S = SHIPS[id], m = `${offSite(id) ? repoRoot(base) : base}src/ships/models/${id}`; // one folder a ship: README, source/, views/, its models
  return { model: `${m}/${S.model}`, lines: `${m}/${S.lines}`, views: `${m}/views`, full: S.full ? `${repoRoot(base)}models-full/ships/${id}.glb` : null };
};

// The team colours a ship wears on its glowing parts and highlights (its hull
// keeps its own colour); the same as Last Man Standing's teams (games/lms/rules.js
// TEAMS, kept equal by tests/test-ships.html).
export const SHIP_TEAMS = [
  { id: 'mint', name: 'Mint', color: '#5ef0a0' },
  { id: 'rose', name: 'Rose', color: '#ff4fa3' },
  { id: 'amber', name: 'Amber', color: '#ffd166' },
  { id: 'lilac', name: 'Lilac', color: '#b388eb' },
];
