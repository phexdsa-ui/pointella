// The Aerie Guard (docs/lms/guard.md): where it flies, that it stays on its way, whom it helps and whom it doesn't, and that every
// copy of the game works it out alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { GUARD, guardsAt, guardCount, guardName } from '../../games/lms/guard.js';

const gal = buildGalaxy(1), SIZE = 10, DT = 0.05;
const world = (id) => { const g = createGame({ seed: gal.systems[id].seed, mode: 'chill', teamSize: SIZE, galaxy: { gal, here: id, explore: true }, players: Array.from({ length: SIZE * 4 }, (_, i) => ({ team: i / SIZE | 0, away: i !== 0, name: `P${i}` })) }); g.begin(); return g; };
const run = (g, s, f = () => false) => { for (let i = 0; i < Math.round(s / DT); i++) { g.step(DT); if (f()) return true; } return f(); };
const home = (team) => gal.homes[team];
// a planet with a monster of its lair, and fleet 0 of player 0 mining there; the patrols start a way off
function mining(g, far = 1500) {
  const dep = g.deposits.find((d) => d.on != null && g.monsters.some((m) => m.alive && m.on === d.on)), m = g.monsters.find((q) => q.alive && q.on === dep.on), f = g.P(0).fleets[0];
  Object.assign(f, { x: m.x + 300, y: m.y, state: 'mine', dep: dep.id });
  g.guard.list.forEach((q, i) => Object.assign(q, { x: m.x - far - i * 400, y: m.y, path: [] }));
  return { m, f };
}

test('patrols: two at home and at the Aerie, one in the rest of the home side, none anywhere else', () => {
  assert.deepEqual([0, 1, 2, 3].map((t) => guardCount(gal, t)), [33, 33, 33, 33]);
  for (const t of [0, 1, 2, 3]) assert.deepEqual([guardsAt(gal.systems[home(t)]), guardsAt(gal.systems[gal.aeries[t]])], [2, 2], `team ${t}`);
  for (const s of gal.systems) if (s.zone !== 'rim' || s.hall != null || s.own != null) assert.equal(guardsAt(s), 0, `system ${s.id}`);
  const wild = gal.systems.findIndex((s) => s.zone !== 'rim');
  assert.equal(world(wild).guard, null, 'no Guard in the wilds');
  assert.ok(!createGame({ seed: 5, teamSize: 4 }).guard, 'nor in a battle');
  const g = world(home(1)); assert.deepEqual(g.guard.list.map((q) => [q.team, guardName(q)]), [[1, '[R·TAG] Aerie Guard 1'], [1, '[R·TAG] Aerie Guard 2']]);
});

test('on patrol: always under way, never faster than its speed, inside the system and out of the belt', () => {
  const g = world(home(0)), last = g.guard.list.map((q) => [q.x, q.y]), way = [0, 0]; let rock = 0;
  for (let s = 0; s < 240; s++) {
    run(g, 1); g.events.length = 0;
    g.guard.list.forEach((q, i) => { const d = Math.hypot(q.x - last[i][0], q.y - last[i][1]); assert.ok(d <= GUARD.speed + 1, `${d} in a second`); way[i] += d; last[i] = [q.x, q.y]; rock += g.inRock(q.x, q.y, 0) ? 1 : 0; });
  }
  assert.ok(way.every((d) => d > 240 * GUARD.speed * 0.6), `flew ${way}`);
  assert.ok(rock <= 4, `${rock} of 480 looks in a rock`);
});

test('a lair\'s monster goes for a miner: a patrol comes, says so once, shoots, and rests after', () => {
  const g = world(home(0)), { m } = mining(g), said = [];
  const hear = () => { for (const e of g.events) if (e.type === 'guardHelp') said.push(e); g.events.length = 0; };
  assert.ok(run(g, 40, () => { hear(); return g.guard.list.some((q) => q.shot); }), 'one is there and shoots');
  assert.deepEqual(said.map((e) => [e.pid, e.mid, e.team]), [[0, m.id, 0]], 'told once, one patrol for one monster');
  const q = g.guard.list.find((o) => o.help === m.id), hp = m.hp;
  run(g, 5); assert.ok(hp - m.hp > 0, 'the monster loses health');
  assert.ok(run(g, 200, () => { hear(); return q.help === null; }), 'it ends');
  assert.ok(q.rest > g.T + GUARD.rest - 5, 'then it only patrols for a while');
  assert.equal(said.length, 1);
});

test('no help for hunters: who attacks a monster is on their own', () => {
  const g = world(home(0)), m = g.monsters.find((q) => q.alive), f = g.P(0).fleets[0];
  Object.assign(f, { x: m.x + 200, y: m.y, state: 'monster', mon: m.id, start: f.ships, dmg: 0, fx: 0 });
  run(g, 10); assert.ok(g.guard.list.every((q) => q.help === null));
});

test('its hits earn nobody anything: points for the monster are as without it', () => {
  const g = world(home(0)), { m } = mining(g, 200); run(g, 40, () => g.guard.list.some((o) => o.shot)); run(g, 5);
  const q = g.guard.list.find((o) => o.shot); assert.ok(q, 'it shot');
  assert.ok(!g.players.some((p) => /Guard/.test(p.name)) && g.players.length === SIZE * 4, 'it is nobody in the system\'s seats');
  assert.ok(Object.keys(m.by ?? {}).every((k) => Number(k) < SIZE * 4));
});

test('a copy taken in the middle of it goes on exactly alike', () => {
  const g = world(home(0)); mining(g); run(g, 6);
  const h = world(home(0)); h.load(JSON.parse(JSON.stringify(g.save())));
  run(g, 30); run(h, 30);
  assert.equal(JSON.stringify(h.guard.save()), JSON.stringify(g.guard.save()));
  assert.deepEqual(h.monsters.map((m) => m.hp), g.monsters.map((m) => m.hp));
});
