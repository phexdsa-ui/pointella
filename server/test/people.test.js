// Who the players are, kept by the server (docs/lms/people.md): people.js, disk.js and the messages through the
// lobby: a restart keeps players, Wings and the galaxy; a new key for an old one; recovery codes; the backups.
import { TELLERS } from '../../src/story/crew-stories.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPeople, cleanCode } from '../lms/people.js';
import { openDisk } from '../lms/disk.js';
import { createLobby, RECOVER_PHONE } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const T = (k) => k.toString(16).padStart(32, '0');
const seal = { seal: (o) => JSON.stringify(o), unseal: (s) => { try { return JSON.parse(s); } catch { return null; } } };
const folder = (t) => { const d = mkdtempSync(join(tmpdir(), 'lms-people-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
// a phone: answers newkey as net.js does; keeps: false in a private window
function phone(lobby, hello = {}, { keeps = true, silent = false } = {}) {
  const p = { got: [], token: null, next: null, last: (k) => p.got.findLast((m) => m.t === k) };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome') p.token = m.token; if (m.t === 'newkey') { if (keeps) p.next = m.token; if (!silent) queueMicrotask(() => p.say({ t: 'keyed', ok: keeps })); } });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close();
  p.say({ t: 'hello', v: VERSION, ...hello });
  return p;
}
const soon = () => new Promise((r) => setTimeout(r, 5));

test('people: a record on the first game, a number beside the name, codes kept as a hash only', async () => {
  const disk = await openDisk(':memory:'), hash = (s) => `#${s.length}${[...s].reverse().join('')}`;
  const a = createPeople({ disk, hash });
  const p = a.touch(T(1), 'Ann', 2);
  assert.ok(p.no >= 1000 && p.no <= 9999); assert.match(p.id, /^[0-9a-f]{12}$/);
  assert.deepEqual(Object.keys(a.card(T(1))).sort(), ['id', 'name', 'no', 'team'], 'no key in what others see');
  const code = a.newCode(T(1));
  assert.match(code, /^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  assert.equal(a.byCode(code.toLowerCase().replaceAll('-', ' ')), T(1), 'typed small and with blanks');
  assert.equal(a.byCode('AAAA-AAAA-AAAA-AAAA'), null); assert.equal(cleanCode('short'), null);
  assert.ok(!JSON.stringify(disk.all('people')).includes(cleanCode(code)), 'the code itself is not on the disk');
  const second = a.newCode(T(1));
  assert.equal(a.byCode(code), null, 'a new code ends the one before'); assert.equal(a.byCode(second), T(1));
  const b = createPeople({ disk, hash });
  assert.equal(b.of(T(1)).name, 'Ann'); assert.equal(b.of(T(1)).no, p.no); assert.equal(b.byCode(second), T(1), 'after a restart too');
});

test('a restart keeps players, their Wing and what is built, without any phone\'s copy', async (t) => {
  const dir = folder(t), disk = await openDisk(dir);
  const one = createLobby({ seed: () => 5, disk, ...seal });
  const ann = phone(one); ann.say({ t: 'galaxy', name: 'Ann', team: 1 });
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  ann.say({ t: 'me' });
  const me = ann.last('me'); assert.equal(me.kept, true); assert.equal(me.name, 'Ann');
  one.handover(); disk.close();
  assert.equal(statSync(join(dir, 'lms.db')).mode & 0o077, 0, 'nobody else on the machine reads it');

  const again = await openDisk(dir); t.after(() => again.close());
  const two = createLobby({ seed: () => 5, disk: again, ...seal });
  const back = phone(two, { token: ann.token });
  assert.equal(back.last('newkey'), undefined, 'a key made since stays');
  assert.equal(back.last('arm').team, 1);
  back.say({ t: 'galaxy', name: 'Ann' }); back.say({ t: 'wing' }); back.say({ t: 'me' });
  assert.equal(back.last('wing').mine.tag, 'SKYT'); assert.equal(back.last('wing').mine.role, 'founder');
  assert.equal(back.last('me').id, me.id); assert.equal(back.last('me').no, me.no);
});

test('a key from before gets a new one: all of theirs goes along, the old one opens nothing', async () => {
  const before = createLobby({ seed: () => 5, ...seal });   // a server without a disk, as until now
  const [ann, bob] = [phone(before), phone(before)];
  for (const [p, name] of [[ann, 'Ann'], [bob, 'Bob']]) p.say({ t: 'galaxy', name, team: 0 });
  ann.say({ t: 'wing', do: 'found', name: 'Sky Talons', tag: 'SKYT' });
  bob.say({ t: 'wing', do: 'apply', id: before.galaxy.wings.of(ann.token) });
  ann.say({ t: 'wing', do: 'accept', who: before.galaxy.idOf(bob.token) });
  const id = before.galaxy.idOf(bob.token);
  before.galaxy.builder(3, 7, bob.token); before.galaxy.looksOf(bob.token);
  const copy = before.galaxy.copy(before.matches);

  const disk = await openDisk(':memory:'), lobby = createLobby({ seed: () => 5, disk, ...seal }), gx = lobby.galaxy;
  gx.take(copy);
  // the connection is lost right after the new key was told and taken: the phone comes back with both
  const lost = phone(lobby, { token: bob.token }, { silent: true });
  assert.equal(lost.token, null, 'no way in before the phone has it');
  lost.say({ t: 'galaxy', name: 'Bob' }); assert.equal(lost.last('start'), undefined);
  lost.say({ t: 'keyed', ok: true }); lost.close();
  const b2 = phone(lobby, { token: bob.token, next: lost.next });
  assert.equal(b2.token, lost.next); assert.notEqual(b2.token, bob.token);
  assert.equal(gx.idOf(b2.token), id, 'the public id stays');
  assert.equal(gx.wings.tagOf(b2.token), 'SKYT'); assert.equal(gx.builders.get('3:7'), b2.token); assert.ok(gx.looks.has(b2.token));
  assert.ok(!JSON.stringify(gx.copy(lobby.matches)).includes(bob.token), 'the old key is nowhere any more');

  const thief = phone(lobby, { token: bob.token });
  assert.notEqual(thief.token, bob.token); assert.notEqual(thief.token, b2.token);
  assert.equal(gx.wings.of(thief.token), null); assert.equal(thief.last('arm'), undefined, 'a stranger');
  // a phone's older copy does not bring the old key back
  const again = createLobby({ seed: () => 5, disk, ...seal });
  const old = phone(again, { gal: again.galaxy.seed, galAt: Date.now() + 1e6 });
  assert.ok(old.last('want')); old.say({ t: 'galcopy', data: seal.seal(copy) });
  assert.ok(!again.galaxy.people.has(bob.token)); assert.ok(again.galaxy.people.has(b2.token));
  // the first start with a disk: the galaxy comes from a phone after its hello, and the new key still finds its person
  const first = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), ...seal });
  const a2 = phone(first, { token: ann.token, gal: first.galaxy.seed, galAt: Date.now() + 1e6 }, { silent: true });
  a2.say({ t: 'keyed', ok: true }); a2.say({ t: 'galcopy', data: seal.seal(copy) }); a2.say({ t: 'galaxy', name: 'Ann' });
  assert.notEqual(a2.token, ann.token); assert.equal(first.galaxy.wings.tagOf(a2.token), 'SKYT');
});

test('a phone that keeps nothing stays with its old key; a second one on the old key is sent off', async () => {
  const disk = await openDisk(':memory:'), lobby = createLobby({ seed: () => 5, disk, ...seal }), gx = lobby.galaxy;
  gx.people.set(T(9), { team: 0, sys: gx.gal.homes[0], carry: null });
  const priv = phone(lobby, { token: T(9) }, { keeps: false }); await soon();
  assert.equal(priv.token, T(9)); priv.say({ t: 'galaxy', name: 'Pip' }); assert.ok(priv.last('start'));
  priv.close();
  assert.ok(phone(lobby, { token: T(9) }, { silent: true }).last('newkey'), 'asked again the next time');
  gx.people.set(T(8), { team: 0, sys: gx.gal.homes[0], carry: null });
  const x = phone(lobby, { token: T(8) }, { silent: true }), y = phone(lobby, { token: T(8) }, { silent: true });
  x.say({ t: 'keyed', ok: true }); y.say({ t: 'keyed', ok: true });
  assert.equal(x.token, x.next); assert.notEqual(y.token, T(8)); assert.notEqual(y.token, x.token, 'only the first gets the person');
});

test('a recovery code brings a person to another phone; wrong ones run out', async () => {
  const disk = await openDisk(':memory:'), lobby = createLobby({ seed: () => 5, disk, ...seal });
  const ann = phone(lobby); ann.say({ t: 'galaxy', name: 'Ann', team: 2 }); ann.say({ t: 'code' });
  const code = ann.last('code').code;
  const neu = phone(lobby); neu.say({ t: 'recover', code });
  assert.equal(neu.last('recovered').token, ann.token);
  const back = phone(lobby, { token: neu.last('recovered').token });
  assert.equal(back.last('start').pid, ann.last('start').pid, 'straight into their own seat'); assert.ok(ann.last('moved'), 'the other phone hears it');
  const bad = phone(lobby);
  for (let i = 0; i < RECOVER_PHONE; i++) bad.say({ t: 'recover', code: 'AAAA-AAAA-AAAA-AAAA' });
  assert.match(bad.last('no').why, /not right/);
  bad.say({ t: 'recover', code }); assert.match(bad.last('no').why, /Too many/); assert.equal(bad.last('recovered'), undefined);
});

test('without a disk the game runs as before and says that nothing is kept', () => {
  const lobby = createLobby({ seed: () => 5, ...seal }), p = phone(lobby);
  p.say({ t: 'me' }); assert.deepEqual(p.last('me'), { t: 'me', kept: false });
  p.say({ t: 'code' }); assert.equal(p.last('code'), undefined);
});

test('one backup a day, seven stay', async (t) => {
  const dir = folder(t), disk = await openDisk(dir); t.after(() => disk.close());
  disk.put('people', T(1), { name: 'Ann' });
  for (let d = 1; d <= 9; d++) assert.equal(disk.backup(`2026-12-0${d}`), true);
  assert.equal(disk.backup('2026-12-09'), false, 'already there');
  const list = readdirSync(join(dir, 'backup')).sort();
  assert.equal(list.length, 7); assert.equal(list[0], 'lms-2026-12-03.db');
  const { DatabaseSync } = await import('node:sqlite'), b = new DatabaseSync(join(dir, 'backup', list[6]), { readOnly: true });
  assert.equal(b.prepare('SELECT count(*) AS n FROM kept').get().n, 1); b.close();
});

test('the OVH service: the setup and the deploys put the same one there, with the disk outside the app', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), unit = read('lms.service');
  assert.ok(read('vps-setup.sh').includes(`<<'UNIT'\n${unit}UNIT\n`), 'vps-setup.sh has server/lms.service word for word');
  assert.match(unit, /DATA_DIR=%h\/data\n/); assert.match(unit, /--experimental-sqlite/);
  assert.match(read('vps-deploy.sh'), /cp app\/server\/lms\.service/);
});

