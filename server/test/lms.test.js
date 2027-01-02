// The Last Man Standing server: whole matches with plain functions for
// sockets, then one over a real WebSocket.   cd server && npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { createGame, rng, RULES } from '../../games/lms/rules.js';
import { createBots } from '../../games/lms/bots.js';
import { createReplica, cleanArgs, TICK, VERSION } from '../../games/lms/sync.js';
import { createLobby, cleanName, cleanText, CHILL_DROP_S, CHILL_SIZE, MAX_CMDS, MAX_CHAT, SETUP_S, EMPTY_S, REPORTS, REPORT_GAP_S } from '../lms/match.js';
import { startServer } from '../lms/main.js';
import { callBotAid } from '../../games/lms/tester.js';

// a phone with no page: keeps a copy of the game as net.js does
function phone(lobby, { name = 'Ann', size = 2, token = null, v = VERSION, ask = { t: 'quick' }, tester } = {}) {
  const p = { got: [], rep: null, g: null, pid: -1, token };
  const c = lobby.connect((text) => {
    const m = JSON.parse(text);
    p.got.push(m);
    if (m.t === 'welcome') p.token = m.token;
    if (m.t === 'start') { p.pid = m.pid; p.g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode }); p.rep = createReplica(p.g, m.n); p.rep.load(m.n, m.state); }
    if (m.t === 'tick') p.rep.take(m);
    if (m.t === 'seat' && p.g.P(m.pid)) Object.assign(p.g.P(m.pid), { name: m.name, bot: m.bot });   // a seat the world just grew comes with the next tick
    if (m.t === 'key') p.rep.load(m.n, m.state);
  });
  p.say = (m) => c.message(JSON.stringify(m));
  p.raw = (text) => c.message(text);
  p.close = () => c.close();
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.catchUp = () => { while (p.rep.step()); p.rep.pump(); };
  p.say({ t: 'hello', v, token, ...(tester !== undefined && { tester }) });
  if (ask && !p.rep) p.say({ name, size, ...ask });
  return p;
}
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
const same = (a, b) => assert.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));

test('save then load changes nothing, and the game goes on the same', () => {
  const a = createGame({ seed: 3, teamSize: 4 }), bots = createBots(a, { rand: rng(9) });
  for (let i = 0; i < 3000; i++) { a.step(TICK); bots.step(TICK); }
  assert.ok(a.battles.length, 'fights are on');
  const b = createGame({ seed: 3, teamSize: 4 }), fleet = b.fleets[0];
  const state = JSON.parse(JSON.stringify(a.save()));
  b.load(state);
  same(a, b);
  assert.equal(b.fleets[0], fleet, 'the same objects');
  for (let i = 0; i < 2000; i++) { a.step(TICK); b.step(TICK); }
  same(a, b);
  b.load(state);
  assert.equal(JSON.stringify(b.save()), JSON.stringify(state), 'the saved state was not touched');
});

test('bots with their own random numbers leave the game\'s alone', () => {
  const g = createGame({ seed: 3, teamSize: 2, setup: true }), before = g.rand.save();
  const bots = createBots(g, { rand: rng(1) });
  g.begin();
  for (let i = 0; i < 200; i++) bots.step(TICK);
  assert.equal(g.rand.save(), before);
});

test('a phone\'s copy stays the same through a whole match', () => {
  const lobby = createLobby({ seed: () => 11 });
  const ann = phone(lobby), bob = phone(lobby, { name: 'Bob' });
  const g = lobby.matches[0].g;
  assert.equal(lobby.matches.length, 1);
  assert.notEqual(g.P(ann.pid).team, g.P(bob.pid).team, 'people are spread over the teams');
  ann.say({ t: 'cmd', name: 'setType', args: [g.P(ann.pid).fleets[0].id, 'ward'] });
  assert.equal(g.P(ann.pid).fleets[0].type, 'ward');
  run(lobby, SETUP_S + 1);
  assert.equal(g.phase, 'play');
  for (let k = 0; k < 2000 && !g.over; k++) {
    run(lobby, 1);
    if (k % 7 === 0) ann.say({ t: 'cmd', name: 'send', args: [g.P(ann.pid).fleets.map((f) => f.id), { kind: 'point', x: (k % 11) * 300 - 1500, y: 900 }] });
    if (k % 3 === 0) ann.catchUp();
  }
  assert.ok(g.over, 'the match ended');
  for (const p of [ann, bob]) { p.catchUp(); assert.equal(p.rep.wrong, false); same(p.g, g); }
  run(lobby, EMPTY_S + 1);
  assert.equal(lobby.matches.length, 0, 'the match is cleared away');
});

