// The mail (docs/lms/mail.md): mail.js, and through the lobby (match.js): letters, the Wing's mail, what happened while
// you were away, news, the limits, the blacklist, and everything of a person deleted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPeople } from '../lms/people.js';
import { createSocial } from '../lms/social.js';
import { createMail, cleanMail, MAIL } from '../lms/mail.js';
import { PAGE } from '../lms/chains.js';
import { createGroups, GROUPS } from '../lms/groups.js';
import { openDisk } from '../lms/disk.js';
import { createLobby } from '../lms/match.js';
import { NEWS } from '../../games/lms/calendar.js';
import { VERSION } from '../../games/lms/sync.js';

const T = (k) => k.toString(16).padStart(32, '0'), DAY = 86400000;
async function world(news = []) {
  const disk = await openDisk(':memory:'); let clock = 1e12; const now = () => clock;
  const people = createPeople({ disk, now }), social = createSocial({ disk, people, now }), make = () => createMail({ disk, people, social, now, news });
  const [ann, bob, cat] = ['Ann', 'Bob', 'Cat'].map((n, i) => { people.touch(T(i + 1), n, 0); return T(i + 1); });
  return { disk, now, people, social, make, mail: make(), ann, bob, cat, id: (t) => people.of(t).id, later: (ms) => { clock += ms; }, befriend(a, b) { social.act(a, { do: 'ask', who: people.of(b).id }); social.act(b, { do: 'accept', who: people.of(a).id }); } };
}

const with_ = (mail, me, who) => mail.chains.open(me, who)?.lines.map((x) => [x.me, x.text]);
test('a letter: cleaned, into one chain on both sides, unread, seen; each side deletes its own; there after a restart', async () => {
  const { mail, make, ann, bob, id } = await world(), [A, B] = [id(ann), id(bob)];
  assert.equal(cleanMail('  a\u0000b\r\nc\n\n\n\nd  '), 'ab\nc\n\nd'); assert.equal(cleanMail('x'.repeat(900)).length, MAIL.text);
  assert.equal(mail.send(ann, B, '  ').why, 'Write something first');
  assert.equal(mail.send(ann, B, 'Meet at C25 512:488', { re: 'where\nare you' }).to, bob); mail.send(bob, A, 'coming'); mail.send(ann, B, 'good');
  assert.equal(mail.view(bob).list.length, 0, 'not in the box'); assert.equal(mail.chains.list(B).length, 1, 'one chain');
  const [c] = mail.chains.list(B); assert.deepEqual([c.name, c.who, c.last.text, c.last.me, c.unread], ['Ann', A, 'good', false, 1], 'writing back is having read');
  assert.deepEqual(with_(mail, B, A), [[false, 'Meet at C25 512:488'], [true, 'coming'], [false, 'good']]); assert.equal(mail.chains.open(B, A).lines[0].re, 'where are you');
  assert.ok(!JSON.stringify([mail.chains.list(B), mail.chains.open(B, A)]).includes(ann), 'no key in it');
  mail.chains.seen(B, A); const again = make(); assert.equal(again.chains.list(B)[0].unread, 0); assert.equal(again.chains.open(A, B).lines.length, 3);
  again.chains.del(B, A); const third = make(); assert.deepEqual([third.chains.list(B).length, third.chains.list(A).length], [0, 1], 'theirs stays');
});

test('a chain has no end: a year later all is there, in parts', async () => {
  const { mail, make, ann, bob, id, later } = await world();
  for (let i = 1; i <= PAGE + 20; i++) { assert.ok(mail.send(ann, id(bob), `n${i}`, { near: true }).ok); later(3600000 / MAIL.friends); }
  later(400 * DAY); mail.sweep(); const m = make(), c = m.chains.open(id(bob), id(ann));
  assert.deepEqual([c.lines.length, c.lines[0].text, c.more], [PAGE, 'n21', true]);
  const o = m.chains.open(id(bob), id(ann), c.lines[0].n); assert.deepEqual([o.lines.length, o.lines[0].text, o.more], [20, 'n1', false]);
});

