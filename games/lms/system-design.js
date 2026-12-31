// Last Man Standing: one star system shaped by hand (games/system-designer.html, docs/system-designer.md). No DOM.
// Nothing in the game reads this yet: it is what the tool works on, saves and checks.
//
//   systemFrom(gal, id)      a galaxy system exactly as the game makes it today, as a design (the start of every change)
//   tidySystem(x)            any object made safe: only what a design may hold, inside LIMITS; null when it is none
//   placesAt(design, T)      where everything is at game time T, in the world's units: { id: { x, y, r } }
//   checkSystem(design, s)   what is wrong with it, by the game's own numbers: [{ how: 'wrong' | 'look', what, at, fix? }];
//                            s: { zone, aerie, hall, own, fair } of the system, for what its zone allows
//   fixed(design, finding)   the design with that one thing put right
//   changesOf(was, now)      in words, what differs: [{ id, what }]
//   briefFor(design, s, wish) the text for an AI: rules, format, the system, what the person wants
//   readAnswer(text)         the design in an AI's answer, or null
//
// A design: { star: { kind, size }, nebula, sky, planets, belts, things, stories }
//   nebula   true: a haze of soft dots over it;  sky  { kind, seed, ... }: the space behind it (system-looks.js SKIES)
//   planets  [{ id, name, look, r, orb, at, lap, ringed, moons: [{ id, look, r, d, at, lap }] }]
//            r and d: world units of the chill world (R below); orb: share of its radius; at: where on its way at T = 0, 0..1;
//            lap: minutes for a round, below 0 the other way
//   comet    { at, turn, kind?, size?, tail?, a?, e?, lap? }: where on its way it starts, how that way lies, what it is (COMETS), and
//            its form (COMET_FORM): how large, how long a tail, half its way's length, how egg-shaped that is, minutes a round
//   belts    [{ id, orb, turn?, kind?, wide?, full?, ... }]   kind: what it is made of (BELTS); its form (BELT_FORM): how wide, full, high,
//            how large its rocks, how bunched, how many gaps and how large, how it leans (degrees) and which way. What is not there is as
//            the game makes it; beltOf and cometOf give all of it. The first is the main belt: two bands of rocks with gaps that turn (turn: where they start), or
//            shape and seed: another shape (belt-shapes.js);
//            the others are loose rings of rocks
//   things   [{ id, what, on, ... }]   what: a key of THINGS. on: a planet's or moon's id, 'comet', 'belt' (with at) or
//            'open' (with orb and at)
//   Anything may carry story (text) and by ('person' | 'ai': who touched it last).
import { buildSystem, BELT, COMET, STAR_KIND, SUN, TAU, cos, sin } from './system.js';
import { planOf } from './system-plan.js';
import { MONSTERS, TYPES, createGame, mapFor, rng } from './rules.js';
import { SPECIALS, STARS } from './galaxy.js';
import { SHAPES } from './belt-shapes.js';
import { SKIES, SKY_FORM, SKY_SEEDS, skyFor, tidySky } from './system-looks.js';
import { ZONE_PLAY, SPECIAL_PLAY } from './zones.js';

