// Last Man Standing: Wings, the rules both sides share (docs/lms/wings.md). Phex: "i want a clan concept.
// calling them wings"; "Wings need tags and names selected by them"; "it somehow doesnt make sense having
// wings in other teams". No DOM and nothing of Node's: the server (server/lms/wings.js) and the page use it.
//
//   WING                      the numbers (members, stewards, name and tag lengths, renames, reports)
//   wingName(s) / wingTag(s)  { ok, v } a cleaned name or tag, or { ok: false, why }
//                             old: true for one already in use (a saved copy): two letters and reserved ones stay
//   longTag(team, tag)        'M·SKYT': the tag as it is shown, the faction's letter first (Phex: "wings need their faction
//                             embedded when named short to stay unique"); a tag is unique inside its team only
//   badWord(s)                true when a name or tag holds a word on the filter list
//   crestOk(c)                a crest as the server keeps it: { bits, sym, a, b, shape } (else null)
//   crestGrid(c)              its 7 × 7 dots: 0 none, 1 colour a, 2 colour b (the middle dot)
//   wingLevel(points)         1 to 10 (choice: lv 2 at 50 points, then × 1.8 a level)
//   WING_POINTS               what earns points (choice)
//   hallTier(level, members)  0 none yet, 1 Outpost, 2 Hall, 3 Citadel, 4 Wonder

import { t as txt } from '../../ui/text.js';
import { LETTER } from './places.js';
export const WING = Object.freeze({
  minMembers: 3,      // a real Wing from 3 (choice); founded with 1
  maxMembers: 30,
  stewards: 3,        // besides the founder
  nameMin: 3, nameMax: 24,
  tagMin: 3, tagMax: 4,   // Phex: "i would suggest 3-4"; the faction's letter comes on top
  renameMs: 7 * 24 * 3600 * 1000,   // a new name or tag once a week; the old tag stays reserved as long
  reports: 3,         // reports from this many different teams hide a name
  applyMax: 20,       // waiting applications a Wing keeps
});

export const CREST_COLOURS = Object.freeze(['sky', 'mint', 'amber', 'coral', 'rose', 'lilac', 'peri', 'ink', 'soft']);   // brand colours (ui/brand.js)
export const CREST_SHAPES = Object.freeze(['disc', 'shield', 'hex']);

// ---- the filter: slurs and insults, checked with look-alike letters folded ----
const FOLD = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
export const fold = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[0134578@$!|]/g, (c) => FOLD[c]).replace(/(.)\1+/g, '$1');
// repeated letters count once ("niiice" = "nice"), so the lists are written that way too.
// whole words (short ones, so "Scunthorpe" style names pass) and anywhere (long, unmistakable ones)
const WORDS = new Set(['fag', 'fags', 'cunt', 'cunts', 'nazi', 'nazis', 'rape', 'raper', 'slut', 'whore', 'hure', 'fotze', 'wichser', 'spast', 'kike', 'spic', 'chink', 'gook', 'tranny', 'dyke', 'retard', 'retards', 'hitler', 'heil', 'neger', 'niger', 'pedo', 'paedo', 'nigga', 'niga', 'paki', 'coon', 'wetback', 'beaner', 'pussy', 'penis', 'porn', 'sex', 'shit', 'fuck', 'fick', 'arsch']);
const ANYWHERE = ['nigga', 'faggot', 'fagot', 'motherfuck', 'fucker', 'fucking', 'rapist', 'hitler', 'holocaust', 'swastika', 'hakenkreuz', 'kanake', 'schwuchtel', 'judensau', 'whitepower', 'whitepride', 'siegheil', 'retarded', 'molest'];
export function badWord(s) {
  const f = fold(s), words = f.split(/[^a-z]+/).filter(Boolean), joined = f.replace(/[^a-z]/g, '');
  return words.some((w) => WORDS.has(w)) || ANYWHERE.some((w) => joined.includes(fold(w)));
}

