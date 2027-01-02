// What the characters can wear and the colours they can take (docs/gear.md). Data only; wear.js puts it on.
// Looks only: nothing here changes a rule of any game.
//   GEAR[id]     { name, slot, icon, only?, model?, ... }
//                only: the characters whose signature piece it is (nobody else can wear it)
//                model: its file in src/chars/gear/models/ (none: drawn by pieces.js)
//                lamp, all: how its lights shine (pieces.js, `lights`)
//                handle: [r, y]: a bow of steel over it; lens: [x, y, z, r] in the model: a disc of amber dots there
//                size: against the shoulders' width (back, shoulders, beside), the face's (head), the height (hand)
//                sink: how far it sits into the back, plate: how much of it lies on the back; up, out, lean, at, grip,
//                tilt, turn, hang: where it goes (pieces.js, PLACE)
//                gift: everyone has it from the start, also in Last Man Standing (games/lms/treasure.js)
//   FIT[who]     { [slot or piece]: { up, out, size, only } } a nudge for one character: world units (a character is
//                about 10 tall), and a factor; only: one shoulder, 'L' or 'R'
//   LIMITS[who]  the slots a character has, when not all
//   SCHEMES[id]  { name, dot, suit, trim, glow } (null: the character's own colours)
//   GLOWS[id]    { name, dot }  the glow on its own; 'scheme' follows the scheme
//   gearFor(who), slotsOf(who), canWear(who, id), cleanOutfit(who, outfit)
import { BRAND } from '../../../ui/brand.js';
import { PAINT } from './paint.js';
import { t as txt } from '../../../ui/text.js';

export const SLOTS = Object.freeze(['head', 'shoulders', 'back', 'hand', 'beside']);
export const SLOT_TABS = Object.freeze({ head: [txt('Head'), 'crown'], shoulders: [txt('Shoulders'), 'steelpad'], back: [txt('Back'), 'jetpack'], hand: [txt('Hand'), 'lightblade'], beside: [txt('Beside'), 'hivedrone'] }); // word and icon
const only = (...who) => Object.freeze(who), piece = (name, slot, icon, more = {}) => Object.freeze({ name, slot, icon, ...more });
export const GEAR = Object.freeze({
  // for everyone
  visor: piece(txt('Dot visor'), 'head', 'visor'),
  crown: piece(txt('Crystal crown'), 'head', 'crown', { model: 'crown.glb', size: 1.5, at: [0, 0.75, -0.7], lean: 0.12, all: true }),
  steel: piece(txt('Steel pads'), 'shoulders', 'steelpad', { model: 'steel.glb', size: 0.56, up: -0.2, out: 0.12 }),
  scale: piece(txt('Scale pads'), 'shoulders', 'scalepad', { model: 'scale.glb', size: 0.56, up: -0.2, out: 0.12 }),
  jaw: piece(txt('Jaw pads'), 'shoulders', 'jawpad', { size: 0.56, up: -0.2, out: 0.12 }),
  jet: piece(txt('Jetpack'), 'back', 'jetpack', { model: 'jetpack.glb', size: 0.95, sink: 0.06 }),
  kraken: piece(txt('Kraken arms'), 'back', 'krakenarms', { model: 'kraken.glb', size: 2.1, sink: 0.1, plate: 0.35, up: 0.1, lamp: Object.freeze([285, 335]) }),
  banner: piece(txt('Wing banner'), 'back', 'wingbanner'),
  blade: piece(txt('Light blade'), 'hand', 'lightblade', { size: 0.5, tilt: 50 }),
  lantern: piece(txt('Lantern'), 'hand', 'lantern', { model: 'lantern.glb', size: 0.17, grip: 0.55, handle: Object.freeze([0.2, 0.35]), hang: true, lamp: 'white' }),
  eye: piece(txt('Watcher\'s eye'), 'beside', 'watchereye', { size: 0.4 }),
  bee: piece(txt('Hive drone'), 'beside', 'hivedrone', { model: 'bee.glb', size: 0.7, lens: Object.freeze([0.02, -0.03, 0.27, 0.08]) }),
  // the Christmas set, for everyone (christmas.js)
  santa: piece(txt('Santa hat'), 'head', 'santahat', { gift: true }),
  fir: piece(txt('Fir pads'), 'shoulders', 'firpad', { gift: true, size: 0.56, up: -0.02, out: 0.1 }),
  sack: piece(txt('Sack of presents'), 'back', 'giftsack', { gift: true, size: 1.05, sink: 0.1, plate: 0.6 }),
  cane: piece(txt('Candy cane'), 'hand', 'candycane', { gift: true, size: 0.42, grip: -0.24, tilt: 40 }),
  reindeer: piece(txt('Little reindeer'), 'beside', 'reindeer', { gift: true, size: 0.62 }),
  // one character's own
  amp: piece(txt('Loudmouth'), 'back', 'amp', { only: only('punk-man'), model: 'amp.glb', size: 1.1, sink: 0.06 }),
  torque: piece(txt('Big Torque'), 'hand', 'torque', { only: only('mechanic'), model: 'torque.glb', size: 0.6, grip: 0.12, tilt: 55 }),
  boards: piece(txt('Admiral\'s boards'), 'shoulders', 'boards', { only: only('captain'), size: 0.5, up: -0.02, out: -0.02, lean: 0.34 }),
  farsight: piece(txt('Farsight'), 'head', 'farsight', { only: only('raider'), model: 'farsight.glb', size: 0.42, at: [0.24, 0, -0.13] }),
  spikes: piece(txt('Keep Away'), 'shoulders', 'spikes', { only: only('punk-woman'), model: 'spikes.glb', size: 0.7, up: -0.12, out: 0.08 }),
  lastword: piece(txt('Last Word'), 'hand', 'lastword', { only: only('femme-fatale'), model: 'lastword.glb', size: 0.2, grip: -0.3, tilt: 90 }),
  barrel: piece(txt('Honigfass'), 'back', 'barrel', { only: only('polar-bear'), model: 'barrel.glb', size: 1, sink: 0.1, lamp: 'none', lens: Object.freeze([0, 0.02, -0.56, 0.15]) }),
  mindcrown: piece(txt('Mindcrown'), 'head', 'mindcrown', { only: only('delinda') }),
  sunburst: piece(txt('Sunburst'), 'head', 'sunburst', { only: only('warrior') }),
  moon: piece(txt('To the Moon'), 'back', 'tothemoon', { only: only('doge') }),
  cell: piece(txt('Failsafe cell'), 'back', 'failsafe', { only: only('green-man'), model: 'cell.glb', size: 0.5, sink: 0.06, lamp: 'glass' }),
});
export const FIT = Object.freeze({
  mechanic: Object.freeze({ santa: Object.freeze({ size: 1.08 }) }), // over her curls
  'polar-bear': Object.freeze({ back: Object.freeze({ up: -0.6, out: -0.25, size: 0.8 }), shoulders: Object.freeze({ only: 'L' }), crown: Object.freeze({ size: 1.45, up: -0.35 }), kraken: Object.freeze({ up: 0, out: 0, size: 0.8 }), santa: Object.freeze({ up: -0.15 }) }), // the mechanical arm is on the other side
  doge: Object.freeze({ visor: Object.freeze({ size: 1.2 }), back: Object.freeze({ up: -0.25, out: -0.2 }), kraken: Object.freeze({ out: -0.45 }) }), // under his hood
  delinda: Object.freeze({ back: Object.freeze({ out: -0.35 }) }), // not out over her braid
});
export const LIMITS = Object.freeze({ warrior: Object.freeze(['head', 'back', 'hand', 'beside']) }); // his own gold plates are on his shoulders

