// The race for everybody (games/race/meet.js, docs/lms/fairs.md "The race for real"): its clock, the grid, people and the computer's
// pilots, what a phone may report, who hears what, the week's best times; then over the galaxy's own messages (server/lms/match.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCourse } from '../../games/race/course.js';
import { createFollower, createMeet, EVERY, LINE } from '../../games/race/meet.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const course = createCourse(), START = 5000 * EVERY * 1000;   // a start, by the clock
const copy = (m) => JSON.parse(JSON.stringify(m));
function world(before = 20, more = {}) {   // a clock in hand, `before` seconds to the start
  const w = { now: START - before * 1000, kept: [] }; w.meet = createMeet({ course, now: () => w.now, keep: (x) => w.kept.push(copy(x)), ...more });
  w.phone = (id, o = {}) => { const f = createFollower({ course, now: () => w.now, ...o }); f.heard = []; w.meet.look(id, (m) => { const c = copy(m); f.heard.push(c); f.take(c); }); return f; };
  w.go = (secs, each = () => {}) => { for (let i = 0; i < Math.round(secs * 10); i++) { w.now += 100; w.meet.step(); each(); } };
  return w;
}
// a phone that flies its ship (by the computer's hand) and reports it
const fly = (w, id, f) => () => { if (f.race && f.mine) { f.race.me.bot = true; f.run(0.1); if (f.race.t > 0) w.meet.report(id, copy(f.race.pack(0))); } };

test('a race every five minutes by the clock, with six of the computer\'s pilots when nobody comes', () => {
  const w = world(), f = w.phone('w'); w.go(1); assert.equal(w.meet.race, null); assert.ok(Math.abs(f.left() - 19) < 0.2);
  w.go(19 - LINE + 0.2); assert.equal(f.race.all.length, 6, 'on the grid before the start'); assert.ok(f.race.t < 0);
  assert.equal(new Set(f.crew.map((c) => c.name)).size, 6); assert.equal(new Set(f.crew.map((c) => c.colour)).size, 6); assert.equal(new Set(f.crew.map((c) => c.fleet)).size, 6);
  let worst = 0, jumps = 0; w.go(LINE + 120, () => { jumps += f.run(0.1).filter((e) => e.kind === 'rift' || e.kind === 'back').length; if (f.race && w.meet.race?.t > 2) f.race.all.forEach((r, i) => { worst = Math.max(worst, Math.abs(f.race.along(r) - w.meet.race.along(w.meet.race.all[i]))); }); });
  assert.ok(worst < 60, `who looks sees them where they are: off by ${worst} of ${course.tracks[0].len}`); assert.ok(jumps > 4, `jumps: ${jumps}`);
  assert.ok(w.meet.last && !w.meet.last.person && w.meet.last.time > 80); assert.deepEqual(w.meet.best, [], 'the computer has no best times'); assert.equal(f.race, null, 'over: nothing flies');
  const again = world(), g = again.phone('w'); again.go(14); assert.deepEqual(g.crew, world1()); function world1() { const q = world(), h = q.phone('x'); q.go(14); return h.crew; }   // the same clock, the same race
});

test('people fly in it: they start last, in the colour they picked, the computer fills up; each sees the others', () => {
  const w = world(), a = w.phone('a'), b = w.phone('b'), look = w.phone('c', { watch: true });
  w.meet.join('a', { name: 'Ann', fleet: 'dice', colour: 2 }); w.meet.join('b', { name: 'Ben', fleet: 'orb', colour: 2 }); w.go(1); assert.deepEqual(look.line, ['Ann', 'Ben']); assert.equal(b.place, 1);
  w.go(14); assert.ok(a.mine && b.mine && !look.mine); assert.equal(a.crew[0].name, 'Ann'); assert.equal(b.crew[0].name, 'Ben'); assert.equal(a.crew.filter((c) => c.person).length, 2);
  assert.equal(a.crew[0].colour, 2); assert.notEqual(b.crew[0].colour, 2, 'a colour that is taken: another one');
  const o = a.race.order().map((r) => a.crew[r.i].name); assert.deepEqual(o.slice(-2).sort(), ['Ann', 'Ben'], 'last on the grid'); assert.deepEqual(a.race.all.map((r) => r.s).sort((x, y) => x - y), w.meet.race.all.map((r) => r.s).sort((x, y) => x - y));
  const A = fly(w, 'a', a), B = fly(w, 'b', b); let off = 0; w.go(135, () => { A(); B(); look.run(0.1); if (a.race && b.race && a.race.t > 3 && !a.race.me.done) { const s = b.crew.findIndex((c) => c.name === 'Ann'); off = Math.max(off, Math.abs(b.race.along(b.race.all[s]) - a.race.along(a.race.me))); } });
  assert.ok(off < 90, `Ben sees Ann where she is: off by ${off}`); assert.ok(a.race.me.done && b.race.me.done);
  assert.deepEqual(w.meet.best.map((x) => x.name).sort(), ['Ann', 'Ben']); assert.ok(Math.abs(w.meet.best.find((x) => x.name === 'Ann').time - a.race.me.done) < 0.6, 'the time each flew'); assert.equal(w.kept.at(-1).best.length, 2);
  const next = world(20, { kept: w.kept.at(-1) }); assert.equal(next.meet.best.length, 2, 'a server that starts again knows them'); w.meet.erase('a'); assert.deepEqual(w.meet.best.map((x) => x.name), ['Ben']);
  assert.ok(!JSON.stringify(look.heard).includes('"id"'), 'nobody hears the others\' keys');
});

