// Last Man Standing: what a treasure holds, and the looks you own (docs/lms/wings.md, step 4). Phex:
// "treasures need definately be openable somewhere and they either be wing or mothership or flagship or
// fleet visual upgrades"; "treasures open in the wings main structure. motherships have to teleport there
// to analyse them". Looks only: no numbers change, the team's colour stays the main colour.
//
//   RARITY[r]            { p (chance), s (seconds to analyse), col (brand colour key) }: common, rare, epic, legend
//   LOOT[id]             { id, slot, part, rarity, theme, col, name }: every look a treasure can hold
//                        slot: 'mothership' | 'flagship' | 'fleet' | 'wing'; theme: the monster that leans to it
//   rollLoot(rand, monster)   the look in a treasure of that monster (rand: g.rand in the rules, 0..1)
//   newCollection()      { owned: { id: copies }, dust, worn: { mothership, flagship, fleet } }
//   takeLoot(col, id)    into the collection: the first copy is a look, more copies are dust; -> { id, dust }
//   buyLoot(col, id)     DUST_PRICE dust for a look you pick; -> { ok, why }
//   wear(col, slot, id)  put one on (null takes it off); -> { ok, why }
//   cleanCollection(c)   a collection from storage or the server, only what is allowed in it
//   wingLooks(col)       the Wing looks you own (hall pieces the editor offers, hall-view.js)
//   decoOf(col)          what deco.js draws for the worn looks: { mothership, flagship, fleet }

export const RARITY = Object.freeze({
  common: Object.freeze({ p: 0.6, s: 10, col: 'ink-muted' }),
  rare: Object.freeze({ p: 0.28, s: 30, col: 'mood-sky' }),
  epic: Object.freeze({ p: 0.1, s: 60, col: 'mood-lilac' }),
  legend: Object.freeze({ p: 0.02, s: 180, col: 'mood-amber' }),
});
export const RARITIES = Object.freeze(Object.keys(RARITY));
export const SLOTS = Object.freeze(['mothership', 'flagship', 'fleet', 'wing']);
export const DUST_PRICE = 10;        // the plan: 10 dust buy one look you pick (choice)
export const THEME_SHARE = 0.6;      // how often a treasure holds its monster's own kind of look (choice)

// the looks: [id, slot, part, rarity, theme or '', art colour, name]. Parts: mothership halo / pattern / sparks,
// flagship crown, fleet trail / glow, wing heart / dust (hall pieces, the editor's extra keys)
const L = [
  ['halo-soft', 'mothership', 'halo', 'common', '', 'soft', 'Soft halo'],
  ['halo-amber', 'mothership', 'halo', 'common', 'hive', 'amber', 'Hive halo'],
  ['halo-lilac', 'mothership', 'halo', 'rare', 'kraken', 'lilac', 'Abyss halo'],
  ['halo-rose', 'mothership', 'halo', 'epic', 'watcher', 'rose', 'Eye halo'],
  ['halo-gold', 'mothership', 'halo', 'legend', '', 'gold', 'Crown halo'],
  ['pattern-mint', 'mothership', 'pattern', 'common', 'wyrm', 'mint', 'Scale pattern'],
  ['pattern-coral', 'mothership', 'pattern', 'common', 'maw', 'coral', 'Jaw pattern'],
  ['pattern-sky', 'mothership', 'pattern', 'rare', 'spider', 'sky', 'Crystal pattern'],
  ['pattern-ink', 'mothership', 'pattern', 'epic', '', 'ink', 'Star pattern'],
  ['sparks-amber', 'mothership', 'sparks', 'rare', 'hive', 'amber', 'Drone sparks'],
  ['sparks-coral', 'mothership', 'sparks', 'epic', 'maw', 'coral', 'Ember sparks'],
  ['sparks-white', 'mothership', 'sparks', 'legend', 'watcher', 'white', 'Nova sparks'],
  ['crown-steel', 'flagship', 'crown', 'common', '', 'steel', 'Steel crown'],
  ['crown-mint', 'flagship', 'crown', 'common', 'wyrm', 'mint', 'Scale crown'],
  ['crown-lilac', 'flagship', 'crown', 'rare', 'kraken', 'lilac', 'Tentacle crown'],
  ['crown-sky', 'flagship', 'crown', 'rare', 'spider', 'sky', 'Crystal crown'],
  ['crown-rose', 'flagship', 'crown', 'epic', 'watcher', 'rose', 'Eye crown'],
  ['crown-gold', 'flagship', 'crown', 'legend', '', 'gold', 'Gold crown'],
  ['trail-soft', 'fleet', 'trail', 'common', '', 'soft', 'Soft trail'],
  ['trail-mint', 'fleet', 'trail', 'common', 'wyrm', 'mint', 'Scale trail'],
  ['trail-amber', 'fleet', 'trail', 'rare', 'hive', 'amber', 'Drone trail'],
  ['trail-coral', 'fleet', 'trail', 'rare', 'maw', 'coral', 'Ember trail'],
  ['trail-lilac', 'fleet', 'trail', 'epic', 'kraken', 'lilac', 'Ink trail'],
  ['glow-sky', 'fleet', 'glow', 'common', 'spider', 'sky', 'Ice engines'],
  ['glow-rose', 'fleet', 'glow', 'rare', 'watcher', 'rose', 'Rose engines'],
  ['glow-gold', 'fleet', 'glow', 'legend', '', 'gold', 'Gold engines'],
  ['heart-eye', 'wing', 'heart', 'epic', 'watcher', 'rose', 'Watcher\'s eye heart'],
  ['heart-maw', 'wing', 'heart', 'rare', 'maw', 'coral', 'Maw heart'],
  ['heart-abyss', 'wing', 'heart', 'legend', 'kraken', 'lilac', 'Abyss heart'],
  ['dust-scales', 'wing', 'dust', 'common', 'wyrm', 'mint', 'Scale dust'],
  ['dust-drones', 'wing', 'dust', 'common', 'hive', 'amber', 'Drone dust'],
  ['dust-shards', 'wing', 'dust', 'rare', 'spider', 'sky', 'Crystal dust'],
];
export const LOOT = Object.freeze(Object.fromEntries(L.map(([id, slot, part, rarity, theme, col, name]) => [id, Object.freeze({ id, slot, part, rarity, theme, col, name })])));
export const LOOT_IDS = Object.freeze(Object.keys(LOOT));
const WEAR = { mothership: ['halo', 'pattern', 'sparks'], flagship: ['crown'], fleet: ['trail', 'glow'] };

