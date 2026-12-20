// Wings (docs/lms/wings.md, step 1): the shared rules (games/lms/wings.js), the server's Wings
// (server/lms/wings.js) and the messages through the lobby (match.js): found, apply, accept, roles,
// rename, report, tags on seats and chat, Wing chat across systems, the galaxy copy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wingName, wingTag, badWord, crestOk, crestGrid, crestFrom, wingLevel, hallTier, WING } from '../../games/lms/wings.js';
import { createWings } from '../lms/wings.js';
import { createLobby } from '../lms/match.js';
import { createGalaxy } from '../lms/galaxy.js';
import { VERSION } from '../../games/lms/sync.js';

const T = (k) => k.toString(16).padStart(32, '0');

test('names and tags: chosen by the Wing, cleaned, the filter', () => {
  assert.deepEqual(wingName('  Sky   Talons '), { ok: true, v: 'Sky Talons' });
  assert.equal(wingName("O'Brien-Wing").ok, true);
  assert.equal(wingName('ab').ok, false, 'too short');
  assert.equal(wingName('x'.repeat(25)).ok, false, 'too long');
  assert.equal(wingName('<b>hi</b>').ok, false, 'no markup');
  assert.equal(wingName('Ünïcode Wings').ok, true, 'letters of any script');
  for (const bad of ['f4ggot crew', 'N1GGA', 'Hitler Youth', 'nazis united']) assert.equal(wingName(bad).ok, false, bad);
  for (const ok of ['Torpedo Bay', 'Scunthorpe', 'Classic Wings', 'Assassins']) assert.equal(wingName(ok).ok, true, ok);
  assert.deepEqual(wingTag(' skyt '), { ok: true, v: 'SKYT' });
  for (const bad of ['S', 'TOOLONG', 'A-B', 'SS', '88', '1488', 'KKK']) assert.equal(wingTag(bad).ok, false, bad);
  assert.equal(badWord('h1tl3r'), true, 'look-alike letters folded');
});

test('crests and levels', () => {
  const c = crestFrom(42);
  assert.deepEqual(crestOk(c), c);
  assert.equal(crestOk({ ...c, a: 'pink' }), null);
  assert.equal(crestOk({ ...c, bits: 2 ** 30 }), null);
  const g = crestGrid({ bits: 0b1, sym: 1, a: 'sky', b: 'mint', shape: 'disc' });
  assert.equal(g[3][3], 2, 'the middle dot is colour b');
  assert.equal(g[0][0] + g[0][6], 0, 'corners outside the round');
  const h = crestGrid({ bits: 1 << (1 * 4 + 1), sym: 1, a: 'sky', b: 'mint', shape: 'disc' });
  assert.equal(h[1][1], 1); assert.equal(h[1][5], 1, 'mirrored left-right');
  assert.deepEqual([wingLevel(0), wingLevel(49), wingLevel(50), wingLevel(10 ** 6)], [1, 1, 2, 10]);
  assert.deepEqual([hallTier(9, 2), hallTier(1, 3), hallTier(3, 5), hallTier(6, 5), hallTier(9, 5)], [0, 1, 2, 3, 4]);
});

test('the Wings: found, apply, accept, roles, leave, rename, report', () => {
  let now = 1e12;
  const w = createWings({ now: () => now });
  const [ann, bob, cat, dan, eve] = [1, 2, 3, 4, 5].map(T);
  const r = w.act(ann, 0, 'Ann', { do: 'found', name: 'Sky Talons', tag: 'skyt' });
  assert.ok(r.ok);
  assert.equal(w.tagOf(ann), 'SKYT');
  assert.equal(w.act(bob, 0, 'Bob', { do: 'found', name: 'sky talons', tag: 'ABC' }).why, 'That name is taken', 'names clash, case ignored');
  assert.equal(w.act(bob, 0, 'Bob', { do: 'found', name: 'Other', tag: 'SKYT' }).why, 'That tag is taken');
  assert.equal(w.act(eve, 1, 'Eve', { do: 'apply', id: r.id }).why, 'Only Wings of your own team', 'a Wing is in one team (Phex)');
  for (const [t, n] of [[bob, 'Bob'], [cat, 'Cat'], [dan, 'Dan']]) assert.ok(w.act(t, 0, n, { do: 'apply', id: r.id }).ok);
  assert.deepEqual(w.view(bob, 0).applied, [r.id]);
  assert.equal(w.view(ann, 0).mine.apps.length, 3, 'the founder sees who waits');
  assert.equal(w.act(bob, 0, 'Bob', { do: 'accept', who: cat }).why, 'Only the founder and stewards');
  assert.ok(w.act(ann, 0, 'Ann', { do: 'accept', who: bob }).ok);
  assert.ok(w.act(ann, 0, 'Ann', { do: 'accept', who: cat }).ok);
  assert.ok(w.act(ann, 0, 'Ann', { do: 'decline', who: dan }).ok);
  assert.equal(w.of(dan), null);
  assert.equal(w.view(ann, 0).mine.n, 3);
  assert.equal(w.view(ann, 0).mine.tier, 1, 'a real Wing from 3: an Outpost');
  assert.equal(w.view(bob, 0).mine.apps, undefined, 'members do not see the waiting list');
  assert.ok(w.act(ann, 0, 'Ann', { do: 'steward', who: bob, on: true }).ok);
  assert.equal(w.view(bob, 0).mine.role, 'steward');
  assert.equal(w.act(bob, 0, 'Bob', { do: 'kick', who: ann }).ok, false, 'a steward cannot kick the founder');
  assert.ok(w.act(ann, 0, 'Ann', { do: 'rename', name: 'Ember Talons', tag: 'EMBR' }).ok, 'the first rename is free');
  assert.equal(w.act(bob, 0, 'Bob', { do: 'rename', name: 'Again', tag: 'AGN' }).why, 'A new name once a week');
  assert.equal(w.act(dan, 0, 'Dan', { do: 'found', name: 'Mine', tag: 'SKYT' }).why, 'That tag is taken', 'an old tag stays reserved a week');
  now += WING.renameMs + 1;
  assert.ok(w.act(dan, 0, 'Dan', { do: 'found', name: 'Mine', tag: 'SKYT' }).ok, 'free again after the week');
  // the founder leaves: the steward takes over
  assert.ok(w.act(ann, 0, 'Ann', { do: 'leave' }).ok);
  assert.equal(w.view(bob, 0).mine.role, 'founder');
  // reports from three people outside the Wing hide the name until a new one
  for (const k of [6, 7]) w.act(T(k), 1, 'X', { do: 'report', id: r.id });
  assert.equal(w.tagOf(bob), 'EMBR');
  w.act(T(8), 2, 'X', { do: 'report', id: r.id });
  assert.equal(w.tagOf(bob), '????');
  assert.equal(w.view(eve, 0).list.find((x) => x.id === r.id).name, `Wing ${r.id}`);
  assert.ok(w.act(bob, 0, 'Bob', { do: 'rename', name: 'Clean Talons', tag: 'CLNT' }).ok, 'a hidden Wing renames at once');
  assert.equal(w.tagOf(cat), 'CLNT');
  // the last one out: the Wing is gone
  w.act(cat, 0, 'Cat', { do: 'leave' }); w.act(bob, 0, 'Bob', { do: 'leave' });
  assert.equal(w.view(eve, 0).list.some((x) => x.id === r.id), false);
});

