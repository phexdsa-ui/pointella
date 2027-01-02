// Last Man Standing: the People page (docs/lms/people.md, docs/lms/friends.md). Full screen over the HUD, like the
// Wing page. Tabs: Mail (docs/lms/mail.md), Events (docs/lms/events.md, event-list.js), Friends (requests, friends, people you met), Blocked and You (your name
// and number, the recovery code, what is kept of you). A tap on a person anywhere (a chat line, the Wing page, a commander, these lists) opens them here.
//
//   const pv = createPeopleView({ before, send, onCopy, sysText, onGo })
//     send(m): { t: 'google', do } | { t: 'others' } | { t: 'me' } | { t: 'code' } | { t: 'recover', code } | { t: 'people', do, ... } to the server; false: not connected
//     onCopy(text)          to the clipboard
//     dress(node, text, pills, shown)   another person's words in a group chat, to be translated (translate.js)
//     pills(node)           coordinates in a text become keys (chat.js); leads(): you may write to your whole Wing
//     here()                the place you look at, as text; onAerie(): to your team's Aerie
//     sysText(sys)          a system as text; onGo(sys): to that system
//   pv.me(m)              the server's 'me': { kept, id, no, name, code } (kept false: this server keeps no players)
//   pv.code(text)         the new recovery code: shown until the page closes, the server does not know it any more
//   pv.google(m)          the server's 'google' (docs/lms/google.md): { waiting } or { found: { name, no }, saved }
//   pv.signed(code)       the app was opened again from the sign-in page, with its number; pv.arrived(): connected (again)
//   players()             the other players of this phone, [{ id, name, no }]; onPlay(id) plays as one, onForget(id) takes one off
//   onGoogle(ticket)      opens the sign-in page in the browser; false: it could not
//   pv.take(m)            the server's 'people': { kept, friends, asks, sent, blocked, met, hide, said, done }
//   pv.took(m)            its 'person': { who, person }
//   pv.mail(m)            the server's 'mail': { list, unread, only, got }; pv.mailed(to): it is on its way
//   pv.write({ who, name, text, re, wing })   a new mail; without who the page asks for whom
//   pv.groups(m), pv.group(m), pv.groupLine(m)   the group chats (group-list.js); pv.openGroups() from the chat; pv.groupsNew: lines not read
//   pv.calendar(m)        the server's 'calendar' (event-list.js); pv.events: how many wait for your yes or no
//   pv.unread             mails not read yet
//   pv.person(who, name)  open the page on one person; who: their public id
//   pv.asks               how many wait for your answer
//   pv.say(text)          a line under the page
//   pv.open(tab) / pv.close() / pv.isOpen
// Names come from people: they only ever go in as text.
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { createEventList } from './event-list.js';
import { createGroupList } from './group-list.js';
import { createChainList } from './chain-list.js';
import { mailCard, wornCard, wornTitle } from './mail-cards.js';
import { answerKeys } from './notice-list.js';
import { STRUCT } from './build.js';
import { portraitOf } from './commander.js';
import { ago, inLang, t as txt, wait } from '../../ui/text.js';
import { createWindow } from '../../ui/window.js';

const EVERY_MS = 15000;   // an open page asks again this often: who is online, where they are