test('letters from before the chains move into them, an invitation stays a mail', async () => {
  const { disk, make, ann, bob, id } = await world(), [A, B] = [id(ann), id(bob)], at = 1e12 - DAY, put = (n, x) => disk.put('mail', `${B}:${n}`, { n, at: at + n, read: false, kept: false, kind: 'player', from: A, name: 'Ann', text: `t${n}`, ...x });
  put(2, { re: 'hm' }); put(1, { read: true }); put(3, { ev: 'e1', title: 'Hall night' });
  const m = make(); assert.deepEqual(with_(m, B, A), [[false, 't1'], [false, 't2']]); assert.equal(m.chains.list(B)[0].unread, 1); assert.equal(m.chains.open(B, A).lines[0].at, at + 1);
  assert.deepEqual(m.view(bob).list.map((x) => x.text), ['t3']); assert.equal(make().chains.open(B, A).lines.length, 2, 'once');
});

test('limits: strangers 3 an hour, friends and Wing more; friends only; the blacklist without a word', async () => {
  const w_ = await world(), { mail, social, ann, bob, cat, id, later, befriend } = w_;
  const dan = T(9); w_.people.touch(dan, 'Dan', 0); mail.send(dan, id(ann), 'hello'); for (let i = 0; i < MAIL.strangers + 1; i++) assert.ok(mail.send(ann, id(dan), 'an answer').ok, 'who wrote to you gets an answer');
  for (let i = 0; i < MAIL.strangers; i++) assert.ok(mail.send(ann, id(i % 2 ? bob : cat), `n${i}`).ok);
  assert.match(mail.send(ann, id(bob), 'x').why, /not your friends/);
  assert.ok(mail.send(ann, id(bob), 'Wing', { near: true }).ok);
  later(3600000); assert.ok(mail.send(ann, id(bob), 'x').ok);
  mail.act(bob, { do: 'only', on: true }); assert.match(mail.send(ann, id(bob), 'x').why, /friends and their Wing only/);
  befriend(ann, bob); assert.ok(mail.send(ann, id(bob), 'friend').ok);
  const n = mail.chains.open(id(bob), id(ann)).lines.length;
  social.act(bob, { do: 'block', who: id(ann) }); mail.act(bob, { do: 'only', on: false });
  assert.deepEqual(mail.send(ann, id(bob), 'hey'), { ok: true, to: null }); assert.equal(mail.chains.open(id(bob), id(ann)).lines.length, n); assert.equal(mail.chains.open(id(ann), id(bob)).lines.at(-1).text, 'hey', 'it looks sent');
  assert.match(mail.send(bob, id(ann), 'x').why, /unblock/);
});

test('a full box drops the oldest, kept ones stay; every mail has its time', async () => {
  const { mail, ann, bob, id, later, disk } = await world(), note = (text) => mail.event(id(bob), { id: 'e', title: 'Hall' }, text);
  for (let i = 0; i < MAIL.box; i++) { assert.ok(note(`n${i}`)); later(1000); }
  const first = mail.view(bob).list.at(-1); mail.act(bob, { do: 'keep', n: first.n, on: true }); note('last');
  const texts = mail.view(bob).list.map((x) => x.text); assert.equal(texts.length, MAIL.box);
  assert.ok(texts.includes('n0') && !texts.includes('n1') && texts[0] === 'last');
  for (const x of mail.view(bob).list) mail.act(bob, { do: 'keep', n: x.n, on: true }); assert.equal(note('x'), false, 'all kept: full');
  for (const x of mail.view(bob).list.slice(1)) mail.act(bob, { do: 'keep', n: x.n, on: false });
  assert.equal(mail.view(bob).list.at(-1).until - mail.view(bob).list.at(-1).at, MAIL.life.event * DAY);
  later(8 * DAY); mail.sweep(); assert.equal(disk.all('mail').length, 1, 'events 7 days');
  later(90 * DAY); mail.sweep(); assert.equal(disk.all('mail').length, 0, 'a kept one 90 days');
});

test('the repair card: one, with what needs it now, gone by itself when nothing does', async () => {
  let need = [{ id: 1 }, { id: 2 }]; const w = await world(), mail = createMail({ disk: w.disk, people: w.people, social: w.social, now: w.now, things: () => need });
  mail.worn(w.bob); mail.worn(w.bob); const v = mail.view(w.bob); assert.deepEqual([v.list.length, v.unread, v.list[0].things.length], [1, 1, 2]);
  need = []; assert.equal(mail.view(w.bob).list.length, 0); assert.equal(w.disk.all('mail').length, 0);
  need = [{ id: 1 }]; mail.worn(w.bob); w.later(4 * DAY); assert.equal(mail.view(w.bob).list.length, 0, '3 days');
});

