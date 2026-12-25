// The mark of what is yours on the map: four arcs of big blue dots turning round each of your fleets and your
// mothership. A selected fleet's lock on: white, faster, breathing, points on the outside. Never filled, so the ships
// and the ground show (Phex, 2026-12-25: no "filled glow", but "some serious animated dot ring, not such thin
// points", "clear indicator for mine", "same for mine + selected"). docs/lms/hud.md, "Your marks on the map".
//   fleetMarkR(sc, docked)                 a fleet's ring in px; sc: its size on the map (view.js)
//   shipMarkR(z)                           your mothership's; z: the map's zoom
//   clearOf(r)                             how far from the middle is clear of the ring and its points: for a number, a name
//   drawMark(g, x, y, r, t, { on, points })  on: selected; points: those outside a selected one (left out at home)
import { BRAND } from '../../ui/brand.js';

const TAU = Math.PI * 2, rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const [BLUE, WHITE] = [BRAND.color.dot, BRAND.color.ink].map(rgb);
const tint = (k, a = 1) => `rgba(${BLUE.map((v, i) => Math.round(v + (WHITE[i] - v) * k)).join()},${a})`;
const OFF = tint(0, 0.95), ON = tint(0.65), TIP = tint(1);
export const ARCS = 4;
const SPAN = 1.03;   // rad an arc is long; a quarter turn is 1.57

export const fleetMarkR = (sc, docked = false) => (docked ? Math.max(13, 44 * sc) : Math.max(20, 52 * sc));
export const shipMarkR = (z) => Math.max(26, 124 * z);
const markScale = (r) => Math.max(0.55, Math.min(1.3, 0.3 + r / 58));
export const clearOf = (r) => r + 16 * markScale(r) + 3;

export function drawMark(g, x, y, r, t, { on = false, points = on } = {}) {
  const s = markScale(r), per = Math.max(4, Math.min(24, Math.round(SPAN * r / (6.2 * s)))), rr = r + (on ? Math.sin(t * 5) * 1.6 * s : 0), turn = t * (on ? 0.9 : 0.3);
  const put = (d, a, q) => { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; g.moveTo(px + q, py); g.arc(px, py, q, 0, TAU); };
  g.fillStyle = on ? ON : OFF; g.beginPath();
  for (let q = 0; q < ARCS; q++) for (let k = 0; k < per; k++) { const v = k / (per - 1) - 0.5; put(rr, q * TAU / ARCS + v * SPAN + turn, (3.5 - 1.9 * Math.abs(v)) * s); }   // biggest in its middle
  g.fill();
  if (!on || !points) return;
  g.fillStyle = TIP; g.beginPath();
  for (let q = 0; q < ARCS; q++) { const a = q * TAU / ARCS + turn; put(rr + 8 * s, a, 2.6 * s); put(rr + 13.5 * s, a, 1.8 * s); }
  g.fill();
}