export function createPeopleView({ before, send, onCopy, sysText = () => '', onGo = () => {}, colorOf = () => 'var(--ink)', pills = () => {}, leads = () => false, here = () => '', onAerie = () => {}, onGoogle = () => false, players = () => [], bank = () => ({}), onMend = () => {}, onShow = () => {}, onPlace = () => {}, onPlay = () => {}, onForget = () => {}, dress = () => {}, doc = document }) {
  const win = createWindow({ id: 'people', before, doc, say: '.pp-say', tabs: '.pp-tabs', html: `<div class="pp-in pt-panel">
  <div class="pp-top"><i class="ti" data-ic="friend"></i><b class="pp-title">People</b><button class="pt-key pp-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <nav class="pt-tabs stack pp-tabs" role="tablist">
    <button class="pt-tab" role="tab" data-tab="mail" data-ic="mail"><span>Mail</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="events" data-ic="date"><span>Events</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="friends" data-ic="friend"><span>Friends</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="blocked" data-ic="blocked"><span>Blocked</span></button>
    <button class="pt-tab" role="tab" data-tab="you" data-ic="me"><span>You</span></button>
  </nav>
  <div class="pp-pane pp-mail" hidden>
    <div class="pp-keys"><button class="pt-key main pp-write" data-ic="mail" title="Write to someone"><span>Write</span></button><button class="pt-key pp-towing" data-ic="wing" title="Write to your whole Wing"><span>To the Wing</span></button><button class="pt-key pp-newgroup" data-ic="people" title="A chat with some of your friends and your Wing"><span>New group</span></button><button class="pt-key pp-tidy" data-ic="takedown" title="Delete every mail you have read; kept ones stay"><span>Delete read</span></button></div>
    <div class="pp-list"></div>
    <label class="pp-hide pp-only"><input type="checkbox"> Only friends and my Wing may write to me</label>
  </div>
  <div class="pp-pane pp-letter" hidden></div>
  <div class="pp-pane pp-group" hidden></div>
  <div class="pp-pane pp-group-form" hidden></div>
  <div class="pp-pane pp-group pp-chain" hidden></div>
  <div class="pp-pane pp-new-mail" hidden>
    <p class="pp-to"></p>
    <div class="pp-whom"><input class="pp-in-to" maxlength="24" autocomplete="off" spellcheck="false" placeholder="Name #1234" aria-label="To: name and number"><div class="pp-keys pp-picks"></div></div>
    <textarea class="pp-text" maxlength="500" rows="6" placeholder="Your message" aria-label="Your message"></textarea>
    <div class="pp-keys"><button class="pt-key pp-no-send" data-ic="back" title="Back"><span>Back</span></button><button class="pt-key main pp-send" data-ic="say" title="Send"><span>Send</span></button><span class="pp-left"></span></div>
  </div>
  <div class="pp-pane pp-events" hidden></div>
  <div class="pp-pane pp-new-event" hidden></div>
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
      <div class="pp-self"><i class="pp-face"><i class="ti" data-ic="me"></i></i><b class="pp-name"></b><span class="pp-no"></span><span class="pp-safe"></span></div>
      <div class="pp-others-here">
        <h3 class="pp-h"></h3>
        <div class="pp-list pp-players"></div>
        <div class="pp-player pp-google" hidden><i class="ti" data-ic="plus"></i><span><b class="pp-g-name"></b><small class="pp-g-text"></small></span><button class="pt-key pp-g-go" title="Sign in with Google, in your browser"><span></span></button></div>
        <button class="pt-key pp-g-num" data-ic="count" hidden><span>I have the number from the browser</span></button>
        <button class="pt-key pp-to-more" data-ic="info" title="Recovery code, other phones, what is kept of you"><span>Codes, other phones, privacy</span></button>
      </div>
    </div>
  </div>
  <div class="pp-pane pp-wait" hidden>
    <b class="pp-lead"></b>
    <p class="pp-about">When it says you are signed in, come back here. It shows a number? Type it:</p>
    <label class="pp-num"><i></i><i></i><i></i><i></i><i></i><i></i><input class="pp-g-code" maxlength="7" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="done" aria-label="The number from the browser"></label>
    <div class="pp-keys"><button class="pt-btn pp-w-stay"></button><button class="pt-btn pp-w-again">Open the browser again</button></div>
  </div>
  <div class="pp-pane pp-switch" hidden>
    <b class="pp-lead"></b>
    <div class="pp-two"><div class="pp-self pp-from"><i class="pp-face"><i class="ti" data-ic="me"></i></i><b></b><span class="pp-no"></span><span class="pp-safe"></span></div><i class="ti" data-ic="next"></i><div class="pp-self pp-into"><i class="pp-face"><i class="ti" data-ic="me"></i></i><b></b><span class="pp-no"></span></div></div>
    <div class="pp-codebox" hidden><b class="pp-code"></b><button class="pt-key pp-copycode" data-ic="copy" title="Copy the code"><span>Copy</span></button></div>
    <div class="pp-keys"><button class="pt-btn pp-g-stay"></button><button class="pt-btn pp-g-save" hidden>Make a recovery code first</button><button class="pt-btn primary pp-g-take"></button></div>
  </div>
  <div class="pp-pane pp-more" hidden>
    <div class="pp-keys"><button class="pt-key pp-back-you" data-ic="back" title="Back"><span>Back</span></button><button class="pt-key pp-copyme" data-ic="copy" title="Copy your name and number"><span>Copy my name and number</span></button></div>
      <details class="pp-fold pp-f-code"><summary>Recovery code<small></small></summary>
        <p class="pp-about">Write it down. On a new phone it brings back your team, bank, Wing and looks. Whoever has the code can play as you.</p>
        <div class="pp-codebox" hidden><b class="pp-code"></b><button class="pt-key pp-copycode" data-ic="copy" title="Copy the code"><span>Copy</span></button></div>
        <button class="pt-btn pp-new"></button>
      </details>
      <details class="pp-fold pp-f-have"><summary>I have a code</summary>
        <p class="pp-about">Then this phone plays as that person. Who you are here now is left behind.</p>
        <div class="pp-row"><input class="pp-in-code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Recovery code"><button class="pt-btn pp-use">Use it</button></div>
      </details>
      <details class="pp-fold pp-f-phones"><summary>Phones and Google</summary>
        <p class="pp-about">Lost a phone? Every other phone and browser that plays as you is signed out. This one stays.</p>
        <button class="pt-btn pp-others">Sign out my other phones</button>
        <button class="pt-btn pp-g-off" hidden>Disconnect Google</button>
      </details>
      <details class="pp-fold pp-f-kept"><summary>What is kept of you</summary>
        <p class="pp-about">On this phone: the players used on it, so you can switch. On the game's server: your name and number, team, Wing, bank, looks, what you built, when you were last here, your friends and blocked list, your mail, your groups and what you write there, your answers to events, and your Wing's notices: what you write, read and answer there. When somebody reads the chat with Translate on, the lines they read, also yours, go to Microsoft Translator, without your name; it does not keep them. If you connect Google: the number Google has for your account, not your name or email. No email address, no phone number, no password. Mail is not encrypted against whoever runs the server: do not write secrets. Letters between players stay until you delete them: each side has its own copy, so what you sent stays with the other, without your name once you delete your data. Other mail goes after 3 to 30 days, what you keep after 90. Backups are gone after seven days. Reports about players, and the server's log of them, are read by whoever runs the game.</p>
        <p class="pp-about">Questions about your data? Write to <b class="pp-contact">phex.dsa@gmail.com</b></p>
        <button class="pt-btn pp-erase">Delete my data</button>
      </details>
      <details class="pp-fold pp-f-players"><summary>Players on this phone</summary>
        <p class="pp-about">Whoever holds this phone can play as them. Forget one, and this phone needs its Google account or its recovery code again.</p>
        <div class="pp-keys pp-forget"></div>
      </details>
  </div>
  <p class="pp-say" role="status"></p></div>` });
  const { el, $, say, wordKey: key, tag: text } = win;
  let me = null, sure = '', tab = 'mail', one = null, timer = 0, clock = 0;   // one: the person shown, { who, name, p }
  let state = { friends: [], asks: [], sent: [], blocked: [], met: [], hide: false };
  let kept = true;     // sure: the key that waits for its second tap
  const ask = (m) => { const up = send(m); if (up === false) say(txt('Not connected: try again in a moment')); return up; };
  // a tap that costs something (an old code, who you are here) needs a second one
  const twice = (id, why, fn) => { if (sure === id) { sure = ''; say(''); fn(); } else { sure = id; say(why); } };

  function paint() {
    $('.pp-off').hidden = !me || me.kept; $('.pp-kept').hidden = !me?.kept;
    if (!me?.kept) return;
    $('.pp-you .pp-name').textContent = me.name; $('.pp-you .pp-no').textContent = `#${me.no}`;
    $('.pp-new').textContent = me.code ? txt('Make a new code') : txt('Make a code');
    paintGoogle();
  }
  // ---------- Google (docs/lms/google.md) ----------
  const HANDED = 'lms.google', memory = () => { try { return doc.defaultView.localStorage; } catch { return null; } };
  let ticket = '', found = null, waits = false;   // ticket: of the sign-in under way; waits: its page is up; found: the Google account plays as somebody else, { name, no, saved }, or as nobody yet, { neu }
  let link = '', sent = false;   // sent: a number went to the server, the next answer says how it went; link: the number that came back with the app's link
  const safety = (box, words) => { const how = me.google?.linked ? 'google' : me.code ? 'code' : 'no'; box.dataset.safe = how; box.textContent = words ?? { google: txt('Saved with Google'), code: txt('Saved with a recovery code'), no: txt('Only on this phone') }[how]; };
  function player(p) {
    const r = doc.createElement('div'), i = doc.createElement('i'), t = doc.createElement('span'), go = doc.createElement('button'); r.className = 'pp-player'; r.dataset.id = p.id; i.className = 'ti'; i.dataset.ic = 'me';
    t.append(text('b', '', p.name), text('b', 'pp-no', ` #${p.no}`), text('small', '', txt('Played on this phone'))); go.type = 'button'; go.className = 'pt-key main'; go.title = txt('Play as {name}', { name: p.name }); go.append(text('span', '', txt('Play'))); go.addEventListener('click', () => onPlay(p.id));
    r.append(i, t, go); dotIcons(r); return r;
  }
  function paintGoogle() {
    const G = me.google, here = players();
    safety($('.pp-you .pp-safe')); $('.pp-you .pp-self').dataset.safe = $('.pp-you .pp-safe').dataset.safe;
    $('.pp-f-code small').textContent = me.code ? txt('You have one') : ''; $('.pp-g-off').hidden = !G?.linked;
    $('.pp-h').textContent = G?.linked || here.length ? txt('Switch player') : txt('Keep your player'); $('.pp-h').hidden = !G && !here.length;
    $('.pp-players').replaceChildren(...here.map(player)); $('.pp-f-players').hidden = !here.length;
    $('.pp-forget').replaceChildren(...here.map((p) => key('takedown', txt('Forget {name}', { name: p.name }), txt('Forget {name} #{no} on this phone', { name: p.name, no: p.no }), () => twice(`forget ${p.id}`, txt('Without a Google account or a code nobody can play as {name} again. Tap again to forget', { name: p.name }), () => { onForget(p.id); paint(); }), 'danger')));
    $('.pp-google').hidden = !G; $('.pp-g-num').hidden = !G?.waiting;
    $('.pp-google').classList.toggle('first', !!G && !G.linked); $('.pp-g-go').classList.toggle('main', !!G && !G.linked);
    $('.pp-g-name').textContent = G?.linked ? txt('Another player') : txt('Google');
    $('.pp-g-text').textContent = G?.linked ? txt('With another Google account') : txt('The same player on every phone. Played before? Come back.');
    $('.pp-g-go span').textContent = txt('Sign in');
    $('.pp-wait .pp-lead').textContent = G?.linked ? txt('Pick your other Google account in the browser') : txt('Sign in in your browser'); $('.pp-w-stay').textContent = G?.linked ? txt('Stay {name}', { name: me.name }) : txt('Not now');
    if (!found) return;
    const from = $('.pp-from'), into = $('.pp-into');
    $('.pp-switch .pp-lead').textContent = found.neu ? txt('Start a new player?') : txt('Switch to {name}?', { name: found.name });
    from.querySelector('b').textContent = me.name; from.querySelector('.pp-no').textContent = `#${me.no}`; safety(from.querySelector('.pp-safe'), G?.linked || me.code ? txt('Stays safe') : txt('Stays on this phone only'));
    into.querySelector('b').textContent = found.neu ? txt('New player') : found.name; into.querySelector('.pp-no').textContent = found.neu ? txt('with this Google account') : `#${found.no}`;
    $('.pp-g-take').textContent = found.neu ? txt('Start a new player') : txt('Play as {name}', { name: found.name }); $('.pp-g-stay').textContent = txt('Stay {name}', { name: me.name }); $('.pp-g-save').hidden = found.saved || me.code;
  }
  // which page the sign-in is on: the number, the question, or none (Phex: the key to switch "was there at start but not after")
  const step = () => { const p = found ? 'switch' : waits ? 'wait' : 'you'; if (el.hidden) api.open('you'); if ($(`.pp-${p}`).hidden) show(p); };
  const digits = () => $('.pp-g-code').value.replace(/\D/g, '').slice(0, 6);
  function boxes() { const d = digits(); [...el.querySelectorAll('.pp-num i')].forEach((b, n) => { b.textContent = d[n] ?? ''; b.classList.toggle('now', n === d.length); }); }
  const typed = () => { if (digits().length !== 6) { say(txt('The number has six digits')); return; } say(''); sendNumber(digits()); };
  function sendNumber(code) { sent = true; ask({ t: 'google', do: 'code', code }); }
  function done() { ticket = ''; found = null; waits = false; $('.pp-g-code').value = ''; boxes(); }
  // in a browser the sign-in page leaves the number where only this site can read it: nobody has to type
  function handed() {
    let x = null; try { x = JSON.parse(memory()?.getItem(HANDED) ?? 'null'); } catch { /* not ours */ }
    if (!ticket || x?.ticket !== ticket) return;
    memory().removeItem(HANDED); sendNumber(x.code);
  }
  doc.defaultView.addEventListener('storage', (e) => { if (e.key === HANDED) handed(); });
  function begin() {
    const t = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (ask({ t: 'google', do: 'start', ticket: t }) === false) return;
    done(); ticket = t; waits = true; me.google.waiting = false; paintGoogle(); step(); say(onGoogle(t) === false ? txt('The browser did not open: allow new windows for this page') : '');
  }
  const stay = () => { done(); me.google.waiting = false; paintGoogle(); step(); };
  $('.pp-g-go').addEventListener('click', begin); $('.pp-w-again').addEventListener('click', begin);
  $('.pp-g-num').addEventListener('click', () => { waits = true; step(); $('.pp-g-code').focus(); });
  $('.pp-g-take').addEventListener('click', () => { ticket = ''; ask({ t: 'google', do: 'take' }); });
  $('.pp-g-stay').addEventListener('click', stay); $('.pp-w-stay').addEventListener('click', stay);
  $('.pp-to-more').addEventListener('click', () => { if (!me?.google && !me?.code) $('.pp-f-code').open = true; show('more'); });
  $('.pp-back-you').addEventListener('click', () => show('you'));
  $('.pp-g-off').addEventListener('click', () => twice('g-off', me.code ? txt('Your Google account will not open this player any more. Tap again to disconnect') : txt('You have no recovery code: without Google only this phone can play as you. Tap again to disconnect'), () => ask({ t: 'google', do: 'off' })));
  $('.pp-g-code').addEventListener('input', () => { boxes(); if (digits().length === 6) typed(); });
  $('.pp-g-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') typed(); });
  $('.pp-g-save').addEventListener('click', () => ask({ t: 'code' }));
  $('.pp-others').addEventListener('click', () => twice('others', txt('Tap again to sign out every other phone and browser'), () => ask({ t: 'others' })));
  // ---------- mail ----------
  let post = { list: [], unread: 0, only: false }, letter = null, draft = null;   // letter: the n of the mail shown; draft: { who, name, re, wing }
  const ICON = { player: 'mail', wing: 'wing', notice: 'wing', report: 'time', news: 'info', event: 'date', worn: 'repair' }, FROM = { report: txt('While you were away'), news: txt('News') };
  // what the game writes comes in English and shows in the player's language; what people write stays as it is
  const local = (x) => (x.kind === 'report' ? { ...x, lines: x.lines.map(([at, s]) => [at, inLang(s)]) } : x.kind === 'news' ? { ...x, title: inLang(x.title), text: inLang(x.text) } : x.kind === 'event' || x.ev ? { ...x, title: inLang(x.title), text: inLang(x.text) } : x);
  const from = (x) => (x.kind === 'worn' ? wornTitle(x.things) : x.kind === 'event' ? x.title : FROM[x.kind]) ?? (x.kind === 'wing' || x.kind === 'notice' ? `[${x.tag}] ${x.name}` : x.name);
  const first = (x) => (x.kind === 'worn' ? x.things.map((t) => txt(STRUCT[t.kind].name)).join(', ') : x.kind === 'news' ? x.title : x.kind === 'report' ? x.lines.at(-1)[1] : x.text).replace(/\s+/g, ' ');
  function mails() {
    el.querySelector('[data-tab="mail"] b').textContent = post.unread + groups.unread + chains.unread || ''; $('.pp-tidy').hidden = !post.list.some((x) => x.read && !x.kept);
    const chats = groups.rows(), talks = chains.rows();
    $('.pp-only input').checked = post.only; $('.pp-towing').hidden = !leads();
    $('.pp-mail .pp-list').replaceChildren(...(chats.length ? [text('h3', '', txt('Groups')), ...chats, text('h3', '', txt('Letters'))] : []), ...(post.list.length + talks.length ? [...talks, ...post.list.map((x) => {
      const b = doc.createElement('button'), i = doc.createElement('i'); b.type = 'button'; b.className = `pp-who pp-item${x.read ? '' : ' new'}`; b.dataset.n = x.n; b.dataset.at = x.at; i.className = 'ti'; i.dataset.ic = ICON[x.kind];
      b.append(i, text('b', '', from(x)), text('small', '', `${ago((Date.now() - x.at) / 1000)}${x.kept ? txt(' · kept') : ''}`), text('span', 'pp-first', first(x)));
      b.addEventListener('click', () => { letter = x.n; drawLetter(); show('letter'); if (!x.read) ask({ t: 'mail', do: 'read', n: x.n }); }); return b;
    })].sort((a, b) => b.dataset.at - a.dataset.at) : [text('p', 'pp-about', txt('No mail yet.'))]));
    dotIcons($('.pp-mail .pp-list'));
  }
  function drawLetter() {
    const x = post.list.find((y) => y.n === letter); if (!x) { if (!$('.pp-letter').hidden) show('mail'); return; }
    const goes = text('p', 'pp-goes', txt('This mail goes in {time}', { time: wait(Math.max(60, (x.until - Date.now()) / 1000), { tight: true, seconds: false }) }));
    const top = doc.createElement('div'), body = text('div', 'pp-body', ''), keys = doc.createElement('div'); top.className = 'pp-card'; keys.className = 'pp-keys';
    if (x.kind === 'worn') {
      const c = wornCard({ doc, things: x.things, have: bank(), key, on: { mend: (t) => onMend(t), show: (t) => { api.close(); onShow(t); } } });
      keys.append(key('back', txt('Back'), txt('Back to the mail'), () => show('mail'), 'gl-back'));
      $('.pp-letter').replaceChildren(mailCard(doc, { ...c, face: portraitOf('mechanic'), title: wornTitle(x.things), when: `Nova · ${ago((Date.now() - x.at) / 1000)}`, foot: [...c.foot, goes.textContent] }), keys); dotIcons($('.pp-letter')); return;
    }
    // a Wing's notice (notice-list.js): its text with the keys to answer, as long as it runs
    const about = x.kind === 'notice' && mailCard(doc, { ic: 'wing', title: from(x), when: ago((Date.now() - x.at) / 1000), about: x.text, keys: x.notice ? answerKeys(x.notice, key, (m) => ask({ t: 'notices', ...m }), (p) => { api.close(); onPlace(p); }) : [], foot: [x.notice?.can ? txt('{n} of {all} read', { n: x.notice.read, all: x.notice.sent }) : '', goes.textContent] });
    if (about) pills(about.querySelector('p'));
    top.append(text('b', 'pp-name', x.kind === 'news' ? x.title : from(x)), text('span', 'pp-no', ago((Date.now() - x.at) / 1000)));
    if (x.kind === 'report') body.append(...x.lines.map(([at, s]) => { const r = text('p', '', s); r.append(text('small', '', ` ${ago((Date.now() - at) / 1000)}`)); return r; }).reverse());
    else body.textContent = x.text;
    pills(body);
    keys.append(key('back', txt('Back'), txt('Back to the mail'), () => show('mail')));
    if (x.from) keys.append(key('mail', txt('Reply'), txt('Answer {name}', { name: x.name }), () => chains.open(x.from, x.name), 'main'), key('friend', txt('Player'), txt('{name}: friend, block, report', { name: x.name }), () => api.person(x.from, x.name)));
    if (x.ev) keys.append(key('date', txt('Events'), txt('Look at the event'), () => { show('events'); ask({ t: 'calendar' }); }, x.from ? '' : 'main'));
    if (x.kind !== 'news') keys.append(key(x.kept ? 'ok' : 'place', x.kept ? txt('Kept') : txt('Keep'), x.kept ? txt('Kept: tap to let it go at its usual time') : txt('Keep it for {n} days', { n: 90 }), () => ask({ t: 'mail', do: 'keep', n: x.n, on: !x.kept })));
    keys.append(key('takedown', txt('Delete'), txt('Delete this mail'), () => twice(`del ${x.n}`, txt('Tap again to delete it'), () => { letter = null; show('mail'); ask({ t: 'mail', do: 'del', n: x.n }); }), 'danger'));
    $('.pp-letter').replaceChildren(...(about ? [about, keys] : [top, body, keys, goes])); dotIcons($('.pp-letter'));
  }
  function drawTo() {
    $('.pp-to').textContent = draft.wing ? txt('To your whole Wing') : draft.who ? txt('To {name}', { name: draft.name }) : txt('To');
    $('.pp-whom').hidden = !!(draft.wing || draft.who);
    $('.pp-picks').replaceChildren(...state.friends.slice(0, 30).map((p) => key('me', p.name, txt('To {name}', { name: p.name }), () => { draft.who = p.id; draft.name = p.name; drawTo(); $('.pp-text').focus(); })));
  }
  const left = () => { $('.pp-left').textContent = `${$('.pp-text').value.length}/500`; };
  $('.pp-text').addEventListener('input', left);
  $('.pp-write').addEventListener('click', () => api.write({}));
  $('.pp-newgroup').addEventListener('click', () => groups.make());
  $('.pp-tidy').addEventListener('click', () => twice('tidy', txt('Every mail you have read goes, kept ones stay. Tap again to delete them'), () => ask({ t: 'mail', do: 'tidy' })));
  $('.pp-towing').addEventListener('click', () => api.write({ wing: true }));
  $('.pp-only input').addEventListener('change', (e) => ask({ t: 'mail', do: 'only', on: e.target.checked }));
  $('.pp-no-send').addEventListener('click', () => show(tab === 'you' ? 'mail' : tab));
  $('.pp-send').addEventListener('click', () => {
    const words = $('.pp-text').value.trim(), to = $('.pp-in-to').value.trim();
    if (!words) { say(txt('Write something first')); return; }
    if (!draft.wing && !draft.who && !/#\s*\d{4}$/.test(to)) { say(txt('To whom? A friend, or a name and its number, like Ann #4821')); return; }
    say(''); ask({ t: 'mail', text: words, ...(draft.wing ? { do: 'wing' } : { do: 'send', ...(draft.who ? { who: draft.who } : { name: to }), ...(draft.re && { re: draft.re }) }) });
  });
  $('.pp-erase').addEventListener('click', () => twice('erase', txt('Everything of you goes, on every phone, and cannot come back: bank, looks, Wing, friends, mail. Tap again to delete it'), () => ask({ t: 'erase' })));
  // a tapped place in a mail: the page makes way for the map
  el.addEventListener('click', (e) => { if (e.target.closest('.at')) api.close(); }, true);
  // ---------- people in lists and one by one ----------
  const act = (what, who, more = {}) => ask({ t: 'people', do: what, who, ...more });
  const status = (p) => (p.friend !== 'yes' ? '' : p.on ? (p.sys != null ? txt('online · {place}', { place: sysText(p.sys) }) : txt('online')) : p.seen ? ago((Date.now() - p.seen) / 1000) : txt('offline'));
  function row(p, ...keys) {
    const r = doc.createElement('div'), b = doc.createElement('button'), nm = text('b', '', `${p.tag ? `[${p.tag}] ` : ''}${p.name}`);
    r.className = 'pp-person'; r.dataset.who = p.id; b.type = 'button'; b.className = 'pp-who'; b.title = txt('{name}: more', { name: p.name }); nm.style.color = colorOf(p.team);
    b.append(nm, text('span', 'pp-no', `#${p.no}`), text('small', p.on ? 'on' : '', status(p) || (p.friend === 'sent' ? txt('asked') : ''))); b.addEventListener('click', () => api.person(p.id, p.name));
    r.append(b, ...keys); return r;
  }
  const part = (title, rows) => (rows.length ? [text('h3', '', title), ...rows] : []);
  function lists() {
    el.querySelector('[data-tab="friends"] b').textContent = state.asks.length || '';
    $('.pp-friends .pp-list').replaceChildren(
      ...part(txt('Want to be your friend'), state.asks.map((p) => row(p, key('ok', txt('Yes'), txt('{name}: friends', { name: p.name }), () => act('accept', p.id), 'main'), key('nope', txt('No'), txt('Not {name}', { name: p.name }), () => act('decline', p.id))))),
      ...part(txt('Friends'), state.friends.map((p) => row(p, ...(p.sys != null ? [key('jump', txt('Go'), txt('Go to {name}', { name: p.name }), () => { api.close(); onGo(p.sys); })] : [])))),
      ...part(txt('Asked'), state.sent.map((p) => row(p))),
      ...part(txt('Met lately'), state.met.filter((p) => p.friend === 'no').map((p) => row(p, key('friend', txt('Add'), txt('Ask {name} to be friends', { name: p.name }), () => act('ask', p.id))))),
      ...(state.friends.length + state.asks.length + state.met.length ? [] : [text('p', 'pp-about', txt('Nobody yet. Type a name and number, or play where others are: they show up here.'))]));
    $('.pp-hide input').checked = state.hide;
    $('.pp-blocked .pp-list').replaceChildren(...(state.blocked.length ? state.blocked.map((p) => row(p, key('ok', txt('Unblock'), txt('Unblock {name}', { name: p.name }), () => act('unblock', p.id)))) : [text('p', 'pp-about', txt('Nobody.'))]));
  }
  function drawOne() {
    const box = $('.pp-one'), p = one.p, id = one.who;
    if (box.contains(doc.activeElement) && doc.activeElement.tagName === 'INPUT') return;   // a note is being written: leave it
    const card = doc.createElement('div'); card.className = 'pp-card';
    const nm = text('b', 'pp-name', `${p?.tag ? `[${p.tag}] ` : ''}${p?.name ?? one.name ?? ''}`); if (p) nm.style.color = colorOf(p.team);
    card.append(nm, text('span', 'pp-no', p ? `#${p.no}` : ''));
    const keys = doc.createElement('div'); keys.className = 'pp-keys'; keys.append(key('back', txt('Back'), txt('Back'), () => show(tab === 'you' || tab === 'mail' ? (chains.at !== null ? 'chain' : groups.at !== null ? 'group' : letter ? 'letter' : 'friends') : tab)));
    if (!p) { box.replaceChildren(card, text('p', 'pp-about', one.gone ? txt('That player is gone.') : txt('Looking…')), keys); return; }
    if (!p.blocked) keys.append(key('mail', txt('Write'), txt('Write to {name}', { name: p.name }), () => chains.open(id, p.name)));
    const more = [];
    if (p.friend === 'yes') {
      const note = doc.createElement('input'); note.className = 'pp-note'; note.maxLength = 60; note.value = p.note; note.placeholder = txt('A note, only for you'); note.setAttribute('aria-label', txt('Your note')); note.autocomplete = 'off'; note.enterKeyHint = 'done';
      note.addEventListener('change', () => act('note', id, { text: note.value })); note.addEventListener('keydown', (e) => { if (e.key === 'Enter') note.blur(); });
      more.push(text('p', 'pp-state', status(p)), note);
      if (p.sys != null) keys.append(key('jump', txt('Go'), txt('Go to {name}', { name: p.name }), () => { api.close(); onGo(p.sys); }, 'main'));
      keys.append(key('nope', txt('Remove'), txt('Remove {name} from your friends', { name: p.name }), () => twice(`un ${id}`, txt('Tap again to remove {name}', { name: p.name }), () => act('unfriend', id)), 'danger'));
    } else if (!p.blocked) {
      if (p.friend === 'asks') keys.append(key('ok', txt('Accept'), txt('{name}: friends', { name: p.name }), () => act('accept', id), 'main'), key('nope', txt('Decline'), txt('Not {name}', { name: p.name }), () => act('decline', id)));
      else if (p.friend === 'sent') more.push(text('p', 'pp-state', txt('Asked: waiting for an answer')));
      else keys.append(key('friend', txt('Add friend'), txt('Ask {name} to be friends', { name: p.name }), () => act('ask', id), 'main'));
    } else more.push(text('p', 'pp-state', txt('Blocked')));
    keys.append(p.blocked ? key('ok', txt('Unblock'), txt('Unblock {name}', { name: p.name }), () => act('unblock', id)) : key('blocked', txt('Block'), txt('Block {name}: no chat lines, requests or invitations', { name: p.name }), () => twice(`block ${id}`, txt('Tap again to block {name}', { name: p.name }), () => act('block', id)), 'danger'),
      key('bug', txt('Report'), txt('Report {name}', { name: p.name }), () => { reporting.hidden = !reporting.hidden; if (!reporting.hidden) reporting.querySelector('input').focus(); }));
    const reporting = doc.createElement('div'), why = doc.createElement('input'), go = doc.createElement('button'); reporting.className = 'pp-row'; reporting.hidden = true;
    why.maxLength = 300; why.placeholder = txt('What happened?'); why.setAttribute('aria-label', txt('What happened')); go.className = 'pt-btn'; go.textContent = txt('Send report');
    go.addEventListener('click', () => { if (!why.value.trim()) { say(txt('Write what happened')); return; } act('report', id, { text: why.value.trim() }); reporting.hidden = true; });
    reporting.append(why, go);
    box.replaceChildren(card, ...more, keys, reporting);
  }
  const dates = createEventList({ list: $('.pp-events'), form: $('.pp-new-event'), ask, say, twice, key, text, pills, friends: () => state.friends, here, doc,
    onAerie: () => { api.close(); onAerie(); }, onPerson: (who, name) => api.person(who, name), onForm: (on) => show(on ? 'new-event' : 'events') });
  const groups = createGroupList({ page: $('.pp-group'), form: $('.pp-group-form'), ask, say, twice, key, text, pills, ago, friends: () => state.friends, colorOf: (t) => (t == null ? '' : colorOf(t)), onPerson: (who, name) => api.person(who, name), show: (t) => show(t), onList: () => mails(), dress, doc });
  const chains = createChainList({ page: $('.pp-chain'), ask, say, twice, key, text, pills, ago, colorOf: (t) => (t == null ? '' : colorOf(t)), onPerson: (who, name) => api.person(who, name), show: (t) => show(t), onList: () => mails(), dress, doc });
  const SUB = ['one', 'chain', 'group', 'group-form', 'letter', 'new-mail', 'new-event', 'more', 'wait', 'switch'], MINE = ['more', 'wait', 'switch'];   // pages under a tab
  function show(t) {
    if (!SUB.includes(t)) { tab = t; one = null; letter = null; groups.left(); chains.left(); }
    if (t === 'group' || t === 'letter') chains.left();
    if (t === 'group' || t === 'chain') letter = null; if (t === 'chain') groups.left();
    sure = ''; say('');
    win.mark(t);
    for (const p of ['mail', 'events', 'you', 'friends', 'blocked', ...SUB]) $(`.pp-${p}`).hidden = p !== t;
    $('.pp-in').classList.toggle('step', t === 'wait' || t === 'switch');
    // with room for both, the list stays beside what is open (hud.css hides it on an upright phone)
    const two = t === 'letter' || t === 'group' || t === 'chain'; $('.pp-in').classList.toggle('two', two); if (two) $('.pp-mail').hidden = false;
    if (SUB.includes(t) && t !== 'one') { const b = el.querySelector(`[data-tab="${MINE.includes(t) ? 'you' : t === 'new-event' ? 'events' : 'mail'}"]`); b.classList.add('on'); b.setAttribute('aria-selected', 'true'); }
    if (!kept && t !== 'you') show('you');
  }
  for (const b of el.querySelectorAll('.pp-tabs .pt-tab')) b.addEventListener('click', () => { show(b.dataset.tab); if (b.dataset.tab !== 'you') ask({ t: { mail: 'mail', events: 'calendar' }[b.dataset.tab] ?? 'people' }); });
  const askName = () => { const v = $('.pp-in-name').value.trim(); if (!/#\s*\d{4}$/.test(v)) { say(txt('A name and its number, like Ann #4821')); return; } ask({ t: 'people', do: 'ask', name: v }); };
  $('.pp-ask').addEventListener('click', askName);
  $('.pp-in-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') askName(); });
  $('.pp-hide input').addEventListener('change', (e) => ask({ t: 'people', do: 'hide', on: e.target.checked }));
  $('.pp-close').addEventListener('click', () => api.close());
  $('.pp-copyme').addEventListener('click', () => onCopy(`${me.name} #${me.no}`));
  for (const b of el.querySelectorAll('.pp-copycode')) b.addEventListener('click', () => onCopy($('.pp-code').textContent));
  $('.pp-new').addEventListener('click', () => { if (me.code) twice('new', txt('Your old code stops working. Tap again for a new one'), () => ask({ t: 'code' })); else ask({ t: 'code' }); });
  const use = () => {
    const code = $('.pp-in-code').value.trim();
    if (code.replace(/[^a-z0-9]/gi, '').length !== 16) { say(txt('A code has 16 letters and numbers')); return; }
    twice(`use ${code}`, txt('This phone will play as that person. Tap again to go on'), () => ask({ t: 'recover', code }));
  };
  $('.pp-use').addEventListener('click', use);
  $('.pp-in-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') use(); });

  const api = {
    el, say,
    get isOpen() { return !el.hidden; },
    get unread() { return post.unread + groups.unread + chains.unread; },
    get mailNew() { return post.unread + chains.unread; },
    chains: (m) => chains.take(m), chain: (m) => chains.got(m), openChain: (who, name) => { if (el.hidden) api.open('mail'); chains.open(who, name); },
    get groupsNew() { return groups.unread; },
    groups: (m) => { groups.take(m); if (!el.hidden) sure = ''; }, group: (m) => groups.got(m), groupLine: (m) => groups.line(m),
    noGroups: () => { groups.clear(); chains.clear(); },
    openGroups() { if (el.hidden) api.open('mail'); else show('mail'); groups.start(); },
    mail(m) { if (m.kept === false) return; post = { ...post, ...m }; if (m.list) post.list = m.list.map(local); mails(); if (letter !== null) drawLetter(); },
    get events() { return dates.open; },
    calendar(m) { if (m.kept === false) return; dates.take(m); el.querySelector('[data-tab="events"] b').textContent = dates.open || ''; if (!el.hidden && m.done) { sure = ''; say(m.said ?? ''); } },
    mailed(to, who = null) { if (el.hidden) return; $('.pp-text').value = ''; $('.pp-in-to').value = ''; left(); if (who) { const here = chains.at === who; chains.sent(who); if (!here) chains.open(who, to); return; } show(letter !== null ? 'letter' : tab === 'you' ? 'mail' : tab); say(txt('Sent to {to}', { to })); },
    write({ who = null, name = '', text: words = '', re = '', wing = false }) {
      if (el.hidden) api.open('mail');
      draft = { who, name, re, wing }; if (words) $('.pp-text').value = `${words} `; drawTo(); left(); show('new-mail');
    },
    get asks() { return state.asks.length; },
    me(m) {
      const joined = !!m.google?.linked && !!me?.google && !me.google.linked;
      const same = sent && !joined && !!m.google?.linked && !m.google.waiting;   // switching, with the account this player has
      me = m; kept = !!m.kept; if (joined || same) done(); sent = false; paint();
      if (joined || same) { step(); say(joined ? txt('Done: {name} is saved with Google', { name: m.name }) : txt('That is {name}\'s own Google account: pick another one to switch', { name: m.name })); }
      if (link && m.google) { const code = link; link = ''; if (m.google.waiting) sendNumber(code); }
    },
    // back from the browser with the number (the app's link): sent as soon as the server knows us again
    signed(code) { link = String(code); if (el.hidden) api.open('you'); else { show('you'); ask({ t: 'me' }); } },
    arrived() { if (link) ask({ t: 'me' }); },
    google(m) {
      if (m.found !== undefined) { sent = false; found = { ...(m.found ?? { neu: true }), saved: m.saved }; } else if (me?.google) { me.google.waiting = true; handed(); }
      say(''); if (me?.kept) { paintGoogle(); if (found) step(); }
    },
    take(m) {
      kept = m.kept !== false; if (!kept) { if (!el.hidden) show('you'); return; }
      state = { ...state, ...m }; lists();
      if (m.done === 'ask') $('.pp-in-name').value = '';
      if (draft && !$('.pp-new-mail').hidden && !draft.who) drawTo();
      if (el.hidden) return;
      if (m.done) sure = '';
      if (m.said || m.done) say(m.said ?? '');
      if (one) ask({ t: 'people', do: 'look', who: one.who });
    },
    took(m) { if (one?.who !== m.who) return; one.p = m.person; one.gone = !m.person; drawOne(); },
    person(who, name = '') { if (el.hidden) api.open('friends'); one = { who, name, p: null }; $('.pp-one').replaceChildren(); drawOne(); show('one'); ask({ t: 'people', do: 'look', who }); },
    code(text) { for (const b of el.querySelectorAll('.pp-code')) b.textContent = text; for (const b of el.querySelectorAll('.pp-codebox')) b.hidden = false; $('.pp-f-code').open = true; me = { ...me, code: true }; paint(); say(''); },
    open(t = 'mail') {
      el.hidden = false; show(t); paint(); lists(); mails(); ask({ t: 'me' }); ask({ t: 'people' }); ask({ t: 'mail' }); ask({ t: 'chains' }); ask({ t: 'groups' }); ask({ t: 'calendar' });
      clearInterval(timer); clearInterval(clock); clock = setInterval(() => { dates.tick(); groups.tick(); chains.tick(); }, 1000); timer = setInterval(() => { if (tab === 'friends' || one) ask({ t: 'people' }); }, EVERY_MS);
    },
    close() { el.hidden = true; clearInterval(timer); clearInterval(clock); one = null; letter = null; groups.left(); chains.left(); for (const b of el.querySelectorAll('.pp-code')) b.textContent = ''; for (const b of el.querySelectorAll('.pp-codebox')) b.hidden = true; $('.pp-in-code').value = ''; found = null; waits = false; $('.pp-g-code').value = ''; boxes(); },
  };
  return api;
}
