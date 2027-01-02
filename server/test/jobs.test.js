// Missions for points (games/lms/jobs.js, docs/lms/missions.md): what is offered, how strong it is, calling it, paying in, helping, the reward, a legend's wounds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BACK } from '../../games/lms/points.js';
import { DAY, cleanMissions, freshMissions, paysFor, visit } from '../../games/lms/missions.js';
import { MOST_HERE, TIERS, cleanJobs, jobsIn, legendOf, offersOf, strengthOf, weekOf } from '../../games/lms/jobs.js';
import { RARITY, LOOT, rollLoot } from '../../games/lms/treasure.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { createGame } from '../../games/lms/rules.js';
import { VERSION, cleanArgs, sum } from '../../games/lms/sync.js';
import { createLobby } from '../lms/match.js';

const H = 3600000, D0 = 20000 * DAY, gal = buildGalaxy(1);
const world = (seed = 7, sys = gal.homes[0]) => createGame({ seed, teamSize: 10, mode: 'chill', galaxy: { gal, here: sys } });
const crowd = (g, n) => { const ps = g.players.filter((p) => p.team === g.P(0).team).slice(0, n); ps.forEach((p, i) => g.seat(p.id, `P${i}`)); return ps; };
// all five fleets of each go for it once: beaten or not
function fight(g, ps, m) {
  for (const p of ps) { p.x = m.x + Math.cos(p.id) * 900; p.y = m.y + Math.sin(p.id) * 900; for (const f of p.fleets) { f.x = p.x; f.y = p.y; } assert.ok(g.send(p.id, p.fleets.map((f) => f.id), { kind: 'monster', id: m.id }).ok); }
  for (let t = 0; t < 200 && m.alive; t += 0.05) { g.step(0.05); if (t > 20 && !ps.some((p) => p.fleets.some((f) => f.state === 'monster' || f.order?.kind === 'monster'))) break; }
  return !m.alive;
}

test('a day offers an elite, a simple one and two hard ones for 24 hours, a week one legend for seven days', () => {
  const m = freshMissions(), t = D0 + 20 * H; visit(m, 'ann', t, 3);
  assert.deepEqual(m.jobs.map((j) => j.tier), ['elite', 'simple', 'hard', 'hard', 'legend']); assert.equal(new Set(m.jobs.map((j) => j.kind)).size, 5, 'five different monsters');
  assert.ok(m.jobs.slice(0, 4).every((j) => j.until === t + DAY)); assert.equal(m.jobs[4].until, t + 7 * DAY);
  visit(m, 'ann', D0 + 25 * H, 3); assert.equal(m.jobs.length, 9, 'the next day beside it'); assert.equal(new Set(m.jobs.map((j) => j.id)).size, 9);
  visit(m, 'ann', t + DAY + 1, 3); assert.equal(m.jobs.length, 5); assert.equal(weekOf(4), 1, '1970-01-05 was a Monday'); assert.equal(weekOf(3), 0);
  assert.notDeepEqual(offersOf('ann', 5, 1).map((j) => j.id), offersOf('ben', 5, 1).map((j) => j.id)); assert.equal(legendOf('ann', 9).kind, legendOf('ben', 9).kind, 'the same legend for everybody');
  assert.ok(offersOf('ann', 5, 15)[1].lv > offersOf('ann', 5, 1)[1].lv, 'stronger with your ship');
  assert.deepEqual(cleanMissions(JSON.parse(JSON.stringify(m))), m); assert.deepEqual(cleanJobs([{ id: 'x', tier: 'god', kind: 'wyrm', lv: 1, until: 5 }, { id: '<b>', tier: 'hard', kind: 'wyrm', lv: 1, until: 5 }, null]), []);
  assert.equal(Object.values(TIERS).slice(0, 3).reduce((n, q) => n + q.cost, 0), BACK.start, 'a day of points pays for one of each');
});

test('the level alone says how strong: a new player beats a simple one, an elite wants three', () => {
  for (const kind of ['kraken', 'maw', 'watcher']) {
    const lv = offersOf('ann', 5, 1);
    for (const [tier, n, wins] of [['simple', 1, true], ['hard', 2, true], ['elite', 1, false], ['elite', 3, true], ['legend', 2, false]]) {
      const g = world(), ps = crowd(g, n), level = tier === 'legend' ? 30 : lv.find((j) => j.tier === tier).lv, r = g.job(ps[0].id, { id: 'a1', tier, kind, lv: level }); assert.ok(r.ok);
      const m = g.M(r.mid), hp = m.hp; assert.equal(fight(g, ps, m), wins, `${tier} ${kind} level ${level} against ${n}`); if (n === 1 && tier === 'simple') assert.equal(hp, g.monHp(kind, m));
    }
  }
  assert.ok(strengthOf({ lv: 20, kind: 'wyrm', tier: 'elite' }).hp > strengthOf({ lv: 10, kind: 'wyrm', tier: 'hard' }).hp);
});

