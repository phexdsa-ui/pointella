// Last Man Standing: one window for all about you, from a tap on your frame (docs/lms/hud.md, "Your own window"; Phex picked it from
// mocks: "thats what my players are used to", "do it all"). Its markup is #meWin in games/lms.html; what its keys do is in ui.js.
//
//   const w = createOwnWindow({ box, veil, onClose, tell, inner })
//     onClose(keep)   it shuts; keep: keep the name typed
//     tell()          what it says now: { ship: { level, xp, next, k }, treasures (null: no such thing here), wing, online, asks, unread, tester, inside, tale (who of the crew wants to talk to you), power (your power, null: none here) }
//     inner()         shuts what lies over the tabs (picture-fit.js); true: something did. A tab, Escape and closing ask it first
//   w.open(tab) / w.close(keep) / w.isOpen / w.tab / w.show(tab) / w.refresh()
import { num, t as txt } from '../../ui/text.js';
export const OWN_TABS = Object.freeze(['you', 'ship', 'outfit', 'friends', 'settings']);
export function createOwnWindow({ box, veil, onClose = () => {}, tell, inner = () => false }) {
  const $ = (q) => box.querySelector(q), tabs = [...box.querySelectorAll('.pt-tab')], panes = [...box.querySelectorAll('.mw-pane')];
  let tab = 'you';
  const put = (q, t) => { const el = $(q); if (el.textContent !== t) el.textContent = t; };
  function show(k) {
    inner(); tab = OWN_TABS.includes(k) ? k : 'you';
    for (const b of tabs) { const on = b.dataset.me === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    for (const p of panes) p.hidden = p.dataset.me !== tab;
    $('.mw-code').hidden = true; refresh();
  }
  function refresh() {
    const s = tell(), { ship: n } = s, points = n.next == null ? txt('The highest level') : txt('{xp} of {next} points to level {level}', { xp: Math.floor(n.xp), next: n.next, level: n.level + 1 });
    put('#meShip b', txt('Ship level {level}', { level: n.level })); put('#meShip small', points); put('.mw-ship b', txt('Ship level {level}', { level: n.level }));
    put('.mw-ship small', txt('{points}. You earn them in Chill', { points })); $('.mw-bar i').style.width = `${Math.round((n.next == null ? 1 : n.k) * 100)}%`;
    $('#meProfile').hidden = s.power == null; put('#meProfile small', txt('Level {level} · Power {power}', { level: n.level, power: num(s.power ?? 0) }));
    $('#meInside').hidden = !s.inside; $('#meWings').hidden = !s.wing; put('#meLoot small', s.treasures == null ? txt('Your looks, gear and junk') : txt('Treasures: {n}. Also your bank, looks, gear and junk', { n: s.treasures }));
    put('#meCrew small', s.tale ? txt('{name} wants to talk to you', { name: s.tale }) : txt('Who they are, and what they told you'));
    for (const id of ['meFriends', 'meMail', 'mePlayer', 'meBlocked']) $(`#${id}`).hidden = !s.online; $('.mw-off').hidden = s.online;
    put('#meFriends small', s.asks ? txt('{asks} waiting for your answer', { asks: s.asks }) : txt('Who is on, where they are')); put('#meMail small', s.unread ? txt('{unread} not read yet', { unread: s.unread }) : txt('Letters from friends and your Wing'));
    put('.pt-tab[data-me="friends"] b', s.asks + s.unread ? String(s.asks + s.unread) : '');
    put('#meTester small', s.tester ? txt('Report a bug, game speed') : txt('Type the tester code'));
  }
  const api = {
    get isOpen() { return !box.hidden; }, get tab() { return tab; }, show, refresh,
    open(k = 'you') { box.hidden = veil.hidden = false; show(k); for (const p of panes) p.scrollTop = 0; },
    close(keep = true) { if (box.hidden) return; inner(); box.hidden = veil.hidden = true; onClose(keep); },
  };
  for (const b of tabs) b.addEventListener('click', () => show(b.dataset.me));
  $('#meShip').addEventListener('click', () => show('ship')); $('#meClose').addEventListener('click', () => api.close()); veil.addEventListener('click', () => api.close());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden && !inner()) api.close(); });
  return api;
}
