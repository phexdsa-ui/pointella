// The words and signs over our films (docs/intro.md, "The station speaks"): everything is made of dots, as the brand is. Drawn on a 2D canvas.
//   const signs = await createSigns({ ship: true })     ship: false: without the hologram (a film that never shows it)
//     .words(g, text, { x, y, h, colour, t, k, pulse })   letters of dots round x, y, h px high; k 0 to 1: the dots gather to letters
//     .plan(g, { x, y, r, t, state, small })              the mothership as a hologram (Phex: "use the mothership design as holo signs"): its hull in dots, twelve sections round its core
//         state: { spread (sections that are red, 0 to 12, from the hole on), way (the intruders: 0 at the hole, 1 at the core), core (there: 1), power (1, less: it flickers), noise (the hole's section in amber) }
//     .alert(g, { W, H, t, text, y, h, k })               the alarm across the whole picture, with rows of running dots
//     .status(g, { x, y, h, t, text, colour, state })     the small one in the corner: plan and one line
import { loadPiece } from '../../games/race/models.js';

const RED = '#ff4a3c', AMBER = '#ffd166', MINT = '#5ef0a0', BLUE = '#408cff', NIGHT = '#0a0e1f', ROWS = 15, S = 6, HOLE = 7;
const clamp = (x) => Math.max(0, Math.min(1, x)), rand = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };

// the mothership's hull as dots, spread evenly over its surface: [x, y, z, its normal, section 0 to 11 or 12 (the middle), number]
async function hull() {
  const { geometry: g } = await loadPiece('mothership'), P = g.attributes.position, N = g.attributes.normal, I = g.index, tris = [], v = (A, i) => [A.getX(i), A.getY(i), A.getZ(i)]; let sum = 0;
  for (let i = 0; i < I.count; i += 3) { const q = [0, 1, 2].map((k) => I.getX(i + k)), [a, b, c] = q.map((k) => v(P, k)), e = b.map((x, k) => x - a[k]), f = c.map((x, k) => x - a[k]); sum += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); tris.push([sum, a, e, f, v(N, q[0])]); }
  const make = (n) => { let j = 0; return Array.from({ length: n }, (_, i) => { const w = (i + 0.5) / n * sum; while (tris[j][0] < w) j++; let p = rand(i * 2 + 1), q = rand(i * 2 + 2); if (p + q > 1) { p = 1 - p; q = 1 - q; } const [, a, e, f, m] = tris[j], at = a.map((x, k) => x + e[k] * p + f[k] * q), l = Math.hypot(...m) || 1; for (const w of [at, m]) [w[0], w[2]] = [w[0] * 0.7 - w[2] * 0.714, w[0] * 0.714 + w[2] * 0.7]; return [...at, ...m.map((x) => x / l), Math.hypot(at[0], at[2]) < 0.3 ? 12 : Math.floor((Math.atan2(at[2], at[0]) / 6.2832 + 1) * 12) % 12, i]; }); };
  return { all: make(7600), few: make(640) };
}

