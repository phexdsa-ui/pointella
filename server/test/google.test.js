// Signing in with Google (docs/lms/google.md): google-token.js on keys made here, and google.js through the lobby: connect, the
// same player on another phone, one account a player, the number that keeps a sent link harmless, other phones signed out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { createVerify } from '../lms/google-token.js';
import { GOOGLE_CLIENT, SIGN } from '../lms/google.js';
import { openDisk } from '../lms/disk.js';
import { startServer } from '../lms/main.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const CLIENT = 'our-client', b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const pair = generateKeyPairSync('rsa', { modulusLength: 2048 }), other = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = (p, kid) => ({ ...p.publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' });
function made(body = {}, { key = pair, kid = 'k1', alg = 'RS256' } = {}) {
  const s = Math.floor(Date.now() / 1000), head = b64({ alg, kid, typ: 'JWT' });
  const text = `${head}.${b64({ iss: 'https://accounts.google.com', aud: CLIENT, sub: '10769150350006150715', iat: s, exp: s + 3600, nonce: 'n1', email: 'x@y.example', ...body })}`;
  return `${text}.${sign('RSA-SHA256', Buffer.from(text), key.privateKey).toString('base64url')}`;
}
const answers = (keys, count = { n: 0 }) => async () => { count.n++; return { ok: true, headers: new Headers({ 'cache-control': 'public, max-age=1000' }), json: async () => ({ keys: keys() }) }; };

test('google-token: only a fresh answer of Google, for us and for this sign-in, gives the number', async () => {
  const count = { n: 0 }, verify = createVerify({ client: CLIENT, get: answers(() => [jwk(pair, 'k1')], count) });
  assert.equal(await verify(made(), 'n1'), '10769150350006150715');
  assert.equal(await verify(made({ iss: 'accounts.google.com' }), 'n1'), '10769150350006150715');
  const s = Math.floor(Date.now() / 1000), good = made().split('.');
  for (const [what, token, nonce = 'n1'] of [
    ['another nonce', made(), 'n2'], ['no nonce', made({ nonce: undefined }), undefined], ['for another app', made({ aud: 'theirs' })], ['our id in a list', made({ aud: [CLIENT] })],
    ['another issuer', made({ iss: 'https://accounts.google.com.evil.example' })], ['too old', made({ iat: s - 7200, exp: s - 3600 })], ['from the future', made({ iat: s + 3600, exp: s + 7200 })], ['no end', made({ exp: undefined })],
    ['signed by somebody else', made({}, { key: other })], ['unsigned', `${b64({ alg: 'none', kid: 'k1' })}.${good[1]}.`], ['another kind', made({}, { alg: 'HS256' })],
    ['changed after signing', `${good[0]}.${b64({ ...JSON.parse(Buffer.from(good[1], 'base64url')), sub: '1' })}.${good[2]}`],
    ['no number', made({ sub: undefined })], ['nonsense', 'a.b.c'], ['empty', ''],
  ]) assert.equal(await verify(token, nonce), null, what);
  assert.equal(count.n, 1, 'the keys were asked for once');
});

test('google-token: Google changes its keys; Google out of reach is not a no', async () => {
  let keys = [jwk(pair, 'k1')], at = Date.now(); const count = { n: 0 };
  const verify = createVerify({ client: CLIENT, get: answers(() => keys, count), now: () => at });
  assert.ok(await verify(made(), 'n1'));
  keys = [jwk(other, 'k2')];
  const neu = made({}, { key: other, kid: 'k2' });
  assert.equal(await verify(neu, 'n1'), null); assert.equal(count.n, 1, 'an unknown key does not make us ask at once again');
  at += 61000; assert.ok(await verify(neu, 'n1')); assert.equal(count.n, 2);
  const cut = createVerify({ client: CLIENT, get: async () => { throw new Error('offline'); } });
  await assert.rejects(cut(made(), 'n1'));
});

