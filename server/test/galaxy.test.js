// The chill galaxy online (server/lms/galaxy.js, games/lms/travel.js, docs/lms/galaxy.md): a match per
// awake system, jump into the next one, sleep with a record, sealed copies of the galaxy on phones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { XP } from '../../games/lms/levels.js';
import { createGame } from '../../games/lms/rules.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { createReplica, cleanArgs, VERSION } from '../../games/lms/sync.js';
import { jumpCost, systemRecord, wakeSystem, carryOf } from '../../games/lms/travel.js';
import { createLobby, EMPTY_S, CHILL_SIZE, CHILL_DROP_S } from '../lms/match.js';
import { MAX_AWAKE, createGalaxy } from '../lms/galaxy.js';
import { createSeal } from '../lms/seal.js';

const gal = buildGalaxy(1);
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
const same = (a, b) => assert.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));

// a free spot to build near a mothership (each galaxy system has its own planets and belts)
function spotFor(g, p, kind) {
  for (let r = 300; r < 4000; r += 90) for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!g.bld.spot(p.id, kind, x, y).why) return [x, y]; }
  return [p.x + 300, p.y];
}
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

// a test that wants to be far away: these systems are known and the Warden line is open
const may = (lobby, p, ...ids) => { for (const i of ids) lobby.galaxy.find(p.token, i); lobby.galaxy.beat(p.token); };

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
  may(lobby, ann, to);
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
  ann.say({ t: 'cmd', name: 'build', args: ['solar', ...spotFor(m.g, p, 'solar')] });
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

test('your ship\'s level: a found system brings points, they go with you from system to system and are kept while you are away', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby);
  run(lobby, 1);
  const xp = () => lobby.matches.find((m) => m.sys === ann.sys).g.P(ann.pid).xp, first = xp();
  ann.say({ t: 'cmd', name: 'earn', args: [ann.pid, 'found'] }); run(lobby, 0.5);
  assert.equal(xp(), first, 'a phone can not give itself points');
  const next = gal.near[ann.sys].find((i) => !lobby.galaxy.knows(ann.token, i));
  ann.say({ t: 'cmd', name: 'jump', args: [next] }); run(lobby, 1);
  assert.equal(ann.sys, next); assert.equal(xp(), first + XP.found, 'found: points');
  ann.catchUp(); assert.equal(ann.g.P(ann.pid).xp, first + XP.found, 'her phone counts the same');
  ann.close(); run(lobby, CHILL_DROP_S + EMPTY_S + 2);
  assert.equal(lobby.galaxy.people.get(ann.token).carry.xp, first + XP.found, 'kept while she is away');
  const again = phone(lobby, { token: ann.token }); run(lobby, 1);
  assert.equal(lobby.matches[0].g.P(again.pid).xp, first + XP.found, 'and there when she is back');
});

test('awake systems are capped: a jump into one more is refused, nothing lost', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby);
  run(lobby, 0.5);
  // fill the galaxy with awake systems
  const others = [];
  for (let i = 0; lobby.matches.length < MAX_AWAKE; i++) { const o = phone(lobby, { name: `P${i}` }); run(lobby, 0.2); may(lobby, o, 100 + i); o.say({ t: 'cmd', name: 'jump', args: [100 + i] }); run(lobby, 0.2); others.push(o); }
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
  ann.say({ t: 'cmd', name: 'build', args: ['solar', ...spotFor(old.matches[0].g, p, 'solar')] });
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

