// Last Man Standing: what a treasure holds, and the looks you own (docs/lms/wings.md, step 4). Phex:
// "treasures need definately be openable somewhere and they either be wing or mothership or flagship or
// fleet visual upgrades"; "treasures open in the wings main structure. motherships have to teleport there
// to analyse them". Looks only: no numbers change, the team's colour stays the main colour.
//
//   RARITY[r]            { p (chance), s (seconds to analyse), col (brand colour key) }: common, rare, epic, legend, and junk
//   RARITIES             those of the looks (without junk)
//   JUNK[id]             { id, key, rarity: 'junk', name }: things worth nothing (Phex: "not everything is valueable"), the ones Ivan
//                        sells in Relic dealer (games/relic/words.js GOODS, by the same key); id 'junk-' + key, picture: junk-art.js
//   lootOf(id)           whatever a treasure held: a look or junk, or null
//   LOOT[id]             { id, slot, part, rarity, theme, col, name }: every look a treasure can hold
//                        slot: 'mothership' | 'flagship' | 'fleet' | 'wing' | 'gear'; theme: the monster that leans to it
//                        gear: a piece your commander can wear (docs/gear.md), its id 'gear-' + the piece's own
//   OWN[id]              { who, piece }: a character's own piece ('gear-amp'): in no treasure, not for dust, won in a monster fight
//   winOwn(col, who)     that fight won with who as the commander: -> the id when it is new, else null
//   ownsGear(col, piece) is this piece (gear.js) yours (a `gift` is everyone's); gearFrom(piece) how to get it, in words
//   SURE[key]            the name of a treasure of a sure rarity: p.found and rollLoot take its key like a monster's
//   rollLoot(rand, monster)   the look in a treasure of that monster (rand: g.rand in the rules, 0..1)
//   newCollection()      { owned: { id: copies }, dust, junk: { key: how many }, worn: { mothership, flagship, fleet } }
//   takeLoot(col, id)    into the collection: the first copy is a look, more copies are dust; junk piles up; -> { id, dust }
//   buyLoot(col, id)     DUST_PRICE dust for a look you pick; -> { ok, why }
//   wear(col, slot, id)  put one on (null takes it off); -> { ok, why }
//   cleanCollection(c)   a collection from storage or the server, only what is allowed in it
//   wingLooks(col)       the Wing looks you own (hall pieces the editor offers, hall-view.js)
//   decoOf(col)          what deco.js draws for the worn looks: { mothership, flagship, fleet }

import { GEAR } from '../../src/chars/gear/gear.js';
import { t as txt } from '../../ui/text.js';

export const JUNK_SHARE = 0.35;      // so many treasures hold junk; taken from the common looks alone, the good ones stay as likely (choice)
export const RARITY = Object.freeze({
  common: Object.freeze({ p: 0.6 - JUNK_SHARE, s: 10, col: 'ink-muted' }),
  rare: Object.freeze({ p: 0.28, s: 30, col: 'mood-sky' }),
  epic: Object.freeze({ p: 0.1, s: 60, col: 'mood-lilac' }),
  legend: Object.freeze({ p: 0.02, s: 180, col: 'mood-amber' }),
  junk: Object.freeze({ p: JUNK_SHARE, s: 10, col: 'ink-muted' }),   // as long as a common look: the bar doesn't give it away
});
export const RARITIES = Object.freeze(Object.keys(RARITY).filter((r) => r !== 'junk'));
export const SLOTS = Object.freeze(['mothership', 'flagship', 'fleet', 'wing', 'gear']);
export const DUST_PRICE = 10;        // the plan: 10 dust buy one look you pick (choice)
export const THEME_SHARE = 0.6;      // how often a treasure holds its monster's own kind of look (choice)

