// The four fairs at the galaxy's edge (games/lms/fairs.js, docs/lms/fairs.md): where they lie, the free ferry, nobody builds there,
// and a galaxy from before them is taken over with everything in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT, SIZE, TAKES, buildGalaxy } from '../../games/lms/galaxy.js';
import { FAIR, FAIRS, fairName, thingOf } from '../../games/lms/fairs.js';
import { ferryOf, jumpCost } from '../../games/lms/travel.js';
import { sectorCodes } from '../../games/lms/places.js';
import { playOf } from '../../games/lms/zones.js';
import { createGame } from '../../games/lms/rules.js';
import { createGalaxy } from '../lms/galaxy.js';

const gal = buildGalaxy(1);

test('four fairs of eight systems, one between each pair of islands, at the edge; no lane leads there', () => {
  assert.equal(gal.systems.length, SIZE);
  assert.deepEqual(gal.fairs.map((f) => f.length), [8, 8, 8, 8]);
  const between = (a, b) => { let d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); while (d < 0) d += Math.PI * 2; return d; };
  gal.fairs.forEach((ids, k) => {
    const mid = [0, 1].map((n) => ids.reduce((s, i) => s + [gal.systems[i].x, gal.systems[i].y][n], 0) / ids.length), h = [k, (k + 1) % 4].map((t) => gal.systems[gal.homes[t]]).map((s) => [s.x, s.y]);
    const whole = between(h[0], h[1]), part = between(h[0], mid); assert.ok(whole < Math.PI ? part < whole : true, `${FAIRS[k].name} lies between islands ${k} and ${(k + 1) % 4}`);
    assert.ok(Math.hypot(...mid) > 0.85, 'at the edge');
    for (const i of ids) { const s = gal.systems[i]; assert.equal(s.zone, 'fair'); assert.equal(s.arm, -1); assert.ok(gal.near[i].length && gal.near[i].every((j) => gal.systems[j].fair === k), 'lanes only inside the fair'); assert.ok(thingOf(s)); assert.equal(fairName(s), FAIRS[k].name); }
  });
  assert.equal(new Set([...(sectorCodes(gal)).values()]).size, SIZE, 'every place has a number of its own');
  assert.equal(FAIR.each, 8);
});

test('the ferry: free from every Aerie to every fair and back, between fairs, not to another team\'s Aerie, nowhere else', () => {
  for (const a of gal.aeries) for (const f of gal.fairs) for (const i of f) { assert.ok(ferryOf(gal, a, i)); assert.ok(ferryOf(gal, i, a)); assert.equal(jumpCost(gal, a, i), 0); }
  assert.ok(ferryOf(gal, gal.fairs[0][0], gal.fairs[2][5]));
  assert.ok(!ferryOf(gal, gal.homes[0], gal.fairs[0][0]), 'not from home'); assert.ok(!ferryOf(gal, gal.aeries[0], gal.aeries[1]), 'not between Aeries');
  assert.equal(jumpCost(gal, gal.homes[0], gal.fairs[0][0]), null, 'no other way there');
});

test('calm: no team builds at a fair, no monsters, no fights', () => {
  const s = gal.systems[gal.fairs[1][0]], play = playOf(s); assert.deepEqual({ ...play, zone: 0 }, { ...playOf(gal.systems[gal.aeries[0]]), zone: 0 });
  const g = createGame({ seed: 3, teamSize: 1, setup: true, mode: 'chill', galaxy: { gal, here: s.id, explore: false } }), p = g.players[0]; p.resources = 1e6; p.ore = 1e6;
  assert.match(g.bld.spot(p.id, 'station', p.x + 400, p.y).why, /nobody builds at a fair/);
  const n = g.structs.length; g.bld.build(p.id, 'station', p.x + 400, p.y); assert.equal(g.structs.length, n);
});

test('a galaxy from before the fairs (layout 6) is taken over: buildings, banks, people, what was found', () => {
  assert.deepEqual(TAKES, [6, LAYOUT]);
  const home = gal.homes[2], token = 'a'.repeat(32), gx = createGalaxy({ seed: 1 });
  const structs = [{ id: 7, kind: 'station', team: 2, owner: 0, x: 100, y: 50, hp: 900, built: true }];
  const old = { galaxy: 1, layout: 6, at: 5, systems: [[home, { v: 44, T: 60, at: 5, structs, banks: [], deposits: [] }]], people: [[token, { team: 2, sys: home, carry: null }]], found: [[], [], [[gal.near[home][0], 'Ann']], []], builders: [[`${home}:7`, token]] };
  assert.ok(gx.take(old)); assert.equal(gx.people.get(token).sys, home); assert.ok(gx.foundOf(2).includes(gal.near[home][0]));
  const now = gx.copy([]); assert.equal(now.layout, LAYOUT); assert.equal(now.systems.find(([id]) => id === home)[1].structs.length, 1, 'the station stands');
  assert.equal(createGalaxy({ seed: 1 }).take({ ...old, layout: 5 }), false, 'an older layout still is not');
});