export const SEATS = 10;   // a team, as on the server: it decides the world's size
export const R = mapFor(SEATS).R;
const K = R / 7590;
export const LOOKS = Object.freeze({ mint: 'Green world', sky: 'Ice world', coral: 'Lava world', amber: 'Desert world', peri: 'Storm giant', lilac: 'Violet world', rose: 'Rose world', ink: 'Pale rock' });
// what can sit somewhere. icon: docs/icons.md; kind: the shelf it lies on
export const THINGS = Object.freeze({
  ore: { kind: 'res', title: 'Ore', icon: 'ore', likes: 'belt', about: 'Fleets mine it for building' },
  ice: { kind: 'res', title: 'Ice', icon: 'ice', likes: 'moon', about: 'Fleets mine it for coolant and stations' },
  gas: { kind: 'res', title: 'Gas', icon: 'gas', likes: 'ringed', about: 'Drawn from a planet\'s ring' },
  energy: { kind: 'res', title: 'Energy', icon: 'energy', likes: 'sun', about: 'Gathered close to the star' },
  crystal: { kind: 'res', title: 'Crystal', icon: 'crystal', likes: 'planet', rare: true, about: 'Rare: battle zones, wilds, core and ruins' },
  antimatter: { kind: 'res', title: 'Antimatter', icon: 'antimatter', likes: 'sun', rare: true, about: 'The rarest: only in the core' },
  ...Object.fromEntries(Object.values(MONSTERS).map((m) => [m.id, { kind: 'lair', title: m.name, icon: 'monster', likes: m.id === 'hive' ? 'belt' : 'planet', about: m.about }])),
  mod: { kind: 'find', title: 'Modifier', icon: 'modifier', likes: 'planet', about: 'A second flagship power for 90 seconds' },
  fortify: { kind: 'find', title: 'Fortify', icon: 'fortify', likes: 'moon', about: 'One more fortify charge' },
  haven: { kind: 'place', title: 'Pirate haven', icon: 'pirates', likes: 'open', about: 'Raids twice as often' },
  nest: { kind: 'place', title: 'Monster nest', icon: 'danger', likes: 'open', about: 'Half as many monsters again' },
  graveyard: { kind: 'place', title: 'Ship graveyard', icon: 'ships', likes: 'open', about: 'Wrecks to salvage for ore' },
  wormhole: { kind: 'place', title: 'Wormhole', icon: 'rift', likes: 'open', about: 'Does nothing in the game yet' },
  comets: { kind: 'place', title: 'Comet storm', icon: 'orbit', likes: 'comet', about: 'More ice and energy on the comet' },
  ruin: { kind: 'place', title: 'Ancient ruin', icon: 'ruin', likes: 'open', about: 'An old cache with crystal' },
});
// what a belt can be made of, and the comet: how they look is in system-space.js
export const BELTS = Object.freeze({ stone: 'Stone', ice: 'Ice', iron: 'Iron', crystal: 'Crystal', ember: 'Ember', wreck: 'Wreck', dust: 'Dust' });
export const COMETS = Object.freeze({ ice: 'Ice comet', ember: 'Fire comet', venom: 'Green comet', twin: 'Broken comet', stone: 'Asteroid', iron: 'Iron asteroid', crystal: 'Crystal asteroid' });
// how each can be shaped: [least, most, as the game makes it]
export const BELT_FORM = Object.freeze({ wide: [0.4, 2.5, 1], full: [0.15, 3, 1], size: [0.4, 2.5, 1], high: [0, 4, 1], clump: [0, 1, 0], gaps: [0, 8, 0], gap: [0.4, 3, 1], lean: [0, 15, 0], to: [0, 1, 0] });
export const COMET_FORM = Object.freeze({ size: [0.5, 5, 1], tail: [0, 3, 1], a: [0.2, 0.9, COMET.a], e: [0, 0.85, COMET.e], lap: [6, 400, COMET.lap] });
const MAIN_GAPS = BELT.outer.gaps;   // of the main belt's bands; as the game makes it the inner one has one more
const formOf = (F, x) => Object.fromEntries(Object.entries(F).map(([k, l]) => [k, x[k] ?? l[2]]));
export const beltOf = (b, main) => ({ ...b, kind: b.kind ?? 'stone', ...formOf(BELT_FORM, b), gaps: b.gaps ?? (main ? MAIN_GAPS : 0) });
export const cometOf = (c) => ({ ...c, kind: c.kind ?? 'ice', ...formOf(COMET_FORM, c) });
export const LIMITS = Object.freeze({ planets: 9, moons: 4, belts: 4, things: 60, name: 24, story: 1200, starSize: [0.5, 1.8], r: [90, 650], moonR: [30, 110], d: [150, 1600], orb: [0.1, 0.97], lap: [4, 400], moonLap: [1, 40] });
export const LAIRS = Object.keys(MONSTERS), RARE = ['crystal', 'antimatter'];

const clamp = (x, [lo, hi], or = lo) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : or), turn = (x) => (Number.isFinite(x) ? x - Math.floor(x) : 0), tidyNo = (x) => Math.round(x * 1e6) / 1e6;
const words = (x, n) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, n) : '');
const lapOf = (x, lim, or) => { const v = Number.isFinite(x) && x !== 0 ? x : or; return tidyNo(Math.sign(v) * clamp(Math.abs(v), lim)); };
// only what differs from the game's own: so a system nobody touched stays the same, and old files too
const shaped = (F, x, usual = {}) => Object.fromEntries(Object.entries(F).flatMap(([k, l]) => { if (!Number.isFinite(x[k])) return []; const v = k === 'to' ? tidyNo(turn(x[k])) : k === 'gaps' ? Math.round(clamp(x[k], l)) : k === 'lap' ? lapOf(x[k], l, l[2]) : tidyNo(clamp(x[k], l)); return v === (usual[k] ?? l[2]) ? [] : [[k, v]]; }));
const kindOf = (l, k, usual) => (typeof k === 'string' && k !== usual && Object.hasOwn(l, k) ? { kind: k } : {});
const notes = (x) => ({ ...(words(x.story, LIMITS.story).trim() && { story: words(x.story, LIMITS.story) }), ...(['person', 'ai'].includes(x.by) && { by: x.by }) });
const idOk = (x) => typeof x === 'string' && /^[a-z][a-z0-9-]{0,15}$/.test(x) && !['comet', 'belt', 'open', 'sun', 'sky', 'system'].includes(x);

