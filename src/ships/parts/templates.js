// The ships the Ship designer starts from (docs/ship-designer.md; the form of a ship: parts.js). The Orb fleet's own nine put
// together from parts (not the exact shapes the game flies: those stay as spheres.mjs makes them), and three winged ones that
// show what else the parts can do.
const orb = (id, title, weapon, parts, paint) => [id, { title, weapon, ...(paint ? { paint } : {}), parts }];

export const TEMPLATES = Object.fromEntries([
  orb('cruiser', 'Cruiser', 'ward', [{ part: 'ball' }, { part: 'tail', to: 0, on: 'back' }]),
  orb('mothership', 'Mothership', 'ward', [{ part: 'city' }, { part: 'tail', to: 0, on: 'back' }]),
  orb('destroyer', 'Destroyer', 'lance', [{ part: 'ball', size: 0.56 }, { part: 'gun', to: 0, on: 'front', size: 1.78 }, { part: 'ring', to: 1, on: 'middle' }, { part: 'tail', to: 0, on: 'back', size: 1.1 }]),
  orb('dart', 'Dart', 'darts', [{ part: 'hoop', size: 0.5 }, { part: 'cone', to: 0, on: 'back', size: 1.1 }]),
  orb('piercer', 'Piercer', 'lance', [{ part: 'ball', size: 0.4 }, { part: 'spike', to: 0, on: 'front', size: 2.4 }, { part: 'tail', to: 0, on: 'back', size: 1.15 }]),
  orb('shifter', 'Shifter', 'darts', [{ part: 'ball', size: 0.4 }, { part: 'ring', to: 0, on: 'middle', size: 1.2 }, { part: 'ring', to: 0, on: 'middle', size: 1.6, turn: [0, 0, 90] }, { part: 'cone', to: 2, on: 'back', size: 0.8 }]),
  orb('bulwark', 'Bulwark', 'ward', [{ part: 'ball' }, { part: 'plates', to: 0, on: 'middle' }, { part: 'tail', to: 0, on: 'back' }]),
  orb('jammer', 'Jammer', 'ward', [{ part: 'bowl' }, { part: 'gun', to: 0, on: 'front', size: 0.9 }, { part: 'tail', to: 0, on: 'back' }]),
  orb('burster', 'Burster', 'darts', [{ part: 'shards' }, { part: 'tail', to: 0, on: 'back', size: 0.9 }]),
  orb('heron', 'Heron', 'lance', [{ part: 'keel' }, { part: 'fork', to: 0, on: 'front', size: 0.85 }, { part: 'drive', to: 0, on: 'back', size: 0.8 }, { part: 'wing', to: 0, on: 'right', mirror: true, size: 1.05, turn: [6, 0, 0] }, { part: 'bridge', to: 0, on: 'mid', size: 0.72 }, { part: 'turret', to: 0, on: 'top', size: 0.6 }, { part: 'pod', to: 3, on: 'under', size: 0.6 }]),
  orb('warden', 'Warden', 'ward', [{ part: 'ball' }, { part: 'drive', to: 0, on: 'back', size: 1.1 }, { part: 'outrigger', to: 0, on: 'right', mirror: true, size: 1.2 }, { part: 'gun', to: 2, on: 'front', size: 0.45 }, { part: 'tail', to: 2, on: 'back', size: 0.4 }, { part: 'turret', to: 0, on: 'nose', size: 0.9 }, { part: 'bridge', to: 0, on: 'top', size: 0.8 }, { part: 'dish', to: 0, on: 'rightUp', mirror: true, size: 0.7 }]),
  orb('kite', 'Kite', 'darts', [{ part: 'ball', size: 0.5, stretch: [1, 0.8, 1.5] }, { part: 'spike', to: 0, on: 'front', size: 0.9 }, { part: 'wing', to: 0, on: 'right', mirror: true, size: 1.5, turn: [-8, 0, 0] }, { part: 'wing', to: 0, on: 'top', size: 0.7 }, { part: 'cone', to: 0, on: 'back', size: 0.9 }]),
]);
