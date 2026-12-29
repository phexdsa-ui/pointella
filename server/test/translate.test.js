// Chat lines in the reader's language (docs/lms/translate.md): translate.js with a played Microsoft, and through the lobby.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTranslate, langOf, TRANSLATE } from '../lms/translate.js';
import { openDisk } from '../lms/disk.js';
import { createLobby } from '../lms/match.js';
import { VERSION } from '../../games/lms/sync.js';

const SAID = { 'Hallo zusammen': ['de', 'Hello everybody'], 'hello there': ['en', 'hello there'] };
function world(more = {}) {
  const w = { calls: [], logs: [], clock: Date.UTC(2027, 0, 5), status: 200, down: false };
  w.get = async (url, o) => {
    const text = JSON.parse(o.body)[0].Text; w.calls.push({ url, text, headers: o.headers }); if (w.down) throw new Error('down');
    const [from, said] = SAID[text] ?? ['de', `en:${text}`];
    return { ok: w.status === 200, status: w.status, json: async () => [{ detectedLanguage: { language: from, score: 1 }, translations: [{ text: said, to: 'en' }] }] };
  };
  w.make = () => createTranslate({ key: 'SECRET', region: 'westeurope', get: w.get, now: () => w.clock, log: (l) => w.logs.push(l), ...more });
  w.tr = w.make(); return w;
}
const ask = (w, text, to = 'en-US', who = 'a') => { w.tr.heard(text); return w.tr.ask(text, to, who); };

test('a line: asked once a language, with the key in the headers only; the same language stays', async () => {
  const w = world();
  assert.deepEqual(await ask(w, 'Hallo zusammen'), { text: 'Hello everybody', from: 'de' });
  await Promise.all([ask(w, 'Hallo zusammen', 'en', 'b'), ask(w, 'Hallo zusammen', 'en-GB', 'c')]); assert.equal(w.calls.length, 1, 'remembered');
  await ask(w, 'Hallo zusammen', 'pt-BR'); assert.equal(w.calls.length, 2); assert.match(w.calls[1].url, /&to=pt$/);
  assert.equal(w.calls[0].headers['ocp-apim-subscription-key'], 'SECRET'); assert.equal(w.calls[0].headers['ocp-apim-subscription-region'], 'westeurope'); assert.ok(!w.calls[0].url.includes('SECRET'));
  assert.deepEqual(await ask(w, 'hello there'), { same: true });
  assert.deepEqual(await ask(w, ':) 12'), { same: true }); assert.equal(w.calls.length, 3, 'nothing to translate is not asked');
  assert.equal(await w.tr.ask('never said by anybody', 'en', 'a'), null); assert.equal(w.calls.length, 3, 'only what was said here');
  const both = [ask(w, 'Zwei auf einmal'), ask(w, 'Zwei auf einmal', 'en', 'b')]; await Promise.all(both); assert.equal(w.calls.length, 4, 'two at once are one');
});

test('languages as a phone says them', () => {
  assert.deepEqual(['de-AT', 'zh-TW', 'zh-CN', 'pt-PT', 'nn', 'EN', 'x', '', null, 'de&to=fr'].map(langOf), ['de', 'zh-Hant', 'zh-Hans', 'pt-pt', 'nb', 'en', null, null, null, null]);
});

test('the free amount: counted over a restart, never passed, new in the next month', async () => {
  const disk = await openDisk(':memory:'), w = world({ disk });
  disk.put('translate', 'count', { month: '2027-01', chars: TRANSLATE.month - 20 }); w.tr = w.make();
  assert.ok(await ask(w, 'Hallo zusammen')); assert.equal(w.make().used, TRANSLATE.month - 6);
  assert.equal(await ask(w, 'Das passt nicht mehr'), null); assert.equal(w.calls.length, 1); assert.equal(w.tr.on, false);
  w.clock = Date.UTC(2027, 1, 1); assert.ok(await ask(w, 'Das passt nicht mehr')); assert.equal(w.tr.used, 20);
});

test('one person can not use it all up; a service that fails is left alone for a while', async () => {
  const w = world(); let n = 0; for (let i = 0; i < TRANSLATE.minute + 5; i++) if (await ask(w, `Zeile Nummer ${i}`)) n++;
  assert.equal(n, TRANSLATE.minute); assert.ok(await ask(w, 'Zeile von b', 'en', 'b')); w.clock += 61000; assert.ok(await ask(w, 'Noch eine Zeile'));
  w.status = 403; const was = w.calls.length; assert.equal(await ask(w, 'Kein Zutritt'), null); assert.equal(await ask(w, 'Noch immer nicht'), null); assert.equal(w.calls.length, was + 1);
  w.status = 200; w.clock += TRANSLATE.restMs + 1; assert.ok(await ask(w, 'Kein Zutritt'), 'a refusal is not remembered');
  w.down = true; assert.equal(await ask(w, 'Leitung tot'), null); w.down = false; w.clock += 61000; assert.ok(await ask(w, 'Leitung tot'));
  assert.ok(w.logs.length && !w.logs.join().match(/SECRET|Zutritt|Leitung/), 'the log has neither key nor text');
});

test('through the lobby: welcome says it, a chat line comes back translated; without a key the phone hears no', async () => {
  for (const key of [true, false]) {
    const w = world(), lobby = createLobby({ seed: () => 5, news: [], ...(key && { translate: w.tr }) });
    const phone = (name) => { const got = [], c = lobby.connect((t) => got.push(JSON.parse(t))), say = (m) => c.message(JSON.stringify(m)); say({ t: 'hello', v: VERSION }); say({ t: 'galaxy', name, team: 0 }); return { say, last: (k) => got.findLast((m) => m.t === k) }; };
    const ann = phone('Ann'), bob = phone('Bob');
    assert.equal(ann.last('welcome').translate, key || undefined);
    bob.say({ t: 'say', to: 'match', text: 'Hallo zusammen' }); assert.equal(ann.last('chat').text, 'Hallo zusammen');
    ann.say({ t: 'translate', n: 7, to: 'en-US', text: 'Hallo zusammen' }); await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(ann.last('translated'), key ? { t: 'translated', n: 7, text: 'Hello everybody', from: 'de' } : { t: 'translated', n: 7, no: true });
    ann.say({ t: 'translate', n: 'x', text: 5 });   // nonsense: nothing happens
  }
});
