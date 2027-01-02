// Max detail is too much for a phone: the browser throws the page away in the middle of it and loads it again. This remembers that it was tried, so the
// page that comes back knows, and doesn't try the same thing again for ever (Phex, 2027-01-02: "loaded again. in an infinite loop"). docs/films.md, "Max detail"
//   const H = createHeavy(window)
//     H.fell()    the last page went down in Max detail, without a goodbye. Said once
//     H.on()      from here on this page is in Max detail: until H.off(), or it is left the usual way, or put away
// In a browser it is this tab's alone; an app makes its page anew when it went down, and has only the lasting store
const KEY = 'pointella.films.heavy';
export function createHeavy(win, { store = win.Android || win.webkit?.messageHandlers ? win.localStorage : win.sessionStorage } = {}) {
  let on = false; const put = (yes) => { try { if (yes) store.setItem(KEY, '1'); else store.removeItem(KEY); } catch { /* no store: then it is not known */ } };
  win.addEventListener('pagehide', () => { if (on) put(false); }); win.document.addEventListener('visibilitychange', () => { if (on) put(!win.document.hidden); }); // a page put away may be dropped for other reasons
  return { on() { on = true; put(true); }, off() { if (on) put(false); on = false; }, fell() { let was = false; try { was = store.getItem(KEY) === '1'; } catch { /* as above */ } if (was && !on) put(false); return was && !on; } };
}
export const tooMuch = (what) => `${what} needs more memory than this device could give. The lighter characters run here.`;
