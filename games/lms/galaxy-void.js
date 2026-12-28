// What lies in the void of a shaped galaxy (docs/galaxy-designer.md): gas, remnants, clusters, rocks, a comet, lone worlds. Scenery
// only, no rule of the game knows it. No DOM.
//
//   VOID                     the kinds: name, its size as it comes (a share of the galaxy, as places are), its tint
//   voidOf(base)             what a generated galaxy has there, always the same for a seed
//   thingsOf(base, shape)    what this galaxy has: shape.void once a person changed something there, else voidOf
//   tidyThing(x)             a clean one from anything, or null
//   addThing, changeThing, removeThing    each gives a new shape
//
//   a thing: { kind, at: [x, y], size, turn, tint, seed, name, story, by }   tint: a share of the colour wheel, 0..1
import { galaxyRand } from './galaxy.js';

export const VOID = Object.freeze({
  cloud: { name: 'Gas cloud', size: 0.17, tint: 0.62 }, remnant: { name: 'Burst star', size: 0.1, tint: 0.03 }, cluster: { name: 'Star cluster', size: 0.065, tint: 0.58 }, rocks: { name: 'Rock field', size: 0.085, tint: 0.08 },
  comet: { name: 'Great comet', size: 0.1, tint: 0.53 }, rogue: { name: 'Lone giant', size: 0.05, tint: 0.09 }, hole: { name: 'Dark hole', size: 0.06, tint: 0.07 }, wreck: { name: 'Broken ring', size: 0.055, tint: 0.12 },
});
export const VOID_LIMITS = Object.freeze({ things: 80, size: [0.02, 0.32], edge: 1.4, name: 24, story: 2000 });
const num = (v) => typeof v === 'number' && Number.isFinite(v), hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), round = (v) => Math.round(v * 1e4) / 1e4;
const words = (v, n) => (typeof v === 'string' && v.trim() ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, n) : undefined);

export function tidyThing(x) {
  if (!x || typeof x !== 'object' || !Object.hasOwn(VOID, x.kind) || !Array.isArray(x.at) || x.at.length !== 2 || !x.at.every(num)) return null;
  const K = VOID[x.kind], o = { ...x, at: x.at.map((v) => round(hold(v, -VOID_LIMITS.edge, VOID_LIMITS.edge))), size: round(hold(num(x.size) ? x.size : K.size, ...VOID_LIMITS.size)), turn: num(x.turn) ? round(x.turn) : 0, tint: round(num(x.tint) ? ((x.tint % 1) + 1) % 1 : K.tint), seed: Number.isInteger(x.seed) && x.seed > 0 && x.seed < 2147483647 ? x.seed : 7 };
  for (const [k, n] of [['name', VOID_LIMITS.name], ['story', VOID_LIMITS.story]]) { const w = words(x[k], n); if (w) o[k] = k === 'name' ? w.trim() : w; else delete o[k]; }
  if (x.by !== 'ai' && x.by !== 'person') delete o.by; return o;
}
export const tidyVoid = (list) => list.slice(0, VOID_LIMITS.things).map(tidyThing).filter(Boolean);

const made = new WeakMap(), ORDER = ['cloud', 'cloud', 'cloud', 'cloud', 'cloud', 'remnant', 'cluster', 'rogue', 'rocks', 'comet', 'hole', 'cluster', 'rocks', 'wreck', 'remnant', 'cluster', 'cloud', 'cloud'];
export function voidOf(base) {
  if (made.has(base)) return made.get(base);
  const rand = galaxyRand((Math.imul(base.seed, 69621) + 11) >>> 0), S = base.systems, full = S.map((s) => [s.x, s.y]), out = [];
  for (const [a, b] of base.lanes) for (let q = 1, n = Math.ceil(Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) / 0.05); q < n; q++) full.push([S[a].x + (S[b].x - S[a].x) * q / n, S[a].y + (S[b].y - S[a].y) * q / n]);
  for (const kind of ORDER) { // each one where the void is widest, rather between the islands than outside, seen from the systems, the lanes and what lies there already
    const K = VOID[kind], own = kind === 'cloud' ? 0.45 : 1; let best = null, room = -Infinity;
    for (let i = 0; i < 170; i++) {
      const x = rand() * 2.3 - 1.15, y = rand() * 2.3 - 1.15; if (x * x + y * y > 1.3) continue;
      let d = Infinity; for (const [u, v] of full) d = Math.min(d, Math.hypot(u - x, v - y) - K.size * own); for (const o of out) d = Math.min(d, (Math.hypot(o.at[0] - x, o.at[1] - y) - (o.size + K.size) * 0.8) * 0.8);
      d = Math.min(d, 0.05) + rand() * 0.035 - Math.max(0, Math.hypot(x, y) - 0.75) * 0.12; if (d > room) { room = d; best = [x, y]; }
    }
    out.push(tidyThing({ kind, at: best, size: K.size * (0.75 + rand() * 0.55), turn: rand() * 6.28, tint: K.tint + (rand() - 0.5) * (kind === 'cloud' ? 0.7 : 0.12), seed: 1 + Math.floor(rand() * 2147483000) }));
  }
  made.set(base, Object.freeze(out)); return out;
}
export const thingsOf = (base, shape) => shape.void ?? voidOf(base);

const withVoid = (shape, list) => ({ ...shape, void: list });
export function addThing(base, shape, kind, at, more = {}) {
  const list = thingsOf(base, shape); if (list.length >= VOID_LIMITS.things) return null;
  const seed = 1 + Math.floor(galaxyRand((Math.imul(list.length + 1, 40503) + base.seed * 77 + (list.at(-1)?.seed ?? 0)) >>> 0)() * 2147483000), o = tidyThing({ by: 'person', ...more, kind, at, seed });
  return o && { shape: withVoid(shape, [...list, o]), id: list.length };
}
export function changeThing(base, shape, id, set, by = 'person') {
  return withVoid(shape, thingsOf(base, shape).map((o, i) => (i === id ? tidyThing({ ...o, ...set, by }) ?? o : o)));
}
export const removeThing = (base, shape, id) => withVoid(shape, thingsOf(base, shape).filter((_, i) => i !== id));
