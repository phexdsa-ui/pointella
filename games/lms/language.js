// Where a player picks the game's language: the round key on the start screen shows the one in use ('DE'), the card is under Settings in
// the own window (docs/lms/languages.md). A pick is kept on this device and the page loads again in it: every text of the game, also
// the ones already drawn on the map, is then in one language.
//
//   const l = createLanguageKeys({ box, key, card, reload })   box: the empty layer the choice opens in
//   l.open() / l.close() / l.isOpen
import { language, t as txt } from '../../ui/text.js';

export function createLanguageKeys({ box, key, card, own = window.POINTELLA_LANGUAGE, reload = () => { const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u); } }) {
  const doc = box.ownerDocument, names = own?.names ?? { en: 'English' }, now = language();
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const panel = el('div', 'pt-panel'), list = el('div', 'lg-list'), about = el('p', 'small', txt('The game loads again in the language you pick. Online you come back to your place; a match without the server starts over.'));
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', txt('Language'));
  for (const [id, name] of Object.entries(names)) {
    const b = el('button', 'pt-key', name); b.type = 'button'; b.lang = id; b.dataset.lang = id; b.classList.toggle('on', id === now); b.setAttribute('aria-pressed', String(id === now));
    b.addEventListener('click', () => { api.close(); if (id === now) { own?.choose(id); return; } own?.choose(id); reload(id); }); list.append(b);
  }
  const back = el('button', 'pt-btn', txt('Close')); back.type = 'button';
  panel.append(el('h1', '', txt('Language')), list, about, back); box.replaceChildren(panel);
  key.textContent = now.toUpperCase(); card.querySelector('small').textContent = names[now] ?? now;
  const api = { get isOpen() { return !box.hidden; }, open() { box.hidden = false; list.querySelector('.on')?.focus({ preventScroll: true }); }, close() { box.hidden = true; } };
  key.addEventListener('click', api.open); card.addEventListener('click', api.open); back.addEventListener('click', api.close);
  box.addEventListener('click', (e) => { if (e.target === box) api.close(); });
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && api.isOpen) { e.stopPropagation(); api.close(); } }, true);
  return api;
}
