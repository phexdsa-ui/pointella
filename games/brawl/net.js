// Brawl for two people online (docs/brawl.md, "Online"). Both phones and the server work out the same fight (duel.js) from the same
// inputs, each stamped with the tick it counts from. Your own count on your phone at once; the other's arrive a moment later, and then
// the phone goes back to that tick and plays it again. The server runs WINDOW ticks behind: what comes later than that counts from the
// next tick it has not played yet, for everybody. It alone says who won. No DOM, no picture.
//
//   const a = createArena({ now, kept, keep, cup })  the server's side. now() -> ms; kept: what keep(x) was given last (the week's wins);
//                                                  cup: { kept, keep, rand, pay } for the weekly cup
//     a.look(id, send) / a.unlook(id)                send(m) hears who waits and who fights, and everything of their own fight
//     a.seek(id, { name, who, wear })                waits for an opponent: the first two who wait fight each other
//     a.enter(id, { name, who, wear })               into the weekly cup's hall (cup.js), or another fighter for its next round;  a.cup: the cup itself
//     a.leave(id)                                    no longer waits or watches; out of a running fight: the other one wins
//     a.ready(id)                                    both fighters are loaded here
//     a.input(id, { t, q, e })                       a gesture, from tick t on; q counts up
//     a.watch(id, fight)                             looks on (its number, from the list)
//     a.step()                                       a few times a second;  a.rekey, a.erase;  a.line, a.fights, a.best
//
//   const f = createFollower({ now, send })          a phone's side
//     f.take(m) -> the message's `do`                'list' | 'pair' (an opponent is there) | 'go' | 'in' | 'st' | 'end' | 'off'
//     f.put(e)                                       a gesture of yours
//     f.run(dt) -> what happened, turned to your side; f.bout, f.match (seen), f.frac, f.before, f.err: what still is to be smoothed away
//     f.seat (0, 1, or -1: looks on), f.round (a cup fight: how many are left, 2: the final), f.cup (the list's), f.crew (yours first), f.line, f.fights, f.best, f.waits, f.quiet (s without a word of the server), f.back (ticks played again)
import { createDuel, seen, turned } from './duel.js';
import { TPS } from './rules.js';
import { WIDE } from './roster.js';
import { createFoe } from './foe.js';
import { createCup } from './cup.js';

export const WINDOW = 10, DELAY = 2;   // ticks the server waits for a gesture; ticks until one of yours counts, on your phone too
export const LOAD = 60, AWAY = 10, IDLE = 60, WATCHERS = 40, FIGHTS = 30, AGAIN = 5, BESTS = 5;   // (choice) seconds to load, without a line, with nobody moving; wins a week that count against the same one
const RATE = 60;   // gestures a second, more are not taken
const weekOf = (ms) => Math.floor((ms / 86400000 + 3) / 7);   // from Monday, UTC, as the race has it
const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0), dir = (v) => (typeof v === 'string' && /^[fbud]$/.test(v) ? v : null), sign = (v) => Math.sign(num(v, -1, 1));
// a gesture as a phone may say it (gestures.js), or null
export function clean(e) {
  switch (e?.type) {
    case 'tap': return { type: 'tap' };
    case 'swipe': return dir(e.dir) && { type: 'swipe', dir: e.dir, power: num(e.power, 0, 1), lean: num(e.lean, -1, 1) };
    case 'turn': return dir(e.from) && dir(e.to) && { type: 'turn', from: e.from, to: e.to };
    case 'circle': return { type: 'circle', full: !!e.full };
    case 'stick': return { type: 'stick', on: !!e.on, f: sign(e.f), u: sign(e.u), soon: sign(e.soon) };
    case 'side': return /^[ud]$/.test(e.dir) ? { type: 'side', dir: e.dir, view: e.view < 0 ? -1 : 1 } : null;
    default: return null;
  }
}
const LET_GO = { type: 'stick', on: false, f: 0, u: 0, soon: 0 };
const wides = (crew) => crew.map((c) => WIDE[c.who] ?? 0);
const gear = (w) => { const s = w && typeof w === 'object' ? JSON.stringify(w) : ''; return s && s.length < 600 ? w : null; };   // the phone that draws it looks at it closer (cleanOutfit)

