// The words and signs over our films (docs/intro.md, "The station speaks"): everything is made of dots, as the brand is. Drawn on a 2D canvas.
//   const signs = await createSigns({ stage })     stage: the film's (engine), for the hologram; left out: a film that never shows it
//     .words(g, text, { x, y, h, colour, t, k, pulse })   letters of dots round x, y, h px high; k 0 to 1: the dots gather to letters
//     .plan(g, { x, y, r, t, state, small })              the mothership as a hologram (holo.js), r: half its width
//         state: { spread (how far it is lost, 0 to 12, from the hangar on), way (the raiders: 0 at the breach, 1 at the core), core (there: 1), power (1, less: it flickers), noise (the hangar's side in amber), shield (0.66: open at the top) }
//     .alert(g, { W, H, t, text, y, h, k })               the alarm across the whole picture, with rows of running dots
//     .ready({ h, state })                                makes the small one's picture, before the film's own is drawn
//     .status(g, { x, y, h, t, text, colour, state })     the small one in the corner: plan and one line
import { createHolo, DOOR } from './holo.js';

const RED = '#ff4a3c', AMBER = '#ffd166', MINT = '#5ef0a0', BLUE = '#408cff', NIGHT = '#0a0e1f', ROWS = 15, S = 6;
const clamp = (x) => Math.max(0, Math.min(1, x)), rand = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };

export async function createSigns({ stage = null } = {}) {
  const holo = stage ? await createHolo(stage) : null;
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
    plan(g, { x, y, r, t, state: s, small = false, turn = 0 }) {
      const old = g.globalAlpha, beat = 0.6 + 0.4 * Math.sin(t * 9.42), power = s.power ?? 1, flick = power >= 1 || rand(Math.floor(t * 11) + 31) < power ? 1 : 0.3; g.globalAlpha = old * flick;
      if (small) holo.small(g, { x, y, r, state: s }); else holo.draw(g, { x, y, r, t, state: s, turn });
      const mark = ([px, py], size, colour) => { g.fillStyle = colour; g.globalAlpha = old * 0.28; g.beginPath(); dot(g, px, py, size * 2.3); g.fill(); g.globalAlpha = old; g.beginPath(); dot(g, px, py, size); g.fill(); };
      if ((s.core ?? 1) <= 0 && beat > 0.6) mark(holo.spot(0, 0, 6), r * (small ? 0.08 : 0.02), RED);
      if (s.way !== undefined) for (let i = 0; i < 4; i++) { const w = clamp(s.way - i * 0.07 + 0.1), d = 0.97 - w * 0.84; mark(holo.spot(DOOR + Math.sin(i * 2.4) * 0.09, d), r * (small ? 0.05 : 0.012), '#fff0ea'); } // the raiders, from the breach to the lift
      g.globalAlpha = old;
    },
    alert(g, { W, H, t, text, y = 0.5, h = 0.15, k = 1 }) {
      const old = g.globalAlpha, high = Math.min(h * H, W * 0.84 / dotsOf(text).wide * ROWS), mid = y * H, u = high / 9, on = 0.72 + 0.28 * Math.sin(t * 9.42); g.globalAlpha = old * k * 0.62; g.fillStyle = '#1a0508'; const tall = high * 2.5 * k; g.fillRect(0, mid - tall / 2, W, tall); g.fillStyle = RED;
      for (const side of [-1, 1]) for (let row = 0; row < 3; row++) { g.globalAlpha = old * k * (row === 1 ? 0.95 : 0.7); g.beginPath(); const run = (t * u * 9 * side) % (u * 6); for (let x = -u * 12; x < W + u * 12; x += u * 1.0) { const c = Math.round(x / u); if (((c % 6) + 6) % 6 < 3) dot(g, c * u + run + row * u * 0.8 * side, mid + side * (tall / 2 - u * (0.9 + (2 - row) * 0.95)), u * 0.34); } g.fill(); }
      g.globalAlpha = old * k * on; A.words(g, text, { x: W / 2, y: mid, h: high, colour: '#ffece8', glow: RED, t, k, pulse: 1 }); g.globalAlpha = old;
    },
    ready: ({ h, state }) => { holo.ready({ r: h * 0.8, state }); }, // before the film's picture is drawn
    status(g, { x, y, h, t, text, colour = MINT, state }) {
      g.save(); g.font = `500 ${h * 0.3}px Fredoka`; const w = g.measureText(text).width; g.globalAlpha *= 0.72; g.fillStyle = NIGHT; g.beginPath(); g.roundRect(x, y, h * 2.32 + w, h, h / 2); g.fill(); g.globalAlpha /= 0.72; A.plan(g, { x: x + h * 0.9, y: y + h * 0.52, r: h * 0.8, t, state, small: true });
      g.fillStyle = colour; g.beginPath(); dot(g, x + h * 1.84, y + h / 2, h * 0.075); g.fill(); g.fillStyle = '#eaf0ff'; g.textBaseline = 'middle'; g.fillText(text, x + h * 2.0, y + h * 0.52); g.restore();
    }, MINT, AMBER, RED,
  };
  return A;
}