test('discovery is your own: a lane on from what you know, for 4 exploration points, only you hear it, kept in the copies', () => {
  const seal = createSeal('k'), lobby = createLobby({ seed: () => 5, ...seal }), gx = lobby.galaxy;
  const ann = phone(lobby, { name: 'Ann' });
  run(lobby, 0.5);
  const team = lobby.matches[0].g.P(ann.pid).team, home = gal.homes[team], start = [home, gal.aeries[team], ...gal.halls[team], gal.owns[team], ...gal.fairs.flat()];
  const mate = 'c'.repeat(32); gx.people.set(mate, { team, sys: home, carry: null });
  const points = () => lobby.matches.find((m) => m.sys === ann.sys).g.P(ann.pid).pts.ep;
  assert.deepEqual(ann.last('start').found, start, 'home, the Aerie, the Wing halls and the fairs are known from the start');
  const jump = (to) => { ann.say({ t: 'cmd', name: 'jump', args: [to] }); run(lobby, 0.5); };
  const far = gal.homes[(team + 2) % 4], next = gal.near[home].find((i) => !start.includes(i));
  jump(far); assert.equal(ann.sys, home); assert.match(ann.last('no').why, /No lane leads there/, 'not anywhere, also while exploring');
  const had = points(); jump(next);
  assert.equal(ann.sys, next); assert.equal(points(), had - 4, '4 exploration points');
  assert.deepEqual(ann.last('found'), { t: 'found', sys: next });
  assert.ok(gx.knows(ann.token, next) && !gx.knows(mate, next), 'hers, not her teammate\'s');
  const n = ann.got.filter((m) => m.t === 'found').length;
  jump(home); jump(next); assert.equal(points(), had - 4, 'known: for nothing'); assert.equal(ann.got.filter((m) => m.t === 'found').length, n, 'found once only');
  assert.ok(ann.last('start').found.includes(next), 'a start says what you know');
  // a phone can not say that it knows a system
  const on = gal.near[next].find((i) => !gx.knows(ann.token, i)); lobby.matches.find((m) => m.sys === next).g.P(ann.pid).pts.ep = 3;
  ann.say({ t: 'cmd', name: 'jump', args: [on, { lit: true }] }); run(lobby, 0.5);
  assert.equal(ann.sys, next); assert.match(ann.last('no').why, /takes 4 exploration points, you have 3/);
  const copy = seal.unseal(JSON.parse(JSON.stringify({ d: seal.seal(gx.copy(lobby.matches)) })).d), fresh = createLobby({ seed: () => 5, ...seal });
  fresh.galaxy.take(copy);
  assert.deepEqual(fresh.galaxy.foundOf(ann.token), [...start, next], 'a new server takes what she knows from a copy');
  gx.rekey(ann.token, 'd'.repeat(32)); assert.ok(gx.knows('d'.repeat(32), next), 'a new key keeps it');
  fresh.galaxy.take({ ...copy, people: [['e'.repeat(32), { team, sys: home, carry: null, known: [next, next, -1, 1e9, 'x'] }]] });
  assert.deepEqual(fresh.galaxy.people.get('e'.repeat(32)).known, [next], 'only systems there are');
});