test('a copy that went wrong is noticed and put right', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby), g = lobby.matches[0].g;
  ann.say({ t: 'go' });
  run(lobby, 3); ann.catchUp();
  ann.g.P(0).points += 5;
  run(lobby, 3); ann.catchUp();
  assert.equal(ann.rep.wrong, true);
  ann.say({ t: 'key' });
  assert.equal(ann.rep.wrong, false);
  run(lobby, 5); ann.catchUp();
  assert.equal(ann.rep.wrong, false); same(ann.g, g);
});

test('a fight with a monster is the same on the phone, also after a reload in the middle', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby), g = lobby.matches[0].g;
  ann.say({ t: 'go' }); run(lobby, 1);
  const mon = g.monsters[0], mine = g.P(ann.pid).fleets;
  for (const f of mine) { f.state = 'hold'; f.x = mon.x + 250; f.y = mon.y; }   // close by, or the flight takes minutes
  ann.say({ t: 'key' });
  assert.deepEqual(cleanArgs(g, 'send', [[mine[0].id], { kind: 'monster', id: mon.id }])[1], { kind: 'monster', id: mon.id });
  assert.equal(cleanArgs(g, 'send', [[mine[0].id], { kind: 'monster', id: 1 }]), null);
  ann.say({ t: 'cmd', name: 'send', args: [mine.map((f) => f.id), { kind: 'monster', id: mon.id }] });
  for (let i = 0; i < 400 && !mine.some((f) => f.monLost); i++) lobby.step(0.1);
  assert.ok(mine.some((f) => f.state === 'monster' && f.monLost), 'it fights, and ships are down');
  ann.catchUp(); assert.equal(ann.rep.wrong, false); same(ann.g, g);
  ann.say({ t: 'key' }); same(ann.g, g);
  run(lobby, 60); ann.catchUp();
  assert.equal(ann.rep.wrong, false); same(ann.g, g);
  ann.g.monsters[1].hp -= 50;
  for (let i = 0; i < 30; i++) lobby.step(0.1);
  ann.catchUp(); assert.equal(ann.rep.wrong, true, 'a monster that differs is noticed');
});

test('asking what a command would do changes nothing', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby);
  ann.say({ t: 'go' }); run(lobby, 1); ann.catchUp();
  const before = JSON.stringify(ann.g.save()), events = ann.g.events.length;
  assert.equal(ann.rep.ask('fortify', [ann.pid]).ok, true);
  assert.equal(ann.rep.ask('breaker', [ann.pid, ann.pid]).ok, false);
  assert.equal(JSON.stringify(ann.g.save()), before);
  assert.equal(ann.g.events.length, events);
});

test('a dropped phone: a bot plays its seat, the token gives it back', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby), bob = phone(lobby, { name: 'Bob' });
  const g = lobby.matches[0].g, seat = g.P(ann.pid);
  ann.say({ t: 'go' }); run(lobby, 12);
  const at = [seat.x, seat.y];
  ann.close();
  run(lobby, 4); assert.equal(seat.bot, false);
  run(lobby, 2); assert.equal(seat.bot, true);
  assert.deepEqual(bob.last('seat'), { t: 'seat', pid: ann.pid, name: 'Ann', bot: true });
  run(lobby, 6); assert.deepEqual([seat.x, seat.y], at, 'the bot does not teleport it away at once');
  const carl = phone(lobby, { name: 'Carl' });
  assert.notEqual(carl.pid, ann.pid, 'nobody else gets the seat');
  const back = phone(lobby, { name: 'Ann', token: ann.token });
  assert.equal(back.pid, ann.pid); assert.equal(seat.bot, false);
  run(lobby, 3); back.catchUp(); bob.catchUp(); same(back.g, g); same(bob.g, g);
});

test('the same token in a second window takes the seat over', () => {
  const lobby = createLobby({ seed: () => 5 }), one = phone(lobby), two = phone(lobby, { token: one.token });
  assert.equal(two.pid, one.pid);
  assert.ok(one.last('moved'));
  one.close(); run(lobby, 10);
  assert.equal(lobby.matches[0].g.P(two.pid).bot, false, 'the old window closing does not cost the seat');
});

test('what the network sends is checked', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby), g = lobby.matches[0].g;
  const mine = g.P(ann.pid).fleets[0].id, foe = g.fleets.find((f) => f.owner !== ann.pid);
  assert.equal(cleanArgs(g, 'send', [[mine], { kind: 'home' }]), null, 'no orders in the setup');
  ann.say({ t: 'go' }); run(lobby, 1);
  for (const bad of ['', 'null', '[]', '{"t":"constructor"}', '{"t":"cmd"}', '{"t":"cmd","name":"begin","args":[]}', '{"t":"cmd","name":"load","args":[{}]}']) ann.raw(bad);
  for (const [name, args] of [
    ['send', [[mine], { kind: 'ms', id: 999 }]], ['send', [[mine], { kind: 'constructor', id: 1 }]], ['send', ['x', { kind: 'home' }]],
    ['send', [[mine], { kind: 'point', x: null, y: 1 }]], ['teleport', [null, 0]], ['teleport', ['1', '2']],
    ['setType', [mine, 'constructor']], ['help', ['shout', 0, 0]], ['boost', ['x']], ['breaker', [null]], ['step', [1]],
  ]) assert.equal(cleanArgs(g, name, args), null, `${name} ${JSON.stringify(args)}`);
  run(lobby, 2);
  const type = foe.type;
  ann.say({ t: 'cmd', name: 'setType', args: [foe.id, type === 'ward' ? 'dart' : 'ward'] });
  assert.equal(foe.type, type, 'not somebody else\'s fleet');
  assert.ok(ann.last('no').why);
});