// the looks: [id, slot, part, rarity, theme or '', art colour, name]. Parts: mothership halo / pattern / sparks,
// flagship crown, fleet trail / glow, wing heart / dust (hall pieces, the editor's extra keys)
const L = [
  ['halo-soft', 'mothership', 'halo', 'common', '', 'soft', txt('Soft halo')],
  ['halo-amber', 'mothership', 'halo', 'common', 'hive', 'amber', txt('Hive halo')],
  ['halo-lilac', 'mothership', 'halo', 'rare', 'kraken', 'lilac', txt('Abyss halo')],
  ['halo-rose', 'mothership', 'halo', 'epic', 'watcher', 'rose', txt('Eye halo')],
  ['halo-gold', 'mothership', 'halo', 'legend', '', 'gold', txt('Crown halo')],
  ['pattern-mint', 'mothership', 'pattern', 'common', 'wyrm', 'mint', txt('Scale pattern')],
  ['pattern-coral', 'mothership', 'pattern', 'common', 'maw', 'coral', txt('Jaw pattern')],
  ['pattern-sky', 'mothership', 'pattern', 'rare', 'spider', 'sky', txt('Crystal pattern')],
  ['pattern-ink', 'mothership', 'pattern', 'epic', '', 'ink', txt('Star pattern')],
  ['sparks-amber', 'mothership', 'sparks', 'rare', 'hive', 'amber', txt('Drone sparks')],
  ['sparks-coral', 'mothership', 'sparks', 'epic', 'maw', 'coral', txt('Ember sparks')],
  ['sparks-white', 'mothership', 'sparks', 'legend', 'watcher', 'white', txt('Nova sparks')],
  ['crown-steel', 'flagship', 'crown', 'common', '', 'steel', txt('Steel crown')],
  ['crown-mint', 'flagship', 'crown', 'common', 'wyrm', 'mint', txt('Scale crown')],
  ['crown-lilac', 'flagship', 'crown', 'rare', 'kraken', 'lilac', txt('Tentacle crown')],
  ['crown-sky', 'flagship', 'crown', 'rare', 'spider', 'sky', txt('Crystal crown')],
  ['crown-rose', 'flagship', 'crown', 'epic', 'watcher', 'rose', txt('Eye crown')],
  ['crown-gold', 'flagship', 'crown', 'legend', '', 'gold', txt('Gold crown')],
  ['trail-soft', 'fleet', 'trail', 'common', '', 'soft', txt('Soft trail')],
  ['trail-mint', 'fleet', 'trail', 'common', 'wyrm', 'mint', txt('Scale trail')],
  ['trail-amber', 'fleet', 'trail', 'rare', 'hive', 'amber', txt('Drone trail')],
  ['trail-coral', 'fleet', 'trail', 'rare', 'maw', 'coral', txt('Ember trail')],
  ['trail-lilac', 'fleet', 'trail', 'epic', 'kraken', 'lilac', txt('Ink trail')],
  ['glow-sky', 'fleet', 'glow', 'common', 'spider', 'sky', txt('Ice engines')],
  ['glow-rose', 'fleet', 'glow', 'rare', 'watcher', 'rose', txt('Rose engines')],
  ['glow-gold', 'fleet', 'glow', 'legend', '', 'gold', txt('Gold engines')],
  ['heart-eye', 'wing', 'heart', 'epic', 'watcher', 'rose', txt('Watcher\'s eye heart')],
  ['heart-maw', 'wing', 'heart', 'rare', 'maw', 'coral', txt('Maw heart')],
  ['heart-abyss', 'wing', 'heart', 'legend', 'kraken', 'lilac', txt('Abyss heart')],
  ['dust-scales', 'wing', 'dust', 'common', 'wyrm', 'mint', txt('Scale dust')],
  ['dust-drones', 'wing', 'dust', 'common', 'hive', 'amber', txt('Drone dust')],
  ['dust-shards', 'wing', 'dust', 'rare', 'spider', 'sky', txt('Crystal dust')],
  // your commander's gear (docs/gear.md, "The plan": the shared pieces and their rarities)
  ...[['visor', 'common', '', 'sky'], ['steel', 'common', '', 'steel'], ['lantern', 'common', '', 'amber'], ['jet', 'rare', '', 'steel'], ['scale', 'rare', 'wyrm', 'mint'], ['jaw', 'rare', 'maw', 'coral'],
    ['bee', 'rare', 'hive', 'amber'], ['crown', 'epic', 'spider', 'sky'], ['blade', 'epic', '', 'sky'], ['eye', 'epic', 'watcher', 'rose'], ['kraken', 'legend', 'kraken', 'lilac']]
    .map(([piece, rarity, theme, col]) => [`gear-${piece}`, 'gear', piece, rarity, theme, col, GEAR[piece].name]),
];
export const LOOT = Object.freeze(Object.fromEntries(L.map(([id, slot, part, rarity, theme, col, name]) => [id, Object.freeze({ id, slot, part, rarity, theme, col, name })])));
export const LOOT_IDS = Object.freeze(Object.keys(LOOT));
export const JUNK = Object.freeze(Object.fromEntries([
  ['mug', txt('Chipped coffee mug')], ['duck', txt('Rubber duck')], ['hubcap', txt('Old hubcap')], ['toaster', txt('Broken toaster')], ['plunger', txt('Used plunger')],
  ['bulb', txt('Dead light bulb')], ['remote', txt('Lost remote control')], ['gnome', txt('Garden gnome')], ['teapot', txt('Leaking teapot')], ['clock', txt('Stopped alarm clock')],
  ['cactus', txt('Plastic cactus')], ['cone', txt('Traffic cone')], ['globe', txt('Airport snow globe')], ['trophy', txt('Bowling trophy')], ['flamingo', txt('Plastic garden flamingo')],
  ['disco', txt('Disco ball with bald spots')], ['chicken', txt('Rubber chicken')], ['lava', txt('Lava lamp')], ['umbrella', txt('Broken umbrella')], ['meter', txt('Parking meter')],
].map(([key, name]) => [`junk-${key}`, Object.freeze({ id: `junk-${key}`, key, rarity: 'junk', name })])));
export const JUNK_IDS = Object.freeze(Object.keys(JUNK));
export const lootOf = (id) => (Object.hasOwn(LOOT, id) ? LOOT[id] : Object.hasOwn(JUNK, id) ? JUNK[id] : null);
export const OWN = Object.freeze(Object.fromEntries(Object.keys(GEAR).filter((k) => GEAR[k].only).map((k) => [`gear-${k}`, Object.freeze({ who: GEAR[k].only[0], piece: k })])));
const WEAR = { mothership: ['halo', 'pattern', 'sparks'], flagship: ['crown'], fleet: ['trail', 'glow'] };