const beltForm = (b, main) => { const { lean, to, ...rest } = shaped(BELT_FORM, b, { gaps: main ? MAIN_GAPS : 0 }); return main || !lean ? rest : { ...rest, lean, ...(to && { to }) }; };   // the main belt lies flat: fleets fly through it
export function tidySystem(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.planets)) return null;
  const used = new Set(), id = (want, head) => { let k = idOk(want) && !used.has(want) ? want : null; for (let i = 1; !k; i++) if (!used.has(head + i)) k = head + i; used.add(k); return k; };
  const list = (l, n) => (Array.isArray(l) ? l.filter((o) => o && typeof o === 'object').slice(0, n) : []), look = (l) => (Object.hasOwn(LOOKS, l) ? l : 'ink');
  const planets = list(x.planets, LIMITS.planets).map((p, i) => ({ id: id(p.id, 'p'), name: words(p.name, LIMITS.name).trim() || `Planet ${i + 1}`, look: look(p.look), r: tidyNo(clamp(p.r, LIMITS.r, 220)), orb: tidyNo(clamp(p.orb, LIMITS.orb, 0.4)), at: tidyNo(turn(p.at)), lap: lapOf(p.lap, LIMITS.lap, 30), ringed: p.ringed === true, ...notes(p),
    moons: list(p.moons, LIMITS.moons).map((m) => ({ id: id(m.id, 'm'), look: look(m.look), r: tidyNo(clamp(m.r, LIMITS.moonR, 50)), d: tidyNo(clamp(m.d, LIMITS.d, 400)), at: tidyNo(turn(m.at)), lap: lapOf(m.lap, LIMITS.moonLap, 4), ...notes(m) })) }));
  const belts = list(x.belts, LIMITS.belts).map((b, i) => ({ id: id(b.id, 'b'), orb: tidyNo(clamp(b.orb, LIMITS.orb, 0.52)), ...(i === 0 && Array.isArray(b.turn) && b.turn.length >= 1 && b.turn.length <= 3 ? { turn: b.turn.map((v) => tidyNo(turn(v))) } : {}), ...kindOf(BELTS, b.kind, 'stone'), ...(i === 0 && typeof b.shape === 'string' && b.shape !== 'double' && Object.hasOwn(SHAPES, b.shape) ? { shape: b.shape, seed: Number.isInteger(b.seed) && b.seed >= 0 && b.seed < 4294967296 ? b.seed : 1 } : {}), ...beltForm(b, i === 0), ...notes(b) }));
  if (!belts.length) belts.push({ id: id('b1', 'b'), orb: BELT.mid });   // the world always has its main belt
  const bodies = new Set(planets.flatMap((p) => [p.id, ...p.moons.map((m) => m.id)])), things = [];
  for (const o of list(x.things, LIMITS.things)) {
    if (!Object.hasOwn(THINGS, o.what)) continue; let on = o.on; if (!bodies.has(on) && !['comet', 'belt', 'open'].includes(on)) { if (typeof on === 'string' && !Number.isFinite(o.orb)) continue; on = 'open'; }   // what it sat on is gone
    things.push({ id: id(o.id, 't'), what: o.what, on, ...(on === 'belt' ? { at: tidyNo(turn(o.at)) } : on === 'open' ? { orb: tidyNo(clamp(o.orb, [0.02, 0.98], 0.4)), at: tidyNo(turn(o.at)) } : {}), ...notes(o) });
  }
  const s = {}; if (x.stories && typeof x.stories === 'object') for (const k of ['sun', 'comet']) if (words(x.stories[k], LIMITS.story).trim()) s[k] = words(x.stories[k], LIMITS.story);
  const star = Object.hasOwn(STARS, x.star?.kind) ? x.star.kind : 'yellow';
  return { star: { kind: star, size: tidyNo(clamp(x.star?.size, LIMITS.starSize, 1)) }, nebula: x.nebula === true, sky: { ...(tidySky(x.sky) ?? skyFor(1, star)), ...(['person', 'ai'].includes(x.sky?.by) && { by: x.sky.by }) },   // a file from before there were skies gets one
     comet: { at: tidyNo(turn(x.comet?.at)), turn: tidyNo(turn(x.comet?.turn)), ...kindOf(COMETS, x.comet?.kind, 'ice'), ...shaped(COMET_FORM, x.comet ?? {}), ...(['person', 'ai'].includes(x.comet?.by) && { by: x.comet.by }) }, planets, belts, things, stories: s };
}

