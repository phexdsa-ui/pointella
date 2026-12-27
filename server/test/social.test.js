// Friends and the blacklist (docs/lms/friends.md): social.js, and through the lobby (match.js): requests, who sees
// where a friend is, chat lines of a blocked player, reports.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPeople } from '../lms/people.js';
import { createSocial, SOCIAL } from '../lms/social.js';
import { openDisk } from '../lms/disk.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const T = (k) => k.toString(16).padStart(32, '0');
async function world() {
  const disk = await openDisk(':memory:'); let clock = 1e12; const on = new Map();
  const people = createPeople({ disk, now: () => clock });
  const make = () => createSocial({ disk, people, now: () => clock, live: (t) => ({ on: on.has(t), sys: on.get(t) ?? null }) });
  const [ann, bob, cat] = [['Ann', 0], ['Bob', 0], ['Cat', 1]].map(([n, team], i) => { people.touch(T(i + 1), n, team); return T(i + 1); });
  return { disk, people, make, social: make(), ann, bob, cat, on, id: (t) => people.of(t).id, later: (ms) => { clock += ms; } };
}

test('friends: asked by name and number, accepted, both have each other; kept over a restart and a new key', async () => {
  const { social, people, make, ann, bob, id } = await world(), names = (t, k, s = social) => s.view(t)[k].map((p) => p.name);
  assert.equal(social.act(ann, { do: 'ask', name: 'Nobody #1000' }).ok, false);
  assert.equal(social.act(ann, { do: 'ask', name: `Ann #${people.of(ann).no}` }).why, 'That is you');
  const r = social.act(ann, { do: 'ask', name: ` bob#${people.of(bob).no} ` });
  assert.ok(r.ok); assert.deepEqual(r.touched, [ann, bob]);
  assert.deepEqual([names(ann, 'sent'), names(bob, 'asks'), names(bob, 'friends')], [['Bob'], ['Ann'], []]);
  assert.equal(social.act(ann, { do: 'ask', who: id(bob) }).why, 'You asked them already');
  assert.equal(social.act(ann, { do: 'accept', who: id(bob) }).ok, false, 'you cannot accept your own');
  assert.ok(social.act(bob, { do: 'accept', who: id(ann) }).ok);
  assert.deepEqual([names(ann, 'friends'), names(bob, 'friends'), names(bob, 'asks'), names(ann, 'sent')], [['Bob'], ['Ann'], [], []]);
  social.act(ann, { do: 'note', who: id(bob), text: ' met at\nthe Heart ' });
  assert.equal(social.view(ann).friends[0].note, 'met atthe Heart'); assert.equal(social.view(bob).friends[0].note, '', 'the note is yours alone');
  assert.ok(!JSON.stringify(social.view(ann)).includes(bob), 'no key in the page');
  people.rekey(bob, T(99));
  const again = make(); assert.deepEqual([names(ann, 'friends', again), names(T(99), 'friends', again)], [['Bob'], ['Ann']]);
  again.act(T(99), { do: 'unfriend', who: id(ann) }); assert.deepEqual(names(ann, 'friends', again), []);
});

test('asking each other makes friends at once; a declined request is not told and not repeated for a week', async () => {
  const { social, ann, bob, cat, id, later } = await world();
  social.act(ann, { do: 'ask', who: id(bob) });
  assert.match(social.act(bob, { do: 'ask', who: id(ann) }).said, /are friends/);
  social.act(ann, { do: 'ask', who: id(cat) });
  assert.deepEqual(social.act(cat, { do: 'decline', who: id(ann) }).touched, [cat]);
  assert.equal(social.view(ann).sent.length, 1);
  assert.equal(social.act(ann, { do: 'ask', who: id(cat) }).ok, false);
  later(SOCIAL.againMs); assert.ok(social.act(ann, { do: 'ask', who: id(cat) }).ok); assert.equal(social.view(cat).asks.length, 1);
});

test('only friends see you online, only your own team sees where; hidden is hidden', async () => {
  const { social, ann, bob, cat, on, id } = await world();
  on.set(bob, 7); on.set(cat, 8);
  const stranger = social.person(ann, id(bob));
  assert.equal(stranger.name, 'Bob'); for (const k of ['on', 'seen', 'sys', 'note']) assert.ok(!(k in stranger), k);
  for (const x of [bob, cat]) { social.act(ann, { do: 'ask', who: id(x) }); social.act(x, { do: 'accept', who: id(ann) }); }
  const f = Object.fromEntries(social.view(ann).friends.map((p) => [p.name, p]));
  assert.deepEqual([f.Bob.on, f.Bob.sys, f.Cat.on, f.Cat.sys], [true, 7, true, null]);
  social.act(bob, { do: 'hide', on: true });
  const h = social.person(ann, id(bob)); assert.deepEqual([h.on, h.sys, h.seen], [false, null, null]);
});