export function createArena({ now = () => Date.now(), kept = null, keep = () => {}, cup: cupped = {} } = {}) {
  const lookers = new Map(), fights = new Map(); let line = [], n = 0, told = '', week = weekOf(now()), wins = kept?.week === week ? kept.wins : [], pairs = kept?.week === week ? kept.pairs : {};
  const secs = () => now() / 1000, wall = (F) => (now() - F.t0) * TPS / 1000;
  const fightOf = (id) => { for (const F of fights.values()) if (!F.done && F.crew.some((c) => c.id === id)) return F; return null; };
  const seatIn = (F, id) => F.crew.findIndex((c) => c.id === id), crewOf = (F) => F.crew.map(({ name, who, wear }) => ({ name, who, wear }));
  const best = () => wins.slice().sort((a, b) => b.wins - a.wins || a.at - b.at).slice(0, BESTS);
  const save = () => keep({ week, wins, pairs });
  const tell = (F, m) => { for (const id of [...F.crew.map((c) => c.id), ...F.watch]) lookers.get(id)?.(m); };
  const list = (id) => ({ do: 'list', line: line.map((l) => l.name), you: fightOf(id) ? 'fight' : line.some((l) => l.id === id) ? 'line' : null, best: best().map((b) => ({ name: b.name, wins: b.wins })),
    cup: cup.view(id),
    fights: [...fights.values()].filter((F) => F.duel && !F.done).map((F) => ({ id: F.id, ...(F.cup && { cup: F.cup.left }), names: F.crew.map((c) => c.name), who: F.crew.map((c) => c.who), wins: F.duel.match.wins })) });
  const go = (F, id) => ({ do: 'go', id: F.id, seat: seatIn(F, id), crew: crewOf(F), ...(F.cup && { cup: F.cup }), w: wall(F), s: F.duel.save(), in: F.todo });
  const news = (F, id) => lookers.get(id)?.(F.duel ? go(F, id) : { do: 'pair', id: F.id, seat: seatIn(F, id), crew: crewOf(F), ...(F.cup && { cup: F.cup }) });
  const spread = () => { const t = JSON.stringify([line.map((l) => [l.id, l.name]), [...fights.values()].map((F) => [F.id, !!F.duel, !!F.done, F.duel?.match.wins]), wins, { ...cup.view(null), at: 0, now: 0 }]); if (t !== told) { told = t; for (const [id, send] of lookers) send(list(id)); } };

  function make(crew, more = {}) {   // two who fight: both are told, nobody of them looks on any longer
    const F = { id: ++n, crew, ready: crew.map((c) => !!c.foe), foes: crew.map((c) => (c.foe ? createFoe(c.foe, { seed: 1 + Math.floor(Math.random() * 1e9) }) : null)), duel: null, t0: 0, todo: [], watch: new Set(), born: secs(), gone: [0, 0], heard: [secs(), secs()], last: [0, 0], count: [0, 0], saidAt: 0, done: 0, ...more };
    fights.set(F.id, F); for (const c of crew) { for (const o of fights.values()) o.watch.delete(c.id); news(F, c.id); } if (F.ready.every(Boolean)) begin(F);
  }
  const pairUp = () => { while (line.length > 1 && fights.size < FIGHTS) make(line.splice(0, 2)); };
  const begin = (F) => { F.duel = createDuel({ wides: wides(F.crew) }); F.t0 = now() + 500; F.heard = [secs(), secs()]; for (const c of F.crew) news(F, c.id); };
  // the cup's fights always have a winner: who was there, else who is ahead; -1 only when neither came
  const cup = createCup({ now, ...cupped, here: (id) => lookers.has(id), fight: (crew, c, over) => make(crew, { cup: c, over }) });
  const ahead = (F) => { const [a, b] = F.duel.match.wins, [p, q] = F.duel.bout.who; return a !== b ? (a > b ? 0 : 1) : p.hp >= q.hp ? 0 : 1; };
  function end(F, won, how) {   // won: 0, 1 or -1 (called off)
    F.done = secs(); tell(F, { do: won < 0 ? 'off' : 'end', id: F.id, won, how }); F.over?.(won, F.duel && [...F.duel.match.wins]); if (won < 0 || F.crew.some((c) => c.foe)) return;
    const w = weekOf(now()); if (w !== week) { week = w; wins = []; pairs = {}; }
    const a = F.crew[won], b = F.crew[1 - won], key = `${a.id}|${b.id}`; if ((pairs[key] ?? 0) >= AGAIN) return; pairs[key] = (pairs[key] ?? 0) + 1;
    const o = wins.find((x) => x.id === a.id); if (o) Object.assign(o, { name: a.name, wins: o.wins + 1, at: now() }); else wins.push({ id: a.id, name: a.name, wins: 1, at: now() }); save();
  }
  function put(F, i, t, q, e) {
    const at = Math.max(F.duel.t + 1, F.last[i], Math.min(Number.isInteger(t) ? t : 0, Math.floor(wall(F)) + WINDOW)); F.last[i] = at;
    const o = { t: at, i, q, e }; F.todo.push(o); tell(F, { do: 'in', w: wall(F), ...o });
  }
  const api = {
    look(id, send) { lookers.set(id, send); send(list(id)); const F = fightOf(id); if (F) { F.gone[seatIn(F, id)] = 0; news(F, id); } },
    unlook(id) { lookers.delete(id); for (const F of fights.values()) F.watch.delete(id); line = line.filter((l) => l.id !== id); cup.out(id); const F = fightOf(id); if (F) { const i = seatIn(F, id); F.gone[i] = secs(); if (F.duel) put(F, i, 0, -1, LET_GO); } },   // a lost line: AWAY s to come back
    seek(id, { name, who, wear } = {}) {
      if (!lookers.has(id) || fightOf(id) || cup.has(id) || !Object.hasOwn(WIDE, who ?? '')) return; const o = { id, name: String(name ?? 'Player'), who, wear: gear(wear) }, was = line.find((l) => l.id === id);
      if (was) Object.assign(was, o); else line.push(o); pairUp(); spread();
    },
    enter(id, { name, who, wear } = {}) { if (!lookers.has(id)) return; if (!fightOf(id) || cup.has(id)) { if (cup.enter(id, { name, who, wear: gear(wear) })) line = line.filter((l) => l.id !== id); } lookers.get(id)(list(id)); spread(); },
    leave(id) { line = line.filter((l) => l.id !== id); cup.out(id); for (const F of fights.values()) F.watch.delete(id); const F = fightOf(id); if (F) { if (F.duel) end(F, 1 - seatIn(F, id), 'left'); else end(F, F.cup ? 1 - seatIn(F, id) : -1, 'left'); } spread(); },
    ready(id) { const F = fightOf(id); if (!F || F.duel) return; F.ready[seatIn(F, id)] = true; if (F.ready.every(Boolean)) { begin(F); spread(); } },
    input(id, m) {
      const F = fightOf(id), e = clean(m?.e); if (!F?.duel || !e || !Number.isInteger(m.q)) return false; const i = seatIn(F, id), s = Math.floor(secs());
      if (F.count[i] !== s) { F.count[i] = s; F.rate ??= [0, 0]; F.rate[i] = 0; } if (++F.rate[i] > RATE) return false;
      F.heard[i] = secs(); put(F, i, m.t, m.q, e); return true;
    },
    watch(id, k) { if (fightOf(id) || !lookers.has(id)) return; for (const F of fights.values()) F.watch.delete(id); const F = fights.get(k); if (!F?.duel || F.done || F.watch.size >= WATCHERS) { lookers.get(id)({ do: 'off', id: k, won: -1, how: 'over' }); return; } F.watch.add(id); news(F, id); },
    step() {
      for (const F of fights.values()) {
        if (F.done) { if (secs() - F.done > 1) fights.delete(F.id); continue; }
        const away = F.gone.map((g) => g && secs() - g > AWAY);
        if (away[0] && away[1]) { end(F, -1, 'away'); continue; }
        if (!F.duel) { const late = secs() - F.born > LOAD; if (F.cup && (away[0] || away[1])) end(F, away[0] ? 1 : 0, 'away'); else if (away[0] || away[1] || late) end(F, F.cup && F.ready[0] !== F.ready[1] ? (F.ready[0] ? 0 : 1) : -1, 'load'); continue; }
        if (away[0] || away[1]) { end(F, away[0] ? 1 : 0, 'away'); continue; }
        if (F.heard.every((h) => secs() - h > IDLE)) { end(F, F.cup ? ahead(F) : -1, 'idle'); continue; }
        const to = Math.floor(wall(F)) - WINDOW;
        while (F.duel.t < to && F.duel.match.phase !== 'done') { const t = F.duel.t + 1; if (F.duel.match.phase === 'fight') F.foes.forEach((foe, i) => foe?.think(Object.assign(Object.create(F.duel.bout), { input: (e) => put(F, i, Math.floor(wall(F)) + DELAY, 0, e) }), i)); if (F.todo.length) { for (const o of F.todo) if (o.t === t) F.duel.input(o.e, o.i); F.todo = F.todo.filter((o) => o.t > t); } F.duel.tick(); }
        if (F.duel.match.phase === 'done') { end(F, F.duel.match.won, 'fought'); continue; }
        if (secs() - F.saidAt >= 1 && F.duel.t > 0) { F.saidAt = secs(); tell(F, { do: 'st', w: wall(F), s: F.duel.save() }); }
      }
      pairUp(); cup.step(); spread();
    },
    rekey(was, to) { for (const o of [...line, ...wins, ...[...fights.values()].flatMap((F) => F.crew)]) if (o.id === was) o.id = to; pairs = Object.fromEntries(Object.entries(pairs).map(([k, v]) => [k.split('|').map((x) => (x === was ? to : x)).join('|'), v])); lookers.delete(was); cup.rekey(was, to); save(); },
    erase(id) { api.leave(id); lookers.delete(id); cup.erase(id); wins = wins.filter((w) => w.id !== id); pairs = Object.fromEntries(Object.entries(pairs).filter(([k]) => !k.split('|').includes(id))); save(); },
    get line() { return line; }, get fights() { return [...fights.values()]; }, get best() { return best(); }, get cup() { return cup; },
  };
  return api;
}

