// A Wing's notices (docs/lms/wings.md, "Notices"): notices.js with a Wing and the mail, weekly events and the reminder before one
// (events.js), and through the lobby (match.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPeople } from '../lms/people.js';
import { createSocial } from '../lms/social.js';
import { createMail, MAIL } from '../lms/mail.js';
import { createEvents } from '../lms/events.js';
import { createNotices, NOTICE, nextTime } from '../lms/notices.js';
import { openDisk } from '../lms/disk.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const T = (k) => k.toString(16).padStart(32, '0'), HOUR = 3600000, DAY = 24 * HOUR;
// Ann founds the Wing, Bob is a steward, Cat and Dan are members, Eve is in none; it is Friday, noon UTC
async function world() {
  const disk = await openDisk(':memory:'); let clock = Date.UTC(2026, 11, 25, 12); const now = () => clock, here = new Set();
  const people = createPeople({ disk, now }), social = createSocial({ disk, people, now });
  const [ann, bob, cat, dan, eve] = ['Ann', 'Bob', 'Cat', 'Dan', 'Eve'].map((n, i) => { people.touch(T(i + 1), n, 0); return T(i + 1); });
  const wing = [ann, bob, cat, dan], wings = { of: (t) => (wing.includes(t) ? 1 : null), roleOf: (t) => (t === ann ? 'founder' : t === bob ? 'steward' : wing.includes(t) ? 'member' : null), members: () => wing, longTagOf: () => 'M·SKYT' };
  let notices; const mail = createMail({ disk, people, social, now, notice: (t, id) => notices.card(t, id), onRead: (id, nid) => notices.read(id, nid) });
  const make = () => createNotices({ disk, people, social, mail, wings: () => wings, placeOf: (s) => (/^C25/.test(s) ? 'Solcae C25 · 512:488' : null), here: (t) => here.has(t), now });
  notices = make();
  const events = createEvents({ disk, people, social, mail, wings: () => wings, now });
  return { disk, people, social, mail, make, events, notices, ann, bob, cat, dan, eve, here, now, wing, id: (t) => people.of(t).id, later: (ms) => { clock += ms; }, got: (t) => mail.view(t).list.filter((x) => x.kind === 'notice') };
}

test('at once: a mail to everybody, read by, answers counted, there after a restart', async () => {
  const { notices, make, mail, ann, bob, cat, dan, eve, got } = await world(), ask = { do: 'make', text: 'Who comes tonight?', answer: 'yesno' };
  assert.match(notices.act(cat, ask).why, /founder and stewards/); assert.match(notices.act(eve, ask).why, /founder and stewards/);
  assert.match(notices.act(ann, { ...ask, text: '  ' }).why, /Write something/);
  const r = notices.act(ann, ask); assert.deepEqual(r.mailed.sort(), [bob, cat, dan]); assert.equal(got(ann).length, 0);
  const [x] = got(cat); assert.deepEqual([x.text, x.name, x.tag, x.notice.options.length, x.notice.n], ['Who comes tonight?', 'Ann', 'M·SKYT', 0, [0, 0]]);
  mail.act(cat, { do: 'read', n: x.n }); mail.act(cat, { do: 'read', n: x.n });
  for (const a of [1, 0]) assert.ok(notices.act(cat, { do: 'answer', id: x.nid, a }).ok);
  assert.ok(notices.act(ann, { do: 'answer', id: x.nid, a: 0 }).ok, 'who wrote it answers too');
  for (const a of [2, -1, 'yes', 0.5]) assert.equal(notices.act(cat, { do: 'answer', id: x.nid, a }).ok, false);
  assert.equal(notices.act(eve, { do: 'answer', id: x.nid, a: 0 }).ok, false); assert.equal(notices.view(eve).list.length, 0);
  const [n] = make().view(bob).list; assert.deepEqual([n.read, n.sent, n.n, n.mine, n.can, n.next], [1, 3, [2, 0], null, true, null]);
  assert.ok(!JSON.stringify(notices.view(cat)).includes(ann), 'no key in it');
  for (let i = 1; i < MAIL.wings; i++) assert.ok(notices.act(ann, ask).ok);
  assert.match(notices.act(ann, ask).why, /mails a day/); assert.match(mail.wing(ann, 'T', [bob], 'hi').why, /mails a day/, 'one count for both');
});

