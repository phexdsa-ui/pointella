// Last Man Standing: our films over the game (docs/opening-film.md), like Brawl: games/film.html in a full-screen frame.
// The opening plays by itself at every start, until it is switched off; the others ask first and load nothing before that. Skipped or over, the frame goes away with all it loaded.
//   const door = createStoryDoor({ store })
//     door.open(film, after)      'opening', 'battle' or 'pirates'; after() runs when it is over or skipped
//     door.first(film, after)     only when this device has not been asked about it yet; else after() at once. True when it opened
//     door.comes()                does the opening play at this start? On unless switched off, once a visit
//     door.start({ ask, after })  plays it by itself: the page loads at once, with Skip and the switch. ask: offer it first (Watch or Skip)
//     door.always / door.setAlways(on)   the switch "Play at every start"
//     door.close() / .isOpen / .frame
import { createDoor } from './brawl-door.js';
import { t as txt } from '../../ui/text.js';

export const storyKey = (film) => `lms.film.${film}`; // localStorage: '1' once offered, watched or not
export const ALWAYS_KEY = 'lms.film.always'; // localStorage: '0' switched off (games/film.html writes it too)
const VISIT_KEY = 'lms.film.visit', VISIT = 30 * 60e3; // sessionStorage: when it last came by itself; loading the page again within half an hour is the same visit
export const filmUrl = (film, how = null) => `${new URL('../film.html', import.meta.url).href.split('?')[0]}?${new URLSearchParams({ in: 'lms', film, ...(how ? { start: how } : {}) })}`;

export function createStoryDoor({ store = (() => { try { return globalThis.localStorage; } catch { return null; } })(), visit = (() => { try { return globalThis.sessionStorage; } catch { return null; } })(), now = Date.now, ...more } = {}) {
  let film = 'opening', how = null, then = null;
  const door = createDoor({ id: 'story', title: txt('Film'), url: () => filmUrl(film, how), said: 'film', ...more, onClose: () => { const f = then; then = null; more.onClose?.(); f?.(); } });
  const seen = (id) => { try { return store?.getItem(storyKey(id)) === '1'; } catch { return true; } }; // no storage: never ask, or it would ask every time
  return {
    open(id, after = null, as = null) { if (door.isOpen) return; film = id; how = as; then = after; try { store?.setItem(storyKey(id), '1'); } catch { /* fine */ } door.open(); },
    first(id, after = null) { if (door.isOpen) return false; if (seen(id)) { after?.(); return false; } this.open(id, after); return true; },
    get always() { try { return store?.getItem(ALWAYS_KEY) !== '0'; } catch { return false; } }, // no storage: it could not be switched off
    setAlways(on) { try { store?.setItem(ALWAYS_KEY, on ? '1' : '0'); } catch { /* fine */ } },
    comes() { let last = 0; try { last = Number(visit?.getItem(VISIT_KEY)) || 0; } catch { /* fine */ } return this.always && now() - last > VISIT; },
    start({ ask = false, after = null } = {}) { if (door.isOpen || !this.comes()) return false; try { visit?.setItem(VISIT_KEY, String(now())); } catch { /* fine */ } this.open('opening', after, ask ? 'ask' : 'play'); return true; },
    close: () => door.close(), get isOpen() { return door.isOpen; }, get frame() { return door.frame; },
  };
}