// the world as the game makes it now, read from the game itself: the star system from the same rand it uses, lairs, finds
// and deposits from the running world. What roams the open (monsters, loose items) is drawn by chance and stays so.
// a system of the game as it stands (buildSystem) as a design: its star, worlds, belts and comet, nothing that lies there. more: its things, and
// sky and nebula where they are not in its plan. body(i): the id of its body i. The 3D view on the game's map (system-3d.js) uses it too
export function designOf(sys, more = {}) {
  const ids = [], planets = [], share = (a) => a / TAU, k = sys.R / 7590; let comet = null;
  sys.bodies.forEach((b, i) => {
    if (b.kind === 'planet') { ids[i] = `p${planets.length + 1}`; planets.push({ id: ids[i], name: b.name, look: b.look, r: b.r / k, orb: b.orb / sys.R, at: share(b.a0), lap: b.lapS / 60, ringed: b.ringed, moons: [] }); }
    else if (b.kind === 'moon') { const p = planets.find((q) => q.id === ids[b.parent]); ids[i] = `${p.id}m${p.moons.length + 1}`; p.moons.push({ id: ids[i], look: b.look, r: b.r / k, d: b.orb / k, at: share(b.a0), lap: b.lapS / 60 }); }
    else { ids[i] = 'comet'; comet = { at: share(b.a0), turn: share(b.rot), kind: sys.plan?.made?.comet }; }
  });
  const belts = (sys.plan?.belts ?? [BELT.mid / 0.92]).map((b, i) => ({ orb: b * 0.92, kind: sys.plan?.made?.belts[i], ...(i ? {} : { turn: sys.bands.map((q) => share(q.a0)), shape: sys.shape, seed: sys.plan?.shapeSeed }) }));
  return tidySystem({ star: { kind: sys.sun.kind, size: 1 }, nebula: !!sys.plan?.cloud.length, sky: sys.plan?.sky, comet, planets, belts, stories: {}, ...more, things: more.things?.((i) => ids[i]) ?? [] });
}
export function systemFrom(gal, id) {
  const s = gal.systems[id], sys = buildSystem(R, rng(s.seed), planOf(s), s.name), g = createGame({ seed: s.seed, teamSize: SEATS, mode: 'chill', galaxy: { gal, here: id } }), share = (a) => a / TAU;
  return designOf(sys, { things(body) {
    const things = [], put = (what, o) => { if (o.belt) things.push({ what, on: 'belt', at: share(o.belt.a + sys.bandTurn(o.belt.b, 0)) }); else if (o.on != null) things.push({ what, on: body(o.on) }); else things.push({ what, on: 'open', orb: Math.hypot(o.x, o.y) / R, at: share(Math.atan2(o.y, o.x)) }); };
    g.monsters.forEach((m) => { if (m.on != null || m.belt) put(m.kind, m); });
    g.bonuses.forEach((b) => { if (b.on != null) put(b.kind, b); });
    g.deposits.forEach((d) => put(d.kind, d));
    if (s.special) things.push(s.special === 'comets' ? { what: 'comets', on: 'comet' } : { what: s.special, on: 'open', orb: 0.42, at: (s.seed % 360) / 360 });
    return things;
  } });
}

// ---- where everything is
export const sunOf = (d) => ({ r: SUN.r * K * STAR_KIND[d.star.kind].r * d.star.size, corona: SUN.corona * K * STAR_KIND[d.star.kind].c * d.star.size });
export const beltSpan = (b, i) => { const mid = b.orb * R, half = (i ? 150 : BELT.half + BELT.row + 140) * K * (b.wide ?? 1); return [mid - half, mid + half]; };   // the main belt with its corridor
export const BELT_TURN = BELT.inner.lap;   // minutes: what lies in the corridor turns with the inner band
const way = (at, lapMin, T) => { const l = lapMin * 60; return TAU * (at + T / l - Math.floor(T / l)); };
// the comet's own way: where it is at T, and (without T) at angle E on it, 0 where it is nearest to the star
export function cometAt(c, T, E = null) {
  const q = cometOf(c), rot = c.turn * TAU;
  if (E === null) { const M = way(c.at, q.lap, T); E = M; for (let n = 0; n < 12; n++) E -= (E - q.e * sin(E) - M) / (1 - q.e * cos(E)); }
  const px = q.a * R * (cos(E) - q.e), py = q.a * R * Math.sqrt(1 - q.e * q.e) * sin(E); return { x: px * cos(rot) - py * sin(rot), y: px * sin(rot) + py * cos(rot), r: 60 * K * q.size };
}
// the comet's way so that it is at p now: turned and stretched, its shape and time stay
export function cometTo(c, p, T) {
  const o = cometAt(c, T), q = cometOf(c), long = Math.hypot(o.x, o.y), most = Math.min(COMET_FORM.a[1], 0.97 / (1 + q.e));
  return { a: Math.max(COMET_FORM.a[0], Math.min(most, q.a * Math.hypot(p.x, p.y) / long)), turn: turn(c.turn + (Math.atan2(p.y, p.x) - Math.atan2(o.y, o.x)) / TAU) };
}
export function placesAt(d, T = 0) {
  const out = { sun: { x: 0, y: 0, ...sunOf(d) } };
  for (const p of d.planets) {
    const a = way(p.at, p.lap, T), o = out[p.id] = { x: cos(a) * p.orb * R, y: sin(a) * p.orb * R, r: p.r * K };
    for (const m of p.moons) { const b = way(m.at, m.lap, T); out[m.id] = { x: o.x + cos(b) * m.d * K, y: o.y + sin(b) * m.d * K, r: m.r * K }; }
  }
  out.comet = cometAt(d.comet, T);
  for (const t of d.things) {
    if (t.on === 'belt') { const a = way(t.at, BELT_TURN, T); out[t.id] = { x: cos(a) * d.belts[0].orb * R, y: sin(a) * d.belts[0].orb * R, r: 0 }; }
    else if (t.on === 'open') { const a = TAU * t.at; out[t.id] = { x: cos(a) * t.orb * R, y: sin(a) * t.orb * R, r: 0 }; }
    else out[t.id] = { ...out[t.on], r: 0 };
  }
  return out;
}

