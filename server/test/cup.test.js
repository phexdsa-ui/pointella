// The Brawl cup (games/brawl/cup.js, docs/brawl.md "The cup"): when it is, who gets in, the draw, rounds, who does not come, coins, a
// restart in the middle, and a whole cup on the real fights with computer fighters over a made-up line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCup, cupOf, cupOn, nextCup, CUP } from '../../games/brawl/cup.js';
import { createArena, createFollower, LOAD } from '../../games/brawl/net.js';
import { createFoe } from '../../games/brawl/foe.js';
import { openDisk } from '../lms/disk.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const copy = (m) => JSON.parse(JSON.stringify(m)), SUNDAY = Date.UTC(2027, 0, 3, 18), MIN = 60000, NEXT = Date.UTC(2027, 0, 10, 22);
function hall(names, { kept = null, away = [] } = {}) {
  const w = { now: SUNDAY - 20 * MIN, fights: [], paid: {}, kept: null, no: new Set() };
  w.make = (k) => createCup({ now: () => w.now, rand: () => 0.4, kept: k, keep: (x) => { w.kept = copy(x); }, here: (id) => !away.includes(id), pay: (id, n) => !w.no.has(id) && !!(w.paid[id] = (w.paid[id] ?? 0) + n), fight: (crew, cup, done) => w.fights.push({ crew, cup, done, left: cup.left }) });
  w.cup = w.make(kept); for (const n of names) w.cup.enter(n, { name: n.toUpperCase(), who: 'captain' });
  w.start = () => { w.now = SUNDAY + 100; w.cup.step(); }; w.on = (s) => { w.now += s * 1000; w.cup.step(); };
  w.win = (pick) => { for (const f of w.fights.splice(0)) { const i = pick(f.crew); f.done(i, i === 0 ? [2, 1] : [0, 2]); } }; return w;
}
test('every Sunday, at another hour each week', () => {
  assert.equal(new Date(SUNDAY).getUTCDay(), 0); assert.equal(nextCup(SUNDAY - 1), SUNDAY); assert.equal(nextCup(SUNDAY), NEXT); assert.equal(nextCup(SUNDAY + 5 * 86400000), NEXT);
  assert.equal(cupOn(SUNDAY + 30 * MIN), SUNDAY); assert.equal(cupOn(SUNDAY + 61 * MIN), NEXT); assert.equal(cupOf(Math.floor((SUNDAY / 86400000 + 3) / 7)), SUNDAY);
  const at = []; for (let t = SUNDAY - 1, i = 0; i < 6; i++) { t = nextCup(t); at.push(new Date(t)); } assert.deepEqual(at.map((d) => d.getUTCHours()), [18, 22, 10, 18, 22, 10]); assert.ok(at.every((d) => d.getUTCDay() === 0)); assert.deepEqual(at.map((d) => d.getUTCDate()), [3, 10, 17, 24, 31, 7]);
});
test('the hall opens half an hour before; only known fighters; who leaves or is not there is not drawn', () => {
  const w = hall([]); w.now = SUNDAY - 31 * MIN; assert.equal(w.cup.enter('a', { name: 'A', who: 'captain' }), false); w.now = SUNDAY - 29 * MIN; assert.equal(w.cup.enter('a', { name: 'A', who: 'constructor' }), false);
  for (const id of ['a', 'b', 'c']) assert.ok(w.cup.enter(id, { name: id, who: 'captain' })); assert.equal(w.cup.view('a').you, 'hall'); w.cup.out('b'); assert.equal(w.cup.view('b').you, null); w.start(); assert.deepEqual(w.cup.view('a').hall, []); assert.equal(w.cup.has('b'), false);
  const v = hall(['a', 'b', 'c'], { away: ['c'] }); v.start(); assert.equal(v.cup.has('c'), false); assert.ok(v.cup.has('a')); assert.equal(v.cup.enter('c', { name: 'C', who: 'captain' }), false, 'too late');
  const n = hall([]); n.start(); assert.equal(n.fights.length, 0); assert.equal(n.cup.view('x').run, false);
});
test('the computer fills up, and every person who can meets one first', () => {
  for (const [n, size] of [[1, 4], [3, 4], [4, 4], [5, 8], [9, 16], [32, 32], [40, 32]]) {
    const w = hall(Array.from({ length: n }, (_, i) => `p${i}`)); w.start(); assert.equal(w.fights.length, size / 2, `${n}`); const both = w.fights.filter((f) => f.crew.every((c) => c.foe)).length; assert.equal(both, n === 1 ? 1 : 0, `${n}`);
    assert.equal(w.fights.flatMap((f) => f.crew).filter((c) => !c.foe).length, Math.min(n, 32)); assert.equal(new Set(w.fights.flatMap((f) => f.crew.map((c) => c.id))).size, size);
  }
});
test('rounds to the winner, a pause between them, places and coins once', () => {
  const w = hall(['a', 'b', 'c', 'd', 'e']); w.start(); assert.equal(w.fights[0].left, 8); const rank = (c) => (c.foe ? 9 : 'abcde'.indexOf(c.id)), best = (crew) => (rank(crew[0]) < rank(crew[1]) ? 0 : 1);
  w.win(best); assert.equal(w.fights.length, 0); w.on(CUP.pause - 2); assert.equal(w.fights.length, 0, 'a pause'); w.on(3); assert.equal(w.fights.length, 2); assert.equal(w.fights[0].left, 4);
  assert.ok(w.cup.enter('a', { name: 'A', who: 'doge' }), 'another fighter for the next round'); w.win(best); w.on(21); assert.equal(w.fights[0].left, 2); assert.equal(w.fights[0].crew.find((c) => c.id === 'a').who, 'doge'); w.win(best); w.on(6);
  const v = w.cup.view('a'); assert.equal(v.won.name, 'A'); assert.equal(v.run, false); assert.equal(v.you, 'out'); assert.equal(v.place, 1); assert.equal(v.rounds.length, 3); assert.equal(w.paid.a, CUP.coins[1]); assert.deepEqual(Object.keys(w.paid).sort(), ['a', 'b', 'c', 'd', 'e']);
  assert.equal(w.cup.places.filter((p) => p.place === 2).length <= 1, true); assert.ok(w.cup.places.every((p) => 'abcde'.includes(p.id)));
  w.on(600); assert.equal(w.fights.length, 0, 'one a week'); assert.equal(w.paid.a, CUP.coins[1]); w.now = NEXT - 29 * MIN; assert.ok(w.cup.view('a').open); assert.equal(w.cup.view('a').at, NEXT); assert.equal(w.cup.view('b').won.name, 'A', 'the name stays up for the week');
});
test('coins wait for who is not in the galaxy, over a restart too', () => {
  const w = hall(['a']); w.no.add('a'); w.start(); w.win((crew) => crew.findIndex((c) => c.id !== 'a')); w.on(6); assert.equal(w.paid.a, undefined); w.no.clear(); w.cup = w.make(w.kept); w.on(6); assert.equal(w.paid.a, CUP.coins[3]); w.on(6); assert.equal(w.paid.a, CUP.coins[3]);
});
test('neither came: nobody goes on, the next one is through without a fight', () => {
  const w = hall(['a', 'b', 'c', 'd']); w.start(); const [f, g] = w.fights.splice(0); f.done(-1, null); g.done(0, [2, 0]); w.on(21); assert.equal(w.fights.length, 0); assert.equal(w.cup.view('x').won.name, g.crew[0].name);
  const v = hall(['a', 'b', 'c', 'd']); v.start(); for (const x of v.fights.splice(0)) x.done(-1, null); v.on(21); v.on(1); assert.equal(v.cup.view('x').run, false); assert.equal(v.cup.view('x').won, null);
});
test('a server that starts again in the middle goes on with the round', () => {
  const w = hall(['a', 'b', 'c', 'd']); w.start(); const [f] = w.fights.splice(0); f.done(0, [2, 0]); w.cup = w.make(w.kept); w.on(1); assert.equal(w.fights.length, 1, 'only the one that was not over'); w.win(() => 0); w.on(21); assert.equal(w.fights[0].left, 2);
});
test('another key, and someone deleted', () => {
  const w = hall(['a', 'b', 'c', 'd']); w.start(); w.cup.rekey('a', 'z'); assert.ok(w.cup.has('z') && !w.cup.has('a')); w.cup.erase('b'); assert.ok(!JSON.stringify(w.kept).includes('"B"') && !JSON.stringify(w.kept).includes(':"b"')); w.win(() => 0); w.on(21); w.win(() => 0); w.on(6); assert.ok(!('b' in w.paid));
});

