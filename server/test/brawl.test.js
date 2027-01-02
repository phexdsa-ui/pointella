// Brawl for two online (games/brawl/net.js, docs/brawl.md "Online"): a fight kept and put back, both phones and the server with the same
// fight over slow lines, late gestures, who waits, leaving, a lost line, watching, the week's wins; then the galaxy's own messages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDuel, seen } from '../../games/brawl/duel.js';
import { createFoe } from '../../games/brawl/foe.js';
import { AGAIN, AWAY, clean, createArena, createFollower, IDLE, LOAD, WINDOW } from '../../games/brawl/net.js';
import { WIDE } from '../../games/brawl/roster.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const copy = (m) => JSON.parse(JSON.stringify(m));
// a line that takes `ms` each way (and up to `more`), a clock in hand in steps of 1/60 s, the server every 100 ms as the real one
function world({ ms = 50, more = 0, kept = null } = {}) {
  const w = { now: 1e12, post: [], kept: null, phones: {}, n: 0 }; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  w.arena = createArena({ now: () => w.now, kept, keep: (x) => { w.kept = copy(x); } });
  const line = () => { let last = 0; return (fn) => { const at = Math.max(last, w.now + ms + rnd() * more); last = at; w.post.push({ at, fn }); }; };   // in order, as a socket has it
  w.phone = (id, who = 'captain') => {
    const up = line(), down = line(), off = rnd() * 1e6, p = { id, who, happened: [], got: [], cut: false };
    p.f = createFollower({ now: () => w.now + off, send: (m) => { if (!p.cut) { const c = copy(m); up(() => w.arena.input(id, c)); } } });
    p.hear = (m) => { const c = copy(m); down(() => { if (p.cut) return; p.got.push(c); p.f.take(c); if (c.do === 'pair') up(() => w.arena.ready(id)); }); };
    p.seek = () => w.arena.seek(id, { name: id.toUpperCase(), who }); w.arena.look(id, p.hear); w.phones[id] = p; return p;
  };
  w.go = (secs, each = () => {}) => { for (let i = 0; i < Math.round(secs * 60); i++) { w.now += 1000 / 60; w.post.sort((a, b) => a.at - b.at); while (w.post[0]?.at <= w.now) w.post.shift().fn(); if (w.n++ % 6 === 0) w.arena.step(); for (const p of Object.values(w.phones)) p.happened.push(...p.f.run()); if (each(i) === true) return; } };
  return w;
}
const bot = (p, level, seed) => { const foe = createFoe(level, { seed }); let was = 0; return () => { const f = p.f; if (!f.on || f.match.phase !== 'fight' || f.duel.t === was) return; was = f.duel.t; foe.think(Object.assign(Object.create(f.bout), { input: (e) => f.put(e) }), 0); }; };
function two(o) { const w = world(o), a = w.phone('a'), b = w.phone('b', 'polar-bear'); a.seek(); b.seek(); w.go(2); return { w, a, b, F: w.arena.fights[0] }; }

