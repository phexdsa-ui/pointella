// The chill galaxy online (server/lms/galaxy.js, games/lms/travel.js, docs/lms/galaxy.md): a match per
// awake system, jump into the next one, sleep with a record, sealed copies of the galaxy on phones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { createReplica, cleanArgs, VERSION } from '../../games/lms/sync.js';
import { jumpCost, systemRecord, wakeSystem } from '../../games/lms/travel.js';
import { createLobby, EMPTY_S, CHILL_SIZE, CHILL_DROP_S } from '../lms/match.js';
import { MAX_AWAKE } from '../lms/galaxy.js';
import { createSeal } from '../lms/seal.js';

const gal = buildGalaxy(1);
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
const same = (a, b) => assert.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));

// a phone as net.js is one: a game per system, its galaxy copy kept
function phone(lobby, { name = 'Ann', token = null, galAt = null, held = null } = {}) {
  const p = { got: [], token, g: null, rep: null, pid: -1, sys: null, held };
  const c = lobby.connect((text) => {
    const m = JSON.parse(text);
    p.got.push(m);
    if (m.t === 'welcome') p.token = m.token;
    if (m.t === 'start') {
      if (p.match !== m.match) { p.match = m.match; p.g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode, ...(m.sys !== undefined && { galaxy: { gal, here: m.sys, explore: m.explore } }) }); p.rep = createReplica(p.g, m.n); }
      p.pid = m.pid; p.sys = m.sys; p.rep.load(m.n, m.state);
    }
    if (m.t === 'tick') p.rep.take(m);
    if (m.t === 'seat' && p.g?.P(m.pid)) Object.assign(p.g.P(m.pid), { name: m.name, bot: m.bot });
    if (m.t === 'galcopy') p.held = m;
    if (m.t === 'want' && m.galaxy && p.held) queueMicrotask(() => c.message(JSON.stringify({ t: 'galcopy', data: p.held.data })));
  });
  p.say = (m) => c.message(JSON.stringify(m));
  p.close = () => c.close();
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.catchUp = () => { while (p.rep.step()); p.rep.pump(); };
  p.say({ t: 'hello', v: VERSION, token: p.token, ...(galAt !== null && { gal: 1, galAt }) });
  p.say({ t: 'galaxy', name });
  return p;
}

test('travel: jump costs by the lane, only along lanes, or anywhere for nothing while exploring', () => {
  const home = gal.homes[0], next = gal.near[home][0], far = gal.homes[2];
  const cost = jumpCost(gal, home, next);
  assert.ok(cost >= 20 && cost <= 140, `a lane costs ${cost}`);
  assert.equal(jumpCost(gal, home, far), null, 'no lane: no jump');
  assert.equal(jumpCost(gal, home, far, true), 0, 'exploring: anywhere, free');
  assert.equal(jumpCost(gal, home, home, true), null, 'not to where you are');
  const mk = (explore) => { const g = createGame({ seed: gal.systems[home].seed, teamSize: CHILL_SIZE, mode: 'chill', galaxy: { gal, here: home, explore } }); g.seat(0, 'Ann'); return g; };
  const g = mk(false);
  g.P(0).energy = cost - 1;
  assert.match(g.jump(0, next).why, /needs/);
  assert.match(g.jump(0, far).why, /no lane/);
  g.P(0).energy = cost + 10; g.P(0).ore = 42; g.P(0).treasures = 3;
  const r = g.jump(0, next);
  assert.ok(r.ok && r.to === next && r.cost === cost);
  assert.deepEqual([r.carry.energy, r.carry.ore, r.carry.treasures], [10, 42, 3], 'your bank and treasures come along');
  assert.ok(g.P(0).away, 'the seat is empty after');
  const e = mk(true); e.P(0).energy = 0;
  assert.ok(e.jump(0, far).ok, 'exploring: far, with no energy');
  assert.equal(createGame({ seed: 3, teamSize: 4 }).jump, undefined, 'battle has no jump');
});