test('at most so many messages a second, and only this version', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby);
  ann.say({ t: 'go' }); ann.got.length = 0;
  for (let i = 0; i < 200; i++) ann.say({ t: 'cmd', name: 'nope', args: [] });
  const n = ann.got.filter((m) => m.t === 'no').length;
  assert.ok(n >= 5 && n <= MAX_CMDS + 2, `${n} answered`);
  const old = phone(lobby, { v: -1 });
  assert.ok(old.last('update')); assert.equal(old.rep, null);
});

test('a full server says so; a full match makes the next one', () => {
  const lobby = createLobby();
  const first = Array.from({ length: 9 }, () => phone(lobby, { size: 2 }));
  assert.equal(lobby.matches.length, 2);
  assert.equal(new Set(first.slice(0, 8).map((p) => p.pid)).size, 8);
  assert.ok(phone(lobby, { size: 100 }).last('full'));
  assert.ok(phone(lobby, { size: 100, ask: { t: 'make' } }).last('full'));
  const slow = createLobby({ maxSeats: 200 });
  assert.ok(phone(slow, { size: 100 }).last('full'));
  assert.ok(phone(slow, { size: 50 }).rep);
  assert.ok(phone(slow, { size: 2, ask: { t: 'make' } }).last('full'), 'the seats are all taken');
});

test('the list: quick matches with people in, as they come and go', () => {
  const lobby = createLobby(), eve = phone(lobby, { ask: null });
  assert.deepEqual(eve.last('lobby').matches, []);
  const ann = phone(lobby), room = phone(lobby, { ask: { t: 'make' } });
  lobby.step(0.1);
  const [m] = eve.last('lobby').matches;
  assert.equal(eve.last('lobby').matches.length, 1, 'rooms are not listed');
  assert.deepEqual([m.size, m.people, m.min], [2, 1, null]);
  assert.equal(room.got.filter((x) => x.t === 'lobby').length, 1, 'no more lists once in a room');
  eve.say({ t: 'join', id: lobby.matches.find((x) => x.code).id, name: 'Eve' });
  assert.equal(eve.rep, null, 'a room is not joined without its code');
  eve.say({ t: 'join', id: m.id, name: 'Eve' });
  assert.equal(lobby.matches[0].g.P(eve.pid).name, 'Eve');
  eve.say({ t: 'leave' }); ann.close(); lobby.step(0.1);
  assert.deepEqual(eve.last('lobby').matches, [], 'nobody in it: not listed');
  assert.equal(lobby.matches[0].g.P(eve.pid).bot, true);
});

test('a room: the code, the teams, and only the host starts it', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { ask: { t: 'make' } }), { code, left } = ann.last('room');
  assert.match(code, /^[A-Z]{4}$/); assert.equal(left, null);
  assert.equal(phone(lobby, { ask: { t: 'join', code: 'II00' } }).last('no').why, 'no room with that code');
  const bob = phone(lobby, { name: 'Bob', ask: { t: 'join', code: code.toLowerCase() } });
  const m = lobby.matches[0], g = m.g;
  assert.equal(bob.last('room').host, ann.pid);
  // Bob moves to Ann's team with the fleets he picked
  const was = bob.pid, want = g.P(ann.pid).team;
  bob.say({ t: 'cmd', name: 'setType', args: [g.P(was).fleets[2].id, 'ward'] });
  const picks = g.P(was).fleets.map((f) => [f.type, f.flag]);
  bob.say({ t: 'team', team: want });
  assert.notEqual(bob.pid, was);
  assert.equal(g.P(bob.pid).team, want); assert.equal(g.P(bob.pid).name, 'Bob');
  assert.deepEqual(g.P(bob.pid).fleets.map((f) => [f.type, f.flag]), picks);
  assert.equal(g.P(was).bot, true); assert.notEqual(g.P(was).name, 'Bob');
  const carl = phone(lobby, { name: 'Carl', ask: { t: 'join', code } }), at = carl.pid;
  carl.say({ t: 'team', team: want });
  assert.equal(carl.pid, at); assert.equal(carl.last('no').why, 'that team is full');
  carl.say({ t: 'team', team: 9 }); assert.equal(carl.pid, at);
  run(lobby, SETUP_S * 2);
  assert.equal(g.phase, 'setup', 'no countdown');
  bob.say({ t: 'go' }); assert.equal(g.phase, 'setup', 'not the host');
  ann.close(); assert.equal(carl.last('room').host, bob.pid, 'the next one is the host');
  bob.say({ t: 'go' }); assert.equal(g.phase, 'play');
  run(lobby, 3);
  for (const p of [bob, carl]) { p.catchUp(); assert.equal(p.rep.wrong, false); same(p.g, g); }
  bob.say({ t: 'team', team: 0 }); assert.equal(g.P(bob.pid).team, want, 'teams are fixed once it runs');
});