// ---- finding things by their id
export const planetOf = (d, id) => d.planets.find((p) => p.id === id || p.moons.some((m) => m.id === id)) ?? null;   // a moon's planet too
export function partOf(d, id) {
  if (id === 'sun') return { type: id }; if (id === 'comet') return { type: id, o: d.comet }; if (id === 'sky') return { type: id, o: d.sky };
  for (const p of d.planets) { if (p.id === id) return { type: 'planet', o: p }; const m = p.moons.find((q) => q.id === id); if (m) return { type: 'moon', o: m, p }; }
  const i = d.belts.findIndex((b) => b.id === id); if (i >= 0) return { type: 'belt', o: d.belts[i], main: i === 0 };
  const t = d.things.find((q) => q.id === id); return t ? { type: 'thing', o: t } : null;
}
const list1 = { planet: 'planets', belt: 'belts', thing: 'things' };
export function changed(d, id, n) {   // a new design with n put into that part
  const w = partOf(d, id); if (!w) return d;
  if (w.type === 'sun') return { ...d, star: { ...d.star, ...n } }; if (w.type === 'comet') return { ...d, comet: { ...d.comet, ...n } }; if (w.type === 'sky') return { ...d, sky: { ...d.sky, ...n } };
  if (w.type === 'moon') return { ...d, planets: d.planets.map((p) => (p === w.p ? { ...p, moons: p.moons.map((m) => (m === w.o ? { ...m, ...n } : m)) } : p)) };
  return w.o ? { ...d, [list1[w.type]]: d[list1[w.type]].map((o) => (o === w.o ? { ...o, ...n } : o)) } : d;
}
export function without(d, id) {   // and all that sits on it
  const w = partOf(d, id); if (!w?.o || w.main || w.type === 'comet' || w.type === 'sky') return d; const gone = new Set([id, ...(w.o.moons ?? []).map((m) => m.id)]);
  return { ...d, planets: d.planets.filter((p) => p.id !== id).map((p) => ({ ...p, moons: p.moons.filter((m) => m.id !== id) })), belts: d.belts.filter((b) => b.id !== id), things: d.things.filter((t) => !gone.has(t.id) && !gone.has(t.on)) };
}
export const freeId = (d, head) => { for (let i = 1; ; i++) if (!partOf(d, head + i)) return head + i; };
export const nameOf = (d, id) => { const w = partOf(d, id); if (!w) return ''; if (w.type === 'sun') return STARS[d.star.kind].name; if (w.type === 'comet') return w.o.kind ? COMETS[w.o.kind] : 'Comet'; if (w.type === 'sky') return `Sky: ${SKIES[w.o.kind].toLowerCase()}`; if (w.type === 'planet') return w.o.name; if (w.type === 'moon') return `Moon of ${w.p.name}`; if (w.type === 'belt') return w.main ? 'Main belt' : w.o.kind ? `${BELTS[w.o.kind]} belt` : 'Loose belt'; return THINGS[w.o.what].title; };