test('the crew\'s stories: one of them contacts you a day, what you heard is kept with the player, on another phone too', async (t) => {
  let now = Date.UTC(2026, 0, 5, 12); const file = join(folder(t), 'lms.db'), lobby = createLobby({ seed: () => 5, disk: await openDisk(file), ...seal, now: () => now });
  const a = phone(lobby); await soon(); const none = { called: {}, told: {} };
  a.say({ t: 'tales', have: none, ask: true }); let m = a.last('tales'); const who = m.fresh;   // by chance
  assert.equal(m.kept, true); assert.ok(TELLERS.includes(who)); assert.deepEqual(m.tales, { day: '2026-01-05', called: { [who]: 1 }, told: {}, talked: null });
  a.say({ t: 'tales', have: none, ask: true }); assert.equal(a.last('tales').fresh, null, 'once a day');
  a.say({ t: 'tales', have: { ...m.tales, told: { [who]: 1 }, talked: '2026-01-05' }, ask: false }); assert.deepEqual(a.last('tales').tales.told, { [who]: 1 });
  now += 864e5; const b = phone(lobby, { token: a.next ?? a.token }); await soon(); b.say({ t: 'tales', have: null, ask: true }); m = b.last('tales');
  assert.ok(TELLERS.includes(m.fresh), 'the next day'); assert.equal(m.tales.called[m.fresh], m.fresh === who ? 2 : 1); assert.equal(m.tales.told[who], 1); assert.equal(m.tales.talked, '2026-01-05');
  b.say({ t: 'tales', have: { day: '2099-01-01', called: 'x', told: { warrior: -3 }, talked: '2099-01-01' }, ask: 'yes' }); assert.equal(b.last('tales').tales.day, '2026-01-06', 'no day that has not come');
});
