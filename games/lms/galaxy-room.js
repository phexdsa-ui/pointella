// The free room on the screen for the galaxy map (docs/lms/galaxy.md, "Between the buttons"): the largest place where the whole galaxy lies
// under no button, counter, text or card. Plain numbers in and out, so it is tested without a page.
//
//   findRoom({ W, H, boxes, shape, most })   -> { x, y, k }: where the galaxy's middle goes and how many pixels one unit of it gets
//     boxes: what is in the way: [{ left, top, right, bottom }]; shape: points of the galaxy as it is turned on the screen, [[x, y], ...];
//     most: the largest k wanted
const CELL = 6, EDGE = 6, GAP = 5;

export function findRoom({ W, H, boxes, shape, most }) {
  const nx = Math.ceil(W / CELL), ny = Math.ceil(H / CELL), full = new Uint8Array(nx * ny);
  for (const b of boxes) {
    const x0 = Math.max(0, Math.floor((b.left - GAP) / CELL)), x1 = Math.min(nx - 1, Math.floor((b.right + GAP) / CELL)), y0 = Math.max(0, Math.floor((b.top - GAP) / CELL)), y1 = Math.min(ny - 1, Math.floor((b.bottom + GAP) / CELL));
    for (let y = y0; y <= y1; y++) full.fill(1, y * nx + x0, y * nx + x1 + 1);
  }
  const fits = (x, y, k) => { for (const [u, v] of shape) { const px = x + u * k, py = y + v * k; if (px < EDGE || py < EDGE || px > W - EDGE || py > H - EDGE || full[Math.floor(py / CELL) * nx + Math.floor(px / CELL)]) return false; } return true; };
  let best = null, score = -1;
  // a little smaller but nearer the middle of the screen is the better place
  const worth = (x, y, k) => k * (1 - 0.12 * Math.hypot((x - W / 2) / W, (y - H / 2) / H));
  const at = (x, y) => {
    let hi = most; if (worth(x, y, hi) <= score) return; let lo = 0;
    if (fits(x, y, hi)) lo = hi; else { const need = score / (1 - 0.12 * Math.hypot((x - W / 2) / W, (y - H / 2) / H)); if (need > 0) { if (!fits(x, y, need)) return; lo = need; } for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (fits(x, y, m)) lo = m; else hi = m; } }
    if (lo > 0 && worth(x, y, lo) > score) { score = worth(x, y, lo); best = { x, y, k: lo }; }
  };
  at(W / 2, H / 2);
  for (let j = 1; j < 24; j++) for (let i = 1; i < 24; i++) at(W * i / 24, H * j / 24);
  if (best) { const { x, y } = best; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) at(x + W * i / 144, y + H * j / 144); }
  return best ?? { x: W / 2, y: H / 2, k: most };
}
