// Mercs online (docs/lms/mercs.md, step 2): rented at your own Aerie's Merc dock, called by command,
// the crews' brain run by the rules on the server and on every phone alike, the crews going with you
// from system to system and kept while you are offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { createReplica, cleanArgs, VERSION } from '../../games/lms/sync.js';
import { cleanCarry } from '../../games/lms/travel.js';
import { MERC } from '../../games/lms/mercs.js';
import { createLobby } from '../lms/match.js';
import { createSeal } from '../lms/seal.js';

const gal = buildGalaxy(1);
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
const same = (a, b) => assert.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));
const rich = (p) => Object.assign(p, { ore: 5000, ice: 2000, gas: 2000, energy: 3000, crystal: 100 });

// a phone as net.js is one: a game per system, the commands it gets played on its copy
function phone(lobby, { name = 'Ann', token = null } = {}) {
  const p = { got: [], token, g: null, rep: null, pid: -1, sys: null };
  const c = lobby.connect((text) => {
    const m = JSON.parse(text);
    p.got.push(m);
    if (m.t === 'welcome') p.token = m.token;
    if (m.t === 'start') {
      if (p.match !== m.match) { p.match = m.match; p.g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode, ...(m.sys !== undefined && { galaxy: { gal, here: m.sys, explore: m.explore } }) }); p.rep = createReplica(p.g, m.n); }
      p.pid = m.pid; p.sys = m.sys; p.rep.load(m.n, m.state);
    }
    if (m.t === 'tick') p.rep.take(m);
    if (m.t === 'key') p.rep.load(m.n, m.state);
  });
  p.say = (m) => c.message(JSON.stringify(m));
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.catchUp = () => { while (p.rep.step()); p.rep.pump(); };
  p.cmd = (name, ...args) => p.say({ t: 'cmd', name, args });
  p.say({ t: 'hello', v: VERSION, token: p.token });
  p.say({ t: 'galaxy', name });
  return p;
}
const here = (lobby, p) => lobby.matches.find((m) => m.sys === p.sys);
// Ann, in her own Aerie, with a full bank
function inAerie(lobby) {
  const ann = phone(lobby);
  run(lobby, 0.5);
  const team = here(lobby, ann).g.P(ann.pid).team;
  ann.cmd('jump', gal.aeries[team]);
  run(lobby, 0.5);
  rich(here(lobby, ann).g.P(ann.pid));
  ann.say({ t: 'key' });   // the phone takes the whole game again (the test filled the bank on the server only)
  run(lobby, 0.2);
  return { ann, team };
}

test('renting: only in your own Aerie, paid from your bank, the phone\'s copy the same', () => {
  const lobby = createLobby({ seed: () => 5 });
  const home = phone(lobby, { name: 'Bob' });
  run(lobby, 0.5);
  rich(here(lobby, home).g.P(home.pid));
  home.cmd('rentMerc', { rank: 'rookie', hours: 1, name: 'Kettle' });
  run(lobby, 0.3);
  assert.match(home.last('no')?.why ?? '', /Merc dock/, 'at home: no dock');
  const { ann, team } = inAerie(lobby), m = here(lobby, ann);
  assert.equal(ann.sys, gal.aeries[team], 'Ann is in her Aerie');
  assert.equal(m.g.dock, team);
  const ore = m.g.P(ann.pid).ore;
  ann.cmd('rentMerc', { rank: 'veteran', hours: 3, name: 'Vesper', look: 'bloom' });
  run(lobby, 0.3);
  const c = m.g.merc.crews[ann.pid];
  assert.equal(c?.length, 1, 'a crew');
  assert.deepEqual([c[0].name, c[0].rank, c[0].look], ['Vesper', 'veteran', 'bloom']);
  assert.ok(c[0].left > 3 * 3600 - 1 && c[0].left <= 3 * 3600, '3 hours of rent, running');
  assert.equal(m.g.P(ann.pid).ore, ore - 600, 'paid from her own bank');
  ann.catchUp(); same(ann.g, m.g);
});

test('what a phone may not say: a free test crew, its own Wing level, a made-up name', () => {
  const lobby = createLobby({ seed: () => 5 });
  const { ann } = inAerie(lobby), m = here(lobby, ann), ore = m.g.P(ann.pid).ore;
  ann.cmd('rentMerc', { rank: 'ace', hours: 1, wingLevel: 9 });
  run(lobby, 0.3);
  assert.match(ann.last('no')?.why ?? '', /Wing at level 3/, 'the server says the Wing level, not the phone');
  ann.cmd('rentMerc', { rank: 'rookie', hours: 1, test: true, name: 'Not A Captain' });
  run(lobby, 0.3);
  const c = m.g.merc.crews[ann.pid][0];
  assert.ok(!c.test && c.paid, 'no free test crew from a phone');
  assert.equal(m.g.P(ann.pid).ore, ore - 120, '…it is paid');
  assert.notEqual(c.name, 'Not A Captain', 'names from the captains\' list only');
  const g = m.g;
  assert.equal(cleanArgs(g, 'rentMerc', [{ rank: 'admiral', hours: 1 }]), null);
  assert.equal(cleanArgs(g, 'rentMerc', [{ rank: 'rookie', hours: 2 }]), null);
  assert.equal(cleanArgs(g, 'callMerc', [1, 'loot', null]), null);
  assert.equal(cleanArgs(g, 'callMerc', [1, 'escort', { kind: 'me' }, ['laser']]), null);
  assert.deepEqual(cleanArgs(g, 'callMerc', [1, 'escort', { kind: 'me', x: 9 }]), [1, 'escort', { kind: 'me' }, null]);
  assert.deepEqual(cleanArgs(g, 'mercHome', [2]), [2]);
});

