// Wings (docs/lms/wings.md, step 1): the shared rules (games/lms/wings.js), the server's Wings
// (server/lms/wings.js) and the messages through the lobby (match.js): found, apply, accept, roles,
// rename, report, tags on seats and chat, Wing chat across systems, the galaxy copy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wingName, wingTag, longTag, badWord, crestOk, crestGrid, crestFrom, wingLevel, hallTier, WING } from '../../games/lms/wings.js';
import { createWings } from '../lms/wings.js';
import { createLobby } from '../lms/match.js';
import { guardCount } from '../../games/lms/guard.js';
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
  for (const bad of ['S', 'AB', 'TOOLONG', 'A-B', 'SS', '88', '1488', 'KKK']) assert.equal(wingTag(bad).ok, false, bad);
  assert.equal(badWord('h1tl3r'), true, 'look-alike letters folded');
});

test('tags: 3 to 4 letters, unique in their team, the faction\'s letter in front, two kept for the game', () => {
  assert.deepEqual([longTag(0, 'TAG'), longTag(1, 'TAG'), longTag(2, 'TAG'), longTag(3, 'TAG'), longTag(0, '')], ['M·TAG', 'R·TAG', 'A·TAG', 'L·TAG', '']);
  assert.equal(wingTag('tag').why, 'That tag is taken', 'the Aerie Guard\'s'); assert.equal(wingTag('FLDG').ok, false, 'the Fledglings\'');
  assert.equal(wingName('the aerie guard').ok, false); assert.equal(wingName('Fledglings').ok, false); assert.equal(wingName('Aerie Guardians').ok, true);
  let now = 1e12; const w = createWings({ now: () => now });
  assert.ok(w.act(T(1), 0, 'Ann', { do: 'found', name: 'Sky Talons', tag: 'SKYT' }).ok);
  assert.ok(w.act(T(2), 1, 'Bob', { do: 'found', name: 'Sky Terrors', tag: 'SKYT' }).ok, 'another faction may have the same tag');
  assert.equal(w.act(T(3), 1, 'Cat', { do: 'found', name: 'Third', tag: 'SKYT' }).why, 'That tag is taken');
  assert.equal(w.act(T(3), 1, 'Cat', { do: 'found', name: 'Sky Talons', tag: 'CAT' }).why, 'That name is taken', 'names stay one of a kind in the galaxy');
  assert.deepEqual([w.longTagOf(T(1)), w.longTagOf(T(2)), w.longTagOf(T(3))], ['M·SKYT', 'R·SKYT', '']);
  // a tag given up is kept for its own faction only
  w.act(T(2), 1, 'Bob', { do: 'leave' });
  assert.equal(w.act(T(3), 1, 'Cat', { do: 'found', name: 'Third', tag: 'SKYT' }).why, 'That tag is taken');
  assert.ok(w.act(T(4), 2, 'Dan', { do: 'found', name: 'Fourth', tag: 'SKYT' }).ok);
});

