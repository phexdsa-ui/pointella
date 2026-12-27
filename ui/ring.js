// A ring of discs round a spot of a picture, on a halo of drifting dots: the tools round a part in the Ship designer
// (games/ship-designer.html, box `.pt-ring` in brand.css), the fleet's ring and the build ring in Last Man Standing
// (games/lms/ring.js, box `.lms-ring` in hud.css). docs/ui-patterns.md says when to use it and how.
//
// The box has no size, its middle is on the spot. Its discs sit on the ring by CSS from the unit vector --x / --y this
// module sets, times the box's --R (the ring's radius) and --s (a disc's size).
//
//   ringAngle(i, n, a0)            angle of the i-th of n discs, the first at a0 (default: the top), then clockwise
//   onRing(el, a)                  put el on the ring at angle a (sets --x, --y)
//   ringDisc(i, n, opts)           a <button class="pt-disc"> on the ring, popping in after the ones before it
//   addHalo(box)                   the halo's canvas, first in the box
//   ringAt(box, p, r)              the box's middle at p, inside r { left, right, top, bottom }; returns where it went
//   drawHalo(canvas, t, look)      the halo: a dark disc fading out, dots drifting round on two rings, twinkling
//                                  look: { S, r, n, fade, rings, spin, alpha, under(x, S) }
import { BRAND } from './brand.js';

const TAU = Math.PI * 2;

export const ringAngle = (i, n, a0 = -Math.PI / 2) => a0 + i / n * TAU;

export function onRing(el, a) {
  el.style.setProperty('--x', Math.cos(a).toFixed(3));
  el.style.setProperty('--y', Math.sin(a).toFixed(3));
  return el;
}

// opts: { a (angle, else ringAngle(i, n)), cls (more classes), step (ms between pops), doc }
export function ringDisc(i, n, { a = ringAngle(i, n), cls = '', step = 25, doc = document } = {}) {
  const b = doc.createElement('button');
  b.className = cls ? `pt-disc ${cls}` : 'pt-disc';
  onRing(b, a);
  b.style.animationDelay = `${i * step}ms`;
  return b;
}

export function addHalo(box, doc = box.ownerDocument) {
  const c = doc.createElement('canvas');
  c.className = 'halo';
  box.prepend(c);
  return c;
}

export function ringAt(box, p, r) {
  const x = Math.max(r.left, Math.min(r.right, p.x)), y = Math.max(r.top, Math.min(r.bottom, p.y));
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  return { x, y };
}

// How a halo looks:
//   S      the canvas's size in CSS px (the CSS gives the same)    r      the ring's radius
//   n      dots                                                      rings  [inner, outer] radius factors: every third
//   fade   [alpha at the middle, alpha at stop, stop]                       dot sits on the inner one
//   spin   [odd dots, even dots] turns a second                       alpha  [base, twinkle]
export function drawHalo(c, t, { S, r, n, fade, rings, spin, alpha, colour = BRAND.color.dot, under = null }) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(S * dpr)) { c.width = c.height = Math.round(S * dpr); }
  const x = c.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S);
  const gr = x.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2);
  gr.addColorStop(0, `rgba(5,7,15,${fade[0]})`); gr.addColorStop(fade[2], `rgba(5,7,15,${fade[1]})`); gr.addColorStop(1, 'rgba(5,7,15,0)');
  x.fillStyle = gr; x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, 7); x.fill();
  if (under) { under(x, S); x.globalAlpha = 1; }
  x.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + t * (i % 2 ? spin[0] : spin[1]), rr = r * (i % 3 === 0 ? rings[0] : rings[1]) + Math.sin(t * 1.3 + i) * 3;
    x.globalAlpha = alpha[0] + alpha[1] * Math.sin(t * 2 + i * 1.7);
    x.beginPath(); x.arc(S / 2 + Math.cos(a) * rr, S / 2 + Math.sin(a) * rr, 1.3, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
  return x;
}