// ---- the check: what the game's own numbers say
const reachOf = (p) => Math.max(p.r * (p.ringed ? 1.9 : 1), ...p.moons.map((m) => m.d + m.r)) * K;   // how far a planet with its ring and moons reaches
const inner = (d) => sunOf(d).corona, GAP = 40 * K;
function clearOrbit(d, p) {   // the nearest way round the star where nothing is in the way of this planet
  const reach = reachOf(p), walls = [[0, inner(d)], ...d.belts.map(beltSpan), ...d.planets.filter((q) => q.id !== p.id).map((q) => [q.orb * R - reachOf(q), q.orb * R + reachOf(q)]), [R * 0.97, 9 * R]];
  let best = null; for (let o = LIMITS.orb[0]; o <= LIMITS.orb[1]; o += 0.005) { const a = o * R - reach - GAP, b = o * R + reach + GAP; if (walls.every(([lo, hi]) => b <= lo || a >= hi) && (!best || Math.abs(o - p.orb) < Math.abs(best - p.orb))) best = o; } return best === null ? null : tidyNo(best);
}
export function roomFor(d, p) { return clearOrbit(d, p); }   // a new planet's way, or null: the system is full
export function checkSystem(d, s = {}) {
  const out = [], put = (how, what, at, fix) => out.push({ how, what, at, ...(fix && { fix }) }), sun = sunOf(d), slow = TYPES.ward.speed;
  const orbitFix = (p) => { const o = clearOrbit(d, p); return o === null ? null : { orb: o }; }, moved = new Set(), hit = (p, how, what) => { put(how, what, p.id, moved.has(p.id) ? null : orbitFix(p)); moved.add(p.id); };
  for (const p of d.planets) {
    const o = p.orb * R, r = p.r * K, far = reachOf(p);
    if (o - r < sun.r) hit(p, 'wrong', `${p.name} flies through the star`); else if (o - r < sun.corona) hit(p, 'look', `${p.name} flies through the star's corona`);
    d.belts.forEach((b, i) => { const [lo, hi] = beltSpan(b, i); if (o + r > lo && o - r < hi) hit(p, 'wrong', `${p.name} flies through the ${i ? 'loose' : 'main'} belt`); else if (o + far > lo && o - far < hi) hit(p, 'look', `${p.moons.length ? 'A moon' : 'The ring'} of ${p.name} touches the ${i ? 'loose' : 'main'} belt`); });
    if (o + r > R) hit(p, 'wrong', `${p.name} leaves the map`); else if (o + far > R) hit(p, 'look', `${p.name}'s moons leave the map`);
    const v = TAU * o / Math.abs(p.lap * 60); if (v > slow) put('wrong', `${p.name} flies faster than Wards (${Math.round(v)} against ${slow}): they never catch up with it`, p.id, { lap: tidyNo(Math.sign(p.lap) * Math.min(LIMITS.lap[1], TAU * o / (slow * 0.6) / 60)) });
    p.moons.forEach((m, i) => {
      if (m.d < p.r + m.r) put('wrong', `A moon of ${p.name} is inside it`, m.id, { d: Math.min(LIMITS.d[1], p.r + m.r + 120) }); else if (p.ringed && m.d - m.r < p.r * 1.9) put('look', `A moon of ${p.name} flies through its ring`, m.id, { d: Math.min(LIMITS.d[1], p.r * 1.9 + m.r + 40) });
      for (const n of p.moons.slice(0, i)) if (Math.abs(n.d - m.d) < n.r + m.r) put('wrong', `Two moons of ${p.name} share one way`, m.id, { d: Math.min(LIMITS.d[1], Math.max(...p.moons.map((q) => q.d + q.r)) + m.r + 60) });
    });
  }
  const by = [...d.planets].sort((a, b) => a.orb - b.orb);
  for (let i = 1; i < by.length; i++) { const a = by[i - 1], b = by[i], gap = (b.orb - a.orb) * R; if (gap < (a.r + b.r) * K) hit(b, 'wrong', `${a.name} and ${b.name} run into each other`); else if (gap < Math.max(reachOf(a) + b.r * K, reachOf(b) + a.r * K)) hit(b, 'look', `A moon or ring reaches from ${a.name} to ${b.name} when they pass`); }
  d.belts.slice(1).forEach((b, i) => { for (const [k, c] of d.belts.slice(0, i + 1).entries()) { const [a0, a1] = beltSpan(c, k), [b0, b1] = beltSpan(b, i + 1); if (b1 > a0 && b0 < a1) put(k ? 'look' : 'wrong', k ? 'Two loose belts lie on each other' : 'A loose belt closes the gaps of the main belt', b.id); } });
  { const [lo, hi] = beltSpan(d.belts[0], 0); if (lo < sun.corona) put('wrong', 'The main belt is in the star\'s corona', d.belts[0].id); if (hi > R) put('wrong', 'The main belt leaves the map', d.belts[0].id); }
  if (beltOf(d.belts[0], true).gaps < 1) put('wrong', 'The main belt has no gap: no fleet gets through', d.belts[0].id, { gaps: MAIN_GAPS });
  { const c = cometOf(d.comet), name = nameOf(d, 'comet'); if (c.a * (1 + c.e) > 0.985) put('wrong', `${name} leaves the map`, 'comet', { a: Math.max(COMET_FORM.a[0], Math.min(c.a, 0.95 / (1 + c.e))) }); else if (c.a * (1 - c.e) * R < sun.r + 60 * K * c.size) put('wrong', `${name} flies through the star`, 'comet', { e: Math.max(0, 1 - (sun.r + 60 * K * c.size + GAP * 2) / (c.a * R)) }); }
  // what there is to gather, and who guards it
  const has = (what) => d.things.filter((t) => t.what === what), zone = s.zone ?? 'outer', calm = s.aerie != null || s.hall != null || s.own != null || s.fair != null, places = d.things.filter((t) => THINGS[t.what].kind === 'place');
  for (const k of ['ore', 'energy']) if (!has(k).length) put('wrong', `There is no ${k}: nobody can build here`, 'system');
  for (const k of ['ice', 'gas']) if (!has(k).length) put('look', `There is no ${k} to gather here`, 'system');
  const may = (k) => (calm ? 0 : ZONE_PLAY[zone]?.deposits[k] ?? 0) + places.reduce((n, t) => n + (SPECIAL_PLAY[t.what]?.deposits?.[k] ?? 0), 0);
  for (const k of RARE) { const l = has(k), n = may(k); if (l.length > n) put(n ? 'look' : 'wrong', n ? `${l.length} deposits of ${k}: this zone has ${n} by its rule` : `${THINGS[k].title} has no place in this zone`, l[n].id); }
  { const wait = [...d.planets, ...d.planets.flatMap((p) => p.moons), ...d.belts, { ...d.comet, id: 'comet' }, { ...d.sky, id: 'sky' }, ...d.things].filter((o) => o.by === 'ai'); if (wait.length) put('look', `${wait.length === 1 ? 'One thing' : `${wait.length} things`} from the AI nobody has looked at yet`, wait[0].id); }
  const lairs = d.things.filter((t) => LAIRS.includes(t.what)), guard = new Map(); for (const t of lairs) { if (['open', 'belt', 'comet'].includes(t.on)) continue; if (guard.has(t.on)) put('wrong', `Two monsters live at ${nameOf(d, t.on)}`, t.id); guard.set(t.on, t); }
  if (calm && lairs.length) put('wrong', 'This is a calm system: no monsters live here', lairs[0].id);
  if (places.length > 1) put('look', `${places.length} special places: the game knows one for each system`, places[1].id);
  for (const t of places) { if (t.what === 'haven' && (zone === 'rim' || calm)) put('wrong', 'No pirates on the home side: a haven can\'t be here', t.id); if (t.what === 'comets' && t.on !== 'comet') put('look', 'The comet storm belongs to the comet', t.id, { on: 'comet' }); }
  for (const t of d.things) if (t.on === 'open') { const o = t.orb * R, title = THINGS[t.what].title; if (o < sun.r) put('wrong', `${title} lies in the star`, t.id, { orb: tidyNo((sun.corona + 200 * K) / R) }); else d.belts.forEach((b, i) => { const [lo, hi] = beltSpan(b, i); if (o > lo && o < hi && t.what !== 'ore') put('look', `${title} lies among the rocks of a belt`, t.id, { orb: tidyNo(Math.min(0.96, (hi + 60 * K) / R)) }); }); }
  if (!s.heart && !d.planets.length) put('look', 'No planets: nothing to hold and upgrade here', 'system');
  { const seen = new Map(); for (const p of d.planets) { const n = p.name.toLowerCase(); if (seen.has(n)) put('wrong', `Two planets are called ${p.name}`, p.id); seen.set(n, p); } }
  if (!s.story && !d.planets.some((p) => p.story) && !d.things.some((t) => t.story) && !Object.keys(d.stories).length) put('look', 'No story yet: nothing here tells a player why this place matters', 'system');
  return out.sort((a, b) => (a.how === 'wrong' ? 0 : 1) - (b.how === 'wrong' ? 0 : 1));
}
export function fixed(d, f) { if (!f.fix) return d; let n = changed(d, f.at, f.fix); if (f.fix.on) { n = { ...n, things: n.things.map((t) => { if (t.id !== f.at) return t; const { orb, at, ...rest } = t; return rest; }) }; } return n; }

