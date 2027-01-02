// Rift Breach to watch at the Stadium (server/lms/stand.js, docs/lms/fairs.md): who sees what and how late, a looker's copy stays the same
// as the match, the house's own match, and what a looker cannot do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { createReplica, VERSION } from '../../games/lms/sync.js';
import { createLobby, SETUP_S, EMPTY_S } from '../lms/match.js';
import { LATE_S, KEY_S } from '../lms/stand.js';

const run = (lobby, s, each) => { for (let i = 0; i < Math.round(s * 10); i++) { lobby.step(0.1); each?.(); } };
function phone(lobby, ask) {
  const p = { got: [], rep: null, g: null, ended: false }, c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m);
    if (m.t === 'watch') { p.g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode }); p.rep = createReplica(p.g, m.n); p.rep.load(m.n, m.state); p.ended = false; }
    if (m.t === 'wtick') p.rep.take(m); if (m.t === 'unwatched') p.ended = true; });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close(); p.last = (t) => p.got.findLast((m) => m.t === t); p.token = null;
  p.say({ t: 'hello', v: VERSION, token: null }); p.token = p.last('welcome').token; if (ask) p.say(ask); return p;
}
// somebody in the galaxy, at the Stadium's hub (or anywhere else)
function visitor(lobby, name, sys = lobby.galaxy.gal.fairs[3][0]) {
  const p = phone(lobby); lobby.galaxy.person(p.token, 0); lobby.galaxy.people.get(p.token).sys = sys; p.say({ t: 'galaxy', name }); return p;
}
const make = (seed) => createLobby({ seed: () => seed, galaxy: 1 }), catchUp = (p) => { while (p.rep.step()); p.rep.pump(); };
const breach = (lobby) => lobby.matches.find((m) => m.mode === 'rift' && !m.house);

test('a running match is on the board 30 seconds after it began, and is seen that late, the same as it was', () => {
  const lobby = make(3), ann = phone(lobby, { t: 'quick', name: 'Ann', size: 5, mode: 'rift' }), eve = visitor(lobby, 'Eve');
  eve.say({ t: 'stand', do: 'look' }); assert.deepEqual(eve.last('stand').list, [], 'nothing yet'); run(lobby, SETUP_S + 5); const m = breach(lobby); assert.equal(m.g.phase, 'play');
  eve.say({ t: 'stand', do: 'watch', id: m.id }); assert.equal(eve.rep, null, 'too early'); assert.equal(eve.last('no').why, 'That match is over'); run(lobby, LATE_S);
  const row = eve.last('stand').list[0]; assert.equal(row.id, m.id); assert.equal(row.names.flat().join(), 'Ann'); assert.deepEqual(row.score, [0, 0], 'as it was: nobody had an anchor yet'); assert.ok(row.left > 800);
  const past = new Map(), keep = () => past.set(m.n, JSON.stringify(m.g.save())); run(lobby, 20, keep);
  eve.say({ t: 'stand', do: 'watch', id: m.id }); assert.ok(eve.last('watch').stand); catchUp(eve);
  const late = () => (m.n - eve.rep.n) * 0.05; assert.ok(late() >= LATE_S - 0.2 && late() < LATE_S + 1, `${late()} s behind`);
  run(lobby, LATE_S + 20, () => { keep(); catchUp(eve); });
  assert.ok(late() >= LATE_S - 0.2 && late() < LATE_S + 1); assert.equal(eve.rep.wrong, false); assert.equal(JSON.stringify(eve.g.save()), past.get(eve.rep.n), 'what was there then, to the last bit');
  const n = eve.got.filter((x) => x.t === 'wtick').length; eve.say({ t: 'unwatch' }); run(lobby, 2); assert.equal(eve.got.filter((x) => x.t === 'wtick').length, n, 'no more of it'); assert.equal(m.stand.count, 0);
});

test('a room with a code is not on the board; nobody outside the Stadium hears or sees anything', () => {
  const lobby = make(4), ann = phone(lobby, { t: 'make', name: 'Ann', size: 5, mode: 'rift' }); ann.say({ t: 'go' }); run(lobby, LATE_S + KEY_S + 1);
  const eve = visitor(lobby, 'Eve'); eve.say({ t: 'stand', do: 'look' }); assert.deepEqual(eve.last('stand').list, []); eve.say({ t: 'stand', do: 'watch', id: breach(lobby).id }); assert.equal(eve.rep, null);
  const bob = visitor(lobby, 'Bob', lobby.galaxy.gal.homes[0]); for (const m of [{ do: 'look' }, { do: 'watch', id: 'house' }, { do: 'watch', id: breach(lobby).id }]) bob.say({ t: 'stand', ...m });
  assert.equal(bob.last('stand'), undefined); assert.equal(bob.rep, null); assert.equal(bob.last('no').why, 'The matches are at the Stadium'); assert.ok(!lobby.matches.some((m) => m.house));
});

test('the house match: begun by the first looker, one for all, seen as it happens, no seat in it, gone when nobody looks on', () => {
  const lobby = make(5), eve = visitor(lobby, 'Eve'), bob = visitor(lobby, 'Bob'); eve.say({ t: 'stand', do: 'look' }); assert.equal(eve.last('stand').house, null);
  eve.say({ t: 'stand', do: 'watch', id: 'house' }); const h = lobby.matches.find((m) => m.house); assert.ok(h && eve.rep); run(lobby, 30, () => catchUp(eve)); assert.equal(eve.rep.n, h.n, 'not late'); assert.equal(eve.rep.wrong, false);
  bob.say({ t: 'stand', do: 'watch', id: 'house' }); assert.equal(lobby.matches.filter((m) => m.house).length, 1); catchUp(bob); assert.equal(JSON.stringify(bob.g.save()), JSON.stringify(h.g.save())); assert.ok(eve.last('stand').house.left > 800);
  const cid = phone(lobby, { t: 'quick', name: 'Cid', size: 5, mode: 'rift' }); assert.notEqual(cid.last('start').match, h.id, 'a quick match is another one'); cid.close(); const dan = phone(lobby, { t: 'join', name: 'Dan', id: h.id }); assert.equal(dan.last('start'), undefined);
  eve.say({ t: 'cmd', name: 'send', args: [[0], { kind: 'home' }] }); eve.say({ t: 'unwatch' }); bob.close(); assert.equal(h.stand.count, 0); run(lobby, EMPTY_S + 1); assert.ok(!lobby.matches.includes(h));
});

test('the end: lookers see it that late, then the stand says that it is over', () => {
  const lobby = make(6); phone(lobby, { t: 'quick', name: 'Ann', size: 5, mode: 'rift' }); const eve = visitor(lobby, 'Eve'); eve.say({ t: 'stand', do: 'look' }); run(lobby, SETUP_S + LATE_S + 5); const m = breach(lobby); eve.say({ t: 'stand', do: 'watch', id: m.id });
  m.g.gameS = m.g.T + 1; m.g.rift.st.anchors[0].own = 0; const s = m.g.save(); m.g.load(s); run(lobby, 3); assert.ok(m.g.over); catchUp(eve); assert.equal(eve.g.over, null, 'not yet for them');
  run(lobby, LATE_S + KEY_S, () => catchUp(eve)); assert.equal(eve.last('stand').list.length, 0, 'off the board'); run(lobby, EMPTY_S); assert.ok(eve.ended); assert.equal(m.stand.count, 0);
});
