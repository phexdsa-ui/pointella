// Last Man Standing: the logo, still and moving (docs/lms/logo.md). Phex: "make me a last man standing logo based on the 4
// team colors and their glows. get rid of the actual multicolor line", "with serious animation for the video, possible
// replayable on the webpage as effect".
//
// Four blocks of letters, one a team, each in its own colour and glow; between LAST and MAN stands the last man in a ring
// of the four colours. The film: four fleets spiral in and clash, the sparks become the letters, the teams go dark one
// after the other, the last man lights up and his light brings all four back.
//
// Everything is a pure function of the time, so the same film plays live, scrubs, and records frame by frame:
//   const logo = await makeLogo({ layout: 'stack' | 'line', detail: 1 })
//   logo.draw(g, { x, y, w, t, W, H, dpr })   x, y, w: the logo's box (CSS px); W, H: the canvas; t: seconds, END and later = still
//   art: the pictures' pixels a unit, to keep them while w changes; camera: false = no push or shake
//   logo.ratio                                height / width of the box
// stillLogo(el): keeps the still logo drawn in el. playLogo(el): plays the film over the whole page and lands on el.
// readyLogo(): makes the film's pictures ahead, so playLogo starts without a hitch.
import { TEAMS } from './rules.js';

export const END = 5.9;           // seconds: from here on the picture stands still
export const HIT = 1.5;           // the clash
export const OUT = [3.02, 3.24, 3.46, 3.68]; // each team goes dark
export const LAST = 4.12;         // the last man lights up
const TAU = Math.PI * 2, CAP = 100, GAP = 34, PAD = 12;
const COL = TEAMS.map((t) => t.color);
// where each fleet comes from: its block's corner
const CORNER = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tint = (h, to, k) => { const a = rgb(h), b = rgb(to); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k))).join(',')})`; };
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const flick = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

function glowSprite(col) {
  const c = canvas(512, 512), g = c.getContext('2d'), q = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  q.addColorStop(0, rgba(col, 1)); q.addColorStop(0.18, rgba(col, 0.55)); q.addColorStop(0.45, rgba(col, 0.16)); q.addColorStop(1, rgba(col, 0));
  g.fillStyle = q; g.fillRect(0, 0, 512, 512); return c;
}

export async function makeLogo({ layout = 'stack', detail = 1 } = {}) {
  await document.fonts.load(`${CAP}px Bungee`, 'LASTMANDIG');
  const probe = canvas(8, 8).getContext('2d'); probe.font = '1000px Bungee';
  const capH = probe.measureText('H').actualBoundingBoxAscent, size = (CAP / capH) * 1000, font = `${size}px Bungee`;
  probe.font = font;
  const adv = (s) => probe.measureText(s).width, TRACK = 3;
  const wordW = (s, tr = TRACK) => [...s].reduce((n, c) => n + adv(c) + tr, -tr);

  // --- the layout, in units of a letter's height = 100
  const ringR = 58, letters = [];
  let width, height, man;
  const put = (s, q, x, y, tr = TRACK) => { for (const ch of s) { letters.push({ ch, q, x, y, w: adv(ch) }); x += adv(ch) + tr; } return x - tr; };
  if (layout === 'stack') {
    const WIDE = 8.5; // STANDING a little wider, so the ring has its room between LAST and MAN
    width = wordW('STANDING', WIDE); height = CAP * 2 + GAP * 0.62;
    put('LAST', 0, 0, 0); put('MAN', 1, width - wordW('MAN'), 0);
    const a = put('STAN', 2, 0, height - CAP, WIDE); put('DING', 3, a + WIDE, height - CAP, WIDE);
    man = { x: (wordW('LAST') + width - wordW('MAN')) / 2, y: CAP / 2 };
  } else {
    height = CAP; const a = put('LAST', 0, 0, 0); man = { x: a + 14 + ringR, y: CAP / 2 };
    const b = put('MAN', 1, man.x + ringR + 14, 0); const c = put('STAN', 2, b + GAP, 0); width = put('DING', 3, c + TRACK, 0);
  }
  const R = Math.min(ringR, layout === 'stack' ? (width - wordW('LAST') - wordW('MAN')) / 2 - 5 : ringR);
  const mid = { x: width / 2, y: height / 2 };
  for (const l of letters) { l.cx = l.x + l.w / 2; l.cy = l.y + CAP / 2; l.d = Math.hypot(l.cx - man.x, l.cy - man.y); }

  // --- dots on the letters: where the sparks land
  const step = 5.2 / Math.sqrt(detail), rand = rng(7), dots = [];
  for (const l of letters) {
    const c = canvas(l.w + 4, CAP + 4), g = c.getContext('2d', { willReadFrequently: true }); g.font = font; g.fillText(l.ch, 2, CAP + 2);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    for (let y = step / 2; y < c.height; y += step) for (let x = step / 2; x < c.width; x += step) if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 128) dots.push({ q: l.q, l, x: l.x + x - 2, y: l.y + y - 2 });
  }
  for (const p of dots) {
    p.lag = rand() ** 1.4 * 0.5; p.off = (rand() + rand() - 1) * 80; p.off2 = (rand() + rand() - 1) * 70;
    const a = Math.atan2(p.y - mid.y, p.x - mid.x) + (rand() - 0.5) * 1.7; p.dx = Math.cos(a); p.dy = Math.sin(a);
    p.v = 500 + rand() ** 2 * 2100; p.t0 = HIT + 0.12 + rand() * 0.3 + (p.x / width) * 0.22; p.dur = 0.55 + rand() * 0.45; p.curl = (rand() - 0.5) * 260; p.s = 0.6 + rand() * 0.8; p.w = rand() < 0.22;
  }
  const debris = Array.from({ length: Math.round(520 * detail) }, () => { const a = rand() * TAU; return { q: (Math.cos(a) > 0 ? 1 : 0) + (Math.sin(a) > 0 ? 2 : 0), a, v: 300 + rand() ** 3 * 4200, life: 0.5 + rand() * 1.5, s: 0.5 + rand(), w: rand() < 0.35 }; });
  const embers = letters.flatMap((l) => Array.from({ length: Math.round(16 * detail) }, () => ({ q: l.q, x: l.x + rand() * l.w, y: l.y + rand() * CAP, vx: (rand() - 0.5) * 130, vy: -30 - rand() * 90, t0: OUT[l.q] + rand() * 0.16, life: 0.5 + rand() * 0.8 })));
  const shots = Array.from({ length: 54 }, () => ({ q: (rand() * 4) | 0, to: 1 + ((rand() * 3) | 0), t0: 0.55 + rand() * 0.85, a: rand() - 0.5, b: rand() - 0.5 }));
  const ships = Array.from({ length: 4 }, (_, q) => [[0, 0], [0.045, 26], [0.045, -26], [0.09, 52], [0.09, -52], [0.135, 78], [0.135, -78]].map(([lag, off]) => ({ q, lag, off }))).flat();
  const glow = [...COL, '#ffffff'].map(glowSprite);

  // --- the letters' pictures, drawn once for a size: dark glass, lit face, white heat, glow
  let made = 0, art = null;
  function build(k) {
    if (made === k) return art; made = k;
    const m = PAD * 5, big = k * CAP > 70;
    art = letters.map((l) => {
      const layer = (fn, pad = PAD) => { const c = canvas((l.w + pad * 2) * k, (CAP + pad * 2) * k), g = c.getContext('2d'); g.scale(k, k); g.translate(pad, pad + CAP); g.font = font; g.lineJoin = 'round'; fn(g); return { c, pad }; };
      const col = COL[l.q];
      const face = layer((g) => {
        const q = g.createLinearGradient(0, -CAP, 0, 0);
        q.addColorStop(0, tint(col, '#ffffff', 0.86)); q.addColorStop(0.42, tint(col, '#ffffff', 0.4)); q.addColorStop(0.62, col); q.addColorStop(1, tint(col, '#05070f', 0.18));
        g.fillStyle = q; g.fillText(l.ch, 0, 0);
        g.globalCompositeOperation = 'source-atop';
        if (big) { // Pointella's dots: the lower half breaks up into them
          for (let y = -CAP + 2.5; y < 0; y += 5) { const f = clamp((y + CAP * 0.62) / (CAP * 0.62)); if (f <= 0) continue; g.fillStyle = tint(col, '#05070f', 0.62); g.globalAlpha = 0.75; g.beginPath(); for (let x = ((y / 5) & 1) * 2.5; x < l.w + 5; x += 5) { g.moveTo(x + f * 1.75, y); g.arc(x, y, f * 1.75, 0, TAU); } g.fill(); }
          g.globalAlpha = 1;
        }
        g.lineWidth = big ? 5 : 4; g.strokeStyle = tint(col, '#ffffff', 0.72); g.globalAlpha = 0.95; g.strokeText(l.ch, 0, 0); // a lit edge, inside the letter
      });
      const dark = layer((g) => { g.fillStyle = tint(col, '#05070f', 0.86); g.fillText(l.ch, 0, 0); g.globalCompositeOperation = 'source-atop'; g.lineWidth = 3; g.strokeStyle = tint(col, '#05070f', 0.6); g.strokeText(l.ch, 0, 0); });
      const hot = layer((g) => { g.fillStyle = '#fff'; g.fillText(l.ch, 0, 0); });
      const halo = layer((g) => { // blurred by shadow: works in every browser, unlike ctx.filter
        g.shadowColor = col; g.shadowOffsetX = 4000 * k; g.fillStyle = col; g.translate(-4000, 0);
        g.shadowBlur = 34 * k; g.fillText(l.ch, 0, 0); g.shadowBlur = 12 * k; g.globalAlpha = 0.8; g.fillText(l.ch, 0, 0);
      }, m);
      return { face, dark, hot, halo };
    });
    return art;
  }

  // A fleet's way in: from its corner in a tightening spiral to the middle. far: how far off it starts, in units
  function way(q, t, off, far, o) {
    const u = clamp(t / HIT), e = 0.62 * u + 0.38 * u * u * u, [sx, sy] = CORNER[q], a = Math.atan2(sy * 0.62, sx) + 2.7 * e, r = far * (1 - e) + 6;
    const k = 0.25 + 0.75 * (1 - e), oo = off * k;
    o.x = mid.x + Math.cos(a) * (r + oo) * 1; o.y = mid.y + Math.sin(a) * (r + oo) * 0.72; return o;
  }
  const A = { x: 0, y: 0 }, B = { x: 0, y: 0 };
  function dotAt(p, t, far, o) {
    if (t < HIT) { way(p.q, Math.max(0, t - p.lag * (1 - 0.75 * ss(0.9, HIT, t))), p.off, far, o); o.x += p.off2 * 0.5; return o; }
    const s = t - HIT, b = p.v * (1 - Math.exp(-3.4 * s)) / 3.4, e = ss(p.t0, p.t0 + p.dur, t), c = Math.sin(e * Math.PI) * p.curl;
    const x = mid.x + p.dx * b - p.dy * c, y = mid.y + p.dy * b * 0.8 + p.dx * c; o.x = mix(x, p.x, e); o.y = mix(y, p.y, e); return o;
  }
  // How bright a letter burns at t (0 dark, 1 at rest, more = overshoot), and how white
  function power(l, i, t) {
    const lit = ss(2.05 + l.x / width * 0.35, 2.5 + l.x / width * 0.35, t);
    const relit = t - LAST - 0.1 - l.d / 1500; // the last man's light reaches it
    if (relit > 0) return { on: ss(0, 0.08, relit) * (1 + 1.1 * Math.exp(-relit * 4.2)), hot: 0.95 * Math.exp(-relit * 6.5), glass: 1 };
    const o = t - OUT[l.q] - (i % 4) * 0.035;
    let on = lit * (1 + 0.6 * Math.exp(-Math.max(0, t - 2.45) * 6)), hot = lit * (1 - ss(2.45, 2.95, t));
    if (o > 0) { on = o < 0.3 ? (flick(Math.floor(o * 34) + i * 7.3) > 0.35 + o * 2 ? 1.15 : 0.12) : 0.07 * Math.exp(-(o - 0.3) * 3); hot = 0; }
    return { on, hot, glass: lit };
  }

  function lines(g, col, width, alpha, seg) { if (!seg.length || alpha <= 0.004) return; g.strokeStyle = col; g.lineWidth = width; g.globalAlpha = Math.min(1, alpha); g.beginPath(); for (let i = 0; i < seg.length; i += 4) { g.moveTo(seg[i], seg[i + 1]); g.lineTo(seg[i + 2] + 0.01, seg[i + 3]); } g.stroke(); }
  const spr = (g, i, x, y, rx, ry, a) => { if (a <= 0.004) return; g.globalAlpha = Math.min(1, a); g.drawImage(glow[i], x - rx, y - ry, rx * 2, ry * 2); };

  function figure(g) { // the last man: feet apart, shoulders wide, arms held off his body
    const s = R / 58, P = (a, b) => [man.x + a * s, man.y + b * s]; g.beginPath(); g.arc(...P(0, -30), 10.5 * s, 0, TAU); g.fill();
    const half = [[0, -16], [13, -16], [20, -12], [27, 10], [22, 13], [13, -3], [11.5, 11], [18, 41], [8.5, 41], [0, 17]];
    g.beginPath(); half.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p))); [...half].reverse().forEach(([a, b]) => g.lineTo(...P(-a, b))); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 3 * s; g.strokeStyle = g.fillStyle; g.fill(); g.stroke();
  }

  function draw(g, { x, y, w, t = END, W, H, dpr = 1, camera = true, art: ak = 0 }) {
    const s = w / width, k = s * dpr, pk = ak || k, pics = build(pk), moving = t < END, far = Math.hypot(W, H) / s * 0.57;
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the camera: a slow push, a kick at the clash and when the last man lights up; still at the end
    let zoom = 1, qx = 0, qy = 0;
    if (moving && camera) {
      const kick = (t0, a) => (t > t0 ? a * Math.exp(-(t - t0) * 5.5) : 0), amp = kick(HIT, 15) + kick(LAST, 8);
      zoom = 1 + 0.07 * (1 - ss(0, LAST, t)) + kick(HIT, 0.1) + kick(LAST, 0.05); qx = Math.sin(t * 71) * amp; qy = Math.cos(t * 57) * amp;
      const fade = 1 - ss(END - 0.4, END, t); zoom = 1 + (zoom - 1) * fade; qx *= fade; qy *= fade;
    }
    g.translate(x + w / 2, y + height * s / 2); g.scale(s * zoom, s * zoom); g.translate(qx - mid.x, qy - mid.y); g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
    const img = (o, l, a) => { if (a <= 0.004) return; g.globalAlpha = Math.min(1, a); g.drawImage(o.c, l.x - o.pad, l.y - o.pad, o.c.width / pk, o.c.height / pk); };

    // --- letters
    const pw = letters.map((l, i) => (moving ? power(l, i, t) : { on: 1, hot: 0, glass: 1 }));
    g.globalCompositeOperation = 'lighter';
    letters.forEach((l, i) => { const a = pw[i].on; img(pics[i].halo, l, a * 0.62); if (a > 1) img(pics[i].halo, l, (a - 1) * 0.7); });
    g.globalCompositeOperation = 'source-over';
    letters.forEach((l, i) => { const p = pw[i]; img(pics[i].dark, l, p.glass); img(pics[i].face, l, p.on); });
    g.globalCompositeOperation = 'lighter';
    letters.forEach((l, i) => img(pics[i].hot, l, pw[i].hot * 0.9));

    // --- the ring of four colours and the last man in it
    const ringOn = moving ? ss(2.2, 2.7, t) : 1, lit = moving ? ss(LAST, LAST + 0.07, t) : 1, wake = t - LAST;
    const n = 9, dr = R * 0.058 + (k * CAP < 45 ? 1.1 : 0);
    for (let q = 0; q < 4 && ringOn > 0; q++) {
      const base = [Math.PI, -Math.PI / 2, Math.PI / 2, 0][q], o = t - OUT[q], dead = moving && t < LAST + 0.1 && o > 0;
      const a = dead ? 0.12 : 1, sp = moving ? (1 - ss(2.2, 3.0, t)) * 2.4 : 0;
      g.fillStyle = tint(COL[q], '#ffffff', 0.12);
      for (let i = 0; i < n; i++) { const an = base + ((i + 0.5) / n) * (Math.PI / 2) + sp, px = man.x + Math.cos(an) * (R - dr), py = man.y + Math.sin(an) * (R - dr); spr(g, q, px, py, dr * 3.6, dr * 3.6, 0.36 * a * ringOn); g.globalAlpha = a * ringOn; g.beginPath(); g.arc(px, py, dr * (i === 0 || i === n - 1 ? 0.8 : 1), 0, TAU); g.fill(); }
    }
    if (moving && t > 2.3) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = ss(2.3, 2.7, t) * (1 - lit); g.fillStyle = '#2a3560'; figure(g); g.globalCompositeOperation = 'lighter'; }
    if (lit > 0) {
      const over = moving ? Math.exp(-wake * 2.6) : 0;
      spr(g, 4, man.x, man.y + 4, R * (1.05 + over * 2.4), R * (1.25 + over * 2.4), 0.34 + over * 0.7);
      g.globalAlpha = lit; g.fillStyle = '#ffffff'; figure(g);
      if (over > 0.01) { // his light: a pillar, a long flare, a ring that brings the teams back
        spr(g, 4, man.x, man.y, 13, far * 0.9 * ss(0, 0.14, wake), over); spr(g, 4, man.x, man.y, far * 1.1 * ss(0, 0.1, wake), 9, over * 1.1);
        for (let q = 0; q < 4; q++) spr(g, q, man.x + CORNER[q][0] * far * 0.16, man.y, far * 0.5, 20, over * 0.55);
        const rr = wake * 1500, fade = Math.exp(-wake * 2.1);
        for (let q = 0; q < 4; q++) { const seg = []; for (let i = 0; i < 22; i++) { const an = [Math.PI, -Math.PI / 2, Math.PI / 2, 0][q] + (i + 0.5) / 22 * Math.PI / 2; seg.push(man.x + Math.cos(an) * rr, man.y + Math.sin(an) * rr, man.x + Math.cos(an) * rr, man.y + Math.sin(an) * rr); } const big = 3 + rr * 0.03; lines(g, COL[q], big, fade, seg); lines(g, COL[q], big * 2.6, fade * 0.25, seg); }
      }
    }
    if (!moving) { g.restore(); return; }

    // --- the fleets, the clash, the sparks that become letters
    const sh = 1 / mix(30, 110, ss(HIT + 0.12, HIT + 0.45, t)), B5 = 5; // motion blur: a dot is a streak as long as it flew in 1/30 s, soon after the clash a dot again
    if (t < 3.1) {
      const seg = Array.from({ length: 5 }, () => Array.from({ length: B5 }, () => []));
      const vis = ss(0, 0.35, t), rise = t < HIT ? 0.42 / Math.max(1, detail) ** 0.6 : mix(0.4, 0.9, ss(HIT, HIT + 0.5, t));
      for (const p of dots) {
        const land = ss(p.t0 + p.dur, p.t0 + p.dur + 0.5, t), a = vis * rise * (t < HIT ? 0.35 + 0.65 * (1 - p.lag / 0.5) : 1) * (1 - land); if (a < 0.03) continue;
        dotAt(p, t, far, A); dotAt(p, t - sh, far, B); if (t >= HIT && t - sh < HIT) { B.x = mid.x; B.y = mid.y; }
        seg[p.w ? 4 : p.q][Math.min(B5 - 1, (a * B5) | 0)].push(B.x, B.y, A.x, A.y);
      }
      seg.forEach((by, c) => by.forEach((v, i) => { const col = c < 4 ? COL[c] : '#ffffff', a = (i + 1) / B5; lines(g, col, 9, a * 0.13, v); lines(g, col, 2.6, a, v); }));
    }
    if (t < HIT + 0.05) {
      const vis = ss(0.05, 0.4, t);
      for (const h of ships) {
        const tt = t - h.lag * (1 - 0.6 * ss(0.9, HIT, t)); if (tt < 0.02) continue;
        way(h.q, tt, h.off, far, A); way(h.q, tt - 0.03, h.off, far, B); const a = Math.atan2(A.y - B.y, A.x - B.x);
        spr(g, h.q, A.x, A.y, 46, 46, vis * 0.75); g.save(); g.translate(A.x, A.y); g.rotate(a); g.globalAlpha = vis; g.fillStyle = tint(COL[h.q], '#ffffff', 0.72);
        g.beginPath(); g.moveTo(20, 0); g.lineTo(-11, 10); g.lineTo(-5, 0); g.lineTo(-11, -10); g.closePath(); g.fill(); g.restore();
      }
      for (const b of shots) { // shots between the fleets
        const u = (t - b.t0) / 0.16; if (u < 0 || u > 1) continue; const q2 = (b.q + b.to) % 4;
        way(b.q, b.t0, b.a * 90, far, A); way(q2, b.t0 + 0.16, b.b * 120, far, B); const v = Math.max(0, u - 0.3);
        const sg = [mix(A.x, B.x, v), mix(A.y, B.y, v), mix(A.x, B.x, u), mix(A.y, B.y, u)]; lines(g, COL[b.q], 11, 0.3, sg); lines(g, '#ffffff', 3, 0.95, sg); if (u > 0.85) spr(g, b.q, B.x, B.y, 60, 60, 0.9);
      }
    }
    const s0 = t - HIT;
    if (s0 > -0.35 && s0 < 0) { const c = ss(-0.35, 0, s0); spr(g, 4, mid.x, mid.y, 40 + 130 * c, 40 + 130 * c, c); }
    if (s0 >= 0 && s0 < 2.2) {
      const f = Math.exp(-s0 * 6.5), f2 = Math.exp(-s0 * 2.4);
      spr(g, 4, mid.x, mid.y, far * (0.55 + s0), far * (0.5 + s0), f * 1.0); spr(g, 4, mid.x, mid.y, 260, 260, f); spr(g, 4, mid.x, mid.y, far * 1.5, 14, f2 * 0.9);
      for (let q = 0; q < 4; q++) { // the blast in four colours, and its ring of dots
        const [cx, cy] = CORNER[q]; spr(g, q, mid.x + cx * (90 + s0 * 330), mid.y + cy * (60 + s0 * 190), 420 + s0 * 300, 320 + s0 * 240, f2 * 0.62);
        const rr = far * 1.15 * (1 - Math.exp(-s0 * 2.3)), seg = [], n2 = 80; for (let i = 0; i < n2; i++) { const an = [Math.PI, -Math.PI / 2, Math.PI / 2, 0][q] + (i + 0.5) / n2 * Math.PI / 2, j = rr * (1 + 0.012 * Math.sin(i * 2.3)); seg.push(mid.x + Math.cos(an) * j, mid.y + Math.sin(an) * j * 0.8, mid.x + Math.cos(an) * (j - 14 * f2), mid.y + Math.sin(an) * (j - 14 * f2) * 0.8); }
        lines(g, COL[q], 7, f2 * 0.95, seg); lines(g, COL[q], 26, f2 * 0.2, seg);
      }
      const seg = Array.from({ length: 5 }, () => Array.from({ length: B5 }, () => []));
      for (const d of debris) {
        const a = (1 - s0 / d.life); if (a <= 0) continue; const at = (q) => d.v * (1 - Math.exp(-2.6 * q)) / 2.6, r1 = at(s0), r0 = at(Math.max(0, s0 - sh * 1.6)), cx = Math.cos(d.a), cy = Math.sin(d.a) * 0.85;
        seg[d.w ? 4 : d.q][Math.min(B5 - 1, (a * B5) | 0)].push(mid.x + cx * r0, mid.y + cy * r0, mid.x + cx * r1, mid.y + cy * r1);
      }
      seg.forEach((by, c) => by.forEach((v, i) => { const col = c < 4 ? COL[c] : '#ffffff', a = (i + 1) / B5; lines(g, col, 10, a * 0.16, v); lines(g, col, 2.6, a, v); }));
    }
    // --- embers off the letters that go dark
    if (t > OUT[0] && t < OUT[3] + 1.6) {
      const seg = Array.from({ length: 4 }, () => []);
      for (const e of embers) { const u = t - e.t0; if (u < 0 || u > e.life) continue; const px = e.x + e.vx * u, py = e.y + e.vy * u + 210 * u * u; seg[e.q].push(px - e.vx * sh, py - (e.vy + 420 * u) * sh, px, py); }
      seg.forEach((v, q) => { lines(g, COL[q], 9, 0.2, v); lines(g, tint(COL[q], '#ffffff', 0.4), 2.6, 0.9, v); });
    }
    g.restore();
    bloom(g, W * dpr, H * dpr, 1 - ss(LAST + 0.5, END - 0.2, t));
  }

  // Bloom: the picture, small and soft, added back over itself
  let b1, b2;
  function bloom(g, W, H, a) {
    if (a <= 0) return;
    const w = Math.ceil(W / 6), h = Math.ceil(H / 6); if (!b1 || b1.width !== w || b1.height !== h) { b1 = canvas(w, h); b2 = canvas(Math.ceil(w / 4), Math.ceil(h / 4)); }
    const p = b1.getContext('2d'), q = b2.getContext('2d'); p.globalCompositeOperation = q.globalCompositeOperation = 'copy'; p.imageSmoothingQuality = q.imageSmoothingQuality = 'high';
    p.drawImage(g.canvas, 0, 0, w, h); q.drawImage(b1, 0, 0, b2.width, b2.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.globalAlpha = 0.2 * a; g.drawImage(b1, 0, 0, W, H); p.drawImage(b2, 0, 0, w, h); g.globalAlpha = 0.28 * a; g.drawImage(b1, 0, 0, W, H); g.restore();
  }

  return { draw, layout, ratio: height / width, width, height, dots: dots.length, letters, man, R, power: (i, t) => power(letters[i], i, t) };
}

// ---------- on a page ----------
const REST = 14; // px of room round the still logo for its glow
const cache = {};
const logoOf = (layout, detail) => (cache[layout + detail] ??= makeLogo({ layout, detail }));

// el: an empty box with its size from the page's CSS; --logo: stack or line says which one it holds. Drawn again when its size changes.
export async function stillLogo(el) {
  const c = canvas(1, 1); c.className = 'logo-still'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = `position:absolute;left:${-REST}px;top:${-REST}px;pointer-events:none`; el.append(c);
  let was = '';
  const fit = async () => {
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(devicePixelRatio || 1, 3), layout = getComputedStyle(el).getPropertyValue('--logo').trim() || 'stack', key = [w, h, dpr, layout].join();
    if (!w || key === was) return; was = key; const logo = await logoOf(layout, 0.2); if (key !== was) return;
    c.width = Math.ceil((w + REST * 2) * dpr); c.height = Math.ceil((h + REST * 2) * dpr); c.style.width = `${w + REST * 2}px`; c.style.height = `${h + REST * 2}px`;
    const lw = Math.min(w, h / logo.ratio); logo.draw(c.getContext('2d'), { x: REST + (w - lw) / 2, y: REST + (h - lw * logo.ratio) / 2, w: lw, W: w + REST * 2, H: h + REST * 2, dpr }); el.dataset.logo = layout;
  };
  new ResizeObserver(fit).observe(el); await fit(); return c;
}

const SHARP = [1.5, 1, 0.7], SLOW_MS = 26, LOOK = 12;   // canvas px a CSS px; a phone slower than this over so many frames gets the next (choice)
const bigFor = (logo, W, H) => Math.min(W * 0.88, 900, (H * 0.6) / logo.ratio);
const sharp = (step) => Math.min(devicePixelRatio || 1, SHARP[step]);
export async function readyLogo() {
  const logo = await logoOf('stack', 0.55), W = innerWidth, H = innerHeight, dpr = sharp(0), w = bigFor(logo, W, H), c = canvas(W * dpr, H * dpr), g = c.getContext('2d');
  for (const t of [0.9, HIT + 0.1, 2.6, LAST + 0.2]) logo.draw(g, { x: (W - w) / 2, y: (H - w * logo.ratio) / 2, w, t, W, H, dpr, art: w / logo.width * dpr });
}
let playing = null;
export const FLY = [4.95, 5.65]; // on a page the big logo flies to its place between these seconds
export const logoPlaying = () => playing;
// Plays large over the page and flies to el at the end. Touches go through to the page. stop(): ends it at once.
export async function playLogo(el, { while: ok = () => true } = {}) {
  playing?.stop();
  const c = canvas(1, 1), g = c.getContext('2d'), me = playing = { t: 0, frames: 0, step: 0, canvas: c, stop() { if (me.over) return; me.over = true; cancelAnimationFrame(me.raf); c.remove(); el.style.opacity = ''; if (playing === me) playing = null; me.end?.(); } };
  me.done = new Promise((end) => { me.end = end; });
  const logo = await logoOf('stack', 0.55); if (me.over) return me;
  c.id = 'logoFilm'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60'; document.body.append(c);
  let t0 = 0, last = 0, slow = 0, seen = 0;
  (function frame(now) {
    if (me.over) return; if (!el.isConnected || !ok()) return me.stop(); now ??= performance.now();
    // too slow: the same film a little softer
    if (last) { slow += now - last; if (++seen === LOOK) { if (slow / LOOK > SLOW_MS && me.step < SHARP.length - 1) me.step++; slow = seen = 0; } }
    // a phone still busy loading drops frames, not the film: no step is longer than 1/15 s
    t0 += last ? Math.min(now - last, 67) : 0; last = now; const t = me.t = t0 / 1000; if (t >= FLY[1]) return me.stop(); me.frames++;
    const W = innerWidth, H = innerHeight, dpr = sharp(me.step), pw = Math.round(W * dpr), ph = Math.round(H * dpr); if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, pw, ph);
    const big = bigFor(logo, W, H), r = el.getBoundingClientRect(), rw = Math.min(r.width, r.height / logo.ratio), f = ss(FLY[0], FLY[1], t), w = big * (rw / big) ** f;
    logo.draw(g, { x: mix((W - big) / 2, r.x + (r.width - rw) / 2, f) + (mix(big, rw, f) - w) / 2, y: mix((H - big * logo.ratio) / 2, r.y + (r.height - rw * logo.ratio) / 2, f) + (mix(big, rw, f) - w) * logo.ratio / 2, w, t, W, H, dpr, art: big / logo.width * sharp(0) });   // the letters' pictures stay as they are made
    // the page behind goes dim, so the light reads
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 0.86 * ss(0, 0.35, t) * (1 - ss(FLY[0], FLY[1], t)); g.fillStyle = '#05070f'; g.fillRect(0, 0, pw, ph);
    const swap = ss(FLY[1] - 0.12, FLY[1], t); c.style.opacity = 1 - swap; el.style.opacity = swap;
    me.raf = requestAnimationFrame(frame);
  })();
  return me;
}
