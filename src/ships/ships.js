// All ships of the ships page, one entry each (docs/ships.md). Adding a ship:
// its models in models/ and its views in views/<id>/ (front, left, right
// and, where there is one, back .jpg), then an entry here; the ships page and its test pick it up.
//   model   the textured model drawn as it is
//   lines   the clean mesh the glowing dot highlights come from
//   angle, minLen: how sharp and long an edge must be to get a line
export const SHIPS = {
  frigate: { title: 'Frigate', model: 'frigate.glb', lines: 'frigate-low.glb', angle: 0.7, minLen: 1.2 },
  destroyer: { title: 'Destroyer (Lances)', model: 'destroyer.glb', lines: 'destroyer-low.glb', angle: 0.7, minLen: 1.2 },
  cruiser: { title: 'Cruiser (Ward)', model: 'cruiser.glb', lines: 'cruiser-low.glb', angle: 0.7, minLen: 1.2 },
};

// Where a ship's files are, from a page one folder deep (games/, tests/).
export const shipFiles = (id, base = '../') => {
  const S = SHIPS[id], m = `${base}src/ships/models`;
  return { model: `${m}/${S.model}`, lines: `${m}/${S.lines}`, views: `${base}src/ships/views/${id}` };
};