test('Play again: a room meets again under its code', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { ask: { t: 'make' } }), { code } = ann.last('room'), bob = phone(lobby, { name: 'Bob', ask: { t: 'join', code } });
  ann.say({ t: 'go' }); run(lobby, 1);
  ann.say({ t: 'again' }); assert.equal(lobby.matches.length, 1, 'not while it runs');
  lobby.matches[0].g.T = lobby.matches[0].g.gameS; run(lobby, 0.2);
  ann.say({ t: 'again' }); bob.say({ t: 'again' });
  const next = lobby.matches.find((m) => !m.g.over);
  assert.equal(next.code, code); assert.equal(next.people(), 2);
  assert.deepEqual([ann, bob].map((p) => next.g.P(p.pid).name), ['Ann', 'Bob']);
});

test('Play again after a match that filled the server: the finished one does not count', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby, { size: 100 });
  ann.say({ t: 'go' }); run(lobby, 0.2);
  lobby.matches[0].g.T = lobby.matches[0].g.gameS; run(lobby, 0.2);
  assert.ok(lobby.matches[0].g.over);
  ann.say({ t: 'again' });
  assert.equal(ann.last('full'), undefined);
  assert.equal(lobby.matches[1]?.people(), 1);
});

test('team chat reaches the team, and only the team', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { size: 4, ask: { t: 'make' } }), { code } = ann.last('room'), join = (name) => phone(lobby, { name, ask: { t: 'join', code } });
  const bob = join('Bob'), eve = join('Eve'), team = lobby.matches[0].g.P(ann.pid).team;
  bob.say({ t: 'team', team });
  ann.say({ t: 'go' });
  ann.say({ t: 'say', text: '  attack\n<b>Rose</b>\u202e now ' });
  assert.deepEqual(bob.last('chat'), { t: 'chat', to: 'team', pid: ann.pid, name: 'Ann', text: 'attack <b>Rose</b> now' });
  assert.ok(ann.last('chat'), 'you see your own line');
  assert.equal(eve.last('chat'), undefined, 'the other team hears nothing');
  for (const text of ['', '   ', null, 5, {}]) ann.say({ t: 'say', text });
  for (let i = 0; i < 10; i++) ann.say({ t: 'say', text: `line ${i}` });
  assert.equal(bob.got.filter((m) => m.t === 'chat').length, MAX_CHAT);
  assert.match(ann.last('no').why, /Slow down/);
  assert.equal(cleanText('😀'.repeat(200)), '😀'.repeat(140));
});

test('match chat reaches everyone in the match, and nobody outside it', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { size: 4, ask: { t: 'make' } }), { code } = ann.last('room');
  const eve = phone(lobby, { name: 'Eve', ask: { t: 'join', code } }), out = phone(lobby, { name: 'Out' });
  assert.notEqual(ann.g.P(ann.pid).team, ann.g.P(eve.pid).team);
  ann.say({ t: 'say', text: 'good luck all', to: 'match' });   // in the room already, before the start
  assert.deepEqual(eve.last('chat'), { t: 'chat', to: 'match', pid: ann.pid, name: 'Ann', text: 'good luck all' });
  assert.equal(ann.last('chat').to, 'match');
  ann.say({ t: 'go' });
  eve.say({ t: 'say', text: 'you too', to: 'match' });
  assert.equal(ann.last('chat').text, 'you too');
  assert.equal(out.last('chat'), undefined);
  ann.say({ t: 'say', text: 'secret', to: 'everyone' });
  assert.equal(eve.last('chat').text, 'you too', 'anything else is for the team');
  for (let i = 0; i < 10; i++) ann.say({ t: 'say', text: `x${i}`, to: i % 2 ? 'match' : 'team' });
  assert.equal(ann.got.filter((m) => m.t === 'chat' && m.pid === ann.pid).length, MAX_CHAT, 'one limit for both');
});