test('a sleeping system: its record brings back structures, banks and deposits', () => {
  const sys = gal.homes[1], seed = gal.systems[sys].seed;
  const mk = () => createGame({ seed, teamSize: CHILL_SIZE, mode: 'chill', galaxy: { gal, here: sys } });
  const g = mk(); g.seat(10, 'Bob');
  const p = g.P(10); p.ore = 500; p.ice = 200;
  assert.ok(g.build(10, 'solar', p.x + 300, p.y).ok);
  for (let i = 0; i < 20 * 120; i++) g.step(0.05);
  g.deposits[0].amt = 7;
  const rec = JSON.parse(JSON.stringify(systemRecord(g)));
  assert.ok(JSON.stringify(rec).length < 4000, 'small: only the changes');
  const w = wakeSystem(mk(), rec);
  assert.equal(w.T, g.T);
  assert.deepEqual(w.structs, g.structs);
  assert.deepEqual(w.banks, g.banks);
  assert.equal(w.deposits[0].amt, 7);
  for (let i = 0; i < 20 * 30; i++) w.step(0.05);
  assert.equal(w.structs.length, 1, 'and it goes on');
});

test('online: into your home, jump to another system, the others there see you', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { name: 'Ann' }), bob = phone(lobby, { name: 'Bob' });
  run(lobby, 1);
  assert.equal(ann.last('start').galaxy, 1);
  assert.equal(ann.sys, gal.homes[ann.g.P(ann.pid).team], 'Ann starts at her arm\'s home');
  assert.notEqual(ann.g.P(ann.pid).team, bob.g.P(bob.pid).team, 'Bob on another arm: the team with fewest');
  assert.equal(lobby.matches.length, 2, 'one match per awake system');
  const to = bob.sys;
  assert.ok(cleanArgs(ann.g, 'jump', [to]), 'jump is a checked command');
  ann.g.P(ann.pid).ore = 0;
  const oreBefore = lobby.matches.find((m) => m.sys === ann.sys).g.P(ann.pid).ore = 33;
  ann.say({ t: 'cmd', name: 'jump', args: [to] });
  run(lobby, 1);
  assert.equal(ann.sys, to, 'Ann is in Bob\'s system now');
  const m = lobby.matches.find((x) => x.sys === to);
  assert.equal(m.people(), 2);
  assert.equal(m.g.P(ann.pid).ore, oreBefore, 'her ore came along');
  assert.equal(m.g.P(ann.pid).team, ann.g.P(ann.pid).team);
  bob.catchUp(); ann.catchUp();
  same(bob.g, m.g); same(ann.g, m.g);
  assert.equal(bob.g.P(ann.pid).away, false, 'Bob sees her');
  assert.deepEqual(bob.last('where').here.find(([s]) => s === to), [to, 2], 'where people are, for the galaxy view');
  // her home has nobody: it sleeps after EMPTY_S, with a record
  const home = gal.homes[ann.g.P(ann.pid).team];
  run(lobby, EMPTY_S + 1);
  assert.ok(!lobby.matches.some((x) => x.sys === home), 'asleep');
  assert.ok(lobby.galaxy.record(home), 'its record is kept');
});

test('back after a break: the system you were in, your bank kept; a woken system as it was', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby);
  run(lobby, 1);
  const m = lobby.matches[0], p = m.g.P(ann.pid);
  p.ore = 500; p.ice = 200;
  ann.say({ t: 'cmd', name: 'build', args: ['solar', p.x + 300, p.y] });
  run(lobby, 120);
  assert.ok(m.g.structs[0]?.built, 'built');
  const sys = ann.sys, token = ann.token;
  ann.close();
  run(lobby, CHILL_DROP_S + EMPTY_S + 2);
  assert.equal(lobby.matches.length, 0, 'asleep');
  const oreLeft = lobby.galaxy.people.get(token).carry.ore;
  assert.ok(oreLeft > 0, 'the galaxy keeps your bank while you are away');
  const again = phone(lobby, { token });
  run(lobby, 1);
  assert.equal(again.sys, sys);
  const w = lobby.matches[0];
  assert.equal(w.g.structs.length, 1, 'the solar array is still there');
  assert.ok(w.g.structs[0].built);
  assert.equal(Math.floor(w.g.P(again.pid).ore), oreLeft, 'your ore kept');
});

test('awake systems are capped: a jump into one more is refused, nothing lost', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby);
  run(lobby, 0.5);
  // fill the galaxy with awake systems
  const others = [];
  for (let i = 0; lobby.matches.length < MAX_AWAKE; i++) { const o = phone(lobby, { name: `P${i}` }); run(lobby, 0.2); o.say({ t: 'cmd', name: 'jump', args: [100 + i] }); run(lobby, 0.2); others.push(o); }
  const from = ann.sys;
  ann.say({ t: 'cmd', name: 'jump', args: [300] });
  run(lobby, 0.5);
  assert.match(ann.last('no').why, /busy/);
  assert.equal(ann.sys, from, 'still home, seat and all');
  assert.equal(lobby.matches.find((x) => x.sys === from).g.P(ann.pid).away, false);
});