test('on chosen days until the last one: a repeat replaces the last mail, answers start anew', async () => {
  const { notices, ann, bob, cat, now, later, got } = await world(), at = Date.UTC(2026, 11, 25, 20);   // Friday evening; days Tuesday, Thursday
  assert.match(notices.act(ann, { do: 'make', text: 'Hunt', at, days: [1, 3] }).why, /last day/);
  assert.match(notices.act(ann, { do: 'make', text: 'Hunt', at, days: [1, 3], until: at + DAY }).why, /None of its days/);
  assert.ok(notices.act(ann, { do: 'make', text: 'Hunt', at, days: [3, 1, 1], until: Date.UTC(2027, 0, 5, 23), answer: 'yesno' }).ok);
  const list = () => notices.view(bob).list; assert.deepEqual(list()[0].times.map((t) => new Date(t).toISOString().slice(0, 13)), ['2026-12-29T20', '2026-12-31T20']);
  assert.deepEqual(notices.due().mailed, []); later(list()[0].next - now()); assert.equal(notices.due().mailed.length, 3); assert.deepEqual(notices.due().mailed, [], 'once');
  const first = got(cat)[0]; notices.act(cat, { do: 'answer', id: first.nid, a: 0 }); assert.deepEqual(list()[0].n, [1, 0]);
  later(2 * DAY); notices.due(); assert.equal(got(cat).length, 1); assert.notEqual(got(cat)[0].n, first.n); assert.deepEqual([list()[0].n, list()[0].mine], [[0, 0], null]);
  later(5 * DAY); notices.due(); assert.equal(list()[0].next, null, 'Tuesday the 5th was its last'); later(NOTICE.stays + 1); notices.due(); assert.equal(list().length, 0);
});

test('the days are those of who writes it', () => {
  // Monday 23:30 in New York (five hours behind) is Tuesday in UTC
  const first = Date.UTC(2027, 0, 5, 4, 30), n = { first, days: [0], tz: 300, until: first + 30 * DAY };
  assert.equal(nextTime(n, first - 1), first); assert.equal(nextTime(n, first), first + 7 * DAY); assert.equal(nextTime({ ...n, until: first + DAY }, first), null);
});

test('only the stewards, only who is away, not who mutes repeats or blocked the writer; the server asleep', async () => {
  const { notices, social, mail, people, ann, bob, cat, dan, here, id, now, later, got } = await world();
  notices.act(ann, { do: 'make', text: 'for stewards', to: 'stewards' }); assert.deepEqual([bob, cat].map((t) => got(t).length), [1, 0]); assert.equal(notices.view(cat).list.length, 0);
  later(4 * DAY); people.touch(dan); here.add(bob);
  assert.deepEqual(notices.act(ann, { do: 'make', text: 'come back', to: 'away' }).mailed, [cat], 'Dan played, Bob plays now');
  assert.ok(now() - people.of(cat).seen > NOTICE.away, 'a mail to somebody does not make them seen');
  social.act(dan, { do: 'block', who: id(ann) }); notices.act(cat, { do: 'mute', on: true }); assert.equal(notices.view(cat).muted, true);
  notices.act(ann, { do: 'make', text: 'daily', at: now() + HOUR, days: [0, 1, 2, 3, 4, 5, 6], until: now() + 30 * DAY });
  later(HOUR); assert.deepEqual(notices.due().mailed.map((x) => x[0]), [bob]);
  later(DAY + 3 * HOUR); assert.deepEqual(notices.due().mailed, [], 'three hours late: the next one is soon enough'); later(21 * HOUR); assert.equal(notices.due().mailed.length, 1);
  notices.act(cat, { do: 'mute', on: false }); assert.equal(notices.view(cat).muted, false); assert.ok(mail.view(bob).list.length);
});