test('a fight is kept as plain data and goes on from there the same', () => {
  const play = (d, P, n) => { for (let i = 0; i < n; i++) { if (d.match.phase === 'fight') P.forEach((p, k) => p.think(d.bout, k)); d.tick(); } };
  const d = createDuel({ wides: [0, 0.9] }), P = [createFoe('hard', { seed: 3 }), createFoe('hard', { seed: 9 })]; let hyper = 0, rounds = new Set();
  for (let i = 0; i < 60; i++) {
    play(d, P, 50); if (d.bout.hyper) hyper++; rounds.add(d.match.round); const s = copy(d.save()), e = createDuel({ wides: [0, 0.9] }); e.load(s);
    for (let k = 0; k < 40; k++) { d.tick(); e.tick(); } assert.deepEqual(copy(e.save()), copy(d.save()), `part ${i}`);
  }
  assert.ok(rounds.size > 1); assert.ok(hyper > 0, 'a hyper was under way in one of them');
});
test('seen from the other side it is the same fight, turned round', () => {
  const d = createDuel(), a = seen(d, 0), b = seen(d, 1); for (let i = 0; i < 80; i++) d.tick(); d.input({ type: 'swipe', dir: 'f', power: 1, lean: 0 }, 1); for (let i = 0; i < 20; i++) d.tick();
  assert.equal(b.bout.me, d.bout.who[1]); assert.equal(a.bout.rival, b.bout.me); assert.deepEqual(b.bout.who.map((f) => f.id), [1, 0]); assert.equal(b.bout.me.act, 'strike'); assert.equal(a.bout.gap(1), b.bout.gap(0));
});
for (const [name, o] of [['a quick line', { ms: 15 }], ['across the ocean', { ms: 60, more: 25 }], ['a slow and uneven line', { ms: 130, more: 120 }]]) test(`both phones and the server have the same fight to its end: ${name}`, () => {
  const { w, a, b } = two(o), A = bot(a, 'hard', 4), B = bot(b, 'normal', 8); let most = 0, far = 0, n = 0;
  assert.equal(a.f.crew[0].name, 'A'); assert.equal(b.f.crew[0].name, 'B'); assert.equal(b.f.crew[1].who, 'captain');
  w.go(400, () => { A(); B(); most = Math.max(most, a.f.back); if (a.f.on && b.f.on) { n++; if (Math.abs(a.f.duel.t - b.f.duel.t) > 12) far++; } return a.f.ended && b.f.ended; });
  assert.ok(a.f.ended && b.f.ended, 'it ended'); assert.equal(a.f.ended.how, 'fought'); assert.equal(a.f.ended.won, 1 - b.f.ended.won); assert.ok(far < n * 0.02, `the clocks go together: ${far} of ${n}`);
  w.go(1); const best = a.f.ended.won === 0 ? 'A' : 'B'; assert.deepEqual(w.arena.best.map((x) => [x.name, x.wins]), [[best, 1]]); assert.equal(a.f.match.won, a.f.ended.won, 'the phone\'s own fight says the same'); assert.ok(most < 60, `goes back ${most} ticks at most`);
  const hits = (p, who) => p.happened.filter((e) => e.kind === 'hit' && e.who === who).length; assert.ok(Math.abs(hits(a, 1) - hits(b, 0)) <= Math.max(3, hits(a, 1) * (o.ms > 100 ? 0.5 : 0.2)), `told once: ${hits(a, 1)} ${hits(b, 0)}`);
});
test('your own gesture counts at once, the other phone has it a moment later, the same tick for all', () => {
  const { w, a, b, F } = two({ ms: 50 }); w.go(1); a.f.put({ type: 'tap' }); w.go(0.06); assert.equal(a.f.bout.me.act, 'strike'); assert.equal(b.f.bout.rival.act, 'stand');
  w.go(0.1); assert.equal(b.f.bout.rival.act, 'strike'); assert.equal(b.f.bout.rival.at, b.f.duel.t - a.f.duel.t + a.f.bout.me.at); w.go(0.4); assert.equal(F.duel.bout.who[a.f.seat].last, 'jab'); assert.equal(a.f.fixed ?? 0, 0); assert.ok(b.f.back > 0);
});
test('one that comes too late counts from the next tick for everybody', () => {
  const { w, a, b, F } = two({ ms: 200 }); w.go(1.5); const at = a.f.duel.t; a.f.put({ type: 'tap' }); w.go(0.5); const o = a.got.find((m) => m.do === 'in'); assert.ok(o.t > at + 3, 'moved'); w.go(0.5);
  const s = (f) => copy(f.duel.save().bout.who.map((m) => [m.x, m.hp, m.seq])); assert.deepEqual(s(a.f), s(b.f)); assert.ok(F.duel.t <= a.f.duel.t);
});
test('a phone that works something out differently is set right within a second', () => {
  const { w, a, F } = two(); w.go(1); a.f.duel.bout.me.hp = 40; w.go(1.3); assert.equal(a.f.bout.me.hp, 100); assert.ok(a.f.fixed > 0); assert.equal(F.duel.bout.me.hp, 100);
});
test('every fighter of the roster has its thickness', () => { for (const [id, R] of Object.entries(RIGGED)) if (R.texture && !R.stiff && !R.guest) assert.ok(WIDE[id] >= 0, `${id}: a line in WIDE (games/brawl/roster.js)`); });
test('what a phone may say', () => {
  for (const e of [null, {}, { type: 'win' }, { type: 'swipe', dir: 'x' }, { type: 'turn', from: 'f' }, { type: 'side', dir: 'f' }, { type: 'swipe', dir: ['f'] }]) assert.ok(!clean(e), JSON.stringify(e));
  assert.deepEqual(clean({ type: 'swipe', dir: 'f', power: 99, lean: 'x', hp: 5 }), { type: 'swipe', dir: 'f', power: 1, lean: 0 });
  const { w, F } = two(); w.go(1); assert.equal(w.arena.input('c', { t: 1, q: 1, e: { type: 'tap' } }), false); let took = 0; for (let i = 0; i < 300; i++) took += w.arena.input('a', { t: 1e9, q: i + 1, e: { type: 'tap' } }); assert.ok(took <= 60); assert.ok(F.todo.every((o) => o.t <= F.duel.t + 2 * WINDOW + 8));
});
test('who waits is paired, the third waits on; nobody waits with no fighter', () => {
  const w = world(), P = ['a', 'b', 'c'].map((id) => w.phone(id)); w.arena.seek('a', { name: 'A', who: 'constructor' }); assert.equal(w.arena.line.length, 0); P[0].seek(); w.go(0.3); assert.equal(P[0].f.waits, true); assert.deepEqual(P[2].f.line, ['A']);
  P[1].seek(); P[2].seek(); w.go(2); assert.equal(w.arena.fights.length, 1); assert.deepEqual(P[0].f.line, ['C']); assert.ok(P[0].f.on && P[1].f.on && !P[2].f.on); assert.deepEqual(P[2].f.fights[0].names, ['A', 'B']);
  w.arena.leave('c'); w.go(0.3); assert.equal(w.arena.line.length, 0);
});
test('leaving gives the other one the win; not loaded in time calls it off', () => {
  const { w, a, b } = two(); w.go(1); w.arena.leave('a'); w.go(0.5); assert.deepEqual(b.f.ended, { won: 0, how: 'left' }); assert.deepEqual(a.f.ended, { won: 1, how: 'left' }); assert.equal(w.arena.best[0].name, 'B'); w.go(2); assert.equal(w.arena.fights.length, 0);
  const v = world(), got = []; for (const id of ['x', 'y']) { v.arena.look(id, (m) => got.push(m)); v.arena.seek(id, { name: id, who: 'doge' }); } v.arena.ready('x'); v.go(LOAD + 1); assert.equal(got.filter((m) => m.do === 'off').length, 2); assert.equal(v.arena.best.length, 0);
});
test('a lost line: some seconds to come back, into the same fight; after that it is lost', () => {
  const { w, a, b, F } = two(); w.go(1); a.f.put({ type: 'stick', on: true, f: 1, u: 0, soon: 0 }); w.go(0.5); a.cut = true; w.arena.unlook('a'); w.go(3); assert.equal(F.duel.bout.who[a.f.seat].stick.on, false, 'the finger is lifted'); a.cut = false; w.arena.look('a', a.hear); w.go(1);
  assert.ok(a.f.on && Math.abs(a.f.duel.t - b.f.duel.t) < 4); assert.ok(!F.done); a.cut = true; w.arena.unlook('a'); w.go(AWAY + 1); assert.deepEqual(b.f.ended, { won: 0, how: 'away' });
});
test('nobody moves: it is called off', () => { const { w, a } = two(); w.go(IDLE + 2); assert.equal(a.f.ended?.won, -1); assert.equal(w.arena.best.length, 0); });
test('looking on: the same fight a moment later, with nothing played again', () => {
  const { w, a, b, F } = two({ ms: 60, more: 20 }), c = w.phone('c'), A = bot(a, 'hard', 2), B = bot(b, 'hard', 5); w.go(4, () => { A(); B(); }); w.arena.watch('c', F.id); let back = 0; w.go(12, () => { A(); B(); back = Math.max(back, c.f.back); });
  assert.equal(c.f.seat, -1); assert.ok(c.f.on); assert.equal(back, 0); assert.equal(c.f.fixed ?? 0, 0); assert.ok(c.happened.some((e) => e.kind === 'hit')); assert.ok(c.f.duel.t < a.f.duel.t && c.f.duel.t > a.f.duel.t - 45); c.f.put({ type: 'tap' }); assert.equal(w.arena.input('c', { t: 1, q: 1, e: { type: 'tap' } }), false);
  w.arena.watch('c', 99); w.go(0.3); assert.equal(c.got.at(-1).do === 'off' || c.got.some((m) => m.do === 'off' && m.id === 99), true);
});
test('the week\'s wins: kept, only so many against the same one, gone with a player, new on Monday', () => {
  const w = world(); w.phone('a'); w.phone('b'); const win = () => { w.phones.a.seek(); w.phones.b.seek(); w.go(1.5); w.arena.leave('b'); w.go(1.5); }; for (let i = 0; i < AGAIN + 2; i++) win(); assert.deepEqual(w.arena.best.map((b) => b.wins), [AGAIN]);
  const v = world({ kept: w.kept }); assert.equal(v.arena.best[0].wins, AGAIN); v.arena.rekey('a', 'z'); assert.equal(v.arena.best[0].id, 'z'); v.arena.erase('z'); assert.equal(v.arena.best.length, 0); assert.ok(!JSON.stringify(v.kept).includes('z|'));
  w.now += 8 * 86400000; win(); assert.deepEqual(w.arena.best.map((b) => b.wins), [1]);
});
test('over the galaxy\'s line: only at the Arena, the name is the server\'s, a closed line ends it', () => {
  let now = 1e12; const lobby = createLobby({ seed: () => 5, now: () => now, explore: true }), go = (s) => { for (let i = 0; i < s * 10; i++) { now += 100; lobby.step(0.1); } };
  const join = (name) => { const said = [], c = lobby.connect((t) => said.push(JSON.parse(t))), say = (m) => c.message(JSON.stringify(m)); say({ t: 'hello', v: VERSION }); say({ t: 'galaxy', name }); return { said, say, c, of: (what) => said.filter((m) => m.t === 'arena' && m.m.do === what).map((m) => m.m), token: said.find((m) => m.t === 'welcome').token }; };
  const A = join('Ann'), B = join('Bob'), gal = lobby.galaxy.gal; for (const P of [A, B]) P.say({ t: 'arena', do: 'look' });
  A.say({ t: 'arena', do: 'seek', who: 'captain' }); assert.ok(A.said.some((m) => m.t === 'no' && m.name === 'arena')); assert.equal(lobby.arena.line.length, 0);
  for (const P of [A, B]) { P.say({ t: 'cmd', name: 'jump', args: [gal.aeries[lobby.galaxy.person(P.token).team]] }); P.say({ t: 'cmd', name: 'jump', args: [gal.fairs[0][0]] }); P.say({ t: 'arena', do: 'seek', who: 'captain', name: 'Fake' }); }
  assert.deepEqual(A.of('pair')[0].crew.map((c) => c.name), ['Ann', 'Bob']); assert.ok(!JSON.stringify(A.of('pair')).includes(B.token), 'no keys of others'); for (const P of [A, B]) P.say({ t: 'arena', do: 'ready' }); go(3); assert.ok(A.of('st').length > 0);
  B.say({ t: 'arena', do: 'in', m: { t: 1, q: 1, e: { type: 'tap' } } }); assert.equal(A.of('in').at(-1).e.type, 'tap'); B.c.close(); go(AWAY + 1); assert.deepEqual([A.of('end')[0].won, A.of('end')[0].how], [0, 'away']);
});