test('the chill world: one for everybody, come and go, no bots, no end', () => {
  const lobby = createLobby({ seed: () => 5 }), eve = phone(lobby, { ask: null }), chill = (name, o = {}) => phone(lobby, { name, ask: { t: 'chill' }, ...o });
  const ann = chill('Ann'), bob = chill('Bob'), m = lobby.matches[0], g = m.g;
  assert.equal(lobby.matches.length, 1); assert.equal(g.mode, 'chill'); assert.equal(g.players.length, CHILL_SIZE * 4);
  assert.equal(g.phase, 'play', 'no waiting for a start'); assert.equal(ann.last('start').mode, 'chill');
  assert.equal(g.players.filter((p) => !p.away).length, 2); assert.equal(g.players.filter((p) => p.bot).length, 0);
  lobby.step(0.1);
  assert.deepEqual([eve.last('lobby').chill, eve.last('lobby').matches.length], [2, 0], 'the number of people, not a match in the list');
  eve.say({ t: 'join', id: m.id, name: 'Eve' }); assert.equal(eve.rep, null);
  assert.notEqual(phone(lobby, { name: 'Q', size: CHILL_SIZE }).last('start').match, m.id, 'a quick match is another one');
  run(lobby, 20 * 60); ann.catchUp(); bob.catchUp();
  assert.equal(g.over, null);
  // somebody comes in the middle, on every copy at the same tick
  const carl = chill('Carl'), seat = g.P(carl.pid);
  assert.equal(seat.away, false); assert.equal(seat.name, 'Carl');
  seat.treasures = 3; seat.found = { kraken: 3 }; for (const p of [ann, bob, carl]) p.say({ t: 'key' });
  run(lobby, 5);
  for (const p of [ann, bob, carl]) { p.catchUp(); assert.equal(p.rep.wrong, false); same(p.g, g); }
  // leaving empties the seat, the next one starts fresh and is not flooded with ships
  carl.say({ t: 'leave' }); assert.equal(seat.away, true); assert.ok(carl.last('lobby'));
  run(lobby, 15 * 60);
  const dan = Array.from({ length: 4 }, (_, i) => chill(`D${i}`)).find((p) => p.pid === carl.pid);
  assert.ok(dan, 'the empty seat is taken again');
  assert.deepEqual([seat.treasures, seat.found], [0, {}]);
  run(lobby, 2); assert.equal(seat.reserve, RULES.reserve);
  for (const name of ['seat', 'unseat']) { ann.say({ t: 'cmd', name, args: [bob.pid] }); assert.equal(g.P(bob.pid).away, false, `${name} is the server's alone`); }
  // a lost phone keeps its place a while, then it is empty
  bob.close(); run(lobby, CHILL_DROP_S - 2); assert.equal(g.P(bob.pid).away, false);
  const back = phone(lobby, { token: bob.token, ask: null }); assert.equal(back.pid, bob.pid);
  back.close(); run(lobby, CHILL_DROP_S + 1); assert.equal(g.P(bob.pid).away, true);
  ann.catchUp(); assert.equal(ann.rep.wrong, false); same(ann.g, g);
});

test('a new name any time: everyone in the match hears it, the name is cleaned', () => {
  const lobby = createLobby({ seed: () => 5 }), chill = (name) => phone(lobby, { name, ask: { t: 'chill' } });
  const ann = chill('Ann'), bob = chill('Bob'), g = lobby.matches[0].g;
  ann.say({ t: 'name', name: '  Annie <b>!  ' });
  assert.equal(g.P(ann.pid).name, 'Annie b');
  assert.deepEqual([bob.last('seat').pid, bob.last('seat').name], [ann.pid, 'Annie b'], 'the others are told');
  ann.say({ t: 'name', name: '' }); assert.equal(g.P(ann.pid).name, 'Player', 'too short: Player');
  const eve = phone(lobby, { ask: null }); eve.say({ t: 'name', name: 'Eve' });
  assert.ok(!g.players.some((p) => p.name === 'Eve'), 'not in a match: nothing to rename');
});

test('the chill world is gone once it is empty, and the next one is new', () => {
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby, { ask: { t: 'chill' } }), old = lobby.matches[0];
  ann.say({ t: 'leave' }); run(lobby, EMPTY_S + 1);
  assert.equal(lobby.matches.length, 0);
  ann.say({ t: 'chill', name: 'Ann' }); assert.notEqual(lobby.matches[0], old);
  const full = createLobby({ maxSeats: 8 }); assert.ok(phone(full, { ask: { t: 'chill' } }).last('full'));
});

