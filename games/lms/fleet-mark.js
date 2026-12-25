// The mark of what is yours on the map: a ring of blue dots round each of your fleets and your mothership, with a wave
// running round it, the dots swelling as it passes. A selected fleet's waves higher and faster with white crests, and
// has a pair of white points outside it at every quarter. Never filled, so the ships and the ground show (Phex,
// 2026-12-25: no "filled glow", but "some serious animated dot ring, not such thin points", "clear indicator for mine",
// "same for mine + selected"; picked from four: "i like C but with the 90 degree indicators of lockon on top").
// docs/lms/hud.md, "Your marks on the map".
//   fleetMarkR(sc, docked)                 a fleet's ring in px; sc: its size on the map (view.js)
//   shipMarkR(z)                           your mothership's; z: the map's zoom
//   clearOf(r)                             how far from the middle is clear of the ring and its points: for a number, a name
//   drawMark(g, x, y, r, t, { on, points, waves })  on: selected; points: those outside a selected one (left out at
//                                          home); waves: how many run round (4 a fleet, 6 the mothership)
import { BRAND } from '../../ui/brand.js';

const TAU = Math.PI * 2, rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const [BLUE, WHITE] = [BRAND.color.dot, BRAND.color.ink].map(rgb);
// from blue to white in 13 steps, so a frame makes no new colour strings
const TINTS = Array.from({ length: 13 }, (_, k) => `rgb(${BLUE.map((v, i) => Math.round(v + (WHITE[i] - v) * k / 12)).join()})`);
export const QUARTERS = 4;

export const fleetMarkR = (sc, docked = false) => (docked ? Math.max(13, 44 * sc) : Math.max(20, 52 * sc));
export const shipMarkR = (z) => Math.max(26, 124 * z);
const markScale = (r) => Math.max(0.55, Math.min(1.3, 0.3 + r / 58));
export const clearOf = (r) => r + 18.5 * markScale(r) + 3;

export function drawMark(g, x, y, r, t, { on = false, points = on, waves = 4 } = {}) {
  const s = markScale(r), n = Math.round(TAU * r / (6.6 * s)), run = t * (on ? 5 : 2.4), high = on ? 6 : 2.5, swell = on ? 2.4 : 1.4;
  const put = (d, a, q) => { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; g.beginPath(); g.moveTo(px + q, py); g.arc(px, py, q, 0, TAU); g.fill(); };
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, w = 0.5 + 0.5 * Math.sin(a * waves - run), w2 = w * w;   // w: 1 on a crest
    g.fillStyle = TINTS[Math.round(w2 * (on ? 0.9 : 0.2) * 12)];
    put(r + high * s * (w - 0.3), a + t * 0.12, (1.7 + swell * w2) * s);
  }
  if (!on || !points) return;
  g.fillStyle = TINTS[12];
  for (let q = 0; q < QUARTERS; q++) { const a = q * TAU / QUARTERS + t * 0.4; put(r + 11.2 * s, a, 2.7 * s); put(r + 16.7 * s, a, 1.8 * s); }
}