// ---- what changed, in words
export function changesOf(was, now) {
  const out = [], flat = (d) => new Map([...d.planets.flatMap((p) => [[p.id, { ...p, moons: 0 }], ...p.moons.map((m) => [m.id, m])]), ...d.belts.map((b) => [b.id, b]), ['comet', d.comet], ...d.things.map((t) => [t.id, t])]), a = flat(was), b = flat(now), bare = ({ by, ...o }) => JSON.stringify(o, Object.keys(o).sort());
  for (const [id, o] of b) if (!a.has(id)) out.push({ id, what: `new: ${nameOf(now, id)}` }); else if (bare(a.get(id)) !== bare(o)) { const w = Object.keys({ ...a.get(id), ...o }).filter((k) => k !== 'by' && JSON.stringify(a.get(id)[k]) !== JSON.stringify(o[k])), W = { r: 'size', orb: 'way', d: 'way', at: 'place', lap: 'speed', look: 'look', name: 'name', story: 'story', ringed: 'ring', on: 'place', what: 'kind', turn: id === 'comet' ? 'way' : 'gaps', kind: 'kind', a: 'way', e: 'way', ...Object.fromEntries(['wide', 'high', 'lean', 'to', 'gaps', 'gap', 'tail'].map((k) => [k, 'shape'])), full: 'rocks', size: id === 'comet' ? 'size' : 'rocks', clump: 'rocks' }; out.push({ id, what: `${nameOf(now, id)}: ${[...new Set(w.map((k) => W[k] ?? k))].join(', ')}` }); }
  for (const id of a.keys()) if (!b.has(id)) out.push({ id: null, what: `gone: ${nameOf(was, id)}` });
  if (JSON.stringify(was.star) !== JSON.stringify(now.star)) out.push({ id: 'sun', what: `star: ${STARS[now.star.kind].name}` }); if (was.nebula !== now.nebula) out.push({ id: 'system', what: now.nebula ? 'new: a haze' : 'gone: the haze' }); if (bareSky(was) !== bareSky(now)) out.push({ id: 'sky', what: `the sky: ${SKIES[now.sky.kind].toLowerCase()}` });
  for (const k of ['sun', 'comet']) if ((was.stories[k] ?? '') !== (now.stories[k] ?? '')) out.push({ id: k, what: `${nameOf(now, k)}: story` });
  return out;
}
const bareSky = (d) => { const { by, ...o } = d.sky; return JSON.stringify(o, Object.keys(o).sort()); };
const bareComet = (d) => { const { by, ...o } = d.comet; return JSON.stringify(o); };
export function markedBy(was, now, by) {   // who touched it last, on everything that is new or different
  const ids = new Set(changesOf(was, now).map((c) => c.id)), m = (o) => (ids.has(o.id) ? { ...o, by } : o);
  return { ...now, comet: ids.has('comet') && bareComet(was) !== bareComet(now) ? { ...now.comet, by } : now.comet, sky: ids.has('sky') ? { ...now.sky, by } : now.sky, planets: now.planets.map((p) => ({ ...m(p), moons: p.moons.map(m) })), belts: now.belts.map(m), things: now.things.map(m) };
}

