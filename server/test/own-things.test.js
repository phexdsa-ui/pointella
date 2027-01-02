// What people built, across the galaxy (docs/lms/own-things.md): it wears down in sleeping systems too, counts on your
// own limits everywhere, is mended all at once, goes to who saves it, and the mail tells of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STRUCT, kOf, mendCost } from '../../games/lms/build.js';
import { createGalaxy } from '../lms/galaxy.js';
import { openDisk } from '../lms/disk.js';
import { createLobby, EMPTY_S, CHILL_DROP_S } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const DAY = 86400000;
const run = (lobby, s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
function phone(lobby, name, token = null, team) {
  const p = { got: [], token, pid: -1, sys: null };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; if (m.t === 'start') { p.pid = m.pid; p.sys = m.sys; } });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close(); p.last = (t) => p.got.findLast((m) => m.t === t);
  p.say({ t: 'hello', v: VERSION, token }); p.say({ t: 'galaxy', name, team });
  return p;
}
const struct = (id, kind, team, owner, f, more = {}) => ({ id, kind, team, owner, x: 500 + id % 100 * 10, y: 500, hp: STRUCT[kind].hp * f, built: true, since: 0, ...more });

test('a sleeping system wears down in real time; one from before this starts now', () => {
  let t = 1e12; const gx = createGalaxy({ seed: 1, explore: false, now: () => t });
  const tok = 'a'.repeat(32), sys = gx.gal.homes[0]; gx.person(tok, 0);
  gx.records.set(sys, { at: 1, T: 5, structs: [struct(1, 'solar', 0, 0, 1), struct(2, 'station', 0, 0, 1)], haulers: [{ id: 9, kind: 'drone', from: 1, team: 0 }], deposits: [] });
  gx.builder(sys, 1, tok);
  const f = (i) => { const s = gx.record(sys).structs.find((x) => x.id === i); return s ? s.hp / STRUCT[s.kind].hp : 0; };
  assert.equal(f(1), 1, 'an old record: not gone at once');
  t += DAY; assert.ok(Math.abs(f(1) - 0.5) < 0.01 && Math.abs(f(2) - 6 / 7) < 0.01);
  t += DAY / 10; gx.record(sys); const w = gx.warnings([]); assert.deepEqual(w.map((x) => [x.token, x.what]), [[tok, 'half']]); assert.equal(gx.warnings([]).length, 0, 'said once');
  const other = createGalaxy({ seed: 1, explore: false, now: () => t }); other.take(JSON.parse(JSON.stringify(gx.copy([])))); other.person(tok, 0);
  assert.equal(other.warnings([]).length, 0, 'a restarted server does not say it again');
  t += DAY * 0.7; gx.record(sys); assert.equal(gx.warnings([])[0].what, 'soon');
  t += DAY; assert.equal(f(1), 0); assert.ok(f(2) > 0); assert.equal(gx.record(sys).haulers.length, 0, 'its drone goes too');
  assert.deepEqual(gx.fellApart().map((x) => [x.token, x.kind]), [[tok, 'solar']]); assert.ok(!gx.builders.has(`${sys}:1`));
});

