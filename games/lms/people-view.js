// Last Man Standing: the People page (docs/lms/people.md). Full screen over the HUD, like the Wing page: who you are
// for others ("Ann #4821") and the recovery code that brings you back on a new phone.
//
//   const pv = createPeopleView({ before, send, onCopy })
//     send(m): { t: 'me' } | { t: 'code' } | { t: 'recover', code } to the server; false: not connected
//     onCopy(text)          to the clipboard
//   pv.me(m)              the server's 'me': { kept, id, no, name, code } (kept false: this server keeps no players)
//   pv.code(text)         the new recovery code: shown until the page closes, the server does not know it any more
//   pv.say(text)          a line under the fields
//   pv.open() / pv.close() / pv.isOpen
// Names come from people: they only ever go in as text.
import { dotIcons } from './icons.js';

export function createPeopleView({ before, send, onCopy, doc = document }) {
  const el = doc.createElement('div'); el.id = 'people'; el.hidden = true;
  el.innerHTML = `<div class="pp-in pt-panel">
  <div class="pp-top"><i class="ti" data-ic="me"></i><b class="pp-title">You</b><button class="pt-key pp-close" data-ic="close" title="Close" aria-label="Close"></button></div>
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
  let me = null, sure = '';   // sure: the key that waits for its second tap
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
    me(m) { me = m; paint(); },
    code(text) { $('.pp-code').textContent = text; $('.pp-codebox').hidden = false; me = { ...me, code: true }; paint(); say(''); },
    open() { el.hidden = false; sure = ''; say(''); paint(); ask({ t: 'me' }); },
    close() { el.hidden = true; $('.pp-code').textContent = ''; $('.pp-codebox').hidden = true; $('.pp-in-code').value = ''; },
  };
  return api;
}
