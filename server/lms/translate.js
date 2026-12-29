// Last Man Standing: the chat in the reader's language, by Microsoft Translator (docs/lms/translate.md). Phex picked the
// service on a card (2026-12-29); it reads the texts and says that it keeps none. Only main.js makes one, with the key from
// the server's settings; no key: phones hear that there is none and use their own (games/lms/translate.js).
//
//   const tr = createTranslate({ key, region, disk, get, now, log })   get: fetch, for the tests
//   await tr.ask(text, to, who)   { text, from } · { same: true } it is in that language already · null: not now (the month's
//                                 free amount is used, that person asked too much, the service is away): the phone tries itself
//   tr.heard(text)                somebody said this here: only such texts are asked for (nobody uses the key for anything else)
//   tr.on                         would it answer now
//   tr.used                       characters this month
//
// Microsoft counts every character for every language, so a text is asked for once a language and then remembered, and
// this server stops by itself before the free amount (2 million a month) is used up: it never costs anything.

export const TRANSLATE = { month: 1900000, text: 300, person: 20000, minute: 60, keep: 4000, heard: 5000, waitMs: 8000, restMs: 600000 };   // person: characters a day; minute: asks a minute; keep: texts remembered; restMs: how long it is left alone after a refusal
const URL_ = 'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0';
// the languages asked for, as Microsoft writes them; a phone says 'de-AT', 'pt-BR', 'zh-TW'
export function langOf(tag) {
  const m = /^([a-z]{2,3})(?:[-_](.+))?$/i.exec(String(tag ?? '').slice(0, 20)); if (!m) return null;
  const l = m[1].toLowerCase(), rest = (m[2] ?? '').toLowerCase();
  if (l === 'zh') return /hant|tw|hk|mo/.test(rest) ? 'zh-Hant' : 'zh-Hans';
  if (l === 'pt') return rest === 'pt' ? 'pt-pt' : 'pt';
  if (l === 'no' || l === 'nn') return 'nb';
  if (l === 'sr') return /latn/.test(rest) ? 'sr-Latn' : 'sr-Cyrl';
  return l;
}
const near = (a, b) => langOf(a)?.split('-')[0] === langOf(b)?.split('-')[0] && (!/^zh/.test(b) || langOf(a) === langOf(b));

export function createTranslate({ key, region = '', disk = null, get = fetch, now = () => Date.now(), log = () => {} }) {
  const heard = new Set(), done = new Map(), asking = new Map(), people = new Map();   // 'to|text' -> answer, the oldest first; the same -> promise; who -> { day, chars, times }
  const month = () => new Date(now()).toISOString().slice(0, 7);
  let count = disk?.all('translate')?.[0]?.[1] ?? { month: month(), chars: 0 }, rest = 0;
  const today = () => { if (count.month !== month()) count = { month: month(), chars: 0 }; return count; };
  const room = (n) => now() >= rest && today().chars + n <= TRANSLATE.month;
  function mayAsk(who, n) {
    const day = Math.floor(now() / 86400000); let p = people.get(who);
    if (!p || p.day !== day) { if (people.size > 5000) people.clear(); people.set(who, p = { day, chars: 0, times: [] }); }
    p.times = p.times.filter((t) => now() - t < 60000);
    if (p.times.length >= TRANSLATE.minute || p.chars + n > TRANSLATE.person) return false;
    p.times.push(now()); p.chars += n; return true;
  }
  async function fetchOne(text, to) {
    today().chars += text.length; disk?.put('translate', 'count', count);   // counted before it goes: a lost answer counts too
    try {
      const r = await get(`${URL_}&to=${encodeURIComponent(to)}`, { method: 'POST', signal: AbortSignal.timeout(TRANSLATE.waitMs),
        headers: { 'content-type': 'application/json', 'ocp-apim-subscription-key': key, ...(region && region !== 'global' && { 'ocp-apim-subscription-region': region }) }, body: JSON.stringify([{ Text: text }]) });
      if (!r.ok) { if (r.status !== 400) { rest = now() + (r.status === 429 ? 60000 : TRANSLATE.restMs); log(`[translate] ${r.status}: left alone for a while`); } return null; }   // 400: this text or language, not the service
      const x = (await r.json())?.[0], from = x?.detectedLanguage?.language, said = x?.translations?.[0]?.text;
      if (typeof said !== 'string' || !from) return null;
      return near(from, to) || said.trim() === text ? { same: true } : { text: said, from };
    } catch { rest = now() + 60000; log('[translate] no answer: left alone for a minute'); return null; }   // never the text itself in the log
  }
  return {
    get on() { return room(TRANSLATE.text); },
    heard(text) { heard.delete(text); heard.add(text); if (heard.size > TRANSLATE.heard) heard.delete(heard.values().next().value); },
    get used() { return today().chars; },
    async ask(raw, tag, who = '') {
      const text = String(raw ?? '').trim().slice(0, TRANSLATE.text), to = langOf(tag); if (!to || !/\p{L}{2}/u.test(text)) return { same: true };
      const id = `${to}|${text}`;
      if (done.has(id)) return done.get(id);
      if (asking.has(id)) return asking.get(id);
      if (!heard.has(raw) || !room(text.length) || !mayAsk(who, text.length)) return null;
      const p = fetchOne(text, to).then((x) => { asking.delete(id); if (x) { done.set(id, x); if (done.size > TRANSLATE.keep) done.delete(done.keys().next().value); } return x; });
      asking.set(id, p); return p;
    },
  };
}