export function rollLoot(rand, monster = '') {
  let u = rand(), rarity = 'common';
  for (const r of RARITIES) { if (u < RARITY[r].p) { rarity = r; break; } u -= RARITY[r].p; }
  const all = LOOT_IDS.filter((id) => LOOT[id].rarity === rarity), own = all.filter((id) => LOOT[id].theme === monster);
  const pool = own.length && rand() < THEME_SHARE ? own : all;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

export const newCollection = () => ({ owned: {}, dust: 0, worn: { mothership: [], flagship: null, fleet: [] } });
export function takeLoot(col, id) {
  if (!LOOT[id]) return { id: null, dust: 0 };
  if (col.owned[id]) { col.owned[id]++; col.dust++; return { id, dust: 1 }; }
  col.owned[id] = 1; return { id, dust: 0 };
}
export function buyLoot(col, id) {
  if (!LOOT[id]) return { ok: false, why: 'No such look' };
  if (col.owned[id]) return { ok: false, why: 'You have it' };
  if (col.dust < DUST_PRICE) return { ok: false, why: `${DUST_PRICE} dust for a look` };
  col.dust -= DUST_PRICE; col.owned[id] = 1; return { ok: true };
}
// a mothership wears one look of each part (a halo, a pattern, sparks), a fleet a trail and a glow, a flagship a crown
export function wear(col, slot, id) {
  if (!WEAR[slot]) return { ok: false, why: 'Not worn' };
  if (id == null) { col.worn[slot] = slot === 'flagship' ? null : []; return { ok: true }; }
  const L1 = LOOT[id];
  if (!L1 || L1.slot !== slot) return { ok: false, why: 'Not for that' };
  if (!col.owned[id]) return { ok: false, why: 'Not yours yet' };
  if (slot === 'flagship') { col.worn.flagship = col.worn.flagship === id ? null : id; return { ok: true }; }
  const list = col.worn[slot];
  if (list.includes(id)) col.worn[slot] = list.filter((x) => x !== id);   // tapped again: off
  else col.worn[slot] = [...list.filter((x) => LOOT[x].part !== L1.part), id];
  return { ok: true };
}
export function cleanCollection(c) {
  const out = newCollection();
  if (!c || typeof c !== 'object') return out;
  for (const [id, n] of Object.entries(c.owned ?? {})) if (LOOT[id] && Number.isInteger(n) && n > 0) out.owned[id] = Math.min(n, 999);
  out.dust = Number.isInteger(c.dust) && c.dust > 0 ? Math.min(c.dust, 99999) : 0;
  for (const slot of ['mothership', 'fleet']) for (const id of Array.isArray(c.worn?.[slot]) ? c.worn[slot] : []) wear(out, slot, id);
  if (c.worn?.flagship) wear(out, 'flagship', c.worn.flagship);
  return out;
}
export const wingLooks = (col) => LOOT_IDS.filter((id) => LOOT[id].slot === 'wing' && col.owned[id]);
export function decoOf(col) {
  const of = (slot) => Object.fromEntries((col?.worn?.[slot] ?? []).filter((id) => LOOT[id]).map((id) => [LOOT[id].part, LOOT[id].col]));
  return { mothership: of('mothership'), flagship: col?.worn?.flagship && LOOT[col.worn.flagship] ? { crown: LOOT[col.worn.flagship].col } : {}, fleet: of('fleet') };
}