test('a chill world of people who all do something stays the same everywhere', () => {
  const lobby = createLobby({ seed: () => 5 }), r = rng(3), all = Array.from({ length: CHILL_SIZE * 4 }, (_, i) => phone(lobby, { name: `P${i}`, ask: { t: 'chill' } })), g = lobby.matches[0].g;
  assert.equal(new Set(all.map((p) => p.pid)).size, CHILL_SIZE * 4);
  // no player limit (Phex: "chill mode has no player limit. one mode for all"): every seat taken, one more
  const extra = Array.from({ length: 5 }, (_, i) => phone(lobby, { name: `X${i}`, ask: { t: 'chill' } }));
  assert.equal(g.players.length, CHILL_SIZE * 4 + 5, 'the world grew by a seat each');
  assert.ok(extra.every((p) => p.pid >= CHILL_SIZE * 4 && !g.P(p.pid).away && g.P(p.pid).fleets.length === 5));
  const teams = [0, 1, 2, 3].map((t) => g.players.filter((p) => p.team === t).length);
  assert.ok(Math.max(...teams) - Math.min(...teams) <= 1, `the new seats spread over the teams: ${teams}`);
  all.push(...extra);
  for (let s = 0; s < 240; s++) {
    for (const p of all) if (r() < 0.1) p.say({ t: 'cmd', name: 'send', args: [g.P(p.pid).fleets.map((f) => f.id), { kind: 'monster', id: g.monsters[Math.floor(r() * g.monsters.length)].id }] });
    run(lobby, 1);
  }
  assert.ok(g.players.some((p) => p.fleets.some((f) => f.state === 'monster')) || g.players.some((p) => p.treasures), 'they hunt');
  assert.equal(g.battles.length, 0, 'nobody fights a person');
  for (const p of [...all.slice(0, 3), ...extra.slice(-2)]) { p.catchUp(); assert.equal(p.rep.wrong, false); same(p.g, g); }
  // a phone that comes in now gets the grown world, and stays the same
  const late = phone(lobby, { name: 'Late', ask: { t: 'chill' } });
  run(lobby, 5); late.catchUp(); assert.equal(late.g.players.length, g.players.length); assert.equal(late.rep.wrong, false); same(late.g, g);
});

test('the chill world grows only as far as the server takes', () => {
  const lobby = createLobby({ seed: () => 5, maxSeats: CHILL_SIZE * 4 + 2 });
  const ps = Array.from({ length: CHILL_SIZE * 4 + 2 }, (_, i) => phone(lobby, { name: `P${i}`, ask: { t: 'chill' } }));
  assert.equal(lobby.matches[0].g.players.length, CHILL_SIZE * 4 + 2);
  assert.ok(ps.every((p) => p.pid !== undefined));
  assert.equal(phone(lobby, { ask: { t: 'chill' } }).last('no').why, 'that match is full', 'the server is full');
});

test('names', () => {
  assert.equal(cleanName('  Ann <b>  '), 'Ann b');
  assert.equal(cleanName(undefined), 'Player');
  assert.equal(cleanName('x'.repeat(50)).length, 16);
});

// testers (docs/lms/testers.md; Phex: "a testers badge. That shall be connected to people with a code. ... 1234")
test('testers: the code gives a phone the badge, everyone in the match sees it, in the chat too; a wrong one does not', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { size: 4, ask: { t: 'make' }, tester: '1234' }), { code } = ann.last('room');
  assert.deepEqual(ann.got.find((m) => m.t === 'tester'), { t: 'tester', ok: true }, 'the right code: yes');
  assert.deepEqual(ann.last('start').testers, [ann.pid], 'the start says who wears the badge');
  const bob = phone(lobby, { name: 'Bob', ask: { t: 'join', code }, tester: '9999' });
  assert.deepEqual(bob.last('tester'), { t: 'tester', ok: false }, 'a wrong code: no');
  assert.deepEqual(bob.last('start').testers, [ann.pid], 'a newcomer hears who the testers are');
  assert.equal(bob.got.filter((m) => m.t === 'seat' && m.pid === bob.pid).at(-1).tester, undefined, 'no badge for a wrong code');
  const eve = phone(lobby, { name: 'Eve', ask: { t: 'join', code } });
  assert.equal(eve.last('tester'), undefined, 'no code: nothing said about it');
  // the code later, in the match: the others hear it
  bob.say({ t: 'tester', code: '1234' });
  assert.deepEqual(bob.last('tester'), { t: 'tester', ok: true });
  assert.equal(eve.last('seat').pid, bob.pid); assert.equal(eve.last('seat').tester, true, 'the badge goes with the seat\'s news');
  bob.say({ t: 'team', team: lobby.matches[0].g.P(ann.pid).team }); ann.say({ t: 'go' });
  ann.say({ t: 'say', text: 'hi', to: 'match' });
  assert.equal(eve.last('chat').tester, true, 'a tester\'s chat line carries the badge');
  eve.say({ t: 'say', text: 'yo', to: 'match' });
  assert.equal(ann.last('chat').tester, undefined, 'nobody else\'s does');
  // the badge off
  bob.say({ t: 'tester', code: '' });
  assert.equal(eve.last('seat').pid, bob.pid); assert.equal(eve.last('seat').tester, undefined, 'off: the others hear it');
  // a new connection with the same token and the code again: the badge back
  const ann2 = phone(lobby, { token: ann.token, ask: null, tester: '1234' });
  assert.ok(ann2.last('start').testers.includes(ann.pid), 'back in: still a tester');
  // another code on this server
  const other = createLobby({ seed: () => 5, testerCode: 'abc' });
  assert.equal(phone(other, { tester: '1234' }).last('tester').ok, false);
  assert.equal(phone(other, { tester: 'abc' }).last('tester').ok, true);
  assert.equal(phone(createLobby({ testerCode: '' }), { tester: '' }).last('tester'), undefined, 'no tester code: no testers');
});

