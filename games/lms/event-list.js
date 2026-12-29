// Last Man Standing: the Events tab of the People page (docs/lms/events.md; people-view.js puts it in its page).
//
//   const ev = createEventList({ list, form, ask, say, twice, key, text, pills, friends, here, onAerie, onPerson, onForm, doc })
//     list, form            the two panes; ask(m): to the server; say, twice, key, text, pills: the page's own (people-view.js)
//     friends() -> [{ id, name }]; here() -> the place you look at, as text; onAerie(): to your team's Aerie
//     onForm(on)            the form opens or closes
//   ev.take(m)              the server's 'calendar': { now, leads, list }
//   ev.open                 how many still wait for your yes, maybe or no
//   ev.tick()               the countdowns
// Titles and texts come from people: they only ever go in as text.
import { dotIcons } from '../../ui/icons.js';

const ANSWERS = [['yes', 'ok', 'Yes'], ['maybe', 'time', 'Maybe'], ['no', 'nope', 'No']];
// how long until then: '2 d 3 h', '3 h 5 min', '4 min 10 s'
export function until(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return d ? `${d} d ${h % 24} h` : h ? `${h} h ${m % 60} min` : m ? `${m} min ${s % 60} s` : `${s} s`;
}
// in the phone's own time and language
export const when = (at) => new Date(at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
// what a datetime-local field holds
const field = (at) => new Date(at - new Date(at).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function createEventList({ list, form, ask, say, twice, key, text, pills = () => {}, friends = () => [], here = () => '', onAerie = () => {}, onPerson = () => {}, onForm = () => {}, doc = document }) {
  let state = { leads: false, list: [] }, off = 0, inviting = null;   // off: the server's clock less this phone's; inviting: the event whose friends are shown
  const now = () => Date.now() + off;
  const inForm = (tag, cls, more) => Object.assign(doc.createElement(tag), { className: cls }, more);
  const name = inForm('input', 'ev-title', { maxLength: 40, placeholder: 'What is it?', autocomplete: 'off' }), at = inForm('input', 'ev-at', { type: 'datetime-local' }),
    place = inForm('input', 'ev-place', { maxLength: 40, placeholder: 'Where? C25 512:488', autocomplete: 'off', spellcheck: false }), words = inForm('textarea', 'ev-text', { maxLength: 200, rows: 3, placeholder: 'More about it' });
  for (const [f, s] of [[name, 'Name of the event'], [at, 'When, in your time'], [place, 'Where'], [words, 'More about it']]) f.setAttribute('aria-label', s);
  const keys = inForm('div', 'pp-keys'), spot = inForm('div', 'pp-row');
  spot.append(place, key('target', 'Here', 'The place you look at now', () => { place.value = here(); }));
  keys.append(key('back', 'Back', 'Back to the events', () => onForm(false)), key('ok', 'Make it', 'Show it to your Wing', () => {
    const t = new Date(at.value).getTime();
    if (name.value.trim().length < 3) { say('Give it a name'); return; }
    if (!Number.isFinite(t)) { say('When is it?'); return; }
    say(''); ask({ t: 'calendar', do: 'make', title: name.value, at: t - off, place: place.value.trim(), text: words.value });
  }, 'main ev-make'));
  form.append(text('p', 'pp-to', 'An event for your Wing'), name, at, text('p', 'pp-about', 'In your own time: everybody sees it in theirs.'), spot, words, keys);

  const count = (e) => (now() < e.at ? `in ${until(e.at - now())}` : 'on now');
  function card(e) {
    const c = doc.createElement('div'), top = doc.createElement('div'), i = doc.createElement('i'), info = doc.createElement('p'), ks = doc.createElement('div');
    c.className = `ev-card ${e.kind}`; c.dataset.id = e.id; top.className = 'pp-card'; i.className = 'ti'; i.dataset.ic = e.kind === 'wing' ? 'wing' : e.kind === 'rank' ? 'time' : 'date'; info.className = 'ev-when'; ks.className = 'pp-keys';
    const cnt = text('b', 'ev-in', count(e)); cnt.dataset.at = e.at; cnt.classList.toggle('on', now() >= e.at);
    top.append(i, text('b', 'ev-name', e.title), cnt);
    info.append(text('span', '', when(e.at)));
    if (e.place) { const p = text('span', 'ev-where', ` ${e.place}`); pills(p); info.append(p); }
    c.append(top, info);
    if (e.kind === 'wing') { const by = text('button', 'ev-by', `[${e.tag}] ${e.by ?? ''}`); by.type = 'button'; by.title = `${e.by}: more`; by.addEventListener('click', () => onPerson(e.who, e.by)); c.append(by); }
    if (e.text) { const p = text('p', 'ev-text', e.text); pills(p); c.append(p); }
    if (e.kind === 'rank') return c;
    ANSWERS.forEach(([a, ic, word], k) => { const b = key(ic, `${word}${e.n[k] ? ` ${e.n[k]}` : ''}`, word, () => ask({ t: 'calendar', do: 'answer', id: e.id, a }), e.mine === a ? 'main' : ''); b.dataset.a = a; b.setAttribute('aria-pressed', String(e.mine === a)); ks.append(b); });
    if (e.aerie) ks.append(key('aerie', 'Aerie', 'Go to your Aerie, to join it there', onAerie));
    ks.append(key('friend', 'Invite', 'Invite a friend', () => { inviting = inviting === e.id ? null : e.id; draw(); }));
    if (e.can) ks.append(key('close', 'Cancel', 'Cancel the event', () => twice(`cancel ${e.id}`, 'Tap again to cancel it for everybody', () => ask({ t: 'calendar', do: 'cancel', id: e.id })), 'danger'));
    c.append(ks);
    if (e.names?.length) c.append(text('p', 'pp-about ev-names', `Coming: ${e.names.join(', ')}`));
    if (inviting === e.id) {
      const box = doc.createElement('div'), fr = friends(); box.className = 'pp-keys ev-friends';
      box.append(...(fr.length ? fr.map((p) => key('me', p.name, `Invite ${p.name}`, () => ask({ t: 'calendar', do: 'invite', id: e.id, who: p.id }))) : [text('p', 'pp-about', 'No friends yet: add some under Friends.')]));
      c.append(box);
    }
    return c;
  }
  function draw() {
    const head = doc.createElement('div'); head.className = 'pp-keys';
    if (state.leads) head.append(key('date', 'New event', 'An event for your Wing', () => { if (!at.value) at.value = field(Math.ceil((Date.now() + 3600000) / 1800000) * 1800000); at.min = field(Date.now()); onForm(true); }, 'main ev-new'));
    list.replaceChildren(...(state.leads ? [head] : []), ...state.list.map(card));
    dotIcons(list);
  }
  return {
    take(m) {
      state = { leads: !!m.leads, list: m.list ?? [] }; off = (m.now ?? Date.now()) - Date.now();
      if (m.done === 'make') { name.value = at.value = place.value = words.value = ''; onForm(false); }
      if (m.done === 'invite') inviting = null;
      draw();
    },
    get open() { return state.list.filter((e) => e.kind !== 'rank' && !e.mine).length; },
    tick() { for (const b of list.querySelectorAll('.ev-in')) { const t = +b.dataset.at, s = count({ at: t }); if (b.textContent !== s) { b.textContent = s; b.classList.toggle('on', now() >= t); } } },
  };
}
