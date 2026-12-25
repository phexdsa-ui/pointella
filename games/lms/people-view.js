// Last Man Standing: the People page (docs/lms/people.md, docs/lms/friends.md). Full screen over the HUD, like the
// Wing page. Tabs: You (your name and number, the recovery code), Friends (requests, friends, people you met) and
// Blocked. A tap on a person anywhere (a chat line, the Wing page, a commander, these lists) opens them here.
//
//   const pv = createPeopleView({ before, send, onCopy, sysText, onGo })
//     send(m): { t: 'me' } | { t: 'code' } | { t: 'recover', code } | { t: 'people', do, ... } to the server; false: not connected
//     onCopy(text)          to the clipboard
//     sysText(sys)          a system as text; onGo(sys): to that system
//   pv.me(m)              the server's 'me': { kept, id, no, name, code } (kept false: this server keeps no players)
//   pv.code(text)         the new recovery code: shown until the page closes, the server does not know it any more
//   pv.take(m)            the server's 'people': { kept, friends, asks, sent, blocked, met, hide, said, done }
//   pv.took(m)            its 'person': { who, person }
//   pv.person(who, name)  open the page on one person; who: their public id
//   pv.asks               how many wait for your answer
//   pv.say(text)          a line under the page
//   pv.open(tab) / pv.close() / pv.isOpen
// Names come from people: they only ever go in as text.
import { dotIcon, dotIcons } from './icons.js';

const EVERY_MS = 15000;   // an open page asks again this often: who is online, where they are
const ago = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };

export function createPeopleView({ before, send, onCopy, sysText = () => '', onGo = () => {}, colorOf = () => 'var(--ink)', doc = document }) {
  const el = doc.createElement('div'); el.id = 'people'; el.hidden = true;
  el.innerHTML = `<div class="pp-in pt-panel">
  <div class="pp-top"><i class="ti" data-ic="friend"></i><b class="pp-title">People</b><button class="pt-key pp-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <nav class="pt-tabs stack pp-tabs" role="tablist">
    <button class="pt-tab" role="tab" data-tab="you" data-ic="me"><span>You</span></button>
    <button class="pt-tab" role="tab" data-tab="friends" data-ic="friend"><span>Friends</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="blocked" data-ic="blocked"><span>Blocked</span></button>
  </nav>
  <div class="pp-pane pp-friends" hidden>
    <div class="pp-row"><input class="pp-in-name" maxlength="24" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="Name #1234" aria-label="Name and number"><button class="pt-btn pp-ask">Ask</button></div>
    <div class="pp-list"></div>
    <label class="pp-hide"><input type="checkbox"> Appear offline to friends</label>
  </div>
  <div class="pp-pane pp-blocked" hidden><p class="pp-about">Their chat lines, requests and invitations do not reach you. They are not told, and they can still attack you.</p><div class="pp-list"></div></div>
  <div class="pp-pane pp-one" hidden></div>
  <div class="pp-pane pp-you">
    <p class="pp-off" hidden>This server keeps no players right now. Your game stays on this phone.</p>
    <div class="pp-kept" hidden>
      <div class="pp-card"><b class="pp-name"></b><span class="pp-no"></span><button class="pt-key pp-copyme" data-ic="copy" title="Copy your name and number"><span>Copy</span></button></div>
      <h3>Recovery code</h3>
      <p class="pp-about">Write it down. On a new phone it brings back your team, bank, Wing and looks. Whoever has the code can play as you.</p>
      <div class="pp-codebox" hidden><b class="pp-code"></b><button class="pt-key pp-copycode" data-ic="copy" title="Copy the code"><span>Copy</span></button></div>
      <button class="pt-btn pp-new"></button>
      <h3>Have a code?</h3>
      <p class="pp-about">Then this phone plays as that person. Who you are here now is left behind.</p>
      <div class="pp-row"><input class="pp-in-code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Recovery code"><button class="pt-btn pp-use">Use it</button></div>
    </div>
  </div>
  <p class="pp-say" role="status"></p></div>`;
  before.parentNode.insertBefore(el, before); dotIcons(el);
  const $ = (s) => el.querySelector(s);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  let me = null, sure = '', tab = 'you', one = null, timer = 0;   // one: the person shown, { who, name, p }
  let state = { friends: [], asks: [], sent: [], blocked: [], met: [], hide: false };
  let kept = true;     // sure: the key that waits for its second tap
  const say = (s) => { $('.pp-say').textContent = s; };
  const ask = (m) => { if (send(m) === false) say('Not connected: try again in a moment'); };
  // a tap that costs something (an old code, who you are here) needs a second one
  const twice = (id, why, fn) => { if (sure === id) { sure = ''; say(''); fn(); } else { sure = id; say(why); } };

  function paint() {
    $('.pp-off').hidden = !me || me.kept; $('.pp-kept').hidden = !me?.kept;
    if (!me?.kept) return;
    $('.pp-name').textContent = me.name; $('.pp-no').textContent = `#${me.no}`;
    $('.pp-new').textContent = me.code ? 'Make a new code' : 'Make a code';
  }
  // ---------- people in lists and one by one ----------
  const key = (ic, word, title, fn, cls = '') => { const b = doc.createElement('button'), s = doc.createElement('span'); b.type = 'button'; b.className = `pt-key ${cls}`; b.title = title; b.setAttribute('aria-label', title); s.textContent = word; b.append(s); dotIcon(b, ic); b.addEventListener('click', fn); return b; };
  const text = (tag, cls, s) => { const n = doc.createElement(tag); n.className = cls; n.textContent = s; return n; };
  const act = (what, who, more = {}) => ask({ t: 'people', do: what, who, ...more });
  const status = (p) => (p.friend !== 'yes' ? '' : p.on ? (p.sys != null ? `online · ${sysText(p.sys)}` : 'online') : p.seen ? ago(Date.now() - p.seen) : 'offline');
  function row(p, ...keys) {
    const r = doc.createElement('div'), b = doc.createElement('button'), nm = text('b', '', `${p.tag ? `[${p.tag}] ` : ''}${p.name}`);
    r.className = 'pp-person'; r.dataset.who = p.id; b.type = 'button'; b.className = 'pp-who'; b.title = `${p.name}: more`; nm.style.color = colorOf(p.team);
    b.append(nm, text('span', 'pp-no', `#${p.no}`), text('small', p.on ? 'on' : '', status(p) || (p.friend === 'sent' ? 'asked' : ''))); b.addEventListener('click', () => api.person(p.id, p.name));
    r.append(b, ...keys); return r;
  }
  const part = (title, rows) => (rows.length ? [text('h3', '', title), ...rows] : []);
  function lists() {
    el.querySelector('[data-tab="friends"] b').textContent = state.asks.length || '';
    $('.pp-friends .pp-list').replaceChildren(
      ...part('Want to be your friend', state.asks.map((p) => row(p, key('ok', 'Yes', `${p.name}: friends`, () => act('accept', p.id), 'main'), key('nope', 'No', `Not ${p.name}`, () => act('decline', p.id))))),
      ...part('Friends', state.friends.map((p) => row(p, ...(p.sys != null ? [key('jump', 'Go', `Go to ${p.name}`, () => { api.close(); onGo(p.sys); })] : [])))),
      ...part('Asked', state.sent.map((p) => row(p))),
      ...part('Met lately', state.met.filter((p) => p.friend === 'no').map((p) => row(p, key('friend', 'Add', `Ask ${p.name} to be friends`, () => act('ask', p.id))))),
      ...(state.friends.length + state.asks.length + state.met.length ? [] : [text('p', 'pp-about', 'Nobody yet. Type a name and number, or play where others are: they show up here.')]));
    $('.pp-hide input').checked = state.hide;
    $('.pp-blocked .pp-list').replaceChildren(...(state.blocked.length ? state.blocked.map((p) => row(p, key('ok', 'Unblock', `Unblock ${p.name}`, () => act('unblock', p.id)))) : [text('p', 'pp-about', 'Nobody.')]));
  }
  function drawOne() {
    const box = $('.pp-one'), p = one.p, id = one.who;
    if (box.contains(doc.activeElement) && doc.activeElement.tagName === 'INPUT') return;   // a note is being written: leave it
    const card = doc.createElement('div'); card.className = 'pp-card';
    const nm = text('b', 'pp-name', `${p?.tag ? `[${p.tag}] ` : ''}${p?.name ?? one.name ?? ''}`); if (p) nm.style.color = colorOf(p.team);
    card.append(nm, text('span', 'pp-no', p ? `#${p.no}` : ''));
    const keys = doc.createElement('div'); keys.className = 'pp-keys'; keys.append(key('back', 'Back', 'Back', () => show(tab === 'you' ? 'friends' : tab)));
    if (!p) { box.replaceChildren(card, text('p', 'pp-about', one.gone ? 'That player is gone.' : 'Looking…'), keys); return; }
    const more = [];
    if (p.friend === 'yes') {
      const note = doc.createElement('input'); note.className = 'pp-note'; note.maxLength = 60; note.value = p.note; note.placeholder = 'A note, only for you'; note.setAttribute('aria-label', 'Your note'); note.autocomplete = 'off'; note.enterKeyHint = 'done';
      note.addEventListener('change', () => act('note', id, { text: note.value })); note.addEventListener('keydown', (e) => { if (e.key === 'Enter') note.blur(); });
      more.push(text('p', 'pp-state', status(p)), note);
      if (p.sys != null) keys.append(key('jump', 'Go', `Go to ${p.name}`, () => { api.close(); onGo(p.sys); }, 'main'));
      keys.append(key('nope', 'Remove', `Remove ${p.name} from your friends`, () => twice(`un ${id}`, `Tap again to remove ${p.name}`, () => act('unfriend', id)), 'danger'));
    } else if (!p.blocked) {
      if (p.friend === 'asks') keys.append(key('ok', 'Accept', `${p.name}: friends`, () => act('accept', id), 'main'), key('nope', 'Decline', `Not ${p.name}`, () => act('decline', id)));
      else if (p.friend === 'sent') more.push(text('p', 'pp-state', 'Asked: waiting for an answer'));
      else keys.append(key('friend', 'Add friend', `Ask ${p.name} to be friends`, () => act('ask', id), 'main'));
    } else more.push(text('p', 'pp-state', 'Blocked'));
    keys.append(p.blocked ? key('ok', 'Unblock', `Unblock ${p.name}`, () => act('unblock', id)) : key('blocked', 'Block', `Block ${p.name}: no chat lines, requests or invitations`, () => twice(`block ${id}`, `Tap again to block ${p.name}`, () => act('block', id)), 'danger'),
      key('bug', 'Report', `Report ${p.name}`, () => { reporting.hidden = !reporting.hidden; if (!reporting.hidden) reporting.querySelector('input').focus(); }));
    const reporting = doc.createElement('div'), why = doc.createElement('input'), go = doc.createElement('button'); reporting.className = 'pp-row'; reporting.hidden = true;
    why.maxLength = 300; why.placeholder = 'What happened?'; why.setAttribute('aria-label', 'What happened'); go.className = 'pt-btn'; go.textContent = 'Send report';
    go.addEventListener('click', () => { if (!why.value.trim()) { say('Write what happened'); return; } act('report', id, { text: why.value.trim() }); reporting.hidden = true; });
    reporting.append(why, go);
    box.replaceChildren(card, ...more, keys, reporting);
  }
  function show(t) {
    if (t !== 'one') { tab = t; one = null; }
    sure = ''; say('');
    for (const b of el.querySelectorAll('.pp-tabs .pt-tab')) { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    for (const p of ['you', 'friends', 'blocked', 'one']) $(`.pp-${p}`).hidden = p !== t;
    if (!kept && t !== 'you') show('you');
  }
  for (const b of el.querySelectorAll('.pp-tabs .pt-tab')) b.addEventListener('click', () => { show(b.dataset.tab); if (b.dataset.tab !== 'you') ask({ t: 'people' }); });
  const askName = () => { const v = $('.pp-in-name').value.trim(); if (!/#\s*\d{4}$/.test(v)) { say('A name and its number, like Ann #4821'); return; } ask({ t: 'people', do: 'ask', name: v }); };
  $('.pp-ask').addEventListener('click', askName);
  $('.pp-in-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') askName(); });
  $('.pp-hide input').addEventListener('change', (e) => ask({ t: 'people', do: 'hide', on: e.target.checked }));
  $('.pp-close').addEventListener('click', () => api.close());
  $('.pp-copyme').addEventListener('click', () => onCopy(`${me.name} #${me.no}`));
  $('.pp-copycode').addEventListener('click', () => onCopy($('.pp-code').textContent));
  $('.pp-new').addEventListener('click', () => { if (me.code) twice('new', 'Your old code stops working. Tap again for a new one', () => ask({ t: 'code' })); else ask({ t: 'code' }); });
  const use = () => {
    const code = $('.pp-in-code').value.trim();
    if (code.replace(/[^a-z0-9]/gi, '').length !== 16) { say('A code has 16 letters and numbers'); return; }
    twice(`use ${code}`, 'This phone will play as that person. Tap again to go on', () => ask({ t: 'recover', code }));
  };
  $('.pp-use').addEventListener('click', use);
  $('.pp-in-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') use(); });

  const api = {
    el, say,
    get isOpen() { return !el.hidden; },
    get asks() { return state.asks.length; },
    me(m) { me = m; kept = !!m.kept; paint(); },
    take(m) {
      kept = m.kept !== false; if (!kept) { if (!el.hidden) show('you'); return; }
      state = { ...state, ...m }; lists();
      if (m.done === 'ask') $('.pp-in-name').value = '';
      if (el.hidden) return;
      if (m.done) sure = '';
      if (m.said || m.done) say(m.said ?? '');
      if (one) ask({ t: 'people', do: 'look', who: one.who });
    },
    took(m) { if (one?.who !== m.who) return; one.p = m.person; one.gone = !m.person; drawOne(); },
    person(who, name = '') { if (el.hidden) api.open('friends'); one = { who, name, p: null }; $('.pp-one').replaceChildren(); drawOne(); show('one'); ask({ t: 'people', do: 'look', who }); },
    code(text) { $('.pp-code').textContent = text; $('.pp-codebox').hidden = false; me = { ...me, code: true }; paint(); say(''); },
    open(t = 'you') {
      el.hidden = false; show(t); paint(); lists(); ask({ t: 'me' }); if (t !== 'you') ask({ t: 'people' });
      clearInterval(timer); timer = setInterval(() => { if (tab === 'friends' || one) ask({ t: 'people' }); }, EVERY_MS);
    },
    close() { el.hidden = true; clearInterval(timer); one = null; $('.pp-code').textContent = ''; $('.pp-codebox').hidden = true; $('.pp-in-code').value = ''; },
  };
  return api;
}