test('the walls: shut inward out of exploring, opened for the team by a veil anchor, for who fought it by a beaten Warden, kept in the copies', async () => {
  const { gateOf, crossing } = await import('../../games/lms/walls.js');
  const seal = createSeal('k');
  const lobby = createLobby({ seed: () => 5, explore: false, ...seal });
  const ann = phone(lobby, { name: 'Ann' });
  run(lobby, 0.5);
  const m0 = lobby.matches[0], team = m0.g.P(ann.pid).team, home = gal.homes[team];
  assert.deepEqual(ann.last('start').opened, [], 'no wall open at the start');
  // along the rim to a veil gate
  const seen = new Map([[home, -1]]), q = [home];
  while (q.length) { const a = q.shift(); for (const b of gal.near[a]) if (!seen.has(b) && gal.systems[b].zone === 'rim') { seen.set(b, a); q.push(b); } }
  const gate = [...seen.keys()].find((id) => gateOf(gal, id) === 'veil');
  assert.ok(gate !== undefined, 'a home reaches a veil gate on the rim');
  const way = []; for (let x = gate; x !== home; x = seen.get(x)) way.unshift(x);
  const here = () => lobby.matches.find((m) => m.sys === lobby.galaxy.people.get(ann.token).sys && !m.done);
  for (const to of way) {
    Object.assign(here().g.P(ann.pid), { energy: 1e6 }).pts.ep = 24;
    ann.say({ t: 'cmd', name: 'jump', args: [to] });
    run(lobby, 0.5);
  }
  assert.equal(lobby.galaxy.people.get(ann.token).sys, gate, 'on the rim: no wall in the way');
  const outer = gal.near[gate].find((j) => gal.systems[j].zone === 'outer');
  assert.deepEqual(crossing(gal, gate, outer), ['veil']);
  assert.deepEqual(crossing(gal, outer, gate), [], 'out is always free');
  here().g.P(ann.pid).energy = 1e6;
  ann.say({ t: 'cmd', name: 'jump', args: [outer] });
  run(lobby, 0.5);
  assert.match(ann.last('no').why, /ion veil is shut for your team/);
  assert.equal(lobby.galaxy.people.get(ann.token).sys, gate, 'and she stays');
  // a veil anchor, built, opens it for the team
  const g = here().g, p = g.P(ann.pid);
  Object.assign(p, { ore: 1e4, ice: 1e4, gas: 1e4, energy: 1e4 });
  let r = null;
  for (let k = 0; k < 40 && !r?.ok; k++) { const a = k * 0.7; r = g.build(ann.pid, 'anchor', p.x + Math.cos(a) * (500 + k * 40), p.y + Math.sin(a) * (500 + k * 40)); }
  assert.ok(r?.ok, 'a veil anchor can be built in a gate system');
  assert.match(g.build(ann.pid, 'anchor', p.x - 700, p.y).why, /has a veil anchor here/, 'one per team and system');
  g.structs.find((s) => s.kind === 'anchor').built = true;
  run(lobby, 0.3);
  const news = ann.last('opened');
  assert.deepEqual([news.team, news.wall, news.by], [team, 'veil', 'Ann']);
  const other = 'c'.repeat(32), mate = 'd'.repeat(32); lobby.galaxy.people.set(other, { team: (team + 1) % 4, sys: gal.homes[(team + 1) % 4], carry: null }); lobby.galaxy.people.set(mate, { team, sys: home, carry: null });
  assert.deepEqual(lobby.galaxy.openOf(ann.token), ['veil']); assert.deepEqual(lobby.galaxy.openOf(mate), ['veil'], 'for the whole team');
  assert.deepEqual(lobby.galaxy.shut(other, gate, outer), ['border', 'veil'], 'still shut for the other teams (and it is not their island)');
  // the islands (Phex picked "B: Four islands, a battle ring"): another team's island is closed for good
  const theirs = gal.homes[(team + 1) % 4];
  assert.deepEqual(lobby.galaxy.shut(ann.token, gate, theirs).slice(0, 1), ['border']);
  here().g.P(ann.pid).energy = 1e6;
  ann.say({ t: 'cmd', name: 'jump', args: [theirs] });
  run(lobby, 0.5);
  assert.match(ann.last('no').why, /another team's island/);
  assert.equal(lobby.galaxy.people.get(ann.token).sys, gate, 'and she stays');
  Object.assign(here().g.P(ann.pid), { energy: 1e6 }).pts.ep = 24;
  ann.say({ t: 'cmd', name: 'jump', args: [outer] });
  run(lobby, 0.5);
  assert.equal(lobby.galaxy.people.get(ann.token).sys, outer, 'through the veil now');
  // a beaten Warden opens the Warden line for who fought it, and for nobody else (Phex: "a player also must not be able to pass without having defeated one")
  here().g.wardenWins.push({ T: here().g.T, who: [ann.pid] });
  run(lobby, 0.3);
  assert.deepEqual(ann.last('opened'), { t: 'opened', wall: 'warden', mine: true });
  assert.deepEqual(lobby.galaxy.openOf(ann.token), ['veil', 'warden']);
  assert.deepEqual(lobby.galaxy.openOf(mate), ['veil'], 'not for a teammate who was not there');
  assert.ok(ann.last('start').opened.includes('veil'), 'a start says what the team has opened');
  const copy = seal.unseal(JSON.parse(JSON.stringify({ d: seal.seal(lobby.galaxy.copy(lobby.matches)) })).d);
  const fresh = createLobby({ seed: () => 5, explore: false, ...seal });
  const old = createLobby({ seed: () => 5, explore: false, ...seal });
  assert.equal(old.galaxy.take({ ...copy, layout: 1 }), false, 'a copy of another layout (the spiral arms) is not taken');
  assert.equal(copy.layout, gal.layout, 'a copy says its layout');
  fresh.galaxy.take(copy);
  assert.deepEqual(fresh.galaxy.openOf(ann.token), ['veil', 'warden'], 'a new server takes the openings from a copy');
  // while exploring (Phex: "Walls off while exploring") only the Warden line stands
  const open = createLobby({ seed: () => 5 }), heart = gal.systems.findIndex((s) => s.heart); open.galaxy.people.set(mate, { team, sys: home, carry: null });
  assert.deepEqual(open.galaxy.shut(mate, home, heart), ['warden']); open.galaxy.beat(mate); assert.deepEqual(open.galaxy.shut(mate, home, heart), []);
  // a Wing hall place lies in the wilds: everyone gets there, not on from there
  const hall = gal.halls[team][0]; assert.deepEqual(crossing(gal, home, hall), []); assert.ok(crossing(gal, hall, gal.near[hall][0]).includes('warden'));
  assert.deepEqual(crossing(gal, home, gal.systems.findIndex((s) => s.heart)), ['veil', 'warden', 'rift']);
});

test('the core: a repaired ancient gate opens the rift for its team, a repaired beacon lights the core: no points to discover there', async () => {
  const { crossing } = await import('../../games/lms/walls.js');
  const { ruinsOf } = await import('../../games/lms/ancients.js');
  const lobby = createLobby({ seed: () => 5, explore: false });
  const ann = phone(lobby, { name: 'Ann' });
  run(lobby, 0.5);
  const m = lobby.matches[0], team = m.g.P(ann.pid).team;
  const landing = gal.systems.find((s) => s.landing), field = gal.near[landing.id].find((j) => gal.systems[j].zone === 'core' && !gal.systems[j].landing);
  const inner = gal.near[landing.id].find((j) => gal.systems[j].zone === 'inner');
  assert.deepEqual(crossing(gal, inner, landing.id), [], 'a landing is on the rift\'s outer bank: you reach it to repair its gate');
  assert.deepEqual(crossing(gal, landing.id, field), ['rift'], 'the rift stops the way on into the core');
  assert.deepEqual(ruinsOf(gal, landing.id), ['gateway', 'bastion']);
  // as if repaired (the repair itself is the rules', tested in test-lms-core.html)
  m.g.structs.push({ id: 9001, kind: 'gateway', team, owner: ann.pid, x: 0, y: 0, hp: 2000, built: true });
  run(lobby, 0.3);
  assert.deepEqual([ann.last('opened').wall, ann.last('opened').team, ann.last('opened').by], ['rift', team, 'Ann']);
  assert.deepEqual(lobby.galaxy.shut(ann.token, landing.id, field), [], 'the rift is open for the team');
  assert.equal(lobby.galaxy.isLit(ann.token), false);
  m.g.structs.push({ id: 9002, kind: 'beacon', team, owner: ann.pid, x: 500, y: 0, hp: 1200, built: true });
  run(lobby, 0.3);
  assert.deepEqual(ann.last('lit'), { t: 'lit', team, by: 'Ann' }); assert.ok(!lobby.galaxy.knows(ann.token, field), 'nobody is shown a system they were not in');
  lobby.galaxy.find(ann.token, landing.id); assert.deepEqual(lobby.galaxy.jumpOf(ann.token, field), { fresh: true, lit: true }, 'discovering it takes no points');
  const again = createLobby({ seed: () => 5, explore: false }); again.galaxy.take(lobby.galaxy.copy(lobby.matches)); assert.ok(again.galaxy.isLit(ann.token), 'kept in the copies');
});

test('the 🏗 page: your team\'s systems with something built, Mine by who built it, also asleep, under attack', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby), bob = phone(lobby, { name: 'Bob' });
  run(lobby, 1);
  const m = lobby.matches.find((x) => x.sys === ann.sys), p = m.g.P(ann.pid);
  p.ore = 900; p.ice = 300;
  ann.say({ t: 'cmd', name: 'build', args: ['solar', ...spotFor(m.g, p, 'solar')] });
  run(lobby, 120);
  const s = m.g.structs.find((x) => x.team === p.team);
  assert.ok(s?.built, 'built');
  assert.equal(lobby.galaxy.builders.get(`${m.sys}:${s.id}`), ann.token, 'the server knows who built it');
  ann.say({ t: 'built', sys: m.sys });
  let b = ann.last('built');
  const row = b.systems.find((x) => x.sys === m.sys);
  assert.ok(row && row.n >= 1 && row.mine === 1 && row.awake && row.people >= 1, JSON.stringify(row));
  assert.equal(b.shown.sys, m.sys);
  const mine = b.shown.structs.find((x) => x.id === s.id);
  assert.ok(mine.mine && mine.kind === 'solar' && mine.built && !mine.hurt && !mine.hit);
  s.hp -= 40;
  ann.say({ t: 'built', sys: m.sys });
  b = ann.last('built');
  assert.ok(b.shown.structs.find((x) => x.id === s.id).hit && b.systems[0].sys === m.sys && b.systems[0].hit === 1, 'losing health: under attack, first in the list');
  // another team's: never shown
  const other = { id: 9999, kind: 'turret', team: (p.team + 1) % 4, owner: 1, x: 0, y: 0, hp: 300, built: true };
  m.g.structs.push(other);
  ann.say({ t: 'built', sys: m.sys });
  assert.ok(!ann.last('built').shown.structs.some((x) => x.id === 9999), 'not another team\'s');
  m.g.structs.splice(m.g.structs.indexOf(other), 1);
  // asleep: from its record, still Mine
  const token = ann.token, sys = m.sys;
  ann.close(); bob.close();
  run(lobby, CHILL_DROP_S + EMPTY_S + 2);
  assert.ok(!lobby.matches.some((x) => x.sys === sys), 'asleep');
  const again = phone(lobby, { token });
  run(lobby, 1);
  again.say({ t: 'cmd', name: 'jump', args: [gal.near[sys][0]] });
  run(lobby, 1);
  if (lobby.matches.some((x) => x.sys === sys)) run(lobby, EMPTY_S + 2);
  again.say({ t: 'built', sys });
  b = again.last('built');
  const r2 = b.systems.find((x) => x.sys === sys);
  assert.ok(r2 && r2.mine === 1, `asleep, still yours: ${JSON.stringify(r2)}`);
  assert.ok(b.shown.structs.find((x) => x.id === s.id)?.mine);
  // the builders go with the galaxy's copies
  assert.ok(lobby.galaxy.copy(lobby.matches).builders.some(([k, t]) => k === `${sys}:${s.id}` && t === token));
});

