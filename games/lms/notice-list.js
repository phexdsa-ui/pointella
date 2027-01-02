// Last Man Standing: a Wing's notices on the Wing page (docs/lms/wings.md, "Notices"), and the keys to answer one, which its mail shows
// too (people-view.js). Phex: "i also would put them in a wing overview where the wings details can be seen". Texts come from people: they
// only ever go in as text.
//
//   const nl = createNoticeList({ pane, ask, say, wordKey, text, icon, row, here, onShow, doc })
//     text(tag, cls, s)      an element with a text as it is (ui/window.js tag)
//     pane                  the Notices tab: the list, and the form for a new one in its place; ask(m): { do, ... } to the server
//     here() -> the place you look at, as text; onShow(text): look at a place written in a notice
//   nl.take(m)              the server's 'notices': { leads, muted, list, done, said }
//   nl.rows(most)           the first ones for the overview, without their stop key
//   nl.form(on)             the form, open or not; nl.leads
//   noticeTimes(n)          'Tue, Thu at 20:00', in this phone's own time and language
//   answerKeys(n, key, ask, onShow)   Yes and No, a vote's choices with their counts, or Show
import { dotIcons } from '../../ui/icons.js';
import { ago, inLang, language, t as txt, timeOfDay, when } from '../../ui/text.js';

const DAY = 86400000, MONDAY = Date.UTC(2024, 0, 1, 12);   // a Monday: the weekdays' names come from the phone
const lang = () => (language() === 'en' ? [] : language());
const dayName = (k) => new Date(MONDAY + k * DAY).toLocaleDateString(lang(), { weekday: 'short', timeZone: 'UTC' });
const two = (n) => String(n).padStart(2, '0');
const dateField = (at) => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };

export function noticeTimes(n) {
  if (n.next === null) return txt('Sent {time}', { time: ago((Date.now() - n.last) / 1000) });
  if (!n.times.length) return when(n.next);
  const days = [...new Set(n.times.map((at) => (new Date(at).getDay() + 6) % 7))].sort(), time = timeOfDay(n.next);
  return days.length === 7 ? txt('Every day at {time}', { time }) : txt('{days} at {time}', { days: days.map(dayName).join(', '), time });
}
export function answerKeys(n, key, ask, onShow) {
  if (n.answer === 'place') return [key('target', txt('Show'), txt('Look at {place}', { place: n.place }), () => onShow(n.place), 'nt-show')];
  const words = n.answer === 'yesno' ? [txt('Yes'), txt('No')] : n.answer === 'vote' ? n.options : [];
  return words.map((w, a) => { const b = key(n.answer === 'yesno' ? ['ok', 'nope'][a] : n.mine === a ? 'ok' : 'chat', n.n[a] ? `${w} ${n.n[a]}` : w, w, () => ask({ do: 'answer', id: n.id, a }), `nt-a${n.mine === a ? ' main' : ''}`); b.setAttribute('aria-pressed', String(n.mine === a)); if (n.answer === 'vote' && n.mine !== a) { b.querySelector('canvas')?.remove(); delete b.dataset.icon; } return b; });
}

const REPEAT = [['once', txt('Once')], ['daily', txt('Every day')], ['days', txt('Chosen days')]], TO = [['all', txt('Everybody')], ['stewards', txt('Stewards')], ['away', txt('Away 3 days')]],
  ANSWER = [['none', txt('None')], ['yesno', txt('Yes or no')], ['vote', txt('A vote')], ['place', txt('Show a place')]];