const C = BRAND.color;
export const SCHEMES = Object.freeze({
  original: Object.freeze({ name: txt('Original'), dot: C['ink-muted'], suit: null, trim: null, glow: null }),
  ember: Object.freeze({ name: txt('Ember'), dot: '#c8502a', suit: '#8a3a22', trim: '#a86a2c', glow: C['mood-amber'] }),
  moss: Object.freeze({ name: txt('Moss'), dot: '#5f8a46', suit: '#46603a', trim: '#b8a468', glow: C['mood-mint'] }),
  frost: Object.freeze({ name: txt('Frost'), dot: '#b4cbe6', suit: '#a9bfd8', trim: '#e6eef8', glow: C['mood-sky'] }),
  royal: Object.freeze({ name: txt('Royal'), dot: '#7a4fc0', suit: '#50367c', trim: '#c9a24e', glow: C['mood-lilac'] }),
  christmas: Object.freeze({ name: txt('Christmas'), dot: '#c4141f', suit: '#a3161f', trim: '#f2ece2', glow: C['mood-amber'] }),
  rose: Object.freeze({ name: 'Rose', dot: '#c2457f', suit: '#8c3a5e', trim: '#e0aec0', glow: C['mood-rose'] }),
});
export const GLOWS = Object.freeze({
  scheme: Object.freeze({ name: txt('As the suit'), dot: null }),
  ...Object.fromEntries(['rose', 'coral', 'amber', 'mint', 'sky', 'lilac'].map((k) => [k, Object.freeze({ name: k[0].toUpperCase() + k.slice(1), dot: C[`mood-${k}`] })])),
});

export const canDress = (who) => who in PAINT || who === 'green-man'; // a colour map (bake-paint.mjs); Jade's dots take the colours themselves (dots.js)
export const canWear = (who, id) => canDress(who) && !!GEAR[id] && (!GEAR[id].only || GEAR[id].only.includes(who)) && (LIMITS[who] ?? SLOTS).includes(GEAR[id].slot);
export const gearFor = (who) => Object.keys(GEAR).filter((id) => canWear(who, id));
export const slotsOf = (who) => SLOTS.filter((s) => gearFor(who).some((id) => GEAR[id].slot === s));
// an outfit from a link or the phone's storage: only what exists and fits, one piece a slot
export function cleanOutfit(who, o) {
  const gear = [], slots = new Set();
  for (const id of Array.isArray(o?.gear) ? o.gear : []) if (canWear(who, id) && !slots.has(GEAR[id].slot)) { slots.add(GEAR[id].slot); gear.push(id); }
  const has = (T, k) => typeof k === 'string' && Object.hasOwn(T, k);
  return { gear, scheme: canDress(who) && has(SCHEMES, o?.scheme) ? o.scheme : 'original', glow: canDress(who) && has(GLOWS, o?.glow) ? o.glow : 'scheme' };
}
export const bare = (o) => !o?.gear?.length && (o?.scheme ?? 'original') === 'original' && (o?.glow ?? 'scheme') === 'scheme'; // nothing of it put on: someone comes in what they wear every day
// a tap on a piece: on, or off again; another piece in its slot goes
export function toggleGear(who, outfit, id) {
  if (!canWear(who, id)) return outfit;
  const gear = outfit.gear.includes(id) ? outfit.gear.filter((x) => x !== id) : [...outfit.gear.filter((x) => GEAR[x].slot !== GEAR[id].slot), id];
  return { ...outfit, gear };
}
