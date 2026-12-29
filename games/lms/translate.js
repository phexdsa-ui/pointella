// Last Man Standing: what others write, in your language (docs/lms/translate.md). Phex: "bottom for auto translation on/off";
// the server asks Microsoft Translator (server/lms/translate.js), and when it can't, the phone does it itself (Phex: "can we
// have a fallback to the players mobile?"): our Android app (window.PhoneTranslate, android/lms/.../PhoneTranslate.java) or
// the browser's own translator (Chrome: Translator, LanguageDetector). Neither: the line stays as it was written.
//
//   const tr = createTranslate({ ask, win, onChange, onNone })
//     ask(m)            { t: 'translate', n, to, text } to the server; false: not connected
//     onChange()        on or off, or it can or can't translate now; onNone() once after switching on: nobody could do it
//   tr.can              there is something that could; tr.on, tr.toggle(on): kept on this phone, off at first
//   tr.server(yes)      does this server have a translator (net.js, welcome); tr.answer(m) its 'translated'
//   tr.dress(node, text, pills, shown)   node holds text, written by somebody else: it turns into the translation while tr is on,
//                       with a small key back to the words as written; pills(node) makes the coordinates keys; shown() after a change
// What comes back is other people's text too: it only ever goes in as text.

import { language, t as txt } from '../../ui/text.js';
const KEY = 'lms.translate', WAIT_MS = 10000, KEEP = 40;   // KEEP: the newest lines that turn when it is switched on

export function createTranslate({ ask = () => false, win = window, onChange = () => {}, onNone = () => {} }) {
  const doc = win.document, to = language() !== 'en' ? language() : win.navigator.language || 'en', short = (l) => String(l ?? '').toLowerCase().split(/[-_]/)[0];
  const app = win.PhoneTranslate, chrome = !app && typeof win.Translator?.create === 'function' && typeof win.LanguageDetector?.create === 'function';
  let on = false, server = false, n = 0, told = false; try { on = win.localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
  const waits = new Map(), known = new Map(), lines = new Set();   // n -> answer; text -> promise; the dressed lines: { node, text, pills, shown, got, raw }
  const name = (l) => { try { return new Intl.DisplayNames([language()], { type: 'language' }).of(l); } catch { return txt('another language'); } };

  // one question with a number, answered later or not at all
  const question = (send, ms) => new Promise((done) => {
    const id = ++n, end = (x) => { clearTimeout(late); waits.delete(id); done(x); }, late = setTimeout(() => end(null), ms);
    waits.set(id, end); if (send(id) === false) end(null);
  });
  const answer = (m) => waits.get(m?.n)?.(m.no ? null : m.same ? { same: true } : typeof m.text === 'string' ? { text: m.text, from: m.from } : null);

  // ---------- the phone itself ----------
  win.__lmsTranslated = answer;   // the app's answer
  let detector = null, tapWaits = [];
  const made = new Map();   // from -> promise of a translator
  // a browser fetches a language only right after a tap: the next tap on the page does it
  const afterTap = (make) => new Promise((done, fail) => {
    const go = () => { const l = tapWaits; tapWaits = []; for (const f of l) f(); };
    if (!tapWaits.length) doc.addEventListener('click', go, { once: true, capture: true });
    tapWaits.push(() => make().then(done, fail));
  });
  const create = (make) => make().catch((e) => { if (e?.name === 'NotAllowedError') return afterTap(make); throw e; });
  async function byBrowser(text) {
    detector ??= create(() => win.LanguageDetector.create()); detector.catch(() => { detector = null; });
    const [best] = await (await detector).detect(text), from = best?.detectedLanguage;
    if (!from || from === 'und' || best.confidence < 0.5) return null;
    if (short(from) === short(to)) return { same: true };
    if (!made.has(from)) { const p = create(() => win.Translator.create({ sourceLanguage: from, targetLanguage: /^zh/i.test(to) ? to : short(to) })); made.set(from, p); p.catch(() => made.delete(from)); }
    return { text: await (await made.get(from)).translate(text), from };
  }
  const byPhone = (text) => (app ? question((id) => { app.ask(id, text, to); }, 120000) : chrome ? byBrowser(text).catch(() => null) : Promise.resolve(null));   // the app may fetch a language first

  function look(text) {
    if (!known.has(text)) {
      const p = (async () => (server && await question((id) => ask({ t: 'translate', n: id, to, text }), WAIT_MS)) || byPhone(text))();
      known.set(text, p); if (known.size > 500) known.delete(known.keys().next().value);
      p.then((x) => { if (!x) known.delete(text); });
    }
    return known.get(text);
  }

  // ---------- the lines ----------
  function draw(l) {
    const t = on && l.got && !l.raw;
    l.node.replaceChildren(t ? l.got.text : l.text); l.pills(l.node);
    if (on && l.got) {
      const b = doc.createElement('button'); b.type = 'button'; b.className = 'tr'; b.textContent = t ? txt('Translated from {name}', { name: name(l.got.from) }) : txt('As written'); b.title = t ? txt('Show it as written') : txt('Show it translated');
      b.addEventListener('click', () => { l.raw = !l.raw; draw(l); }); l.node.append(b);
    }
    l.shown();
  }
  async function turn(l) {
    if (!on || l.got || !/\p{L}{2}/u.test(l.text)) return;
    const x = await look(l.text);
    if (!x) { if (on && !told) { told = true; onNone(); } return; }
    if (x.same) return;
    l.got = x; if (on) draw(l);
  }
  const tr = {
    get can() { return server || !!app || chrome; },
    get on() { return on; },
    toggle(want = !on) {
      on = want; told = false; try { win.localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
      for (const l of [...lines]) { if (!l.node.isConnected) lines.delete(l); else { l.raw = false; if (l.got) draw(l); } }
      if (on) for (const l of [...lines].slice(-KEEP)) turn(l);
      onChange();
    },
    server(yes) { if (server !== yes) { server = yes; onChange(); } },
    answer,
    dress(node, text, pills = () => {}, shown = () => {}) {
      const l = { node, text, pills, shown, got: null, raw: false }; lines.add(l);
      if (lines.size > 400) for (const x of lines) { if (lines.size <= 300) break; lines.delete(x); }
      turn(l);
    },
  };
  return tr;
}
