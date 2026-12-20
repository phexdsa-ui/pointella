// Last Man Standing: a Wing's crest, drawn (docs/lms/wings.md). Dots on a 7 × 7 grid, mirrored, two colours,
// a disc, shield or hex frame; the grid comes from games/lms/wings.js crestGrid.
//
//   drawCrest(g, x, y, size, crest)      centred on x, y
//   crestCanvas(crest, size)              a <canvas class="crest"> of that CSS size
//   crestColour(key)                      the colour of a crest colour key
import { BRAND } from '../../ui/brand.js';
import { crestGrid } from './wings.js';

const C = BRAND.color, TAU = Math.PI * 2;
const COL = { sky: C['mood-sky'], mint: C['mood-mint'], amber: C['mood-amber'], coral: C['mood-coral'], rose: C['mood-rose'], lilac: C['mood-lilac'], peri: C['mood-peri'], ink: C.ink, soft: C['dot-soft'] };
export const crestColour = (k) => COL[k] ?? C.ink;

function frame(g, s, shape) {
  g.beginPath();
  if (shape === 'shield') { g.moveTo(-s / 2, -s / 2); g.lineTo(s / 2, -s / 2); g.lineTo(s / 2, 0); g.quadraticCurveTo(s / 2, s / 2, 0, s / 2); g.quadraticCurveTo(-s / 2, s / 2, -s / 2, 0); g.closePath(); }
  else if (shape === 'hex') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g.lineTo(Math.cos(a) * s / 2, Math.sin(a) * s / 2); } g.closePath(); }
  else g.arc(0, 0, s / 2, 0, TAU);
}
export function drawCrest(g, x, y, s, crest) {
  if (!crest) return;
  const a = crestColour(crest.a), b = crestColour(crest.b), grid = crestGrid(crest), c = s * 0.105;
  g.save(); g.translate(x, y);
  frame(g, s - 2, crest.shape);
  g.fillStyle = C['night-800']; g.fill();
  g.strokeStyle = a; g.lineWidth = Math.max(1, s * 0.04); g.globalAlpha = 0.9; g.stroke(); g.globalAlpha = 1;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const v = grid[j][i]; if (!v) continue;
    g.fillStyle = v === 2 ? b : a; g.shadowColor = g.fillStyle; g.shadowBlur = s * 0.06;
    g.beginPath(); g.arc((i - 3) * c, (j - 3) * c, c * 0.36, 0, TAU); g.fill();
  }
  g.restore();
}
export function crestCanvas(crest, size = 26) {
  const cv = document.createElement('canvas'), k = Math.min(3, Math.max(1, Math.ceil(globalThis.devicePixelRatio || 1)));
  cv.className = 'crest'; cv.width = cv.height = size * k; cv.style.width = cv.style.height = size + 'px';
  const g = cv.getContext('2d'); g.scale(k, k); drawCrest(g, size / 2, size / 2, size, crest);
  return cv;
}
