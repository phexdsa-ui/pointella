// Matches that go on when the server restarts (match.js "the takeover", seal.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { createGame } from '../../games/lms/rules.js';
import { createReplica, VERSION } from '../../games/lms/sync.js';
import { createLobby, ASK_S, COPY_S, HOLD_S, OFFER_S } from '../lms/match.js';
import { createSeal } from '../lms/seal.js';

const KEY = 'a test key';
const lobbyWith = (key = KEY, opts = {}) => createLobby({ seed: () => 5, ...createSeal(key), ...opts });
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
const same = (a, b) => assert.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));

// a phone as net.js is one: keeps its token, its game and the last copy, over any number of servers
function phone(name) {
  const p = { got: [], token: null, match: null, held: null, g: null, rep: null, pid: -1 };
  p.hear = (text, say) => {
    const m = JSON.parse(text);
    p.got.push(m);
    if (m.t === 'welcome') p.token = m.token;
    if (m.t === 'start') {
      if (p.match !== m.match) { p.match = m.match; p.g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode }); p.rep = createReplica(p.g, m.n); }
      p.pid = m.pid; p.rep.load(m.n, m.state);
    }
    if (m.t === 'tick') p.rep.take(m);
    if (m.t === 'seat') Object.assign(p.g.P(m.pid), { name: m.name, bot: m.bot });
    if (m.t === 'copy') p.held = m;
    if (m.t === 'want' && p.held?.match === m.match) say({ t: 'copy', data: p.held.data });
  };
  p.hello = () => ({ t: 'hello', v: VERSION, token: p.token, ...(p.match && { had: p.match }) });
  p.go = (lobby) => {
    const c = lobby.connect((text) => p.hear(text, (m) => queueMicrotask(() => c.message(JSON.stringify(m)))));
    p.c = c; p.say = (m) => c.message(JSON.stringify(m));
    p.say(p.hello());
    return p;
  };
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.catchUp = () => { while (p.rep.step()); p.rep.pump(); };
  p.name = name;
  return p;
}
// Ann and Bob in a room, some way into the match
function playing(lobby, s = 30) {
  const ann = phone('Ann').go(lobby), bob = phone('Bob').go(lobby);
  ann.say({ t: 'make', name: 'Ann', size: 4 });
  bob.say({ t: 'join', name: 'Bob', code: ann.last('room').code });
  ann.say({ t: 'go' }); run(lobby, s);
  return [ann, bob];
}
const settle = () => new Promise((r) => setTimeout(r, 5));

test('a planned restart: the match goes on, same seats, same state, same room', async () => {
  const old = lobbyWith(), [ann, bob] = playing(old), g = old.matches[0].g, { code } = ann.last('room'), pids = [ann.pid, bob.pid];
  ann.say({ t: 'cmd', name: 'fortify', args: [] });
  old.handover();
  assert.equal(ann.held.bye, true);
  const next = lobbyWith();
  ann.got.length = 0;
  ann.go(next); bob.go(next); await settle();
  assert.equal(ann.last('lobby'), undefined, 'not sent to the lobby meanwhile');
  run(next, OFFER_S + 0.2);
  assert.equal(next.matches.length, 1, 'one match from two copies');
  const h = next.matches[0].g;
  assert.deepEqual([ann.pid, bob.pid], pids); assert.equal(ann.last('room').code, code); assert.equal(ann.last('room').host, pids[0]);
  assert.equal(h.P(ann.pid).fortifyN, 0); assert.equal(h.P(bob.pid).name, 'Bob'); assert.equal(h.P(bob.pid).bot, false);
  assert.ok(Math.abs(h.T - g.T) < 1.2, `${g.T} then ${h.T}`);
  run(next, 60);
  for (const p of [ann, bob]) { p.catchUp(); assert.equal(p.rep.wrong, false); same(p.g, h); }
  assert.ok(h.T > g.T + 55, 'it goes on');
});

test('it waits for the others a moment, then a bot plays', async () => {
  const old = lobbyWith(), [ann, bob] = playing(old); old.handover();
  const next = lobbyWith(); ann.go(next); await settle(); run(next, OFFER_S + 0.2);
  const g = next.matches[0].g, T = g.T;
  run(next, HOLD_S - 1); assert.equal(g.T, T);
  run(next, 3); assert.ok(g.T > T);
  run(next, 6); assert.equal(g.P(bob.pid).bot, true);
  bob.go(next); assert.equal(g.P(bob.pid).bot, false, 'and Bob still gets his seat');
});

test('a crash: the newest copy wins, at most COPY_S are lost', async () => {
  const old = lobbyWith(), [ann, bob] = playing(old, 1);
  run(old, COPY_S + 1); const early = ann.held;
  run(old, COPY_S + 7); const T = old.matches[0].g.T;
  assert.notEqual(ann.held.data, early.data);
  bob.held = early;
  const next = lobbyWith(); bob.go(next); await settle(); run(next, 0.5); ann.go(next); await settle(); run(next, OFFER_S);
  const back = next.matches[0].g.T;
  assert.ok(T - back >= 0 && T - back <= COPY_S + 0.2, `${T - back} s lost`);
});