test('Wings from before: a two-letter tag and a tag kept by now stay until they are renamed', () => {
  const now = 1e12, a = createWings({ now: () => now });
  a.act(T(1), 0, 'Ann', { do: 'found', name: 'Sky Talons', tag: 'SKYT' }); a.act(T(2), 0, 'Bob', { do: 'found', name: 'Two', tag: 'TWO' });
  const old = JSON.parse(JSON.stringify(a.copy())); old.wings[0].tag = 'SK'; old.wings[1].tag = 'TAG'; old.held = [['GONE', now + 1000]];
  const b = createWings({ now: () => now }); b.take(old);
  assert.deepEqual([b.tagOf(T(1)), b.tagOf(T(2))], ['SK', 'TAG'], 'nobody loses their Wing');
  assert.equal(b.act(T(1), 0, 'Ann', { do: 'rename', name: 'New Talons', tag: 'SK' }).ok, false, 'a new name needs a tag of 3 or 4');
  assert.ok(b.act(T(1), 0, 'Ann', { do: 'rename', name: 'New Talons', tag: 'NEW' }).ok);
  assert.equal(b.act(T(3), 1, 'Cat', { do: 'found', name: 'Third', tag: 'GONE' }).why, 'That tag is taken', 'a tag held in an older copy');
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
  assert.equal(w.act(bob, 0, 'Bob', { do: 'accept', who: w.idOf(cat) }).why, 'Only the founder and stewards');
  assert.ok(w.act(ann, 0, 'Ann', { do: 'accept', who: w.idOf(bob) }).ok);
  assert.ok(w.act(ann, 0, 'Ann', { do: 'accept', who: w.idOf(cat) }).ok);
  assert.ok(w.act(ann, 0, 'Ann', { do: 'decline', who: w.idOf(dan) }).ok);
  assert.equal(w.of(dan), null);
  assert.equal(w.view(ann, 0).mine.n, 3);
  assert.equal(w.view(ann, 0).mine.tier, 1, 'a real Wing from 3: an Outpost');
  assert.equal(w.view(bob, 0).mine.apps, undefined, 'members do not see the waiting list');
  assert.ok(w.act(ann, 0, 'Ann', { do: 'steward', who: w.idOf(bob), on: true }).ok);
  assert.equal(w.view(bob, 0).mine.role, 'steward');
  assert.equal(w.act(bob, 0, 'Bob', { do: 'kick', who: w.idOf(ann) }).ok, false, 'a steward cannot kick the founder');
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
test('public ids: the same after a restart, random, kept in the galaxy\'s copy', () => {
  const a = createGalaxy({ seed: 1 }), t = T(77); a.person(t);
  const id = a.idOf(t);
  assert.match(id, /^[0-9a-f]{12}$/); assert.equal(a.idOf(t), id); assert.ok(!t.includes(id)); assert.notEqual(a.idOf(T(78)), id);
  const b = createGalaxy({ seed: 1 }); b.take(JSON.parse(JSON.stringify(a.copy([]))));
  assert.equal(b.idOf(t), id, 'the next server knows them by the same id');
  const c = createGalaxy({ seed: 1 }), old = JSON.parse(JSON.stringify(a.copy([]))); delete old.ids;
  assert.ok(c.take(old), 'a copy from before the ids is still taken'); assert.match(c.idOf(t), /^[0-9a-f]{12}$/);
});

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
  // a token is a phone's login: nobody else ever gets it, in any message
  for (const [me, other] of [[ann, bob], [bob, ann]]) assert.ok(!me.got.some((m) => JSON.stringify(m).includes(other.token)), 'no message holds the other one\'s token');
  assert.equal(gx.wings.act(ann.token, ta, 'Ann', { do: 'kick', who: bob.token }).ok, false, 'a token is no way to name someone');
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
  // out of it he is one of the team's Fledglings, everyone without a Wing: their tag, their chat, never the Wing's
  assert.equal(bob.last('seat')?.tag, 'FLDG', 'the seat news says so');
  const cat = phone(lobby, 'Cat'), dan = phone(lobby, 'Dan'); run(0.5);
  for (const [p, t] of [[cat, ta], [dan, (ta + 1) % 4]]) { Object.assign(gx.people.get(p.token), { team: t, sys: gx.gal.homes[t] }); p.say({ t: 'leave' }); p.say({ t: 'galaxy', name: 'New' }); } run(0.5);
  const heard = (p) => p.got.some((m) => m.t === 'chat' && m.to === 'wing' && m.text === 'still?');
  bob.say({ t: 'say', text: 'still?', to: 'wing' });
  assert.deepEqual([bob, cat, ann, dan].map(heard), [true, true, false, false], 'the Fledglings of his team hear it: not Ann\'s Wing, not another team');
  assert.equal(gx.wings.longTagOf(bob.token), `${'MRAL'[ta]}·FLDG`);
  // the game's own two stand last in the list of Wings, with their numbers; nobody gets into them by asking
  cat.say({ t: 'wing' }); const { mine, list } = cat.last('wing');
  assert.equal(mine, null);
  assert.deepEqual(list.slice(-2).map((w) => [w.npc, w.tag, w.team, w.n]), [['guard', 'TAG', ta, guardCount(gx.gal, ta)], ['fledglings', 'FLDG', ta, 2]]);
  for (const w of list.slice(-2)) for (const what of ['apply', 'report']) assert.equal(gx.wings.act(cat.token, ta, 'Cat', { do: what, id: w.id }).ok, false, `${what} ${w.tag}`);
  assert.ok(!JSON.stringify(gx.wings.copy()).includes('FLDG'), 'and they are not kept as Wings');
});