test('while you were away: lines gather in one mail until it is read; news for everyone', async () => {
  const at = 1e12, { mail, ann, later } = await world([{ id: 'a', at, title: 'Hello', text: 'News' }, { id: 'b', at: at + DAY, title: 'Later', text: 'x' }]);
  mail.report(ann, 'one'); mail.report(ann, 'two');
  let v = mail.view(ann); assert.deepEqual(v.list.find((x) => x.kind === 'report').lines.map((l) => l[1]), ['one', 'two']); assert.equal(v.unread, 2);
  mail.act(ann, { do: 'read', n: v.list.find((x) => x.kind === 'report').n }); mail.report(ann, 'three');
  mail.act(ann, { do: 'read', n: 'news:a' });
  v = mail.view(ann); assert.equal(v.list.filter((x) => x.kind === 'report').length, 2); assert.equal(v.unread, 1);
  mail.act(ann, { do: 'del', n: 'news:a' }); assert.ok(!mail.view(ann).list.some((x) => x.kind === 'news'));
  later(DAY); assert.deepEqual(mail.view(ann).list.filter((x) => x.kind === 'news').map((x) => x.title), ['Later'], 'only from its time on');
});

test('the written news: ids once, short enough', () => {
  assert.equal(new Set(NEWS.map((x) => x.id)).size, NEWS.length);
  for (const x of NEWS) { assert.match(x.id, /^[a-z0-9-]+$/); assert.ok(Number.isFinite(x.at) && x.title.length <= 40 && x.text.length <= MAIL.text, x.id); }
});

function phone(lobby, hello = {}) {
  const p = { got: [], last: (k) => p.got.findLast((m) => m.t === k) };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close(); p.say({ t: 'hello', v: VERSION, ...hello }); return p;
}
test('through the lobby: a letter, the Wing\'s mail, a lost building while away', async () => {
  const lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), news: [] }), gx = lobby.galaxy;
  const [ann, bob] = [phone(lobby), phone(lobby)];
  ann.say({ t: 'galaxy', name: 'Ann', team: 0 }); bob.say({ t: 'galaxy', name: 'Bob', team: 0 });
  ann.say({ t: 'people' }); const who = ann.last('people').met[0].id; bob.say({ t: 'me' });
  ann.say({ t: 'mail', do: 'send', name: `Bob #${bob.last('me').no}`, text: 'hi' });
  assert.equal(ann.last('mailed').to, 'Bob'); assert.deepEqual([bob.last('chains').list[0].unread, bob.last('chains').got.name], [1, 'Ann']);
  bob.say({ t: 'chains', do: 'open', who: bob.last('chains').list[0].who }); assert.deepEqual([bob.last('chain').chain.lines[0].text, bob.last('chains').list[0].unread, ann.last('chains').list[0].last.me], ['hi', 0, true]);
  bob.say({ t: 'mail', do: 'wing', text: 'x' }); assert.match(bob.last('no').why, /founder/);
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' }); bob.say({ t: 'wing', do: 'apply', id: 1 });
  bob.close(); ann.say({ t: 'wing', do: 'accept', who }); ann.say({ t: 'mail', do: 'wing', text: 'Meet at the Heart' });
  const m = lobby.matches.find((x) => x.sys === gx.gal.homes[0]);
  gx.builder(m.sys, 77, bob.token); m.g.events.push({ T: m.g.T + 0.01, type: 'structLost', id: 77, kind: 'drill', team: 0, pid: 0, x: 100, y: 100 }); lobby.step(0.1);
  const back = phone(lobby, { token: bob.token }), list = back.last('mail').list;
  const lines = list.find((x) => x.kind === 'report').lines.map((l) => l[1]);
  assert.match(lines[0], /You are in the Wing \[M·SKYT\]/); assert.match(lines[1], /Pirates destroyed your .* M01 · \d{3}:\d{3}/); assert.equal(lines.length, 2, 'once');
  assert.deepEqual([list.find((x) => x.kind === 'wing').tag, list.find((x) => x.kind === 'wing').text], ['M·SKYT', 'Meet at the Heart']);
});