test('the blacklist: ends the friendship, requests stop without a word, unblock', async () => {
  const { social, ann, bob, id } = await world();
  social.act(ann, { do: 'ask', who: id(bob) }); social.act(bob, { do: 'accept', who: id(ann) });
  assert.ok(social.act(ann, { do: 'block', who: id(bob) }).ok);
  assert.equal(social.blocks(ann, bob), true); assert.equal(social.blocks(bob, ann), false);
  assert.equal(social.view(bob).friends.length, 0); assert.deepEqual(social.view(ann).blocked.map((p) => p.name), ['Bob']);
  const r = social.act(bob, { do: 'ask', who: id(ann) });
  assert.equal(r.said, 'Asked Ann', 'looks as always'); assert.deepEqual(r.touched, [bob]); assert.equal(social.view(ann).asks.length, 0);
  assert.ok(!social.person(bob, id(ann)).blocked, 'the page does not say so either');
  assert.match(social.act(ann, { do: 'ask', who: id(bob) }).why, /unblock/);
  social.act(ann, { do: 'unblock', who: id(bob) }); assert.equal(social.blocks(ann, bob), false);
  // a request already with them goes with the block: they cannot make you friends any more
  const w = await world(); w.social.act(w.ann, { do: 'ask', who: w.id(w.bob) }); w.social.act(w.ann, { do: 'block', who: w.id(w.bob) });
  assert.equal(w.social.act(w.bob, { do: 'accept', who: w.id(w.ann) }).ok, false);
});

function phone(lobby) {
  const p = { got: [], last: (k) => p.got.findLast((m) => m.t === k), all: (k) => p.got.filter((m) => m.t === k) };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close(); p.say({ t: 'hello', v: VERSION }); return p;
}
test('through the lobby: met, asked, chat lines say who, a blocked one\'s lines stop in every tab, a report', async () => {
  const log = [], lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), log: (l) => log.push(l) });
  const [ann, bob] = [phone(lobby), phone(lobby)];
  ann.say({ t: 'galaxy', name: 'Ann', team: 0 }); bob.say({ t: 'galaxy', name: 'Bob', team: 0 });
  ann.say({ t: 'people' }); const met = ann.last('people').met;
  assert.deepEqual(met.map((p) => p.name), ['Bob']); const who = met[0].id;
  assert.equal(ann.last('seat').who, who, 'a seat says whose it is'); assert.ok(bob.last('start').whos.some(([, w]) => w !== who));
  bob.say({ t: 'say', text: 'hi', to: 'team' }); assert.equal(ann.last('chat').who, who);
  ann.say({ t: 'people', do: 'ask', who });
  assert.equal(bob.last('people').asks[0].name, 'Ann'); assert.equal(ann.last('people').said, 'Asked Bob');
  bob.say({ t: 'people', do: 'accept', who: bob.last('people').asks[0].id });
  assert.equal(ann.last('people').friends[0].sys, lobby.galaxy.gal.homes[0]);
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' }); bob.say({ t: 'wing', do: 'apply', id: 1 }); ann.say({ t: 'wing', do: 'accept', who });
  ann.say({ t: 'people', do: 'block', who });
  const n = ann.all('chat').length;
  for (const to of ['team', 'match', 'wing']) bob.say({ t: 'say', text: 'still here', to });
  assert.equal(ann.all('chat').length, n, 'nothing reaches Ann'); assert.equal(bob.all('chat').length, 4, 'Bob sees his own lines');
  ann.say({ t: 'say', text: 'hello', to: 'team' }); assert.equal(bob.last('chat').name, 'Ann', 'only one way');
  ann.say({ t: 'people', do: 'report', who, text: 'rude' });
  assert.ok(ann.last('reported')); const r = lobby.reports.at(-1); assert.equal(r.about.name, 'Bob'); assert.equal(r.text, 'rude'); assert.equal(log.length, 1);
  ann.say({ t: 'report', text: 'x' }); assert.equal(lobby.reports.length, 1, 'other reports stay the testers\'');
});