test('testers: a bug report is kept and logged, only from testers, not too often, cleaned and cut', () => {
  const lines = [], lobby = createLobby({ seed: () => 5, log: (l) => lines.push(l) });
  const ann = phone(lobby, { tester: '1234' }), bob = phone(lobby, { name: 'Bob' });
  bob.say({ t: 'report', text: 'not a tester' });
  assert.equal(lobby.reports.length, 0, 'not a tester: nothing');
  ann.say({ t: 'report', text: 'the ring\u0007 stuck\nafter a jump' + 'x'.repeat(5000) });
  assert.equal(lobby.reports.length, 1);
  const r = lobby.reports[0];
  assert.equal(r.name, 'Ann'); assert.ok(r.match);
  assert.ok(r.text.startsWith('the ring stuck\nafter a jump'), 'control characters out, line breaks kept');
  assert.ok(r.text.length <= 3000, 'cut');
  assert.deepEqual(ann.last('reported'), { t: 'reported', n: 1 });
  assert.match(lines[0], /^\[report\] /, 'in the log');
  ann.say({ t: 'report', text: 'again' });
  assert.equal(lobby.reports.length, 1); assert.match(ann.last('no').why, new RegExp(`${REPORT_GAP_S} s`), 'one every so often');
  assert.equal(lobby.reportsFor('1234')[0].text, r.text); assert.equal(lobby.reportsFor('nope'), null, 'listed only with the code');
  assert.ok(REPORTS >= 100, 'a good number kept');
});

test('testers: the damage modifier multiplies your damage, is never saved; bot aid sends your team\'s bots to you', () => {
  // the same monster fight in two games, one with your damage x10 (Phex: "a damage modifier")
  const fight = (x) => {
    const g = createGame({ seed: 3, teamSize: 2 });
    if (x !== 1) g.testDmg[0] = x;
    const p = g.P(0), mon = g.monsters.filter((m) => m.alive).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], hp = mon.hp;
    assert.ok(g.send(0, p.fleets.map((f) => f.id), { kind: 'monster', id: mon.id }).ok);
    let t = 0; while (t < 120 && !p.fleets.some((f) => f.state === 'monster')) { g.step(TICK); t += TICK; }
    for (let i = 0; i < 30; i++) g.step(TICK);
    return { lost: hp - mon.hp, g };
  };
  const one = fight(1), ten = fight(10);
  assert.ok(one.lost > 0, 'the fleets hit the monster');
  assert.ok(ten.lost > one.lost * 5, `x10 hits far harder (${one.lost.toFixed(1)} -> ${ten.lost.toFixed(1)})`);
  assert.ok(!JSON.stringify(ten.g.save()).includes('testDmg'), 'not in the saved game: a match never carries it');
  // bot aid: every bot on your team sends its free fleets to you, the others don't
  const g = createGame({ seed: 5, teamSize: 3 });
  g.players.forEach((p) => { p.bot = p.id !== 0; });
  const mates = g.players.filter((p) => p.team === g.P(0).team && p.id !== 0);
  const n = callBotAid(g, 0);
  assert.equal(n, mates.reduce((k, p) => k + p.fleets.filter((f) => f.ships > 0).length, 0), 'all their free fleets');
  for (const p of mates) assert.ok(p.fleets.every((f) => f.order?.kind === 'ms' && f.order.id === 0), 'on their way to you');
  assert.ok(g.players.filter((p) => p.team !== g.P(0).team).every((p) => p.fleets.every((f) => f.order?.id !== 0)), 'other teams stay');
  assert.equal(callBotAid(createGame({ seed: 5, teamSize: 2, mode: 'chill' }), 0), 0, 'no bots: nothing');
});

