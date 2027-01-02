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
import { inLang, t, wait, when, t as txt } from '../../ui/text.js';

const ANSWERS = [['yes', 'ok', txt('Yes')], ['maybe', 'time', txt('Maybe')], ['no', 'nope', txt('No')]];
// what a datetime-local field holds
const field = (at) => new Date(at - new Date(at).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function createEventList({ list, form, ask, say, twice, key, text, pills = () => {}, friends = () => [], here = () => '', onAerie = () => {}, onPerson = () => {}, onForm = () => {}, doc = document }) {
  let state = { leads: false, list: [] }, off = 0, inviting = null;   // off: the server's clock less this phone's; inviting: the event whose friends are shown
  const now = () => Date.now() + off;
  const inKind = (e, s) => (e.kind === 'wing' ? s : inLang(s));   // the game's own events come in English, a Wing's are its people's words
  const inForm = (tag, cls, more) => Object.assign(doc.createElement(tag), { className: cls }, more);
  const name = inForm('input', 'ev-title', { maxLength: 40, placeholder: txt('What is it?'), autocomplete: 'off' }), at = inForm('input', 'ev-at', { type: 'datetime-local' }),
    place = inForm('input', 'ev-place', { maxLength: 40, placeholder: txt('Where? C25 512:488'), autocomplete: 'off', spellcheck: false }), words = inForm('textarea', 'ev-text', { maxLength: 200, rows: 3, placeholder: txt('More about it') });
  for (const [f, s] of [[name, txt('Name of the event')], [at, txt('When, in your time')], [place, txt('Where')], [words, txt('More about it')]]) f.setAttribute('aria-label', s);
  const weekly = inForm('input', 'ev-weekly', { type: 'checkbox' }), every = inForm('label', 'ev-every'); every.append(weekly, text('span', '', txt('Every week, until it is cancelled')));
  const keys = inForm('div', 'pp-keys'), spot = inForm('div', 'pp-row');
  spot.append(place, key('target', txt('Here'), txt('The place you look at now'), () => { place.value = here(); }));
  keys.append(key('back', txt('Back'), txt('Back to the events'), () => onForm(false)), key('ok', txt('Make it'), txt('Show it to your Wing'), () => {
    const t = new Date(at.value).getTime();
    if (name.value.trim().length < 3) { say(txt('Give it a name')); return; }
    if (!Number.isFinite(t)) { say(txt('When is it?')); return; }
    say(''); ask({ t: 'calendar', do: 'make', title: name.value, at: t - off, place: place.value.trim(), text: words.value, ...(weekly.checked && { weekly: true }) });
  }, 'main ev-make'));
  form.append(text('p', 'pp-to', txt('An event for your Wing')), name, at, text('p', 'pp-about', txt('In your own time: everybody sees it in theirs.')), every, spot, words, keys);

  const count = (e) => (now() < e.at ? t('in {time}', { time: wait((e.at - now()) / 1000) }) : t('on now'));
  function card(e) {
    const c = doc.createElement('div'), top = doc.createElement('div'), i = doc.createElement('i'), info = doc.createElement('p'), ks = doc.createElement('div');
    c.className = `ev-card ${e.kind}`; c.dataset.id = e.id; top.className = 'pp-card'; i.className = 'ti'; i.dataset.ic = e.kind === 'wing' ? 'wing' : e.kind === 'rank' ? 'time' : 'date'; info.className = 'ev-when'; ks.className = 'pp-keys';
    const cnt = text('b', 'ev-in', count(e)); cnt.dataset.at = e.at; cnt.classList.toggle('on', now() >= e.at);
    top.append(i, text('b', 'ev-name', inKind(e, e.title)), cnt);
    info.append(text('span', '', when(e.at)));
    if (e.weekly) info.append(text('span', 'ev-again', txt('every week')));
    if (e.place) { const p = text('span', 'ev-where', ` ${e.place}`); pills(p); info.append(p); }
    c.append(top, info);
    if (e.kind === 'wing') { const by = text('button', 'ev-by', `[${e.tag}] ${e.by ?? ''}`); by.type = 'button'; by.title = txt('{by}: more', { by: e.by }); by.addEventListener('click', () => onPerson(e.who, e.by)); c.append(by); }
    if (e.text) { const p = text('p', 'ev-text', inKind(e, e.text)); pills(p); c.append(p); }
    if (e.kind === 'rank') return c;
    ANSWERS.forEach(([a, ic, word], k) => { const b = key(ic, `${word}${e.n[k] ? ` ${e.n[k]}` : ''}`, word, () => ask({ t: 'calendar', do: 'answer', id: e.id, a }), e.mine === a ? 'main' : ''); b.dataset.a = a; b.setAttribute('aria-pressed', String(e.mine === a)); ks.append(b); });
    if (e.aerie) ks.append(key('aerie', txt('Aerie'), txt('Go to your Aerie, to join it there'), onAerie));
    ks.append(key('friend', txt('Invite'), txt('Invite a friend'), () => { inviting = inviting === e.id ? null : e.id; draw(); }));
    if (e.can) ks.append(key('close', txt('Cancel'), txt('Cancel the event'), () => twice(`cancel ${e.id}`, txt('Tap again to cancel it for everybody'), () => ask({ t: 'calendar', do: 'cancel', id: e.id })), 'danger'));
    c.append(ks);
    if (e.names?.length) c.append(text('p', 'pp-about ev-names', txt('Coming: {list}', { list: e.names.join(', ') })));
    if (inviting === e.id) {
      const box = doc.createElement('div'), fr = friends(); box.className = 'pp-keys ev-friends';
      box.append(...(fr.length ? fr.map((p) => key('me', p.name, txt('Invite {name}', { name: p.name }), () => ask({ t: 'calendar', do: 'invite', id: e.id, who: p.id }))) : [text('p', 'pp-about', txt('No friends yet: add some under Friends.'))]));
      c.append(box);
    }
    return c;
  }
  function draw() {
    const head = doc.createElement('div'); head.className = 'pp-keys';
    if (state.leads) head.append(key('date', txt('New event'), txt('An event for your Wing'), () => { if (!at.value) at.value = field(Math.ceil((Date.now() + 3600000) / 1800000) * 1800000); at.min = field(Date.now()); onForm(true); }, 'main ev-new'));
    list.replaceChildren(...(state.leads ? [head] : []), ...state.list.map(card));
    dotIcons(list);
  }
  return {
    take(m) {
      state = { leads: !!m.leads, list: m.list ?? [] }; off = (m.now ?? Date.now()) - Date.now();
      if (m.done === 'make') { name.value = at.value = place.value = words.value = ''; weekly.checked = false; onForm(false); }
      if (m.done === 'invite') inviting = null;
      draw();
    },
    get open() { return state.list.filter((e) => e.kind !== 'rank' && !e.mine && !(e.kind === 'all' && e.weekly)).length; },
    tick() { for (const b of list.querySelectorAll('.ev-in')) { const t = +b.dataset.at, s = count({ at: t }); if (b.textContent !== s) { b.textContent = s; b.classList.toggle('on', now() >= t); } } },
  };
}