test('called near you, never at a fair or the Aerie, six at most; gone for good when beaten; no phone can call one', () => {
  const g = world(), [p] = crowd(g, 1), call = (id, more = {}) => g.job(p.id, { id, tier: 'simple', kind: 'wyrm', lv: 4, ...more });
  const r = call('a1'); assert.ok(r.ok); assert.ok(Math.hypot(r.x - p.x, r.y - p.y) < 4800); assert.match(call('a1').why, /already/);
  const h = world(); h.load(JSON.parse(JSON.stringify(g.save()))); assert.equal(sum(h), sum(g)); assert.deepEqual(jobsIn(h)[0].job, jobsIn(g)[0].job);
  const before = { ...p.found }, m = g.M(r.mid); assert.ok(fight(g, [p], m)); assert.equal(p.found.wyrm, (before.wyrm ?? 0) + 1, 'its own treasure, as always');
  assert.ok(g.events.some((e) => e.type === 'monsterDown' && e.job === 'a1')); for (let i = 0; i < 200; i++) g.step(0.05); assert.equal(g.M(m.id), undefined, 'it does not come back');
  for (let i = 0; i < MOST_HERE; i++) assert.ok(call(`b${i}`).ok); assert.match(call('c').why, /Too many/); assert.ok(g.jobOff(p.id, 'b0').ok); assert.ok(call('c').ok);
  const fair = world(7, gal.systems.findIndex((s) => s.fair != null)); crowd(fair, 1); assert.match(fair.job(0, { id: 'a', tier: 'simple', kind: 'maw', lv: 4 }).why, /keep away/);
  assert.equal(cleanArgs(g, 'job', [{ id: 'a', tier: 'simple', kind: 'maw', lv: 4 }]), null); assert.equal(cleanArgs(g, 'jobOff', ['a']), null);
});

test('a legend keeps its wounds, the others heal', () => {
  const g = world(), [p] = crowd(g, 1), one = (id, tier) => g.M(g.job(p.id, { id, tier, kind: 'hive', lv: 12, hp: 0.5 }).mid), L = one('a', 'legend'), E = one('b', 'elite'), was = L.hp;
  assert.ok(Math.abs(L.hp / g.monHp(L.kind, L) - 0.5) < 1e-9); for (let i = 0; i < 200; i++) g.step(0.05); assert.equal(L.hp, was); assert.ok(E.hp > was * 0.01 && E.hp / g.monHp(E.kind, E) > 0.6);
});

test('an epic or legendary treasure holds just that', () => {
  for (const key of ['epic', 'legend']) for (let i = 0; i < 60; i++) assert.equal(LOOT[rollLoot(Math.random, key)].rarity, key); assert.ok(RARITY.epic);
});