test('👁 Watch: look into a system of your team without moving, its ticks follow, it stays awake, stop', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby);
  run(lobby, 1);
  const home = ann.sys, far = gal.near[home][0], team = lobby.matches[0].g.P(ann.pid).team;
  ann.say({ t: 'watch', sys: far });
  assert.match(ann.last('no')?.why ?? '', /Nothing of your team/, 'only where your team built');
  lobby.galaxy.records.set(far, { at: Date.now(), T: 100, nextId: 9000, structs: [{ id: 8101, kind: 'turret', team, owner: 0, x: 1200, y: 0, hp: 300, built: true }], haulers: [], banks: null, deposits: [] });
  ann.say({ t: 'watch', sys: far });
  const w = ann.last('watch');
  assert.ok(w && w.sys === far && w.state, 'the watched game as it is');
  const m = lobby.matches.find((x) => x.sys === far);
  assert.ok(m && m.watched === 1, 'the system woke, one watcher');
  assert.equal(ann.sys, home, 'you did not move');
  assert.ok(!m.seats.has(ann.token), 'no seat there');
  const before = ann.got.filter((x) => x.t === 'wtick').length;
  run(lobby, 2);
  assert.ok(ann.got.filter((x) => x.t === 'wtick').length > before, 'its ticks come as wtick');
  // a copy of the watched game follows it
  const g = createGame({ seed: w.seed, teamSize: w.size, setup: true, mode: w.mode, galaxy: { gal, here: w.sys, explore: w.explore } }), rep = createReplica(g, w.n);
  rep.load(w.n, w.state);
  for (const x of ann.got.filter((y) => y.t === 'wtick')) rep.take(x);
  while (rep.step());
  assert.equal(rep.n, m.n, 'played up to the server');
  assert.ok(!rep.wrong, 'and the same game');
  run(lobby, EMPTY_S + 3);
  assert.ok(lobby.matches.some((x) => x.sys === far), 'watched: it stays awake');
  ann.say({ t: 'cmd', name: 'build', args: ['solar', 0, 0] });   // commands go to your own system still
  ann.say({ t: 'unwatch' });
  run(lobby, EMPTY_S + 3);
  assert.ok(!lobby.matches.some((x) => x.sys === far), 'not watched: it sleeps again');
  assert.ok(lobby.matches.some((x) => x.sys === home), 'your own system went on');
});