test('a seventh waits for the race after; who gives the place back does not fly', () => {
  const w = world(), f = w.phone('p6'); for (let i = 0; i < 8; i++) w.meet.join(`p${i}`, { name: `P${i}`, fleet: 'orb', colour: 0 }); w.meet.leave('p0'); w.go(15);
  assert.deepEqual(w.meet.crew.map((c) => c.id), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']); assert.deepEqual(w.meet.line.map((l) => l.id), ['p7']); assert.equal(f.race.all.length, 6); assert.equal(new Set(f.crew.map((c) => c.colour)).size, 6);
});

test('only what a ship can do is taken; a silent phone\'s ship is flown by the computer until it is heard again', () => {
  const w = world(), a = w.phone('a'); w.meet.join('a', { name: 'Ann', fleet: 'orb', colour: 1 }); w.go(20); const A = fly(w, 'a', a); w.go(10, A);
  const r = w.meet.race, i = w.meet.crew.findIndex((c) => c.id === 'a'), p = a.race.pack(0), no = (...c) => { const q = copy(p); for (const [k, v] of c) q[k] = v; return w.meet.report('a', q); };
  assert.ok(w.meet.report('a', copy(p))); assert.equal(no([8, 2]), false, 'two laps in ten seconds'); assert.equal(no([1, 1e9]), false); assert.equal(no([0, 7]), false); assert.equal(no([6, 900]), false); assert.equal(no([2, NaN]), false); assert.equal(no([8, 0.5]), false);
  assert.equal(w.meet.report('a', 'x'), false); assert.equal(w.meet.report('z', p), false, 'who does not fly reports nothing');
  assert.ok(no([10, 9])); assert.ok(!r.all[i].done, 'over the line before the laps are flown: no');
  const at = r.along(r.all[i]); w.go(6); assert.ok(r.all[i].bot, 'the computer has the stick'); assert.ok(r.along(r.all[i]) > at + 200, 'and flies on');
  a.take({ ...copy(a.heard.at(-1)) }); w.go(3, A); assert.ok(r.all[i].far, 'heard again: theirs'); w.meet.leave('a'); assert.ok(r.all[i].bot, 'gone: the computer'); assert.equal(w.meet.report('a', copy(a.race.pack(0))), false);
  w.go(120); assert.deepEqual(w.meet.best, [], 'the computer\'s help counts for no best time');
});

test('over the game\'s own line: look, a place only at the Racing fair, the start, a report, gone with the phone', () => {
  let now = START - 30000; const lobby = createLobby({ seed: () => 5, now: () => now, explore: true }), said = [], c = lobby.connect((t) => said.push(JSON.parse(t))), say = (m) => c.message(JSON.stringify(m)), go = (s) => { for (let i = 0; i < s * 10; i++) { now += 100; lobby.step(0.1); } };
  const wait = async () => new Promise((r) => setTimeout(r, 60)), race = (what) => said.filter((m) => m.t === 'race' && m.do === what);
  say({ t: 'hello', v: VERSION }); say({ t: 'galaxy', name: 'Ann' }); const token = said.find((m) => m.t === 'welcome').token, gal = lobby.galaxy.gal, team = lobby.galaxy.person(token).team;
  say({ t: 'race', do: 'look' }); assert.equal(race('grid').length, 1); say({ t: 'race', do: 'join', fleet: 'orb', colour: 0 }); assert.ok(said.some((m) => m.t === 'no' && m.name === 'race'), 'not from home'); assert.equal(lobby.meet.line.length, 0);
  say({ t: 'cmd', name: 'jump', args: [gal.aeries[team]] }); say({ t: 'cmd', name: 'jump', args: [gal.fairs[1][0]] }); assert.equal(said.filter((m) => m.t === 'start').at(-1).sys, gal.fairs[1][0]);
  say({ t: 'race', do: 'join', fleet: 'orb', colour: 0 }); assert.deepEqual(lobby.meet.line.map((l) => l.name), ['Ann']); go(25);
  return wait().then(() => { assert.equal(race('go').at(-1).seat, 0); assert.ok(race('at').length > 5); go(7); const r = lobby.meet.race.pack(0); say({ t: 'race', do: 'at', r }); assert.ok(lobby.meet.race.all[0].far);
    c.close(); assert.ok(lobby.meet.race.all[0].bot, 'the phone is gone: the computer flies on'); const n = said.length; go(2); assert.ok(!said.slice(n).some((m) => m.t === 'race'), 'and nothing more is sent'); });
});
