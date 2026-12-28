// Last Man Standing: our films over the game (docs/opening-film.md), like Brawl: games/film.html in a full-screen frame.
// It asks first and loads nothing before that; skipped or over, the frame goes away with all it loaded.
//   const door = createStoryDoor({ store })
//     door.open(film, after)      'opening', 'battle' or 'pirates'; after() runs when it is over or skipped
//     door.first(film, after)     only when this device has not been asked about it yet; else after() at once. True when it opened
//     door.close() / .isOpen / .frame
import { createDoor } from './brawl-door.js';

export const storyKey = (film) => `lms.film.${film}`; // localStorage: '1' once offered, watched or not
export const filmUrl = (film) => `${new URL('../film.html', import.meta.url).href.split('?')[0]}?${new URLSearchParams({ in: 'lms', film })}`;

export function createStoryDoor({ store = (() => { try { return globalThis.localStorage; } catch { return null; } })(), ...more } = {}) {
  let film = 'opening', then = null;
  const door = createDoor({ id: 'story', title: 'Film', url: () => filmUrl(film), said: 'film', ...more, onClose: () => { const f = then; then = null; more.onClose?.(); f?.(); } });
  const seen = (id) => { try { return store?.getItem(storyKey(id)) === '1'; } catch { return true; } }; // no storage: never ask, or it would ask every time
  return {
    open(id, after = null) { if (door.isOpen) return; film = id; then = after; try { store?.setItem(storyKey(id), '1'); } catch { /* fine */ } door.open(); },
    first(id, after = null) { if (door.isOpen) return false; if (seen(id)) { after?.(); return false; } this.open(id, after); return true; },
    close: () => door.close(), get isOpen() { return door.isOpen; }, get frame() { return door.frame; },
  };
}