// a phone, and the browser page it opens. verify: the "credential" is the account's number and the nonce
const verify = async (credential, nonce) => { if (credential === 'down') throw new Error('offline'); const [sub, n] = credential.split('|'); return n === nonce ? sub : null; };
const soon = () => new Promise((r) => setTimeout(r, 2));
let serial = 0;
const ticketOf = () => (++serial).toString(16).padStart(32, '0');
function phone(lobby, hello = {}, keeps = true) {
  const p = { got: [], token: null, last: (k) => p.got.findLast((m) => m.t === k) };
  const c = lobby.connect((text) => { const m = JSON.parse(text); p.got.push(m); if (m.t === 'welcome' || m.t === 'recovered') p.token = m.token; if (m.t === 'newkey') queueMicrotask(() => p.say({ t: 'keyed', ok: keeps })); });
  p.say = (m) => c.message(JSON.stringify(m)); p.close = () => c.close();
  p.say({ t: 'hello', v: VERSION, ...hello }); return p;
}
function page(lobby, ticket) {
  const p = { got: [], get last() { return p.got.at(-1); } }, c = lobby.connect((text) => p.got.push(JSON.parse(text)));
  p.say = async (m = {}) => { c.message(JSON.stringify({ t: 'signin', ticket, ...m })); await soon(); return p.last; };
  return p;
}
async function signIn(lobby, p, sub) {
  const ticket = ticketOf(); p.say({ t: 'google', do: 'start', ticket });
  const w = page(lobby, ticket), a = await w.say(); assert.equal(a.client, CLIENT);
  return (await w.say({ credential: `${sub}|${a.nonce}` })).code;
}
async function world(more = {}) { const disk = await openDisk(':memory:'); return { disk, lobby: createLobby({ seed: () => 5, disk, google: { client: CLIENT, verify }, ...more }) }; }
const named = (lobby, name) => { const p = phone(lobby); p.say({ t: 'galaxy', name, team: 1 }); p.say({ t: 'me' }); return p; };

test('connect once, and the same Google account is that player on another phone, after a restart too', async () => {
  const { disk, lobby } = await world(), ann = named(lobby, 'Ann');
  assert.deepEqual(ann.last('me').google, { linked: false, waiting: false });
  const code = await signIn(lobby, ann, '111');
  assert.match(code, /^\d{6}$/); assert.equal(ann.last('google').waiting, true); assert.ok(!JSON.stringify(ann.got).includes(code), 'the game is not told the number');
  ann.say({ t: 'google', do: 'code', code: `${code.slice(0, 3)} ${code.slice(3)}` });
  assert.equal(ann.last('me').google.linked, true);
  const neu = named(lobby, 'Pip'), stay = neu.token;
  neu.say({ t: 'google', do: 'code', code: await signIn(lobby, neu, '111') });
  assert.deepEqual(neu.last('google'), { t: 'google', found: { name: 'Ann', no: ann.last('me').no }, saved: false }, 'told first: Pip is not saved');
  assert.equal(neu.token, stay, 'nothing happens before the second tap');
  neu.say({ t: 'google', do: 'take' }); assert.equal(neu.token, ann.token);
  neu.say({ t: 'google', do: 'take' }); assert.match(neu.last('no').why, /over/, 'once');
  assert.ok(JSON.stringify(disk.all('people')).includes('"google":"111"'));
  const again = createLobby({ seed: () => 5, disk, google: { client: CLIENT, verify } }), third = named(again, 'Zed');
  third.say({ t: 'google', do: 'code', code: await signIn(again, third, '111') }); assert.equal(third.last('google').found.name, 'Ann');
});

