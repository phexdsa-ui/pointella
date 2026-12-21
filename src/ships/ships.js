// All ships of the ships page, one entry each (docs/ships.md). Adding a ship:
// its folder models/<id>/ (README.md, source/, views/ with front, left, right
// and, where there is one, back .jpg, its models), then an entry here; the ships page and its test pick it up.
//   model   the textured model drawn as it is
//   lines   the clean mesh the glowing dot highlights come from
//   angle, minLen: how sharp and long an edge must be to get a line
//   weapon  its weapon in a battle (src/ships/battle.js WEAPONS): Last Man Standing's
//           fleet type it stands for (darts, lance, ward)
export const SHIPS = {
  frigate: { title: 'Frigate', weapon: 'darts', model: 'frigate.glb', lines: 'frigate-low.glb', angle: 0.7, minLen: 1.2 },
  destroyer: { title: 'Destroyer (Lances)', weapon: 'lance', model: 'destroyer.glb', lines: 'destroyer-low.glb', angle: 0.7, minLen: 1.2 },
  cruiser: { title: 'Cruiser (Ward)', weapon: 'ward', model: 'cruiser.glb', lines: 'cruiser-low.glb', angle: 0.7, minLen: 1.2 },
};

// Where a ship's files are, from a page one folder deep (games/, tests/).
export const shipFiles = (id, base = '../') => {
  const S = SHIPS[id], m = `${base}src/ships/models/${id}`; // one folder a ship: README, source/, views/, its models
  return { model: `${m}/${S.model}`, lines: `${m}/${S.lines}`, views: `${m}/views` };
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
