// The Brawl cup (docs/brawl.md, "The cup"): every Sunday evening at the Arena of Last Man Standing, whoever is there fights it out, and
// whoever loses is out. The server's side only; the fights themselves are net.js's. No DOM, no picture, no sockets.
//
//   const cup = createCup({ now, rand, kept, keep, fight, here, pay })
//     now() -> ms; kept: what keep(x) was given last (the draw, the prizes not paid yet)
//     fight(crew, cup, done)     begins a fight of two { id, name, who, wear, foe }; cup: what both are told of it, { left };
//                                done(won, wins): 0, 1 or -1 (neither of them came)
//     here(id) -> bool           they are at the Arena
//     pay(id, coins) -> bool     false: not now, it is tried again
//   cup.enter(id, { name, who, wear }) -> bool    into the hall, or another fighter for the next round; cup.out(id): out of the hall again
//   cup.has(id)                  in the hall, or still in the draw
//   cup.step()                   a few times a second
//   cup.view(id)                 { now, at (ms, the next one's start), open, hall: [names], run, rounds: [[{ a, b, who, won, wins }]], won (name), you: null | 'hall' | 'in' | 'out', place, coins }
//   cup.places                   [{ id, place }] of the last one that is over, people only, for what else hangs on it (the festival)
//   cup.rekey(was, to), cup.erase(id)
import { WIDE } from './roster.js';

const MIN = 60000, DAY = 86400000, WEEK = 7 * DAY;
// Phex on a fixed hour: "we should rotate that time weekly". So the hours (UTC) take turns, week by week: an evening in East Asia, in Europe, in America
// (choices) Sunday and these three hours; the hall opens half an hour before; seats in the draw; the pause between two rounds in seconds; coins for the place
export const CUP = Object.freeze({ day: 6, hours: Object.freeze([10, 18, 22]), open: 30 * MIN, late: 10 * MIN, least: 4, most: 32, pause: 20, coins: Object.freeze({ 1: 150, 2: 80, 3: 40, 0: 15 }) });
const weekOf = (ms) => Math.floor((ms / DAY + 3) / 7);   // from Monday, UTC, as the week's wins have it
export const cupOf = (week) => week * WEEK - 3 * DAY + CUP.day * DAY + CUP.hours[week % CUP.hours.length] * 60 * MIN;
export const cupOn = (ms) => { const w = weekOf(ms), at = cupOf(w); return at + 60 * MIN > ms ? at : cupOf(w + 1); };   // the one that is on counts for an hour
export const nextCup = (ms) => { const w = weekOf(ms), at = cupOf(w); return at > ms ? at : cupOf(w + 1); };
// how many are left in a round of so many fights: 2 is the final. The place of who goes out there: 2, 3 (both of the semifinals), 5, 9, 17
export const placeIn = (left) => left / 2 + 1;
const coinsFor = (place) => CUP.coins[place] ?? CUP.coins[0];
const FOES = ['doge', 'mechanic', 'punk-man', 'raider', 'captain', 'polar-bear', 'punk-woman', 'warrior', 'delinda', 'femme-fatale'];