// ---- for an AI: everything it has to know in one text, and what it sent back
const ZONE_WORDS = { rim: 'the home side of a team\'s island: safe, for beginners, no pirates', outer: 'the gate side of a team\'s island: some pirates', inner: 'a battle zone between two islands: teams fight here', wild: 'a team\'s wilds on its way to the core: dangerous, no fights between people', core: 'the core of the galaxy: the most dangerous, with ancient ruins', fair: 'a fair at the galaxy\'s edge, no team\'s own: calm, people come here for the games' };
export function briefFor(d, s, wish = '', story = '') {
  const found = checkSystem(d, { ...s, story }), L = LIMITS;
  return `You help shape one star system of the space game Last Man Standing. A person looks at your answer, checks it and changes what they do not like.

WHAT IS WANTED
${wish.trim() || 'Give this system a character of its own: an idea people remember, told by its planets, places and short stories. Keep what already works.'}

THE SYSTEM
Name: ${s.name ?? 'unknown'}. Zone: ${s.zone ?? 'outer'} (${ZONE_WORDS[s.zone] ?? ZONE_WORDS.outer}).${story ? `\nIts story so far: ${story}` : ''}

RULES
- Players fly fleets between planets, mine deposits, fight monsters at their lairs and build. Everything goes round the star.
- Sizes: the map's radius is ${R}. "orb" is a share of it (${L.orb.join(' to ')}). A planet's "r" is ${L.r.join(' to ')}, a moon's ${L.moonR.join(' to ')}, a moon's way "d" ${L.d.join(' to ')} from its planet. "at" is where on its way something starts, 0 to 1. "lap" is minutes for one round (planets ${L.lap.join(' to ')}, moons ${L.moonLap.join(' to ')}), below 0 the other way round.
- At most ${L.planets} planets with ${L.moons} moons each, ${L.belts} belts, ${L.things} things.
- The star's corona reaches to orb ${(sunOf(d).corona / R).toFixed(3)}. The first belt is the main belt and reaches ${(beltSpan(d.belts[0], 0)[0] / R - d.belts[0].orb).toFixed(3)} to +${(beltSpan(d.belts[0], 0)[1] / R - d.belts[0].orb).toFixed(3)} round its orb. No planet, ring or moon may touch the corona, a belt or another planet's way.
- A belt can have a "kind" (${Object.keys(BELTS).join(', ')}) and a form: ${Object.entries(BELT_FORM).map(([k, l]) => `${k} ${l[0]} to ${l[1]}`).join(', ')}. wide, full, size, high and gap: 1 is usual; clump 1 is all in bunches; lean in degrees, not for the first belt, which needs at least one of its gaps. Leave out what is usual.
- "comet" is one body on a long way of its own: "kind" (${Object.entries(COMETS).map(([k, v]) => `${k}: ${v.toLowerCase()}`).join(', ')}), ${Object.entries(COMET_FORM).map(([k, l]) => `${k} ${l[0]} to ${l[1]}`).join(', ')}. a times (1 + e) stays under 0.98.
- "sky" is the space behind it all: "kind" (${Object.entries(SKIES).map(([k, v]) => `${k}: ${v.toLowerCase()}`).join(', ')}), "seed" ${SKY_SEEDS.join(' to ')} (other clouds), "hue" and "hue2" its two colours, 0 to 1 on the colour wheel (leave them out: the star's), and ${Object.entries(SKY_FORM).map(([k, l]) => `${k} ${l[0]} to ${l[1]}`).join(', ')}. 1 is usual, turn and dots 0. It stays behind what matters. "nebula": true lays a faint haze over the system.
- Planet looks: ${Object.entries(LOOKS).map(([k, v]) => `${k} (${v.toLowerCase()})`).join(', ')}. Stars: ${Object.entries(STARS).map(([k, v]) => `${k} (${v.name.toLowerCase()})`).join(', ')}.
- Things ("what"): ${Object.entries(THINGS).map(([k, v]) => `${k} (${v.title}: ${v.about.toLowerCase()})`).join('; ')}.
- A thing sits "on" a planet's or moon's id, "comet", "belt" (with at) or "open" (with orb and at). One monster at a planet at most. One special place (${Object.keys(SPECIALS).join(', ')}) in the whole system. There must be ore and energy. Crystal and antimatter only as the zone allows: here ${RARE.map((k) => `${ZONE_PLAY[s.zone]?.deposits[k] ?? 0} ${k}`).join(' and ')}, a ruin adds one crystal.
- Stories are short (one to four sentences), in plain English, with something odd or human in them. No names of real people, players, companies or other games.
- Keep the ids of what stays. New things get new ids.
${found.length ? `\nTHE CHECK FINDS NOW\n${found.map((f) => `- ${f.what}`).join('\n')}\n` : ''}
ANSWER
First two or three sentences on your idea. Then the whole system as one JSON object in the same form as below, with "story" (the system's own story) beside the rest.

${JSON.stringify({ story, ...d })}
`;
}
export function readAnswer(text) {   // { design, story } of the largest object in the text that is one, or null
  if (typeof text !== 'string') return null; let best = null;
  for (let i = text.indexOf('{'); i >= 0; i = text.indexOf('{', i + 1)) {
    let deep = 0, quoted = false, end = -1; for (let k = i; k < text.length; k++) { const c = text[k]; if (quoted) { if (c === '\\') k++; else if (c === '"') quoted = false; continue; } if (c === '"') quoted = true; else if (c === '{') deep++; else if (c === '}' && !--deep) { end = k; break; } }
    if (end < 0) continue; try { const x = JSON.parse(text.slice(i, end + 1)), d = tidySystem(x.system ?? x); if (d) { best = { design: d, story: words(x.story, LIMITS.story) }; break; } i = end; } catch { /* not this one */ }
  }
  return best;
}