export function createNoticeList({ pane, ask, say, wordKey, text, icon, row, here = () => '', onShow = () => {}, doc = document }) {
  let state = { leads: false, muted: false, list: [] }, making = false, stopping = '';
  const make = (tag, cls, more) => Object.assign(doc.createElement(tag), { className: cls }, more);
  const box = (cls, ...kids) => { const n = make('div', cls); n.append(...kids.filter(Boolean)); return n; };

  // ---------- one notice ----------
  function line(n, full) {
    const r = row('nt'), mid = box('nt-mid', text('b', '', n.text), text('small', '', [noticeTimes(n), n.last ? txt('{n} of {all} read', { n: n.read, all: n.sent }) : '', full && n.to !== 'all' ? TO.find(([k]) => k === n.to)[1] : '', full ? n.by : ''].filter(Boolean).join(' · ')));
    r.dataset.id = n.id; r.append(icon(n.answer === 'place' ? 'place' : n.answer === 'vote' ? 'chat' : 'mail'), mid);
    const keys = answerKeys(n, wordKey, ask, onShow);
    if (full && n.can) keys.push(wordKey('close', stopping === n.id ? txt('Tap again') : txt('Stop'), txt('Stop this notice'), () => { if (stopping !== n.id) { stopping = n.id; draw(); return; } stopping = ''; ask({ do: 'stop', id: n.id }); }, `danger nt-stop${stopping === n.id ? ' on' : ''}`));
    if (keys.length) r.append(box('nt-keys', ...keys));
    return r;
  }

  // ---------- a new one ----------
  const words = make('textarea', 'nt-text', { maxLength: 300, rows: 3, placeholder: txt('What should they know?') }), day = make('input', 'nt-day', { type: 'date' }), time = make('input', 'nt-time', { type: 'time' }), until = make('input', 'nt-until', { type: 'date' }),
    place = make('input', 'nt-place', { maxLength: 40, placeholder: txt('Where? C25 512:488'), autocomplete: 'off', spellcheck: false }), opts = [0, 1, 2, 3].map((k) => make('input', 'nt-opt', { maxLength: 24, autocomplete: 'off', placeholder: txt('Choice {n}', { n: k + 1 }) }));
  for (const [f, s] of [[words, txt('What should they know?')], [day, txt('On which day')], [time, txt('At what time, in your time')], [until, txt('Its last day')], [place, txt('Where')], ...opts.map((o) => [o, o.placeholder])]) { f.setAttribute('aria-label', s); f.title = s; }
  const picked = { repeat: 'once', to: 'all', answer: 'none', days: new Set() };
  const chips = (list, on, tap) => box('nt-chips', ...list.map(([k, w]) => { const b = text('button', `pt-chip${on(k) ? ' on' : ''}`, w); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(on(k))); b.addEventListener('click', () => { tap(k); draw(); }); return b; }));
  const weekdays = (...a) => { const c = chips(...a); c.classList.add('week'); return c; };
  const field = (word, ...kids) => box('nt-field', text('small', '', word), ...kids);
  const one = (k) => [(x) => picked[k] === x, (x) => { picked[k] = x; }];
  function drawForm() {
    const again = picked.repeat !== 'once', labelled = (w, f) => { const l = text('label', '', w); l.append(f); return l; };
    return box('nt-form', text('b', 'nt-head', txt('New notice')), words, box('nt-two',
      box('nt-side', field(txt('How often'), chips(REPEAT, ...one('repeat')), picked.repeat === 'days' ? weekdays([0, 1, 2, 3, 4, 5, 6].map((k) => [k, dayName(k)]), (k) => picked.days.has(k), (k) => { if (!picked.days.delete(k)) picked.days.add(k); }) : null),
        box('nt-when', again ? null : labelled(txt('Day'), day), labelled(txt('Time'), time), again ? labelled(txt('Until'), until) : null), text('small', '', again ? txt('In your own time: everybody sees it in theirs.') : txt('In your own time. Left empty it goes out now.'))),
      box('nt-side', field(txt('To'), chips(TO, ...one('to'))), field(txt('Answer'), chips(ANSWER, ...one('answer')), picked.answer === 'vote' ? box('nt-opts', ...opts) : picked.answer === 'place' ? box('nt-opts', place, wordKey('target', txt('Here'), txt('The place you look at now'), () => { place.value = here(); })) : null))),
    box('wg-keys', wordKey('back', txt('Back'), txt('Back to the notices'), () => { making = false; say(''); draw(); }), wordKey('send', txt('Send'), txt('Send it to your Wing'), send, 'main nt-send')));
  }
  function send() {
    const again = picked.repeat !== 'once', days = picked.repeat === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : again ? [...picked.days] : [], now = Date.now();
    if (!words.value.trim()) { say(txt('Write something first')); return; }
    if (again && (!time.value || !days.length)) { say(days.length ? txt('At what time?') : txt('On which days?')); return; }
    if (!again && !!day.value !== !!time.value) { say(day.value ? txt('At what time?') : txt('On which day?')); return; }
    let at; if (again || day.value) { at = new Date(`${again ? dateField(now) : day.value}T${time.value}`).getTime(); if (again && at <= now) at += DAY; }
    say(''); ask({ do: 'make', text: words.value, to: picked.to, answer: picked.answer, days, ...(at !== undefined && { at }), ...(again && { until: new Date(`${until.value || dateField(now + 30 * DAY)}T23:59`).getTime() }), tz: new Date().getTimezoneOffset(),
      ...(picked.answer === 'vote' && { options: opts.map((o) => o.value) }), ...(picked.answer === 'place' && { place: place.value.trim() }) });
  }
  function open() { making = true; stopping = ''; if (!until.value) until.value = dateField(Date.now() + 30 * DAY); until.min = day.min = dateField(Date.now()); until.max = dateField(Date.now() + 91 * DAY); say(''); draw(); }

  function draw() {
    if (making && !state.leads) making = false;
    if (making) { const on = doc.activeElement; pane.replaceChildren(drawForm()); if (pane.contains(on)) on.focus({ preventScroll: true }); dotIcons(pane); return; }
    const mute = make('label', 'nt-mute'), tick = make('input', '', { type: 'checkbox', checked: state.muted }); mute.append(tick, text('span', '', txt('No repeating notices for me'))); tick.addEventListener('change', () => ask({ do: 'mute', on: tick.checked }));
    pane.replaceChildren(...[state.leads ? box('nt-top', wordKey('plus', txt('New notice'), txt('Write to your whole Wing, once or again and again'), open, 'main nt-new')) : null,
      box('wg-rows', ...state.list.map((n) => line(n, true))), state.list.length ? null : text('p', 'nt-none', txt('No notices yet.')), mute].filter(Boolean));
    dotIcons(pane);
  }
  return {
    take(m) {
      state = { leads: !!m.leads, muted: !!m.muted, list: m.list ?? [] };
      if (m.done === 'make') { making = false; words.value = day.value = time.value = place.value = ''; for (const o of opts) o.value = ''; Object.assign(picked, { repeat: 'once', to: 'all', answer: 'none' }); picked.days.clear(); }
      if (m.said) say(inLang(m.said));
      if (!making) draw();
    },
    rows: (most) => state.list.slice(0, most).map((n) => line(n, false)),
    form: (on) => { if (on) open(); else { making = false; draw(); } },
    get leads() { return state.leads; }, get count() { return state.list.length; }, get making() { return making; },
  };
}