// step 3 (docs/lms/wings.md): halls built by the founder or a steward, the places ranked by points, the own-hall system
test('halls in the galaxy: built, ranked on the places, your own when you have no place, through the lobby', async () => {
  const { packRecipe, PRESETS, cleanRecipe, unpackRecipe } = await import('../../games/lms/hall.js');
  const { HALLS } = await import('../../games/lms/galaxy.js');
  let clock = Date.UTC(2026, 11, 21, 1);
  const gx = createGalaxy({ seed: 1, now: () => clock }), w = gx.wings, gal = gx.gal;
  const done = () => { clock += 24 * 3600e3 * 0 + 12 * 3600e3; return w.due(); };   // half a day: every first build is done
  assert.equal(gal.systems.length, 540, '440 + 4 Aeries + 4 x (15 places + 1 own) + 4 x 8 at the fairs');
  assert.deepEqual(gal.halls.map((l) => l.length), [15, 15, 15, 15]);
  assert.deepEqual(gal.halls[0].map((i) => gal.systems[i].hall), Array.from({ length: 15 }, (_, i) => i + 1), 'places 1 to 15');
  const recipe = packRecipe(cleanRecipe(PRESETS[Object.keys(PRESETS)[0]], { tier: 1, level: 1 }));
  const L = (i) => String.fromCharCode(65 + i);
  const founders = Array.from({ length: HALLS.places + 2 }, (_, i) => T(100 + i));
  founders.forEach((t, i) => { assert.ok(w.act(t, 0, `P${i}`, { do: 'found', name: `Wing ${L(i)}${L(i)}`, tag: `K${i}X` }).ok); w.points(t, 'built', i); });
  assert.equal(w.act(founders[0], 0, 'x', { do: 'hall', recipe }).why, 'A hall needs 3 members', 'a Wing of one has no hall yet');
  founders.forEach((t, i) => { for (const k of [0, 1]) { const x = T(500 + i * 2 + k); w.act(x, 0, 'M', { do: 'apply', id: w.of(t) }); w.act(t, 0, 'x', { do: 'accept', who: w.idOf(x) }); } });
  const member = T(300); w.act(member, 0, 'Mem', { do: 'apply', id: w.of(founders[0]) }); w.act(founders[0], 0, 'P0', { do: 'accept', who: w.idOf(member) });
  assert.equal(w.act(member, 0, 'Mem', { do: 'hall', recipe }).why, 'Only the founder and stewards');
  assert.equal(gx.hallFor(gal.halls[0][0], member), null, 'no hall built yet: the places are empty');
  for (const t of founders) { w.give(t, 1e5); assert.ok(w.act(t, 0, 'x', { do: 'hall', recipe }).ok); }
  done();
  const top = gx.hallFor(gal.halls[0][0], member);
  assert.equal(top.tag, `K${HALLS.places + 1}X`, 'place 1: the Wing with the most points');
  assert.equal(top.recipe, recipe);
  assert.equal(gx.hallsOf(0).length, 15, 'the map shows 15 places taken');
  assert.equal(gx.hallFor(gal.owns[0], founders[0]).tag, 'K0X', 'the own-hall system: your Wing\'s hall, it has no place');
  assert.equal(gx.hallFor(gal.owns[0], founders[5]), null, 'a Wing with a place sees no hall in the own-hall system');
  assert.equal(gx.hallFor(gal.owns[1], founders[0]), null, 'another team\'s own-hall system: nothing');
  assert.equal(gx.hallFor(gal.homes[0], founders[0]), null, 'a plain system: no hall');
  // a bad recipe is cleaned, not taken as it is
  assert.ok(w.act(founders[0], 0, 'x', { do: 'hall', recipe: 'zzzzzzzz.zzzzzzzzzzzzzz.aaaa' }).ok);
  done();
  assert.notEqual(w.hallOf(w.of(founders[0])).recipe, recipe, 'the new one stands');
  const bad = unpackRecipe(w.hallOf(w.of(founders[0])).recipe);
  assert.ok(bad.works.length <= 2 && bad.trophies.length === 0, 'works limited by the tier, no trophies not earned');
  assert.equal(w.act(founders[0], 0, 'x', { do: 'hall', recipe: 5 }).why, '?');
  // kept in the copy
  const b = createGalaxy({ seed: 1, now: () => clock }); b.take(JSON.parse(JSON.stringify(gx.copy([]))));
  assert.equal(b.hallFor(b.gal.halls[0][0], member).tag, top.tag, 'a copy keeps the halls');

  // through the lobby: a start in the place carries its hall, building tells those there
  let lclock = Date.UTC(2026, 11, 21, 1);
  const lobby = createLobby({ seed: () => 5, now: () => lclock });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'); run(0.5);
  const team = lobby.galaxy.person(ann.token).team, place = lobby.galaxy.gal.halls[team][0];
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  for (const x of [T(901), T(902)]) { lobby.galaxy.wings.act(x, team, 'M', { do: 'apply', id: lobby.galaxy.wings.of(ann.token) }); lobby.galaxy.wings.act(ann.token, team, 'Ann', { do: 'accept', who: lobby.galaxy.wings.idOf(x) }); }
  ann.say({ t: 'cmd', name: 'jump', args: [place] }); run(0.5);
  assert.equal(ann.last('start').sys, place);
  assert.equal(ann.last('start').hall, null, 'an empty place');
  lobby.galaxy.wings.give(ann.token, 1e5);
  ann.say({ t: 'wing', do: 'hall', recipe });
  assert.ok(ann.last('wing').mine.building, 'building: it takes its time (step 3b)');
  lclock += 12 * 3600e3; run(0.2);
  assert.equal(ann.last('hall').hall.tag, 'SKYT', 'built: everyone in the place sees it at once');
  assert.deepEqual(ann.last('hall').halls, [[place, 'SKYT', 'Sky Talons']], 'and the map hears of it');
  ann.say({ t: 'cmd', name: 'jump', args: [lobby.galaxy.gal.homes[team]] }); run(0.5);
  ann.say({ t: 'cmd', name: 'jump', args: [place] }); run(0.5);
  assert.equal(ann.last('start').hall.recipe, recipe, 'a start in the place carries the hall');
});