test('online: who starts it pays once, a teammate pays in, another helps for free; each gets what is theirs, also later', () => {
  let clock = D0 + 10 * H; const lobby = createLobby({ seed: () => 5, now: () => clock }), run = (s) => { for (let i = 0; i < s * 10; i++) lobby.step(0.1); };
  const join = (name) => { const q = { got: [] }; q.c = lobby.connect((t) => { const m = JSON.parse(t); q.got.push(m); if (m.t === 'welcome') q.token = m.token; }); q.say = (m) => q.c.message(JSON.stringify(m)); q.say({ t: 'hello', v: VERSION, token: null }); q.say({ t: 'galaxy', name, team: 0 }); run(0.3); q.me = () => at().g.P(at().seats.get(q.token).pid); q.jobs = () => q.got.findLast((m) => m.t === 'missions').jobs; q.no = () => q.got.findLast((m) => m.t === 'no')?.why; return q; };
  const at = () => lobby.matches.find((m) => m.seats.has(ann.token)), ann = join('Ann'), ben = join('Ben'), cat = join('Cat'), gx = lobby.galaxy;
  assert.equal(ann.jobs().length, 5); assert.ok(ann.jobs().every((j) => !j.paid && j.left > 0));
  const el = ann.jobs().find((j) => j.tier === 'elite'), mp = ann.me().pts.mp;
  ann.say({ t: 'job', do: 'call', id: el.id }); assert.match(ann.no(), /Start it first/); ben.say({ t: 'job', do: 'start', id: el.id }); assert.match(ben.no(), /over/, 'not his'); ben.say({ t: 'job', do: 'join', id: el.id }); assert.ok(!ben.me().spent && ben.jobs().length === 5, 'nothing to pay in for yet');
  ann.say({ t: 'job', do: 'start', id: el.id }); run(0.2); assert.equal(ann.me().pts.mp, mp - 12); let j = ann.jobs().find((q) => q.id === el.id); assert.ok(j.paid && j.at === at().sys);
  ann.say({ t: 'job', do: 'start', id: el.id }); assert.match(ann.no(), /already/); assert.equal(ann.me().pts.mp, mp - 12, 'never twice');
  ben.say({ t: 'job', do: 'join', id: el.id }); run(0.2); assert.equal(ben.me().pts.mp, mp - 12); assert.ok(ben.jobs().find((q) => q.id === el.id).paid);
  cat.me().pts.mp = 3; cat.say({ t: 'job', do: 'join', id: el.id }); assert.match(cat.no(), /takes 12 mission points, you have 3/);
  // away and back: it can be called again for nothing
  const m = () => jobsIn(at().g).find((q) => q.job.id === el.id); assert.ok(at().g.jobOff(0, el.id).ok); ann.say({ t: 'job', do: 'call', id: el.id }); run(0.2); assert.ok(m()); assert.equal(ann.me().pts.mp, mp - 12);
  // all three fight it; Ben is out of the galaxy when it falls
  const ps = [ann, ben, cat].map((q) => q.me()), M = m(), g = at().g; M.hp = 5; for (const p of [ps[0], ps[2]]) { for (const f of p.fleets) { f.x = M.x + 200; f.y = M.y; } g.send(p.id, p.fleets.map((f) => f.id), { kind: 'monster', id: M.id }); }
  const xp = ann.me().xp; ben.c.close(); run(4); assert.ok(!M.alive);
  assert.equal(ann.me().found.epic, 1); assert.equal(ann.me().found[el.kind], 1); assert.ok(ann.me().xp >= xp + paysFor(el).xp); assert.equal(cat.me().found.epic, undefined, 'help brings the normal treasure'); assert.equal(cat.me().found[el.kind], 1);
  assert.ok(ann.jobs().find((q) => q.id === el.id).done); assert.equal(ann.got.findLast((q) => q.news?.job).news.job.id, el.id); ann.say({ t: 'job', do: 'call', id: el.id }); assert.match(ann.no(), /over/);
  assert.ok(gx.missionsOf(ben.token).jobs.find((q) => q.id === el.id).due, 'Ben\'s waits'); const back = { got: [] }; back.c = lobby.connect((t) => back.got.push(JSON.parse(t))); back.c.message(JSON.stringify({ t: 'hello', v: VERSION, token: ben.token })); back.c.message(JSON.stringify({ t: 'galaxy', name: 'Ben' })); run(0.3);
  const ms = lobby.matches.find((x) => x.seats.has(ben.token)); assert.equal(ms.g.P(ms.seats.get(ben.token).pid).found.epic, 1); assert.ok(!gx.missionsOf(ben.token).jobs.find((q) => q.id === el.id).due);
});

test('online: a legend\'s wounds are kept when it is called again, and an old monster goes when its time is up', () => {
  let clock = D0 + 10 * H; const lobby = createLobby({ seed: () => 5, now: () => clock }), run = (s) => { for (let i = 0; i < s * 10; i++) lobby.step(0.1); };
  const ann = { got: [] }; const c = lobby.connect((t) => { const m = JSON.parse(t); ann.got.push(m); if (m.t === 'welcome') ann.token = m.token; }), say = (m) => c.message(JSON.stringify(m)); say({ t: 'hello', v: VERSION, token: null }); say({ t: 'galaxy', name: 'Ann' }); run(0.3);
  const m = lobby.matches.find((x) => x.seats.has(ann.token)), g = m.g, ms = lobby.galaxy.missionsOf(ann.token), L = ms.jobs.find((j) => j.tier === 'legend'); say({ t: 'job', do: 'start', id: L.id }); run(0.2);
  const one = jobsIn(g)[0]; one.hp = g.monHp(one.kind, one) * 0.6; run(21); assert.ok(Math.abs(L.k - 0.6) < 0.01); assert.ok(g.jobOff(0, L.id).ok); say({ t: 'job', do: 'call', id: L.id }); run(0.2);
  const two = jobsIn(g)[0]; assert.ok(Math.abs(two.hp / g.monHp(two.kind, two) - 0.6) < 0.01); clock += 7 * DAY + 1; run(21); assert.equal(jobsIn(g).length, 0);
});