export const SURE = Object.freeze({ epic: txt('Epic treasure'), legend: txt('Legendary treasure') });   // treasures that say how good they are: an elite or legendary mission's (jobs.js)
export function rollLoot(rand, monster = '') {
  let u = rand(), rarity = Object.hasOwn(SURE, monster) ? monster : 'common';
  if (rarity === 'common') for (const r of Object.keys(RARITY)) { if (u < RARITY[r].p) { rarity = r; break; } u -= RARITY[r].p; }
  if (rarity === 'junk') return JUNK_IDS[Math.min(JUNK_IDS.length - 1, Math.floor(rand() * JUNK_IDS.length))];
  const all = LOOT_IDS.filter((id) => LOOT[id].rarity === rarity), own = all.filter((id) => LOOT[id].theme === monster);
  const pool = own.length && rand() < THEME_SHARE ? own : all;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

export const newCollection = () => ({ owned: {}, dust: 0, junk: {}, worn: { mothership: [], flagship: null, fleet: [] } });
export function takeLoot(col, id) {
  if (Object.hasOwn(JUNK, id)) { const k = JUNK[id].key; col.junk[k] = (col.junk[k] ?? 0) + 1; return { id, dust: 0 }; }
  if (!LOOT[id]) return { id: null, dust: 0 };
  if (col.owned[id]) { col.owned[id]++; col.dust++; return { id, dust: 1 }; }
  col.owned[id] = 1; return { id, dust: 0 };
}
export function buyLoot(col, id) {
  if (!LOOT[id]) return { ok: false, why: txt('No such look') };
  if (col.owned[id]) return { ok: false, why: txt('You have it') };
  if (col.dust < DUST_PRICE) return { ok: false, why: txt('{n} dust for a look', { n: DUST_PRICE }) };
  col.dust -= DUST_PRICE; col.owned[id] = 1; return { ok: true };
}
export function winOwn(col, who) {
  const id = Object.keys(OWN).find((k) => OWN[k].who === who);
  if (!id || col.owned[id]) return null;
  col.owned[id] = 1; return id;
}
export const ownsGear = (col, piece) => !!GEAR[piece]?.gift || !!col?.owned?.[`gear-${piece}`];
const BEAST = { wyrm: txt('star wyrm'), maw: txt('void maw'), hive: txt('hive queen'), spider: txt('crystal spider'), watcher: 'watcher', kraken: 'kraken' };
export function gearFrom(piece, name = '') {
  if (OWN[`gear-${piece}`]) return txt('Beat a monster in the galaxy with {name} as your commander', { name });
  const L1 = LOOT[`gear-${piece}`];
  if (!L1) return txt('Join a Wing: it carries your crest');
  return txt('In treasures ({rarity}){more}', { rarity: txt(L1.rarity), more: L1.theme ? txt(', most often the {who}\'s', { who: BEAST[L1.theme] }) : '' });
}
// a mothership wears one look of each part (a halo, a pattern, sparks), a fleet a trail and a glow, a flagship a crown
export function wear(col, slot, id) {
  if (!WEAR[slot]) return { ok: false, why: txt('Not worn') };
  if (id == null) { col.worn[slot] = slot === 'flagship' ? null : []; return { ok: true }; }
  const L1 = LOOT[id];
  if (!L1 || L1.slot !== slot) return { ok: false, why: txt('Not for that') };
  if (!col.owned[id]) return { ok: false, why: txt('Not yours yet') };
  if (slot === 'flagship') { col.worn.flagship = col.worn.flagship === id ? null : id; return { ok: true }; }
  const list = col.worn[slot];
  if (list.includes(id)) col.worn[slot] = list.filter((x) => x !== id);   // tapped again: off
  else col.worn[slot] = [...list.filter((x) => LOOT[x].part !== L1.part), id];
  return { ok: true };
}
export function cleanCollection(c) {
  const out = newCollection();
  if (!c || typeof c !== 'object') return out;
  for (const [id, n] of Object.entries(c.owned ?? {})) if ((Object.hasOwn(LOOT, id) || Object.hasOwn(OWN, id)) && Number.isInteger(n) && n > 0) out.owned[id] = Math.min(n, 999);
  out.dust = Number.isInteger(c.dust) && c.dust > 0 ? Math.min(c.dust, 99999) : 0;
  for (const [k, n] of Object.entries(c.junk ?? {})) if (Object.hasOwn(JUNK, `junk-${k}`) && Number.isInteger(n) && n > 0) out.junk[k] = Math.min(n, 9999);
  for (const slot of ['mothership', 'fleet']) for (const id of Array.isArray(c.worn?.[slot]) ? c.worn[slot] : []) wear(out, slot, id);
  if (c.worn?.flagship) wear(out, 'flagship', c.worn.flagship);
  return out;
}
export const wingLooks = (col) => LOOT_IDS.filter((id) => LOOT[id].slot === 'wing' && col.owned[id]);
export function decoOf(col) {
  const of = (slot) => Object.fromEntries((col?.worn?.[slot] ?? []).filter((id) => LOOT[id]).map((id) => [LOOT[id].part, LOOT[id].col]));
  return { mothership: of('mothership'), flagship: col?.worn?.flagship && LOOT[col.worn.flagship] ? { crown: LOOT[col.worn.flagship].col } : {}, fleet: of('fleet') };
}