test('the galaxy as sealed copies on phones: a new server takes it from the first phone', async () => {
  const seal = createSeal('k');
  const old = createLobby({ seed: () => 5, ...seal });
  const ann = phone(old);
  run(old, 1);
  const p = old.matches[0].g.P(ann.pid); p.ore = 500; p.ice = 200;
  ann.say({ t: 'cmd', name: 'build', args: ['solar', p.x + 300, p.y] });
  run(old, 30);
  assert.equal(ann.last('galcopy').galaxy, 1, 'phones get copies of the galaxy');
  assert.ok(!/solar/.test(ann.last('galcopy').data), 'sealed: a phone can not read it');
  const sys = ann.sys, token = ann.token;
  old.handover();
  const held = ann.last('galcopy');
  assert.equal(held.bye, true);
  // a new server, the same key, knows nothing: Ann's phone brings the galaxy
  const fresh = createLobby({ seed: () => 5, ...seal });
  assert.equal(fresh.galaxy.at, 0);
  const back = phone(fresh, { token, galAt: held.at, held });
  await new Promise((r) => setTimeout(r, 5));   // the phone answers want a moment later
  run(fresh, 1);
  assert.ok(fresh.galaxy.at >= held.at, 'taken');
  assert.equal(back.sys, sys, 'Ann is back where she was');
  assert.equal(fresh.matches[0].g.structs.length, 1, 'with the structure she built');
  // a copy for another galaxy, or not sealed by us: nothing
  const other = createLobby({ seed: () => 5, galaxy: 2, ...seal });
  phone(other, { galAt: held.at, held });
  await new Promise((r) => setTimeout(r, 5));
  run(other, 0.5);
  assert.equal(other.galaxy.records.size + other.galaxy.people.size, 1, 'only the newcomer: nothing taken from the copy');
});

test('the chill world and battles are not touched by the galaxy', () => {
  const lobby = createLobby({ seed: () => 5 });
  const c = phone(lobby);
  run(lobby, 0.5);
  const ch = lobby.connect(() => {});
  ch.message(JSON.stringify({ t: 'hello', v: VERSION }));
  ch.message(JSON.stringify({ t: 'chill', name: 'Cy' }));
  run(lobby, 0.5);
  const world = lobby.matches.find((m) => m.chill && m.sys === null);
  assert.ok(world && world.people() === 1, 'the one chill world is its own');
  assert.equal(world.g.jump, undefined, 'no jump there');
  assert.ok(c.sys !== null);
});

test('discovery: a team finds a system on its first visit, the whole team hears it, it is kept in the copies', () => {
  const seal = createSeal('k');
  const lobby = createLobby({ seed: () => 5, ...seal });
  const ann = phone(lobby, { name: 'Ann' });
  run(lobby, 0.5);
  const team = lobby.matches[0].g.P(ann.pid).team, home = gal.homes[team];
  assert.deepEqual(ann.last('start').found, [home], 'a team starts knowing its home');
  const far = gal.homes[(team + 2) % 4];
  ann.say({ t: 'cmd', name: 'jump', args: [far] });
  run(lobby, 0.5);
  const news = ann.last('found');
  assert.deepEqual([news.sys, news.team, news.by], [far, team, 'Ann'], 'Ann found it, for her team');
  assert.deepEqual(lobby.galaxy.foundOf(team), [home, far]);
  assert.ok(!lobby.galaxy.foundOf((team + 1) % 4).includes(far), 'not for the other teams');
  ann.say({ t: 'cmd', name: 'jump', args: [home] });
  run(lobby, 0.5);
  const n = ann.got.filter((m) => m.t === 'found').length;
  ann.say({ t: 'cmd', name: 'jump', args: [far] });
  run(lobby, 0.5);
  assert.equal(ann.got.filter((m) => m.t === 'found').length, n, 'found once only');
  assert.ok(ann.last('start').found.includes(far), 'a start says what the team has found');
  const copy = seal.unseal(JSON.parse(JSON.stringify({ d: seal.seal(lobby.galaxy.copy(lobby.matches)) })).d);
  const fresh = createLobby({ seed: () => 5, ...seal });
  fresh.galaxy.take(copy);
  assert.deepEqual(fresh.galaxy.foundOf(team), [home, far], 'a new server takes what was found from a copy');
  assert.equal(fresh.galaxy.found[team].get(far), 'Ann', 'and who found it');
});
