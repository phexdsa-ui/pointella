// All buildings of the buildings page (games/builds.html), one entry each (docs/builds.md):
// Last Man Standing's structures as textured 3D models, and what lies about in its galaxy.
// Adding one: its folder models/<id>/ (README.md, source/picture.jpg, its two models), then an
// entry here; the page and its test pick it up.
//   kind    the game's structure it is (STRUCT in games/lms/build.js); none: not one you build
//   icon    its key's icon (docs/icons.md)
//   about   one short line under its name in Play all
//   model, lines, angle, minLen, turn    as for a ship (src/ships/ships.js)
//   paint   false: its own glow keeps its colours, only the highlights take the team colour
//   map     its light copy with a picture of its own, which the map's is made from (tools/blender/low.py; game.mjs); none: the model itself
//   levels  the map's copies of it, one each: which parts (by the start of their name) each leaves out; ids <id>-0, <id>-1, ... (game.mjs)
//   same    its lines stand where the model does: not fitted to it by their height
import { repoRoot } from '../res/keep.js';

export const BUILDS = {
  station: { title: 'Station', kind: 'station', icon: 'st-station', about: 'The heart of a team in a system', model: 'station.glb', lines: 'station-low.glb', map: 'station-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  turret: { title: 'Turret', kind: 'turret', icon: 'st-turret', about: 'Fires at whoever comes near', model: 'turret.glb', lines: 'turret-low.glb', map: 'turret-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  portal: { title: 'Warp portal', kind: 'portal', icon: 'st-portal', about: 'In at one, out at the next', model: 'portal.glb', lines: 'portal-low.glb', map: 'portal-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  drill: { title: 'Drill', kind: 'drill', icon: 'st-drill', about: 'Digs ore out of a rock', model: 'drill.glb', lines: 'drill-low.glb', map: 'drill-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  solar: { title: 'Solar array', kind: 'solar', icon: 'st-solar', about: 'Power from the sun, all the time', model: 'solar.glb', lines: 'solar-low.glb', map: 'solar-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  reactor: { title: 'Gas reactor', kind: 'reactor', icon: 'st-reactor', about: 'Burns gas for twice the energy', model: 'reactor.glb', lines: 'reactor-low.glb', map: 'reactor-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  shipyard: { title: 'Shipyard', kind: 'shipyard', icon: 'st-shipyard', about: 'More convoys and drones at once', model: 'shipyard.glb', lines: 'shipyard-low.glb', map: 'shipyard-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  anchor: { title: 'Veil anchor', kind: 'anchor', icon: 'st-anchor', about: 'Opens the ion veil for its team', model: 'anchor.glb', lines: 'anchor-low.glb', angle: 0.7, minLen: 1.2, turn: 0, paint: false },
  network: { title: 'Suppression network', kind: 'network', icon: 'st-network', about: 'Keeps a planet\'s guard down', model: 'network.glb', lines: 'network-low.glb', map: 'network-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  rig: { title: 'Deep mining rig', kind: 'rig', icon: 'st-rig', about: 'Deeper deposits on its planet', model: 'rig.glb', lines: 'rig-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  dock: { title: 'Orbital dock', kind: 'dock', icon: 'st-dock', about: 'Fleets unload here and mine on', model: 'dock.glb', lines: 'dock-low.glb', map: 'dock-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  grid: { title: 'Defence grid', kind: 'grid', icon: 'st-grid', about: 'Shoots pirates near its planet', model: 'grid.glb', lines: 'grid-low.glb', map: 'grid-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0 },
  gateway: { title: 'Ancient gate', kind: 'gateway', icon: 'st-gateway', about: 'Repaired, it opens the gravity rift', model: 'gateway.glb', lines: 'gateway-low.glb', angle: 0.7, minLen: 1.2, turn: 0, paint: false },
  forge: { title: 'Ancient forge', kind: 'forge', icon: 'st-forge', about: 'Repaired, it makes antimatter', model: 'forge.glb', lines: 'forge-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  beacon: { title: 'Ancient beacon', kind: 'beacon', icon: 'st-beacon', about: 'Repaired, it shows the whole core', model: 'beacon.glb', lines: 'beacon-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  bastion: { title: 'Ancient bastion', kind: 'bastion', icon: 'st-bastion', about: 'Repaired, its guns help your fleets', model: 'bastion.glb', lines: 'bastion-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
  aerie: { title: 'Aerie', icon: 'aerie', about: 'Your team\'s harbour, with the Merc dock', model: 'aerie.glb', lines: 'aerie-low.glb', map: 'aerie-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  'rift-anchor': { title: 'Rift anchor', icon: 'rift', about: 'Hold it to push the front in Rift Breach', model: 'rift-anchor.glb', lines: 'rift-anchor-low.glb', map: 'rift-anchor-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false,
    levels: [['Ward', 'Turret', 'Mend', 'Yard'], ['Turret', 'Mend', 'Yard'], ['Mend', 'Yard'], []] },
  hq: { title: 'Headquarters', icon: 'defend', about: 'Take the other team\'s to win Rift Breach', model: 'hq.glb', lines: 'hq-low.glb', map: 'hq-light.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  vault: { title: 'The Vault', icon: 'monster', about: 'The core\'s boss: its twenty plates open and fire', model: 'vault.glb', lines: 'vault-low.glb', map: 'vault-light.glb', same: true, angle: 1.3, minLen: 3.5, turn: 0, paint: false },
  colossus: { title: 'Dice colossus', icon: 'monster', about: 'A boss to come: a giant of dice round a burning core', model: 'colossus.glb', lines: 'colossus-low.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  walker: { title: 'Walker', icon: 'monster', about: 'A boss to come: it stalks the core on four legs', model: 'walker.glb', lines: 'walker-low.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  nest: { title: 'Pirate nest', icon: 'monster', about: 'For the pirate hunt: halls, cranes and guns in a rock', model: 'nest.glb', lines: 'nest-low.glb', same: true, angle: 0.9, minLen: 3.5, turn: 0, paint: false },
  wreck: { title: 'Wreck', icon: 'takedown', about: 'What is left of a heavy cruiser', model: 'wreck.glb', lines: 'wreck-low.glb', angle: 0.7, minLen: 1.2, turn: 0 },
};

// Where a building's files are, from a page one folder deep (games/, tests/). The published site leaves these big models in the repo
// (tests/off-site.mjs, docs/resources.md "Left in the repo"); a local copy and the apps have them on disk.
export const buildFiles = (id, base = '../') => {
  const m = `${repoRoot(base)}src/builds/models/${id}`;
  return { model: `${m}/${BUILDS[id].model}`, lines: `${m}/${BUILDS[id].lines}`, light: BUILDS[id].map ? `${m}/${BUILDS[id].map}` : null };
};
