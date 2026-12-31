// Small pictures for the Galaxy designer's shelf, cards and menu, drawn once with plain dots (games/galaxy-designer.html).
//
//   systemPicture(canvas, { star, layout, special, seed })   a system from above: its star, what is inside (system-plan.js), its mark
//   voidPicture(canvas, kind)            a thing for the void (galaxy-void.js)
//   stylePicture(canvas, style)          a world as that style shows it (deep.js)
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
  for (const s of all) { const x = (s.x - mx) * k, y = (s.y - my) * k, col = region ? STAR_COLOUR[s.star] : s.zone === 'core' ? '#cfd8ff' : s.zone === 'inner' ? C['mood-coral'] : s.zone === 'fair' ? '#a9c6ff' : TEAMS[s.arm].color, r = region ? 5 : 2.6; dot(x, y, r * 2, col, 0.18); dot(x, y, r, col); if (s.home != null) for (let i = 0; i < 10; i++) dot(x + Math.cos(i / 10 * TAU) * r * 2.6, y + Math.sin(i / 10 * TAU) * r * 2.6, 1.5, col); }
}

export function voidPicture(c, kind) {
  const dot = start(c); let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, bell = () => (r() + r() + r() - 1.5) / 1.5, L = C['mood-lilac'], P = C['mood-peri'], K = C['mood-sky'], A = C['mood-amber'], H = C['mood-coral']; for (let i = 0; i < 6; i++) r();
  if (kind === 'cloud') for (let i = 0; i < 230; i++) { const k = i % 3; dot((k - 1) * 30 + bell() * 38, (k % 2 ? -10 : 8) + bell() * 34, 2 + r() * 5, k === 1 ? L : P, 0.3 + r() * 0.3); }
  if (kind === 'remnant') { for (let i = 0; i < 210; i++) { const a = r() * TAU, d = 58 + Math.sin(a * 5) * 7 + bell() * 13; dot(Math.cos(a) * d, Math.sin(a) * d, 1.6 + r() * 2.6, i % 3 ? H : K, 0.75); } dot(0, 0, 5, '#fff'); }
  if (kind === 'cluster') for (let i = 0; i < 120; i++) { const a = r() * TAU, d = Math.pow(r(), 1.6) * 76; dot(Math.cos(a) * d, Math.sin(a) * d, 1.3 + Math.pow(r(), 4) * 6, i % 4 ? '#dff4ff' : K, 0.9); }
  if (kind === 'rocks') for (let i = 0; i < 70; i++) dot(bell() * 78, bell() * 44, 2 + Math.pow(r(), 3) * 11, i % 4 ? '#9aa3c7' : A, 0.9);
  if (kind === 'comet') { for (let i = 0; i < 170; i++) { const d = Math.pow(r(), 1.4), b = bell() * (4 + d * 30); dot(-52 + d * 118 + b * 0.5, 40 - d * 88 + b, 3.4 - d * 2, K, 0.95 - d * 0.75); } dot(-54, 42, 11, '#fff'); }
  if (kind === 'rogue') { for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; if (Math.sin(a) < 0) dot(Math.cos(a) * 76, Math.sin(a) * 22, 2.4, '#e6dcc0', 0.8); } for (let y = -42; y <= 42; y += 6) for (let x = -42; x <= 42; x += 6) if (x * x + y * y < 1800) dot(x, y, 3, Math.sin(y * 0.24) > 0 ? A : H, 0.5 + 0.5 * (42 - x) / 84); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; if (Math.sin(a) >= 0) dot(Math.cos(a) * 76, Math.sin(a) * 22, 2.4, '#e6dcc0', 0.95); } }
  if (kind === 'hole') { for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 34 + Math.pow(r(), 1.7) * 46; dot(Math.cos(a) * d, Math.sin(a) * d * 0.5, 1.5 + r() * 1.8, d < 46 ? '#ffe9c8' : A, 1.2 - d / 84); } dot(0, 0, 19, '#000'); for (let i = 0; i < 40; i++) dot(Math.cos(i / 40 * TAU) * 21, Math.sin(i / 40 * TAU) * 21, 1.8, '#ffe9c8'); }
  if (kind === 'wreck') for (let i = 0; i < 150; i++) { const a = 0.5 + r() * 5, d = 60 + (i % 3 - 1) * 6; dot(Math.cos(a) * d, Math.sin(a) * d * 0.8, i % 15 ? 2.2 : 4.4, i % 15 ? '#9fb2dc' : A, 0.9); }
}

