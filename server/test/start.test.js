// The start screen's part of the server (docs/lms/start-screen.md): the faction you pick is your team in the
// galaxy, another one later moves you to its island, and the lobby says who plays for whom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { VERSION } from '../../games/lms/sync.js';
import { createLobby } from '../lms/match.js';

const gal = buildGalaxy(1);
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
function phone(lobby, token = null) {
  const p = { got: [], token };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close(); p.last = (t) => p.got.findLast((m) => m.t === t);
  p.say({ t: 'hello', v: VERSION, token });
  return p;
}
const seatOf = (lobby, p) => { const m = lobby.matches.find((x) => x.sys !== null && x.seats.has(p.token)); return m?.g.P(m.seats.get(p.token).pid); };

test('a newcomer plays for the team they picked, at its home', () => {
  const lobby = createLobby({ seed: () => 1 });
  for (const team of [2, 2, 3]) {
    const a = phone(lobby);
    assert.equal(a.last('arm'), undefined, 'a new phone has no team yet');
    a.say({ t: 'galaxy', name: 'Ann', team });
    assert.equal(a.last('start').sys, gal.homes[team]);
    assert.equal(seatOf(lobby, a).team, team);
  }
  const l = phone(lobby).last('lobby');
  assert.deepEqual(l.teams, [0, 0, 2, 1]); assert.equal(l.galaxy, 3);
});

test('no pick, or a wrong one: the team with the fewest people', () => {
  const lobby = createLobby({ seed: () => 1 });
  for (const team of [undefined, 9, 'x', { a: 1 }, -1]) { const a = phone(lobby); a.say({ t: 'galaxy', name: 'Ann', team }); assert.ok(seatOf(lobby, a), String(team)); }
  assert.deepEqual(phone(lobby).last('lobby').teams, [2, 1, 1, 1]);
});

test('back later: the lobby says your team, without a pick you are where you were', () => {
  const lobby = createLobby({ seed: () => 1 });
  const a = phone(lobby); a.say({ t: 'galaxy', name: 'Ann', team: 1 }); a.say({ t: 'leave' });
  assert.equal(a.last('arm').team, 1);
  a.close(); run(lobby, 1);
  const b = phone(lobby, a.token);
  assert.equal(b.last('arm').team, 1);
  b.say({ t: 'galaxy', name: 'Ann' });
  assert.equal(seatOf(lobby, b).team, 1);
});

test('another faction: its island, your bank comes along, the old Wing does not', () => {
  const lobby = createLobby({ seed: () => 1 }), gx = lobby.galaxy;
  const a = phone(lobby); a.say({ t: 'galaxy', name: 'Ann', team: 0 });
  const p = seatOf(lobby, a); p.ore = 321; p.treasures = 2;
  const made = gx.wings.act(a.token, 0, 'Ann', { do: 'found', name: 'Dot Riders', tag: 'DOT' });
  assert.ok(made.ok, made.why);
  a.say({ t: 'leave' });
  a.say({ t: 'galaxy', name: 'Ann', team: 3 });
  const q = seatOf(lobby, a);
  assert.equal(q.team, 3); assert.equal(a.last('start').sys, gal.homes[3]);
  assert.deepEqual([q.ore, q.treasures], [321, 2]);
  assert.equal(gx.wings.of(a.token) ?? null, null, 'out of the Wing');
  a.say({ t: 'leave' }); assert.equal(a.last('arm').team, 3);
});
