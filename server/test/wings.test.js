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

// step 3 (docs/lms/wings.md): halls built by the founder or a steward, the places ranked by points, the own-hall system
test('halls in the galaxy: built, ranked on the places, your own when you have no place, through the lobby', async () => {
  const { packRecipe, PRESETS, cleanRecipe, unpackRecipe } = await import('../../games/lms/hall.js');
  const { HALLS } = await import('../../games/lms/galaxy.js');
  const gx = createGalaxy({ seed: 1 }), w = gx.wings, gal = gx.gal;
  assert.equal(gal.systems.length, 508, '440 + 4 Aeries + 4 x (15 places + 1 own)');
  assert.deepEqual(gal.halls.map((l) => l.length), [15, 15, 15, 15]);
  assert.deepEqual(gal.halls[0].map((i) => gal.systems[i].hall), Array.from({ length: 15 }, (_, i) => i + 1), 'places 1 to 15');
  const recipe = packRecipe(cleanRecipe(PRESETS[Object.keys(PRESETS)[0]], { tier: 1, level: 1 }));
  const L = (i) => String.fromCharCode(65 + i);
  const founders = Array.from({ length: HALLS.places + 2 }, (_, i) => T(100 + i));
  founders.forEach((t, i) => { assert.ok(w.act(t, 0, `P${i}`, { do: 'found', name: `Wing ${L(i)}${L(i)}`, tag: `K${i}` }).ok); w.points(t, 'built', i); });
  assert.equal(w.act(founders[0], 0, 'x', { do: 'hall', recipe }).why, 'A hall needs 3 members', 'a Wing of one has no hall yet');
  founders.forEach((t, i) => { for (const k of [0, 1]) { const x = T(500 + i * 2 + k); w.act(x, 0, 'M', { do: 'apply', id: w.of(t) }); w.act(t, 0, 'x', { do: 'accept', who: x }); } });
  const member = T(300); w.act(member, 0, 'Mem', { do: 'apply', id: w.of(founders[0]) }); w.act(founders[0], 0, 'P0', { do: 'accept', who: member });
  assert.equal(w.act(member, 0, 'Mem', { do: 'hall', recipe }).why, 'Only the founder and stewards');
  assert.equal(gx.hallFor(gal.halls[0][0], member), null, 'no hall built yet: the places are empty');
  for (const t of founders) assert.ok(w.act(t, 0, 'x', { do: 'hall', recipe }).ok);
  const top = gx.hallFor(gal.halls[0][0], member);
  assert.equal(top.tag, `K${HALLS.places + 1}`, 'place 1: the Wing with the most points');
  assert.equal(top.recipe, recipe);
  assert.equal(gx.hallsOf(0).length, 15, 'the map shows 15 places taken');
  assert.equal(gx.hallFor(gal.owns[0], founders[0]).tag, 'K0', 'the own-hall system: your Wing\'s hall, it has no place');
  assert.equal(gx.hallFor(gal.owns[0], founders[5]), null, 'a Wing with a place sees no hall in the own-hall system');
  assert.equal(gx.hallFor(gal.owns[1], founders[0]), null, 'another team\'s own-hall system: nothing');
  assert.equal(gx.hallFor(gal.homes[0], founders[0]), null, 'a plain system: no hall');
  // a bad recipe is cleaned, not taken as it is
  assert.ok(w.act(founders[0], 0, 'x', { do: 'hall', recipe: 'zzzzzzzz.zzzzzzzzzzzzzz.aaaa' }).ok);
  const bad = unpackRecipe(w.hallOf(w.of(founders[0])).recipe);
  assert.ok(bad.works.length <= 2 && bad.trophies.length === 0, 'works limited by the tier, no trophies not earned');
  assert.equal(w.act(founders[0], 0, 'x', { do: 'hall', recipe: 5 }).why, '?');
  // kept in the copy
  const b = createGalaxy({ seed: 1 }); b.take(JSON.parse(JSON.stringify(gx.copy([]))));
  assert.equal(b.hallFor(b.gal.halls[0][0], member).tag, top.tag, 'a copy keeps the halls');

  // through the lobby: a start in the place carries its hall, building tells those there
  const lobby = createLobby({ seed: () => 5 });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'); run(0.5);
  const team = lobby.galaxy.person(ann.token).team, place = lobby.galaxy.gal.halls[team][0];
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  for (const x of [T(901), T(902)]) { lobby.galaxy.wings.act(x, team, 'M', { do: 'apply', id: lobby.galaxy.wings.of(ann.token) }); lobby.galaxy.wings.act(ann.token, team, 'Ann', { do: 'accept', who: x }); }
  ann.say({ t: 'cmd', name: 'jump', args: [place] }); run(0.5);
  assert.equal(ann.last('start').sys, place);
  assert.equal(ann.last('start').hall, null, 'an empty place');
  ann.say({ t: 'wing', do: 'hall', recipe });
  assert.equal(ann.last('hall').hall.tag, 'SKYT', 'built: everyone in the place sees it at once');
  assert.deepEqual(ann.last('hall').halls, [[place, 'SKYT', 'Sky Talons']], 'and the map hears of it');
  ann.say({ t: 'cmd', name: 'jump', args: [lobby.galaxy.gal.homes[team]] }); run(0.5);
  ann.say({ t: 'cmd', name: 'jump', args: [place] }); run(0.5);
  assert.equal(ann.last('start').hall.recipe, recipe, 'a start in the place carries the hall');
});
