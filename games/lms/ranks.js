// Last Man Standing: the ranks everybody and everything in Chill has: the ship, the crew, the ships (docs/lms/crew-gear.md, "Ranks").
// Phex: "add color codes for ranks and also add a rank system to ships and crew", "every rank upgrade (color) should be connected to
// something", "connected to a find or a mission": the level alone opens a promotion, the colour comes with what it asks for. Lists, so
// more can follow when there are more levels (Phex: "we will add more levels after the alpha").
//   RANK_AT[n]            the level rank n + 1 can begin at      RANKS[n]   { name, col (a mood's token), marks }
//   UPS[kind][n]          what the step to rank n + 2 asks for: { deed, n, text, luck }   kind: crew · ships · flags (flagships) · ship (the mothership)
//                         luck: with that chance each time it is done at once, and for certain after n times
//   kindOf(key)           a key is 'ship', 'dart', 'lance', 'ward', a flagship (FLAG_KEYS) or a character's id
//   rankOf(st, key)       1 to 5, of a staff (staff.js)           upOf(st, key, level)   { rank, at, open, n, of, text } of the next one; null: the last
//   addUp(st, key, level, deed, n, rand)   counts it, when that is what is asked for; true: promoted
//   cleanRanks(st, o, keys)
import { t as txt } from '../../ui/text.js';

export const RANK_AT = Object.freeze([1, 4, 7, 10, 13]);
const rank = (name, col, marks) => Object.freeze({ name, col, marks });
export const RANKS = Object.freeze([rank(txt('Rookie'), 'ink-muted', 1), rank(txt('Proven'), 'mood-mint', 2), rank(txt('Veteran'), 'mood-sky', 3), rank(txt('Elite'), 'mood-lilac', 4), rank(txt('Legend'), 'mood-amber', 5)]);
const SHIP_KEYS = ['dart', 'lance', 'ward'];
export const FLAG_KEYS = Object.freeze(['guard', 'jam', 'burst', 'shift', 'pierce']);
export const kindOf = (key) => (key === 'ship' ? 'ship' : SHIP_KEYS.includes(key) ? 'ships' : FLAG_KEYS.includes(key) ? 'flags' : 'crew');
// each character's own mission, done while they command or sit in a seat (choices)
const OWN = {
  warrior: ['hunter', 5, txt('Beat {n} monsters', { n: 5 })], 'punk-man': ['pirates', 25, txt('Shoot down {n} pirates', { n: 25 })], 'punk-woman': ['traveller', 10, txt('Jump to another system {n} times', { n: 10 })],
  mechanic: ['builder', 6, txt('Build or raise {n} structures', { n: 6 })], captain: ['pirates', 25, txt('Shoot down {n} pirates', { n: 25 })], raider: ['miner', 5000, txt('Bring home {n} resources', { n: 5000 })],
  'green-man': ['traveller', 10, txt('Jump to another system {n} times', { n: 10 })], 'femme-fatale': ['hunter', 8, txt('Beat {n} monsters', { n: 8 })], 'polar-bear': ['builder', 10, txt('Build or raise {n} structures', { n: 10 })],
  delinda: ['miner', 5000, txt('Bring home {n} resources', { n: 5000 })], doge: ['finder', 6, txt('Open {n} treasures', { n: 6 })],
};
const up = (deed, n, text, luck = 0) => Object.freeze({ deed, n, text, luck });
export const UPS = Object.freeze({
  crew: [up('talk', 1, txt('Talk with them')), (who) => up(...OWN[who]), up('lost', 6, txt('Find what they lost, in a treasure'), 0.25), up('wardenCmd', 1, txt('Beat a Warden with them as commander'))],
  ships: [up('win', 5, txt('Win {n} fights with them', { n: 5 })), up('print', 10, txt('Find their plans on a pirate'), 0.15), up('beast', 3, txt('Beat {n} monsters', { n: 3 })), up('warden', 1, txt('Beat a Warden with them'))],
  flags: [up('win', 5, txt('Win {n} fights led by it', { n: 5 })), up('beast', 1, txt('Beat a monster with it')), up('part', 6, txt('Find its missing part in a treasure'), 0.25), up('warden', 1, txt('Beat a Warden with it'))],
  ship: [up('builder', 3, txt('Build or raise {n} structures', { n: 3 })), up('restorer', 1, txt('Repair an ancient ruin')), up('traveller', 20, txt('Jump to another system {n} times', { n: 20 })), up('wardenTeam', 1, txt('Beat a Warden with a teammate'))],
});
export const rankOf = (st, key) => st?.rank?.[key] ?? 1;
export const rankAt = (level) => RANK_AT.filter((n) => level >= n).length;
const asks = (key, n) => { const q = UPS[kindOf(key)][n]; return typeof q === 'function' ? q(key) : q; };
export function upOf(st, key, level) {
  const r = rankOf(st, key), q = r < RANK_AT.length ? asks(key, r - 1) : null;
  return q && { rank: r + 1, at: RANK_AT[r], open: level >= RANK_AT[r], n: Math.min(q.n, st.up[key] ?? 0), of: q.n, text: q.text, deed: q.deed, luck: q.luck };
}
export function addUp(st, key, level, deed, n, rand = () => 1) {
  const q = upOf(st, key, level); if (!q?.open || q.deed !== deed || !(n > 0)) return false;
  st.up[key] = q.n + n; if (st.up[key] < q.of && !(q.luck && rand() < q.luck)) return false;
  delete st.up[key]; st.rank[key] = q.rank; return true;
}
export function cleanRanks(st, o, keys) {
  st.rank = {}; st.up = {};
  for (const k of keys) {
    const r = o?.rank?.[k], n = o?.up?.[k]; if (Number.isInteger(r) && r > 1 && r <= RANK_AT.length) st.rank[k] = r;
    if (Number.isFinite(n) && n > 0 && rankOf(st, k) < RANK_AT.length) st.up[k] = Math.min(Math.floor(n), asks(k, rankOf(st, k) - 1).n);
  }
  return st;
}