// the key two names clash by: case and look-alikes ignored
export const nameKey = (s) => fold(s).replace(/[^a-z0-9]/g, '');
// kept for the game's own Wings: the NPC army of the safe systems (Phex: "[TAG] The Aerie Guard") and the newcomers' home, Fledglings [FLDG]
export const FLEDGE_NAME = txt('Fledglings'), FLEDGE_TAG = 'FLDG', TAG_KEPT = new Set(['TAG', FLEDGE_TAG]);   // the game's own Wings: The Aerie Guard (guard.js) and the Fledglings, everyone without a Wing
export const FLEDGE_CREST = Object.freeze({ bits: [7, 10, 11, 14, 15, 16, 18, 19, 21, 22, 23].reduce((n, i) => n | (1 << i), 0), sym: 1, a: 'ink', b: 'peri', shape: 'disc' });   // an egg in its nest
const NAME_KEPT = new Set(['The Aerie Guard', 'Aerie Guard', 'Fledglings'].map((s) => nameKey(s)));
// no control or invisible characters, letters of any script, digits, spaces, - and '
export function wingName(v, { old = false } = {}) {
  if (typeof v !== 'string') return { ok: false, why: txt('Give your Wing a name') };
  const s = v.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < WING.nameMin || s.length > WING.nameMax) return { ok: false, why: txt('A name has {nameMin} to {nameMax} letters', { nameMin: WING.nameMin, nameMax: WING.nameMax }) };
  if (!/^[\p{L}\p{N}][\p{L}\p{N} '-]*$/u.test(s)) return { ok: false, why: txt('Letters, digits, spaces, - and \' only') };
  if (badWord(s)) return { ok: false, why: txt('Pick another name') };
  if (!old && NAME_KEPT.has(nameKey(s))) return { ok: false, why: txt('That name is taken') };
  return { ok: true, v: s };
}
// tags that are hate symbols as letters or numbers
const TAG_BAD = new Set(['SS', 'SA', 'SD', 'KKK', 'HJ', 'HH', '88', '18', '14', '1488', '1418', 'NSDA', 'AH', 'WP', 'ACAB']);
export const longTag = (team, tag) => (tag && LETTER[team] ? `${LETTER[team]}·${tag}` : tag ?? '');
export function wingTag(v, { old = false } = {}) {
  if (typeof v !== 'string') return { ok: false, why: txt('Give your Wing a tag') };
  const s = v.trim().toUpperCase();
  if (s.length < (old ? 2 : WING.tagMin) || s.length > WING.tagMax) return { ok: false, why: txt('A tag has {tagMin} to {tagMax} letters', { tagMin: WING.tagMin, tagMax: WING.tagMax }) };
  if (!/^[A-Z0-9]+$/.test(s)) return { ok: false, why: txt('A tag is capital letters and digits') };
  if (TAG_BAD.has(s) || badWord(s)) return { ok: false, why: txt('Pick another tag') };
  if (!old && TAG_KEPT.has(s)) return { ok: false, why: txt('That tag is taken') };
  return { ok: true, v: s };
}

// ---- the crest: 7 × 7 dots, mirrored; bits hold the left half (4 columns × 7 rows, 28 bits) or a quarter (4 × 4) ----
export function crestOk(c) {
  if (!c || typeof c !== 'object') return null;
  const sym = c.sym === 2 ? 2 : 1, max = sym === 2 ? 2 ** 16 : 2 ** 28;
  if (!Number.isInteger(c.bits) || c.bits < 0 || c.bits >= max) return null;
  if (!CREST_COLOURS.includes(c.a) || !CREST_COLOURS.includes(c.b) || !CREST_SHAPES.includes(c.shape)) return null;
  return { bits: c.bits, sym, a: c.a, b: c.b, shape: c.shape };
}
export function crestGrid(c) {
  const g = [...Array(7)].map(() => Array(7).fill(0));
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const sx = Math.min(x, 6 - x), sy = c.sym === 2 ? Math.min(y, 6 - y) : y, bit = sy * 4 + sx;
    if (Math.hypot(x - 3, y - 3) < 3.4 && (c.bits >>> bit) & 1) g[y][x] = 1;
  }
  g[3][3] = 2;
  return g;
}
// a cell (x, y) tapped: the bit it and its mirrors share
export const crestBit = (c, x, y) => (c.sym === 2 ? Math.min(y, 6 - y) : y) * 4 + Math.min(x, 6 - x);
// a crest from a number (a new Wing starts with one)
export function crestFrom(seed) {
  let h = (seed >>> 0) || 1; const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  const sym = r() < 0.5 ? 1 : 2; let bits = 0;
  for (let i = 0; i < (sym === 2 ? 16 : 28); i++) if (r() < 0.5) bits |= 1 << i;
  return { bits: bits >>> 0, sym, a: CREST_COLOURS[Math.floor(r() * 7)], b: CREST_COLOURS[Math.floor(r() * CREST_COLOURS.length)], shape: CREST_SHAPES[Math.floor(r() * 3)] };
}

// ---- levels ----
export const WING_POINTS = Object.freeze({ prizeDay: 10, msBeaten: 2, coreGuard: 25, vault: 100, rift: 20, found: 1, built: 1 });
export function wingLevel(points) {
  let lv = 1, need = 50;
  while (lv < 10 && points >= need) { lv++; need = Math.round(need * 1.8); }
  return lv;
}
export const levelAt = (lv) => { let need = 0, next = 50; for (let l = 1; l < lv; l++) { need = next; next = Math.round(next * 1.8); } return need; };
export const hallTier = (level, members) => (members < WING.minMembers ? 0 : level >= 9 ? 4 : level >= 6 ? 3 : level >= 3 ? 2 : 1);
