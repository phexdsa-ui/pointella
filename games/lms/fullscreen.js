// Full screen in a browser (docs/lms/battles.md, "Full screen and Hide"), for the game's HUD, the 3D fights and the battle simulator.
// Not in our apps (they are full screen already), nor where the browser has none.
//   canFull(), isFull(), enterFull(), toggleFull()
//   fullKey(b, lit)     makes b the key for it: hidden where there is none, class `lit` while it is on; returns its paint()
const root = document.documentElement;
export const canFull = () => !window.Android && typeof root.requestFullscreen === 'function';
export const isFull = () => !!document.fullscreenElement;
export function enterFull() {
  if (!canFull() || isFull()) return;
  try { root.requestFullscreen({ navigationUI: 'hide' })?.catch?.(() => {}); } catch { /* refused: stay as we are */ }
}
export function toggleFull() {
  if (!isFull()) { enterFull(); return; }
  try { document.exitFullscreen()?.catch?.(() => {}); } catch { /* left already */ }
}
export function fullKey(b, lit = 'lit') {
  const paint = () => { const on = isFull(); b.hidden = !canFull(); b.classList.toggle(lit, on); b.setAttribute('aria-pressed', on); b.title = on ? 'Leave fullscreen' : 'Fullscreen'; };
  b.addEventListener('click', () => { toggleFull(); setTimeout(paint, 300); }); document.addEventListener('fullscreenchange', paint); paint(); return paint;
}