test('a copy of the galaxy keeps the Wings', () => {
  const a = createGalaxy({ seed: 1 });
  a.wings.act(T(1), 0, 'Ann', { do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  a.wings.points(T(1), 'built', 3);
  const copy = JSON.parse(JSON.stringify(a.copy([])));
  const b = createGalaxy({ seed: 1 });
  assert.ok(b.take(copy));
  assert.equal(b.wings.tagOf(T(1)), 'SKYT');
  assert.equal(b.wings.view(T(1), 0).mine.points, 3);
  assert.ok(b.wings.act(T(2), 0, 'Bob', { do: 'found', name: 'Two', tag: 'TWO' }).ok, 'ids go on after the copy');
  assert.notEqual(b.wings.of(T(2)), b.wings.of(T(1)));
});

// two phones in the galaxy, through the lobby
function phone(lobby, name) {
  const p = { got: [], token: null };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; });
  p.say = (m) => c.message(JSON.stringify(m));
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.say({ t: 'hello', v: VERSION });
  p.say({ t: 'galaxy', name });
  return p;
}
test('through the lobby: the Wing page, tags on seats and chat, Wing chat across systems', () => {
  const lobby = createLobby({ seed: () => 5 });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'), bob = phone(lobby, 'Bob');
  run(0.5);
  const gx = lobby.galaxy, ta = gx.person(ann.token).team, tb = gx.person(bob.token).team;
  // the two land on different teams (fewest first): put Bob on Ann's team for the test
  if (ta !== tb) { gx.people.get(bob.token).team = ta; gx.people.get(bob.token).sys = gx.gal.homes[ta]; bob.say({ t: 'leave' }); bob.say({ t: 'galaxy', name: 'Bob' }); run(0.5); }
  ann.say({ t: 'wing' });
  assert.deepEqual(ann.last('wing').mine, null, 'no Wing yet');
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  assert.equal(ann.last('wing').mine.tag, 'SKYT');
  assert.equal(ann.last('seat')?.tag, 'SKYT', 'the seat news carries the tag');
  bob.say({ t: 'wing', do: 'apply', id: ann.last('wing').mine.id });
  assert.equal(ann.last('wing').mine.apps[0].name, 'Bob', 'the founder hears of the application at once');
  ann.say({ t: 'wing', do: 'accept', who: ann.last('wing').mine.apps[0].who });
  assert.equal(bob.last('wing').mine.tag, 'SKYT', 'Bob hears he is in');
  ann.say({ t: 'say', text: 'hello team', to: 'team' });
  assert.equal(bob.got.findLast((m) => m.t === 'chat' && m.to === 'team')?.tag, 'SKYT', 'team chat shows the tag');
  // Bob jumps away: Wing chat still reaches him
  const s = lobby.matches.find((m) => m.seats.has(bob.token)), here = s.sys, to = gx.gal.near[here][0];
  bob.say({ t: 'cmd', name: 'jump', args: [to] }); run(0.5);
  assert.ok(lobby.matches.find((m) => m.seats.has(bob.token)).sys !== lobby.matches.find((m) => m.seats.has(ann.token)).sys, 'in different systems');
  ann.say({ t: 'say', text: 'wing hello', to: 'wing' });
  const line = bob.got.findLast((m) => m.t === 'chat' && m.to === 'wing');
  assert.equal(line?.text, 'wing hello'); assert.equal(line.name, 'Ann'); assert.equal(line.tag, 'SKYT');
  assert.equal(ann.got.findLast((m) => m.t === 'chat' && m.to === 'wing')?.me, true, 'your own line comes back marked');
  const start = bob.last('start');
  assert.ok(start.tags.some(([, t]) => t === 'SKYT'), 'a start tells the tags of the people there');
  bob.say({ t: 'say', text: 'x', to: 'wing' });
  bob.say({ t: 'wing', do: 'leave' });
  bob.say({ t: 'say', text: 'still?', to: 'wing' });
  assert.equal(bob.last('no').why, 'You are in no Wing');
});