// step 3b (docs/lms/wings.md): the Wing bank pays for the hall, works take their time, the weekly ranking, the teleporter
test('the Wing bank, builds that take time, the weekly ranking, the Aerie teleporter', async () => {
  const { packRecipe, PRESETS, cleanRecipe, costOf } = await import('../../games/lms/hall.js');
  const { jumpCost, teleportOf } = await import('../../games/lms/travel.js');
  const MON = Date.UTC(2026, 11, 21);   // a Monday
  let now = MON + 3600e3;
  const gx = createGalaxy({ seed: 1 }), gal = gx.gal;
  const w = createWings({ now: () => now });
  const team = (n, k) => { const f = T(1000 + k * 10); assert.ok(w.act(f, 0, 'F', { do: 'found', name: n, tag: n.slice(0, 3).toUpperCase() }).ok); for (const x of [1, 2]) { w.act(T(1000 + k * 10 + x), 0, 'M', { do: 'apply', id: w.of(f) }); w.act(f, 0, 'F', { do: 'accept', who: w.idOf(T(1000 + k * 10 + x)) }); } return f; };
  const a = team('Alpha Wing', 1), b = team('Bravo Wing', 2);
  const want = cleanRecipe(PRESETS[Object.keys(PRESETS)[0]], { tier: 1, level: 1 }), recipe = packRecipe(want), cost = costOf(null, want);
  assert.ok(cost.ore > 0 && cost.s > 0, 'a first hall costs ore and time');
  assert.match(w.act(a, 0, 'F', { do: 'hall', recipe }).why, /Wing bank has 0 ore/, 'the bank pays: empty, no hall');
  w.give(T(1011), cost.ore);
  assert.equal(w.view(a, 0).mine.bank, cost.ore, 'a member gave ore: the Wing bank has it');
  const r = w.act(a, 0, 'F', { do: 'hall', recipe });
  assert.ok(r.ok && !r.hall, 'built: paid, and building');
  assert.equal(w.view(a, 0).mine.bank, 0);
  assert.ok(w.view(a, 0).mine.building?.at > now, 'the Wing page shows the build and when it ends');
  assert.equal(w.hallOf(w.of(a)), null, 'no hall while it is building');
  assert.deepEqual(w.due(), [], 'not done yet');
  now += cost.s * 1000;
  assert.deepEqual(w.due(), [0], 'done: its team\'s places change');
  assert.equal(w.hallOf(w.of(a)).recipe, recipe);
  assert.equal(w.act(a, 0, 'F', { do: 'hall', recipe: packRecipe({ ...want, a: 'rose' }) }).ok, true, 'paint is free and at once');
  // Bravo: more points this week, but the places stay as ranked until Monday
  w.give(T(1021), 1e6); w.act(b, 0, 'F', { do: 'hall', recipe }); now += cost.s * 1000; w.due();
  w.points(a, 'built', 5); w.points(b, 'built', 50);
  assert.deepEqual(w.places(0).map((x) => x.tag), ['ALP', 'BRA'], 'this week: Alpha came first (a hall built since fills the next place)');
  now = MON + 7 * 86400e3 + 60e3;
  assert.deepEqual(w.places(0).map((x) => x.tag), ['BRA', 'ALP'], 'Monday: ranked by last week\'s points');
  assert.equal(w.view(b, 0).mine.week, 0, 'the week\'s points start again');
  const c = createWings({ now: () => now }); c.take(JSON.parse(JSON.stringify(w.copy())));
  assert.deepEqual(c.places(0).map((x) => x.tag), ['BRA', 'ALP'], 'a copy keeps the ranking');
  assert.equal(c.view(a, 0).mine.bank, w.view(a, 0).mine.bank, '…and the bank');
  // the teleporter: your Aerie to your halls and back, free; not another team's, not between halls
  const ae = gal.aeries[0], p1 = gal.halls[0][0], own = gal.owns[0];
  assert.ok(teleportOf(gal, ae, p1) && teleportOf(gal, p1, ae) && teleportOf(gal, ae, own), 'Aerie to a place, back, to the own-hall system');
  assert.equal(jumpCost(gal, ae, gal.halls[0][14], false), 0, 'free, even far and with no lane, out of exploring');
  assert.ok(!teleportOf(gal, ae, gal.halls[1][0]) && !teleportOf(gal, p1, gal.halls[0][1]) && !teleportOf(gal, gal.homes[0], p1), 'not another team\'s, not hall to hall, not from home');
});