test('your own limits count over the galaxy, Repair all mends everywhere, saving a teammate\'s makes it yours, mails tell', async () => {
  const lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), news: [] });
  const gx = lobby.galaxy, ann = phone(lobby, 'Ann'); run(lobby, 1);
  const m = lobby.matches.find((x) => x.sys === ann.sys), team = m.g.P(ann.pid).team;
  const bob = phone(lobby, 'Bob', null, team); run(lobby, 1); m.g.pirateAt = 1e12;
  assert.ok(bob.sys === ann.sys && m.g.P(bob.pid).team === team, 'Bob is in, on her team');
  const far = gx.gal.near[ann.sys][0];
  gx.records.set(far, { at: Date.now(), wore: Date.now(), T: 5, structs: [struct(501, 'turret', team, 0, 0.4), struct(502, 'solar', team, 0, 0.99)], haulers: [], deposits: [] });
  gx.builder(far, 501, ann.token); gx.builder(far, 502, ann.token);
  run(lobby, 6);
  assert.equal(m.g.P(ann.pid).far, 2, 'two in another system'); assert.equal(m.g.bld.own(ann.pid).cmdUsed, 2);
  // Repair all: here and there, paid once
  const here = struct(601, 'turret', team, ann.pid, 0.5); m.g.structs.push(here); gx.builder(m.sys, 601, ann.token);
  const p = m.g.P(ann.pid); Object.assign(p, { ore: 500, ice: 500 });
  ann.say({ t: 'built' }); assert.equal(ann.last('built').worn, 2);
  const want = mendCost(here).ore + mendCost(gx.records.get(far).structs[0]).ore, ore = p.ore;
  ann.say({ t: 'mend' });
  assert.deepEqual([ann.last('mended').n, ann.last('mended').left], [2, 0]); assert.equal(ore - p.ore, want);
  assert.ok(here.rep > 0); assert.equal(gx.records.get(far).structs[0].hp, STRUCT.turret.hp);
  run(lobby, 21); assert.ok(here.hp > kOf(here).hp - 1);
  // no bank, nothing mended
  here.hp = 20; Object.assign(p, { ore: 0, ice: 0 }); ann.say({ t: 'mend' });
  assert.deepEqual([ann.last('mended').n, ann.last('mended').left], [0, 1]); assert.ok(!(here.rep > 0));
  // Ann goes; Bob saves her turret
  ann.close(); Object.assign(m.g.P(bob.pid), { ore: 500, ice: 500 });
  bob.say({ t: 'cmd', name: 'repair', args: [601] }); run(lobby, 1);
  assert.equal(here.owner, bob.pid); assert.equal(gx.builders.get(`${m.sys}:601`), bob.token, 'Mine for Bob from now on');
  // phones may not use the server's own commands
  const bank = m.g.P(bob.pid).ore; for (const [name, args] of [['setFar', [0]], ['payMend', [{ ore: 1 }]], ['mendFree', [601]]]) bob.say({ t: 'cmd', name, args });
  assert.equal(m.g.P(bob.pid).ore, bank); assert.equal(bob.got.filter((x) => x.t === 'no' && x.why === 'not a command').length, 3);
  // what the far one comes to, in Ann's mail
  gx.records.set(far, { ...gx.records.get(far), structs: [struct(501, 'turret', team, 0, 0.1), struct(502, 'solar', team, 0, 0.45)] });
  run(lobby, 62); gx.records.get(far).wore = Date.now() - 2 * DAY; run(lobby, 62);
  const back = phone(lobby, 'Ann', ann.token); run(lobby, 1); back.say({ t: 'mail' });
  const text = JSON.stringify(back.last('mail').list);
  for (const line of ['saved your turret', 'fell apart: nobody repaired it']) assert.ok(text.includes(line), `${line}: ${text}`);
  // the card: what is still to save, and one of it repaired from the mail
  const card = () => back.last('mail').list.find((x) => x.kind === 'worn')?.things; gx.records.set(far, { ...gx.records.get(far), structs: [struct(503, 'turret', team, 0, 0.3), struct(504, 'solar', team, 0, 0.45)], at: Date.now(), wore: Date.now() }); for (const id of [503, 504]) gx.builder(far, id, ann.token); run(lobby, 62); back.say({ t: 'mail' });
  assert.deepEqual(card().map((x) => [x.id, x.kind, x.sys, x.worn]).sort(), [[503, 'turret', far, 'half'], [504, 'solar', far, 'half']]);
  Object.assign(m.g.P(back.pid), { ore: 500, ice: 500 }); back.say({ t: 'mend', sys: far, id: 503 }); assert.equal(back.last('mended').n, 1); assert.deepEqual(card().map((x) => x.id), [504]);
  back.say({ t: 'mend' }); assert.equal(card(), undefined, 'all whole: the mail is gone');
  bob.close(); back.close(); run(lobby, CHILL_DROP_S + EMPTY_S + 2);
});