test('a vote, a place, five at a time, stopped, and a person gone', async () => {
  const { notices, disk, ann, bob, cat, id, now, got } = await world(), day = { days: [0], at: now(), until: now() + 30 * DAY };
  assert.match(notices.act(ann, { do: 'make', text: 'Where?', answer: 'vote', options: ['Core', ' '] }).why, /two choices/);
  notices.act(ann, { do: 'make', text: 'Where?', answer: 'vote', options: ['Core', 'Rim\n\n', 'Core', 'Maw', 'x', 'y'] }); assert.deepEqual(got(cat)[0].notice.options, ['Core', 'Rim', 'Maw']);
  assert.match(notices.act(ann, { do: 'make', text: 'Here', answer: 'place', place: 'nowhere' }).why, /No such place/);
  for (let i = 0; i < NOTICE.running; i++) assert.ok(notices.act(bob, { do: 'make', text: `n${i}`, answer: 'place', place: 'C25', ...day }).ok);
  assert.match(notices.act(ann, { do: 'make', text: 'more', ...day }).why, /At most 5/);
  const n = notices.view(cat).list.find((x) => x.text === 'n0'); assert.equal(n.place, 'Solcae C25 · 512:488');
  assert.equal(notices.act(cat, { do: 'stop', id: n.id }).ok, false); assert.ok(notices.act(ann, { do: 'stop', id: n.id }).ok); assert.ok(notices.act(ann, { do: 'make', text: 'more', ...day }).ok);
  for (const bad of [{ days: [7] }, { days: ['x'] }, { to: 'enemies' }, { answer: 'odd' }, { at: now() + 61 * DAY }, { tz: 5000 }]) assert.equal(notices.act(ann, { do: 'make', text: 'a', ...day, ...bad }).ok, false);
  notices.act(cat, { do: 'answer', id: got(cat)[0].nid, a: 1 }); notices.erase(id(cat)); assert.ok(!JSON.stringify(disk.all('notice')).includes(id(cat)));
  notices.erase(id(bob)); assert.deepEqual(notices.view(ann).list.map((x) => x.by), ['Ann', 'Ann']);
});

test('an event every week, and a word half an hour before', async () => {
  const { events, mail, ann, bob, now, later } = await world(); const at = now() + 2 * HOUR, mine = () => events.view(bob).list.filter((e) => e.kind === 'wing');
  events.act(ann, { do: 'make', title: 'Core fight', at, weekly: true }); events.act(bob, { do: 'answer', id: mine()[0].id, a: 'maybe' });
  later(1.5 * HOUR); assert.deepEqual(events.due().sort(), [[ann, 'Core fight', true], [bob, 'Core fight', true]].sort()); assert.deepEqual(events.due(), []);
  assert.match(mail.view(bob).list[0].text, /half an hour/); later(HOUR / 2); assert.deepEqual(events.due(), [[ann, 'Core fight']]);
  later(HOUR); events.due(); assert.deepEqual([mine().length, mine()[0].at, mine()[0].n, mine()[0].weekly, events.again.length], [1, at + 7 * DAY, [1, 0, 0].map(() => 0), true, 4]);
});

test('through the lobby: a notice reaches the Wing, its page has who plays and the power', async () => {
  const disk = await openDisk(':memory:'), lobby = createLobby({ seed: () => 5, disk, news: [] });
  const phone = (name) => { const p = { got: [] }; const c = lobby.connect((s) => { const m = JSON.parse(s); p.got.push(m); if (m.t === 'welcome') p.token = m.token; }); p.say = (m) => c.message(JSON.stringify(m)); p.last = (k) => p.got.findLast((m) => m.t === k); p.close = () => c.close(); p.say({ t: 'hello', v: VERSION }); p.say({ t: 'galaxy', name, team: 1 }); return p; };
  const ann = phone('Ann'), bob = phone('Bob'); lobby.step(0.1);
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' }); const wid = ann.last('wing').mine.id; bob.say({ t: 'wing', do: 'apply', id: wid }); ann.say({ t: 'wing', do: 'accept', who: ann.last('wing').mine.apps[0].who });
  const m = ann.last('wing').mine; assert.equal(m.online, 2); assert.ok(m.power >= 400, `power ${m.power}`); assert.equal(m.place, 0); assert.ok(m.since > 0);
  ann.say({ t: 'notices', do: 'make', text: 'Hunt tonight', answer: 'yesno' }); assert.equal(ann.last('notices').done, 'make');
  const x = bob.last('mail').list.find((y) => y.kind === 'notice'); assert.equal(x.text, 'Hunt tonight'); assert.match(bob.last('mail').got.name, /SKYT\] Ann/);
  bob.say({ t: 'mail', do: 'read', n: x.n }); assert.equal(ann.last('notices').list[0].read, 1); bob.say({ t: 'notices', do: 'answer', id: x.nid, a: 0 }); assert.deepEqual(ann.last('notices').list[0].n, [1, 0]); assert.equal(bob.last('mail').list.find((y) => y.nid === x.nid).notice.mine, 0);
  bob.say({ t: 'notices', do: 'make', text: 'no' }); assert.match(bob.last('no').why, /founder/);
  bob.close(); ann.say({ t: 'wing' }); assert.equal(ann.last('wing').mine.online, 1);
});