export function createCup({ now = () => Date.now(), rand = Math.random, kept = null, keep = () => {}, fight = () => {}, here = () => true, pay = () => true } = {}) {
  let hall = [], S = kept?.draw ?? null, owed = kept?.owed ?? {}, tried = 0; const on = new Set();   // on: fights under way, `round:pair`
  const save = () => keep({ draw: S, owed }), same = (o) => o && { ...o }, find = (id) => S?.crew.find((c) => c.id === id);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rand() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const running = () => !!S && !S.done, still = (id) => running() && !!find(id) && !find(id).out;

  // who is in the hall is drawn; the computer fills up to four, eight, sixteen or thirty-two. Two of the computer meet in the first round only when one person came alone
  function draw(week) {
    const people = shuffle(hall.filter((h) => here(h.id)).slice(0, CUP.most)); hall = []; if (!people.length) return;
    let size = CUP.least; while (size < people.length) size *= 2;
    const who = shuffle(FOES.slice()), seats = Array(size).fill(null), order = [...shuffle(Array.from({ length: size / 2 }, (_, i) => i * 2)), ...shuffle(Array.from({ length: size / 2 }, (_, i) => i * 2 + 1))];
    people.forEach((p, i) => { seats[order[i]] = { ...p }; });
    for (let i = 0, n = 0; i < size; i++) seats[i] ??= { id: `cpu:${n}`, name: '', who: who[n % who.length], foe: n++ % 2 ? 'normal' : 'hard' };
    S = { week, crew: seats, rounds: [pairs(seats.map((c) => c.id))], next: 0, done: false, won: null }; on.clear(); save();
  }
  const pairs = (ids) => Array.from({ length: ids.length / 2 }, (_, i) => ({ a: ids[i * 2], b: ids[i * 2 + 1], won: null, wins: null }));
  const winner = (p) => (p.won === 0 ? p.a : p.won === 1 ? p.b : null);
  function gone(id, left) { const c = find(id); if (!c || c.out) return; c.out = true; c.place = placeIn(left); prize(c); }
  function prize(c) { if (c.foe) return; c.coins = coinsFor(c.place); owed[c.id] = (owed[c.id] ?? 0) + c.coins; tried = 0; }
  function over(r, i, won, wins) {
    const p = S?.rounds[r]?.[i]; on.delete(`${r}:${i}`); if (!p || p.won !== null || r !== S.rounds.length - 1) return;
    const left = S.rounds[r].length * 2; p.won = won; p.wins = wins ?? null; if (won !== 0) gone(p.a, left); if (won !== 1) gone(p.b, left);
    if (S.rounds[r].every((x) => x.won !== null)) {
      const ids = S.rounds[r].map(winner);
      if (ids.length > 1) { S.rounds.push(pairs(ids)); S.next = now() + CUP.pause * 1000; } else { S.done = true; S.won = ids[0]; const c = find(ids[0]); if (c) { c.place = 1; prize(c); } }
    }
    save();
  }
  function begin() {
    const r = S.rounds.length - 1; if (now() < S.next) return;
    S.rounds[r].forEach((p, i) => {
      if (S.done || p.won !== null || on.has(`${r}:${i}`)) return; const a = find(p.a), b = find(p.b);
      if (!a || !b) { over(r, i, a ? 0 : b ? 1 : -1); return; }   // nobody on the other side: on without a fight
      on.add(`${r}:${i}`); fight([same(a), same(b)], { left: S.rounds[r].length * 2 }, (won, wins) => over(r, i, won, wins));
    });
  }
  const api = {
    enter(id, { name, who, wear } = {}) {
      if (!Object.hasOwn(WIDE, who ?? '')) return false; const o = { id, name: String(name ?? 'Player'), who, wear: wear ?? null };
      if (still(id)) { Object.assign(find(id), o); save(); return true; }
      if (!api.open || running()) return false; const was = hall.find((h) => h.id === id);
      if (was) Object.assign(was, o); else if (hall.length < CUP.most) hall.push(o); else return false; return true;
    },
    out(id) { hall = hall.filter((h) => h.id !== id); },
    has: (id) => still(id) || hall.some((h) => h.id === id),
    get open() { const left = nextCup(now()) - now(); return left <= CUP.open; },
    step() {
      const w = weekOf(now()), at = cupOf(w);
      if (!running() && hall.length && !api.open) { if (now() >= at && now() < at + CUP.late && S?.week !== w) draw(w); else hall = []; }
      if (running()) begin();
      if (now() - tried >= 5000) { tried = now(); let paid = false; for (const [id, n] of Object.entries(owed)) if (pay(id, n)) { delete owed[id]; paid = true; } if (paid) save(); }
    },
    view(id) {
      const me = find(id), pub = (x) => { const c = find(x); return c ? { name: c.name, who: c.who } : null; };
      return { now: now(), at: nextCup(now()), open: api.open && !running(), hall: hall.map((h) => h.name), run: running(), rounds: S ? S.rounds.map((R) => R.map((p) => ({ a: pub(p.a), b: pub(p.b), won: p.won, wins: p.wins }))) : [], won: S?.done ? pub(S.won) : null,
        you: still(id) && !S.done ? 'in' : hall.some((h) => h.id === id) ? 'hall' : me ? 'out' : null, place: me?.place ?? 0, coins: me?.coins ?? 0 };
    },
    get places() { return S?.done ? S.crew.filter((c) => !c.foe).map((c) => ({ id: c.id, place: c.place })) : []; },
    rekey(was, to) {
      for (const h of hall) if (h.id === was) h.id = to;
      if (S) { for (const c of S.crew) if (c.id === was) c.id = to; for (const p of S.rounds.flat()) { if (p.a === was) p.a = to; if (p.b === was) p.b = to; } if (S.won === was) S.won = to; }
      if (owed[was]) { owed[to] = (owed[to] ?? 0) + owed[was]; delete owed[was]; } save();
    },
    // their name and key go; the draw stays as it was fought
    erase(id) { api.out(id); delete owed[id]; const c = find(id); if (c) { api.rekey(id, `gone:${S.crew.indexOf(c)}`); Object.assign(c, { name: '?', wear: null }); delete owed[c.id]; } save(); },
  };
  return api;
}
