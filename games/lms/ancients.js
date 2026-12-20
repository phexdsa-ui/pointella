// Last Man Standing: the chill galaxy, step 4a (docs/lms/galaxy.md › The core): the ancient structures in
// the core's ruins. No DOM: the server and the page both use it.
//
//   ruinsOf(gal, id)   the ruins a system holds: ['gateway', 'bastion'] at a landing, a forge, a beacon or a
//                      bastion in some of the ruin field, [] elsewhere (the Heart comes with the vault)
//   ANCIENT_IDS        the kinds, also in build.js's STRUCT (repaired like a build: a convoy brings the cost,
//                      then the repair takes its time)
//
// Phex: "the core needs ancient technology structures to repair", "ancient tech should effect the battle and
// the loot". The plan's numbers: a gate on the rift at each landing, each with a bastion (8 since the direct ways in: 4 doors, 4 battle zone landings), a ruin field with
// 4 forges, 3 beacons and 6 bastions.

export const ANCIENT_IDS = Object.freeze(['gateway', 'forge', 'beacon', 'bastion']);
export const FIELD = Object.freeze({ forge: 4, beacon: 3, bastion: 6 });

// a fixed order of the ruin field from the galaxy's seed (its own little hash: the galaxy's rand is not touched)
function fieldOrder(gal) {
  const h = (i) => { let x = (gal.seed * 2654435761 + i * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; };
  return gal.systems.filter((s) => s.zone === 'core' && !s.landing && !s.heart).map((s) => s.id).sort((a, b) => h(a) - h(b) || a - b);
}
const cache = new WeakMap();
export function ruinsOf(gal, id) {
  const s = gal.systems[id];
  if (!s || s.zone !== 'core' || s.heart) return [];
  if (s.landing) return ['gateway', 'bastion'];
  let m = cache.get(gal);
  if (!m) {
    m = new Map();
    const order = fieldOrder(gal);
    let i = 0;
    for (const [kind, n] of Object.entries(FIELD)) for (let k = 0; k < n && i < order.length; k++) m.set(order[i++], kind);
    cache.set(gal, m);
  }
  return m.has(id) ? [m.get(id)] : [];
}
