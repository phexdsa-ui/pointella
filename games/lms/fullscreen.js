// Full screen in a browser, the same on every page (docs/ui-patterns.md, "Full screen"; Phex: "full screen should be a standard feature
// for all views"). Not in our apps (they are full screen already), nor where the browser has none.
//   canFull(), isFull(), enterFull(), toggleFull()
//   fullKey(b, lit)     makes b the key for it: hidden where there is none, class `lit` while it is on; returns its paint(), paint.stop() lets go
//   fullCorner()        a disc for it in the top right corner, for a page with no controls there (it needs ui/brand.css)
// A page open inside the start page counts as full while the start page is: its key then leaves that.
const root = document.documentElement;
const outer = () => { try { return parent !== window && parent.document.fullscreenElement ? parent.document : null; } catch { return null; } }; // another site's frame round it: not ours to ask
// a page of ours lying over the game (brawl-door.js): the whole game goes full screen, so what lies over the page stays (the Compass)
const whole = () => { try { return frameElement?.classList.contains('game-door') ? parent.document.documentElement : root; } catch { return root; } };
export const canFull = () => !window.Android && typeof root.requestFullscreen === 'function';
export const isFull = () => !!document.fullscreenElement || !!outer();
export function enterFull() {
  if (!canFull() || isFull()) return;
  try { whole().requestFullscreen({ navigationUI: 'hide' })?.catch?.(() => {}); } catch { /* refused: stay as we are */ }
}
export function toggleFull() {
  if (!isFull()) { enterFull(); return; }
  try { (document.fullscreenElement ? document : outer()).exitFullscreen()?.catch?.(() => {}); } catch { /* left already */ }
}
export function fullKey(b, lit = 'lit') {
  const paint = () => { const on = isFull(); b.hidden = !canFull(); b.classList.toggle(lit, on); b.setAttribute('aria-pressed', on); b.title = on ? 'Leave fullscreen' : 'Fullscreen'; };
  const end = new AbortController(), opts = { signal: end.signal };
  paint.stop = () => end.abort();
  b.addEventListener('click', () => { toggleFull(); setTimeout(paint, 300); }, opts); document.addEventListener('fullscreenchange', paint, opts);
  try { if (parent !== window) { parent.document.addEventListener('fullscreenchange', paint, opts); addEventListener('pagehide', paint.stop, { once: true }); } } catch { /* another site's frame */ }
  paint(); return paint;
}
export function fullCorner() {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'full'; b.className = 'pt-disc sm'; b.textContent = '⛶'; b.setAttribute('aria-label', 'Fullscreen');
  b.style.cssText = 'position:fixed;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));z-index:5';
  document.body.append(b); fullKey(b, 'on'); return b;
}
