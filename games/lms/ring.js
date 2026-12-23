// Last Man Standing: a ring of discs round a spot on the map, on a halo of drifting dots. One way for every such
// ring: the fleet's ring (ui.js openRing, Phex: "can they get on click pointella style ring menus?") and the build
// ring (ui.js openBuild, Phex picked C). docs/ui-patterns.md says when to use it and how.
//
// The box is an element of class `lms-ring` (hud.css): fixed, no size, its middle on the spot. Its discs sit on the
// ring by CSS from the unit vector --x / --y this module sets, times the box's --R (the ring's radius) and --s (a
// disc's size); a disc with class `outer` sits on --R2.
//
//   ringAngle(i, n, a0)            angle of the i-th of n discs, the first at a0 (default: the top), then clockwise
//   onRing(el, a)                  put el on the ring at angle a (sets --x, --y)
//   ringDisc(i, n, opts)           a <button class="pt-disc"> on the ring, popping in after the ones before it
//   addHalo(box)                   the halo's canvas, first in the box
//   keepOn(box, p, m)              the box's middle at screen point p, at least m px from every edge (m.right,
//                                  m.bottom: more room there); returns where it went { x, y }
//   drawHalo(canvas, t, look)      the halo: a dark disc fading out, dots drifting round on two rings, twinkling
//                                  look: { S, r, n, fade, rings, spin, alpha, under(x, S) }; FLEET_HALO and BUILD_HALO
//                                  are the two looks in use
import { insets } from './hud.js';
import { BRAND } from '../../ui/brand.js';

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

export function keepOn(box, p, m, W = innerWidth, H = innerHeight) {
  const mm = typeof m === 'number' ? { all: m, right: 0 } : m, hole = insets(box.ownerDocument);   // clear of the camera hole too
  const x = Math.max(mm.all + hole.left - 8, Math.min(W - mm.all - (mm.right ?? 0) - hole.right + 8, p.x)), y = Math.max(mm.all + hole.top - 8, Math.min(H - mm.all - (mm.bottom ?? 0) - hole.bottom + 8, p.y));
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  return { x, y };
}

// The two halos as they were drawn before this module (the HUD test pictures and the phone look the same):
//   S      the canvas's size in CSS px (the CSS gives the same)    r      the ring's radius
//   n      dots                                                      rings  [inner, outer] radius factors: every third
//   fade   [alpha at the middle, alpha at stop, stop]                       dot sits on the inner one
//   spin   [odd dots, even dots] turns a second                       alpha  [base, twinkle]
export const FLEET_HALO = Object.freeze({ r: 66, S: 2 * (66 + 40), n: 40, fade: [0.82, 0.6, 0.75], rings: [0.55, 1.42], spin: [0.25, -0.18], alpha: [0.35, 0.25] });
export const BUILD_HALO = Object.freeze({ r: 92, S: 300, n: 44, fade: [0.55, 0.5, 0.7], rings: [0.62, 1.38], spin: [0.2, -0.15], alpha: [0.3, 0.2] });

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