export async function createSigns({ ship: wanted = true } = {}) {
  const ship = wanted ? await hull() : null;
  await Promise.all([document.fonts.load('40px Bungee', 'ALERT 0123'), document.fonts.load('500 20px Fredoka', 'section')]); const known = new Map();
  function dotsOf(text) {
    if (known.has(text)) return known.get(text); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), font = (px) => { g.font = `${px}px Bungee`; g.letterSpacing = `${S * 1.2}px`; };
    font(100); const px = 100 * ROWS * S / g.measureText('H').actualBoundingBoxAscent; font(px); const w = Math.ceil(g.measureText(text).width) + S; c.width = w; c.height = (ROWS + 4) * S; font(px); g.fillText(text, 0, (ROWS + 1) * S);
    const d = g.getImageData(0, 0, w, c.height).data, dots = []; for (let y = S / 2; y < c.height; y += S) for (let x = S / 2; x < w; x += S) if (d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 110) dots.push([x / S - w / S / 2, y / S - 1 - ROWS / 2]);
    const made = { dots, wide: w / S }; known.set(text, made); return made;
  }
  const dot = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); };
  const A = {
    width: (text, h) => dotsOf(text).wide * h / ROWS,
    words(g, text, { x, y, h, colour = '#eaf0ff', t = 0, k = 1, pulse = 0, glow = colour, most = 1e9 }) { // most: no wider than this
      const { dots, wide } = dotsOf(text), u = Math.min(h / ROWS, most / wide), at = dots.map(([a, b], i) => { const w = clamp(k * 1.7 - rand(i) * 0.7), e = 1 - (1 - w) ** 3, turn = rand(i + 9) * 6.28, far = (1 - e) * h * (2 + 5 * rand(i + 5)); return [x + a * u + Math.cos(turn) * far, y + b * u + Math.sin(turn) * far, u * (0.4 + pulse * 0.1 * Math.sin(t * 9 - a * 0.25)) * (0.4 + 0.6 * e), e]; });
      const old = g.globalAlpha, seen = clamp(k * 2.5); g.globalAlpha = old * seen * 0.16; g.fillStyle = glow; g.beginPath(); for (const [a, b, r] of at) dot(g, a, b, r * 2.7); g.fill(); g.globalAlpha = old * seen; g.fillStyle = colour; g.beginPath(); for (const [a, b, r] of at) dot(g, a, b, r); g.fill(); g.globalAlpha = old;
    },
    plan(g, { x, y, r, t, state: s, small = false }) {
      const old = g.globalAlpha, beat = 0.6 + 0.4 * Math.sin(t * 9.42), flick = (i) => ((s.power ?? 1) >= 1 ? 1 : rand(Math.floor(t * 11) + i * 31) < s.power ? 1 : 0.2), turn = -2.36 + 0.42 * Math.sin(t * 0.45), tip = 0.36, ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(tip), sp = Math.sin(tip), R = r * 1.02, u = r * (small ? 0.036 : 0.0115);
      const at = (a, h, b) => { const q = a * ct - b * st, d = a * st + b * ct; return [x + q * R, y - (h * cp - d * sp) * R, d * cp + h * sp]; }, away = (n) => Math.min((n - HOLE + 12) % 12, (HOLE - n + 12) % 12), hurt = (n) => away(n) * 2 < (s.spread ?? 0), parts = Array.from({ length: 13 }, (_, n) => (n === 12 ? flick(9) : flick(n)));
      if (!small) { g.fillStyle = BLUE; for (let ring = 0; ring < 3; ring++) { g.globalAlpha = old * (0.34 - ring * 0.09); g.beginPath(); const n = 90 - ring * 18, w = 1.12 - ring * 0.24; for (let q = 0; q < n; q++) { const a = q / n * 6.2832 + t * 0.12 * (ring % 2 ? -1 : 1), [px, py] = at(Math.cos(a) * w, -0.62, Math.sin(a) * w); dot(g, px, py, u * 0.8); } g.fill(); } } // what throws it
      // the ship: its hull in dots, brighter where it turns away from us, as light in the air; a bright line runs up it
      const piles = new Map(), scan = ((t * 0.35) % 1.4) * 1.3 - 0.75; for (const [a, h, b, na, nh, nb, sec, i] of small ? ship.few : ship.all) { const [px, py, d] = at(a, h, b), front = (na * st + nb * ct) * cp + nh * sp, red = sec < 12 && hurt(sec), amber = s.noise && sec === HOLE, c = red ? 0 : amber ? 1 : sec === 12 && (s.core ?? 1) > 0 ? 3 : 2; if (red && sec === HOLE && Math.hypot(a, b) > 0.8 && i % 3) continue; // the hole
        const k = (small ? 0.75 : 0.22 + 0.6 * (1 - Math.abs(front)) ** 1.5 + (front > 0 ? 0.2 : 0)) * (front < -0.05 ? 0.35 : 1) * parts[sec] * (red || amber ? 0.55 + 0.45 * beat : 0.95) + (Math.abs(h - scan) < 0.025 ? 0.4 : 0), pile = c * 8 + Math.max(0, Math.min(7, Math.round(k * 7))); if (!piles.has(pile)) piles.set(pile, []); piles.get(pile).push(px, py); }
      for (const [pile, p] of piles) { g.fillStyle = [RED, AMBER, '#5aa2ff', '#a9ccff'][pile >> 3]; g.globalAlpha = old * (pile % 8) / 7; g.beginPath(); for (let i = 0; i < p.length; i += 2) if (small) g.rect(p[i] - u / 2, p[i + 1] - u / 2, u, u); else dot(g, p[i], p[i + 1], u * 0.62); g.fill(); }
      const mark = (px, py, size, colour) => { g.fillStyle = colour; g.globalAlpha = old * 0.28; g.beginPath(); dot(g, px, py, size * 2.3); g.fill(); g.globalAlpha = old; g.beginPath(); dot(g, px, py, size); g.fill(); };
      { const [px, py] = at(0, 0.04, 0); if ((s.core ?? 1) > 0) mark(px, py, r * (small ? 0.1 : 0.05 + 0.006 * Math.sin(t * 4)), '#eaf6ff'); else if (beat > 0.6) mark(px, py, r * (small ? 0.1 : 0.045), RED); }
      if (s.way !== undefined) for (let i = 0; i < 4; i++) { const w = clamp(s.way - i * 0.09), a = (HOLE + 0.5) / 12 * 6.2832 + Math.sin(i * 2.4) * 0.07, d = 1.06 - w * 0.96, [px, py] = at(Math.cos(a) * d, 0.07, Math.sin(a) * d); mark(px, py, r * (small ? 0.07 : 0.026), '#ffd9d0'); }
      g.globalAlpha = old;
    },
    alert(g, { W, H, t, text, y = 0.5, h = 0.15, k = 1 }) {
      const old = g.globalAlpha, high = Math.min(h * H, W * 0.84 / dotsOf(text).wide * ROWS), mid = y * H, u = high / 9, on = 0.72 + 0.28 * Math.sin(t * 9.42); g.globalAlpha = old * k * 0.62; g.fillStyle = '#1a0508'; const tall = high * 2.5 * k; g.fillRect(0, mid - tall / 2, W, tall); g.fillStyle = RED;
      for (const side of [-1, 1]) for (let row = 0; row < 3; row++) { g.globalAlpha = old * k * (row === 1 ? 0.95 : 0.7); g.beginPath(); const run = (t * u * 9 * side) % (u * 6); for (let x = -u * 12; x < W + u * 12; x += u * 1.0) { const c = Math.round(x / u); if (((c % 6) + 6) % 6 < 3) dot(g, c * u + run + row * u * 0.8 * side, mid + side * (tall / 2 - u * (0.9 + (2 - row) * 0.95)), u * 0.34); } g.fill(); }
      g.globalAlpha = old * k * on; A.words(g, text, { x: W / 2, y: mid, h: high, colour: '#ffece8', glow: RED, t, k, pulse: 1 }); g.globalAlpha = old;
    },
    status(g, { x, y, h, t, text, colour = MINT, state }) {
      g.save(); g.font = `500 ${h * 0.3}px Fredoka`; const w = g.measureText(text).width; g.globalAlpha *= 0.72; g.fillStyle = NIGHT; g.beginPath(); g.roundRect(x, y, h * 1.92 + w, h, h / 2); g.fill(); g.globalAlpha /= 0.72; A.plan(g, { x: x + h * 0.68, y: y + h * 0.6, r: h * 0.56, t, state, small: true });
      g.fillStyle = colour; g.beginPath(); dot(g, x + h * 1.42, y + h / 2, h * 0.075); g.fill(); g.fillStyle = '#eaf0ff'; g.textBaseline = 'middle'; g.fillText(text, x + h * 1.6, y + h * 0.52); g.restore();
    }, MINT, AMBER, RED,
  };
  return A;
}