// ---------- step 4b: battles in the battle zones (games/lms/war.js) ----------
test('battles: people fight in battle zones and the core, not on islands or in the wilds', () => {
  const world = (s) => { const g = createGame({ seed: s.seed, teamSize: CHILL_SIZE, mode: 'chill', galaxy: { gal, here: s.id } }); g.seat(0, 'Ann'); g.seat(CHILL_SIZE, 'Bob'); return g; };
  const by = (z) => gal.systems.find((s) => s.zone === z && !s.landing);
  for (const z of ['inner', 'core']) assert.equal(world(by(z)).hostile(0, CHILL_SIZE), true, `${z}: Ann and Bob fight`);
  for (const z of ['rim', 'outer', 'wild']) assert.equal(world(by(z)).hostile(0, CHILL_SIZE), false, `${z}: no fights between people`);
  assert.equal(world(by('inner')).hostile(0, 1), false, 'never your own team');
});

test('battles: ships lost to another team come home after 10 minutes in a battle zone, never in the core; they travel along', () => {
  const s = gal.systems.find((x) => x.zone === 'inner'), g = createGame({ seed: s.seed, teamSize: CHILL_SIZE, mode: 'chill', galaxy: { gal, here: s.id } });
  g.seat(0, 'Ann'); const p = g.P(0), r0 = p.reserve;
  g.war.lost(p, 7);
  for (let i = 0; i < 599 * 20; i++) g.step(0.05);
  assert.equal(p.reserve >= r0 && p.comeback.length, 1, 'still on their way');
  const T = g.T, carry = carryOf(p, T);
  assert.ok(carry.comeback[0][1] > 0 && carry.comeback[0][1] <= 1.1, 'a jump takes the time left along');
  const h = createGame({ seed: gal.systems[gal.homes[0]].seed, teamSize: CHILL_SIZE, mode: 'chill', galaxy: { gal, here: gal.homes[0] } });
  h.seat(0, 'Ann', carry); const q = h.P(0), q0 = q.reserve;
  for (let i = 0; i < 40; i++) h.step(0.05);
  assert.equal(q.reserve - q0 >= 7, true, 'home: the 7 ships are back in the reserve');
  const c = gal.systems.find((x) => x.zone === 'core' && !x.heart), k = createGame({ seed: c.seed, teamSize: CHILL_SIZE, mode: 'chill', galaxy: { gal, here: c.id } });
  k.seat(0, 'Ann'); k.war.lost(k.P(0), 7);
  assert.equal(k.P(0).comeback.length, 0, 'the core: gone for good');
});

