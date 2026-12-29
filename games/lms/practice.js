// Last Man Standing: the start again (docs/lms/repair-start.md, "The start again"; Phex: "i cant test it as i would need a clean account. so i
// need a start button"). The key under How to play opens the same page with ?practice=repair: a game of its own without the server, where you are
// new. What the page keeps there is only in memory, so your points, your place and your settings are after it as they were before.
//
//   PRACTICE         this page is such a run
//   practiceUrl(on, href)   the page's own address with it, or without
//   memoryOver(store, blank)   a localStorage that reads through to store, writes only to memory, and has nothing under the keys in blank
//
// ui.js imports this first: the modules after it take localStorage as they are read.
export const practiceUrl = (on, href = location.href) => { const u = new URL(href); if (on) u.searchParams.set('practice', 'repair'); else u.searchParams.delete('practice'); return u.href; };
export const PRACTICE = typeof location !== 'undefined' && new URLSearchParams(location.search).get('practice') === 'repair';
export const BLANK = Object.freeze(['lms.repair', 'lms.opening', 'lms.ship']);   // seen it, seen the old scene, your ship's points: a new player has none

export function memoryOver(store, blank = []) {
  const own = new Map(blank.map((k) => [k, null])), get = (k) => { k = String(k); if (own.has(k)) return own.get(k); try { return store?.getItem(k) ?? null; } catch { return null; } };
  return { getItem: get, setItem: (k, v) => { own.set(String(k), String(v)); }, removeItem: (k) => { own.set(String(k), null); } };
}
if (PRACTICE) { let real = null; try { real = window.localStorage; } catch { /* private mode: nothing to read */ } Object.defineProperty(window, 'localStorage', { value: memoryOver(real, BLANK), configurable: true }); }