test('one Google account a player, one player an account; disconnected, it is free again', async () => {
  const { lobby } = await world(), ann = named(lobby, 'Ann'), bob = named(lobby, 'Bob');
  ann.say({ t: 'google', do: 'code', code: await signIn(lobby, ann, '111') });
  bob.say({ t: 'google', do: 'code', code: await signIn(lobby, bob, '222') });
  ann.say({ t: 'google', do: 'code', code: await signIn(lobby, ann, '333') });
  assert.deepEqual(ann.last('google'), { t: 'google', found: null, saved: true }, 'Ann keeps hers: a second account is another player');
  bob.say({ t: 'google', do: 'code', code: await signIn(lobby, bob, '111') });
  assert.deepEqual([bob.last('google').found.name, bob.last('google').saved], ['Ann', true], 'never moved over to Bob, who is saved by his own');
  ann.say({ t: 'google', do: 'off' }); assert.equal(ann.last('me').google.linked, false);
  bob.say({ t: 'google', do: 'take' }); assert.match(bob.last('no').why, /over/, 'Ann let go of it in between');
  const cid = named(lobby, 'Cid'); cid.say({ t: 'google', do: 'code', code: await signIn(lobby, cid, '111') });
  assert.equal(cid.last('me').google.linked, true);
  cid.say({ t: 'erase', sure: true });
  const dee = named(lobby, 'Dee'); dee.say({ t: 'google', do: 'code', code: await signIn(lobby, dee, '111') });
  assert.equal(dee.last('me').google.linked, true, 'deleted: free as well');
});

test('a sent link gets nobody anything: without the number nothing happens, and guesses run out', async () => {
  const { lobby } = await world(), ann = named(lobby, 'Ann'), eve = named(lobby, 'Eve');
  ann.say({ t: 'google', do: 'code', code: await signIn(lobby, ann, '111') });
  const code = await signIn(lobby, eve, '111');   // Eve's link, Ann signs in there
  assert.deepEqual(eve.got.filter((m) => m.t === 'google'), [{ t: 'google', waiting: true }], 'Eve does not even hear who');
  eve.say({ t: 'google', do: 'take' }); assert.match(eve.last('no').why, /over/);
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < SIGN.codes; i++) eve.say({ t: 'google', do: 'code', code: wrong });
  assert.match(eve.last('no').why, /too often/);
  eve.say({ t: 'google', do: 'code', code }); assert.match(eve.last('no').why, /over/); assert.equal(eve.last('google').found, undefined);
});

