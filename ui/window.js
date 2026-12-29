// The kit of the game's windows (docs/ui-patterns.md, "A window"): the Aerie, Wing, People, Mercs, Hall, Hangar and the built page start here.
//   const w = createWindow({ id, html, before, doc, say: '.wg-why', tabs: '.wg-tabs', row: 'wg-row' })
//   w.el, w.$(selector)     the window, hidden and in the page before `before`; touches on it never reach the map. Its own words in html
//                           (texts, titles, hints) go through the text table (ui/text.js)
//   w.say('…')              its one line of message (say: where it stands)
//   w.mark('mine')          the tab that is on; w.onTab(fn) a tap on one
//   w.row('me')             <div class="wg-row me">
//   w.key('close', 'Close', fn, 'main')               an icon key; its title is read out too
//   w.wordKey('back', 'Back', 'Back to the list', fn) an icon key with a word on it
//   w.text('nm', name), w.tag('p', 'nm', name)        a text as it is (names, numbers): never as HTML, never translated
//   w.icon('ore')           a dot icon in a text; w.icons() draws what was added since
import { dotIcon, dotIcons } from './icons.js';
import { t, translate } from './text.js';

// touches stay on el: the map under it does not move, and a click does not close it
export function keepTouches(el) { for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation()); }

export function createWindow({ id, html, before, doc = document, say = null, tabs = null, row = '' }) {
  const el = doc.createElement('div'); el.id = id; el.hidden = true; el.innerHTML = html; translate(el);
  before.parentNode.insertBefore(el, before); keepTouches(el); dotIcons(el);
  const $ = (s) => el.querySelector(s), tabKeys = () => (tabs ? el.querySelectorAll(`${tabs} .pt-tab`) : []);
  const tag = (name, cls, s = '') => { const n = doc.createElement(name); n.className = cls; n.textContent = s; return n; };
  const button = (cls, title, fn) => { const b = tag('button', `pt-key ${cls}`); b.type = 'button'; b.title = t(title); b.setAttribute('aria-label', b.title); b.addEventListener('click', fn); return b; };
  return {
    el, $, tag, button,
    say(s) { $(say).textContent = s ? t(s) : ''; },
    mark(on) { for (const b of tabKeys()) { const is = b.dataset.tab === on; b.classList.toggle('on', is); b.setAttribute('aria-selected', String(is)); } },
    onTab(fn) { for (const b of tabKeys()) b.addEventListener('click', () => fn(b.dataset.tab)); },
    row: (cls = '') => tag('div', `${row} ${cls}`.trim()),
    key(ic, title, fn, cls = '') { const b = button(cls, title, fn); b.dataset.ic = ic; return b; },
    wordKey(ic, word, title, fn, cls = '') { const b = button(cls, title, fn); b.append(tag('span', '', t(word))); b.firstChild.removeAttribute('class'); dotIcon(b, ic); return b; },
    text: (cls, s) => tag('span', cls, s),
    icon(ic) { const i = tag('i', 'ti'); i.dataset.ic = ic; return i; },
    icons: () => dotIcons(el),
  };
}
