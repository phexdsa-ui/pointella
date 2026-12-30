// The events (docs/lms/events.md): events.js with a Wing, friends and the mail, and through the lobby (match.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPeople } from '../lms/people.js';
import { createSocial } from '../lms/social.js';
import { createMail } from '../lms/mail.js';
import { createEvents, EVENTS, nextRanking } from '../lms/events.js';
import { openDisk } from '../lms/disk.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const T = (k) => k.toString(16).padStart(32, '0'), HOUR = 3600000;
// Ann founds Wing 1 with Bob, Cat is Ann's friend on no Wing, Dan is a stranger
async function world(calendar = []) {
  const disk = await openDisk(':memory:'); let clock = Date.UTC(2026, 11, 25, 12); const now = () => clock;
  const people = createPeople({ disk, now }), social = createSocial({ disk, people, now }), mail = createMail({ disk, people, social, now });
  const [ann, bob, cat, dan] = ['Ann', 'Bob', 'Cat', 'Dan'].map((n, i) => { people.touch(T(i + 1), n, 0); return T(i + 1); });
  let wing = [ann, bob];
  const wings = { of: (t) => (wing.includes(t) ? 1 : null), roleOf: (t) => (t === ann ? 'founder' : wing.includes(t) ? 'member' : null), members: () => wing, longTagOf: () => 'M·SKYT' };
  const make = () => createEvents({ disk, people, social, mail, wings: () => wings, placeOf: (s) => (/^C25/.test(s) ? 'Solcae C25 · 512:488' : null), now, calendar });
  const id = (t) => people.of(t).id;
  social.act(ann, { do: 'ask', who: id(cat) }); social.act(cat, { do: 'accept', who: id(ann) });
  return { disk, people, social, mail, make, events: make(), ann, bob, cat, dan, id, now, later: (ms) => { clock += ms; }, only: (...l) => { wing = l; } };
}
const mine = (v) => v.list.filter((e) => e.kind === 'wing');

test('a Wing event: made by its founder, answered, there after a restart', async () => {
  const { events, make, ann, bob, cat, now } = await world(), at = now() + HOUR, ask = { do: 'make', title: 'Hall night', at, place: 'C25 512:488', text: 'bring ore' };
  assert.match(events.act(bob, ask).why, /founder and stewards/);
  assert.match(events.act(ann, { ...ask, title: ' a ' }).why, /name/);
  for (const bad of [now(), now() + 61 * 86400000, NaN, '5']) assert.match(events.act(ann, { ...ask, at: bad }).why, /5 minutes to 60 days/);
  assert.match(events.act(ann, { ...ask, place: 'nowhere' }).why, /No such place/);
  assert.deepEqual(events.act(ann, ask).touched.sort(), [ann, bob]);
  const [e] = mine(events.view(bob)); assert.deepEqual([e.title, e.place, e.by, e.mine, e.n, e.can], ['Hall night', 'Solcae C25 · 512:488', 'Ann', null, [1, 0, 0], false]);
  assert.ok(!JSON.stringify(events.view(bob)).includes(ann), 'no key in it');
  assert.equal(mine(events.view(cat)).length, 0);
  assert.equal(events.act(cat, { do: 'answer', id: e.id, a: 'yes' }).ok, false);
  events.act(bob, { do: 'answer', id: e.id, a: 'maybe' }); events.act(bob, { do: 'answer', id: e.id, a: 'yes' });
  const [again] = mine(make().view(ann)); assert.deepEqual([again.n, again.names, again.can], [[2, 0, 0], ['Ann', 'Bob'], true]);
  for (let i = 1; i < EVENTS.open; i++) assert.ok(events.act(ann, ask).ok);
  assert.match(events.act(ann, ask).why, /At most/);
});

test('it starts: a mail to who said yes, once, not hours late; then it goes', async () => {
  const { events, make, mail, ann, bob, now, later, disk } = await world();
  events.act(ann, { do: 'make', title: 'Hall night', at: now() + HOUR, place: 'C25' }); const id = mine(events.view(bob))[0].id;
  assert.deepEqual(events.due(), []); later(HOUR);
  assert.deepEqual(events.due(), [[ann, 'Hall night']]); assert.deepEqual(make().due(), [], 'once, also over a restart');
  assert.match(mail.view(ann).list[0].text, /starts now\. Solcae C25/); assert.equal(mail.view(ann).list[0].ev, id); assert.equal(mail.view(bob).list.length, 0);
  assert.equal(mine(events.view(bob)).length, 1); later(HOUR); events.due(); assert.equal(mine(events.view(bob)).length, 0);
  assert.equal(disk.all('event').length + disk.all('answers').length + disk.all('started').length, 0);
  events.act(ann, { do: 'make', title: 'Late', at: now() + HOUR }); later(HOUR + EVENTS.late); assert.deepEqual(events.due(), []);
});