// ---- on the real fights ----
function world(ms = 50) {
  const w = { now: SUNDAY - 5 * MIN, post: [], phones: [], n: 0, paid: {} };
  w.arena = createArena({ now: () => w.now, cup: { pay: (id, n) => !!(w.paid[id] = (w.paid[id] ?? 0) + n) } });
  w.phone = (id, level, loads = true) => {
    const later = (fn) => w.post.push({ at: w.now + ms, fn }), p = { id, got: [] }, foe = level && createFoe(level, { seed: id.charCodeAt(0) }); let was = 0;
    p.f = createFollower({ now: () => w.now, send: (m) => later(() => w.arena.input(id, copy(m))) }); w.arena.look(id, (m) => { const c = copy(m); later(() => { p.got.push(c); p.f.take(c); if (c.do === 'pair' && loads) later(() => w.arena.ready(id)); }); });
    p.go = () => { const f = p.f; f.run(1 / 60); if (!foe || !f.on || f.match.phase !== 'fight' || f.duel.t === was) return; was = f.duel.t; foe.think(Object.assign(Object.create(f.bout), { input: (e) => f.put(e) }), 0); }; w.phones.push(p); return p;
  };
  w.go = (secs, until = () => false) => { for (let i = 0; i < secs * 60; i++) { w.now += 1000 / 60; for (const o of w.post.filter((x) => x.at <= w.now)) o.fn(); w.post = w.post.filter((x) => x.at > w.now); if (w.n++ % 6 === 0) w.arena.step(); for (const p of w.phones) p.go(); if (until()) return true; } return false; }; return w;
}
test('a whole cup: two people, two of the computer, to the winner', () => {
  const w = world(), a = w.phone('a', 'hard'), b = w.phone('b', 'normal'), c = w.phone('c'); for (const p of [a, b]) w.arena.enter(p.id, { name: p.id.toUpperCase(), who: 'captain' });
  w.go(1); assert.deepEqual(c.f.cup.hall, ['A', 'B']); assert.equal(a.f.cup.you, 'hall'); w.arena.seek('a', { name: 'A', who: 'captain' }); assert.equal(w.arena.line.length, 0, 'not in two places');
  w.go(310, () => a.f.on && b.f.on); assert.equal(a.f.round, 4); assert.equal(w.arena.fights.length, 2); w.go(1); assert.equal(c.f.fights.length, 2); assert.equal(c.f.fights[0].cup, 4);
  let hits = 0; const foe = a.f.crew[1]; assert.equal(foe.name, ''); w.go(60, () => { hits = Math.max(hits, a.f.bout?.rival.seq ?? 0); return false; }); assert.ok(hits > 3, `the computer fights: ${hits}`);
  assert.ok(w.go(1500, () => w.arena.cup.view('a').won), 'it comes to an end'); w.go(7); const v = w.arena.cup.view('a'); assert.equal(v.rounds.length, 2); assert.ok(v.rounds.flat().every((p) => p.won >= 0 && p.wins)); assert.ok(w.paid.a >= 40 && w.paid.b >= 40);
  assert.equal(w.arena.best.length, v.rounds.flat().filter((p) => ['A', 'B'].includes(p.a.name) && ['A', 'B'].includes(p.b.name)).length, 'a win over the computer is none of the week\'s wins');
});
test('who does not load or leaves is out, the other one goes on', () => {
  const w = world(), a = w.phone('a', 'hard'), b = w.phone('b', null, false); for (const id of ['a', 'b']) w.arena.enter(id, { name: id, who: 'captain' }); assert.ok(w.go(320, () => a.f.on)); w.arena.leave('a'); w.go(1); assert.equal(w.arena.cup.view('a').you, 'out'); assert.equal(a.f.ended.won, 1);
  w.go(LOAD + 2); assert.equal(w.arena.cup.view('b').you, 'out'); assert.ok(w.go(900, () => w.arena.cup.view('a').won), 'the computers fight the final'); assert.equal(w.arena.cup.view('a').won.name, '');
});
test('through the galaxy: among the events, only at the Arena, coins on the account', async () => {
  let clock = SUNDAY - 3 * 3600000; const disk = await openDisk(':memory:'), lobby = createLobby({ seed: () => 5, disk, news: [], calendar: [], now: () => clock }), got = [], of = (t) => got.filter((m) => m.t === t);
  const c = lobby.connect((x) => got.push(JSON.parse(x))), tell = (m) => c.message(JSON.stringify(m)), go = (s) => { for (let i = 0; i < s * 10; i++) { clock += 100; lobby.step(0.1); } };
  tell({ t: 'hello', v: VERSION }); tell({ t: 'galaxy', name: 'Ann' }); const token = of('welcome')[0].token; go(1);
  tell({ t: 'calendar' }); const e = of('calendar').at(-1).list.find((x) => x.id.includes('cup')); assert.equal(e.at, SUNDAY); assert.equal(e.title, 'Brawl cup'); assert.ok(e.place); tell({ t: 'calendar', do: 'answer', id: e.id, a: 'yes' });
  clock = SUNDAY - 29 * MIN; go(40); tell({ t: 'mail' }); assert.ok(JSON.stringify(of('mail').at(-1)).includes('It starts in half an hour.'));
  tell({ t: 'arena', do: 'look' }); tell({ t: 'arena', do: 'enter', who: 'captain' }); assert.equal(of('no').at(-1)?.name, 'arena'); assert.equal(lobby.arena.cup.has(token), false);
  const gal = lobby.galaxy.gal; for (const sys of [gal.aeries[lobby.galaxy.person(token).team], gal.fairs[0][0]]) tell({ t: 'cmd', name: 'jump', args: [sys] }); tell({ t: 'arena', do: 'look' }); tell({ t: 'arena', do: 'enter', who: 'captain', name: 'Fake' });
  const said = (what) => of('arena').filter((m) => m.m.do === what).map((m) => m.m); assert.deepEqual(said('list').at(-1).cup.hall, ['Ann']); assert.equal(said('list').at(-1).cup.you, 'hall');
  clock = SUNDAY - 1000; go(3); assert.equal(said('pair').at(-1).cup.left, 4); tell({ t: 'arena', do: 'leave' }); go(7); assert.equal(said('list').at(-1).cup.you, 'out');
  const m = lobby.matches?.find?.((x) => x.seats.has(token)); if (m) assert.equal(m.g.P(m.seats.get(token).pid).pts.coins, 40); else assert.fail('no match to look at');
});