test('delete my data: nothing of the person is left, in lists, mails, the Wing, or a phone\'s copy', async () => {
  const seal = { seal: (o) => JSON.stringify(o), unseal: (s) => JSON.parse(s) }, disk = await openDisk(':memory:');
  const lobby = createLobby({ seed: () => 5, disk, news: [], ...seal }), gx = lobby.galaxy;
  const [ann, bob] = [phone(lobby), phone(lobby)];
  ann.say({ t: 'galaxy', name: 'Annabel', team: 0 }); bob.say({ t: 'galaxy', name: 'Bob', team: 0 });
  bob.say({ t: 'people' }); const who = bob.last('people').met[0].id;
  bob.say({ t: 'people', do: 'ask', who }); ann.say({ t: 'people', do: 'accept', who: ann.last('people').asks[0].id });
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' }); ann.say({ t: 'mail', do: 'send', who: ann.last('people').friends[0].id, text: 'hi' }); ann.say({ t: 'code' });
  const copy = gx.copy(lobby.matches);
  ann.say({ t: 'erase' }); assert.equal(ann.last('erased'), undefined, 'not without sure');
  ann.say({ t: 'erase', sure: true }); assert.ok(ann.last('erased'));
  bob.say({ t: 'people' }); bob.say({ t: 'chains' });
  assert.equal(bob.last('people').friends.length, 0); assert.equal(bob.last('chains').list[0].name, 'Someone who left');
  const rest = ['people', 'social', 'mail', 'mailbox', 'chain', 'chainline', 'galaxy'].flatMap((k) => disk.all(k)); const text = JSON.stringify(rest);
  assert.ok(!text.includes(ann.token) && !text.includes(who), 'neither key nor id'); assert.equal(gx.wings.size, 0);
  gx.take(JSON.parse(JSON.stringify(copy))); // the lobby cleans copies first (people.renewed): through a hello
  const next = createLobby({ seed: () => 5, disk, news: [], ...seal }), old = phone(next, { gal: gx.seed, galAt: Date.now() + 1e6 });
  old.say({ t: 'galcopy', data: seal.seal(copy) }); assert.ok(!next.galaxy.people.has(ann.token)); assert.equal(next.galaxy.wings.of(ann.token), null);
  assert.notEqual(phone(next, { token: ann.token }).token, ann.token, 'the old key is a stranger');
});