const close = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-4 : a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => close(a[k], b[k]))));
const KEEP = 150;   // ticks a phone can go back
export function createFollower({ now = () => performance.now(), send = () => {} } = {}) {
  let duel = null, zero = 0, hist = new Map(), inputs = [], q = 0, dirty = Infinity, said = [], heard = 0, pend = [];
  const sync = (w) => { heard = now(); const z = w - now() * TPS / 1000; zero = zero === null ? z : Math.max(zero - 0.02, z); };   // the message that was under way the shortest says the time best
  const mine = (s) => { const o = s === 1 ? 1 : 0; return (p) => (o ? [p[1], p[0]] : p); };
  const wall = () => Math.max(0, zero + now() * TPS / 1000 - (f.seat < 0 ? WINDOW + 8 : 0));   // who looks on sees it after the server has played it
  const note = () => { hist.set(duel.t, duel.save()); hist.delete(duel.t - KEEP); };
  const one = (out) => { const t = duel.t + 1; for (const o of inputs) if (o.t === t) duel.input(o.e, o.i); for (const e of duel.tick()) tell(t, e, out); note(); };
  // what happened, each once: played again, the same thing may come a few ticks earlier or later
  const tell = (t, e, out) => { const key = `${e.kind}|${e.who}|${e.move ?? e.level ?? ''}|${e.n ?? ''}`, was = said.find((x) => x.key === key && Math.abs(x.t - t) < 12); if (was) { was.t = t; return; } said.push({ key, t }); if (said.length > 80) said.shift(); out.push(turned(e, f.seat)); };
  function again(out) {   // back to the tick before the first one that changed, and on from there
    const s = hist.get(dirty - 1), to = duel.t; if (dirty > to) { dirty = Infinity; return; } if (!s) { dirty = Infinity; return; }   // too long ago: the server's next word sets it right
    const was = duel.bout.who.map(({ x, y, z, face }) => ({ x, y, z, face })), round = duel.match.round; f.back = to - dirty + 1; dirty = Infinity; duel.load(s); while (duel.t < to) one(out);
    const turn = mine(f.seat), err = duel.bout.who.map((m, i) => { const d = { x: was[i].x - m.x, y: was[i].y - m.y, z: was[i].z - m.z, face: Math.atan2(Math.sin(was[i].face - m.face), Math.cos(was[i].face - m.face)) }; return d; });
    turn(err).forEach((d, i) => { for (const k of ['x', 'y', 'z', 'face']) f.err[i][k] = round !== duel.match.round || Math.hypot(d.x, d.z) > 8 ? 0 : f.err[i][k] + d[k]; });
  }
  const zeros = () => [0, 1].map(() => ({ x: 0, y: 0, z: 0, face: 0 }));
  const f = {
    seat: -1, id: 0, crew: [], round: 0, cup: null, line: [], fights: [], best: [], waits: false, bout: null, match: null, err: zeros(), back: 0, ended: null, frac: 0,
    get duel() { return duel; }, get before() { return mine(f.seat)(duel.before); }, get quiet() { return duel && !f.ended ? (now() - heard) / 1000 : 0; }, get on() { return !!duel && !f.ended; },
    take(m) {
      if (m.do === 'list') { f.line = m.line; f.fights = m.fights; f.best = m.best; f.cup = m.cup ? { ...m.cup, heard: now() } : null; f.waits = m.you === 'line'; }
      else if (m.do === 'pair') { Object.assign(f, { id: m.id, seat: m.seat, crew: mine(m.seat)(m.crew), round: m.cup?.left ?? 0, ended: null, waits: false, bout: null, match: null }); duel = null; }
      else if (m.do === 'go') {
        const same = duel && f.id === m.id; Object.assign(f, { id: m.id, seat: m.seat, crew: mine(m.seat)(m.crew), round: m.cup?.left ?? 0, ended: null, waits: false, err: zeros() }); if (!same) { said = []; q = 0; }
        duel = createDuel({ wides: wides(m.crew) }); duel.load(m.s); zero = null; sync(m.w); hist = new Map(); inputs = [...m.in]; dirty = Infinity; note(); Object.assign(f, seen(duel, f.seat)); return same ? 'again' : 'go';
      } else if (m.do === 'in' && duel) {
        sync(m.w); const own = m.i === f.seat && m.q >= 0 ? inputs.find((o) => o.sent && o.q === m.q) : null, o = { t: m.t, i: m.i, q: m.q, e: m.e };
        if (own) { own.sent = false; if (own.t !== m.t) { dirty = Math.min(dirty, own.t, m.t); own.t = m.t; } } else { inputs.push(o); dirty = Math.min(dirty, m.t); }
      } else if (m.do === 'st' && duel) {
        sync(m.w); const { t } = m.s; if (dirty <= t) again(pend); inputs = inputs.filter((o) => o.t > t - KEEP);
        if (t > duel.t) { duel.load(m.s); hist.clear(); note(); dirty = Infinity; } else if (hist.has(t) && !close(hist.get(t), m.s)) { hist.set(t, m.s); dirty = Math.min(dirty, t + 1); f.fixed = (f.fixed ?? 0) + 1; }
      } else if ((m.do === 'end' || m.do === 'off') && m.id === f.id) { f.ended = { won: m.won < 0 ? -1 : f.seat === 1 ? 1 - m.won : m.won, how: m.how }; if (m.do === 'off') duel = null; }
      return m.do;
    },
    put(e) { if (!duel || f.seat < 0 || f.ended) return; const c = clean(e); if (!c) return; const o = { t: Math.max(duel.t, Math.floor(wall())) + 1 + DELAY, i: f.seat, q: ++q, e: c, sent: true }; inputs.push(o); send({ t: o.t, q: o.q, e: c }); },
    run(dt = 1 / TPS) {
      const out = pend; pend = []; if (!duel) return out; again(out);
      const at = wall(), to = Math.floor(at); let most = 20 * TPS;
      while (duel.t < to && most-- && duel.match.phase !== 'done') one(out);
      f.frac = Math.max(0, Math.min(1, at - duel.t)); const k = Math.exp(-dt * 11); for (const e of f.err) for (const a of ['x', 'y', 'z', 'face']) e[a] *= k;
      return out;
    },
    drop() { duel = null; f.bout = f.match = null; f.ended = null; f.seat = -1; f.crew = []; },
  };
  return f;
}