test('a friend is invited; strangers are not; the blacklist; cancelled', async () => {
  const { events, mail, social, ann, bob, cat, dan, id, now } = await world();
  events.act(ann, { do: 'make', title: 'Hall night', at: now() + HOUR, place: 'C25' }); const ev = mine(events.view(ann))[0].id;
  assert.match(events.act(ann, { do: 'invite', id: ev, who: id(dan) }).why, /friends only/);
  assert.ok(events.act(ann, { do: 'invite', id: ev, who: id(cat) }).ok); assert.match(events.act(ann, { do: 'invite', id: ev, who: id(cat) }).why, /knows/);
  const [x] = mail.view(cat).list; assert.deepEqual([x.name, x.ev], ['Ann', ev]); assert.match(x.text, /Come to "Hall night"/);
  assert.ok(events.act(cat, { do: 'answer', id: ev, a: 'maybe' }).ok); assert.equal(mine(events.view(cat))[0].can, false);
  assert.equal(events.act(cat, { do: 'cancel', id: ev }).ok, false); assert.equal(events.act(bob, { do: 'cancel', id: ev }).ok, false);
  social.act(bob, { do: 'block', who: id(ann) }); assert.equal(mine(events.view(bob)).length, 0, 'not from someone I blocked');
  assert.ok(events.act(ann, { do: 'cancel', id: ev }).ok); assert.match(mail.view(cat).list[0].text, /cancelled/); assert.equal(mine(events.view(cat)).length, 0);
});

test('for everybody, and the weekly ranking', async () => {
  const at = Date.UTC(2026, 11, 26, 18), { events, mail, dan, cat, ann, id, later, now } = await world([{ id: 'xmas', at, end: at + HOUR, title: 'Big Rift', text: 'all in', aerie: true }]);
  const v = events.view(dan); assert.deepEqual(v.list.map((e) => e.kind), ['all', 'rank']); assert.equal(v.list[0].aerie, true); assert.equal(v.leads, false);
  assert.equal(new Date(v.list[1].at).toISOString(), '2026-12-28T00:00:00.000Z'); assert.equal(nextRanking(v.list[1].at) - v.list[1].at, 7 * 86400000);
  events.act(dan, { do: 'answer', id: 'all:xmas', a: 'yes' });
  assert.ok(events.act(ann, { do: 'invite', id: 'all:xmas', who: id(cat) }).ok); assert.equal(events.act(ann, { do: 'invite', id: 'all:xmas', who: id(cat) }).ok, false);
  assert.equal(events.act(dan, { do: 'cancel', id: 'all:xmas' }).ok, false);
  later(at - now()); assert.deepEqual(events.due(), [[dan, 'Big Rift']]); assert.equal(mail.view(dan).list[0].title, 'Big Rift');
});

test('someone deleted, a Wing gone: nothing of theirs stays', async () => {
  const { events, ann, bob, id, now, disk, only } = await world();
  events.act(ann, { do: 'make', title: 'Hall night', at: now() + HOUR }); const ev = mine(events.view(ann))[0].id; events.act(bob, { do: 'answer', id: ev, a: 'yes' });
  events.erase(id(bob)); assert.deepEqual(mine(events.view(ann))[0].n, [1, 0, 0]);
  events.erase(id(ann)); assert.equal(disk.all('event').length, 0);
  events.act(ann, { do: 'make', title: 'Hall night', at: now() + HOUR }); only(); events.due(); assert.equal(disk.all('event').length, 0);
});

function phone(lobby, hello = {}) {
  const p = { got: [], last: (k) => p.got.findLast((m) => m.t === k) };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close(); p.say({ t: 'hello', v: VERSION, ...hello }); return p;
}

test('through the lobby: only with a disk, the place checked, the Wing told, a mail when it starts', async () => {
  const bare = phone(createLobby({ seed: () => 5, disk: null })); bare.say({ t: 'calendar' }); assert.equal(bare.last('calendar').kept, false);
  let clock = Date.now();
  // by its kind, not the first of the list: on a Sunday after 23:00 UTC the weekly Wing ranking comes before it
  const wingDate = (p) => p.last('calendar').list.find((e) => e.kind === 'wing');
  const lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), news: [], calendar: [], now: () => clock }), [ann, bob] = [phone(lobby), phone(lobby)];
  ann.say({ t: 'galaxy', name: 'Ann', team: 0 }); bob.say({ t: 'galaxy', name: 'Bob', team: 0 });
  const make = { t: 'calendar', do: 'make', title: 'Hall night', at: clock + HOUR, place: 'c00 512:488' };
  ann.say(make); assert.match(ann.last('no').why, /founder/);
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' }); bob.say({ t: 'wing', do: 'apply', id: 1 }); ann.say({ t: 'people' });
  ann.say({ t: 'wing', do: 'accept', who: ann.last('people').met[0].id });
  ann.say({ ...make, place: '512:488' }); assert.match(ann.last('no').why, /No such place/);
  ann.say(make); assert.equal(ann.last('calendar').done, 'make'); assert.match(wingDate(bob).place, /C00 · 512:488$/); assert.equal(bob.last('calendar').done, undefined);
  bob.say({ t: 'calendar', do: 'answer', id: wingDate(bob).id, a: 'yes' }); assert.deepEqual(wingDate(ann).n, [2, 0, 0]);
  clock += HOUR; lobby.step(6); assert.equal(bob.last('mail').got.starts, 'Hall night');
});