// ---------- group chats (groups.js) ----------
async function circle() {
  const w = await world(), make = (more = {}) => createGroups({ disk: w.disk, people: w.people, social: w.social, now: w.now, mates: () => [], ...more });
  w.befriend(w.ann, w.bob); return { ...w, makeGroups: make, groups: make() };
}
test('a group: friends and the Wing only, what is said, unread, after a restart, the head goes on', async () => {
  const { groups, makeGroups, ann, bob, cat, id, befriend } = await circle();
  assert.match(groups.act(ann, { do: 'make', name: ' ', who: [id(bob)] }).why, /name/); assert.match(groups.act(ann, { do: 'make', name: 'Raid', who: [] }).why, /Tick/);
  assert.match(groups.act(ann, { do: 'make', name: 'Raid', who: [id(cat)] }).why, /None/, 'a stranger does not come in');
  const r = groups.act(ann, { do: 'make', name: 'Heart\u0000 raid, 19:00', who: [id(bob), id(cat)] });
  assert.ok(r.ok && r.said === '1 could not come in'); assert.deepEqual(new Set(r.touched), new Set([ann, bob]));
  const g = r.g; assert.equal(groups.act(cat, { do: 'say', g, text: 'x' }).ok, false); assert.equal(groups.open(cat, g), null);
  assert.deepEqual(new Set(groups.act(ann, { do: 'say', g, text: 'who\ncomes?' }).touched), new Set([ann, bob]));
  assert.deepEqual([groups.list(bob)[0].unread, groups.list(bob)[0].last.text, groups.list(ann)[0].unread, groups.list(ann)[0].last.name], [1, 'who comes?', 0, 'You']);
  groups.act(bob, { do: 'seen', g }); const again = makeGroups();
  assert.equal(again.list(bob)[0].unread, 0); assert.deepEqual(again.open(bob, g).lines.map((x) => [x.name, x.me]), [['Ann', false]]);
  assert.ok(!JSON.stringify([again.open(bob, g), again.list(bob), again.wing(bob)]).includes(ann), 'no key in it');
  assert.match(again.act(bob, { do: 'set', g, name: 'Mine', who: [] }).why, /leads/);
  befriend(ann, cat); assert.ok(again.act(ann, { do: 'set', g, name: 'Raid', who: [id(bob), id(cat)] }).ok);
  assert.deepEqual([again.open(cat, g).people.length, again.list(cat)[0].unread], [3, 0]);
  again.act(ann, { do: 'leave', g }); assert.equal(again.open(bob, g).head, true, 'the next in line leads'); assert.equal(again.open(ann, g), null);
  again.act(bob, { do: 'set', g, name: 'Raid', who: [] }); assert.equal(again.open(cat, g), null, 'taken out');
});
test('a group: blocked people are not heard, limits, 30 days, the last one out, a person deleted', async () => {
  const { groups, disk, social, ann, bob, id, later } = await circle();
  const { g } = groups.act(ann, { do: 'make', name: 'Two', who: [id(bob)] });
  for (let i = 0; i < GROUPS.minute; i++) assert.ok(groups.act(ann, { do: 'say', g, text: `n${i}` }).ok);
  assert.match(groups.act(ann, { do: 'say', g, text: 'x' }).why, /Slow down/);
  social.act(bob, { do: 'block', who: id(ann) }); later(60000);
  assert.deepEqual(groups.act(ann, { do: 'say', g, text: 'hey' }).touched, [ann]); assert.deepEqual([groups.open(bob, g).lines.length, groups.list(bob)[0].last], [0, null]);
  for (let k = 0; k < 6; k++) { for (let i = 0; i < GROUPS.minute; i++) groups.act(ann, { do: 'say', g, text: `m${k}` }); later(60000); }
  assert.equal(groups.open(ann, g).lines.length, GROUPS.lines); assert.equal(disk.all('groupline').length, GROUPS.lines);
  groups.erase(id(ann)); assert.ok(!JSON.stringify([disk.all('group'), disk.all('groupline')]).includes(id(ann))); assert.ok(!JSON.stringify(disk.all('groupline')).includes('Ann'));
  later(31 * DAY); groups.sweep(); assert.equal(disk.all('groupline').length, 0);
  groups.act(bob, { do: 'leave', g }); assert.equal(disk.all('group').length, 0);
});
test('delete read: read mails go, kept and new ones stay', async () => {
  const { mail, bob, id } = await world([{ id: 'a', at: 1e12, title: 'Hello', text: 'x' }]);
  for (const x of ['one', 'two', 'three']) mail.event(id(bob), { id: 'e', title: 'Hall' }, x);
  const by = (t) => mail.view(bob).list.find((x) => x.text === t).n; mail.act(bob, { do: 'read', n: by('one') }); mail.act(bob, { do: 'read', n: by('two') }); mail.act(bob, { do: 'keep', n: by('two'), on: true }); mail.act(bob, { do: 'read', n: 'news:a' });
  assert.ok(mail.act(bob, { do: 'tidy' }).ok); assert.deepEqual(mail.view(bob).list.map((x) => x.text), ['three', 'two']);
});
test('groups through the lobby: made, heard at once, unread for who looks elsewhere', async () => {
  const lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), news: [] }), [ann, bob] = [phone(lobby), phone(lobby)];
  ann.say({ t: 'galaxy', name: 'Ann', team: 0 }); bob.say({ t: 'galaxy', name: 'Bob', team: 0 });
  ann.say({ t: 'people' }); const who = ann.last('people').met[0].id; ann.say({ t: 'people', do: 'ask', who }); bob.say({ t: 'people', do: 'accept', who: bob.last('people').asks[0].id });
  ann.say({ t: 'groups', do: 'make', name: 'Raid', who: [who] }); const g = ann.last('groups').g;
  assert.deepEqual([ann.last('groups').done, ann.last('group').group.head, bob.last('groups').list[0].name], ['make', true, 'Raid']);
  ann.say({ t: 'groups', do: 'say', g, text: 'hi' }); assert.deepEqual([bob.last('groupline').line.text, bob.last('groupline').line.me, ann.last('groupline').line.me], ['hi', false, true]);
  bob.say({ t: 'groups' }); assert.equal(bob.last('groups').list[0].unread, 1); bob.say({ t: 'groups', do: 'open', g }); assert.deepEqual([bob.last('groups').list[0].unread, bob.last('group').group.lines.length], [0, 1]);
  ann.say({ t: 'erase', sure: true }); assert.equal(bob.last('groups').list[0].n, 1);
});
