// A track of levels (docs/ui-patterns.md, "A level track"): the level as a number in a ring of dots, as Last Man Standing's counters, and
// under it one stop a level on a gentle arc. What is reached is lit; over a stop hang pictures of what opens there. A finger slides along it.
//
//   const track = createLevelTrack({ input, name, max, picture })
//     input       an <input type="range"> from 1 to max: it stays, see-through, over the stops, so keys and screen readers work as before
//     name        the word over the number
//     picture     (canvas, id) => draws what opens (id as in `opens`) into the canvas, 56 x 56
//   track.set(level, opens)      opens: { 3: ['chair'], 9: ['chair', 'halo'] }
//   track.at(level)              where its stop is: [x, y] in the track
import { BRAND } from './brand.js';

const TAU = Math.PI * 2, HALF = 11, HIGH = 84, C = BRAND.color; // HALF: half of the input's thumb, so a stop lies under the finger

export function createLevelTrack({ input, name = 'Level', max = Number(input.max), picture = () => {} }) {
  const doc = input.ownerDocument, box = doc.createElement('div'), head = doc.createElement('div'), ring = doc.createElement('canvas'), number = doc.createElement('b'), word = doc.createElement('small'), way = doc.createElement('div'), line = doc.createElement('canvas');
  box.className = 'lv-track'; head.className = 'lv-head'; way.className = 'lv-way'; word.textContent = name; for (const e of [ring, line]) e.setAttribute('aria-hidden', 'true');
  input.replaceWith(box); head.append(ring, word, number); way.append(line, input); box.append(head, way); input.max = max; input.setAttribute('aria-label', name);
  let level = 1, opens = {}, sig = '', wide = 0, shows = 1, raf = 0; const hung = new Map();
  const at = (n) => { const k = (n - 1) / (max - 1); return [HALF + k * (wide - 2 * HALF), HIGH - 24 - Math.sin(k * Math.PI) * 14]; };
  const fit = (cv, w, h) => { const k = Math.min(2, globalThis.devicePixelRatio || 1); if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return g; };
  const dot = (g, x, y, r, col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  function draw() {
    const g = fit(line, wide, HIGH), r = fit(ring, 84, 84);
    for (let i = 0; i < (max - 1) * 4; i++) { const n = 1 + i / 4, [x, y] = at(n); if (i % 4) dot(g, x, y, 1.1, n <= shows ? C['dot-soft'] : C['rim-strong'], n <= shows ? 0.9 : 0.6); }
    for (let n = 1; n <= max; n++) { const [x, y] = at(n), on = n <= shows + 0.01, big = opens[n]?.length; if (n === level) { g.shadowColor = C.dot; g.shadowBlur = 14; dot(g, x, y, 9, C.dot); g.shadowBlur = 0; dot(g, x, y, 3.2, C.ink); } else dot(g, x, y, big ? 5 : 3.4, on ? C.dot : C['rim-strong'], on ? 1 : 0.8); }
    for (let i = 0; i < max; i++) { const a = -Math.PI / 2 + (i + 0.5) / max * TAU, on = i < shows - 0.01; if (on) { r.shadowColor = C.dot; r.shadowBlur = 6; } dot(r, 42 + Math.cos(a) * 36, 42 + Math.sin(a) * 36, on ? 3 : 2, on ? C['dot-soft'] : C['rim-strong'], on ? 1 : 0.7); r.shadowBlur = 0; }
  }
  function hang() { // the pictures over their stops; two stops side by side: the second hangs higher
    for (const el of hung.values()) el.remove(); hung.clear(); let last = -9, up = false;
    for (const n of Object.keys(opens).map(Number).sort((a, b) => a - b)) { const cv = doc.createElement('canvas'), [x, y] = at(n); cv.width = cv.height = 56; cv.className = 'lv-gift'; cv.dataset.at = n; up = x - last < 30 && !up; last = x; cv.style.left = `${x}px`; cv.style.top = `${y - 26 - (up ? 24 : 0)}px`; picture(cv, opens[n][0]); way.append(cv); hung.set(n, cv); }
    lit();
  }
  const lit = () => { for (const [n, el] of hung) { el.classList.toggle('on', n <= level); el.classList.toggle('now', n === level); } };
  function run() { raf = 0; const d = level - shows; shows = Math.abs(d) < 0.02 ? level : shows + d * 0.25; draw(); if (shows !== level) raf = requestAnimationFrame(run); }
  const look = () => { const w = way.clientWidth; if (!w || w === wide) return; wide = w; hang(); draw(); }; new ResizeObserver(look).observe(way);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { box, at, set(n, what = opens) { level = n; number.textContent = n; const s = JSON.stringify(what); opens = what; if (wide && s !== sig) { hang(); } sig = s; lit(); if (calm) shows = level; if (!raf) run(); } };
}
