// Rings around a thing in the middle, steered from the middle (Phex
// 2026-12-14: "unify it"): the floater's ring (overlay.html), the singer's
// ring over apps (tests/test-sing.html ?overlay, ui/float-ring.js), and
// later the dice workshop (games/dice.html).
//
// One rule everywhere: the MODES sit on the small inner ring, the open
// mode's CHOICES on the bigger ring around it.
//   tap the middle (the face, the die)  -> the next mode
//   hold it                             -> the next choice of that mode, at
//                                          once, and on while still held
//   tap a disc                          -> straight there (the page's own)
// A mode without pick-one choices (Games, Settings: things that DO
// something) is skipped by a hold, so nothing starts by accident; a short
// hint over the middle says where you are and what a hold walks.
//
//   const nav = createCenterNav({ modes, current, open, choices, hint, what });
//     modes()        [{ id, label, noun }] in ring order (noun: 'mood' -> "hold it for the next mood")
//     current()      the id of the mode open now, or null (only the modes showing)
//     open(id)       the page opens that mode's ring
//     choices(id)    that mode's pick-one choices: [{ label, on(), go() }]; [] = a hold does nothing there
//     hint(text)     show the hint (createRingHint below)
//     what           the middle's name in the hint: 'face', 'die'
//   nav.nextMode()   nav.nextChoice() -> true when it picked one   nav.text()
//
//   watchPress(el, { tap, hold, enabled, win })  a tap or a hold on el, taken
//     before the page's own touch handlers (window, capture phase) while
//     enabled() says so at the finger's down: those never see that touch.
//     hold() runs after HOLD_FIRST seconds, then every HOLD_EVERY while held.
//     A move past SLOP px is neither. Returns a function that stops it.
//
//   const h = createRingHint({ doc, top, parent })  a small brand pill over
//     the middle (top: CSS), narrow enough to sit inside the small ring;
//     h.say(text) shows it for a few seconds (two lines: "Mood: Happy",
//     "hold: next mood").
import { addBrandStyle } from './brand.js';

export const HOLD_FIRST = 0.45; // s before a hold counts (as the dice workshop)
export const HOLD_EVERY = 0.65; // s between steps while still held
export const SLOP = 10; // px a finger may wander and still tap

export function createCenterNav({ modes, current, open, choices = () => [], hint = () => {}, what = 'face' }) {
  const value = (v) => (typeof v === 'function' ? v() : v);
  const modeOf = (id) => modes().find((m) => m.id === id) ?? null;
  const picks = (id) => (id ? (choices(id) ?? []) : []);
  function text() {
    const m = modeOf(current());
    // Two short lines: where you are, what a hold does there. It sits inside the small ring.
    if (!m) return `Tap the ${what}: a ring\nhold: next choice`;
    const list = picks(m.id);
    const label = value(m.label);
    if (!list.length) return `${label}\ntap a disc`;
    const on = list.find((c) => c.on?.());
    return `${label}: ${on ? value(on.label) : 'none yet'}\nhold: next ${m.noun ?? 'one'}`;
  }
  const say = () => hint(text());
  return {
    text,
    /** The next mode on the inner ring (after the last, the first again). */
    nextMode() {
      const list = modes();
      if (!list.length) return null;
      const i = list.findIndex((m) => m.id === current());
      const next = list[(i + 1) % list.length];
      open(next.id);
      say();
      return next.id;
    },
    /** The open mode's next choice (from the one picked now; none picked: the first). */
    nextChoice() {
      const list = picks(current());
      if (!list.length) { say(); return false; }
      const i = list.findIndex((c) => c.on?.());
      list[(i + 1) % list.length].go();
      say();
      return true;
    },
    say,
  };
}

export function watchPress(el, { tap, hold, enabled = () => true, win = el.ownerDocument.defaultView }) {
  let p = null; // { id, x, y, moved, held, timer }
  const stop = () => { if (p) { clearTimeout(p.timer); clearInterval(p.timer); } };
  const mine = (e) => p && e.pointerId === p.id;
  const down = (e) => {
    if (e.target !== el || !enabled()) return;
    e.stopPropagation();
    stop();
    p = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, held: false, timer: 0 };
    const q = p;
    q.timer = setTimeout(() => {
      if (p !== q || q.moved) return;
      q.held = true;
      hold();
      q.timer = setInterval(() => { if (p === q) hold(); }, HOLD_EVERY * 1000);
    }, HOLD_FIRST * 1000);
  };
  const move = (e) => {
    if (!mine(e)) return;
    e.stopPropagation();
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLOP) { p.moved = true; stop(); }
  };
  const up = (e) => {
    if (!mine(e)) return;
    e.stopPropagation();
    stop();
    const q = p;
    p = null;
    if (e.type === 'pointerup' && !q.moved && !q.held) tap(e);
  };
  const click = (e) => { if (e.target === el && enabled()) e.stopPropagation(); };
  const opts = { capture: true };
  win.addEventListener('pointerdown', down, opts);
  win.addEventListener('pointermove', move, opts);
  win.addEventListener('pointerup', up, opts);
  win.addEventListener('pointercancel', up, opts);
  win.addEventListener('click', click, opts);
  return () => {
    stop();
    p = null;
    win.removeEventListener('pointerdown', down, opts);
    win.removeEventListener('pointermove', move, opts);
    win.removeEventListener('pointerup', up, opts);
    win.removeEventListener('pointercancel', up, opts);
    win.removeEventListener('click', click, opts);
  };
}

const HINT_CSS = `
  .pt-ring-hint { position: fixed; left: 50%; z-index: 60; transform: translate(-50%, 4px); max-width: var(--pt-hint-w, 124px);
    padding: 4px 10px; white-space: pre-line; box-sizing: border-box; border-radius: var(--radius-round, 999px); pointer-events: none;
    background: rgba(10, 14, 31, 0.9); border: 1px solid var(--rim, #2a3d6b); color: var(--ink, #eaf0ff);
    font: 500 11.5px/1.25 var(--font-text, system-ui, sans-serif); text-align: center; opacity: 0;
    transition: opacity .2s, transform .2s; }
  .pt-ring-hint.show { opacity: 1; transform: translate(-50%, 0); }
  .pt-ring-hint::first-line { font-weight: 600; }`;

export function createRingHint({ doc = document, top = '62%', parent = doc.body, seconds = 2.8 } = {}) {
  addBrandStyle(doc).catch(() => {});
  if (!doc.getElementById('pt-ring-hint-style')) {
    const style = doc.createElement('style');
    style.id = 'pt-ring-hint-style';
    style.textContent = HINT_CSS;
    doc.head.append(style);
  }
  const el = doc.createElement('div');
  el.className = 'pt-ring-hint';
  el.setAttribute('role', 'status');
  el.style.top = top;
  parent.append(el);
  let timer = 0;
  return {
    el,
    say(text) {
      el.textContent = text;
      el.classList.add('show');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('show'), seconds * 1000);
    },
    hide() { clearTimeout(timer); el.classList.remove('show'); },
    get text() { return el.classList.contains('show') ? el.textContent : ''; },
  };
}