test('battles: a prize system is taken by a team alone there for 3 minutes; every team\'s mining follows; kept in the copies', () => {
  const seal = createSeal('k');
  const lobby = createLobby({ seed: () => 5, ...seal });
  const ann = phone(lobby, { name: 'Ann' }), bob = phone(lobby, { name: 'Bob' });
  run(lobby, 1);
  const team = ann.g.P(ann.pid).team, prize = gal.systems.find((x) => x.prize && x.front === team);
  may(lobby, ann, prize.id); ann.say({ t: 'cmd', name: 'jump', args: [prize.id] });
  run(lobby, 1);
  assert.equal(ann.sys, prize.id);
  const m = lobby.matches.find((x) => x.sys === prize.id);
  assert.equal(m.g.war.prize.holder, -1, 'nobody holds it yet');
  run(lobby, 170);
  assert.equal(lobby.galaxy.prizeOf(prize.id), -1, 'not before 3 minutes');
  run(lobby, 15);
  assert.equal(lobby.galaxy.prizeOf(prize.id), team, 'Ann\'s team holds it');
  assert.deepEqual(ann.last('prize'), { t: 'prize', sys: prize.id, team });
  assert.deepEqual(bob.last('prize'), { t: 'prize', sys: prize.id, team }, 'everyone in the galaxy hears it');
  for (const x of lobby.matches) assert.ok(Math.abs(x.g.mineBoost[team] - 1.1) < 1e-9, 'every awake system: +10% mining for that team');
  ann.catchUp(); assert.ok(Math.abs(ann.g.mineBoost[team] - 1.1) < 1e-9, 'a logged command: the phones too');
  assert.deepEqual(ann.last('war').prizes, [[prize.id, team]], 'the war message: who holds what');
  lobby.galaxy.warTick(3600);
  assert.equal(lobby.galaxy.warOf().war[team], 1, 'a prize held an hour: 1 war point');
  // contested: the clock stops while another team is there
  const fresh = createLobby({ seed: () => 5, ...seal }), c = lobby.galaxy.copy(lobby.matches);
  assert.ok(fresh.galaxy.take(c));
  assert.equal(fresh.galaxy.prizeOf(prize.id), team, 'the copy keeps the prize');
  assert.equal(fresh.galaxy.warOf().war[team], 1, '…and the war score');
});