test('before the start too: the fleets picked so far stay', async () => {
  const old = lobbyWith(), ann = phone('Ann').go(old);
  ann.say({ t: 'make', name: 'Ann', size: 4 });
  const f = old.matches[0].g.P(ann.pid).fleets[1];
  ann.say({ t: 'cmd', name: 'setType', args: [f.id, f.type === 'ward' ? 'dart' : 'ward'] });
  old.handover();
  const next = lobbyWith(); ann.go(next); await settle(); run(next, 2);
  const g = next.matches[0].g;
  assert.equal(g.phase, 'setup'); assert.equal(g.P(ann.pid).fleets[1].type, f.type);
  ann.say({ t: 'go' }); assert.equal(g.phase, 'play');
});

test('the chill world goes on too', async () => {
  const old = lobbyWith(), ann = phone('Ann').go(old);
  ann.say({ t: 'chill', name: 'Ann' }); run(old, 30); old.handover();
  const next = lobbyWith(); ann.go(next); await settle(); run(next, 5);
  const g = next.matches[0].g;
  assert.equal(g.mode, 'chill'); assert.equal(next.matches[0].chill, true); assert.equal(g.P(ann.pid).name, 'Ann');
  assert.ok(g.T > 30); assert.equal(g.players.filter((p) => !p.away).length, 1);
  ann.catchUp(); assert.equal(ann.rep.wrong, false); same(ann.g, g);
});

test('nothing but our own fresh copy is taken', async () => {
  const old = lobbyWith(), [ann] = playing(old); old.handover();
  const good = ann.held.data, refuse = async (data, lobby = lobbyWith(), why) => {
    ann.held = { ...ann.held, data }; ann.got.length = 0;
    ann.go(lobby); await settle(); run(lobby, ASK_S + 0.5);
    assert.equal(lobby.matches.length, 0, why); assert.ok(ann.last('lobby'), `${why}: back to the lobby`);
  };
  await refuse(`${good.slice(0, 200)}${good[200] === 'A' ? 'B' : 'A'}${good.slice(201)}`, undefined, 'changed');
  await refuse('', undefined, 'empty'); await refuse(7, undefined, 'a number');
  await refuse(good, lobbyWith('another key'), 'another server');
  await refuse(good, lobbyWith(KEY, { maxSeats: 8 }), 'no room');
  const s = createSeal(KEY), o = s.unseal(good);
  await refuse(s.seal({ ...o, rules: o.rules - 1 }), undefined, 'other rules');
  await refuse(s.seal({ ...o, at: Date.now() - 3600e3 }), undefined, 'an old one');
  await refuse(s.seal({ ...o, id: 'ffff' }), undefined, 'another match');
  assert.ok(!Buffer.from(good, 'base64').includes(ann.token), 'nobody can read the tokens');
  const lobby = lobbyWith(), eve = phone('Eve'); eve.match = ann.match; eve.held = { match: ann.match, data: good };
  eve.go(lobby); await settle(); run(lobby, ASK_S + 0.5);
  assert.equal(eve.pid, -1); assert.ok(eve.last('lobby'), 'a copy gives nobody a seat that was not theirs');
});

test('two real servers one after the other, stopped with SIGTERM', async () => {
  const main = fileURLToPath(new URL('../lms/main.js', import.meta.url));
  const port = 20000 + Math.floor(Math.random() * 20000);
  const start = async () => { const s = spawn(process.execPath, [main], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', SEAL_KEY: KEY }, stdio: ['ignore', 'pipe', 'inherit'] }); await once(s.stdout, 'data'); return s; };
  const ann = phone('Ann'), open = () => new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/lms`, { origin: `http://127.0.0.1:${port}` });
    const say = (m) => ws.send(JSON.stringify(m));
    ws.on('message', (d) => ann.hear(String(d), say)); ws.once('error', reject);
    ws.once('open', () => { ann.say = say; say(ann.hello()); resolve(ws); });
  });
  const until = async (fn) => { for (let i = 0; i < 100 && !fn(); i++) await new Promise((r) => setTimeout(r, 100)); assert.ok(fn(), String(fn)); };
  let s = await start();
  try {
    let ws = await open(); await until(() => ann.last('lobby'));
    ann.say({ t: 'make', name: 'Ann', size: 25 }); ann.say({ t: 'go' });
    await until(() => ann.last('tick')?.n > 20);
    const { match, pid } = ann, n = () => ann.last('tick').n, gone = once(ws, 'close'), ended = once(s, 'exit');
    s.kill('SIGTERM');
    assert.equal((await gone)[0], 1012); assert.deepEqual(await ended, [0, null]);
    const before = n();
    s = await start(); ws = await open();
    await until(() => ann.got.filter((m) => m.t === 'start').length === 2 && n() > before + 20);
    assert.equal(ann.match, match); assert.equal(ann.pid, pid);
    ann.catchUp(); assert.equal(ann.rep.wrong, false);
    // a long message is only welcome as an answer to "want"
    const cut = once(ws, 'close'); ann.say({ t: 'say', text: 'x'.repeat(10000) }); await cut;
  } finally { s.kill('SIGKILL'); }
});