test('the page: a ticket works once, runs out, and needs its own nonce; Google away is said', async () => {
  let at = 1e12; const { lobby } = await world({ now: () => at }), ann = named(lobby, 'Ann');
  assert.match((await page(lobby, ticketOf()).say()).why, /over/, 'never handed out');
  const ticket = ticketOf(); ann.say({ t: 'google', do: 'start', ticket });
  const w = page(lobby, ticket), a = await w.say(); assert.equal(a.name, 'Ann'); assert.equal(a.no, ann.last('me').no);
  assert.match((await w.say({ credential: '111|other' })).why, /did not confirm/);
  assert.match((await w.say({ credential: 'down' })).why, /can't be asked/);
  assert.match((await w.say({ credential: `111|${a.nonce}` })).code, /^\d{6}$/);
  assert.match((await w.say({ credential: `111|${a.nonce}` })).why, /over/, 'used');
  const late = ticketOf(); ann.say({ t: 'google', do: 'start', ticket: late }); at += SIGN.ms + 1;
  assert.match((await page(lobby, late).say()).why, /over/, 'ten minutes');
  const bob = named(lobby, 'Bob'); bob.say({ t: 'google', do: 'start', ticket: 'short' }); assert.match(bob.last('no').why, /Try again/);
});

test('sign out my other phones: this one goes on with a new key, the others are strangers', async () => {
  const { lobby } = await world(), a = named(lobby, 'Ann'), was = a.token, id = a.last('me').id;
  a.say({ t: 'google', do: 'code', code: await signIn(lobby, a, '111') });
  const lost = phone(lobby, { token: was }), b = phone(lobby, { token: was });
  b.say({ t: 'others' }); await soon();
  assert.equal(b.last('recovered').others, true); assert.notEqual(b.token, was);
  lost.say({ t: 'code' }); assert.ok(lost.last('moved')); assert.equal(lost.last('code'), undefined, 'still connected, but it can do nothing');
  const back = phone(lobby, { token: b.token }); back.say({ t: 'me' });
  assert.equal(back.last('me').id, id); assert.equal(back.last('me').google.linked, true); assert.ok(back.last('start'), 'back in the seat');
  const thief = phone(lobby, { token: was }); assert.notEqual(thief.token, was); assert.notEqual(thief.token, b.token);
  const priv = named(lobby, 'Pip'), p2 = phone(lobby, { token: priv.token }, false); p2.say({ t: 'others' }); await soon();
  assert.match(p2.last('no').why, /keeps nothing/); p2.say({ t: 'me' }); assert.equal(p2.last('me').name, 'Pip', 'a private window stays as it was');
});

test('switched off: the page and the game hear so, the rest goes on', async () => {
  const lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:') }), ann = named(lobby, 'Ann');
  assert.equal(ann.last('me').google, null); ann.say({ t: 'google', do: 'start', ticket: ticketOf() }); assert.equal(ann.last('me').google, null);
  assert.match((await page(lobby, ticketOf()).say()).why, /not switched on/);
});

test('the server hands our id to the page, and a server without a disk has no Google', async (t) => {
  assert.match(GOOGLE_CLIENT, /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/);
  const { WebSocket } = await import('ws');
  const talk = (port) => new Promise((ok, bad) => {
    const ticket = ticketOf(), at = `ws://127.0.0.1:${port}/lms`, o = { origin: `http://127.0.0.1:${port}` }, game = new WebSocket(at, o);
    game.on('error', bad); game.on('open', () => game.send(JSON.stringify({ t: 'hello', v: VERSION })));
    game.on('message', (d) => {
      const m = JSON.parse(d); if (m.t === 'welcome') game.send(JSON.stringify({ t: 'me' }));
      if (m.t !== 'me') return;
      if (!m.google) { game.close(); ok(null); return; }
      game.send(JSON.stringify({ t: 'google', do: 'start', ticket }));
      const w = new WebSocket(at, o); w.on('error', bad);
      w.on('open', () => setTimeout(() => w.send(JSON.stringify({ t: 'signin', ticket })), 50));
      w.on('message', (x) => { w.close(); game.close(); ok(JSON.parse(x)); });
    });
  });
  for (const [dataDir, client] of [[':memory:', GOOGLE_CLIENT], [null, undefined]]) {
    const s = await startServer({ port: 0, dataDir, galaxy: 0, log() {} }); t.after(() => s.close());
    assert.equal((await talk(s.port))?.client, client);
  }
});

test('the welcome says who you are to the server, for the start screen', async () => {
  const lobby = createLobby({ seed: () => 5, disk: await openDisk(':memory:'), google: { client: CLIENT, verify } }), a = phone(lobby);
  assert.deepEqual([a.last('welcome').who, a.last('welcome').google], [null, true], 'a visitor is not written down');
  a.say({ t: 'me' }); const me = a.last('me'); a.close();
  assert.deepEqual(phone(lobby, { token: a.token }).last('welcome').who, { id: me.id, name: me.name, no: me.no, code: false, google: false });
});

test('switching players: to the other account\'s player and back, or a new one with an account nobody plays with', async () => {
  const { lobby } = await world(), a = named(lobby, 'Ann'), ann = a.token, no = a.last('me').no;
  a.say({ t: 'google', do: 'code', code: await signIn(lobby, a, '111') });
  a.say({ t: 'google', do: 'code', code: await signIn(lobby, a, '222') });
  assert.equal(a.token, ann, 'nothing before the second tap');
  a.say({ t: 'google', do: 'take' }); const second = a.token; a.close();
  assert.notEqual(second, ann); assert.match(second, /^[0-9a-f]{32}$/);
  const b = phone(lobby, { token: second }); b.say({ t: 'me' });
  assert.deepEqual([b.last('me').google.linked, b.last('me').no === no], [true, false], 'a new player, connected from the start');
  b.say({ t: 'google', do: 'code', code: await signIn(lobby, b, '222') });
  assert.equal(b.last('me').google.waiting, false, 'its own account: nothing to do');
  b.say({ t: 'google', do: 'code', code: await signIn(lobby, b, '111') });
  assert.deepEqual(b.last('google').found, { name: 'Ann', no }); assert.equal(b.last('google').saved, true);
  b.say({ t: 'google', do: 'take' }); assert.equal(b.token, ann, 'and back');
});