test('battles: a mothership beaten by another team goes home whole and scores 5 for the winners', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby, { name: 'Ann' }), bob = phone(lobby, { name: 'Bob' });
  run(lobby, 1);
  const zone = gal.systems.find((x) => x.zone === 'inner' && !x.prize && !x.landing);
  for (const p of [ann, bob]) { may(lobby, p, zone.id); p.say({ t: 'cmd', name: 'jump', args: [zone.id] }); }
  run(lobby, 1);
  const m = lobby.matches.find((x) => x.sys === zone.id), a = m.g.P(ann.pid), b = m.g.P(bob.pid);
  assert.equal(m.people(), 2);
  b.hull = 1; b.reserve = 0; b.x = a.x + 600; b.y = a.y; for (const f of b.fleets) Object.assign(f, { ships: 0, x: b.x, y: b.y });   // close by, one shot left, nothing to defend it
  ann.say({ t: 'cmd', name: 'send', args: [a.fleets.map((f) => f.id), { kind: 'ms', id: b.id }] });
  for (let i = 0; i < 600 && bob.sys === zone.id; i++) run(lobby, 0.1);
  const bt = b.team;
  assert.equal(bob.sys, gal.homes[bt], 'Bob is back home');
  assert.match(bob.last('home').why, /beaten/);
  const home = lobby.matches.find((x) => x.sys === bob.sys);
  assert.equal(home.g.P(bob.pid).defeated, false, 'whole again');
  assert.equal(lobby.galaxy.warOf().war[a.team], 5, 'Ann\'s team: 5 war points');
});

test('a woken system gives each person back the seat that built their structures (the 🏗 page\'s Mine, Take down)', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby);
  run(lobby, 1);
  const m = lobby.matches[0], team = m.g.P(ann.pid).team, sys = ann.sys;
  const bobToken = 'b'.repeat(32);
  lobby.galaxy.people.set(bobToken, { team, sys, carry: null });
  const bob = phone(lobby, { name: 'Bob', token: bobToken });
  run(lobby, 1);
  assert.equal(m.g.P(bob.pid).team, team, 'same team');
  const a = ann.pid, b = bob.pid;
  assert.ok(a < b, 'Ann has the first seat');
  for (const [ph, kind] of [[ann, 'solar'], [bob, 'turret']]) { const p = m.g.P(ph.pid); p.ore = 900; p.ice = 300; ph.say({ t: 'cmd', name: 'build', args: [kind, ...spotFor(m.g, p, kind)] }); run(lobby, 1); }
  run(lobby, 120);
  const ownerOf = (g, kind) => g.structs.find((x) => x.kind === kind && x.team === team)?.owner;
  assert.equal(ownerOf(m.g, 'turret'), b);
  ann.close(); bob.close();
  run(lobby, CHILL_DROP_S + EMPTY_S + 2);
  assert.ok(!lobby.matches.some((x) => x.sys === sys), 'asleep');
  // Bob comes back first: his own seat, not Ann's (the first free one)
  const bob2 = phone(lobby, { name: 'Bob', token: bobToken });
  run(lobby, 1);
  const w = lobby.matches.find((x) => x.sys === sys);
  assert.equal(bob2.pid, ownerOf(w.g, 'turret'), 'Bob\'s turret is his again');
  const ann2 = phone(lobby, { token: ann.token });
  run(lobby, 1);
  assert.equal(ann2.pid, ownerOf(w.g, 'solar'), 'Ann\'s solar array is hers again');
  const t = w.g.structs.find((x) => x.kind === 'turret');
  bob2.say({ t: 'cmd', name: 'takeDown', args: [t.id] });
  run(lobby, 0.3);
  assert.ok(!w.g.structs.includes(t), 'so he may take it down');
});