export function stylePicture(c, style) {
  const dot = start(c), g = c.getContext('2d'), R = 66, m = S / 2; g.globalAlpha = 1;
  if (style === 'dots') { for (let y = -R; y <= R; y += 11) for (let x = -R; x <= R; x += 11) if (x * x + y * y < R * R) dot(x, y, 4, Math.sin(x * 0.05 + Math.sin(y * 0.07) * 2) > 0 ? C['mood-mint'] : C['mood-sky'], 0.35 + 0.65 * (R - x) / 2 / R); return; }
  const ball = () => { g.beginPath(); g.arc(m, m, R, 0, TAU); }, land = () => { g.beginPath(); g.ellipse(m - 22, m - 16, 30, 19, 0.5, 0, TAU); g.ellipse(m + 18, m + 24, 26, 15, -0.4, 0, TAU); g.ellipse(m + 26, m - 30, 14, 9, 0.2, 0, TAU); g.fill(); };
  if (style === 'real') { g.shadowColor = '#5aa8ff'; g.shadowBlur = 18; g.fillStyle = '#0d3a63'; ball(); g.fill(); g.shadowBlur = 0; g.save(); ball(); g.clip(); g.fillStyle = '#4d7a4c'; g.filter = 'blur(2px)'; land(); g.filter = 'none'; const l = g.createRadialGradient(m - 34, m - 34, 6, m - 14, m - 14, R * 1.35); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(0.4, 'rgba(120,170,230,.12)'); l.addColorStop(0.75, 'rgba(0,3,14,.78)'); l.addColorStop(1, 'rgba(0,2,10,.97)'); g.fillStyle = l; g.fillRect(0, 0, S, S); g.restore(); return; }
  if (style === 'tact') { const A = [-0.15, 1.25, 2.2, 3.5, 4.6, 6.13], col = [C['mood-mint'], C['mood-coral'], C['mood-lilac'], C['mood-amber'], C['mood-sky']]; g.lineWidth = 5; for (let k = 0; k < 5; k++) { const lo = k % 2 ? 20 : 30, a = A[k] + 0.06, b = A[k + 1] - 0.06; g.beginPath(); g.arc(m, m, R + 6, a, b); g.arc(m, m, lo, b, a, true); g.closePath(); g.globalAlpha = 0.3; g.fillStyle = col[k]; g.fill(); g.globalAlpha = 1; g.strokeStyle = col[k]; g.shadowColor = col[k]; g.shadowBlur = 12; g.stroke(); g.shadowBlur = 0; } return; } // Tactical: sectors with borders of light
  g.fillStyle = '#050b18'; ball(); g.fill(); g.lineWidth = 5; g.strokeStyle = '#3fb4ff'; g.shadowColor = '#3fb4ff'; g.shadowBlur = 16; g.beginPath(); g.arc(m, m, R * 0.8, 0, TAU); g.stroke(); g.shadowBlur = 0; // Neon: black glass, a skin of dots, a ring of light
  for (let y = -44; y <= 44; y += 11) for (let x = -44; x <= 44; x += 11) if (x * x + y * y < 46 * 46) dot(x, y, 2.6, C['mood-sky'], 0.3 + 0.6 * (44 - x - y) / 176);
  g.shadowColor = '#ffb35a'; g.shadowBlur = 14; g.strokeStyle = '#ffd9a0'; g.lineWidth = 4.5; g.beginPath(); g.ellipse(m, m, R * 1.22, R * 0.34, -0.35, -0.25, Math.PI + 0.25); g.stroke(); g.shadowBlur = 0;
}
