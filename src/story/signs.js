// The words and signs over our films (docs/intro.md, "The station speaks"): everything is made of dots, as the brand is. Drawn on a 2D canvas.
//   const signs = await createSigns()
//     .words(g, text, { x, y, h, colour, t, k, pulse })   letters of dots round x, y, h px high; k 0 to 1: the dots gather to letters
//     .plan(g, { x, y, r, t, state })                     the station from above, a ring of twelve sections round its core
//         state: { spread (sections that are red, 0 to 12, from the hole on), way (the intruders: 0 at the hole, 1 at the core), core (there: 1), power (1, less: it flickers), noise (the hole's section in amber) }
//     .alert(g, { W, H, t, text, y, h, k })               the alarm across the whole picture, with rows of running dots
//     .status(g, { x, y, h, t, text, colour, state })     the small one in the corner: plan and one line
const RED = '#ff4a3c', AMBER = '#ffd166', MINT = '#5ef0a0', BLUE = '#408cff', NIGHT = '#0a0e1f', ROWS = 15, S = 6, HOLE = 7;
const clamp = (x) => Math.max(0, Math.min(1, x)), rand = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };

export async function createSigns() {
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
    plan(g, { x, y, r, t, state: s, bold = 1 }) {
      const flick = (i) => ((s.power ?? 1) >= 1 ? 1 : rand(Math.floor(t * 11) + i * 31) < s.power ? 1 : 0.14), beat = 0.6 + 0.4 * Math.sin(t * 9.42), old = g.globalAlpha;
      const put = (a, d, size, colour, k = 1) => { g.globalAlpha = old * k; g.fillStyle = colour; g.beginPath(); dot(g, x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, size * r * bold); g.fill(); };
      for (let n = 0; n < 12; n++) { const away = Math.min((n - HOLE + 12) % 12, (HOLE - n + 12) % 12), hurt = away * 2 < (s.spread ?? 0), noise = s.noise && n === HOLE, c = hurt ? RED : noise ? AMBER : BLUE, k = flick(n) * (hurt || noise ? 0.55 + 0.45 * beat : 0.85);
        for (let j = 0; j < 5; j++) for (let q = 0; q < 2; q++) { if (hurt && n === HOLE && j > 0 && j < 4 && q) continue; put((n + (j + 0.6) / 6) / 12 * 6.2832, 0.86 + q * 0.12, 0.034, c, k); } }
      for (let n = 0; n < 4; n++) for (let j = 0; j < 6; j++) put(n / 4 * 6.2832 + 0.13, 0.3 + j * 0.09, 0.022, (s.spread ?? 0) > 9 ? RED : BLUE, 0.55 * flick(n + 20));
      for (let j = 0; j < 14; j++) put(j / 14 * 6.2832, 0.2, 0.024, (s.core ?? 1) > 0 ? '#8fbaff' : RED, 0.8 * flick(j)); if ((s.core ?? 1) > 0) { put(0, 0, 0.2, BLUE, 0.25); put(0, 0, 0.1 + 0.012 * Math.sin(t * 4), '#eaf0ff'); }
      if (s.way !== undefined) for (let i = 0; i < 4; i++) { const w = clamp(s.way - i * 0.05), a = (HOLE + 0.5) / 12 * 6.2832 + (i - 1.5) * 0.07 / (0.3 + (1 - w)); put(a, 1.12 - w * 0.95, 0.075, RED, 0.3); put(a, 1.12 - w * 0.95, 0.036, '#ffe2dc'); }
      g.globalAlpha = old;
    },
    alert(g, { W, H, t, text, y = 0.5, h = 0.15, k = 1 }) {
      const old = g.globalAlpha, high = Math.min(h * H, W * 0.84 / dotsOf(text).wide * ROWS), mid = y * H, u = high / 9, on = 0.72 + 0.28 * Math.sin(t * 9.42); g.globalAlpha = old * k * 0.62; g.fillStyle = '#1a0508'; const tall = high * 2.5 * k; g.fillRect(0, mid - tall / 2, W, tall); g.fillStyle = RED;
      for (const side of [-1, 1]) for (let row = 0; row < 3; row++) { g.globalAlpha = old * k * (row === 1 ? 0.95 : 0.7); g.beginPath(); const run = (t * u * 9 * side) % (u * 6); for (let x = -u * 12; x < W + u * 12; x += u * 1.0) { const c = Math.round(x / u); if (((c % 6) + 6) % 6 < 3) dot(g, c * u + run + row * u * 0.8 * side, mid + side * (tall / 2 - u * (0.9 + (2 - row) * 0.95)), u * 0.34); } g.fill(); }
      g.globalAlpha = old * k * on; A.words(g, text, { x: W / 2, y: mid, h: high, colour: '#ffece8', glow: RED, t, k, pulse: 1 }); g.globalAlpha = old;
    },
    status(g, { x, y, h, t, text, colour = MINT, state }) {
      g.save(); g.font = `500 ${h * 0.3}px Fredoka`; const w = g.measureText(text).width; g.globalAlpha *= 0.72; g.fillStyle = NIGHT; g.beginPath(); g.roundRect(x, y, h * 1.62 + w, h, h / 2); g.fill(); g.globalAlpha /= 0.72; A.plan(g, { x: x + h / 2, y: y + h / 2, r: h * 0.44, t, state, bold: 1.7 });
      g.fillStyle = colour; g.beginPath(); dot(g, x + h * 1.12, y + h / 2, h * 0.075); g.fill(); g.fillStyle = '#eaf0ff'; g.textBaseline = 'middle'; g.fillText(text, x + h * 1.3, y + h * 0.52); g.restore();
    }, MINT, AMBER, RED,
  };
  return A;
}
