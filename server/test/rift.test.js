// Rift Breach online (match.js, docs/lms/rift-breach.md): quick matches and rooms of two teams,
// only with others of the same mode, the phones' copies stay the same, and a takeover keeps the mode.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { createReplica, VERSION } from '../../games/lms/sync.js';
import { createLobby, riftSizeOf, SETUP_S } from '../lms/match.js';
import { createSeal } from '../lms/seal.js';

const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
const same = (a, b) => assert.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));

// a phone as net.js is one: a copy of the game that follows the ticks
function phone(lobby, ask, token = null) {
  const p = { got: [], rep: null, g: null, pid: -1, token };
  const c = lobby.connect((text) => {
    const m = JSON.parse(text);
    p.got.push(m);
    if (m.t === 'welcome') p.token = m.token;
    if (m.t === 'start') { p.pid = m.pid; p.g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode }); p.rep = createReplica(p.g, m.n); p.rep.load(m.n, m.state); }
    if (m.t === 'tick') p.rep.take(m);
    if (m.t === 'seat' && p.g?.P(m.pid)) Object.assign(p.g.P(m.pid), { name: m.name, bot: m.bot });
    if (m.t === 'key') p.rep.load(m.n, m.state);
    if (m.t === 'copy') p.held = m;
  });
  p.say = (m) => c.message(JSON.stringify(m));
  p.close = () => c.close();
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.catchUp = () => { while (p.rep.step()); p.rep.pump(); };
  p.say({ t: 'hello', v: VERSION, token });
  if (ask) p.say(ask);
  return p;
}

test('a Rift Breach quick match: two teams of the size asked, its own list line', () => {
  const lobby = createLobby({ seed: () => 7, galaxy: 0 }), eve = phone(lobby, null);
  const ann = phone(lobby, { t: 'quick', name: 'Ann', size: 5, mode: 'rift' });
  const s = ann.last('start'), m = lobby.matches[0];
  assert.equal(s.mode, 'rift'); assert.equal(s.size, 5);
  assert.equal(m.g.mode, 'rift'); assert.equal(m.g.players.length, 10, 'two teams of 5');
  assert.deepEqual([...new Set(m.g.players.map((p) => p.team))], [0, 1], 'Mint and Rose only');
  assert.equal(m.seatsUsed(), 10);
  assert.ok(m.g.rift, 'the rift is there');
  lobby.step(0.1);
  assert.deepEqual(eve.last('lobby').matches.map((x) => [x.size, x.mode, x.people]), [[5, 'rift', 1]]);
});

test('quick matches meet only their own mode; an odd size is 10', () => {
  const lobby = createLobby({ seed: () => 8, galaxy: 0 });
  const a = phone(lobby, { t: 'quick', name: 'Ann', size: 10, mode: 'rift' });
  const b = phone(lobby, { t: 'quick', name: 'Bob', size: 10 });
  const c = phone(lobby, { t: 'quick', name: 'Cid', size: 7, mode: 'rift' });
  assert.notEqual(a.last('start').match, b.last('start').match, 'a battle of 10 is another match');
  assert.equal(c.last('start').match, a.last('start').match, 'size 7 asked: into the Breach of 10');
  assert.equal(lobby.matches.find((m) => m.id === b.last('start').match).g.mode, 'battle');
  const m = lobby.matches.find((x) => x.id === a.last('start').match);
  assert.notEqual(m.g.P(a.pid).team, m.g.P(c.pid).team, 'the second person goes to the other team');
  assert.equal(riftSizeOf(25), 25); assert.equal(riftSizeOf('x'), 10);
});

test('a Breach room: made with its mode, joined by code, again is a Breach again', () => {
  const lobby = createLobby({ seed: () => 9, galaxy: 0 });
  const ann = phone(lobby, { t: 'make', name: 'Ann', size: 25, mode: 'rift' });
  const { code } = ann.last('room'), m = lobby.matches[0];
  assert.equal(m.g.mode, 'rift'); assert.equal(m.g.players.length, 50);
  const bob = phone(lobby, { t: 'join', name: 'Bob', code });
  assert.equal(bob.last('start').mode, 'rift');
  m.g.over = { winner: 0, why: 'hq' };
  ann.say({ t: 'again' });
  const again = lobby.matches.find((x) => x.id === ann.last('start').match);
  assert.notEqual(again, m); assert.equal(again.g.mode, 'rift'); assert.equal(again.code, code);
});

test('the phones\' copies stay the same as the server\'s through a Breach played by bots', () => {
  const lobby = createLobby({ seed: () => 12, galaxy: 0 });
  const ann = phone(lobby, { t: 'quick', name: 'Ann', size: 5, mode: 'rift' });
  const bob = phone(lobby, { t: 'quick', name: 'Bob', size: 5, mode: 'rift' });
  const m = lobby.matches[0];
  run(lobby, SETUP_S + 1);
  assert.equal(m.g.phase, 'play', 'a quick match starts by itself');
  run(lobby, 90);
  ann.catchUp(); bob.catchUp();
  assert.ok(m.g.T > 60, 'played on');
  assert.ok(m.g.battles.length || m.g.rift.count(0) + m.g.rift.count(1) > 0 || m.g.fleets.some((f) => f.path?.length), 'the bots play');
  same(ann.g, m.g); same(bob.g, m.g);
});

test('a Breach taken over by a new server stays a Breach of two teams', async () => {
  const seal = createSeal('a test key');
  const one = createLobby({ seed: () => 5, galaxy: 0, ...seal });
  const ann = phone(one, { t: 'make', name: 'Ann', size: 5, mode: 'rift' });
  ann.say({ t: 'go' }); run(one, 25);
  const was = one.matches[0];
  one.handover();
  assert.equal(ann.held?.bye, true, 'the last copy came');
  const two = createLobby({ seed: () => 6, galaxy: 0, ...seal });
  // the phone again, on the new server: it had that match, and gives its copy when asked
  const c = two.connect((text) => { const m = JSON.parse(text); if (m.t === 'want') queueMicrotask(() => c.message(JSON.stringify({ t: 'copy', data: ann.held.data }))); if (m.t === 'start') ann.got.push(m); });
  c.message(JSON.stringify({ t: 'hello', v: VERSION, token: ann.token, had: was.id }));
  await new Promise((r) => setTimeout(r, 5));
  run(two, 2);
  const m = two.matches.find((x) => x.id === was.id);
  assert.ok(m, 'taken over');
  assert.equal(m.g.mode, 'rift'); assert.equal(m.g.players.length, 10); assert.equal(m.seatsUsed(), 10);
  assert.ok(m.g.rift && Math.abs(m.g.T - was.g.T) < 1.2, 'the rift and the clock came along');
  assert.equal(ann.last('start').mode, 'rift');
});
