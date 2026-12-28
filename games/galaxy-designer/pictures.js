// Small pictures for the Galaxy designer's shelf, cards and menu, drawn once with plain dots (games/galaxy-designer.html).
//
//   systemPicture(canvas, { star, layout, special, seed })   a system from above: its star, what is inside (system-plan.js), its mark
//   mapPicture(canvas, gal, { region, colour })              the systems of a galaxy as dots, or of one region, which fills the picture
import { BRAND } from '../../ui/brand.js';
import { regionOf } from '../lms/galaxy-shape.js';
import { TEAMS } from '../lms/rules.js';
import { planOf } from '../lms/system-plan.js';
import { STAR_COLOUR } from './scene.js';

const C = BRAND.color, TAU = Math.PI * 2, S = 184;
const LOOK = { mint: C['mood-mint'], sky: C['mood-sky'], amber: C['mood-amber'], peri: C['mood-peri'], coral: C['mood-coral'], lilac: C['mood-lilac'], rose: C['mood-rose'], ink: '#dff4ff' };
function start(c) { c.width = c.height = S; const g = c.getContext('2d'); return (x, y, r, col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(S / 2 + x, S / 2 + y, r, 0, TAU); g.fill(); }; }

export function systemPicture(c, { star = 'yellow', layout = null, special = null, seed = 7 }) {
  const dot = start(c), R = 80, col = STAR_COLOUR[star], big = layout || special ? 10 : 22;
  if (layout) {
    const P = planOf({ seed, layout, star, heart: false });
    for (const [u, v, w] of P.cloud) dot(u * R, v * R, 5 + w * 8, w > 0.5 ? C['mood-lilac'] : C['mood-rose'], 0.22);
    for (const b of P.belts) for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, k = b * R * (1 + ((i * 13) % 7 - 3) * 0.018); dot(Math.cos(a) * k, Math.sin(a) * k, 1.6 + i % 3 * 0.5, i % 4 ? '#9aa3c7' : C['mood-amber'], 0.8); }
    for (const p of P.planets) { for (let i = 0; i < 40; i++) dot(Math.cos(i / 40 * TAU) * p.orb * R, Math.sin(i / 40 * TAU) * p.orb * R, 0.9, C['dot-soft'], 0.45); const x = Math.cos(p.a0) * p.orb * R, y = Math.sin(p.a0) * p.orb * R, r = Math.max(4, p.size * R * 1.3); dot(x, y, r, LOOK[p.look] ?? C.ink); if (p.ringed) for (let i = 0; i < 16; i++) dot(x + Math.cos(i / 16 * TAU) * r * 1.8, y + Math.sin(i / 16 * TAU) * r * 0.7, 1.2, '#e6dcc0'); }
  }
  for (let i = 5; i > 0; i--) dot(0, 0, big * (1 + i * 0.38), col, 0.07);
  if (star === 'hole') { for (let i = 0; i < 54; i++) { const a = i / 54 * TAU, k = big * (1.3 + i % 3 * 0.3); dot(Math.cos(a) * k, Math.sin(a) * k * 0.5, 2, i % 2 ? col : C['mood-amber']); } dot(0, 0, big * 0.85, '#000'); }
  else { dot(0, 0, big, col); dot(-big * 0.2, -big * 0.2, big * 0.5, '#fff', 0.7); for (let i = 0; i < 12; i++) dot(Math.cos(i / 12 * TAU) * big * 1.55, Math.sin(i / 12 * TAU) * big * 1.55, big * 0.09 + 0.6, col, 0.9);
    if (star === 'twin') { dot(big * 1.5, big * 0.7, big * 0.6, C['mood-amber']); dot(big * 1.4, big * 0.6, big * 0.28, '#fff', 0.7); }
    if (star === 'pulsar') for (const k of [1, -1]) for (let i = 3; i < 14; i++) dot(k * i * 5.6 * 0.8, -k * i * 5.6 * 0.6, 2.2, col, 1 - i / 15);
    if (star === 'blue') for (let i = 1; i < 6; i++) dot(big + i * 5, -big * 0.6 - i * 4, 3 - i * 0.4, col, 1 - i / 7); }
  const ring = (r, n, size, colour, wild = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (1 + (i % 4) * wild); dot(Math.cos(a) * k, Math.sin(a) * k, size, colour); } };
  if (special === 'haven') ring(44, 12, 4.5, C['mood-coral']); if (special === 'nest') ring(44, 6, 8, C.bad); if (special === 'ruin') { ring(44, 8, 5.5, C['mood-amber']); ring(60, 8, 2.5, C['mood-amber']); } if (special === 'graveyard') ring(36, 17, 3.6, '#9aa0ba', 0.2);
  if (special === 'wormhole') for (let i = 0; i < 44; i++) { const a = i * 0.5, k = 18 + i * 1.3; dot(Math.cos(a) * k, Math.sin(a) * k, 3, C['mood-peri'], 1 - i / 60); }
  if (special === 'comets') for (let m = 0; m < 3; m++) for (let i = 0; i < 11; i++) { const a = m * 2.1 - i * 0.09; dot(Math.cos(a) * 54, Math.sin(a) * 54, 5 - i * 0.4, i ? C['mood-sky'] : '#fff', 1 - i / 13); }
}

export function mapPicture(c, gal, { region = null } = {}) {
  const dot = start(c), all = region ? gal.systems.filter((s) => regionOf(s) === region) : gal.systems; if (!all.length) return;
  const xs = all.map((s) => s.x), ys = all.map((s) => s.y), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, k = 160 / Math.max(0.06, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  for (const s of all) { const x = (s.x - mx) * k, y = (s.y - my) * k, col = region ? STAR_COLOUR[s.star] : s.zone === 'core' ? '#cfd8ff' : s.zone === 'inner' ? C['mood-coral'] : TEAMS[s.arm].color, r = region ? 5 : 2.6; dot(x, y, r * 2, col, 0.18); dot(x, y, r, col); if (s.home != null) for (let i = 0; i < 10; i++) dot(x + Math.cos(i / 10 * TAU) * r * 2.6, y + Math.sin(i / 10 * TAU) * r * 2.6, 1.5, col); }
}
