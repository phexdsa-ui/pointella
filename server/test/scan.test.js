// Scanning a planet or a moon (games/lms/scan.js, docs/lms/planets.md): what it costs, what it finds, once for each person, kept by the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { createLobby } from '../lms/match.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { VERSION, cleanArgs, sum } from '../../games/lms/sync.js';
import { JUNK } from '../../games/lms/treasure.js';
import { JUNK_KEYS, SCAN, canScan, cleanScans } from '../../games/lms/scan.js';
import { XP } from '../../games/lms/levels.js';

const gal = buildGalaxy(1);
const world = (seed, sys = gal.homes[0]) => { const g = createGame({ seed, teamSize: 10, mode: 'chill', galaxy: { gal, here: sys } }); g.seat(0, 'Ann'); return g; };
const bodies = (g) => g.sys.bodies.map((o, k) => k).filter((k) => canScan(g.sys.bodies[k]));

test('a scan: 2 exploration points, once for each planet, always a find, points for your level', () => {
  const g = world(7), p = g.P(0), [a, b] = bodies(g), xp = p.xp;
  assert.ok(cleanArgs(g, 'scan', [a])); assert.equal(cleanArgs(g, 'scan', ['x']), null);
  const ep = p.pts.ep, r = g.scan(0, a);
  assert.ok(r.ok); assert.equal(p.pts.ep, r.find.kind === 'chart' ? ep - 2 + 4 : ep - 2); assert.deepEqual(p.scanned, [a]); assert.equal(p.xp, xp + XP.scanned);
  const e = g.events.find((q) => q.type === 'scanned'); assert.deepEqual([e.pid, e.k, e.find], [0, a, r.find]);
  assert.match(g.scan(0, a).why, /already/); assert.match(g.scan(0, g.sys.bodies.findIndex((o) => !canScan(o))).why, /only a planet/);
  p.pts.ep = 1; assert.match(g.scan(0, b).why, /takes 2 exploration points, you have 1/); assert.deepEqual(p.scanned, [a]);
  const h = world(7); h.load(JSON.parse(JSON.stringify(g.save()))); assert.deepEqual(h.P(0).scanned, [a]); assert.equal(sum(h), sum(g));
  assert.equal(createGame({ seed: 3, teamSize: 4 }).scan, undefined, 'only in Chill');
});

test('the finds: each kind comes about as often as it says, and lands where it belongs', () => {
  assert.ok(Math.abs(SCAN.finds.reduce((n, f) => n + f[0], 0) - 1) < 1e-9);
  assert.deepEqual(JUNK_KEYS, Object.values(JUNK).map((j) => j.key));
  const g = world(11), p = g.P(0), list = bodies(g), got = {}; let n = 0;
  for (let i = 0; i < 2000; i++) {
    p.scanned = []; p.pts.ep = 24; const k = list[i % list.length], was = { ...p, pts: { ...p.pts } }, { find } = g.scan(0, k);
    const kind = ['ore', 'ice', 'gas', 'energy'].includes(find.kind) ? 'own' : find.kind; got[kind] = (got[kind] ?? 0) + 1; n++;
    if (kind === 'own' || kind === 'crystal') assert.equal(p[find.kind], was[find.kind] + find.n);
    if (kind === 'treasure') { assert.equal(p.treasures, was.treasures + 1); assert.equal(Object.values(p.found).reduce((x, y) => x + y, 0), p.treasures); }
    if (kind === 'chart') assert.equal(p.pts.ep, 26);
  }
  for (const [share, kind] of SCAN.finds) assert.ok(Math.abs(got[kind] / n - share) < 0.04, `${kind} ${got[kind] / n}`);
});

test('online: the server keeps what you scanned here, for you alone, over a jump and in the copies; junk goes to your looks', () => {
  const lobby = createLobby({ seed: () => 5 }), run = (s) => { for (let i = 0; i < s * 10; i++) lobby.step(0.1); };
  const ann = { got: [] }; const c = lobby.connect((t) => { const m = JSON.parse(t); ann.got.push(m); if (m.t === 'welcome') ann.token = m.token; }); const say = (m) => c.message(JSON.stringify(m));
  say({ t: 'hello', v: VERSION, token: null }); say({ t: 'galaxy', name: 'Ann' }); run(0.5);
  const gx = lobby.galaxy, at = () => lobby.matches.find((m) => m.seats.has(ann.token)), me = () => at().g.P(at().seats.get(ann.token).pid), home = at().sys, [a, b] = bodies(at().g);
  say({ t: 'cmd', name: 'scan', args: [a] }); run(0.3);
  assert.deepEqual(gx.scansOf(ann.token, home), [a]); assert.deepEqual(gx.scansOf('f'.repeat(32), home), []);
  say({ t: 'cmd', name: 'scan', args: [a] }); assert.match(ann.got.findLast((m) => m.t === 'no').why, /already/);
  say({ t: 'cmd', name: 'jump', args: [gal.near[home].find((i) => gx.jumpOf(ann.token, i))] }); run(0.5);
  assert.notEqual(at().sys, home); assert.deepEqual(me().scanned, [], 'another system: nothing scanned yet');
  say({ t: 'cmd', name: 'jump', args: [home] }); run(0.5); assert.deepEqual(me().scanned, [a], 'home again: it is known what you scanned');
  // junk: until one comes
  let junk = 0; for (let i = 0; i < 200 && !junk; i++) { me().scanned = []; me().pts.ep = 24; say({ t: 'cmd', name: 'scan', args: [b] }); run(0.1); junk = Object.values(gx.looksOf(ann.token).junk).reduce((x, y) => x + y, 0); }
  assert.equal(junk, 1); assert.deepEqual(ann.got.findLast((m) => m.t === 'looks').looks.junk, gx.looksOf(ann.token).junk);
  const next = createLobby({ seed: () => 6 }); next.galaxy.take(JSON.parse(JSON.stringify(gx.copy(lobby.matches)))); assert.ok(next.galaxy.scansOf(ann.token, home).includes(a), 'the next server knows');
  assert.deepEqual(cleanScans([3, 3, -1, 'x', 2.5, 4]), [3, 4]);
});