test('a mission online: the brain runs on the server and the phone alike, nothing sent twice', () => {
  const lobby = createLobby({ seed: () => 5 });
  const { ann } = inAerie(lobby), m = here(lobby, ann);
  ann.cmd('rentMerc', { rank: 'veteran', hours: 1, name: 'Kettle' });
  run(lobby, 0.3);
  const cid = m.g.merc.crews[ann.pid][0].id;
  ann.cmd('callMerc', cid, 'escort', { kind: 'me' });
  run(lobby, 0.3);
  const c = m.g.merc.crews[ann.pid][0], s = m.g.P(c.seat);
  assert.equal(c.mission?.kind, 'escort', 'on its mission');
  assert.ok(s && !s.away && s.merc.owner === ann.pid, 'in its seat, on her team');
  // Ann flies off; the escort follows her (its brain sends its fleets: the rules' own send, not logged)
  const sent = [];
  const tickLog = () => ann.got.filter((x) => x.t === 'tick').flatMap((x) => x.c);
  ann.cmd('teleport', m.g.P(ann.pid).x + 900, m.g.P(ann.pid).y, []);
  run(lobby, 6);
  sent.push(...tickLog().filter((x) => x[1] === 'send' && x[2] === s.id));
  assert.equal(sent.length, 0, 'the brain\'s sends are not in the log: every copy runs it');
  ann.catchUp(); same(ann.g, m.g);
  assert.equal(ann.g.merc.crews[ann.pid][0].mission?.kind, 'escort', 'the phone sees it on its mission');
  ann.cmd('mercHome', cid);
  run(lobby, 0.3);
  assert.equal(m.g.merc.state(m.g.merc.crews[ann.pid][0]), 'break', 'sent home: a break');
  ann.catchUp(); same(ann.g, m.g);
});

test('your crews go with you: a jump, offline and back, a copy of the galaxy', () => {
  const seal = createSeal('k');
  const lobby = createLobby({ seed: () => 5, ...seal });
  const { ann, team } = inAerie(lobby), m = here(lobby, ann);
  ann.cmd('rentMerc', { rank: 'veteran', hours: 1, name: 'Kettle' });
  ann.cmd('rentMerc', { rank: 'rookie', hours: 3, name: 'Quill' });
  run(lobby, 0.3);
  const k = m.g.merc.crews[ann.pid].find((c) => c.name === 'Kettle');
  ann.cmd('callMerc', k.id, 'escort', { kind: 'me' });
  run(lobby, 1);
  const seat = k.seat;
  assert.ok(seat >= 0);
  ann.cmd('jump', gal.homes[team]);
  run(lobby, 0.5);
  assert.equal(ann.sys, gal.homes[team], 'Ann is home');
  assert.ok(m.g.P(seat).away && m.g.P(seat).merc.owner === -1, 'its seat in the Aerie is empty again');
  assert.equal(m.g.merc.crews[ann.pid], undefined, 'no crews of hers left behind');
  const h = here(lobby, ann), list = h.g.merc.crews[ann.pid];
  assert.deepEqual(list.map((c) => c.name).sort(), ['Kettle', 'Quill'], 'both came along');
  const k2 = list.find((c) => c.name === 'Kettle'), q2 = list.find((c) => c.name === 'Quill');
  assert.equal(h.g.merc.state(k2), 'break', 'the one on a mission warped out: its break');
  assert.ok(Math.abs(k2.breakUntil - h.g.T - MERC.breakS) < 2);
  assert.equal(h.g.merc.state(q2), 'ready');
  assert.ok(q2.left > 3 * 3600 - 5 && q2.left <= 3 * 3600, 'its rent as it was');
  ann.catchUp(); same(ann.g, h.g);
  // offline: kept with her; the clock stops
  ann.say({ t: 'leave' });
  run(lobby, 0.3);
  const carry = lobby.galaxy.person(ann.token).carry;
  assert.equal(carry.mercs?.length, 2, 'kept with her while she is away');
  const left = carry.mercs.find((c) => c.name === 'Quill').left;
  run(lobby, 5);
  ann.say({ t: 'galaxy', name: 'Ann' });
  run(lobby, 0.5);
  const back = here(lobby, ann).g.merc.crews[ann.pid];
  assert.equal(back?.length, 2, 'back with her');
  assert.ok(Math.abs(back.find((c) => c.name === 'Quill').left - left) < 1, 'no rent used while she was away');
  // a copy of the galaxy keeps them (a phone holds it while the server sleeps)
  const copy = seal.unseal(JSON.parse(JSON.stringify({ d: seal.seal(lobby.galaxy.copy(lobby.matches)) })).d);
  const fresh = createLobby({ seed: () => 5, ...seal });
  fresh.galaxy.take(copy);
  assert.equal(fresh.galaxy.person(ann.token).carry.mercs?.length, 2, 'a new server takes them from the copy');
});

test('a carry from the network is checked', () => {
  const c = cleanCarry({ ore: 5, mercs: [{ name: 'X'.repeat(40), rank: 'ace', look: 'nope', left: 1e9, paid: 7, rest: 5000, test: true, id: 3 }, { rank: 'king', left: 50 }, { rank: 'rookie', left: 0 }, 1, 2, 3] });
  assert.equal(c.mercs.length, 1, 'only good crews, three at most');
  assert.deepEqual(c.mercs[0], { name: 'X'.repeat(24), rank: 'ace', look: 'clockwork', left: 8 * 3600, paid: 1, rest: MERC.breakS });
  assert.equal(cleanCarry({ ore: 1 }).mercs, undefined);
});
