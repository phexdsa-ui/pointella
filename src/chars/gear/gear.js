// What the characters can wear and the colours they can take (docs/gear.md). Data only; wear.js puts it on.
// Looks only: nothing here changes a rule of any game.
//   GEAR[id]     { name, slot, icon, only?, model?, size, sink }
//                only: the characters whose signature piece it is (nobody else can wear it)
//                model: its file in src/chars/gear/models/ (none: drawn in dots by wear.js)
//                size: its width against the shoulders' (between the two arm joints)
//                sink: how far it sits into the back, in world units (a character is about 10 tall)
//   FIT[who]     { [slot]: { up, out, size } } a nudge for one character: world units, and a factor
//   SCHEMES[id]  { name, dot, suit, trim, glow } (null: the character's own colours)
//   GLOWS[id]    { name, dot }  the glow on its own; 'scheme' follows the scheme
//   gearFor(who), canWear(who, id), cleanOutfit(who, outfit)
import { BRAND } from '../../../ui/brand.js';
import { PAINT } from './paint.js';

export const SLOTS = Object.freeze(['head', 'shoulders', 'back', 'hand', 'beside']);
export const GEAR = Object.freeze({
  visor: Object.freeze({ name: 'Dot visor', slot: 'head', icon: 'visor' }),
  jet: Object.freeze({ name: 'Jetpack', slot: 'back', icon: 'jetpack', model: 'jetpack.glb', size: 0.95, sink: 0.06 }),
  amp: Object.freeze({ name: 'Loudmouth', slot: 'back', icon: 'amp', only: Object.freeze(['punk-man']), model: 'amp.glb', size: 1.1, sink: 0.06 }),
});
export const FIT = Object.freeze({ 'polar-bear': Object.freeze({ back: Object.freeze({ up: -0.6, out: -0.25, size: 0.8 }) }) });

const C = BRAND.color;
export const SCHEMES = Object.freeze({
  original: Object.freeze({ name: 'Original', dot: C['ink-muted'], suit: null, trim: null, glow: null }),
  ember: Object.freeze({ name: 'Ember', dot: '#c8502a', suit: '#8a3a22', trim: '#a86a2c', glow: C['mood-amber'] }),
  moss: Object.freeze({ name: 'Moss', dot: '#5f8a46', suit: '#46603a', trim: '#b8a468', glow: C['mood-mint'] }),
  frost: Object.freeze({ name: 'Frost', dot: '#b4cbe6', suit: '#a9bfd8', trim: '#e6eef8', glow: C['mood-sky'] }),
  royal: Object.freeze({ name: 'Royal', dot: '#7a4fc0', suit: '#50367c', trim: '#c9a24e', glow: C['mood-lilac'] }),
  rose: Object.freeze({ name: 'Rose', dot: '#c2457f', suit: '#8c3a5e', trim: '#e0aec0', glow: C['mood-rose'] }),
});
export const GLOWS = Object.freeze({
  scheme: Object.freeze({ name: 'As the suit', dot: null }),
  ...Object.fromEntries(['rose', 'coral', 'amber', 'mint', 'sky', 'lilac'].map((k) => [k, Object.freeze({ name: k[0].toUpperCase() + k.slice(1), dot: C[`mood-${k}`] })])),
});

export const canDress = (who) => who in PAINT; // the characters with a colour map (bake-paint.mjs), for now
export const canWear = (who, id) => canDress(who) && !!GEAR[id] && (!GEAR[id].only || GEAR[id].only.includes(who));
export const gearFor = (who) => Object.keys(GEAR).filter((id) => canWear(who, id));
// an outfit from a link or the phone's storage: only what exists and fits, one piece a slot
export function cleanOutfit(who, o) {
  const gear = [], slots = new Set();
  for (const id of Array.isArray(o?.gear) ? o.gear : []) if (canWear(who, id) && !slots.has(GEAR[id].slot)) { slots.add(GEAR[id].slot); gear.push(id); }
  const has = (T, k) => typeof k === 'string' && Object.hasOwn(T, k);
  return { gear, scheme: canDress(who) && has(SCHEMES, o?.scheme) ? o.scheme : 'original', glow: canDress(who) && has(GLOWS, o?.glow) ? o.glow : 'scheme' };
}
// a tap on a piece: on, or off again; another piece in its slot goes
export function toggleGear(who, outfit, id) {
  if (!canWear(who, id)) return outfit;
  const gear = outfit.gear.includes(id) ? outfit.gear.filter((x) => x !== id) : [...outfit.gear.filter((x) => GEAR[x].slot !== GEAR[id].slot), id];
  return { ...outfit, gear };
}