test('the Wing bank through the lobby: a member gives ore, the rules take it from their bank', () => {
  const lobby = createLobby({ seed: () => 5 });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'); run(0.5);
  ann.say({ t: 'cmd', name: 'giveWing', args: [50] });
  assert.equal(ann.last('no')?.why, 'You are in no Wing');
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  const m = lobby.matches.find((x) => x.seats.has(ann.token)), p = m.g.P(m.seats.get(ann.token).pid);
  p.ore = 120;
  ann.say({ t: 'cmd', name: 'giveWing', args: [100] }); run(0.3);
  assert.equal(Math.floor(p.ore), 20, 'the ore left your bank');
  assert.equal(ann.last('wing').mine.bank, 100, 'and is in the Wing bank, the Wing page says so');
  ann.say({ t: 'cmd', name: 'giveWing', args: [100] }); run(0.3);
  assert.match(ann.last('no').why, /you have 20 ore/);
});

// step 4b (docs/lms/wings.md): the server draws what a treasure holds, keeps the looks, and others see them
test('treasures on the server: analysed only at your hall\'s heart, taken when the time is up, looks seen by others', async () => {
  const { packRecipe, PRESETS, cleanRecipe, hallSpot } = await import('../../games/lms/hall.js');
  const { LOOT, RARITY, lootOf } = await import('../../games/lms/treasure.js');
  let clock = Date.UTC(2026, 11, 21, 1);
  const random = Math.random, fixed = (v) => { Math.random = () => v; };
  const lobby = createLobby({ seed: () => 5, now: () => clock });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'), bob = phone(lobby, 'Bob'); run(0.5);
  const gx = lobby.galaxy, team = gx.person(ann.token).team, place = gx.gal.halls[team][0];
  // the phone's looks from before (4a) are taken once
  ann.say({ t: 'treasure', do: 'adopt', looks: { owned: { 'halo-soft': 1 }, dust: 3, junk: { duck: 500 }, worn: { mothership: ['halo-soft'] } } });
  assert.equal(ann.last('looks').looks.owned['halo-soft'], 1, 'adopted');
  assert.deepEqual(ann.last('looks').looks.junk, {}, 'junk a phone claims is not taken');
  ann.say({ t: 'treasure', do: 'adopt', looks: { owned: { 'crown-gold': 1 }, dust: 99 } });
  assert.ok(!ann.last('looks').looks.owned['crown-gold'], 'only once');
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  for (const x of [T(901), T(902)]) { gx.wings.act(x, team, 'M', { do: 'apply', id: gx.wings.of(ann.token) }); gx.wings.act(ann.token, team, 'Ann', { do: 'accept', who: gx.wings.idOf(x) }); }
  gx.wings.give(ann.token, 1e5);
  ann.say({ t: 'wing', do: 'hall', recipe: packRecipe(cleanRecipe(PRESETS[Object.keys(PRESETS)[0]], { tier: 1 })) });
  clock += 12 * 3600e3; run(0.2);
  const m0 = () => lobby.matches.find((x) => x.seats.has(ann.token)), me = () => m0().g.P(m0().seats.get(ann.token).pid);
  me().found = { kraken: 2 }; me().treasures = 2;
  ann.say({ t: 'treasure', do: 'analyse', kind: 'kraken' });
  assert.match(ann.last('no').why, /Wing's hall/, 'not at home');
  ann.say({ t: 'cmd', name: 'jump', args: [place] }); run(0.5);
  assert.equal(m0().sys, place);
  me().found = { kraken: 2 }; me().treasures = 2;
  const sp = hallSpot(m0().g); me().x = sp.x + sp.r * 5; me().y = sp.y;
  ann.say({ t: 'treasure', do: 'analyse', kind: 'kraken' });
  assert.match(ann.last('no').why, /heart/, 'away from the heart');
  me().x = sp.x; me().y = sp.y;
  fixed(0.3); ann.say({ t: 'treasure', do: 'analyse', kind: 'kraken' }); Math.random = random;   // a look
  const a = ann.last('analyse'); assert.ok(a && lootOf(a.id), 'the server draws what it holds');
  ann.say({ t: 'treasure', do: 'take' });
  assert.equal(ann.last('no').why, 'Not yet', 'not before its time');
  clock += RARITY[LOOT[a.id].rarity].s * 1000; ann.say({ t: 'treasure', do: 'take' }); run(0.3);
  assert.equal(ann.last('looks').got, a.id, 'taken: the look is yours');
  assert.equal(gx.looksOf(ann.token).owned[a.id] >= 1, true, 'kept by the server');
  assert.equal(me().found.kraken, 1, 'the treasure is spent in the game (a logged command)');
  assert.ok(ann.got.some((x) => x.t === 'chat' && x.to === 'wing' && /opened a treasure/.test(x.text)), 'the Wing hears of it');
  ann.say({ t: 'treasure', do: 'take' });
  assert.equal(ann.last('no').why, 'Not yet', 'once only');
  // wearing: others in the system see it
  gx.find(bob.token, place); gx.beat(bob.token);   // another team's hall place: known, the Warden line open
  bob.say({ t: 'cmd', name: 'jump', args: [place] }); run(0.5);
  const slot = ['wing', 'gear'].includes(LOOT[a.id].slot) ? 'mothership' : LOOT[a.id].slot, id = slot === LOOT[a.id].slot ? a.id : 'halo-soft';
  ann.say({ t: 'treasure', do: 'wear', slot, id: id === a.id && slot === 'flagship' ? a.id : id });
  run(0.2);
  const annPid = m0().seats.get(ann.token).pid;
  assert.ok(bob.got.some((x) => x.t === 'seat' && x.pid === annPid && x.deco), 'Bob sees what Ann wears');
  ann.say({ t: 'treasure', do: 'buy', id: a.id === 'crown-gold' ? 'halo-gold' : 'crown-gold' });   // one the treasure did not hold: a look you have is refused for that
  assert.match(ann.last('no').why, /dust/, 'a look for dust needs 10');
  // the second one is junk (docs/lms/depot.md): counted, no look, no dust, and the Wing hears of it as well
  const dust = gx.looksOf(ann.token).dust;
  fixed(0.999); ann.say({ t: 'treasure', do: 'analyse', kind: 'kraken' }); Math.random = random;
  const j = ann.last('analyse'); assert.equal(lootOf(j.id).rarity, 'junk');
  clock += RARITY.junk.s * 1000; ann.say({ t: 'treasure', do: 'take' }); run(0.3);
  assert.deepEqual([ann.last('looks').got, ann.last('looks').looks.junk, gx.looksOf(ann.token).dust], [j.id, { [lootOf(j.id).key]: 1 }, dust]);
  assert.ok(ann.got.some((x) => x.to === 'wing' && /· junk$/.test(x.text)), 'in the Wing chat');
  const copy = JSON.parse(JSON.stringify(gx.copy(lobby.matches)));
  const g2 = createGalaxy({ seed: 1 }); g2.take(copy);
  assert.deepEqual(g2.looksOf(ann.token).junk, gx.looksOf(ann.token).junk, 'a copy keeps the junk');
  assert.equal(g2.looksOf(ann.token).owned[a.id] >= 1, true, 'a copy keeps the looks');
});

// step 5 (docs/lms/wings.md): the Aerie's event board
test('the Aerie\'s event board: what is on, joining from your Aerie only, Wing members on one side', () => {
  const lobby = createLobby({ seed: () => 5 });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'), bob = phone(lobby, 'Bob'); run(0.5);
  const gx = lobby.galaxy, team = gx.person(ann.token).team;
  gx.people.get(bob.token).team = team; gx.people.get(bob.token).sys = gx.gal.homes[team]; bob.say({ t: 'leave' }); bob.say({ t: 'galaxy', name: 'Bob' }); run(0.5);
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  bob.say({ t: 'wing', do: 'apply', id: gx.wings.of(ann.token) }); ann.say({ t: 'wing', do: 'accept', who: gx.wings.idOf(bob.token) });
  ann.say({ t: 'event', mode: 'rift', size: 5 });
  assert.equal(ann.last('no').why, 'The event board is in your Aerie', 'only from your Aerie');
  for (const p of [ann, bob]) p.say({ t: 'cmd', name: 'jump', args: [gx.gal.aeries[team]] });
  run(0.5);
  ann.say({ t: 'events' });
  const ev = ann.last('events');
  assert.deepEqual(ev.sizes.rift, [5, 10, 25], 'the quick ones: Rift Breach 5, 10, 25 a side, a battle');
  ann.say({ t: 'event', mode: 'rift', size: 5, wing: true });
  const m = lobby.matches.find((x) => x.seats.has(ann.token));
  assert.ok(m && m.mode === 'rift' && m.sys === null, 'Ann is in a Rift Breach match');
  assert.ok(bob.got.some((x) => x.t === 'chat' && x.to === 'wing' && /joins Rift Breach 5v5/.test(x.text)), 'her Wing hears of it');
  bob.say({ t: 'events' });
  const open = bob.last('events').open.find((x) => x.id === m.id);
  assert.ok(open && open.wing === 1 && open.mode === 'rift', 'Bob sees the match, one of his Wing in it');
  bob.say({ t: 'event', id: m.id });
  const pa = m.g.P(m.seats.get(ann.token).pid), pb = m.g.P(m.seats.get(bob.token)?.pid);
  assert.ok(pb && pb.team === pa.team, 'Bob lands on Ann\'s side');
});

// step 6 (docs/lms/wings.md): trophies earned by the Wings of the side that did it
test('trophies: a Rift Breach won gives a shard, a core monster a wreck, the hall shows earned ones only', async () => {
  const { packRecipe, cleanRecipe, unpackRecipe, PRESETS } = await import('../../games/lms/hall.js');
  const w = createWings();
  const a = T(1); assert.ok(w.act(a, 0, 'Ann', { do: 'found', name: 'Sky Talons', tag: 'SKYT' }).ok);
  assert.equal(w.earn(w.of(a), 'nope'), false);
  assert.ok(w.earn(w.of(a), 'shard'));
  assert.deepEqual(w.view(a, 0).mine.earned, ['shard'], 'kept with the Wing, shown on its page');
  const copy = JSON.parse(JSON.stringify(w.copy())), b = createWings(); b.take(copy);
  assert.deepEqual(b.view(a, 0).mine.earned, ['shard'], 'and in the copy');
  const r = cleanRecipe({ ...PRESETS[Object.keys(PRESETS)[0]], trophies: ['shard', 'banner'] }, { tier: 2, earned: w.view(a, 0).mine.earned });
  assert.deepEqual(r.trophies, ['shard'], 'only earned ones go on the ring');
  const c2 = JSON.parse(JSON.stringify(w.copy())); const cw = (c2.wings ?? c2.list ?? Object.values(c2).find(Array.isArray)).find((x) => x.id === w.of(a));
  cw.hall = packRecipe({ ...r, trophies: ['shard'] }); const b2 = createWings(); b2.take(c2);
  assert.deepEqual(unpackRecipe(b2.view(a, 0).mine.hall).trophies, ['shard'], 'a hall keeps its earned trophies through the copy');

  // through the lobby: Ann in a Wing joins a Rift Breach from her Aerie and her side wins
  const lobby = createLobby({ seed: () => 5 });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'); run(0.5);
  const gx = lobby.galaxy, team = gx.person(ann.token).team;
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  ann.say({ t: 'cmd', name: 'jump', args: [gx.gal.aeries[team]] }); run(0.5);
  ann.say({ t: 'event', mode: 'rift', size: 5 });
  const m = lobby.matches.find((x) => x.seats.has(ann.token)); assert.equal(m.mode, 'rift');
  const pa = m.g.P(m.seats.get(ann.token).pid);
  m.g.over = { why: 'test', winner: pa.team, rank: [] };
  run(0.2);
  assert.deepEqual(gx.wings.view(ann.token, team).mine.earned, ['shard'], 'won: a shard for her Wing');
  assert.ok(ann.got.some((x) => x.t === 'chat' && x.to === 'wing' && /won a Rift Breach/.test(x.text)), 'the Wing hears of it');
  run(0.2);
  assert.equal(gx.wings.view(ann.token, team).mine.earned.length, 1, 'once');
});

// docs/gear.md, "Earning gear": gear out of treasures, a character's own piece, and what others see of your commander
test('your commander on the server: an own piece for a won monster fight, others see only what is yours, and only when shown', async () => {
  const { rollLoot, LOOT, OWN, cleanCollection, newCollection, buyLoot, winOwn, ownsGear } = await import('../../games/lms/treasure.js');
  const { GEAR } = await import('../../src/chars/gear/gear.js');
  // the lists: every piece can be got one way, and an own piece never falls out of a treasure or costs dust
  for (const k of Object.keys(GEAR)) assert.equal(!!LOOT[`gear-${k}`] + !!OWN[`gear-${k}`] + (k === 'banner') + !!GEAR[k].gift, 1, `${k}: one way to get it`);
  const drawn = new Set(); for (let i = 0; i < 4000; i++) drawn.add(rollLoot(Math.random, 'kraken'));
  assert.ok([...drawn].some((id) => LOOT[id]?.slot === 'gear') && ![...drawn].some((id) => OWN[id]), 'gear in treasures, no own piece');
  const c = { ...newCollection(), dust: 20 };
  assert.equal(buyLoot(c, 'gear-amp').ok, false); assert.ok(buyLoot(c, 'gear-jet').ok && ownsGear(c, 'jet') && c.dust === 10);
  assert.equal(winOwn(c, 'punk-man'), 'gear-amp'); assert.equal(winOwn(c, 'punk-man'), null, 'once');
  assert.deepEqual(cleanCollection({ owned: { 'gear-amp': 1, 'gear-nope': 1, constructor: 1 } }).owned, { 'gear-amp': 1 });

  const lobby = createLobby({ seed: () => 5 });
  const run = (s) => { for (let i = 0; i < Math.round(s * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'); run(0.3);
  const gx = lobby.galaxy, team = gx.person(ann.token).team, bob = { got: [] };
  const con = lobby.connect((x) => { const m = JSON.parse(x); bob.got.push(m); if (m.t === 'welcome') bob.token = m.token; }); bob.say = (m) => con.message(JSON.stringify(m));
  bob.say({ t: 'hello', v: VERSION }); gx.people.set(bob.token, { team, sys: gx.gal.homes[team], carry: null }); bob.say({ t: 'galaxy', name: 'Bob' }); run(0.3);
  const m = lobby.matches.find((x) => x.seats.has(ann.token)), pid = m.seats.get(ann.token).pid, heard = () => bob.got.findLast((x) => x.t === 'seat' && x.pid === pid);
  assert.ok(m.seats.has(bob.token), 'both in one system');

  ann.say({ t: 'commander', who: 'mechanic', gear: ['torque', 'visor', 'banner'], scheme: 'moss', glow: 'rose', show: false }); run(0.2);
  assert.equal(heard()?.cmd, undefined, 'not shown: nobody sees them');
  ann.say({ t: 'commander', who: 'mechanic', gear: ['torque', 'visor', 'banner'], scheme: 'moss', glow: 'rose', show: true }); run(0.2);
  assert.deepEqual(heard().cmd, { who: 'mechanic', gear: [], scheme: 'moss', glow: 'rose' }, 'shown, without what is not theirs');

  const down = (who) => m.g.events.push({ T: m.g.T + 0.01, type: 'monsterDown', mid: 1, kind: 'wyrm', team, who });
  down([m.seats.get(bob.token).pid]); run(0.3);
  assert.ok(!gx.looks.get(ann.token)?.owned['gear-torque'], 'someone else\'s fight gives nothing');
  assert.ok(!bob.got.some((x) => x.won), 'no commander: no piece');
  down([pid]); run(0.3);
  assert.equal(ann.last('looks').won, 'gear-torque');
  assert.deepEqual(heard().cmd.gear, ['torque'], 'now others see it');
  const n = ann.got.length; down([pid]); run(0.3);
  assert.ok(!ann.got.slice(n).some((x) => x.won), 'only the first time');
  gx.looksOf(ann.token).dust = 10; ann.say({ t: 'treasure', do: 'buy', id: 'gear-visor' }); run(0.2);
  assert.deepEqual(heard().cmd.gear, ['torque', 'visor'], 'bought: seen at once');

  // in a Wing: the banner with its crest, and in the Wing page
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' }); run(0.2);
  assert.ok(heard().cmd.gear.includes('banner') && crestOk(heard().cmd.crest));
  assert.equal(ann.last('wing').mine.members[0].cmd.who, 'mechanic');
  // a newcomer's start has them, and your own as the server knows it
  const late = phone(lobby, 'Ann2'); assert.ok(late.last('start').cmds && late.last('start').commander === null);
  const g2 = createGalaxy({ seed: 1 }); g2.take(JSON.parse(JSON.stringify(gx.copy(lobby.matches))));
  assert.deepEqual(g2.cmdOf(ann.token), gx.cmdOf(ann.token), 'a copy keeps them');
  ann.say({ t: 'commander', who: 'nobody', show: true }); run(0.2);
  assert.equal(heard().cmd, undefined, 'nonsense is nobody');
});

test('fights: the team\'s battles in all systems, the Wing\'s marked, never another team\'s', () => {
  const lobby = createLobby({ seed: () => 5 }), run = (n) => { for (let i = 0; i < Math.round(n * 10); i++) lobby.step(0.1); };
  const ann = phone(lobby, 'Ann'); run(0.5);
  const m = lobby.matches.find((x) => x.seats.has(ann.token)), pid = m.seats.get(ann.token).pid, g = m.g, team = g.P(pid).team;
  ann.say({ t: 'fights' });
  assert.deepEqual([ann.last('fights').winged, ann.last('fights').list], [true, []], 'a Fledgling, no battle');
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  const mate = g.players.find((p) => p.team === team && p.id !== pid) ?? null, [foe, third] = [1, 2].map((k) => g.players.find((p) => p.team === (team + k) % 4));
  const fight = (id, list) => { g.battles.push({ id, x: id, y: 0, ms: null, t: 0, lastStand: new Set() }); for (const [p, k, n] of list) Object.assign(p.fleets[k], { ships: n, battle: id, state: 'fight', x: id, y: 0 }); };
  if (foe && third) fight(9003, [[foe, 0, 5], [third, 0, 5]]);
  const mon = g.monsters.find((q) => q.alive); Object.assign(g.P(pid).fleets[1], { ships: 8, state: 'monster', mon: mon.id, x: mon.x, y: mon.y });
  if (foe) fight(9001, [[g.P(pid), 0, 20], [foe, 1, 12]]);
  if (mate && foe) fight(9002, [[mate, 0, 9], [foe, 2, 3]]);
  ann.say({ t: 'fights' }); const { winged, list } = ann.last('fights');
  assert.equal(winged, true);
  assert.ok(!list.some((f) => f.key === 'b9003'), 'two other teams: not told');
  const own = list.find((f) => f.key === 'b9001'); if (foe) assert.deepEqual([own.me, own.wing, own.own, own.their, own.ft, own.foe, own.sys], [true, true, 20, 12, foe.team, foe.name, m.sys]);
  if (mate && foe) assert.equal(list.find((f) => f.key === 'b9002').wing, false, 'a teammate outside the Wing');
  const mo = list.find((f) => f.mon); assert.ok(mo && mo.ft === -1 && mo.their === 100 && mo.wing, JSON.stringify(mo));
  if (foe) assert.ok(list.indexOf(own) < list.indexOf(mo), 'battles against people first');
});