test('the start, repairing your ship: the server counts the steps, they are kept while you are away, the jump takes them along', () => {
  const lobby = createLobby({ seed: () => 5 });
  const ann = phone(lobby); run(lobby, 1);
  const at = () => lobby.matches.find((m) => m.sys === ann.sys).g, me = () => at().P(ann.pid), cmd = (name, ...args) => { ann.say({ t: 'cmd', name, args }); run(lobby, 0.5); };
  assert.equal(me().fix, null, 'nobody is a wreck by themselves');
  cmd('wreck'); assert.equal(me().fix, 0); cmd('mend'); assert.equal(me().fix, 1);
  cmd('mend'); assert.equal(me().fix, 1, 'the hangar costs ore');
  me().ore = 95; cmd('mend'); assert.equal(me().fix, 2);
  cmd('jump', gal.near[ann.sys][0]); assert.equal(at().P(ann.pid).fix, 2, 'a wreck does not jump');
  const [x, y] = spotFor(at(), me(), 'solar'); ann.say({ t: 'cmd', name: 'build', args: ['solar', x, y] }); run(lobby, 0.3);
  assert.ok(at().structs.some((s) => s.starter), 'the first array: 30 ore, no ice');
  // gone while the convoy flies: the ore of the array is kept, the array does not stay in the shared system
  const token = ann.token, home = ann.sys; ann.close(); run(lobby, CHILL_DROP_S + EMPTY_S + 2);
  const kept = lobby.galaxy.people.get(token).carry; assert.ok(kept.fix === 2 ? kept.ore >= 30 : kept.fix === 3, 'the step is kept, and what the array cost');
  assert.equal((lobby.galaxy.record(home)?.structs ?? []).filter((s) => s.owner === ann.pid && !kept).length, 0);
  const again = phone(lobby, { token }); run(lobby, 1);
  const g = lobby.matches[0].g, p = g.P(again.pid); assert.equal(p.fix, kept.fix, 'back at the same step');
  assert.ok(!g.structs.some((s) => s.starter), 'no array left over');
  p.fix = 5; const to = gal.near[again.sys][0], xp = p.xp; p.energy = 0;
  again.say({ t: 'cmd', name: 'jump', args: [to] }); run(lobby, 1);
  assert.equal(again.sys, to, 'the first jump costs nothing');
  const q = lobby.matches.find((m) => m.sys === to).g.P(again.pid);
  assert.equal(q.fix, 6); assert.ok(xp < 60 && q.xp >= 60, 'ship level 2');
  again.catchUp(); same(again.g, lobby.matches.find((m) => m.sys === to).g);
});

test('points come back while you are away, and no phone gives itself coins', () => {
  let t = 1e12;
  const gx = createGalaxy({ seed: 1, now: () => t }), token = 'a'.repeat(32), g = createGame({ seed: 3, teamSize: CHILL_SIZE, mode: 'chill' });
  g.seat(0, 'Ann'); g.grant(0, 'coins', 40); gx.person(token, 0);
  gx.out(token, g.P(0), g.T, g);
  t += 3 * 3600 * 1000;
  const c = gx.carryIn(token);
  assert.equal(c.pts.mp, 27); assert.equal(c.pts.ep, 27); assert.equal(c.pts.coins, 40);
  assert.equal(gx.carryIn(token).pts.mp, 27, 'not twice for the same hours');
  const other = createGalaxy({ seed: 1, now: () => t });
  assert.ok(other.take(JSON.parse(JSON.stringify(gx.copy([])))));
  t += 3600 * 1000;
  assert.equal(other.carryIn(token).pts.mp, 28, 'a server that began from a copy knows since when');
});

test('online: badges for others to see reach every phone; coins only from the server', () => {
  const lobby = createLobby({ galaxy: 1 }), a = phone(lobby), b = phone(lobby, { name: 'Bob' });
  run(lobby, 1); const m = lobby.matches.find((x) => x.sys === a.sys), me = m.g.P(a.pid);
  a.say({ t: 'cmd', name: 'grant', args: ['coins', 500] }); run(lobby, 0.5); assert.equal(me.pts.coins, 0);
  assert.ok(m.g.grant(a.pid, 'coins', 25).ok); run(lobby, 0.5); a.catchUp(); assert.equal(a.g.P(a.pid).pts.coins, 25);
  m.g.earn(a.pid, 'found'); a.say({ t: 'cmd', name: 'showBadges', args: [['pathfinder']] }); run(lobby, 3); a.catchUp(); b.catchUp();
  assert.deepEqual(me.show, ['pathfinder']); assert.ok(!a.rep.wrong); if (b.sys === a.sys) assert.deepEqual(b.g.P(a.pid).show, ['pathfinder']);
});