test('over a real WebSocket, with the page and /health beside it', async () => {
  const s = await startServer({ port: 0 });
  try {
    const base = `127.0.0.1:${s.port}`, get = (p) => fetch(`http://${base}${p}`, { redirect: 'manual' });
    assert.equal((await get('/')).headers.get('location'), '/games/lms.html?online');
    assert.equal((await get('/games/lms.html')).status, 200);
    assert.equal((await get('/games/lms/rules.js')).headers.get('content-type'), 'text/javascript');
    for (const [p, type] of [['/media/fonts/Fredoka.ttf', 'font/ttf'], ['/media/music/chill.mp3', 'audio/mpeg']]) { const r = await get(p); assert.equal(r.status, 200, p); assert.equal(r.headers.get('content-type'), type); await r.arrayBuffer(); }
    for (const p of ['/media/demo/lms-plans.mp4', '/server/package.json', '/.git/config', '/games/..%2f.git/config', '/CLAUDE.md', '/games/']) assert.equal((await get(p)).status, 404, p);
    const open = (origin) => new Promise((resolve) => { const ws = new WebSocket(`ws://${base}/lms`, { origin }); ws.once('error', () => resolve(null)); ws.once('open', () => resolve(ws)); });
    assert.equal(await open('https://evil.example'), null);
    assert.equal(await open('pointella://other'), null);
    { const pad = await open('pointella://lms'); assert.ok(pad, 'the iPad app (docs/ipad-app.md)'); pad.close(); }
    const ws = await open(`http://${base}`);
    const got = [], ticks = new Promise((resolve) => ws.on('message', (d) => { const m = JSON.parse(d); got.push(m); if (m.t === 'tick' && m.n > 3) resolve(); }));
    ws.send(JSON.stringify({ t: 'hello', v: VERSION }));
    ws.send(JSON.stringify({ t: 'quick', name: 'Ann', size: 2 }));
    ws.send(JSON.stringify({ t: 'go' }));
    await ticks;
    assert.deepEqual(got.slice(0, 2).map((m) => m.t), ['welcome', 'lobby']);
    assert.deepEqual(await (await get('/health')).json(), { version: VERSION, matches: 1, people: 1, awake: 0, disk: false });
    assert.equal((await get('/reports')).status, 403, 'the reports want the tester code');
    assert.deepEqual(await (await get('/reports?code=1234')).json(), [], 'with it: the list');
    assert.equal((await get('/players')).status, 403, 'the player numbers too');
    assert.equal((await (await get('/players?code=1234')).json()).now, 1);
    ws.close();
  } finally { await s.close(); }
});

test('/health says whether the server keeps its players, also when the disk does not open', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lms-')), lines = [], log = (l) => lines.push(l);
  const disk = async (dataDir) => { const s = await startServer({ port: 0, dataDir, log }); try { return (await (await fetch(`http://127.0.0.1:${s.port}/health`)).json()).disk; } finally { await s.close(); } };
  try {
    assert.equal(await disk(join(dir, 'data')), true);
    assert.ok(existsSync(join(dir, 'data', 'lms.db')) && lines.includes('[disk] backup made'));
    writeFileSync(join(dir, 'file'), '');
    assert.equal(await disk(join(dir, 'file')), false, 'the game runs on without');
    assert.ok(lines.some((l) => l.startsWith('[disk] nothing is kept')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the ships you picked: others hear them, only fleets of your own team, gone with your seat', async () => {
  const { TEAM_FLEETS } = await import('../../games/lms/fleets.js');
  const lobby = createLobby({ seed: () => 5 }), ann = phone(lobby), bob = phone(lobby, { name: 'Bob' });
  run(lobby, 0.3);
  const team = ann.g.P(ann.pid).team, heard = () => bob.got.findLast((m) => m.t === 'seat' && m.pid === ann.pid);
  ann.say({ t: 'ships', fleet: TEAM_FLEETS[team][1] }); run(lobby, 0.2);
  assert.equal(heard().ships, TEAM_FLEETS[team][1]);
  for (const fleet of [TEAM_FLEETS[(team + 1) % 4][0], 'nope', null, ['orb']]) ann.say({ t: 'ships', fleet });
  run(lobby, 0.2);
  assert.equal(heard().ships, TEAM_FLEETS[team][1], 'a wrong one changes nothing');
  const cat = phone(lobby, { name: 'Cat' }); run(lobby, 0.2);
  assert.deepEqual(new Map(cat.last('start').ships).get(ann.pid), TEAM_FLEETS[team][1], 'who comes later hears it too');
  const to = [0, 1, 2, 3].find((t) => t !== team && bob.g.P(bob.pid).team !== t && cat.g.P(cat.pid).team !== t), was = ann.pid;
  ann.say({ t: 'team', team: to }); run(lobby, 0.2);
  assert.equal(bob.got.findLast((m) => m.t === 'seat' && m.pid === was).ships, undefined);
  ann.say({ t: 'ships', fleet: TEAM_FLEETS[to][2] }); run(lobby, 0.2);
  assert.equal(heard().ships, TEAM_FLEETS[to][2], 'in the new team, one of its three');
  ann.say({ t: 'leave' }); run(lobby, 0.2);
  assert.equal(heard().ships, undefined);
});
