// Last Man Standing: the pictures of the junk out of treasures (treasure.js, JUNK): one sheet, junk.webp, baked from Relic dealer's 3D
// things by tools/junk-sheet.mjs. A new thing in JUNK: run that again, the sheet's order is JUNK's.
//   drawJunk(g, key, x, y, size)   into a canvas; false while the sheet is still loading
//   junkSheet()                    a promise of the sheet, loaded once at the first ask
import { JUNK } from './treasure.js';
export const JUNK_COLS = 5, JUNK_TILE = 160;
const KEYS = Object.values(JUNK).map((j) => j.key);
let img = null, coming = null;
export function junkSheet() {
  return (coming ??= new Promise((done, fail) => { const i = new Image(); i.onload = () => { img = i; done(i); }; i.onerror = () => { coming = null; fail(new Error('junk.webp')); }; i.src = new URL('./junk.webp', import.meta.url).href; }));
}
export function drawJunk(g, key, x, y, size) {
  const n = KEYS.indexOf(key); if (n < 0) return false;
  if (!img) { junkSheet().catch(() => {}); return false; }
  g.drawImage(img, (n % JUNK_COLS) * JUNK_TILE, Math.floor(n / JUNK_COLS) * JUNK_TILE, JUNK_TILE, JUNK_TILE, x, y, size, size); return true;
}
